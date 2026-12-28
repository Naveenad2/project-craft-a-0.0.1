import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { lerp, mulberry32, smooth } from "../core/math";
import { FRONT, vnoise } from "./anatomy";
import { syringe, type createDeviceMaterials } from "./devices";
import { COMMON_GLSL, patch, SURFACE_GLSL, surfaceLift, type SharedUniforms } from "./shared";

/**
 * What the block is showing. `descent` plays every station by scroll position;
 * the others hold one station and act out a single treatment on its own page.
 */
export type Act = "descent" | "vortex" | "peel" | "pulse" | "electro" | "needles" | "meso" | "laser" | "prp" | "assess" | "filler" | "botox";

export interface ActPart {
  group: THREE.Group;
  /** How far the crease above has been lifted, for acts that change it. */
  lift?: number;
  update(time: number, still: boolean): void;
  dispose(): void;
}

type Materials = ReturnType<typeof createDeviceMaterials>;

interface Injection {
  /** Distance the deposits stand proud of the cut face. */
  proud?: number;
  /** Direction from the tip back to the hand. */
  axis: readonly [number, number, number];
  /** Deposits: x, y, radius. Each sits just proud of the cut face. */
  drops: readonly (readonly [number, number, number])[];
  tint: string;
}

export const INJECTIONS: Partial<Record<Act, Injection>> = {
  meso: {
    axis: [0.42, 0.9, 0.12],
    drops: [[-0.92, -0.78, 0.055], [-0.52, -0.86, 0.06], [-0.1, -0.8, 0.058], [0.3, -0.88, 0.062], [0.72, -0.8, 0.056]],
    tint: "#d6fbff",
  },
  prp: {
    axis: [0.5, 0.86, 0.14],
    drops: [[-1.74, -2.62, 0.075], [-1.08, -2.78, 0.08], [-1.66, -2.02, 0.065], [-0.98, -2.1, 0.07]],
    tint: "#ffc862",
  },
  botox: {
    axis: [0.36, 0.93, 0.1],
    proud: 0.13,
    drops: [[0.42, -3.58, 0.1], [1.08, -3.68, 0.105], [1.74, -3.56, 0.1]],
    tint: "#e2f4ff",
  },
};

/** A fine needle visits each point in turn and leaves a small clear deposit. */
export function createInjection(spec: Injection, materials: Materials, lens: THREE.Material, muscle: ReturnType<typeof createMuscle> | null): ActPart {
  const group = new THREE.Group();
  if (muscle) group.add(muscle.mesh);
  const tool = syringe(materials);
  const axis = new THREE.Vector3(...spec.axis).normalize();
  const face = FRONT + (spec.proud ?? 0.03);
  tool.group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
  const ball = new THREE.IcosahedronGeometry(1, 6);
  const drops = spec.drops.map(([x, y, r], i) => {
    const mesh = new THREE.Mesh(ball, lens);
    mesh.position.set(x, y, face);
    mesh.scale.set(r * 1.25, r, r * 0.8);
    mesh.rotation.z = i * 1.1;
    mesh.renderOrder = 2;
    group.add(mesh);
    return mesh;
  });
  group.add(tool.group);
  const at = new THREE.Vector3();
  const next = new THREE.Vector3();
  const beat = 1.9;
  const part: ActPart = {
    group,
    update(time, still) {
      const n = drops.length;
      const total = (n + 1.4) * beat;
      const t = still ? (n - 0.45) * beat : time % total;
      const index = Math.min(n - 1, Math.floor(t / beat));
      const local = Math.min(1, (t - index * beat) / beat);
      drops.forEach((drop, i) => {
        const [, , r] = spec.drops[i];
        const grown = i < index ? 1 : i > index ? 0 : smooth(0.32, 0.72, local);
        const fade = 1 - smooth(total - beat * 0.8, total - 0.1, t);
        const s = Math.max(0.0001, Math.cbrt(grown) * fade);
        drop.scale.set(r * 1.25 * s, r * s, r * 0.8 * s);
      });
      const [x, y] = spec.drops[index];
      const [nx, ny] = spec.drops[Math.min(n - 1, index + 1)];
      at.set(x, y, face + 0.04);
      next.set(nx, ny, face + 0.04);
      // Withdraw between points, travel, then ease back in.
      const lift = smooth(0.78, 0.96, local) + (index === 0 ? 1 - smooth(0, 0.28, local) : 0);
      const done = smooth(n * beat - 0.3, n * beat + 0.5, t);
      const out = Math.min(1, lift) * 0.55 + done * 3.4;
      at.lerp(next, smooth(0.8, 1, local));
      tool.group.position.copy(at).addScaledVector(axis, out);
      if (index > 0) tool.group.position.addScaledVector(axis, (1 - smooth(0, 0.28, local)) * 0.55);
      tool.plunger.position.y = -1.4 * Math.min(1, t / (n * beat));
      if (muscle) {
        // As the muscle relaxes, the line in the skin above it softens.
        const calm = smooth(0.3 * beat, n * beat, t) * (1 - smooth(total - 0.6, total, t));
        muscle.uniforms.uTense.value = (1 - calm) * (still ? 0.4 : 0.55 + 0.45 * Math.sin(time * 2.1));
        part.lift = calm * 0.62;
      }
    },
    dispose() {
      ball.dispose();
      tool.group.traverse((node) => node instanceof THREE.Mesh && node.geometry.dispose());
      muscle?.dispose();
    },
  };
  return part;
}

