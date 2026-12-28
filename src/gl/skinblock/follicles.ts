import * as THREE from "three";
import { clamp, lerp, mulberry32, smooth } from "../core/math";
import { bezier, BLOCK, FOLLICLES, FRONT, junction, vnoise, type Follicle } from "./anatomy";
import { COMMON_GLSL, patch, SEAT_GLSL, SURFACE_GLSL, type SharedUniforms } from "./shared";
import { buildTubes, type TubeSpec } from "./tubes";

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Shaft from the bulb through the surface to the tip, with a natural droop. */
function shaft(f: Follicle, compact: boolean): TubeSpec {
  const root = 0.52;
  const lean = v3(...f.lean).normalize();
  // Leave along the direction the follicle is already pointing.
  const exitDirection = v3(f.exit[0] - f.control[0], f.exit[1] - f.control[1], 0).normalize();
  const free = new THREE.CubicBezierCurve3(
    v3(f.exit[0], f.exit[1], f.z),
    v3(f.exit[0], f.exit[1], f.z).addScaledVector(exitDirection, f.length * 0.34),
    v3(f.exit[0], f.exit[1], f.z).addScaledVector(exitDirection, f.length * 0.5).addScaledVector(lean, f.length * 0.22),
    v3(f.exit[0], f.exit[1], f.z).addScaledVector(lean, f.length * 0.86).add(v3(f.length * 0.2, -f.length * 0.05, 0)),
  );
  return {
    segments: compact ? 48 : 96,
    radial: compact ? 8 : 14,
    path: (t) => {
      if (t <= root) {
        const [x, y] = bezier(f, 0.045 + (t / root) * 0.955);
        return v3(x, y, f.z + (f.z === FRONT ? 0.03 : 0));
      }
      const p = free.getPoint((t - root) / (1 - root));
      if (f.z === FRONT) p.z += 0.03;
      return p;
    },
    radius: (t) => f.radius * (t < root ? lerp(1.12, 1, smooth(0, 0.2, t)) : lerp(1, 0.16, Math.pow((t - root) / (1 - root), 1.5))),
    info: (t) => [f.exit[0], f.z, t < root ? t / root : 1 + (t - root) / (1 - root), f.length],
  };
}

/** Rounds a unit sphere into an organic lobule. */
function lobule(centre: THREE.Vector3, radius: THREE.Vector3, detail: number, wobble: number, seed: number) {
  const geometry = new THREE.IcosahedronGeometry(1, detail);
  const p = geometry.attributes.position;
  const d = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    const n = vnoise(d.x * 1.7 + seed, d.y * 1.7 + 3, d.z * 1.7 + 7) - 0.5;
    const s = 1 + n * wobble;
    p.setXYZ(i, centre.x + d.x * radius.x * s, centre.y + d.y * radius.y * s, centre.z + d.z * radius.z * s);
  }
  return geometry;
}

function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let total = 0;
  const flat = parts.map((part) => (part.index ? part.toNonIndexed() : part));
  for (const part of flat) total += part.attributes.position.count;
  const position = new Float32Array(total * 3);
  let offset = 0;
  for (const part of flat) {
    position.set(part.attributes.position.array as Float32Array, offset * 3);
    offset += part.attributes.position.count;
  }
  // Weld, so that normals come out smooth.
  const map = new Map<string, number>();
  const unique: number[] = [];
  const index = new Uint32Array(total);
  for (let i = 0; i < total; i++) {
    const x = position[i * 3];
    const y = position[i * 3 + 1];
    const z = position[i * 3 + 2];
    const key = `${x.toFixed(4)},${y.toFixed(4)},${z.toFixed(4)}`;
    let id = map.get(key);
    if (id === undefined) {
      id = unique.length / 3;
      map.set(key, id);
      unique.push(x, y, z);
    }
    index[i] = id;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(unique, 3));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.computeVertexNormals();
  flat.forEach((g) => g.dispose());
  parts.forEach((g) => g.dispose());
  return geometry;
}

