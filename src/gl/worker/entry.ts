import { createEngine, type Engine, type StageScene } from "../core/engine";
import { factories } from "../scenes";
import type { Order, Reply } from "./protocol";

/** The worker's side of `mountScene`: it owns the 3D scenes, builds them one after another and draws them. */

const page = self as unknown as {
  postMessage(reply: Reply): void;
  addEventListener(type: "message", listener: (event: MessageEvent<Order>) => void): void;
};

interface Stage {
  abort: AbortController;
  width: number;
  height: number;
  engine?: Engine;
  scene?: StageScene;
  waiting: [string, unknown[]][];
}

const stages = new Map<number, Stage>();
let queue: Promise<void> = Promise.resolve();

const call = (scene: StageScene, method: string, args: unknown[]) => (scene as unknown as Record<string, (...a: unknown[]) => void>)[method]?.(...args);

async function build(order: Extract<Order, { type: "create" }>, stage: Stage) {
  const { id, name, canvas, options, ratio, minRatio } = order;
  if (stage.abort.signal.aborted) return;
  try {
    const scene = await factories[name](canvas, stage.abort.signal, options as never, (detail) => page.postMessage({ type: "event", id, detail }));
    if (stage.abort.signal.aborted) return scene.dispose();
    stage.scene = scene;
    stage.waiting.splice(0).forEach(([method, args]) => call(scene, method, args));
    stage.engine = createEngine(scene, canvas.getContext("webgl2") as WebGL2RenderingContext, { ratio, minRatio });
    stage.engine.size(stage.width, stage.height);
    stage.engine.draw();
    canvas.addEventListener("webglcontextlost", () => {
      stage.engine?.run(false);
      page.postMessage({ type: "error", id, message: "WebGL context lost" });
    });
    page.postMessage({ type: "ready", id });
  } catch (error) {
    if (!stage.abort.signal.aborted) page.postMessage({ type: "error", id, message: error instanceof Error ? error.message : String(error) });
  }
}

page.addEventListener("message", ({ data: order }) => {
  if (order.type === "create") {
    const stage: Stage = { abort: new AbortController(), width: order.width, height: order.height, waiting: [] };
    stages.set(order.id, stage);
    queue = queue.then(() => build(order, stage));
    return;
  }
  const stage = stages.get(order.id);
  if (!stage) return;
  if (order.type === "size") {
    stage.width = order.width;
    stage.height = order.height;
    stage.engine?.size(order.width, order.height);
  } else if (order.type === "run") stage.engine?.run(order.on);
  else if (order.type === "call") {
    if (stage.scene) call(stage.scene, order.method, order.args);
    else stage.waiting.push([order.method, order.args]);
  } else {
    stages.delete(order.id);
    stage.abort.abort();
    stage.engine?.dispose();
  }
});
