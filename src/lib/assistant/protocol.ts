/** What the chat window and /api/chat say to each other. */
export interface Turn {
  role: "user" | "assistant";
  text: string;
}

/** One JSON object per line. */
export type Line = { type: "text"; text: string } | { type: "end" } | { type: "error" };

export const LIMITS = {
  /** Characters in one question. */
  question: 800,
  /** Characters kept from an earlier answer. */
  answer: 4000,
  /** Turns sent with each question. */
  turns: 16,
} as const;