function tissue(color: THREE.ColorRepresentation, shared: SharedUniforms, options: Partial<THREE.MeshPhysicalMaterialParameters>, scatter: THREE.ColorRepresentation, seated = 0, fibres = 0) {
  const material = new THREE.MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.16, ...options });
  const glow = { value: new THREE.Color(scatter) };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, { uGlow: glow, uSeat: { value: seated }, uFibres: { value: fibres } });
    patch(shader, "vertexShader", "common", `@\nvarying vec3 vObj; uniform float uSeat; ${COMMON_GLSL}\n${SURFACE_GLSL}\n${SEAT_GLSL}`);
    patch(shader, "vertexShader", "begin_vertex", `@\ntransformed.z += seat(position, 5.) * uSeat; transformed.y += surfaceLift(position.xz) * smoothstep(-1.9, 0., position.y); vObj = position;`);
    patch(shader, "fragmentShader", "common", `@\nvarying vec3 vObj; uniform vec3 uGlow, uKeyView, uBeamColor; uniform vec4 uBeam; uniform float uKeyLevel, uFibres;\n${COMMON_GLSL}`);
    patch(shader, "fragmentShader", "color_fragment", `@\ndiffuseColor.rgb *= .78 + .44 * vnoise(vObj * 13.);
      // Muscle: long fibres running with the band.
      vec2 mf = vec2(vObj.x * .72 + vObj.y * .70, vObj.x * .70 - vObj.y * .72);
      diffuseColor.rgb *= mix(1., .55 + .85 * vnoise(vec3(mf.y * 6., mf.x * 74., 2.)), uFibres);`);
    patch(
      shader,
      "fragmentShader",
      "opaque_fragment",
      `
      float ndl = dot(normalize(normal), uKeyView);
      float rim = pow(1. - clamp(dot(normalize(normal), normalize(vViewPosition)), 0., 1.), 2.2);
      outgoingLight += uGlow * (smoothstep(-.6,.2,ndl) * (1. - smoothstep(.1,.9,ndl)) * .34 + rim * .22) * uKeyLevel;
      outgoingLight += diffuseColor.rgb * uBeamColor * uBeam.y * 1.5 * exp(-pow((vObj.x - uBeam.x - vObj.y * .16) / (uBeam.w * 1.4), 2.)) * exp(vObj.y / uBeam.z);
      @`,
    );
  };
  return material;
}

