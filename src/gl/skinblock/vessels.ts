import * as THREE from "three";
import { mulberry32, smooth } from "../core/math";
import { bezier, BLOCK, FOLLICLES, FRONT, junction, vnoise } from "./anatomy";
import { COMMON_GLSL, patch, SEAT_GLSL, SURFACE_GLSL, type SharedUniforms } from "./shared";
import { buildTubes, type TubeSpec } from "./tubes";

const half = BLOCK.width / 2;

/** Vessels run on the cut face and slip behind follicles instead of crossing them. */
function onFace(x: number, y: number, proud: number) {
  let dip = 0;
  for (const f of FOLLICLES) {
    if (f.z !== FRONT || y < f.bulb[1] - 0.12) continue;
    // Horizontal distance to the follicle at this height.
    let best = 9;
    for (let i = 0; i <= 14; i++) {
      const [bx, by] = bezier(f, i / 14);
      best = Math.min(best, Math.hypot(bx - x, (by - y) * 0.8));
    }
    dip = Math.max(dip, 1 - smooth(0.1, 0.62, best));
  }
  return FRONT + proud - dip * 0.26;
}

type P = readonly [number, number];

function run(points: readonly P[], r0: number, r1: number, kind: number, seed: number): TubeSpec {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, "centripetal");
  const length = curve.getLength();
  const wander = Math.min(0.2, 0.05 + r0 * 1.6);
  return {
    segments: Math.max(12, Math.round(length * 30)),
    radial: r0 > 0.03 ? 16 : 8,
    path: (t) => {
      const p = curve.getPoint(t);
      // Tortuous at two scales, pinned at both ends so branches stay connected.
      const pin = Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 0.4;
      p.x += ((vnoise(t * length * 2.1, seed, 1) - 0.5) * wander + (vnoise(t * length * 6, seed, 21) - 0.5) * wander * 0.35) * pin;
      p.y += ((vnoise(t * length * 2.1, seed, 5) - 0.5) * wander + (vnoise(t * length * 6, seed, 25) - 0.5) * wander * 0.35) * pin;
      // Two thirds sunk into the tissue.
      p.z = onFace(p.x, p.y, 0.012);
      return p;
    },
    radius: (t) => (r0 + (r1 - r0) * t) * (0.86 + 0.28 * vnoise(t * length * 2.6, seed, 13)),
    info: (t) => [kind, t * length, seed, r0],
  };
}

export function createVessels(shared: SharedUniforms, compact: boolean) {
  const random = mulberry32(17);
  const specs: TubeSpec[] = [];
  // Deep plexus along the border with the subcutis.
  const arteryY = (x: number) => -2.47 - 0.07 * Math.sin(x * 1.7 + 0.6);
  const veinY = (x: number) => -2.72 - 0.08 * Math.sin(x * 1.5 + 0.2);
  const along = (f: (x: number) => number) => Array.from({ length: 8 }, (_, i) => {
    const x = -half + 0.02 + (i / 7) * (BLOCK.width - 0.04);
    return [x, f(x)] as const;
  });
  specs.push(run(along(arteryY), 0.058, 0.05, 0, 1));
  specs.push(run(along(veinY), 0.074, 0.066, 1, 2));
  // Superficial plexus under the papillae.
  const upperArtery = (x: number) => -1.0 - 0.05 * Math.sin(x * 2.1);
  const upperVein = (x: number) => -1.13 - 0.05 * Math.sin(x * 1.9 + 0.5);
  specs.push(run(along(upperArtery), 0.019, 0.017, 0, 3));
  specs.push(run(along(upperVein), 0.024, 0.021, 1, 4));
  // Ascending branches, leaving the deep vessels and joining the upper ones.
  for (const [x, drift, kind] of [[-0.5, 0.26, 0], [-0.3, 0.2, 1], [1.24, 0.34, 0], [1.5, 0.26, 1], [2.36, -0.14, 0], [-2.0, 0.14, 1]] as const) {
    const from = kind ? veinY(x) : arteryY(x);
    const to = kind ? upperVein(x + drift) : upperArtery(x + drift);
    const at = (k: number) => from + (to - from) * k;
    specs.push(run([[x, from], [x + drift * 0.05, at(0.3)], [x + drift * 0.75, at(0.66)], [x + drift, to]], 0.034, 0.018, kind, 10 + x * 3));
    // Side twig feeding the mid dermis.
    const s = drift > 0 ? 1 : -1;
    specs.push(run([[x + drift * 0.4, at(0.48)], [x + s * 0.34, at(0.56)], [x + s * 0.56, at(0.7)]], 0.015, 0.006, kind, 30 + x * 3));
  }
  // Capillary loops: one hairpin per papilla, arterial limb up, venous limb down.
  const loops = compact ? 14 : 26;
  for (let i = 0; i < loops; i++) {
    const x = -half + 0.16 + ((i + 0.6 * random()) / loops) * (BLOCK.width - 0.32);
    const top = junction(x, FRONT) - 0.045;
    if (top < -0.62) continue;
    const w = 0.016 + random() * 0.014;
    const lean = (random() - 0.5) * 0.12;
    specs.push(run([[x - w - lean, upperArtery(x)], [x - w * 1.4 - lean * 0.5, (top - 1.0) / 2], [x - w, top - 0.06], [x, top]], 0.0082, 0.0062, 0, 40 + i));
    specs.push(run([[x, top], [x + w, top - 0.06], [x + w * 1.6 - lean * 0.5, (top - 1.06) / 2], [x + w * 2 - lean, upperVein(x)]], 0.0062, 0.0092, 1, 70 + i));
  }

  const geometry = buildTubes(specs);
  const material = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    patch(shader, "vertexShader", "common", `@\nattribute vec4 aInfo; varying vec4 vInfo; varying vec3 vObj; ${COMMON_GLSL}\n${SURFACE_GLSL}\n${SEAT_GLSL}`);
    patch(shader, "vertexShader", "begin_vertex", `@\ntransformed.z += seat(position, aInfo.w > .03 ? 4. : 2.5); transformed.y += surfaceLift(position.xz) * smoothstep(-1.9, 0., position.y); vInfo = aInfo; vObj = position;`);
    patch(shader, "fragmentShader", "common", `@\nvarying vec4 vInfo; varying vec3 vObj; uniform float uTime, uKeyLevel; uniform vec3 uKeyView; ${COMMON_GLSL}`);
    patch(
      shader,
      "fragmentShader",
      "color_fragment",
      `@
      vec3 artery = vec3(.43,.040,.034), vein = vec3(.130,.105,.190);
      diffuseColor.rgb = mix(artery, vein, step(.5, vInfo.x)) * (.70 + .60 * vnoise(vObj * 9.));
      // Thin walls take on the colour of the tissue around them.
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.52,.17,.15), .30 * (1. - smoothstep(.01,.05,vInfo.w)));`,
    );
    patch(
      shader,
      "fragmentShader",
      "opaque_fragment",
      `
      // Pressure wave: arteries carry it out, veins return it more slowly.
      float dir = mix(1., -.55, step(.5, vInfo.x));
      float wave = pow(.5 + .5 * sin(vInfo.y * 2.1 - uTime * 2.3 * dir), 14.);
      float rim = pow(1. - clamp(dot(normalize(normal), normalize(vViewPosition)), 0., 1.), 2.);
      outgoingLight += diffuseColor.rgb * (wave * .8 + .22) * uKeyLevel;
      outgoingLight = mix(outgoingLight, vec3(.44,.15,.125) * uKeyLevel, rim * .55);
      @`,
    );
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  return {
    group: mesh,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
