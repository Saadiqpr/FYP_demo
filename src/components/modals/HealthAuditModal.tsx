"use client";

import React from "react";
import {
  CheckCircle2,
  FileCheck2,
  Printer,
  ShieldCheck,
  X,
} from "lucide-react";
import { useBuildOps } from "@/context/BuildOpsContext";
import { formatPkr } from "@/lib/statusStyles";
import { InfoPopover } from "@/components/InfoPopover";

export function HealthAuditModal() {
  const {
    auditModalOpen,
    setAuditModalOpen,
    project,
    healthScore,
    overallProgress,
    installmentVerdict,
    wallRemoved,
    extraFloorAdded,
    toggleDefectResolved,
    isReadOnly,
  } = useBuildOps();

  if (!auditModalOpen) return null;

  const unresolved = project.defects.filter((d) => !d.resolved);
  const totalSnagPkr = unresolved.reduce((s, d) => s + d.repairCostPkr, 0);

  const structureScore = Math.max(
    35,
    100 -
      (wallRemoved ? 25 : 0) -
      (extraFloorAdded ? 30 : 0) -
      unresolved.filter((d) => d.category === "Crack" || d.category === "Spalling")
        .length *
        10
  );
  const waterScore = Math.max(
    45,
    100 - unresolved.filter((d) => d.category === "Seepage").length * 14
  );
  const finishScore = Math.max(40, Math.min(100, overallProgress + 12));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-500/15 p-2.5 text-emerald-300">
              <FileCheck2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-white">
                  Full Building Health Report (0–100)
                </h3>
                <InfoPopover
                  title="Inspection Standards"
                  details="Scored using simulated YOLOv8 surface crack/seepage detections, CDA/DHA floor bylaw checks, and BCP-2021 preliminary screening thresholds."
                />
              </div>
              <p className="text-xs text-slate-400">
                {project.name} • {project.location}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Report
            </button>
            <button
              onClick={() => setAuditModalOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="Close Report"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Score Hero */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-5 sm:flex-row sm:items-center">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Building Health Score
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span
                  className={`text-4xl font-extrabold ${
                    healthScore >= 85
                      ? "text-emerald-400"
                      : healthScore >= 70
                        ? "text-amber-400"
                        : "text-rose-400"
                  }`}
                >
                  {healthScore}
                </span>
                <span className="text-sm text-slate-400">/ 100</span>
              </div>
              <div className="mt-1.5 text-xs font-semibold text-slate-300">
                {installmentVerdict.headline}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-3 text-right">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Repair Cost Estimate
              </div>
              <div className="mt-0.5 text-xl font-extrabold text-amber-300">
                {formatPkr(totalSnagPkr)}
              </div>
              <div className="text-[11px] text-slate-400">
                Bylaw Check: {extraFloorAdded ? "Illegal Floor Added!" : "Approved Floors OK"}
              </div>
            </div>
          </div>

          {/* 3 Simple Category Bars */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { label: "Pillars & Structure", score: structureScore },
              { label: "Water & Seelan Guard", score: waterScore },
              { label: "Paint, Tiles & Wires", score: finishScore },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5"
              >
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>{item.label}</span>
                  <span className="font-mono font-bold text-white">
                    {item.score}/100
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full ${
                      item.score >= 80
                        ? "bg-emerald-500"
                        : item.score >= 65
                          ? "bg-amber-500"
                          : "bg-rose-500"
                    }`}
                    style={{ width: `${item.score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Open Cracks & Fixes */}
          <div>
            <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-400">
              Cracks, Seepage & Fixes ({project.defects.length})
            </h4>
            <div className="space-y-2.5">
              {project.defects.map((defect) => (
                <div
                  key={defect.id}
                  className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center ${
                    defect.resolved
                      ? "border-emerald-500/25 bg-emerald-500/5"
                      : "border-slate-800 bg-slate-950/60"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-cyan-300">
                        Room {defect.roomId.replace("R-", "")}
                      </span>
                      <span className="text-sm font-bold text-white">
                        {defect.title}
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                          defect.resolved
                            ? "bg-emerald-500/20 text-emerald-300"
                            : defect.severity === "high"
                              ? "bg-rose-500/20 text-rose-300"
                              : "bg-amber-500/20 text-amber-300"
                        }`}
                      >
                        {defect.resolved ? "Fixed" : defect.severity}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">{defect.description}</p>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <div className="text-right font-mono text-xs font-bold text-amber-300">
                      {formatPkr(defect.repairCostPkr)}
                    </div>
                    <button
                      onClick={() => toggleDefectResolved(defect.id)}
                      disabled={isReadOnly}
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                        defect.resolved
                          ? "bg-slate-800 text-slate-300 hover:bg-slate-700"
                          : "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                      } disabled:opacity-50`}
                    >
                      {defect.resolved ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Fixed
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Mark Fixed
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
