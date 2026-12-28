import * as THREE from "three";
import { NOISE_GLSL } from "../core/studio";
import { BLOCK, CREASE, FOLLICLES, FRONT } from "./anatomy";

/** Number of needles visible in the cut face at the microneedling station. */
export const TIPS = 6;

/** One set of uniforms drives every material, so all parts react to the same event. */
export function createSharedUniforms(relief: THREE.Texture) {
  return {
    uTime: { value: 0 },
    uRelief: { value: relief },
    /** Baked front face; its alpha is the height that embedded parts sit on. */
    uFront: { value: null as THREE.Texture | null },
    /** 0 = crease present, 1 = lifted by the gel. */
    uFill: { value: 0 },
    /** Hydration film on the surface. */
    uWet: { value: 0 },
    /** 0 = uneven pigment, 1 = evened out. */
    uTone: { value: 0 },
    uKeyView: { value: new THREE.Vector3(0, 0, 1) },
    uKeyLevel: { value: 1 },
    uExits: { value: FOLLICLES.map((f) => new THREE.Vector3(f.exit[0], f.z, f.radius)) },
    uTips: { value: Array.from({ length: TIPS }, () => new THREE.Vector3(0, 9, FRONT)) },
    uRf: { value: 0 },
    /** Diode light in tissue: x position, strength, penetration depth, spread. */
    uBeam: { value: new THREE.Vector4(-0.9, 0, 1.5, 0.5) },
    uBeamColor: { value: new THREE.Color("#ff6a4d") },
    /** Toning pulse: x position, strength. */
    uPulse: { value: new THREE.Vector2(0, 0) },
    /** Gel deposit: centre and radius, for the shading around it. */
    uGel: { value: new THREE.Vector4(CREASE.x, -1.95, FRONT, 0) },
  };
}
export type SharedUniforms = ReturnType<typeof createSharedUniforms>;

const f1 = (v: number) => v.toFixed(4);

/** Shape of the living surface. Used by every mesh that touches it. */
export const SURFACE_GLSL = /* glsl */ `
uniform float uFill;
uniform vec3 uExits[${FOLLICLES.length}];
float creaseMask(vec2 q){
  float d = (q.x - ${f1(CREASE.x)} - (q.y - ${f1(FRONT)}) * ${f1(CREASE.slope)}) / ${f1(CREASE.width)};
  return exp(-d*d) * clamp((q.y + ${f1(FRONT)}) / 1.1 + .25, 0., 1.);
}
float creaseSoft(vec2 q){
  float d = (q.x - ${f1(CREASE.x)} - (q.y - ${f1(FRONT)}) * ${f1(CREASE.slope)}) / 1.05;
  return exp(-d*d) * clamp((q.y + ${f1(FRONT)}) / 1.4 + .2, 0., 1.);
}
float surfaceLift(vec2 q){
  float s = .045 * (vnoise(vec3(q * .8, 1.7)) * 2. - 1.);
  s -= ${f1(CREASE.depth)} * creaseMask(q) * (1. - uFill);
  s -= .10 * creaseSoft(q) * (1. - uFill);
  s += .055 * creaseSoft(q) * uFill;
  return s;
}
float ostium(vec2 q){
  float o = 0.;
  for (int i = 0; i < ${FOLLICLES.length}; i++) { vec2 d = q - uExits[i].xy; float r = uExits[i].z * 3.1; o += exp(-dot(d,d) / (r*r)); }
  return o;
}
`;

export const BULGE = 0.13;

/** Seats a point that lies on the front cut onto the displaced tissue. */
export const SEAT_GLSL = /* glsl */ `
uniform sampler2D uFront;
vec2 faceUv(vec3 p){
  return clamp(vec2((p.x + ${f1(BLOCK.width / 2)}) / ${f1(BLOCK.width)}, (p.y - ${f1(BLOCK.bottom)}) / ${f1(-BLOCK.bottom)}), .002, .998);
}
float seat(vec3 p, float lod){
  float hh = textureLod(uFront, faceUv(p), lod).a;
  return (hh - .12) * ${f1(BULGE)} * step(${f1(FRONT - 0.6)}, p.z);
}
`;

/** CPU mirror of `surfaceLift`, used to place effects on the surface. */
export function surfaceLift(x: number, z: number, fill: number, noise: (x: number, y: number, z: number) => number) {
  const at = (width: number, lo: number, k: number) => {
    const d = (x - CREASE.x - (z - FRONT) * CREASE.slope) / width;
    return Math.exp(-d * d) * Math.min(1, Math.max(0, (z + FRONT) / k + lo));
  };
  const soft = at(1.05, 0.2, 1.4);
  return (
    0.045 * (noise(x * 0.8, z * 0.8, 1.7) * 2 - 1) -
    CREASE.depth * at(CREASE.width, 0.25, 1.1) * (1 - fill) -
    0.1 * soft * (1 - fill) +
    0.055 * soft * fill
  );
}

export const COMMON_GLSL = NOISE_GLSL;

type Shader = Parameters<THREE.Material["onBeforeCompile"]>[0];

/** Small helper so material patches stay readable and fail loudly when three.js changes. */
export function patch(shader: Shader, stage: "vertexShader" | "fragmentShader", token: string, code: string) {
  const include = `#include <${token}>`;
  if (!shader[stage].includes(include)) throw new Error(`Missing shader chunk: ${token}`);
  shader[stage] = shader[stage].replace(include, code.replaceAll("@", include));
}
