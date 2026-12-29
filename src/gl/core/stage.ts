import { isPhoto, type SceneName, type Scenes } from "../scenes";
import { onTilt, type TiltListener } from "@/lib/tilt";
import type { Order, Reply } from "../worker/protocol";
import { createEngine, type StageScene } from "./engine";

export type { StageScene } from "./engine";

/**
 * Lifecycle for every WebGL canvas on the site.
 *
 * - boots only when the host is close to the viewport
 * - renders only while the host is on screen and the tab is visible
 * - passes on how the phone or tablet is tilted, for scenes that lean with it
 * - steps resolution down on slow GPUs instead of dropping frames
 * - owns its <canvas>, so unmounting (or React hiding a cached page) frees the context
 *
 * The opening portrait is drawn on the page (`mountStage`). Every other photograph and all 3D scenes
 * are unpacked, built and drawn in workers (`mountScene`), so scrolling never waits for them.
 */

interface HostOptions {
  maxDpr?: number;
  minDpr?: number;
  /** Most pixels to draw, in millions, whatever the screen's density. */
  maxPixels?: number;
  /** How far outside the viewport the scene starts loading. */
  bootMargin?: string;
  onReady?: () => void;
  onError?: (error: unknown) => void;
}

interface Boot {
  canvas: HTMLCanvasElement;
  signal: AbortSignal;
  ratio: number;
  minRatio: number;
  width: number;
  height: number;
  fail(error: unknown): void;
}

interface Running {
  size(width: number, height: number): void;
  run(on: boolean): void;
  lean: TiltListener;
  dispose(): void;
}

function attach(host: HTMLElement, options: HostOptions, boot: (job: Boot) => Promise<Running>): () => void {
  const { maxDpr = 2, minDpr = 1, maxPixels = 4, bootMargin = "70% 0px" } = options;
  const abort = new AbortController();
  const canvas = document.createElement("canvas");
  canvas.className = "stage-canvas";
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);

  let running: Running | null = null;
  let onScreen = false;
  let width = host.clientWidth;
  let height = host.clientHeight;
  let level: (() => void) | undefined;
  const sync = () => {
    if (!running) return;
    const on = onScreen && !document.hidden;
    running.run(on);
    level?.();
    level = on ? onTilt(running.lean) : undefined;
  };

  const start = async () => {
    const ratio = Math.min(window.devicePixelRatio || 1, maxDpr, Math.sqrt((maxPixels * 1e6) / Math.max(1, width * height)));
    const job = { canvas, signal: abort.signal, ratio: Math.max(ratio, minDpr), minRatio: minDpr, width, height };
    const fail = (error: unknown) => {
      if (!abort.signal.aborted) options.onError?.(error);
    };
    try {
      const made = await boot({ ...job, fail });
      if (abort.signal.aborted) return made.dispose();
      running = made;
      if (width !== job.width || height !== job.height) made.size(width, height);
      options.onReady?.();
      sync();
    } catch (error) {
      fail(error);
    }
  };

  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      near.disconnect();
      void start();
    },
    { rootMargin: bootMargin },
  );
  near.observe(host);

  // A pixel in from the edge: a canvas that only touches the screen has nothing to show.
  const visible = new IntersectionObserver(
    (entries) => {
      onScreen = entries[entries.length - 1]?.isIntersecting ?? false;
      sync();
    },
    { rootMargin: "-1px" },
  );
  visible.observe(host);

  const resize = new ResizeObserver(() => {
    if (host.clientWidth === width && host.clientHeight === height) return;
    width = host.clientWidth;
    height = host.clientHeight;
    running?.size(width, height);
  });
  resize.observe(host);
  document.addEventListener("visibilitychange", sync);

  return () => {
    abort.abort();
    near.disconnect();
    visible.disconnect();
    resize.disconnect();
    document.removeEventListener("visibilitychange", sync);
    level?.();
    running?.dispose();
    running = null;
    canvas.remove();
  };
}

/** Builds a scene on the page and draws it there. */
function onPage(create: (canvas: HTMLCanvasElement, signal: AbortSignal) => Promise<StageScene> | StageScene) {
  return async ({ canvas, signal, ratio, minRatio, width, height, fail }: Boot): Promise<Running> => {
    const scene = await create(canvas, signal);
    const engine = createEngine(scene, canvas.getContext("webgl2")!, { ratio, minRatio });
    const onLost = (event: Event) => {
      event.preventDefault();
      engine.run(false);
      fail(new Error("WebGL context lost"));
    };
    canvas.addEventListener("webglcontextlost", onLost, { signal });
    engine.size(width, height);
    engine.draw();
    return { ...engine, lean: (x, y) => scene.lean?.(x, y) };
  };
}

export interface StageOptions extends HostOptions {
  create(canvas: HTMLCanvasElement, signal: AbortSignal): Promise<StageScene> | StageScene;
}

export function mountStage(host: HTMLElement, { create, ...options }: StageOptions): () => void {
  return attach(host, options, onPage(create));
}

/* ---------------------------------- photographs and 3D scenes, in workers ---------------------------------- */

interface Thread {
  worker: Worker;
  listeners: Map<number, (reply: Reply) => void>;
}

const threads: { photos?: Thread; models?: Thread } = {};
let nextId = 0;

