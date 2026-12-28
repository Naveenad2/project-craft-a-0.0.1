import type { SceneName } from "../scenes";

/** From the page to the worker. */
export type Order =
  | { type: "create"; id: number; name: SceneName; canvas: OffscreenCanvas; options: unknown; ratio: number; minRatio: number; width: number; height: number }
  | { type: "size"; id: number; width: number; height: number }
  | { type: "run"; id: number; on: boolean }
  | { type: "call"; id: number; method: string; args: unknown[] }
  | { type: "dispose"; id: number };

/** From the worker to the page. */
export type Reply = { type: "ready"; id: number } | { type: "error"; id: number; message: string } | { type: "event"; id: number; detail: unknown };