export function createFollicles(shared: SharedUniforms, compact: boolean) {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, shadow = true) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    geometries.push(geometry);
    if (!materials.includes(material)) materials.push(material);
    group.add(mesh);
    return mesh;
  };

  // --- hair shafts: overlapping cuticle scales and a soft anisotropic band
  const hairUniforms = { uShed: { value: 0 }, uHeat: { value: 0 }, uTrim: { value: 0 } };
  const hair = new THREE.MeshPhysicalMaterial({ color: "#2a1812", roughness: 0.4, clearcoat: 0.35, clearcoatRoughness: 0.32 });
  const hairVertex = `
    transformed.y += surfaceLift(vec2(aInfo.x, aInfo.y)) * smoothstep(-1.9, 0., min(position.y, 0.));
    vInfo = aInfo; vObj = position; vDirection = normalize(normalMatrix * aDirection);
    float loose = smoothstep(0., 1., clamp(uShed * 1.6 - fract(aInfo.x * 3.71 + aInfo.y) * .6, 0., 1.));
    vLoose = loose;
    transformed += vec3(.42, 1.35, .18) * loose * loose * 1.5;`;
  hair.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, hairUniforms);
    patch(shader, "vertexShader", "common", `@\nattribute vec4 aInfo; attribute vec3 aDirection; varying vec3 vDirection; uniform float uShed; varying vec4 vInfo; varying vec3 vObj; varying float vLoose; ${COMMON_GLSL}\n${SURFACE_GLSL}`);
    patch(shader, "vertexShader", "begin_vertex", `@\n${hairVertex}`);
    patch(
      shader,
      "fragmentShader",
      "common",
      `@\nvarying vec4 vInfo; varying vec3 vObj; varying float vLoose; varying vec3 vDirection; uniform float uHeat, uTime, uKeyLevel, uTrim; uniform vec3 uBeamColor, uKeyView; uniform vec4 uBeam; ${COMMON_GLSL}`,
    );
    patch(
      shader,
      "fragmentShader",
      "normal_fragment_maps",
      `@
// Cuticle: shingled scales with ragged edges, pointing to the tip.
      float along = vInfo.z * vInfo.w * 34.;
      float around = atan(vObj.z - vInfo.y, vObj.x - vInfo.x);
      float ragged = vnoise(vec3(around * 3.4, along * .55, vInfo.x * 9.)) * 1.8;
      float scale = fract(along + ragged);
      float ledge = smoothstep(.0, .22, scale) * (1. - scale * .8);
      float showScales = 1. - smoothstep(.25, .9, fwidth(along));
      normal = normalize(normal + vDirection * (ledge - .5) * .26 * showScales);
      diffuseColor.rgb *= mix(1., .72 + .6 * ledge, showScales);`,
    );
    patch(
      shader,
      "fragmentShader",
      "opaque_fragment",
      `
      float near_ = exp(-pow((vInfo.x - uBeam.x) / (uBeam.w * 1.5), 2.)) * step(${(FRONT - 0.2).toFixed(2)}, vInfo.y);
      float inTissue = 1. - smoothstep(.95, 1.25, vInfo.z);
      float hot = uHeat * near_ * inTissue * (.65 + .35 * vnoise(vec3(vObj.xy * 9., uTime * 3.)));
      outgoingLight += (uBeamColor * 1.6 + vec3(.7,.34,.10)) * hot;
      // Light runs along the strand, as it does on real hair.
      vec3 Hs = normalize(uKeyView + normalize(vViewPosition)); float th = dot(vDirection, Hs);
      float gloss = sqrt(max(0., 1. - th * th));
      outgoingLight += (vec3(.62,.44,.32) * pow(gloss, 60.) * .32 + vec3(.40,.20,.11) * pow(gloss, 12.) * .16) * uKeyLevel;
      // Hair is trimmed flush before the laser touches down.
      if (vInfo.z > mix(2.05, 1.045, uTrim)) discard;
      if (vLoose > .985 || (vLoose > .02 && vnoise(vObj * 24.) < vLoose * 1.1 - .12)) discard;
      @`,
    );
  };
  const strandsMesh = add(buildTubes(FOLLICLES.map((f) => shaft(f, compact))), hair);

  // --- bulbs, papillae, glands, muscles of the follicles opened by the cut
  const detail = compact ? 3 : 5;
  const cut = FOLLICLES.filter((f) => f.z === FRONT);
  const bulbs: THREE.BufferGeometry[] = [];
  const papillae: THREE.BufferGeometry[] = [];
  const glands: THREE.BufferGeometry[] = [];
  const muscles: TubeSpec[] = [];
  const random = mulberry32(91);
  cut.forEach((f, n) => {
    const s = f.radius / 0.034;
    const [bx, by] = f.bulb;
    bulbs.push(lobule(v3(bx + 0.012 * s, by + 0.09 * s, FRONT - 0.045 * s), v3(0.118 * s, 0.185 * s, 0.12 * s), detail, 0.12, n * 3));
    papillae.push(lobule(v3(bx, by - 0.065 * s, FRONT + 0.045 * s), v3(0.052 * s, 0.085 * s, 0.05 * s), detail - 1, 0.2, n * 5 + 1));
    // Gland: a cluster of lobules draining towards the follicle.
    const [gx, gy] = bezier(f, 0.7);
    const side = n === 1 ? -1 : 1;
    const lobes = n === 2 ? 7 : 15;
    for (let i = 0; i < lobes; i++) {
      const t = (i + 0.5) / lobes;
      const a = i * 2.399 + n;
      const spread = 0.125 * Math.sqrt(t);
      const r = lerp(0.05, 0.078, random()) * s;
      glands.push(
        lobule(
          v3(gx + side * (0.185 + Math.cos(a) * spread) * s, gy - (0.06 - Math.sin(a) * spread * 1.5) * s, FRONT - 0.02 + 0.03 * Math.cos(a * 1.7)),
          v3(r, r * 1.08, r * 0.82),
          detail - 1,
          0.26,
          i * 2.3 + n * 11,
        ),
      );
    }
    // Duct into the follicle.
    glands.push(lobule(v3(gx + side * 0.075 * s, gy + 0.03 * s, FRONT - 0.015), v3(0.07 * s, 0.03 * s, 0.035 * s), detail - 1, 0.1, n));
    // Arrector pili: the muscle that raises the hair.
    const [mx, my] = bezier(f, 0.44);
    if (n === 2) return;
    const reach = 0.8 * s;
    const top = v3(mx - reach, junction(mx - reach, FRONT) - 0.08, FRONT - 0.004);
    const from = v3(mx - 0.06 * s, my, FRONT - 0.004);
    for (let k = 0; k < 3; k++) {
      const u = k / 2 - 0.5;
      const start = from.clone().add(v3(u * 0.03, u * 0.06, 0.012));
      const end = top.clone().add(v3(u * 0.26 * s, u * 0.06, 0.004));
      const mid = from.clone().lerp(top, 0.5).add(v3(0.09 + u * 0.06, -0.1 + u * 0.05, 0.016));
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      muscles.push({
        path: (t) => curve.getPoint(t),
        radius: (t) => 0.024 * s * Math.sin(Math.PI * clamp(t * 0.97 + 0.02)) ** 0.75,
        segments: 60,
        radial: 10,
        flat: 1.5,
      });
    }
  });
  const bulbMaterial = tissue("#8e4a3d", shared, { roughness: 0.3 }, "#7a2e20");
  const papillaMaterial = tissue("#d8746a", shared, { roughness: 0.26 }, "#b33f33");
  const glandMaterial = tissue("#e9b97c", shared, { roughness: 0.28, clearcoat: 0.9 }, "#b9702f", 1);
  const muscleMaterial = tissue("#c9776a", shared, { roughness: 0.46, clearcoat: 0.35 }, "#8f3a2f", 1, 0.5);
  for (const [parts, material] of [[bulbs, bulbMaterial], [papillae, papillaMaterial], [glands, glandMaterial]] as const)
    add(merge(parts), material).receiveShadow = false;
  add(buildTubes(muscles), muscleMaterial);

  return {
    group,
    uniforms: hairUniforms,
    setHairShadow(on: boolean) {
      strandsMesh.castShadow = on;
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

export const SURFACE_LEFT = -BLOCK.width / 2;
