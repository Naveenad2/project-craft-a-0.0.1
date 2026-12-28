import * as THREE from "three";

/**
 * Loads the quantised head: Int16 positions, indices, then a baked
 * [ambient occlusion, thickness] byte pair per vertex.
 */
export async function loadHead(url: string, signal: AbortSignal): Promise<THREE.BufferGeometry> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Head model failed to load (${response.status})`);
  const buffer = await response.arrayBuffer();
  const view = new DataView(buffer);
  const vertexCount = view.getUint32(4, true);
  const indexCount = view.getUint32(8, true);
  const extent = view.getFloat32(12, true);

  let offset = 16;
  const packed = new Int16Array(buffer, offset, vertexCount * 3);
  offset += vertexCount * 6;
  const index =
    vertexCount < 65536
      ? new Uint16Array(buffer.slice(offset, offset + indexCount * 2))
      : new Uint32Array(buffer.slice(offset, offset + indexCount * 4));
  offset += indexCount * (vertexCount < 65536 ? 2 : 4);
  const baked = new Uint8Array(buffer.slice(offset, offset + vertexCount * 2));

  const position = new Float32Array(vertexCount * 3);
  for (let i = 0; i < position.length; i++) position[i] = (packed[i] / 32767) * extent;

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("aBake", new THREE.BufferAttribute(baked, 2, true));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}
