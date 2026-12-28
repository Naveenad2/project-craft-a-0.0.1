"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { WhatsAppIcon } from "@/components/ui/icons";
import { findService } from "@/content/treatments";
import { LIMITS, type Line, type Turn } from "@/lib/assistant/protocol";
import { capsuleChain, neckReach } from "@/lib/capsules";
import { prefersReducedMotion } from "@/lib/gsap";
import { whatsappLink } from "@/lib/whatsapp";
import { Answer } from "./Answer";

export interface AssistantProps {
  open: boolean;
  /** Asked straight away. `key` changes each time, so the same question can be asked twice. */
  question: { text: string; key: number } | null;
  onClose(refocus?: boolean): void;
}

interface Message extends Turn {
  id: number;
  state: "writing" | "done" | "failed";
}

const FAILED = {
  cut: "That answer was cut off.",
  busy: "You have asked a lot in a short time. Please wait a few minutes, or write to us on WhatsApp.",
  offline: "I can’t connect just now. Check your connection and try again.",
};

/** Suggestions that fit the page the visitor is on. */
function starters(pathname: string): { label: string; ask: string }[] {
  const service = pathname.startsWith("/treatments/") ? findService(pathname.split("/")[2]) : undefined;
  if (service?.slug === "hair-and-scalp-assessment")
    return [
      { label: "My hair is falling. Where do I start?", ask: "My hair is falling. Where do I start?" },
      { label: "What should I bring?", ask: "What should I bring to a hair and scalp assessment?" },
      { label: "Will I need PRP?", ask: "Will I need PRP?" },
    ];
  if (service)
    return [
      { label: "Does it hurt?", ask: `Does it hurt? (${service.name})` },
      { label: "How do I look after my skin afterwards?", ask: `Aftercare for ${service.name}` },
      { label: "How many sessions?", ask: `How many sessions will I need? (${service.name})` },
    ];
  return [
    { label: "What helps with dark patches?", ask: "What helps with dark patches?" },
    { label: "Is laser safe for deeper skin?", ask: "Is laser safe for deeper skin tones?" },
    { label: "My hair is falling. Where do I start?", ask: "My hair is falling. Where do I start?" },
    { label: "Where are you?", ask: "Where are you?" },
  ];
}

