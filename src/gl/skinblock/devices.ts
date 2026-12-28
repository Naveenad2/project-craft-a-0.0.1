import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { FRONT } from "./anatomy";
import { TIPS } from "./shared";

export function createDeviceMaterials() {
  const steel = new THREE.MeshPhysicalMaterial({ color: "#d6dce1", metalness: 1, roughness: 0.26, envMapIntensity: 1.9 });
  const gold = new THREE.MeshPhysicalMaterial({ color: "#f3c066", metalness: 1, roughness: 0.24, envMapIntensity: 2.6 });
  const shell = new THREE.MeshPhysicalMaterial({ color: "#e9ecf0", roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.18 });
  const navy = new THREE.MeshPhysicalMaterial({ color: "#0b2f50", roughness: 0.36, clearcoat: 0.8, clearcoatRoughness: 0.14 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: "#dff2f8",
    roughness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    depthWrite: false,
    specularIntensity: 1,
    envMapIntensity: 2.2,
  });
  // Glass is most visible where it turns away from the eye.
  glass.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float edgeGlass = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.4);
       outgoingLight += vec3(.55,.78,.86) * edgeGlass * .35;
       diffuseColor.a = clamp(.10 + edgeGlass * .75 + dot(totalSpecular, vec3(.4)), 0., .95);
       #include <opaque_fragment>`,
    );
  };
  const gel = new THREE.MeshPhysicalMaterial({
    color: "#c4e4ec",
    roughness: 0.07,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.8,
    envMapIntensity: 1.5,
  });
  gel.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `vec3 gn = normalize(normal), gv = normalize(vViewPosition);
       float f = pow(1. - clamp(dot(gn, gv), 0., 1.), 1.8);
       // Light gathers on the far side of a clear gel, opposite the highlight.
       float caustic = pow(clamp(dot(gn, normalize(vec3(.55,-.7,.35))), 0., 1.), 2.2);
       outgoingLight += vec3(.62,.86,.92) * (caustic * .55 + f * .28);
       outgoingLight = mix(outgoingLight, vec3(.60,.80,.86), .18);
       diffuseColor.a = clamp(.70 + f * .3 + dot(totalSpecular, vec3(.3)), 0., .985);
       #include <opaque_fragment>`,
    );
  };
  const all = { steel, gold, shell, navy, glass, gel };
  return { ...all, dispose: () => Object.values(all).forEach((m) => m.dispose()) };
}
type Materials = ReturnType<typeof createDeviceMaterials>;

const lathe = (points: readonly (readonly [number, number])[], segments = 72) =>
  new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segments);

/** Vortex tip: a clear cup whose spiral channels spin fluid across the skin. */
export function vortexTip(m: Materials) {
  const group = new THREE.Group();
  const outer = lathe([
    [0.5, 0.0], [0.56, 0.015], [0.6, 0.06], [0.6, 0.16], [0.57, 0.26], [0.47, 0.42], [0.4, 0.56], [0.37, 0.75], [0.36, 1.25],
  ]);
  const inner = lathe([[0.5, 0.0], [0.46, 0.04], [0.45, 0.18], [0.36, 0.38], [0.29, 0.56], [0.27, 1.25]]);
  group.add(new THREE.Mesh(outer, m.glass), new THREE.Mesh(inner, m.glass));
  // Spiral channels moulded into the rim.
  for (let i = 0; i < 3; i++) {
    const a0 = (i / 3) * Math.PI * 2;
    const curve = new THREE.CatmullRomCurve3(
      Array.from({ length: 16 }, (_, k) => {
        const t = k / 15;
        const r = 0.53 - t * 0.27;
        const a = a0 + t * 3.6;
        return new THREE.Vector3(Math.cos(a) * r, 0.07 + t * 0.36, Math.sin(a) * r);
      }),
    );
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.02, 8), m.glass));
  }
  const collar = new THREE.Mesh(lathe([[0.37, 1.18], [0.43, 1.2], [0.45, 1.25], [0.45, 1.5], [0.42, 1.55], [0.42, 4.2]]), m.shell);
  const ring = new THREE.Mesh(lathe([[0.452, 1.29], [0.466, 1.3], [0.466, 1.36], [0.452, 1.37]]), m.navy);
  collar.castShadow = true;
  group.add(collar, ring);
  return group;
}