/** Bundles of muscle fibre beneath the fat. They shorten and thicken as they tense. */
export function createMuscle(compact: boolean) {
  const rows = 5;
  const random = mulberry32(12);
  const pieces: THREE.BufferGeometry[] = [];
  for (let r = 0; r < rows; r++)
    for (let k = 0; k < 2; k++) {
      const y = -3.4 - r * 0.172 - k * 0.085;
      const phase = random() * 6;
      const points = Array.from({ length: 12 }, (_, i) => {
        const x = -2.68 + (i / 11) * 5.36;
        return new THREE.Vector3(x, y + Math.sin(x * 0.9 + phase) * 0.035 + (vnoise(x * 0.8 + 9, r + 3, k + 2) - 0.5) * 0.12, FRONT + 0.02 - k * 0.06);
      });
      pieces.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), compact ? 60 : 120, 0.112 + random() * 0.022, compact ? 9 : 16));
    }
  const uniforms = { uTense: { value: 0 } };
  const material = new THREE.MeshPhysicalMaterial({ color: "#ab463a", roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.42 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    patch(shader, "vertexShader", "common", `@\nuniform float uTense; varying vec3 vAt; varying vec2 vTube;`);
    patch(shader, "vertexShader", "begin_vertex", `@\nvAt = position; vTube = uv; transformed += normal * uTense * .026 * (.6 + .4 * sin(position.x * 5.)); transformed.y += uTense * .03 * sin(position.x * 2.2);`);
    patch(shader, "fragmentShader", "common", `@\nuniform float uTense; varying vec3 vAt; varying vec2 vTube; ${COMMON_GLSL}`);
    patch(
      shader,
      "fragmentShader",
      "color_fragment",
      `@
      // Long fibres along the bundle, fine striations across it.
      float fibre = vnoise(vec3(vAt.x * 1.4, vTube.y * 46., vAt.y * 9.));
      float bands = .5 + .5 * sin(vAt.x * mix(118., 150., uTense) + fibre * 5.);
      bands *= 1. - smoothstep(.6, 1.4, fwidth(vAt.x * 130.));
      diffuseColor.rgb *= mix(.60, 1.30, fibre) * mix(.93, 1.07, bands);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86,.62,.54), smoothstep(.72, .95, fibre) * .35);`,
    );
  };
  const mesh = new THREE.Group();
  pieces.forEach((geometry) => {
    const bundle = new THREE.Mesh(geometry, material);
    bundle.castShadow = bundle.receiveShadow = true;
    mesh.add(bundle);
  });
  return {
    mesh,
    uniforms,
    dispose() {
      pieces.forEach((geometry) => geometry.dispose());
      material.dispose();
    },
  };
}