export function Assistant({ open, question, onClose }: AssistantProps) {
  const pathname = usePathname();
  const panel = useRef<HTMLElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const closer = useRef<HTMLButtonElement>(null);
  const request = useRef<AbortController | null>(null);
  const history = useRef<Message[]>([]);
  const nextId = useRef(1);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [spoken, setSpoken] = useState("");
  // The panel starts closed and opens a frame later, so it can grow out of its cell.
  const [shown, setShown] = useState(false);

  const busy = messages.at(-1)?.state === "writing";
  const suggestions = useMemo(() => starters(pathname), [pathname]);

  const commit = useCallback((next: Message[]) => {
    history.current = next;
    setMessages(next);
  }, []);

  const ask = useCallback(
    async (raw: string) => {
      const text = raw.trim().slice(0, LIMITS.question);
      if (!text) return;
      request.current?.abort();
      const call = new AbortController();
      request.current = call;
      const before = history.current.filter((message) => message.state !== "failed" && message.text);
      const asked: Message = { id: nextId.current++, role: "user", text, state: "done" };
      const reply: Message = { id: nextId.current++, role: "assistant", text: "", state: "writing" };
      commit([...before.map((message) => ({ ...message, state: "done" as const })), asked, reply]);
      const update = (change: Partial<Message>) => commit(history.current.map((message) => (message.id === reply.id ? { ...message, ...change } : message)));

      // Text arrives in bursts. It is let out at an even pace, faster when more is waiting.
      let arrived = "";
      let written = 0;
      let ended = false;
      const still = prefersReducedMotion();
      const finish = () => {
        update({ text: arrived, state: "done" });
        setSpoken(arrived.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\*\*/g, ""));
      };
      const write = () => {
        if (call.signal.aborted) return;
        const waiting = arrived.length - written;
        if (waiting > 0) {
          written = still ? arrived.length : Math.min(arrived.length, written + Math.max(2, Math.ceil(waiting * 0.075)));
          update({ text: arrived.slice(0, written) });
        }
        if (ended && written >= arrived.length) finish();
        else requestAnimationFrame(write);
      };

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ messages: [...before, asked].slice(-LIMITS.turns).map(({ role, text }) => ({ role, text })) }),
          signal: call.signal,
        });
        if (!response.ok || !response.body) {
          update({ text: response.status === 429 ? FAILED.busy : FAILED.cut, state: "failed" });
          return;
        }
        requestAnimationFrame(write);
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        let rest = "";
        for (;;) {
          const { value, done } = await reader.read();
          rest += value ?? "";
          const rows = rest.split("\n");
          rest = rows.pop() ?? "";
          for (const row of rows) {
            if (!row) continue;
            const line = JSON.parse(row) as Line;
            if (line.type === "text") arrived += line.text;
            else if (line.type === "end") ended = true;
            else throw new Error("cut off");
          }
          if (done) break;
        }
        if (!ended) throw new Error("cut off");
      } catch {
        if (call.signal.aborted) return;
        call.abort();
        update({ text: navigator.onLine ? FAILED.cut : FAILED.offline, state: "failed" });
      }
    },
    [commit],
  );

  const stop = () => {
    request.current?.abort();
    commit(history.current.filter((message) => message.text).map((message) => ({ ...message, state: "done" })));
  };
  const retry = () => {
    const last = history.current.findLast((message) => message.role === "user");
    if (!last) return;
    history.current = history.current.slice(0, history.current.indexOf(last));
    void ask(last.text);
  };
  const submit = () => {
    if (busy || !draft.trim()) return;
    void ask(draft);
    setDraft("");
  };

  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(open));
    return () => cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    // On a phone, focusing the field would throw the keyboard over the answer.
    const timer = window.setTimeout(() => (window.matchMedia("(pointer: fine)").matches ? field.current : closer.current)?.focus({ preventScroll: true }), 80);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.isComposing) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const asked = useRef(0);
  useEffect(() => {
    if (!question || question.key === asked.current) return;
    asked.current = question.key;
    void ask(question.text);
  }, [question, ask]);

  useEffect(() => () => request.current?.abort(), []);

  // Keep the newest words in view, unless the reader has scrolled up.
  useEffect(() => {
    const box = log.current;
    if (!box) return;
    const last = messages.at(-1);
    const near = box.scrollHeight - box.scrollTop - box.clientHeight < 140;
    if (near || last?.text === "") box.scrollTop = box.scrollHeight;
  }, [messages]);

  // Stay above the on-screen keyboard.
  useEffect(() => {
    const view = window.visualViewport;
    const box = panel.current;
    if (!view || !box || !open) return;
    const fit = () => {
      const hidden = Math.max(0, window.innerHeight - view.height - view.offsetTop);
      box.style.setProperty("--keyboard", `${hidden > 60 && view.scale === 1 ? Math.round(hidden) : 0}px`);
    };
    fit();
    view.addEventListener("resize", fit);
    view.addEventListener("scroll", fit);
    return () => {
      view.removeEventListener("resize", fit);
      view.removeEventListener("scroll", fit);
    };
  }, [open]);

  const follow = () => {
    if (window.innerWidth < 760) onClose(false);
  };
  const lastQuestion = messages.findLast((message) => message.role === "user")?.text;

  return (
    <section ref={panel} role="dialog" aria-label="Ask the assistant" className="chat" data-open={shown || undefined} inert={!open}>
      <div className="chat-sheet">
        <header className="chat-head">
          <h2 className="chat-title">
            Ask first. <em className="turn">Decide later.</em>
          </h2>
          <p>An automated assistant. It can be wrong, and it can’t diagnose.</p>
          <button ref={closer} type="button" onClick={() => onClose()} className="chat-close">
            <span className="sr">Close the assistant</span>
            <svg width="14" height="14" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
              <path d="m2 2 12 12M14 2 2 14" />
            </svg>
          </button>
        </header>

        <div ref={log} className="chat-log" data-lenis-prevent role="log" aria-live="off" aria-label="Conversation" tabIndex={0}>
          {messages.length === 0 && (
            <div className="chat-start">
              <p>Hello. I can explain treatments, how to prepare, what to do afterwards, and how to find us.</p>
              <ul>
                {suggestions.map((item) => (
                  <li key={item.label}>
                    <button type="button" className="chip hover:border-ink hover:bg-ink hover:text-white" onClick={() => void ask(item.ask)}>
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {messages.map((message) =>
            message.role === "user" ? (
              <p key={message.id} className="chat-asked">
                <span className="sr">You asked: </span>
                {message.text}
              </p>
            ) : (
              <div key={message.id} className="chat-answer" data-state={message.state}>
                {message.state === "writing" && !message.text ? <Dividing /> : <Answer text={message.text} writing={message.state === "writing"} onFollow={follow} />}
                {message.state === "failed" && (
                  <button type="button" onClick={retry} className="link mt-2">
                    Try again
                  </button>
                )}
              </div>
            ),
          )}
        </div>
        <p className="sr" aria-live="polite">
          {spoken}
        </p>

        <form
          className="chat-form"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <label className="chat-field">
            <span className="sr">Your question</span>
            <textarea
              ref={field}
              rows={1}
              value={draft}
              maxLength={LIMITS.question}
              placeholder="Type a question"
              enterKeyHint="send"
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
                event.preventDefault();
                submit();
              }}
            />
          </label>
          {busy ? (
            <button type="button" onClick={stop} className="chat-send" data-ready>
              <span className="sr">Stop writing</span>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden>
                <rect x="1" y="1" width="12" height="12" rx="3" />
              </svg>
            </button>
          ) : (
            <button type="submit" className="chat-send" data-ready={draft.trim() ? "" : undefined} aria-disabled={!draft.trim()}>
              <span className="sr">Send</span>
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M9 15V3M4 8l5-5 5 5" />
              </svg>
            </button>
          )}
        </form>
        <a
          className="chat-person"
          href={whatsappLink(lastQuestion ? `Hello Craft Aesthetic Labs, I was asking on your website: ${lastQuestion}` : "Hello Craft Aesthetic Labs, I have a question.")}
          target="_blank"
          rel="noopener noreferrer"
        >
          <WhatsAppIcon size={18} />
          <span className="link">Talk to a person on WhatsApp</span>
        </a>
      </div>
    </section>
  );
}

/* ---- one cell dividing into two, over and over, while an answer is on its way ---- */

const FRAMES = 12;
const SMALL = 7;
const dividing = Array.from({ length: FRAMES + 1 }, (_, i) => {
  const t = 0.5 - 0.5 * Math.cos((i / FRAMES) * Math.PI * 2);
  const neck = SMALL + (0.9 - SMALL) * t;
  const chain = capsuleChain({ spans: [0, 0], radius: SMALL, neck, fillet: 1.8, inset: 0 });
  return { d: chain.d, shift: (2 * SMALL + neckReach(SMALL, 0.9, 1.8) - chain.width) / 2 };
});

function Dividing() {
  const width = 2 * SMALL + neckReach(SMALL, 0.9, 1.8);
  return (
    <span className="chat-dividing" style={{ "--w": `${width}px` } as CSSProperties}>
      <span className="sr">Writing an answer</span>
      <svg viewBox={`0 0 ${width} ${2 * SMALL}`} width={width} height={2 * SMALL} fill="currentColor" aria-hidden>
        <g>
          <animateTransform attributeName="transform" type="translate" values={dividing.map((f) => `${f.shift.toFixed(2)} 0`).join(";")} dur="1.5s" repeatCount="indefinite" />
          <path d={dividing[FRAMES / 2].d}>
            <animate attributeName="d" values={dividing.map((f) => f.d).join(";")} dur="1.5s" repeatCount="indefinite" />
          </path>
        </g>
      </svg>
    </span>
  );
}
