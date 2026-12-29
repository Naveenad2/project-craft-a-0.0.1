import * as THREE from "three";
import type { StageScene } from "../core/engine";
import { createLean } from "../core/lean";
import { clamp, damp, lerp, smooth } from "../core/math";
import { fetchBitmap } from "../core/program";
import { createRenderer, studioEnvironment, warmUp } from "../core/studio";
import type { Surface } from "../scenes";
import type { Act } from "./acts";
import { createBlock } from "./block";
import { createEffects } from "./effects";
import { createFollicles } from "./follicles";
import { createSharedUniforms } from "./shared";
import { createVessels } from "./vessels";

export type Wavelength = 810 | 940 | 1060;

export interface SkinBlockController {
  /** Scroll position through the descent, 0 to 1. */
  setProgress(progress: number): void;
  setPointer(x: number, y: number): void;
  drag(dx: number, dy: number): void;
  release(): void;
  setWavelength(nm: Wavelength): void;
}

export interface SkinBlockOptions {
  reducedMotion: boolean;
  compact: boolean;
  /** Keep the block in the middle instead of leaving room for text. */
  centred?: boolean;
  /** Which treatment to act out. Defaults to the full descent. */
  act?: Act;
}

interface Shot {
  at: number;
  target: readonly [number, number, number];
  yaw: number;
  pitch: number;
  distance: number;
  key: number;
}

/** Camera positions down through the block. `at` is scroll progress. */
const SHOTS: readonly Shot[] = [
  { at: 0.0, target: [0.1, -1.9, 0.2], yaw: 0.56, pitch: 0.34, distance: 17.4, key: 1 },
  { at: 0.09, target: [0.1, -1.8, 0.2], yaw: 0.46, pitch: 0.32, distance: 16.2, key: 1 },
  { at: 0.19, target: [-0.35, 0.12, 0.9], yaw: 0.34, pitch: 0.3, distance: 5.6, key: 1.05 },
  { at: 0.37, target: [-0.25, -0.42, 1.8], yaw: 0.2, pitch: 0.12, distance: 4.2, key: 0.95 },
  { at: 0.55, target: [0.05, -1.12, 1.8], yaw: 0.22, pitch: 0.12, distance: 6.3, key: 0.86 },
  { at: 0.73, target: [-0.75, -1.3, 1.8], yaw: -0.18, pitch: 0.1, distance: 8.7, key: 0.72 },
  { at: 0.89, target: [1.2, -1.35, 1.8], yaw: 0.34, pitch: 0.2, distance: 7.6, key: 0.86 },
  { at: 1.0, target: [0.1, -1.9, 0.2], yaw: 0.66, pitch: 0.4, distance: 17.2, key: 1 },
];

/** Station and framing for treatments that are shown on their own. */
const ACTS: Partial<Record<Act, { progress: number; shot?: Omit<Shot, "at"> }>> = {
  vortex: { progress: 0.19 },
  peel: { progress: 0.19, shot: { target: [-0.3, 0.2, 0.8], yaw: 0.36, pitch: 0.3, distance: 5.9, key: 1.05 } },
  pulse: { progress: 0.37 },
  electro: { progress: 0.37, shot: { target: [0.02, 0.02, 1.4], yaw: 0.3, pitch: 0.2, distance: 3.3, key: 1 } },
  needles: { progress: 0.55 },
  meso: { progress: 0.55, shot: { target: [0.05, -0.55, 1.8], yaw: 0.24, pitch: 0.15, distance: 5.2, key: 0.95 } },
  laser: { progress: 0.73 },
  prp: { progress: 0.73, shot: { target: [-1.05, -1.9, 1.8], yaw: 0.16, pitch: 0.1, distance: 6.6, key: 0.92 } },
  assess: { progress: 0.73, shot: { target: [-0.35, -1.0, 1.5], yaw: 0.26, pitch: 0.17, distance: 9.8, key: 1 } },
  filler: { progress: 0.93, shot: { target: [1.2, -1.35, 1.8], yaw: 0.34, pitch: 0.2, distance: 7.6, key: 0.86 } },
  botox: { progress: 0.89, shot: { target: [0.75, -1.95, 1.8], yaw: 0.3, pitch: 0.16, distance: 10.6, key: 0.95 } },
};

