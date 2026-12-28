/** What every WebGL scene on the site offers. It may live on the page or in a worker. */
export interface StageScene {
  resize(width: number, height: number, dpr: number): void;
  /** `time` and `delta` are in seconds. `delta` is clamped. Returns false when there was nothing new to draw. */
  update(time: number, delta: number): boolean | void;
  dispose(): void;
}

export interface Engine {
  size(width: number, height: number): void;
  run(on: boolean): void;
  draw(): void;
  dispose(): void;
}

/** A canvas has to be finished within this time, so the rest of the page gets its share of every frame. */
const BUDGET_MS = 9;
const SAMPLE = 24;

/**
 * The render loop of one canvas, paced by the graphics card. The next picture is started only when
 * the last one is finished, so slow hardware draws fewer pictures instead of holding up the page.
 * When pictures keep taking too long they are drawn with fewer pixels.
 */
export function createEngine(scene: StageScene, gl: WebGL2RenderingContext, { ratio, minRatio }: { ratio: number; minRatio: number }): Engine {
  let width = 0;
  let height = 0;
  let raf = 0;
  let last = 0;
  let fence: WebGLSync | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let checks = 0;
  let slow = 0;

  /** Still busy with the last picture? */
  const busy = () => {
    if (!fence) return false;
    if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) return true;
    gl.deleteSync(fence);
    fence = null;
    return false;
  };

  const check = () => {
    checks += 1;
    if (busy()) slow += 1;
    if (checks < SAMPLE) return;
    if (slow > SAMPLE * 0.5 && ratio > minRatio) {
      ratio = Math.max(minRatio, ratio * 0.82);
      scene.resize(width, height, ratio);
    }
    checks = 0;
    slow = 0;
  };

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    if (!width || !height || busy()) return;
    const elapsed = last ? now - last : 16;
    last = now;
    if (scene.update(now / 1000, Math.min(elapsed, 50) / 1000) === false) return;
    fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    if (ratio > minRatio) {
      clearTimeout(timer);
      timer = setTimeout(check, BUDGET_MS);
    }
  };

  const stop = () => {
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    raf = 0;
    last = 0;
    checks = 0;
    slow = 0;
  };

  return {
    size(w, h) {
      width = w;
      height = h;
      if (w && h) scene.resize(w, h, ratio);
    },
    run(on) {
      stop();
      if (on) raf = requestAnimationFrame(tick);
    },
    draw() {
      if (width && height) scene.update(performance.now() / 1000, 0.016);
    },
    dispose() {
      stop();
      scene.dispose();
    },
  };
}
