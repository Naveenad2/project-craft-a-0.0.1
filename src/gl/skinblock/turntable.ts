import type { SkinBlockController } from "./scene";

/** Turns the block by dragging and leans the light with the pointer. Vertical swipes still scroll the page. */
export function attachTurntable(stage: HTMLElement, scene: () => SkinBlockController | null) {
  let drag: { id: number; x: number; y: number } | null = null;
  const down = (event: PointerEvent) => {
    if ((event.target as Element).closest("a, button")) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    stage.setPointerCapture(event.pointerId);
  };
  const move = (event: PointerEvent) => {
    if (event.pointerType !== "touch") {
      const box = stage.getBoundingClientRect();
      scene()?.setPointer(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2);
    }
    if (!drag || drag.id !== event.pointerId) return;
    scene()?.drag(event.clientX - drag.x, event.pointerType === "touch" ? 0 : event.clientY - drag.y);
    drag.x = event.clientX;
    drag.y = event.clientY;
  };
  const up = () => {
    drag = null;
    scene()?.release();
  };
  stage.addEventListener("pointerdown", down);
  stage.addEventListener("pointermove", move);
  stage.addEventListener("pointerup", up);
  stage.addEventListener("pointercancel", up);
  return () => {
    stage.removeEventListener("pointerdown", down);
    stage.removeEventListener("pointermove", move);
    stage.removeEventListener("pointerup", up);
    stage.removeEventListener("pointercancel", up);
  };
}
