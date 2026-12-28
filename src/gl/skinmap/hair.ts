import * as THREE from "three";
import { mulberry32 } from "../core/math";

/** Hairline height from the brow (z = 0.42) past the temple and over the ear to the nape. */
const HAIRLINE: readonly (readonly [number, number])[] = [
  [0.42, 0],
  [0.25, 0.37],
  [0.12, 0.34],
  [-0.12, 0.24],
  [-0.5, -0.1],
];

/** 0 on the face, 1 on the scalp. */
export function scalpMask(x: number, y: number, z: number): number {
  const ax = Math.abs(x);
  const front = 0.585 - 0.1 * Math.min(1, ax / 0.45) + 0.03 * Math.exp(-(ax * ax) / 0.012);
  let line = z >= HAIRLINE[0][0] ? front : HAIRLINE[HAIRLINE.length - 1][1];
  for (let i = 1; i < HAIRLINE.length; i++) {
    const [z0, y0] = HAIRLINE[i - 1];
    const [z1, y1] = HAIRLINE[i];
    if (z <= z0 && z > z1) line = THREE.MathUtils.lerp(i === 1 ? front : y0, y1, THREE.MathUtils.smoothstep(-z, -z0, -z1));
  }
  // Keep the ear itself clear.
  const ear = Math.hypot((ax - 0.53) / 0.13, (y - 0.27) / 0.25, (z + 0.03) / 0.2);
  return THREE.MathUtils.smoothstep(y, line - 0.012, line + 0.05) * THREE.MathUtils.smoothstep(ear, 0.95, 1.12);
}

/** Hair is cropped short at the edges and longer over the crown. */
function lengthAt(y: number, z: number): number {
  return 0.24 + 0.76 * THREE.MathUtils.smoothstep(y + Math.max(0, -z) * 0.12, 0.34, 0.86);
}

export interface Hair {
  mesh: THREE.Mesh;
  uniforms: { uGrow: { value: number }; uTime: { value: number }; uKey: { value: THREE.Vector3 } };
  dispose(): void;
}

const SEGMENTS = 5;

