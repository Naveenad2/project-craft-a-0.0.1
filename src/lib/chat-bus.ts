"use client";

/** Lets any button open the assistant, optionally with a first question. */
const EVENT = "assistant:open";

export const openAssistant = (question?: string) => window.dispatchEvent(new CustomEvent(EVENT, { detail: { question } }));

export function onOpenAssistant(handler: (question?: string) => void) {
  const listener = (event: Event) => handler((event as CustomEvent<{ question?: string }>).detail?.question);
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}