function shotAt(progress: number) {
  let i = 0;
  while (i < SHOTS.length - 2 && progress > SHOTS[i + 1].at) i++;
  const a = SHOTS[i];
  const b = SHOTS[i + 1];
  // Hold on each station, move decisively between them.
  const t = smooth(0.2, 0.86, (progress - a.at) / (b.at - a.at));
  const mix = (k: "yaw" | "pitch" | "distance" | "key") => lerp(a[k], b[k], t);
  return {
    target: [0, 1, 2].map((n) => lerp(a.target[n], b.target[n], t)),
    yaw: mix("yaw"),
    pitch: mix("pitch"),
    distance: mix("distance"),
    key: mix("key"),
  };
}

async function loadRelief(renderer: THREE.WebGLRenderer, signal: AbortSignal) {
  // An ImageBitmap decodes away from the main thread. It has to be turned over here, WebGL will not do it.
  const texture = new THREE.Texture(await fetchBitmap("/textures/skin-relief.webp", signal, { imageOrientation: "flipY", colorSpaceConversion: "none" }));
  texture.flipY = false;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  texture.needsUpdate = true;
  return texture;
}

const WAVELENGTHS: Record<Wavelength, { depth: number; color: string }> = {
  810: { depth: 0.95, color: "#ff5a45" },
  940: { depth: 1.35, color: "#ff9a3d" },
  1060: { depth: 2.1, color: "#ffc987" },
};

