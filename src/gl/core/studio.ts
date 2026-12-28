import * as THREE from "three";
import type { Surface } from "../scenes";

export interface Softbox {
  position: [number, number, number];
  size: [number, number];
  color: THREE.ColorRepresentation;
  intensity: number;
}

/**
 * Photographs a small room of emissive panels into an environment map, so
 * materials reflect real softbox shapes rather than a generic HDRI.
 */
export function studioEnvironment(
  renderer: THREE.WebGLRenderer,
  boxes: Softbox[],
  ambient: THREE.ColorRepresentation,
  ambientIntensity = 1,
): THREE.WebGLRenderTarget {
  const room = new THREE.Scene();
  room.background = new THREE.Color(ambient).multiplyScalar(ambientIntensity);
  const disposables: { dispose(): void }[] = [];
  for (const box of boxes) {
    const geometry = new THREE.PlaneGeometry(...box.size);
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(box.color).multiplyScalar(box.intensity),
      side: THREE.DoubleSide,
    });
    const panel = new THREE.Mesh(geometry, material);
    panel.position.set(...box.position);
    panel.lookAt(0, 0, 0);
    room.add(panel);
    disposables.push(geometry, material);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(room, 0.025);
  pmrem.dispose();
  disposables.forEach((d) => d.dispose());
  return target;
}

export function createRenderer(canvas: Surface, alpha = true): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  return renderer;
}

const drawable = (object: THREE.Object3D) => object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Line;

/**
 * Compiles every material, then draws the parts one at a time, a frame apart. The graphics driver
 * finishes its own work on first use, and doing all of it at once would hold up the whole page.
 */
export async function warmUp(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, signal: AbortSignal) {
  await renderer.compileAsync(scene, camera);
  const seen = new Map<THREE.Object3D, boolean>();
  scene.traverse((object) => {
    seen.set(object, object.visible);
    object.visible = !drawable(object);
  });
  for (const object of seen.keys()) {
    if (!drawable(object)) continue;
    if (signal.aborted) break;
    object.visible = true;
    renderer.render(scene, camera);
    object.visible = false;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  seen.forEach((visible, object) => {
    object.visible = visible;
  });
}

/** Shared GLSL: cheap, stable value noise and fbm. */
export const NOISE_GLSL = /* glsl */ `
float h13(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 h33(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float vnoise(vec3 p){
  vec3 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+17.1; a*=.5; } return s; }
`;
