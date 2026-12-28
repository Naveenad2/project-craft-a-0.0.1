/** The few WebGL2 calls a full-screen picture needs. Pages that only show photographs never load three.js. */

/** Compiles without holding up the page: where the browser can say when it is done, it is asked rather than waited for. */
export async function linkProgram(gl: WebGL2RenderingContext, vertexSource: string, fragmentSource: string, signal: AbortSignal) {
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const program = gl.createProgram();
  // The corner positions always sit in the same slot, so two programs can share them.
  gl.bindAttribLocation(program, 0, "p");
  const shaders = ([[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]] as const).map(([type, source]) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    return shader;
  });
  gl.linkProgram(program);
  while (parallel && !signal.aborted && !gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) await new Promise((resolve) => setTimeout(resolve, 8));
  if (signal.aborted) throw new DOMException("Aborted", "AbortError");
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(shaders.map((shader) => gl.getShaderInfoLog(shader)).find(Boolean) ?? gl.getProgramInfoLog(program) ?? "Program failed to link");
  shaders.forEach((shader) => gl.deleteShader(shader));
  return program;
}

/** One triangle that covers the screen. */
export function fullScreenTriangle(gl: WebGL2RenderingContext, program: WebGLProgram, attribute = "p") {
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const location = gl.getAttribLocation(program, attribute);
  gl.enableVertexAttribArray(location);
  gl.vertexAttribPointer(location, 2, gl.FLOAT, false, 0, 0);
  return buffer;
}

export function imageTexture(gl: WebGL2RenderingContext, source: TexImageSource, { mipmaps = false, premultiply = false } = {}) {
  const handle = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, handle);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  if (mipmaps) gl.generateMipmap(gl.TEXTURE_2D);
  return handle;
}

export async function fetchBitmap(src: string, signal: AbortSignal, options: ImageBitmapOptions = {}) {
  // Pictures the page has already loaded come from the browser's cache.
  const response = await fetch(src, { signal, cache: "force-cache" });
  if (!response.ok) throw new Error(`${src}: ${response.status}`);
  return createImageBitmap(await response.blob(), { premultiplyAlpha: "none", ...options });
}
