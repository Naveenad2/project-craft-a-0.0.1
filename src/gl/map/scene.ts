import { clamp, damp, lerp } from "../core/math";
import { linkProgram } from "../core/program";
import type { StageScene } from "../core/engine";
import type { Surface } from "../scenes";
import { base, build, BYTES, CROMA, inside, LEVELS, OURS, PAGE, pairs, PARTS, top, type Neighbourhood } from "./build";
import { FRAGMENT, SHADE, VERTEX } from "./shader";

export type MapView = "road" | "building" | "floor";

type Point = [number, number];

/** Where the page puts its labels, in pixels. A place with no room for its name has none. */
export interface MapMarks {
  /** Beside each floor, from the ground up, then beside the clinic's own. */
  levels: Point[];
  flag: Point;
  croma: Point | null;
  highway: Point | null;
  south: Point | null;
  north: Point | null;
  /** Which way north runs on the screen, in degrees. */
  heading: number;
  /** The floor being counted, or -1. */
  counting: number;
  /** From 0 to 1, as the building grows large enough to number its floors. */
  room: number;
}

export interface MapController {
  show(view: MapView): void;
  drag(dx: number, dy: number): void;
  /** The share of the width, from the left, that the words beside the model need. */
  beside(share: number): void;
}

export interface MapOptions {
  reducedMotion: boolean;
}

interface Pose {
  yaw: number;
  pitch: number;
  /** Metres that have to fit across and down, once there is room for the labels on either side. */
  wide: number;
  tall: number;
  at: [number, number, number];
  labels: number;
  /** How far the fifth floor and everything above it are lifted. */
  open: number;
  /** Croma stands in front of the lower floors, so it is lowered while they are counted. */
  clear: number;
}

const POSES: Record<MapView, Pose> = {
  road: { yaw: 1.12, pitch: 0.62, wide: 184, tall: 150, at: [22, 2, 4], labels: 0, open: 0, clear: 0 },
  building: { yaw: 1.3, pitch: 0.29, wide: 41, tall: 50, at: [0, 0, 12.5], labels: 1, open: 0, clear: 1 },
  floor: { yaw: 1.12, pitch: 0.4, wide: 41, tall: 58, at: [0, 0, 16.5], labels: 1, open: 1, clear: 1 },
};

const LENS = 0.4;
const SHADE_SIZE = 2048;
const REACH = 200;
const TO_SUN = [0.7, 0.24, 0.67].map((v, _, all) => v / Math.hypot(...all)) as [number, number, number];

type Matrix = Float32Array;

const multiply = (a: Matrix, b: Matrix) => {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return out;
};

/** Looks from `eye` in the direction set by two angles. Up is z. */
function look(eye: readonly number[], yaw: number, pitch: number): Matrix {
  const right = [Math.cos(yaw), Math.sin(yaw), 0];
  const back = [Math.sin(yaw) * Math.cos(pitch), -Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch)];
  const up = [back[1] * right[2] - back[2] * right[1], back[2] * right[0] - back[0] * right[2], back[0] * right[1] - back[1] * right[0]];
  const along = (axis: number[]) => -(axis[0] * eye[0] + axis[1] * eye[1] + axis[2] * eye[2]);
  return new Float32Array([right[0], up[0], back[0], 0, right[1], up[1], back[1], 0, right[2], up[2], back[2], 0, along(right), along(up), along(back), 1]);
}

/** Is a point inside a shape without dents? */
const within = ([x, y]: Point, shape: Point[]) => {
  let side = 0;
  for (let i = 0; i < shape.length; i++) {
    const [a, b] = [shape[i], shape[(i + 1) % shape.length]];
    const turn = Math.sign((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]));
    if (turn && side && turn !== side) return false;
    side = turn || side;
  }
  return true;
};

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);

