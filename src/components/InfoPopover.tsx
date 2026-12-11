"use client";

import React, { useState } from "react";
import { Info, X } from "lucide-react";

export function InfoPopover({
  title,
  details,
}: {
  title: string;
  details: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-slate-300 bg-slate-100 text-slate-500 transition hover:border-blue-500 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-400 dark:hover:border-blue-400 dark:hover:text-blue-300"
        title="Technical Details"
        aria-label={title}
      >
        <Info className="h-3 w-3" />
      </button>

      {open && (
        <div className="absolute left-0 z-40 mt-1.5 w-72 rounded-xl border border-slate-200 bg-white p-3 text-[11px] text-slate-700 shadow-2xl dark:border-slate-700 dark:bg-[#161d29] dark:text-slate-300">
          <div className="mb-1 flex items-center justify-between font-bold text-blue-600 dark:text-blue-400">
            <span>{title}</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded p-0.5 text-slate-400 hover:text-slate-800 dark:hover:text-white"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
          <p className="leading-relaxed">{details}</p>
          <div className="mt-2 border-t border-slate-100 pt-1.5 text-[10px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
            Prototype Mode — Simulated AI &amp; Structural Data
          </div>
        </div>
      )}
    </div>
  );
}