/** The clinic's scanning light, travelling from the scalp down to the bulb and back. */
export function createScan(): ActPart {
  const group = new THREE.Group();
  const geometry = new THREE.PlaneGeometry(5.5, 0.9);
  const uniforms = { uDir: { value: 1 } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vP; void main(){ vP = vec2(position.x / 2.75, position.y / .45); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float uDir; varying vec2 vP; void main(){ float side = 1. - smoothstep(.86, 1., abs(vP.x)); float line = exp(-pow(vP.y / .022, 2.)); float trail = smoothstep(-1., 0., -abs(vP.y)) * step(0., vP.y * uDir); float a = (line * .95 + trail * trail * .30) * side; gl_FragColor = vec4(vec3(.72,.95,1.) * a, a); }`,
  });
  const sheet = new THREE.Mesh(geometry, material);
  sheet.frustumCulled = false;
  sheet.renderOrder = 4;
  group.add(sheet);
  return {
    group,
    update(time, still) {
      const cycle = still ? 0.35 : (time % 9) / 9;
      const down = cycle < 0.5;
      const t = smooth(0.04, 0.96, down ? cycle * 2 : 2 - cycle * 2);
      uniforms.uDir.value = down ? 1 : -1;
      sheet.position.set(0, lerp(0.12, -3.1, t), FRONT + 0.16);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

/** Loosened surface cells curling up and drifting off, as they do in the days after a peel. */
export function createFlakes(shared: SharedUniforms, count: number): ActPart {
  const group = new THREE.Group();
  const ring = new THREE.RingGeometry(0.001, 1, 22, 5);
  ring.rotateX(-Math.PI / 2);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = ring.index;
  geometry.setAttribute("position", ring.attributes.position);
  geometry.setAttribute("normal", ring.attributes.normal);
  const random = mulberry32(41);
  const seeds = new Float32Array(count * 4);
  const spots = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    seeds.set([random(), random(), random(), random()], i * 4);
    spots.set([-2 + random() * 3.2, -0.9 + random() * 2.55, 0.022 + Math.pow(random(), 2.4) * 0.066], i * 3);
  }
  geometry.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 4));
  geometry.setAttribute("aSpot", new THREE.InstancedBufferAttribute(spots, 3));
  geometry.instanceCount = count;
  const material = new THREE.MeshPhysicalMaterial({ color: "#d9b08c", roughness: 0.55, side: THREE.DoubleSide, transparent: true });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    patch(shader, "vertexShader", "common", `@\nattribute vec4 aSeed; attribute vec3 aSpot; uniform float uTime; varying float vLife; varying float vRim; ${COMMON_GLSL}\n${SURFACE_GLSL}
      mat3 turn(vec3 a, float t){ float c = cos(t), s = sin(t), k = 1. - c; return mat3(c+a.x*a.x*k, a.x*a.y*k+a.z*s, a.x*a.z*k-a.y*s, a.x*a.y*k-a.z*s, c+a.y*a.y*k, a.y*a.z*k+a.x*s, a.x*a.z*k+a.y*s, a.y*a.z*k-a.x*s, c+a.z*a.z*k); }`);
    patch(
      shader,
      "vertexShader",
      "beginnormal_vertex",
      `
      float t = fract(aSeed.x + uTime * mix(.045, .085, aSeed.y));
      float curl = smoothstep(.0, .42, t), rise = smoothstep(.34, 1., t);
      float angle = atan(position.z, position.x);
      // Irregular outline, and an edge that lifts before the rest lets go.
      float edge = .78 + .15 * sin(angle * 3. + aSeed.z * 20.) + .10 * sin(angle * 7. + aSeed.w * 30.);
      float rim = length(position.xz);
      vec3 local = vec3(position.x * edge, 0., position.z * edge) * aSpot.z;
      float bend = curl * rim * rim * (.55 + .45 * cos(angle - aSeed.w * 6.28));
      local.y += bend * aSpot.z * .85;
      mat3 spin = turn(normalize(aSeed.yzw - .5), rise * mix(.8, 2.6, aSeed.z));
      vec2 drift = vec2(sin(aSeed.w * 6.28 + rise * 3.), cos(aSeed.z * 6.28 + rise * 2.)) * rise * .34;
      vec3 place = vec3(aSpot.x + drift.x, surfaceLift(aSpot.xy) + .012 + rise * rise * mix(.22, .95, aSeed.y * aSeed.y), aSpot.y + drift.y);
      vec3 flake = place + spin * local;
      vLife = smoothstep(0., .06, t) * (1. - smoothstep(.80, 1., t)); vRim = rim;
      vec3 objectNormal = spin * normalize(vec3(-position.x * curl * .8, 1., -position.z * curl * .8));`,
    );
    patch(shader, "vertexShader", "begin_vertex", `vec3 transformed = flake;`);
    patch(shader, "fragmentShader", "common", `@\nvarying float vLife; varying float vRim;`);
    patch(shader, "fragmentShader", "color_fragment", `@\nif (vLife < .02) discard; diffuseColor.a = vLife * mix(.80, .52, vRim); diffuseColor.rgb *= mix(.9, 1.1, vRim);`);
    // Thin enough to let light through, so the shaded side never goes grey.
    patch(shader, "fragmentShader", "opaque_fragment", `outgoingLight += diffuseColor.rgb * .30;\n@`);
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  group.add(mesh);
  return {
    group,
    update() {},
    dispose() {
      ring.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}

/** A fine electrode meets the base of a skin tag, which shrinks away as it is treated. */
export function createElectrode(materials: Materials): ActPart {
  const group = new THREE.Group();
  const x = -0.12;
  const z = 1.2;
  const ground = surfaceLift(x, z, 0, vnoise);
  const ball = new THREE.IcosahedronGeometry(1, 14);
  ball.deleteAttribute("normal");
  ball.deleteAttribute("uv");
  const shape = mergeVertices(ball, 1e-4);
  ball.dispose();
  const p = shape.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const lumps = (vnoise(v.x * 1.6 + 5, v.y * 1.6 + 5, v.z * 1.6 + 5) - 0.5) * 0.3 + (vnoise(v.x * 4.4 + 5, v.y * 4.4 + 5, v.z * 4.4 + 5) - 0.5) * 0.045;
    // Narrow stalk below, rounded head above.
    const stalk = smooth(-0.86, 0.1, v.y);
    const r = (1 + lumps) * (0.3 + 0.7 * stalk);
    p.setXYZ(i, v.x * r * 0.13 + smooth(-1, 1, v.y) * 0.045, v.y * 0.185 * (1 + lumps * 0.4) + 0.135, v.z * r * 0.124);
  }
  shape.computeVertexNormals();
  const skin = new THREE.MeshPhysicalMaterial({ color: "#b27a5a", roughness: 0.5, clearcoat: 0.22, clearcoatRoughness: 0.5 });
  skin.onBeforeCompile = (shader) => {
    patch(shader, "vertexShader", "common", `@\nvarying vec3 vAt;`);
    patch(shader, "vertexShader", "begin_vertex", `@\nvAt = position;`);
    patch(shader, "fragmentShader", "common", `@\nvarying vec3 vAt; ${COMMON_GLSL}`);
    patch(shader, "fragmentShader", "color_fragment", `@\nfloat mottle = vnoise(vAt * 38.) * .6 + vnoise(vAt * 130.) * .4; diffuseColor.rgb *= mix(.88, 1.12, mottle); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.46,.19,.13), smoothstep(.14, -.02, vAt.y) * .5);`);
    patch(shader, "fragmentShader", "opaque_fragment", `float limb = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2); outgoingLight += vec3(.30,.10,.06) * limb * .55;\n@`);
  };
  const tag = new THREE.Mesh(shape, skin);
  tag.position.set(x, ground - 0.01, z);
  tag.castShadow = true;

  const tool = new THREE.Group();
  const lathe = (points: [number, number][], segments = 48) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segments);
  const wire = new THREE.Mesh(lathe([[0.0001, 0], [0.007, 0.03], [0.011, 0.12], [0.011, 1.3]], 16), materials.steel);
  const collar = new THREE.Mesh(lathe([[0.011, 1.16], [0.05, 1.2], [0.068, 1.32], [0.068, 1.62], [0.1, 1.68]]), materials.steel);
  const handle = new THREE.Mesh(lathe([[0.1, 1.66], [0.135, 1.74], [0.15, 2.0], [0.15, 6]]), materials.navy);
  wire.castShadow = collar.castShadow = handle.castShadow = true;
  tool.add(wire, collar, handle);
  const axis = new THREE.Vector3(0.62, 0.74, 0.26).normalize();
  tool.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);

  const spark = new THREE.PointLight("#bfe6ff", 0, 1.6, 2);
  const glowUniforms = { uLevel: { value: 0 } };
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.42),
    new THREE.ShaderMaterial({
      uniforms: glowUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy / .21; vec4 mv = modelViewMatrix * vec4(0., 0., 0., 1.); mv.xy += position.xy; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uLevel; varying vec2 vP; void main(){ float d = length(vP); float core = exp(-d * d * 90.) * 1.6 + exp(-d * 7.) * .55; float a = core * (1. - smoothstep(.7, 1., d)) * uLevel; gl_FragColor = vec4(vec3(.72,.9,1.) * a, a); }`,
    }),
  );
  glow.frustumCulled = false;
  group.add(tag, tool, spark, glow);
  const contact = new THREE.Vector3();
  return {
    group,
    update(time, still) {
      const period = 9;
      const t = still ? 0.34 : (time % period) / period;
      const work = smooth(0.2, 0.26, t) * (1 - smooth(0.62, 0.68, t));
      const gone = smooth(0.26, 0.64, t) * (1 - smooth(0.92, 1, t));
      const s = Math.max(0.0001, 1 - gone);
      tag.scale.set(0.35 + 0.65 * s, s, 0.35 + 0.65 * s);
      tag.visible = s > 0.01;
      contact.set(x + 0.052, ground + 0.02 + 0.035 * s, z + 0.055);
      const away = 1 - smooth(0.06, 0.2, t) * (1 - smooth(0.66, 0.8, t));
      const jitter = still ? 0 : Math.sin(time * 23) * 0.004 * work;
      tool.position.copy(contact).addScaledVector(axis, away * 1.6 + jitter);
      const flicker = still ? 0.8 : 0.62 + 0.38 * vnoise(time * 19, 2.2, 7.1);
      glowUniforms.uLevel.value = work * flicker;
      glow.position.copy(contact);
      spark.position.copy(contact).add(v.set(0.05, 0.08, 0.1));
      spark.intensity = work * flicker * 0.26;
    },
    dispose() {
      shape.dispose();
      skin.dispose();
      group.traverse((node) => {
        if (node instanceof THREE.Mesh) node.geometry.dispose();
      });
      (glow.material as THREE.Material).dispose();
    },
  };
}
