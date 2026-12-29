import type { StageScene } from "../core/engine";
import { createLean } from "../core/lean";
import { clamp, damp, lerp, smooth } from "../core/math";
import { fetchBitmap, fullScreenTriangle, imageTexture, linkProgram } from "../core/program";
import type { Surface } from "../scenes";
import { PHOTO_VERTEX, photoFragment } from "./shader";

/** How a photograph behaves once it has depth. */
export interface Look {
  /** How far the nearest and farthest points slide apart, as a share of the picture's width. */
  reach?: number;
  /** The depth that stays still while the rest moves. 0 is far, 1 is near. */
  pivot?: number;
  /** How strongly the lamp picks out surface texture. */
  relief?: number;
}

/** One picture as plain data, so it can be sent to a worker. `readShot` makes it from an <img> on the page. */
export interface Shot {
  src: string;
  depth: string;
  /** `object-position` as two fractions. */
  at: Point;
  look?: Look;
}

export type Point = { x: number; y: number };

export interface Picture {
  photo: WebGLTexture;
  depth: WebGLTexture;
  width: number;
  height: number;
  /** How much further, or less far, a tilt may swing this picture. */
  swing: number;
}

/** A face that fills the frame has little depth of its own, and has to swing further to show it. Where depth jumps, less is enough, and more would tear the edges. */
function swingOf(depth: ImageBitmap) {
  const [width, height] = [24, 40];
  const canvas = typeof OffscreenCanvas === "undefined" ? Object.assign(document.createElement("canvas"), { width, height }) : new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!context) return 1;
  context.drawImage(depth, 0, 0, width, height);
  // The edges are often out of sight, and words cover the lowest part.
  const { data } = context.getImageData(width / 6, 2, (width * 2) / 3, height * 0.7);
  const values = Array.from({ length: data.length / 4 }, (_, i) => data[i * 4] / 255);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const spread = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length);
  return clamp(0.2 / Math.max(0.01, spread), 0.65, 1.35);
}

/** Unpacks the picture away from the thread that handles scrolling. */
export async function develop(gl: WebGL2RenderingContext, shot: Shot, signal: AbortSignal): Promise<Picture> {
  const [photo, depth] = await Promise.all([fetchBitmap(shot.src, signal, { colorSpaceConversion: "none" }), fetchBitmap(shot.depth, signal, { colorSpaceConversion: "none" })]);
  if (signal.aborted) throw new DOMException("Aborted", "AbortError");
  const picture = { photo: imageTexture(gl, photo, { mipmaps: true }), depth: imageTexture(gl, depth), width: photo.width, height: photo.height, swing: swingOf(depth) };
  photo.close();
  depth.close();
  return picture;
}

/**
 * The same framing as `object-fit: cover`, then magnified by `zoom` about a point of the picture.
 * `slide` moves it as a whole: most of what is seen lies behind the glass, so it shifts there when the glass is tilted.
 */
export function frame(picture: Picture, width: number, height: number, at: Point, zoom: number, focus: Point, slide: Point): [number, number, number, number] {
  const scale = Math.max(width / picture.width, height / picture.height);
  const sx = width / (picture.width * scale);
  const sy = height / (picture.height * scale);
  const ox = (1 - sx) * at.x;
  const oy = (1 - sy) * at.y;
  return [sx / zoom, sy / zoom, focus.x + (ox - focus.x) / zoom + slide.x, focus.y + (oy - focus.y) / zoom + (slide.y * picture.width) / picture.height];
}

export function context(canvas: Surface) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" }) as WebGL2RenderingContext | null;
  if (!gl) throw new Error("WebGL2 is not available");
  return gl;
}

/** The camera and the lamp follow the hand when there is one, and the scroll when there is not. In the hand, a phone or tablet can be tilted as well. */
export function createHand() {
  const view = { x: 0, y: 0 };
  const lamp = { x: 0.2, y: 0.4, z: 0 };
  /** Before the tilt is added. */
  const level = { x: 0, y: 0, lampX: lamp.x, lampY: lamp.y };
  const { tilt, lean, move: follow } = createLean();
  /** How far the tilt has moved the view. */
  const leaned = { x: 0, y: 0 };
  let size = 1;
  let swing = 1;
  let pointer: Point | null = null;
  return {
    view,
    lamp,
    point(position: Point | null) {
      pointer = position;
    },
    lean,
    /** A tilt opens about the same depth on a small screen as on a large one, so it counts for more where the picture is narrow. */
    fit(width: number, height: number) {
      size = 1.5 * (506 / Math.max(width, height * (width < height ? 0.6 : 1.6))) ** 0.7;
    },
    /** The shift of the whole picture, for one with this much reach. */
    behind: (reach: number): Point => ({ x: leaned.x * reach * 0.25, y: leaned.y * reach * 0.25 }),
    move(rest: { view: Point; lamp: Point; glow: number }, delta: number, picture?: Picture) {
      const vx = rest.view.x + (pointer ? (pointer.x - 0.5) * 0.9 : 0);
      const vy = rest.view.y + (pointer ? (pointer.y - 0.5) * 0.5 : 0);
      level.x = damp(level.x, vx, 5, delta);
      level.y = damp(level.y, vy, 9, delta);
      level.lampX = damp(level.lampX, pointer ? pointer.x : rest.lamp.x, pointer ? 7 : 4, delta);
      level.lampY = damp(level.lampY, pointer ? pointer.y : rest.lamp.y, pointer ? 7 : 4, delta);
      follow(delta);
      swing = damp(swing, size * (picture?.swing ?? 1), 4, delta);
      // Seen through the screen as through a window: what is near follows the edge that moves away.
      leaned.x = tilt.x * swing;
      leaned.y = tilt.y * swing * 0.8;
      view.x = level.x + leaned.x;
      view.y = clamp(level.y + leaned.y, -1.8, 1.8);
      // The picture turns with the device and the lamp stays in the room, so the light runs to the edge that comes closer.
      lamp.x = level.lampX - tilt.x * 0.45;
      lamp.y = level.lampY - tilt.y * 0.36;
      lamp.z = damp(lamp.z, pointer ? 1 : lerp(rest.glow, 1, Math.min(1, Math.hypot(tilt.x, tilt.y))), 3.5, delta);
    },
  };
}

