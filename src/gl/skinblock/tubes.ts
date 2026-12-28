import * as THREE from "three";

export interface TubeSpec {
  path: (t: number) => THREE.Vector3;
  radius: (t: number) => number;
  segments: number;
  radial: number;
  /** Written to `aInfo` for every vertex: free for the material to interpret. */
  info?: (t: number) => [number, number, number, number];
  /** Flattens the cross-section: 1 = round. */
  flat?: number;
}

/** Builds many tapered tubes into one geometry, so a whole system is a single draw call. */
export function buildTubes(specs: readonly TubeSpec[]): THREE.BufferGeometry {
  let vertices = 0;
  let triangles = 0;
  for (const s of specs) {
    vertices += (s.segments + 1) * (s.radial + 1);
    triangles += s.segments * s.radial * 2;
  }
  const position = new Float32Array(vertices * 3);
  const normal = new Float32Array(vertices * 3);
  const uv = new Float32Array(vertices * 2);
  const info = new Float32Array(vertices * 4);
  const direction = new Float32Array(vertices * 3);
  const index = new Uint32Array(triangles * 3);
  let v = 0;
  let k = 0;
  const tangent = new THREE.Vector3();
  const n = new THREE.Vector3();
  const b = new THREE.Vector3();
  const out = new THREE.Vector3();
  for (const spec of specs) {
    const flat = spec.flat ?? 1;
    const start = v;
    n.set(0, 0, 1);
    for (let i = 0; i <= spec.segments; i++) {
      const t = i / spec.segments;
      const centre = spec.path(t);
      tangent.copy(spec.path(Math.min(1, t + 0.004))).sub(spec.path(Math.max(0, t - 0.004))).normalize();
      // Parallel transport keeps the ring from twisting along the curve.
      n.addScaledVector(tangent, -n.dot(tangent)).normalize();
      b.crossVectors(tangent, n);
      const r = spec.radius(t);
      const slope = (spec.radius(Math.min(1, t + 0.01)) - spec.radius(Math.max(0, t - 0.01))) / 0.02;
      const data = spec.info?.(t) ?? [0, 0, 0, 0];
      for (let j = 0; j <= spec.radial; j++, v++) {
        const angle = (j / spec.radial) * Math.PI * 2;
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        out.copy(n).multiplyScalar(c).addScaledVector(b, s * flat);
        position[v * 3] = centre.x + out.x * r;
        position[v * 3 + 1] = centre.y + out.y * r;
        position[v * 3 + 2] = centre.z + out.z * r;
        out.copy(n).multiplyScalar(c * flat).addScaledVector(b, s).addScaledVector(tangent, -slope * 0.25).normalize();
        normal[v * 3] = out.x;
        normal[v * 3 + 1] = out.y;
        normal[v * 3 + 2] = out.z;
        uv[v * 2] = j / spec.radial;
        uv[v * 2 + 1] = t;
        info.set(data, v * 4);
        direction[v * 3] = tangent.x;
        direction[v * 3 + 1] = tangent.y;
        direction[v * 3 + 2] = tangent.z;
      }
    }
    const w = spec.radial + 1;
    for (let i = 0; i < spec.segments; i++)
      for (let j = 0; j < spec.radial; j++) {
        const a = start + i * w + j;
        index[k++] = a;
        index[k++] = a + 1;
        index[k++] = a + w;
        index[k++] = a + 1;
        index[k++] = a + w + 1;
        index[k++] = a + w;
      }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geometry.setAttribute("aInfo", new THREE.BufferAttribute(info, 4));
  geometry.setAttribute("aDirection", new THREE.BufferAttribute(direction, 3));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  return geometry;
}
