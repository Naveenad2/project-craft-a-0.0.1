import type { StageScene } from "../core/engine";
import { createLean } from "../core/lean";
import { clamp, damp, lerp, smooth } from "../core/math";
import { fetchBitmap, fullScreenTriangle, linkProgram } from "../core/program";
import { HERO_FRAGMENT, HERO_SKY, HERO_VERTEX } from "./shader";

export interface HeroController {
  /** Pointer in client pixels, or null when it leaves. */
  point(position: { x: number; y: number } | null): void;
  setScroll(amount: number): void;
}

interface Options {
  image: HTMLImageElement;
  reliefSrc: string;
  contoursSrc: string;
  /** Called with the light's position in portrait coordinates, a few times a second. */
  onLight(u: number, v: number): void;
}

export async function createHero(canvas: HTMLCanvasElement, signal: AbortSignal, options: Options): Promise<StageScene & HeroController> {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl) throw new Error("WebGL2 is not available");
  const [relief, contours] = await Promise.all([
    fetchBitmap(options.reliefSrc, signal, { colorSpaceConversion: "none" }),
    fetchBitmap(options.contoursSrc, signal, { colorSpaceConversion: "none" }),
    options.image.decode().catch(() => undefined),
  ]);
  if (signal.aborted) throw new DOMException("Aborted", "AbortError");

  const [program, skyProgram] = await Promise.all([linkProgram(gl, HERO_VERTEX, HERO_FRAGMENT, signal), linkProgram(gl, HERO_VERTEX, HERO_SKY, signal)]);
  const buffer = fullScreenTriangle(gl, program);

  // Ten bits a channel, so the slow gradients stay free of bands.
  const sky = { texture: gl.createTexture(), frame: gl.createFramebuffer(), width: 1, height: 1 };
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_2D, sky.texture);
  for (const [name, value] of [
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
  ])
    gl.texParameteri(gl.TEXTURE_2D, name, value);
  gl.bindFramebuffer(gl.FRAMEBUFFER, sky.frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sky.texture, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const texture = (unit: number, source: TexImageSource, premultiply: boolean, mipmaps: boolean) => {
    const handle = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, handle);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (mipmaps) gl.generateMipmap(gl.TEXTURE_2D);
    return handle;
  };
  // The photograph is taken from the <img> that is already on the page.
  const photo = texture(0, options.image, true, true);
  const geometry = texture(1, relief, false, false);
  const phase = texture(2, contours, false, false);
  relief.close();
  contours.close();

  const skyUniforms = { res: gl.getUniformLocation(skyProgram, "uRes"), time: gl.getUniformLocation(skyProgram, "uTime"), tall: gl.getUniformLocation(skyProgram, "uTall") };
  gl.useProgram(program);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const u = {
    res: uniform("uRes"),
    rect: uniform("uRect"),
    light: uniform("uLight"),
    shift: uniform("uShift"),
    amount: uniform("uAmount"),
    time: uniform("uTime"),
    scroll: uniform("uScroll"),
    tall: uniform("uTall"),
  };
  gl.uniform1i(uniform("uPhoto"), 0);
  gl.uniform1i(uniform("uRelief"), 1);
  gl.uniform1i(uniform("uContours"), 2);
  gl.uniform1i(uniform("uSky"), 3);

  let box = { left: 0, top: 0, width: 1, height: 1 };
  let view = { left: 0, top: 0, width: 1, height: 1 };
  let ratio = 1;
  let start = -1;
  let scroll = 0;
  let pointer: { x: number; y: number } | null = null;
  let held = 0;
  let since = 1;
  const light = { x: -0.25, y: 0.34 };
  const shift = { x: 0, y: 0 };
  const { tilt, lean, move: follow } = createLean();

  const measure = () => {
    const host = canvas.getBoundingClientRect();
    const image = options.image.getBoundingClientRect();
    view = { left: host.left, top: host.top, width: host.width, height: host.height };
    box = { left: image.left - host.left, top: image.top - host.top, width: image.width, height: image.height };
  };

  return {
    point(position) {
      if (position) {
        const host = canvas.getBoundingClientRect();
        pointer = { x: position.x - host.left, y: position.y - host.top };
        held = 2.6;
      } else {
        held = Math.min(held, 0.6);
      }
    },
    setScroll(amount) {
      scroll = clamp(amount);
    },
    lean,
    resize(width, height, dpr) {
      ratio = dpr;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const scale = Math.min(0.25, 300 / Math.max(width, height));
      sky.width = Math.ceil(width * scale);
      sky.height = Math.ceil(height * scale);
      gl.activeTexture(gl.TEXTURE3);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB10_A2, sky.width, sky.height, 0, gl.RGBA, gl.UNSIGNED_INT_2_10_10_10_REV, null);
      measure();
    },
    update(time, delta) {
      if (start < 0) start = time;
      const t = time - start;
      held = Math.max(0, held - delta);

      // First a single sweep across the face, then the visitor's hand, then a slow idle.
      const sweep = smooth(0.25, 2.2, t);
      let gx: number;
      let gy: number;
      if (pointer && held > 0) {
        gx = clamp((pointer.x - box.left) / box.width, -0.1, 1.02);
        gy = clamp((pointer.y - box.top) / box.height, 0.12, 0.8);
      } else {
        const idle = t * 0.32;
        gx = t < 2.6 ? -0.25 + sweep * 0.87 : 0.5 + Math.cos(idle) * 0.13;
        gy = 0.38 + Math.sin(idle * 1.3) * 0.07;
      }
      const rate = pointer && held > 0 ? 6 : t < 2.6 ? 9 : 1.6;
      light.x = damp(light.x, gx, rate, delta);
      light.y = damp(light.y, gy, rate, delta);
      const sx = pointer && held > 0 ? (pointer.x / view.width) * 2 - 1 : Math.sin(t * 0.3) * 0.45;
      const sy = pointer && held > 0 ? (pointer.y / view.height) * 2 - 1 : Math.cos(t * 0.24) * 0.35;
      shift.x = damp(shift.x, sx, 2.6, delta);
      shift.y = damp(shift.y, sy, 2.6, delta);

      // Tilted, she stands out from the sky and the light runs to the edge that comes closer. A finger on the picture goes first.
      follow(delta, pointer && held > 0 ? 0 : 1);
      // It never runs further than her face, or there would be nothing left for it to show.
      const lit = { x: lerp(light.x, 0.53, Math.abs(tilt.x)) - tilt.x * 0.21, y: light.y - tilt.y * 0.2 };
      // Where the photograph ends at the edge of the screen, it can only move in from there.
      const slide = Math.max(tilt.x * 9, view.width - box.left - box.width);

      const tall = view.width / view.height < 1 ? 1 : 0;
      gl.useProgram(skyProgram);
      gl.bindFramebuffer(gl.FRAMEBUFFER, sky.frame);
      gl.viewport(0, 0, sky.width, sky.height);
      gl.uniform2f(skyUniforms.res, sky.width, sky.height);
      gl.uniform1f(skyUniforms.time, t);
      gl.uniform1f(skyUniforms.tall, tall);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.useProgram(program);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.res, canvas.width, canvas.height);
      gl.uniform4f(u.rect, (box.left + slide) * ratio, (box.top + tilt.y * 6) * ratio, box.width * ratio, box.height * ratio);
      gl.uniform2f(u.light, lit.x, lit.y);
      gl.uniform2f(u.shift, shift.x + tilt.x * 1.3, shift.y + tilt.y * 1.2);
      gl.uniform1f(u.amount, smooth(0.1, 0.9, t));
      gl.uniform1f(u.time, t);
      gl.uniform1f(u.scroll, scroll);
      gl.uniform1f(u.tall, tall);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      since += delta;
      if (since > 0.11) {
        since = 0;
        options.onLight(lit.x, lit.y);
      }
    },
    dispose() {
      gl.deleteTexture(photo);
      gl.deleteTexture(geometry);
      gl.deleteTexture(phase);
      gl.deleteTexture(sky.texture);
      gl.deleteFramebuffer(sky.frame);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteProgram(skyProgram);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
