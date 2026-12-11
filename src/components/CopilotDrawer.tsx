"use client";

import React, { useState } from "react";
import {
  Bot,
  CheckCircle2,
  MessageSquareText,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { useBuildOps } from "@/context/BuildOpsContext";
import { formatPkr } from "@/lib/statusStyles";

const QUICK_ACTIONS = [
  "Show cracks on Floor 2",
  "Test Islamabad earthquake",
  "How do we fix the 3-day delay?",
  "Should I pay the contractor now?",
];

export function CopilotDrawer() {
  const {
    copilotOpen,
    setCopilotOpen,
    copilotMessages,
    sendCopilotPrompt,
    applyRecoveryOption,
    isReadOnly,
    lang,
  } = useBuildOps();

  const [input, setInput] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    sendCopilotPrompt(input);
    setInput("");
  };

  return (
    <>
      {!copilotOpen && (
        <button
          type="button"
          onClick={() => setCopilotOpen(true)}
          className="fixed right-5 bottom-5 z-30 flex items-center gap-2 rounded-full border border-blue-300 bg-white px-4 py-3 text-xs font-extrabold text-slate-900 shadow-lg transition hover:scale-[1.03] hover:border-blue-500 dark:border-blue-500/40 dark:bg-[#161d29] dark:text-white"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-white">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          {lang === "ur" ? "Madad (Ask BuildOps)" : "Ask BuildOps"}
        </button>
      )}

      {copilotOpen && (
        <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-slate-800 bg-slate-900/98 text-slate-100 shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <div className="rounded-xl bg-sky-500/15 p-2 text-sky-300">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-white">
                  {lang === "ur" ? "BuildOps Madad" : "Ask BuildOps Helper"}
                </h3>
                <p className="text-[11px] text-slate-400">
                  Tap any button to control 3D building, fix delays, or check payment
                </p>
              </div>
            </div>
            <button
              onClick={() => setCopilotOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="Close Helper"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* 4 Big 1-Tap Action Buttons */}
          <div className="border-b border-slate-800 bg-slate-950/60 px-4 py-3">
            <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <MessageSquareText className="h-3 w-3 text-sky-400" />
              1-Tap Actions
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {QUICK_ACTIONS.map((q) => (
                <button
                  key={q}
                  onClick={() => sendCopilotPrompt(q)}
                  className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-left text-[11px] font-bold text-sky-200 transition hover:border-sky-500/60 hover:bg-sky-500/15"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Chat Feed */}
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {copilotMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                    msg.role === "user"
                      ? "bg-sky-500 font-bold text-slate-950"
                      : "border border-slate-800 bg-slate-950/90 text-slate-200"
                  }`}
                >
                  {msg.text}

                  {msg.recoveryOptions && (
                    <div className="mt-3 space-y-2">
                      {msg.recoveryOptions.map((opt) => (
                        <div
                          key={opt.id}
                          className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-slate-900 p-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-[11px] font-bold text-white">
                              {opt.label}
                            </span>
                            <span className="shrink-0 font-mono text-[11px] font-bold text-emerald-300">
                              {formatPkr(opt.costPkr)}
                            </span>
                          </div>
                          <button
                            onClick={() => applyRecoveryOption(msg.id, opt.id)}
                            disabled={msg.recoveryApplied || isReadOnly}
                            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-2.5 py-2 text-[11px] font-extrabold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {msg.recoveryApplied ? "Fix Applied!" : "Apply Fix"}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <span className="mt-1 px-1 text-[10px] text-slate-500">
                  {msg.timestamp}
                </span>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex gap-2 border-t border-slate-800 bg-slate-950/80 p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question..."
              className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-xl bg-sky-500 px-3.5 py-2 text-slate-950 hover:bg-sky-400"
              aria-label="Send question"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
