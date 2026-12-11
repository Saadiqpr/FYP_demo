"use client";

import React, { useState } from "react";
import { Check, Copy, MessageCircle, X } from "lucide-react";
import { useBuildOps } from "@/context/BuildOpsContext";
import { formatCroreLakh, formatPkr } from "@/lib/statusStyles";

export function WhatsAppModal() {
  const {
    whatsappModalOpen,
    setWhatsappModalOpen,
    project,
    overallProgress,
    healthScore,
    maxDelayDays,
    installmentVerdict,
    pushToast,
  } = useBuildOps();

  const [copied, setCopied] = useState(false);

  if (!whatsappModalOpen) return null;

  const delayedRooms = project.rooms.filter((r) => r.delayDays > 0);
  const clashRooms = project.rooms.filter((r) => r.hasClash);
  const lowCement =
    project.siteStore.cementBagsLeft < project.siteStore.cementLowThreshold;

  const reportText = [
    `*BuildOps Daily Site Report*`,
    `Project: ${project.name}`,
    `Date: ${new Date().toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })}`,
    ``,
    `✅ *Work Done:* ${overallProgress}% (Handover: ${project.handoverDate})`,
    `🏥 *Building Health:* ${healthScore} / 100`,
    `👷 *Workers Today:* ${project.siteStore.workersToday} workers`,
    `🧱 *Cement Left:* ${project.siteStore.cementBagsLeft} bags${lowCement ? " ⚠️ (LOW CEMENT)" : ""}`,
    `💰 *Money Spent:* ${formatCroreLakh(project.spentToDatePkr)} of ${formatCroreLakh(project.totalBudgetPkr)}`,
    `⏱️ *Delays:* ${
      maxDelayDays > 0
        ? `${maxDelayDays} Days Late (${delayedRooms.map((r) => `Room ${r.code}`).join(", ")})`
        : "On Time (0 days late)"
    }`,
    `⚠️ *Open Room Problems:* ${clashRooms.length > 0 ? clashRooms.map((r) => `Room ${r.code}`).join(", ") : "None"}`,
    `💳 *Payment Status:* ${installmentVerdict.headline}`,
    `Retention Held: ${formatPkr(project.retentionHoldPkr)}`,
  ].join("\n");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
      pushToast("Copied for WhatsApp", "Paste directly into your owner/site WhatsApp group.", "success");
      setTimeout(() => setCopied(false), 2200);
    } catch {
      pushToast("Ready to Copy", "Select and copy the message box.", "info");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-emerald-500/40 bg-slate-900 p-6 text-slate-100 shadow-2xl">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-emerald-500/20 p-2.5 text-emerald-400">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                WhatsApp Daily Report
              </h3>
              <p className="text-xs text-slate-400">
                1-click summary for owner, contractor & family group
              </p>
            </div>
          </div>
          <button
            onClick={() => setWhatsappModalOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close WhatsApp Report"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <pre className="mt-4 max-h-72 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950 p-4 font-sans text-xs leading-relaxed whitespace-pre-wrap text-slate-200">
          {reportText}
        </pre>

        <div className="mt-4 flex gap-2.5">
          <button
            onClick={handleCopy}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                Copied! Open WhatsApp
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy for WhatsApp
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
