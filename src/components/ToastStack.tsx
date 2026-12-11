"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, X } from "lucide-react";
import { useBuildOps } from "@/context/BuildOpsContext";

export function ToastStack() {
  const { toasts, dismissToast } = useBuildOps();

  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed top-20 right-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
      {toasts.map((t) => {
        const icon =
          t.tone === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          ) : t.tone === "danger" ? (
            <ShieldAlert className="h-4 w-4 text-rose-400" />
          ) : t.tone === "warning" ? (
            <AlertTriangle className="h-4 w-4 text-amber-400" />
          ) : (
            <Info className="h-4 w-4 text-cyan-400" />
          );

        const borderTone =
          t.tone === "success"
            ? "border-emerald-500/40"
            : t.tone === "danger"
              ? "border-rose-500/50"
              : t.tone === "warning"
                ? "border-amber-500/40"
                : "border-cyan-500/40";

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border ${borderTone} bg-slate-900/95 p-3 text-slate-100 shadow-2xl backdrop-blur-md`}
          >
            <div className="mt-0.5 shrink-0">{icon}</div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white">{t.title}</div>
              {t.detail && (
                <div className="mt-0.5 text-[11px] leading-snug text-slate-300">
                  {t.detail}
                </div>
              )}
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
