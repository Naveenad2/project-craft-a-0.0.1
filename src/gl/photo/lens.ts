import { clamp, damp, lerp, smooth } from "../core/math";
import { fullScreenTriangle, linkProgram } from "../core/program";
import type { StageScene } from "../core/engine";
import type { Surface } from "../scenes";
import { context, createHand, createLedger, detail, develop, frame, type Picture, type Point, type Shot } from "./scene";
import { PHOTO_VERTEX, photoFragment } from "./shader";

/** How one picture is shown at a given moment. Blur is a share of the screen's height. */
interface Pose {
  zoom: number;
  focus: Point;
  blur: number;
}

interface Glass {
  /** Fractions of the screen. */
  centre: Point;
  /** 0 is closed, 1 reaches past every corner. */
  open: number;
  /** How strongly the edge bends and catches light. */
  solid: number;
}

/** Draws one photograph, and a second one seen through a round lens over it. Pictures can be handed over later than the stage is made. */
async function createLensStage(canvas: Surface, signal: AbortSignal, count: number, lite: boolean) {
  const gl = context(canvas);
  const program = await linkProgram(gl, PHOTO_VERTEX, photoFragment({ lens: true, lite }), signal);
  gl.useProgram(program);
  const buffer = fullScreenTriangle(gl, program);
  const names = ["uRes", "uView", "uLamp", "uShade", "uGrain", "uPhoto", "uDepth", "uFit", "uPlane", "uTexture", "uPhotoB", "uDepthB", "uFitB", "uPlaneB", "uTextureB", "uLens"];
  const u = Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(program, name)]));
  ["uPhoto", "uDepth", "uPhotoB", "uDepthB"].forEach((name, unit) => gl.uniform1i(u[name], unit));
  gl.uniform1f(u.uGrain, 0.014);

  const shots: (Shot | undefined)[] = Array.from({ length: count });
  const pictures: (Picture | undefined)[] = Array.from({ length: count });
  const pending: (Promise<void> | undefined)[] = Array.from({ length: count });
  const ledger = createLedger();
  const hand = createHand();
  const size = { width: 1, height: 1 };

  const load = (i: number) =>
    (pending[i] ??= develop(gl, shots[i]!, signal).then((picture) => {
      const old = pictures[i];
      if (old) {
        gl.deleteTexture(old.photo);
        gl.deleteTexture(old.depth);
      }
      pictures[i] = picture;
      ledger.forget();
    }));
  /** Hands over a picture, or another crop of one that is already here. */
  const provide = (i: number, shot: Shot) => {
    if (shots[i]?.src !== shot.src) pending[i] = undefined;
    shots[i] = shot;
    return load(i);
  };

  const bind = (unit: number, texture: WebGLTexture) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
  };
  const place = (i: number, pose: Pose, slot: 0 | 1) => {
    const picture = pictures[i]!;
    const { at, look = {} } = shots[i]!;
    const { reach = 0.026, pivot = 0.45, relief = 1.5 } = look;
    const suffix = slot ? "B" : "";
    const fit = frame(picture, size.width, size.height, at, pose.zoom, pose.focus, hand.behind(reach));
    bind(slot * 2, picture.photo);
    bind(slot * 2 + 1, picture.depth);
    gl.uniform4f(u[`uFit${suffix}`], ...fit);
    gl.uniform4f(u[`uPlane${suffix}`], reach, pivot, -1, pose.blur);
    gl.uniform2f(u[`uTexture${suffix}`], relief, detail(picture, size.width, fit[0]));
  };

  return {
    hand,
    size,
    provide,
    ready: (i: number) => !!pictures[i],
    picture: (i: number) => pictures[i],
    release(i: number) {
      const picture = pictures[i];
      if (!picture) return;
      gl.deleteTexture(picture.photo);
      gl.deleteTexture(picture.depth);
      pictures[i] = undefined;
      pending[i] = undefined;
    },
    resize(width: number, height: number, dpr: number) {
      size.width = canvas.width = Math.round(width * dpr);
      size.height = canvas.height = Math.round(height * dpr);
      gl.viewport(0, 0, size.width, size.height);
      hand.fit(width, height);
      ledger.forget();
    },
    draw(base: number, basePose: Pose, inner: number, innerPose: Pose, glass: Glass, shade: number) {
      const shown = pictures[base] ? base : pictures.findIndex(Boolean);
      if (shown < 0) return false;
      const second = pictures[inner] ? inner : shown;
      const open = second === inner ? glass.open : 0;
      const { view, lamp } = hand;
      const state = [shown, second, basePose.zoom, basePose.blur, innerPose.zoom, innerPose.blur, open, glass.solid, shade, view.x, view.y, lamp.x, lamp.y, lamp.z];
      if (ledger.unchanged(state)) return false;
      const cx = glass.centre.x * size.width;
      const cy = glass.centre.y * size.height;
      const reach = Math.hypot(Math.max(cx, size.width - cx), Math.max(cy, size.height - cy)) + 4;
      gl.uniform2f(u.uRes, size.width, size.height);
      gl.uniform2f(u.uView, view.x, view.y);
      gl.uniform3f(u.uLamp, lamp.x, lamp.y, lamp.z);
      gl.uniform1f(u.uShade, shade);
      place(shown, basePose, 0);
      place(second, innerPose, 1);
      gl.uniform4f(u.uLens, cx, cy, open * reach, glass.solid);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    },
    dispose() {
      pictures.forEach((picture) => {
        gl.deleteTexture(picture?.photo ?? null);
        gl.deleteTexture(picture?.depth ?? null);
      });
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

/* ---------------------------------- looking closer: driven by the scroll ---------------------------------- */

export interface CloserController extends StageScene {
  /** `covered` runs from 0 to 1 while the next section slides over the last photograph. */
  setProgress(p: number, covered: number): void;
  point(position: Point | null): void;
  /** The second and third photographs, once the page has them, and new crops when a tablet is turned. */
  provide(index: number, shot: Shot): void;
  /** Where the two lenses are set down. */
  place(centres: readonly Point[]): void;
}

export interface CloserOptions {
  first: Shot;
  centres: readonly Point[];
  lite: boolean;
}

/** When each lens appears, comes into focus, starts to grow and fills the screen. */
export const CLOSER_LENSES = [
  { appear: 0.15, settle: 0.23, grow: 0.31, full: 0.43 },
  { appear: 0.53, settle: 0.61, grow: 0.69, full: 0.81 },
] as const;

export async function createCloser(canvas: Surface, signal: AbortSignal, { first, lite, ...options }: CloserOptions): Promise<CloserController> {
  const stage = await createLensStage(canvas, signal, 3, lite);
  await stage.provide(0, first);
  let centres = options.centres;
  let handing = Promise.resolve();
  let progress = 0;
  let shown = -1;
  let covered = 0;
  let behind = 0;
  const middle = (CLOSER_LENSES[0].full + CLOSER_LENSES[1].appear) / 2;

  return {
    setProgress(p, cover) {
      progress = clamp(p);
      covered = clamp(cover);
    },
    point: stage.hand.point,
    lean: stage.hand.lean,
    provide(index, shot) {
      // One after the other: each is several megabytes to hand to the graphics card.
      handing = handing.then(() => stage.provide(index, shot)).catch(() => undefined);
    },
    place(points) {
      centres = points;
    },
    resize: stage.resize,
    update(_, delta) {
      shown = shown < 0 ? progress : damp(shown, progress, 12, delta);
      behind = damp(behind, covered, 14, delta);
      const p = shown;
      const step = p < middle ? 0 : 1;
      const lens = CLOSER_LENSES[step];
      const centre = centres[step];
      const { width, height } = stage.size;
      const small = (Math.min(width, height) * (width > height ? 0.235 : 0.3)) / (Math.hypot(Math.max(centre.x, 1 - centre.x) * width, Math.max(centre.y, 1 - centre.y) * height) + 4);
      const growing = smooth(lens.grow, lens.full, p);
      const open = small * smooth(lens.appear, lens.settle, p) + (1 - small) * growing * growing;
      const pose = (i: number): Pose => {
        const from = i ? CLOSER_LENSES[i - 1].appear : -0.1;
        const to = i < 2 ? CLOSER_LENSES[i as 0 | 1].full : 1.1;
        const arriving = i ? 1 - smooth(from, CLOSER_LENSES[i - 1].settle + 0.03, p) : 0;
        const leaving = i < 2 ? smooth(CLOSER_LENSES[i as 0 | 1].appear, CLOSER_LENSES[i as 0 | 1].full, p) : 0;
        return {
          zoom: 1.03 + 0.32 * clamp((p - from) / (to - from)) + leaving * 0.3,
          focus: i < 2 ? centres[i] : { x: 0.5, y: 0.5 },
          blur: arriving * 0.03 + leaving * 0.012 + behind * 0.011,
        };
      };
      stage.hand.move({ view: { x: Math.sin(p * 7) * 0.3, y: lerp(-0.5, 0.5, p) }, lamp: { x: 0.22 + 0.6 * ((p * 2.4) % 1), y: 0.42 }, glow: 0.35 + 0.65 * smooth(0.3, 0.8, p) }, delta, stage.picture(growing > 0.5 ? step + 1 : step));
      return stage.draw(step, pose(step), step + 1, pose(step + 1), { centre, open, solid: smooth(lens.appear, lens.settle, p) * (1 - smooth(0.55, 0.95, open)) }, behind * 0.5);
    },
    dispose: stage.dispose,
  };
}

/* ---------------------------------- the gallery: driven by the visitor ---------------------------------- */

export interface GalleryController extends StageScene {
  /** Opens a picture through a lens that starts where the visitor pressed. */
  show(index: number, from: Point, shot: Shot): void;
  /** A new crop, when a tablet is turned. */
  reframe(index: number, shot: Shot): void;
  setProgress(t: number): void;
  point(position: Point | null): void;
}

export interface GalleryOptions {
  count: number;
  start: number;
  shot: Shot;
  lite: boolean;
}

export async function createGallery(canvas: Surface, signal: AbortSignal, { count, start, shot: opening, lite }: GalleryOptions): Promise<GalleryController> {
  const stage = await createLensStage(canvas, signal, count, lite);
  await stage.provide(start, opening);
  let base = start;
  let next = start;
  let wanted = start;
  let origin: Point = { x: 0.5, y: 0.5 };
  let since = 0;
  let progress = 0.5;
  let shown = 0.5;
  const DURATION = 1.5;

  return {
    show(index, from, shot) {
      if (index === wanted) return;
      wanted = index;
      origin = from;
      void stage.provide(index, shot).catch(() => undefined);
    },
    reframe(index, shot) {
      if (stage.ready(index)) void stage.provide(index, shot).catch(() => undefined);
    },
    setProgress(t) {
      progress = clamp(t);
    },
    point: stage.hand.point,
    lean: stage.hand.lean,
    resize: stage.resize,
    update(_, delta) {
      shown = damp(shown, progress, 12, delta);
      if (next === base && wanted !== base && stage.ready(wanted)) {
        next = wanted;
        since = 0;
      }
      if (next !== base) {
        since += delta;
        if (since >= DURATION) {
          stage.release(base);
          base = next;
        }
      }
      const travel = (shown - 0.5) * 2;
      stage.hand.move({ view: { x: travel * 0.2, y: travel * 0.8 }, lamp: { x: lerp(0.1, 0.9, shown), y: 0.4 }, glow: 0.6 }, delta, stage.picture(next));
      const moving = next !== base;
      const t = moving ? clamp(since / DURATION) : 0;
      // Slow to leave, quick through the middle, soft at the end.
      const open = moving ? 0.12 * smooth(0, 0.3, t) + 0.88 * Math.pow(smooth(0.18, 1, t), 1.7) : 0;
      return stage.draw(
        base,
        { zoom: 1.04 + t * 0.08, focus: { x: 0.5, y: 0.45 }, blur: t * 0.014 },
        next,
        { zoom: 1.04 + (moving ? (1 - smooth(0, 1, t)) * 0.16 : 0), focus: { x: 0.5, y: 0.45 }, blur: moving ? (1 - smooth(0.1, 0.62, t)) * 0.02 : 0 },
        { centre: origin, open, solid: moving ? smooth(0, 0.2, t) * (1 - smooth(0.6, 0.95, open)) : 0 },
        0,
      );
    },
    dispose: stage.dispose,
  };
}