function connect(kind: keyof typeof threads): Thread {
  const known = threads[kind];
  if (known) return known;
  const worker = new Worker(new URL("../worker/entry.ts", import.meta.url), { type: "module" });
  const listeners: Thread["listeners"] = new Map();
  worker.addEventListener("message", ({ data }: MessageEvent<Reply>) => listeners.get(data.id)?.(data));
  worker.addEventListener("error", (event) => {
    event.preventDefault();
    delete threads[kind];
    for (const [id, listener] of [...listeners]) listener({ type: "error", id, message: event.message || "The drawing worker stopped" });
  });
  return (threads[kind] = { worker, listeners });
}

/** After the page has loaded and has nothing better to do, so a scene never competes with the first paint. */
const whenQuiet = (signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const idle = () => {
      if (signal.aborted) return;
      if ("requestIdleCallback" in window) requestIdleCallback(() => resolve(), { timeout: 1200 });
      else setTimeout(resolve, 300);
    };
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, { once: true, signal });
  });

type Mounted<K extends SceneName> = { controller: Scenes[K]["controller"]; destroy(): void };

interface SceneSetup<K extends SceneName> extends HostOptions {
  /** Asked for when the scene is about to be built, so it can wait for a picture on the page. */
  options: (signal: AbortSignal) => Scenes[K]["options"] | Promise<Scenes[K]["options"]>;
  onEvent?: (event: Scenes[K]["event"]) => void;
}

/**
 * Mounts one of the scenes. The controller works straight away: whatever is asked of it before
 * the scene exists is passed on once it does. Browsers that cannot draw in a worker draw on the page.
 */
export function mountScene<K extends SceneName>(host: HTMLElement, name: K, { options, onEvent, ...hostOptions }: SceneSetup<K>): Mounted<K> {
  let send: ((method: string, args: unknown[]) => void) | null = null;
  const waiting: [string, unknown[]][] = [];
  const controller = new Proxy({} as Record<string, (...args: unknown[]) => void>, {
    get: (known, method) =>
      typeof method === "string" ? (known[method] ??= (...args) => (send ? send(method, args) : void waiting.push([method, args]))) : undefined,
  }) as unknown as Scenes[K]["controller"];
  const open = (to: typeof send) => {
    send = to;
    waiting.splice(0).forEach(([method, args]) => to?.(method, args));
  };

  const inWorker = ({ canvas, signal, ratio, minRatio, width, height, fail }: Boot) =>
    whenQuiet(signal)
      .then(() => options(signal))
      .then((plain) => {
        if (signal.aborted) throw new DOMException("Aborted", "AbortError");
        return new Promise<Running>((resolve, reject) => {
          const id = ++nextId;
          const { worker, listeners } = connect(isPhoto(name) ? "photos" : "models");
          const post = (order: Order, transfer: Transferable[] = []) => worker.postMessage(order, transfer);
          const surface = canvas.transferControlToOffscreen();
          listeners.set(id, (reply) => {
            if (reply.type === "event") onEvent?.(reply.detail as Scenes[K]["event"]);
            else if (reply.type === "error") {
              reject(new Error(reply.message));
              fail(new Error(reply.message));
            } else
              resolve({
                size: (w, h) => post({ type: "size", id, width: w, height: h }),
                run: (on) => post({ type: "run", id, on }),
                lean: (...tilt) => post({ type: "call", id, method: "lean", args: tilt }),
                dispose() {
                  send = null;
                  listeners.delete(id);
                  post({ type: "dispose", id });
                },
              });
          });
          // Left before it was ready.
          signal.addEventListener("abort", () => {
            if (listeners.delete(id)) post({ type: "dispose", id });
          });
          post({ type: "create", id, name, canvas: surface, options: plain, ratio, minRatio, width, height }, [surface]);
          open((method, args) => post({ type: "call", id, method, args }));
        });
      });

  const here = onPage(async (canvas, signal) => {
    await whenQuiet(signal);
    const { factories } = await import("../scenes");
    const scene = await factories[name](canvas, signal, (await options(signal)) as never, (event) => onEvent?.(event as Scenes[K]["event"]));
    open((method, args) => (scene as unknown as Record<string, (...a: unknown[]) => void>)[method](...args));
    return scene;
  });

  return { controller, destroy: attach(host, hostOptions, canDrawInWorker() ? inWorker : here) };
}

/* ---------------------------------- what this browser can do ---------------------------------- */

let support: { webgl2: boolean; worker: boolean } | null = null;

function probe() {
  if (support) return support;
  const works = (canvas: HTMLCanvasElement | OffscreenCanvas) => {
    const gl = canvas.getContext("webgl2") as WebGL2RenderingContext | null;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  };
  const attempt = (test: () => boolean) => {
    try {
      return test();
    } catch {
      return false;
    }
  };
  const offscreen = attempt(() => "transferControlToOffscreen" in HTMLCanvasElement.prototype && works(new OffscreenCanvas(1, 1)));
  support = { webgl2: offscreen || attempt(() => works(document.createElement("canvas"))), worker: offscreen && typeof Worker === "function" };
  return support;
}

export const supportsWebGL2 = () => probe().webgl2;
const canDrawInWorker = () => probe().worker;