/** Skips drawing when nothing the shader reads has changed, so a still picture costs nothing. */
export function createLedger() {
  let previous: number[] = [];
  return {
    unchanged(next: number[]) {
      const same = next.length === previous.length && next.every((value, i) => Math.abs(value - previous[i]) < 0.00015);
      if (!same) previous = next;
      return same;
    },
    forget() {
      previous = [];
    },
  };
}

export interface PhotoController extends StageScene {
  /** 0 as the picture comes into view, 0.5 when it fills the screen, 1 when it has been covered or has left. */
  setProgress(t: number): void;
  /** Pointer in fractions of the canvas, or null when it leaves. */
  point(position: Point | null): void;
  /** Another crop of the same photograph, as when a tablet is turned. */
  reframe(shot: Shot): void;
}

export interface PhotoOptions {
  shot: Shot;
  /** Something slides over it as the page moves on. */
  covered: boolean;
  lite: boolean;
}

export async function createPhoto(canvas: Surface, signal: AbortSignal, options: PhotoOptions): Promise<PhotoController> {
  const { shot } = options;
  const gl = context(canvas);
  const program = await linkProgram(gl, PHOTO_VERTEX, photoFragment({ lite: options.lite }), signal);
  gl.useProgram(program);
  const buffer = fullScreenTriangle(gl, program);
  let picture = await develop(gl, shot, signal);
  const u = Object.fromEntries(["uRes", "uView", "uLamp", "uShade", "uGrain", "uFit", "uPlane", "uTexture", "uPhoto", "uDepth"].map((name) => [name, gl.getUniformLocation(program, name)]));
  gl.uniform1i(u.uPhoto, 0);
  gl.uniform1i(u.uDepth, 1);
  gl.uniform1f(u.uGrain, 0.014);

  const { reach = 0.026, pivot = 0.45, relief = 1.5 } = shot.look ?? {};
  const hand = createHand();
  const ledger = createLedger();
  let at = shot.at;
  let progress = 0.5;
  let shown = 0.5;
  let width = 1;
  let height = 1;

  return {
    reframe(next) {
      void develop(gl, next, signal)
        .then((made) => {
          gl.deleteTexture(picture.photo);
          gl.deleteTexture(picture.depth);
          picture = made;
          at = next.at;
          ledger.forget();
        })
        .catch(() => undefined);
    },
    setProgress(t) {
      progress = clamp(t);
    },
    point: hand.point,
    lean: hand.lean,
    resize(w, h, dpr) {
      width = canvas.width = Math.round(w * dpr);
      height = canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, width, height);
      hand.fit(w, h);
      ledger.forget();
    },
    update(_, delta) {
      shown = damp(shown, progress, 14, delta);
      const travel = (shown - 0.5) * 2;
      hand.move({ view: { x: travel * 0.25, y: travel }, lamp: { x: lerp(-0.15, 1.15, smooth(0.12, 0.95, shown)), y: 0.45 }, glow: 0.75 }, delta, picture);
      // As something slides in front, the picture falls out of focus and into its shade.
      const behind = options.covered ? smooth(0.56, 1, shown) : 0;
      const zoom = 1.035 + (1 - smooth(0, 0.5, shown)) * 0.07 + behind * 0.05;
      const fit = frame(picture, width, height, at, zoom, { x: 0.5, y: 0.5 }, hand.behind(reach));
      const state = [...fit, hand.view.x, hand.view.y, hand.lamp.x, hand.lamp.y, hand.lamp.z, behind];
      if (ledger.unchanged(state)) return false;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, picture.photo);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, picture.depth);
      gl.uniform2f(u.uRes, width, height);
      gl.uniform2f(u.uView, hand.view.x, hand.view.y);
      gl.uniform3f(u.uLamp, hand.lamp.x, hand.lamp.y, hand.lamp.z);
      gl.uniform1f(u.uShade, behind * 0.5);
      gl.uniform4f(u.uFit, ...fit);
      gl.uniform4f(u.uPlane, reach, pivot, -1, behind * 0.011);
      gl.uniform2f(u.uTexture, relief, detail(picture, width, fit[0]));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteTexture(picture.photo);
      gl.deleteTexture(picture.depth);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

/** The mip level whose texels are about two screen pixels wide: fine enough for pores, coarse enough to stay calm. */
export const detail = (picture: Picture, width: number, scale: number) => Math.max(0.6, Math.log2((picture.width * scale * 2.2) / width));
