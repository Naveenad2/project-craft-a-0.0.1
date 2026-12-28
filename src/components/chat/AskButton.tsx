"use client";

import type { ReactNode } from "react";
import { openAssistant } from "@/lib/chat-bus";

export function AskButton({ children, question, className = "" }: { children: ReactNode; question?: string; className?: string }) {
  return (
    <button type="button" onClick={() => openAssistant(question)} className={`chip hover:border-ink hover:bg-ink hover:text-white ${className}`}>
      {children}
    </button>
  );
}