export async function createMap(canvas: Surface, signal: AbortSignal, options: MapOptions, emit: (marks: MapMarks) => void): Promise<StageScene & MapController> {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: true, stencil: false, powerPreference: "high-performance" }) as WebGL2RenderingContext | null;
  if (!gl) throw new Error("WebGL2 is not available");
  const [map, paint, shade] = await Promise.all([
    fetch("/models/neighbourhood.json", { signal }).then((response) => {
      if (!response.ok) throw new Error(`Map data: ${response.status}`);
      return response.json() as Promise<Neighbourhood>;
    }),
    linkProgram(gl, VERTEX, FRAGMENT, signal),
    linkProgram(gl, VERTEX, SHADE, signal),
  ]);
  const { data, count, home } = build(map);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, BYTES, 0);
  gl.vertexAttribPointer(1, 4, gl.BYTE, true, BYTES, 12);
  gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, BYTES, 16);
  for (const slot of [0, 1, 2]) gl.enableVertexAttribArray(slot);

  const depth = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, depth);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADE_SIZE, SHADE_SIZE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const target = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);

  // The sun stands still, so its view is worked out once.
  const sunYaw = Math.atan2(TO_SUN[0], -TO_SUN[1]);
  const sunView = look(TO_SUN.map((v) => v * 420), sunYaw, Math.asin(TO_SUN[2]));
  const sun = multiply(new Float32Array([1 / REACH, 0, 0, 0, 0, 1 / REACH, 0, 0, 0, 0, -2 / 760, 0, 0, 0, -1.08, 1]), sunView);

  const place = (program: WebGLProgram, name: string) => gl.getUniformLocation(program, name);
  const u = { view: place(paint, "uView"), lift: place(paint, "uLift"), glow: place(paint, "uGlow"), size: place(paint, "uSize"), beside: place(paint, "uBeside") };
  const s = { lift: place(shade, "uLift") };
  gl.useProgram(shade);
  gl.uniformMatrix4fv(place(shade, "uView"), false, sun);
  gl.uniformMatrix4fv(place(shade, "uSun"), false, sun);
  gl.useProgram(paint);
  gl.uniformMatrix4fv(place(paint, "uSun"), false, sun);
  gl.uniform3f(place(paint, "uToSun"), ...TO_SUN);
  gl.uniform3f(place(paint, "uPage"), PAGE[0] / 255, PAGE[1] / 255, PAGE[2] / 255);
  gl.uniform1i(place(paint, "uShade"), 0);

  const corners = [inside(home, 0, 0), inside(home, 1, 0), inside(home, 1, 1), inside(home, 0, 1)];
  const croma = pairs(map.croma, 1);
  const cromaAt = [croma.reduce((t, p) => t + p[0], 0) / croma.length, croma.reduce((t, p) => t + p[1], 0) / croma.length];
  /** The middle of the highway, level with a point to the south or north of the door. */
  const highway = (y: number): [number, number, number] => [52 - y * 0.12, y, 0];

  const lift = new Float32Array(PARTS);
  const glow = new Float32Array(PARTS);
  const pose: Pose = { ...POSES.road, at: [...POSES.road.at] };
  let from: Pose = pose;
  let goal: Pose = POSES.road;
  let travel = 1;
  let count5 = 9;
  let shadeAt = -1;
  let words = 0;
  let width = 1;
  let height = 1;
  let dirty = true;
  const spin = { yaw: 0, pitch: 0, toYaw: 0, toPitch: 0 };

  const settle = (view: MapView) => {
    from = { ...pose, yaw: pose.yaw + spin.yaw, pitch: pose.pitch + spin.pitch, at: [...pose.at] };
    // The short way round.
    from.yaw -= Math.round((from.yaw - POSES[view].yaw) / (Math.PI * 2)) * Math.PI * 2;
    spin.yaw = spin.pitch = spin.toYaw = spin.toPitch = 0;
    goal = POSES[view];
    travel = options.reducedMotion ? 1 : 0;
  };

  const draw = () => {
    const aspect = width / height;
    const slope = Math.tan(LENS / 2);
    // Floor numbers on the left, the clinic's name on the right, and the building in what is left between them.
    const [before, after] = (width < 560 ? [40, 132] : [58, 222]).map((room) => room * pose.labels);
    const left = words * width + before;
    const free = width - after - left;
    const distance = Math.max(pose.tall / (2 * slope), (pose.wide * height) / (2 * slope * free));
    const shift = ((left + free / 2) / width) * 2 - 1;
    const [yaw, pitch] = [pose.yaw + spin.yaw, clamp(pose.pitch + spin.pitch, 0.14, 1.2)];
    const eye = [pose.at[0] + Math.sin(yaw) * Math.cos(pitch) * distance, pose.at[1] - Math.cos(yaw) * Math.cos(pitch) * distance, pose.at[2] + Math.sin(pitch) * distance];
    const [near, far] = [Math.max(4, distance - 330), distance + 700];
    const lens = new Float32Array([1 / (slope * aspect), 0, 0, 0, 0, 1 / slope, 0, 0, -shift, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
    const view = multiply(lens, look(eye, yaw, pitch));

    lift[OURS + 1] = pose.open * 2.6;
    lift[OURS + 2] = pose.open * 7.4;
    lift[CROMA] = pose.clear * (0.5 - map.croma[0] / 10);

    // Shadows are only redrawn while the floors are moving.
    if (shadeAt !== pose.open + pose.clear) {
      shadeAt = pose.open + pose.clear;
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.viewport(0, 0, SHADE_SIZE, SHADE_SIZE);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.6, 3);
      gl.useProgram(shade);
      gl.uniform1fv(s.lift, lift);
      gl.drawArrays(gl.TRIANGLES, 0, count);
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(PAGE[0] / 255, PAGE[1] / 255, PAGE[2] / 255, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(paint);
    gl.uniformMatrix4fv(u.view, false, view);
    gl.uniform1fv(u.lift, lift);
    gl.uniform1fv(u.glow, glow);
    gl.uniform2f(u.size, canvas.width, canvas.height);
    gl.uniform1f(u.beside, words);
    gl.drawArrays(gl.TRIANGLES, 0, count);

    const put = (x: number, y: number, z: number): Point => {
      const w = view[3] * x + view[7] * y + view[11] * z + view[15];
      return [((view[0] * x + view[4] * y + view[8] * z + view[12]) / w * 0.5 + 0.5) * width, (0.5 - ((view[1] * x + view[5] * y + view[9] * z + view[13]) / w) * 0.5) * height];
    };
    /** The building's edge on one side of the screen, whichever way it is turned. */
    const edge = (level: number, side: 1 | -1) => {
      const z = (base(level) + top(level)) / 2 + lift[level + 1];
      return corners.map(([x, y]) => put(x, y, z)).reduce((a, b) => (b[0] * side > a[0] * side ? b : a));
    };
    const levels = Array.from({ length: LEVELS }, (_, level) => edge(level, -1));
    const flag = edge(OURS, 1);
    const [low, high] = [0, top(LEVELS - 1) + lift[LEVELS]].map((z) => corners.map(([x, y]) => put(x, y, z)));
    const faces = [high, ...low.map((_, i) => [low[i], low[(i + 1) % 4], high[(i + 1) % 4], high[i]])];
    const flagWide = width < 560 ? 124 : 206;
    /** Is there room for a name here, clear of the words, the building, its floor numbers and the clinic's flag? */
    const fits = ([x, y]: Point, half: number) =>
      x - half > words * width + 22 &&
      x + half < width - 8 &&
      y > 18 &&
      y < height - 18 &&
      !(x + half > flag[0] - 6 && x - half < flag[0] + flagWide && Math.abs(y - flag[1]) < 58) &&
      !(pose.labels > 0.3 && levels.some(([across, down]) => x + half > across - 54 && x - half < across && Math.abs(y - down) < 32)) &&
      ![[x, y], [x - half, y - 12], [x + half, y - 12], [x - half, y + 12], [x + half, y + 12]].some((spot) => faces.some((face) => within(spot as Point, face)));

    const [south, north] = [put(...highway(-68)), put(...highway(82))];
    const road = ([x, y]: Point, half: number): Point | null => {
      const at: Point = [clamp(x, words * width + 66, width - 84), y];
      return fits(at, half) ? at : null;
    };
    // Croma's name slides along its own roof to find room.
    const roof = croma.map(([x, y]) => put(x, y, map.croma[0] / 10 + lift[CROMA])[0]);
    const name = put(cromaAt[0], cromaAt[1], map.croma[0] / 10 + lift[CROMA]);
    const reach = (Math.max(...roof) - Math.min(...roof)) * 0.28;
    let named: Point | null = null;
    for (let step = 0; step <= reach && !named; step += 2) named = [step, -step].map((by): Point => [name[0] + by, name[1]]).find((at) => fits(at, 24)) ?? null;
    emit({
      levels,
      flag,
      croma: named,
      highway: road(put(...highway(14)), 30),
      south: road(south, 43),
      north: road(north, 62),
      heading: (Math.atan2(north[1] - south[1], north[0] - south[0]) * 180) / Math.PI,
      counting: count5 < LEVELS - 1 ? Math.floor(count5) : -1,
      room: clamp((pose.labels - 0.55) * 2.6),
    });
  };

  return {
    show(view) {
      settle(view);
      count5 = view === "building" && !options.reducedMotion ? -4.5 : 9;
      dirty = true;
    },
    drag(dx, dy) {
      spin.toYaw -= dx * 0.0062;
      spin.toPitch = clamp(spin.toPitch + dy * 0.004, -0.3, 0.6);
    },
    beside(share) {
      if (share === words) return;
      words = share;
      dirty = true;
    },
    resize(w, h, dpr) {
      [width, height] = [w, h];
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      dirty = true;
    },
    update(_, delta) {
      const turning = Math.abs(spin.toYaw - spin.yaw) + Math.abs(spin.toPitch - spin.pitch) > 0.0004;
      const counting = count5 < LEVELS;
      // A model standing still costs nothing.
      if (!dirty && travel >= 1 && !turning && !counting) return false;
      dirty = false;
      if (turning) {
        spin.yaw = damp(spin.yaw, spin.toYaw, 11, delta);
        spin.pitch = damp(spin.pitch, spin.toPitch, 11, delta);
      }
      travel = Math.min(1, travel + delta / 1.8);
      const t = ease(travel);
      pose.yaw = lerp(from.yaw, goal.yaw, t);
      pose.pitch = lerp(from.pitch, goal.pitch, t);
      // Even steps in scale look steadier than even steps in distance.
      pose.wide = from.wide * (goal.wide / from.wide) ** t;
      pose.tall = from.tall * (goal.tall / from.tall) ** t;
      pose.at = [0, 1, 2].map((i) => lerp(from.at[i], goal.at[i], t)) as Pose["at"];
      pose.labels = lerp(from.labels, goal.labels, t);
      pose.open = lerp(from.open, goal.open, t);
      pose.clear = lerp(from.clear, goal.clear, t);
      // Counts up from the ground floor and stops at ours.
      if (counting) count5 += delta * 4.2;
      for (let level = 0; level < LEVELS; level++) glow[level + 1] = level === OURS ? 1 : level < OURS ? clamp(1 - Math.abs(count5 - level - 0.5) * 1.25) * 0.75 : 0;
      draw();
    },
    dispose() {
      gl.deleteTexture(depth);
      gl.deleteFramebuffer(target);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(paint);
      gl.deleteProgram(shade);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