export async function createSkinBlock(
  canvas: Surface,
  signal: AbortSignal,
  options: SkinBlockOptions,
): Promise<StageScene & SkinBlockController> {
  const renderer = createRenderer(canvas);
  renderer.toneMappingExposure = 1.08;
  const relief = await loadRelief(renderer, signal);
  if (signal.aborted) {
    relief.dispose();
    renderer.dispose();
    throw new DOMException("Aborted", "AbortError");
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  const environment = studioEnvironment(
    renderer,
    [
      { position: [-4.5, 5, 5], size: [4.4, 3.4], color: "#ffe6cb", intensity: 4.2 },
      { position: [6, 2.6, 3.4], size: [2.4, 6], color: "#ffd9bf", intensity: 3.4 },
      { position: [5.5, 1.2, -3.6], size: [1.3, 6], color: "#8fd0ea", intensity: 5 },
      { position: [-6, 0.5, -1], size: [1.6, 6], color: "#5bbdb2", intensity: 3.2 },
      { position: [1.5, 6.5, -1.5], size: [5, 2.6], color: "#eaf2fb", intensity: 2.2 },
      // Low window behind the block: what a hydrated surface reflects at a grazing angle.
      { position: [0.5, 2.5, -7], size: [9, 2], color: "#f7f4ee", intensity: 2.1 },
      // Broad dim fill in front, so metal and gel have something to mirror.
      { position: [0.5, 0.6, 9], size: [8, 4.5], color: "#e9eef2", intensity: 0.85 },
    ],
    "#274058",
    0.55,
  );
  scene.environment = environment.texture;

  const shared = createSharedUniforms(relief);
  const block = createBlock(renderer, shared, options.compact);
  const follicles = createFollicles(shared, options.compact);
  const vessels = createVessels(shared, options.compact);
  const act = options.act ?? "descent";
  const staged = ACTS[act];
  const effects = createEffects(shared, options.compact, act);
  scene.add(block.group, follicles.group, vessels.group, effects.group);

  const key = new THREE.DirectionalLight("#ffe2c2", 3.1);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(options.compact ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -4.2, right: 4.2, top: 4.2, bottom: -4.2, near: 1, far: 18 });
  key.shadow.bias = -0.0008;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 4;
  scene.add(key, key.target);

  let progress = staged?.progress ?? 0;
  let eased = progress;
  let width = 1;
  let height = 1;
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const spin = { yaw: 0, pitch: 0, syaw: 0, spitch: 0, held: false };
  const { tilt, lean, move: follow } = createLean();
  let wavelength: Wavelength = 940;
  let first = true;
  const beamColor = new THREE.Color(WAVELENGTHS[940].color);
  let beamDepth = WAVELENGTHS[940].depth;
  const target = new THREE.Vector3();

  camera.position.set(6, 4, 14);
  camera.lookAt(0, -1.5, 0);
  camera.updateMatrixWorld();
  await warmUp(renderer, scene, camera, signal);

  return {
    setProgress(value) {
      progress = clamp(value);
    },
    setPointer(x, y) {
      pointer.x = x;
      pointer.y = y;
    },
    lean,
    drag(dx, dy) {
      spin.held = true;
      spin.yaw = clamp(spin.yaw - dx * 0.005, -1.15, 1.0);
      spin.pitch = clamp(spin.pitch + dy * 0.003, -0.3, 0.75);
    },
    release() {
      spin.held = false;
    },
    setWavelength(nm) {
      wavelength = nm;
    },
    resize(w, h, dpr) {
      width = w;
      height = h;
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Leave room for the text: beside the block on wide screens, below it on tall ones.
      if (options.centred) camera.clearViewOffset();
      else if (w / h > 1.05) camera.setViewOffset(w, h, -w * 0.19, 0, w, h);
      else camera.setViewOffset(w, h, 0, h * 0.17, w, h);
      camera.updateProjectionMatrix();
    },
    update(time, delta) {
      eased = first || options.reducedMotion ? progress : damp(eased, progress, 5.5, delta);
      first = false;
      pointer.sx = damp(pointer.sx, pointer.x, 3, delta);
      pointer.sy = damp(pointer.sy, pointer.y, 3, delta);
      follow(delta);
      if (!spin.held) {
        spin.yaw = damp(spin.yaw, 0, 0.9, delta);
        spin.pitch = damp(spin.pitch, 0, 0.9, delta);
      }
      spin.syaw = damp(spin.syaw, spin.yaw, 7, delta);
      spin.spitch = damp(spin.spitch, spin.pitch, 7, delta);

      const shot = staged?.shot ?? shotAt(eased);
      const aspect = width / height;
      const wide = clamp((shot.distance - 5) / 8);
      const fit = aspect > 1.05 ? 1 + Math.max(0, 1.55 - aspect) * 0.5 : lerp(1.08, 1.72, wide) * (aspect < 0.6 ? 1.12 : 1);
      const sway = options.reducedMotion ? 0 : Math.sin(time * 0.35) * 0.035;
      // Tilted, the block turns with the phone or tablet as if it stood on it.
      const yaw = shot.yaw + spin.syaw + pointer.sx * 0.1 + sway - tilt.x * 0.26;
      const pitch = clamp(shot.pitch + spin.spitch - pointer.sy * 0.05 + tilt.y * 0.16, -0.12, 1.2);
      const distance = shot.distance * fit;
      target.set(shot.target[0], shot.target[1], shot.target[2]);
      camera.position.set(
        target.x + Math.sin(yaw) * Math.cos(pitch) * distance,
        target.y + Math.sin(pitch) * distance,
        target.z + Math.cos(yaw) * Math.cos(pitch) * distance,
      );
      camera.lookAt(target);
      camera.updateMatrixWorld();

      // Raking key from the upper left; the cursor leans it across the relief.
      key.position.set(-4.6 + pointer.sx * 3.2 - tilt.x * 2.4, 6.2 + pointer.sy * 1.6 + tilt.y * 1.2, 5.4);
      key.target.position.set(0, -1.2, 0.8);
      key.intensity = 3.1 * shot.key;
      scene.environmentIntensity = 0.62 * shot.key;
      shared.uKeyLevel.value = shot.key;
      shared.uKeyView.value.copy(key.position).sub(key.target.position).normalize().transformDirection(camera.matrixWorldInverse);
      shared.uTime.value = options.reducedMotion ? 1.4 : time;

      const next = WAVELENGTHS[wavelength];
      beamDepth = damp(beamDepth, next.depth, 4, delta);
      beamColor.lerp(new THREE.Color(next.color), 1 - Math.exp(-4 * delta));
      effects.update({ progress: eased, time: options.reducedMotion ? 1.4 : time, delta, beamDepth, beamColor, still: options.reducedMotion, hair: follicles.uniforms, setHairShadow: follicles.setHairShadow });

      renderer.render(scene, camera);
    },
    dispose() {
      block.dispose();
      follicles.dispose();
      vessels.dispose();
      effects.dispose();
      relief.dispose();
      environment.dispose();
      key.shadow.map?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