/** Fractional RF cartridge: insulated gold needles under a compact housing. */
export function needleCartridge(m: Materials, compact: boolean) {
  const group = new THREE.Group();
  const rows = compact ? 3 : 5;
  const pitch = 0.22;
  const length = 1.95;
  const shaft = lathe([[0.0001, 0], [0.006, 0.02], [0.017, 0.13], [0.019, 0.42], [0.019, 0.421]], 14);
  const sleeve = lathe([[0.019, 0.4], [0.0225, 0.42], [0.0225, length]], 14);
  const tips = new THREE.InstancedMesh(shaft, m.gold, TIPS * rows);
  const sleeves = new THREE.InstancedMesh(sleeve, m.steel, TIPS * rows);
  const matrix = new THREE.Matrix4();
  let i = 0;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < TIPS; c++, i++) {
      matrix.setPosition((c - (TIPS - 1) / 2) * pitch, 0, -r * pitch * 1.6);
      tips.setMatrixAt(i, matrix);
      sleeves.setMatrixAt(i, matrix);
    }
  tips.castShadow = sleeves.castShadow = true;
  tips.frustumCulled = sleeves.frustumCulled = false;
  const depth = rows * pitch * 1.6 + 0.25;
  const z = -((rows - 1) * pitch * 1.6) / 2;
  const plate = new THREE.Mesh(new RoundedBoxGeometry(TIPS * pitch + 0.16, 0.08, depth - 0.06, 4, 0.03), m.gold);
  plate.position.set(0, length + 0.02, z);
  const body = new THREE.Mesh(new RoundedBoxGeometry(TIPS * pitch + 0.42, 0.62, depth + 0.2, 6, 0.12), m.shell);
  body.position.set(0, length + 0.36, z);
  const band = new THREE.Mesh(new RoundedBoxGeometry(TIPS * pitch + 0.43, 0.07, depth + 0.21, 4, 0.03), m.navy);
  band.position.set(0, length + 0.5, z);
  const neck = new THREE.Mesh(new RoundedBoxGeometry(TIPS * pitch - 0.1, 3.4, depth - 0.3, 6, 0.16), m.shell);
  neck.position.set(0, length + 2.3, z);
  body.castShadow = neck.castShadow = true;
  group.add(tips, sleeves, plate, body, band, neck);
  return { group, pitch };
}

/** Diode handpiece: a chilled sapphire window in a metal frame. */
export function diodeHandpiece(m: Materials) {
  const group = new THREE.Group();
  const window_ = new THREE.Mesh(new RoundedBoxGeometry(1.24, 0.34, 0.95, 5, 0.05), m.glass);
  window_.position.y = 0.17;
  const frame = new THREE.Mesh(new RoundedBoxGeometry(1.46, 0.3, 1.16, 5, 0.09), m.steel);
  frame.position.y = 0.46;
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.72, 1.1, 1.42, 8, 0.24), m.shell);
  body.position.y = 1.08;
  const band = new THREE.Mesh(new RoundedBoxGeometry(1.735, 0.09, 1.435, 4, 0.04), m.navy);
  band.position.y = 0.82;
  const neck = new THREE.Mesh(new RoundedBoxGeometry(1.2, 3.2, 1.05, 8, 0.3), m.shell);
  neck.position.y = 3.0;
  for (const mesh of [frame, body, neck]) mesh.castShadow = true;
  group.add(window_, frame, body, band, neck);
  return group;
}

/** Fine needle on a glass syringe. The tip sits at the group origin, axis along +y. */
export function syringe(m: Materials) {
  const group = new THREE.Group();
  const needle = new THREE.Mesh(lathe([[0.0001, 0], [0.012, 0.09], [0.0165, 0.18], [0.0165, 3.1]], 16), m.steel);
  const hub = new THREE.Mesh(lathe([[0.0165, 2.98], [0.05, 3.02], [0.062, 3.1], [0.075, 3.36], [0.1, 3.4], [0.1, 3.56], [0.075, 3.6], [0.075, 3.7]], 40), m.shell);
  const barrel = new THREE.Mesh(lathe([[0.075, 3.62], [0.2, 3.74], [0.23, 3.82], [0.23, 7.4]], 56), m.glass);
  const content = new THREE.Mesh(lathe([[0.0001, 3.78], [0.17, 3.84], [0.195, 3.9], [0.195, 5.8], [0.0001, 5.82]], 48), m.gel);
  const plunger = new THREE.Mesh(lathe([[0.0001, 5.82], [0.196, 5.83], [0.196, 6.0], [0.06, 6.02], [0.06, 8.2]], 40), m.navy);
  needle.castShadow = hub.castShadow = barrel.castShadow = true;
  group.add(needle, hub, content, plunger, barrel);
  return { group, plunger };
}

export function disposeGroup(group: THREE.Object3D) {
  group.traverse((node) => {
    if (node instanceof THREE.Mesh) node.geometry.dispose();
    if (node instanceof THREE.InstancedMesh) node.dispose();
  });
}

export const FACE_Z = FRONT;
