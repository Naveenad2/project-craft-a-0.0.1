import Anthropic from "@anthropic-ai/sdk";
import { answerFromLibrary } from "@/lib/assistant/library";
import { WHATSAPP } from "@/lib/assistant/links";
import { systemPrompt } from "@/lib/assistant/prompt";
import { LIMITS, type Line, type Turn } from "@/lib/assistant/protocol";

const MODEL = "claude-opus-5-6";

/* ---- limits: enough for a conversation, not enough to run up a bill ---- */

const WINDOW = 10 * 60_000;
const PER_WINDOW = 24;
const seen = new Map<string, number[]>();

/** Kept in memory, so it counts per server. Use the host's own rate limiting as well in production. */
function tooMany(visitor: string, now: number) {
  if (seen.size > 5000) for (const [key, times] of seen) if (now - times[times.length - 1] > WINDOW) seen.delete(key);
  const recent = (seen.get(visitor) ?? []).filter((time) => now - time < WINDOW);
  if (recent.length >= PER_WINDOW) return true;
  recent.push(now);
  seen.set(visitor, recent);
  return false;
}

function read(body: unknown): Turn[] | null {
  const list = (body as { messages?: unknown } | null)?.messages;
  if (!Array.isArray(list) || list.length === 0) return null;
  const turns: Turn[] = [];
  for (const entry of list.slice(-LIMITS.turns)) {
    const { role, text } = (entry ?? {}) as Partial<Turn>;
    if ((role !== "user" && role !== "assistant") || typeof text !== "string" || !text.trim()) return null;
    if (role === "user" && text.length > LIMITS.question) return null;
    turns.push({ role, text: text.trim().slice(0, LIMITS.answer) });
  }
  while (turns[0]?.role === "assistant") turns.shift();
  return turns.at(-1)?.role === "user" ? turns : null;
}

/* ---- Claude ---- */

const HAND_OVER = `I can’t help with that one here. Please ask the clinic on [WhatsApp](${WHATSAPP}), where a person will reply.`;

async function* ask(turns: readonly Turn[], signal: AbortSignal) {
  const client = new Anthropic({ maxRetries: 1, timeout: 45_000 });
  const stream = client.beta.messages.stream(
    {
      model: MODEL,
      max_tokens: 2000,
      output_config: { effort: "low" },
      // If a safety check declines a harmless question, another Claude model answers it.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: [{ type: "text", text: systemPrompt, cache_control: { type: "ephemeral" } }],
      messages: turns.map(({ role, text }) => ({ role, content: text })),
    },
    { signal },
  );
  let sent = false;
  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
      sent = true;
      yield event.delta.text;
    }
  }
  const { stop_reason: reason } = await stream.finalMessage();
  if (reason === "refusal") yield sent ? `\n\n${HAND_OVER}` : HAND_OVER;
  else if (reason === "max_tokens") yield `…\n\nThere is more to say than fits here. Please ask us on [WhatsApp](${WHATSAPP}).`;
}

/** Says why Claude did not answer, never what the visitor wrote. */
function report(error: unknown) {
  if (error instanceof Anthropic.CredentialsError) return; // Not set up: the library answers.
  if (error instanceof Anthropic.AuthenticationError) console.error("[chat] The Claude API key was rejected.");
  else if (error instanceof Anthropic.RateLimitError) console.error("[chat] Rate limited by the Claude API.");
  else if (error instanceof Anthropic.APIConnectionError) console.error("[chat] Could not reach the Claude API.");
  else if (error instanceof Anthropic.APIError) console.error(`[chat] Claude API error ${error.status ?? ""} ${error.type ?? ""}`.trim());
  else console.error("[chat] Unexpected error:", error instanceof Error ? error.name : typeof error);
}

/* ---- the endpoint ---- */

function sameSite(origin: string, host: string | null) {
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && !sameSite(origin, request.headers.get("host"))) return Response.json({ error: "origin" }, { status: 403 });

  const visitor = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (tooMany(visitor, Date.now())) return Response.json({ error: "busy" }, { status: 429 });

  const turns = read(await request.json().catch(() => null));
  if (!turns) return Response.json({ error: "message" }, { status: 400 });

  const upstream = new AbortController();
  request.signal.addEventListener("abort", () => upstream.abort());
  const encoder = new TextEncoder();

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (line: Line) => controller.enqueue(encoder.encode(`${JSON.stringify(line)}\n`));
      let answered = false;
      try {
        for await (const text of ask(turns, upstream.signal)) {
          answered = true;
          send({ type: "text", text });
        }
        if (!answered) send({ type: "text", text: answerFromLibrary(turns) });
        send({ type: "end" });
      } catch (error) {
        if (upstream.signal.aborted) return;
        report(error);
        // Nothing shown yet: answer from the site's own words. Cut off half-way: let the window offer to try again.
        if (answered) send({ type: "error" });
        else {
          send({ type: "text", text: answerFromLibrary(turns) });
          send({ type: "end" });
        }
      }
      controller.close();
    },
    cancel() {
      upstream.abort();
    },
  });

  return new Response(body, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
}
