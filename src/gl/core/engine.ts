/** What every WebGL scene on the site offers. It may live on the page or in a worker. */
export interface StageScene {
  resize(width: number, height: number, dpr: number): void;
  /** `time` and `delta` are in seconds. `delta` is clamped. Returns false when there was nothing new to draw. */
  update(time: number, delta: number): boolean | void;
  /** The phone or tablet in the hand is being tilted: -1 to 1 each way, positive when the right or the bottom edge has moved away. */
  lean?(x: number, y: number): void;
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
  let shown = false;

  /** Still busy with the last picture? */
  const busy = () => {
    if (!fence) return false;
    if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) return true;
    gl.deleteSync(fence);
    fence = null;
    return false;
  };

  const paint = (now: number, seconds: number) => {
    if (scene.update(now / 1000, seconds) === false) return false;
    if (fence) gl.deleteSync(fence);
    fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    return (shown = true);
  };

  /** A new size empties the canvas. It is filled again at once, or the page would flash through for a moment. */
  const fit = () => {
    scene.resize(width, height, ratio);
    if (shown) paint(last || performance.now(), 0);
  };

  const check = () => {
    checks += 1;
    if (busy()) slow += 1;
    if (checks < SAMPLE) return;
    if (slow > SAMPLE * 0.5 && ratio > minRatio) {
      ratio = Math.max(minRatio, ratio * 0.82);
      fit();
    }
    checks = 0;
    slow = 0;
  };

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    if (!width || !height || busy()) return;
    const elapsed = last ? now - last : 16;
    last = now;
    if (!paint(now, Math.min(elapsed, 50) / 1000)) return;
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
      if (w && h) fit();
    },
    run(on) {
      stop();
      if (on) raf = requestAnimationFrame(tick);
    },
    draw() {
      if (width && height) paint(performance.now(), 0.016);
    },
    dispose() {
      stop();
      scene.dispose();
    },
  };
}