export function createHair(head: THREE.BufferGeometry, count: number): Hair {
  const random = mulberry32(7);
  const pos = head.attributes.position;
  const nor = head.attributes.normal;
  const index = head.index!;

  // Area-weighted sampling over scalp triangles.
  const triangles: number[] = [];
  const cumulative: number[] = [];
  let total = 0;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  for (let i = 0; i < index.count; i += 3) {
    a.fromBufferAttribute(pos, index.getX(i));
    if (scalpMask(a.x, a.y, a.z) < 0.02) continue;
    b.fromBufferAttribute(pos, index.getX(i + 1));
    c.fromBufferAttribute(pos, index.getX(i + 2));
    total += e1.subVectors(b, a).cross(e2.subVectors(c, a)).length();
    triangles.push(i);
    cumulative.push(total);
  }

  const roots = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);
  const na = new THREE.Vector3();
  const nb = new THREE.Vector3();
  const nc = new THREE.Vector3();
  let placed = 0;
  let guard = 0;
  while (placed < count && guard++ < count * 6) {
    const pick = random() * total;
    let lo = 0;
    let hi = cumulative.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cumulative[mid] < pick) lo = mid + 1;
      else hi = mid;
    }
    const tri = triangles[lo];
    const [ia, ib, ic] = [index.getX(tri), index.getX(tri + 1), index.getX(tri + 2)];
    let u = random();
    let v = random();
    if (u + v > 1) {
      u = 1 - u;
      v = 1 - v;
    }
    const w = 1 - u - v;
    a.fromBufferAttribute(pos, ia).multiplyScalar(w);
    a.addScaledVector(b.fromBufferAttribute(pos, ib), u).addScaledVector(c.fromBufferAttribute(pos, ic), v);
    const mask = scalpMask(a.x, a.y, a.z);
    if (random() > mask) continue;
    na.fromBufferAttribute(nor, ia).multiplyScalar(w);
    na.addScaledVector(nb.fromBufferAttribute(nor, ib), u).addScaledVector(nc.fromBufferAttribute(nor, ic), v).normalize();
    a.toArray(roots, placed * 3);
    na.toArray(normals, placed * 3);
    seeds.set([random(), random(), (0.3 + 0.7 * mask) * lengthAt(a.y, a.z)], placed * 3);
    placed++;
  }

  const geometry = new THREE.InstancedBufferGeometry();
  const strip = new Float32Array((SEGMENTS + 1) * 2 * 3);
  const indices: number[] = [];
  for (let s = 0; s <= SEGMENTS; s++) {
    strip.set([-1, s / SEGMENTS, 0, 1, s / SEGMENTS, 0], s * 6);
    if (s < SEGMENTS) {
      const k = s * 2;
      indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
  }
  geometry.setAttribute("position", new THREE.BufferAttribute(strip, 3));
  geometry.setIndex(indices);
  geometry.setAttribute("aRoot", new THREE.InstancedBufferAttribute(roots, 3));
  geometry.setAttribute("aNormal", new THREE.InstancedBufferAttribute(normals, 3));
  geometry.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 3));
  geometry.instanceCount = placed;
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.6);

  const uniforms = {
    uGrow: { value: 0 },
    uTime: { value: 0 },
    uKey: { value: new THREE.Vector3(0.5, 0.8, 0.7).normalize() },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    transparent: true,
    vertexShader: /* glsl */ `
      attribute vec3 aRoot, aNormal, aSeed;
      uniform float uGrow, uTime;
      varying vec3 vTangent, vView; varying float vT, vSeed, vShade;
      void main(){
        float t = position.y;
        // Each follicle wakes at its own moment.
        float grow = smoothstep(aSeed.x * .55, aSeed.x * .55 + .45, uGrow);
        float len = (.105 + .07 * aSeed.y) * aSeed.z * grow;
        // Comb from the crown: down and slightly back, with a natural spiral.
        vec3 crown = vec3(.05, .98, -.22);
        vec3 away = normalize(aRoot - crown + vec3(1e-4));
        vec3 spiral = normalize(cross(aNormal, away));
        vec3 comb = normalize(away + spiral * .55 + vec3(aSeed.y - .5, 0., aSeed.x - .5) * .5);
        comb = normalize(comb - aNormal * dot(comb, aNormal));
        float bend = t * t;
        vec3 p = aRoot + aNormal * len * (t * .72 - bend * .22) + comb * len * bend * .95;
        p += spiral * sin(uTime * .8 + aRoot.x * 7. + aRoot.y * 5.) * .0025 * bend;
        vTangent = normalize(mix(aNormal, comb, clamp(t * 1.5, 0., 1.)));
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        vec3 side = normalize(cross(normalize(mat3(modelViewMatrix) * vTangent), normalize(-mv.xyz)));
        mv.xyz += side * position.x * .00125 * (1. - t * .8) * step(.001, grow);
        vView = normalize(-mv.xyz); vT = t; vSeed = aSeed.x;
        vShade = .55 + .45 * smoothstep(-.4, .9, dot(normalize(mat3(modelViewMatrix) * aNormal), vec3(.3,.7,.6)));
        vTangent = normalize(mat3(modelViewMatrix) * vTangent);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uKey; varying vec3 vTangent, vView; varying float vT, vSeed, vShade;
      void main(){
        vec3 T = normalize(vTangent), V = normalize(vView), L = normalize(uKey), H = normalize(L + V);
        float tl = dot(T, L), th = dot(T, H);
        float diffuse = sqrt(max(0., 1. - tl * tl));
        float spec = pow(sqrt(max(0., 1. - th * th)), 160.);
        vec3 base = mix(vec3(.018,.013,.013), vec3(.055,.034,.027), vSeed);
        vec3 color = base * (.30 + diffuse * 1.0) + vec3(.80,.62,.46) * spec * (.10 + .16 * vSeed);
        color *= vShade * mix(.45, 1., vT);
        gl_FragColor = vec4(color, smoothstep(1., .82, vT));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return {
    mesh,
    uniforms,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
