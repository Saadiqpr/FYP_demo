"use client";

import React from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Box,
  CheckCircle2,
  Coins,
  Compass,
  FileCheck2,
  Flame,
  Layers,
  Lock,
  Package,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useBuildOps } from "@/context/BuildOpsContext";
import { formatCroreLakh, formatPkr } from "@/lib/statusStyles";
import { UI_TEXT } from "@/lib/i18n";

export function DashboardView() {
  const {
    persona,
    lang,
    project,
    hasCustomProject,
    isSampleProject,
    overallProgress,
    approvedProgressPct,
    floorProgressMap,
    openProblemsCount,
    issuesBlockingInstallmentCount,
    evidenceStats,
    maxDelayDays,
    estimatedDelayCostPkr,
    photoVerifiedPct,
    onTimeScorePct,
    projectedFinalCostPkr,
    budgetEstimatePkr,
    actualSpendRecorded,
    actualSpendToDatePkr,
    forecastOverrunPkr,
    liveCostPerSqFt,
    nextPaymentStage,
    installmentVerdict,
    logs,
    jumpToFloor,
    setAuditModalOpen,
    setCustomBuilderOpen,
    welcomeGuideOpen,
    setWelcomeGuideOpen,
    setActiveView,
    setLens,
    setSelectedDefectId,
    handleLogAction,
    isReadOnly,
  } = useBuildOps();

  const t = UI_TEXT[lang];
  const floors = Array.from(
    { length: project.totalFloors },
    (_, i) => project.totalFloors - i
  );

  const lowCement =
    project.siteStore.cementBagsLeft < project.siteStore.cementLowThreshold;

  const totalPlannedStagePkr = Math.max(
    1,
    project.stageSpend.reduce((s, x) => s + x.plannedPkr, 0)
  );
  const maxStageScale = Math.max(
    ...project.stageSpend.map((s) => Math.max(s.plannedPkr, s.actualPkr)),
    1
  );

  const lastSiteUpdate =
    logs.find((log) =>
      ["voice", "photo", "planner", "clash", "store"].includes(log.category)
    )?.timestamp || "No site updates yet";
  const linkedPaymentRooms = nextPaymentStage
    ? project.rooms.filter((room) =>
        nextPaymentStage.linkedRoomIds.includes(room.id)
      )
    : [];

  // Build urgent "Decisions Needed Today" items with concrete role-aware actions
  const urgentDecisions: Array<{
    id: string;
    tone: "red" | "amber";
    text: string;
    btnLabel: string;
    onClick: () => void;
  }> = [];

  if (nextPaymentStage && nextPaymentStage.eligibilityStatus !== "Paid") {
    const linkedRoomLabel = linkedPaymentRooms.length
      ? linkedPaymentRooms
          .map((room) => `Floor ${room.floor} ${room.name}`)
          .join(", ")
      : `${nextPaymentStage.stageName} milestone`;
    const status = nextPaymentStage.eligibilityStatus;
    const isOnHold = status === "On hold";
    const isApproved = status === "Approved · awaiting payment";
    const isEligible = status === "Eligible for approval";
    const isAwaitingEvidence = status === "Awaiting evidence";
    const actionText =
      isApproved
        ? persona === "pm"
          ? `Record transfer for ${nextPaymentStage.stageName}`
          : `View ${nextPaymentStage.stageName} transfer status`
        : isEligible
          ? persona === "pm"
            ? `Approve ${nextPaymentStage.stageName} installment`
            : `Review ${nextPaymentStage.stageName} installment`
          : isReadOnly
            ? `View evidence for ${linkedRoomLabel}`
            : isOnHold
              ? `Resolve ${nextPaymentStage.statusReason.replace(/^On hold · /, "")}`
              : isAwaitingEvidence
                ? persona === "engineer"
                  ? `Capture ${linkedRoomLabel} evidence`
                  : `Request evidence for ${linkedRoomLabel}`
                : `Review ${linkedRoomLabel} evidence`;
    urgentDecisions.push({
      id: "dec-evidence",
      tone: isOnHold ? "red" : "amber",
      text: actionText,
      btnLabel: isApproved
        ? persona === "pm"
          ? "Record transfer"
          : "View payment"
        : isEligible
          ? "Review installment"
          : isReadOnly
            ? "View evidence"
            : persona === "engineer" && isAwaitingEvidence
              ? "Capture evidence"
              : isOnHold
                ? "Open linked room"
                : isAwaitingEvidence
                  ? "Request evidence"
                  : "Review evidence",
      onClick: () => {
        if (isApproved || isEligible) {
          setActiveView("money");
        } else if (isOnHold) {
          const linkedDefect = project.defects.find(
            (defect) =>
              !defect.resolved &&
              nextPaymentStage.linkedRoomIds.includes(defect.roomId)
          );
          if (linkedDefect) {
            setLens("heatmap");
            setSelectedDefectId(linkedDefect.id);
            jumpToFloor(linkedDefect.floor, "twin3d");
          } else if (linkedPaymentRooms[0]) {
            jumpToFloor(linkedPaymentRooms[0].floor, "planner");
          } else {
            setActiveView("planner");
          }
        } else {
          setActiveView("voice");
        }
      },
    });
  }

  if (lowCement) {
    urgentDecisions.push({
      id: "dec-cement",
      tone: "amber",
      text: `Restock cement — ${project.siteStore.cementBagsLeft} bags left (~3 days)`,
      btnLabel: "Update Stock",
      onClick: () => setActiveView("money"),
    });
  }

  if (maxDelayDays > 0 || estimatedDelayCostPkr > 0) {
    urgentDecisions.push({
      id: "dec-delay",
      tone: "amber",
      text: `Adjust Floor 2 schedule (${maxDelayDays}d delay, +${formatPkr(estimatedDelayCostPkr)})`,
      btnLabel: "Open Plan",
      onClick: () => setActiveView("planner"),
    });
  }

  return (
    <div className="space-y-5">
      {/* Dismissible 4-Step Visual Journey Strip for First-Time Users */}
      {welcomeGuideOpen && (
        <div className="relative overflow-hidden rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50 via-white to-emerald-50/70 p-5 shadow-xs dark:border-blue-500/30 dark:from-[#162032] dark:via-[#161d29] dark:to-[#13221f]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-blue-600 p-2.5 text-white shadow-sm">
                <Compass className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  New User? Start Here — How BuildOps Protects Your Plot &amp; Budget
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  4 simple steps from empty plot to safe handover (zero engineering jargon)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {!hasCustomProject ? (
                <button
                  type="button"
                  onClick={() => setCustomBuilderOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-500"
                >
                  <Plus className="h-4 w-4" />
                  Create my building
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    setActiveView(evidenceStats.submittedCount > 0 ? "voice" : "planner")
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-blue-500"
                >
                  {evidenceStats.submittedCount > 0
                    ? `Review ${evidenceStats.submittedCount} submission${evidenceStats.submittedCount > 1 ? "s" : ""}`
                    : "Open 2D Floor Plan"}
                </button>
              )}
              <button
                type="button"
                onClick={() => setWelcomeGuideOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-white/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                aria-label="Dismiss First-Time Guide"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => setCustomBuilderOpen(true)}
              className="rounded-xl border border-blue-200/80 bg-white/90 p-3 text-left transition hover:border-blue-500 dark:border-slate-700 dark:bg-[#0f141c]/90 dark:hover:border-blue-400"
            >
              <div className="text-[11px] font-extrabold text-blue-600 dark:text-blue-400">
                Step 1: Enter Plot &amp; Budget
              </div>
              <div className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                BuildOps calculates rules, materials &amp; best finish
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveView("twin3d")}
              className="rounded-xl border border-slate-200 bg-white/90 p-3 text-left transition hover:border-blue-500 dark:border-slate-700 dark:bg-[#0f141c]/90 dark:hover:border-blue-400"
            >
              <div className="text-[11px] font-extrabold text-blue-600 dark:text-blue-400">
                Step 2: See 2D Plan &amp; 3D Walk
              </div>
              <div className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                Walk inside your rooms before brick 1 is laid
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveView("voice")}
              className="rounded-xl border border-slate-200 bg-white/90 p-3 text-left transition hover:border-blue-500 dark:border-slate-700 dark:bg-[#0f141c]/90 dark:hover:border-blue-400"
            >
              <div className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">
                Step 3: Track Daily Work &amp; Cash
              </div>
              <div className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                Workers speak/snap photos; payments stay safe
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setLens("heatmap");
                setActiveView("twin3d");
              }}
              className="rounded-xl border border-slate-200 bg-white/90 p-3 text-left transition hover:border-blue-500 dark:border-slate-700 dark:bg-[#0f141c]/90 dark:hover:border-blue-400"
            >
              <div className="text-[11px] font-extrabold text-amber-600 dark:text-amber-400">
                Step 4: Inspect defects &amp; handover
              </div>
              <div className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                Review linked defects, evidence, and handover status
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Page Title & Single Handover Date Placement */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {project.name}
            </h2>
            {isSampleProject && (
              <span className="rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                Sample project
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {project.location} • Target Handover: {project.handoverDate} • Last site update: {lastSiteUpdate}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {persona === "auditor" && (
            <>
              <button
                type="button"
                onClick={() => {
                  setLens("heatmap");
                  setActiveView("twin3d");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300"
              >
                <Flame className="h-3.5 w-3.5" />
                {t.cracksLens}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLens("seismic");
                  setActiveView("twin3d");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                {t.earthquakeLens}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setActiveView("twin3d")}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-blue-500"
          >
            <Box className="h-4 w-4" />
            Open 3D Building
          </button>
        </div>
      </div>

      {/* Overseas Owner View-Only Vault (Only when Role = Overseas Owner) */}
      {persona === "buyer" && (
        <div className="space-y-3">
          <div
            className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center ${
              installmentVerdict.status === "hold"
                ? "border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-500/50 dark:bg-rose-950/35 dark:text-rose-100"
                : "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-100"
            }`}
          >
            <div className="flex items-start gap-3">
              {installmentVerdict.status === "hold" ? (
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
              ) : (
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
              )}
              <div>
                <div className="text-sm font-extrabold">
                  {installmentVerdict.headline}
                </div>
                <div className="mt-0.5 text-xs opacity-90">
                  {installmentVerdict.reasons.length > 0
                    ? installmentVerdict.reasons.join(" • ")
                    : "No unpaid installment needs review."}
                </div>
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-1 text-[11px] font-bold text-slate-800 dark:border-slate-700 dark:bg-[#0f141c] dark:text-slate-200">
              <Lock className="h-3 w-3 text-blue-600 dark:text-blue-400" />
              Live Owner Link — View Only
            </span>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#161d29]">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Submitted Evidence (Owner View)
              </h3>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Human review status; no automated image verdict
              </span>
            </div>
            {(project.evidenceSubmissions ?? []).length === 0 ? (
              <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-[#0f141c]">
                No site evidence has been submitted for this project.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(project.evidenceSubmissions ?? []).slice().reverse().slice(0, 6).map((submission) => (
                  <div key={submission.id} className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-800 dark:bg-[#0f141c]">
                    {submission.previewDataUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={submission.previewDataUrl} alt={`Evidence for ${submission.milestoneLabel}`} className="h-28 w-full rounded-lg object-cover" />
                    ) : (
                      <div className="flex h-28 items-center justify-center rounded-lg bg-slate-200 text-xs text-slate-500 dark:bg-slate-800">
                        {submission.fileName}
                      </div>
                    )}
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-1 px-1 text-xs">
                      <span className="font-bold">Room {submission.roomId.replace("R-", "")} · {submission.milestoneLabel}</span>
                      <span className="font-bold text-slate-600 dark:text-slate-300">{submission.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ROW 1: 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {/* 1. Work Done: Reported complete vs Completion approved */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#161d29]">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
            <span>{t.workDone}</span>
            {maxDelayDays > 0 ? (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                {maxDelayDays} Days Late
              </span>
            ) : (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                On Time
              </span>
            )}
          </div>
          <div className="mt-2.5 space-y-2">
            <div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Reported complete
                </span>
                <span className="font-mono font-extrabold text-slate-900 dark:text-white">
                  {overallProgress}%
                </span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all"
                  style={{ width: `${overallProgress}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Completion approved
                </span>
                <span className="font-mono font-extrabold text-emerald-700 dark:text-emerald-400">
                  {approvedProgressPct}%
                </span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full border border-emerald-500/30 bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${approvedProgressPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 2. Budget estimate & Forecast final cost */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#161d29]">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
            <span>Budget &amp; Forecast</span>
            <Coins className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {formatCroreLakh(
                actualSpendRecorded ? actualSpendToDatePkr : budgetEstimatePkr
              )}
            </span>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {actualSpendRecorded ? "actual spend to date" : "budget estimate"}
            </span>
          </div>
          <div className="mt-1.5 space-y-0.5 text-[11px]">
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
              <span>Budget estimate:</span>
              <strong className="font-mono">{formatCroreLakh(budgetEstimatePkr)}</strong>
            </div>
            <div className="flex items-center justify-between text-amber-700 dark:text-amber-300">
              <span>Forecast final cost:</span>
              <strong className="font-mono">
                {formatCroreLakh(projectedFinalCostPkr)}
              </strong>
            </div>
            {!actualSpendRecorded && (
              <div className="text-[10px] text-slate-500">
                Forecast opens on the estimate until actual spending is recorded.
              </div>
            )}
          </div>
        </div>

        {/* 3. Open site issues & Evidence awaiting review */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#161d29]">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
            <span>Open site issues</span>
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {openProblemsCount} open
            </span>
            <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
              · {issuesBlockingInstallmentCount} linked issue{issuesBlockingInstallmentCount === 1 ? "" : "s"} block{issuesBlockingInstallmentCount === 1 ? "s" : ""} this installment
            </span>
          </div>
          <div className="mt-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] dark:bg-[#0f141c]">
            <div className="font-bold text-slate-700 dark:text-slate-200">
              Evidence awaiting review
            </div>
            <div className="text-slate-500 dark:text-slate-400">
              {evidenceStats.submittedCount} submitted · {evidenceStats.awaitingReviewCount} awaiting review · {evidenceStats.needsNewPhotoCount} needs a new photo
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAuditModalOpen(true)}
            className="mt-2 inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <FileCheck2 className="h-3 w-3 text-blue-600 dark:text-blue-400" />
            Open Report
          </button>
        </div>

        {/* 4. Next Payment (Milestone-Specific Eligibility) */}
        <div
          className={`rounded-2xl border p-4 shadow-xs ${
            nextPaymentStage?.eligibilityStatus === "On hold"
              ? "border-rose-300 bg-rose-50/70 dark:border-rose-500/50 dark:bg-rose-950/25"
              : "border-slate-200 bg-white dark:border-slate-800 dark:bg-[#161d29]"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
            <span>{t.nextPayment}</span>
            <button
              type="button"
              onClick={() => setActiveView("money")}
              className="text-[11px] font-bold text-blue-600 hover:underline dark:text-blue-400"
            >
              Payments →
            </button>
          </div>
          {nextPaymentStage ? (
            <>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <span className="text-base font-extrabold text-slate-900 dark:text-white">
                  {nextPaymentStage.stageName}
                </span>
                <span className="font-mono text-xs font-bold text-slate-600 dark:text-slate-300">
                  {formatCroreLakh(nextPaymentStage.amountPkr)}
                </span>
              </div>
              <div className="mt-2">
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                    nextPaymentStage.eligibilityStatus === "On hold"
                      ? "bg-rose-600 text-white"
                      : nextPaymentStage.eligibilityStatus === "Eligible for approval"
                        ? "bg-emerald-600 text-white"
                        : "bg-amber-500 text-white"
                  }`}
                >
                  {nextPaymentStage.eligibilityStatus}
                </span>
              </div>
              <div className="mt-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                {nextPaymentStage.statusReason}
              </div>
            </>
          ) : (
            <div className="mt-3">
              <span className="inline-block rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                Paid
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ROW 2: "Decisions Needed Today" Strip */}
      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs dark:border-slate-800 dark:bg-[#161d29]">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Decisions Needed Today
          </span>
          <span className="text-[11px] text-slate-400">
            {urgentDecisions.length === 0
              ? "All clear"
              : `${urgentDecisions.length} action(s)`}
          </span>
        </div>

        {urgentDecisions.length === 0 ? (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            All Clear — No Urgent Decisions Today
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-3">
            {urgentDecisions.map((dec) => (
              <div
                key={dec.id}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                  dec.tone === "red"
                    ? "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-500/40 dark:bg-rose-950/30 dark:text-rose-200"
                    : "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/35 dark:bg-amber-950/25 dark:text-amber-200"
                }`}
              >
                <span className="font-bold">{dec.text}</span>
                <button
                  type="button"
                  onClick={dec.onClick}
                  className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-extrabold text-white transition ${
                    dec.tone === "red"
                      ? "bg-rose-600 hover:bg-rose-500"
                      : "bg-amber-600 hover:bg-amber-500"
                  }`}
                >
                  {dec.btnLabel}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ROW 3: Balanced Left & Right Deep Dive */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        {/* Left Column: Floor-by-Floor Progress + Contractor Proof & Building Rules */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#161d29] lg:col-span-6">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {t.floorProgressTitle}
                </h3>
              </div>
              <div className="flex flex-wrap gap-2.5 text-[10px] font-bold">
                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Done
                </span>
                <span className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-300">
                  <span className="h-2 w-2 rounded-full bg-blue-500" />
                  Working
                </span>
                <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  Late
                </span>
                <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-300">
                  <span className="h-2 w-2 rounded-full bg-rose-500" />
                  Problem
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              {floors.map((floor) => {
                const pct = floorProgressMap[floor] ?? 0;
                const fRooms = project.rooms.filter((r) => r.floor === floor);
                const problemCount = fRooms.filter(
                  (r) => r.hasClash || r.photoVerified === "mismatch"
                ).length;
                const lateCount = fRooms.filter((r) => r.delayDays > 0).length;

                return (
                  <div
                    key={floor}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3 transition hover:border-blue-400 dark:border-slate-800 dark:bg-[#0f141c] dark:hover:border-blue-500/50"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => jumpToFloor(floor, "planner")}
                        className="flex items-center gap-2 text-left"
                      >
                        <span className="rounded bg-blue-100 px-2 py-0.5 font-mono text-xs font-bold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                          F{floor}
                        </span>
                        <span className="text-xs font-bold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-300">
                          Floor {floor} ({fRooms.length} rooms)
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                      </button>

                      <div className="flex items-center gap-2">
                        {problemCount > 0 && (
                          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                            {problemCount} Problem
                          </span>
                        )}
                        {lateCount > 0 && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                            {lateCount} Late
                          </span>
                        )}
                        <span className="font-mono text-xs font-extrabold text-slate-900 dark:text-white">
                          {pct}%
                        </span>
                        <button
                          type="button"
                          onClick={() => jumpToFloor(floor, "twin3d")}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-600/10 px-2 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-600/20 dark:bg-blue-500/15 dark:text-blue-300"
                        >
                          <Box className="h-3 w-3" />
                          Open 3D
                        </button>
                      </div>
                    </div>

                    <div
                      onClick={() => jumpToFloor(floor, "planner")}
                      className="mt-2 h-2 w-full cursor-pointer overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
                    >
                      <div
                        className={`h-full rounded-full transition-all ${
                          pct === 100
                            ? "bg-emerald-500"
                            : problemCount > 0
                              ? "bg-rose-500"
                              : lateCount > 0
                                ? "bg-amber-500"
                                : "bg-blue-600"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Card Inside Left Column: Contractor Proof & Building Rules (Plain-English Subtitles) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0f141c]">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                  Contractor Proof &amp; Building Rules
                </span>
                {project.specs?.finishVerdictTitle && (
                  <div className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                    {project.specs.finishVerdictTitle}
                  </div>
                )}
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                  project.specs?.ruleOk !== false
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                    : "bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300"
                }`}
              >
                {project.specs?.ruleMessage || "All Local Rules Passed"}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#161d29]">
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  Reviewed Evidence
                </div>
                <div className="mt-0.5 text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                  {photoVerifiedPct}% of started rooms reviewed
                </div>
                <div className="text-[10px] text-slate-400">
                  Contractor On-Time Score: {onTimeScorePct}%
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#161d29]">
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  Plot Space Covered: {project.specs?.groundCoveragePct ?? 75.7}%
                </div>
                <div className="mt-0.5 text-xs font-extrabold text-slate-900 dark:text-white">
                  {Math.round(100 - (project.specs?.groundCoveragePct ?? 75.7))}% kept open for lawn &amp; air
                </div>
                <div className="text-[10px] text-slate-400">
                  Open Margins (Setbacks): Front {project.specs?.setbacksFt.front ?? 10}ft / Rear {project.specs?.setbacksFt.rear ?? 7}ft
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-2.5 sm:col-span-2 dark:border-slate-800 dark:bg-[#161d29]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                    Floor Ratio (FAR): {project.specs?.far ?? 1.51}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Built Area: {(project.specs?.totalCoveredSqFt ?? 3710).toLocaleString()} sq ft
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  Total floor area allowed on your plot (mandatory empty space left on front/back/sides)
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Simplified Money & Stage Chart (1 single progress bar per stage + budget-cap marker) */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#161d29] lg:col-span-6">
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Coins className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {t.moneyChartTitle}
                </h3>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Vertical line = Stage Budget Cap
              </span>
            </div>

            {/* Top Headline Strip: Forecast final cost + Live Cost / Sq. Ft. */}
            <div className="mb-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#0f141c]">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Forecast final cost
                </div>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                    {formatCroreLakh(projectedFinalCostPkr)}
                  </span>
                  <span
                    className={`text-[11px] font-bold ${
                      forecastOverrunPkr > 0
                        ? "text-amber-600 dark:text-amber-300"
                        : "text-emerald-600 dark:text-emerald-400"
                    }`}
                  >
                    {forecastOverrunPkr > 0
                      ? `+${formatCroreLakh(forecastOverrunPkr)} over`
                      : "Matches budget estimate"}
                  </span>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#0f141c]">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Live Cost / Sq. Ft.
                </div>
                <div className="mt-0.5 text-lg font-extrabold text-blue-600 dark:text-blue-400">
                  PKR {liveCostPerSqFt.toLocaleString()} / sq ft
                </div>
              </div>
            </div>

            {/* 1 Clean Single Progress Bar Per Stage */}
            <div className="space-y-3.5">
              {project.stageSpend.map((s) => {
                const over = s.actualPkr > s.plannedPkr;
                // Normalize track so budget cap sits at 80% of bar width; overrun pushes past 80% toward 100%
                const capPct = 80;
                const fillPct = Math.min(
                  100,
                  Math.round((s.actualPkr / Math.max(1, s.plannedPkr)) * capPct)
                );
                const stageSharePct = Math.round(
                  (s.plannedPkr / totalPlannedStagePkr) * 100
                );
                const barWidthRel = Math.max(
                  45,
                  Math.round((s.plannedPkr / maxStageScale) * 100)
                );

                return (
                  <div
                    key={s.id}
                    className={`rounded-xl border p-3 ${
                      over
                        ? "border-rose-200 bg-rose-50/60 dark:border-rose-500/35 dark:bg-rose-950/20"
                        : "border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0f141c]"
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800 dark:text-slate-100">
                        {lang === "ur" ? s.stageUr : s.stage}{" "}
                        <span className="text-[10px] font-normal text-slate-400">
                          ({stageSharePct}%)
                        </span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        <span
                          className={
                            over
                              ? "font-extrabold text-rose-600 dark:text-rose-400"
                              : "font-extrabold text-emerald-600 dark:text-emerald-400"
                          }
                        >
                          {formatCroreLakh(s.actualPkr)}
                        </span>{" "}
                        / {formatCroreLakh(s.plannedPkr)}
                      </span>
                    </div>

                    <div
                      className="relative h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
                      style={{ width: `${barWidthRel}%` }}
                    >
                      <div
                        className={`h-full rounded-full transition-all ${
                          over ? "bg-rose-500" : "bg-blue-600"
                        }`}
                        style={{ width: `${Math.max(3, fillPct)}%` }}
                      />
                      {/* Vertical Budget Cap Marker */}
                      <div
                        className="absolute inset-y-0 w-0.5 bg-slate-900/70 dark:bg-white/80"
                        style={{ left: `${capPct}%` }}
                        title={`Planned Cap: ${formatCroreLakh(s.plannedPkr)}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ROW 4: Live Site Operations (Site Material Store + Live Updates) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Site Material Store & Workers */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#161d29] lg:col-span-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {t.siteStoreTitle}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              {lowCement && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                  Low Cement!
                </span>
              )}
              <button
                type="button"
                onClick={() => setActiveView("money")}
                className="text-xs font-bold text-blue-600 hover:underline dark:text-blue-400"
              >
                Update Stock →
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div
              className={`rounded-xl border p-3 ${
                lowCement
                  ? "border-amber-300 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-950/25"
                  : "border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0f141c]"
              }`}
            >
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Cement Left
              </div>
              <div className="mt-0.5 text-lg font-extrabold text-slate-900 dark:text-white">
                {project.siteStore.cementBagsLeft} Bags
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#0f141c]">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Steel (Sariya)
              </div>
              <div className="mt-0.5 text-lg font-extrabold text-slate-900 dark:text-white">
                {project.siteStore.steelTonnesLeft} T
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#0f141c]">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Bricks
              </div>
              <div className="mt-0.5 text-lg font-extrabold text-slate-900 dark:text-white">
                {project.siteStore.bricksLeft.toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#0f141c]">
              <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                <Users className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                Workers Today
              </div>
              <div className="mt-0.5 text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                {project.siteStore.workersToday}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Live Site Updates & Approvals */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#161d29] lg:col-span-6">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {t.liveUpdatesTitle}
              </h3>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              Live
            </span>
          </div>

          <div className="max-h-56 flex-1 space-y-2 overflow-y-auto pr-1">
            {logs.map((item) => {
              const border =
                item.severity === "danger"
                  ? "border-rose-200 bg-rose-50 dark:border-rose-500/40 dark:bg-rose-950/25"
                  : item.severity === "warning"
                    ? "border-amber-200 bg-amber-50 dark:border-amber-500/35 dark:bg-amber-950/20"
                    : item.severity === "success"
                      ? "border-emerald-200 bg-emerald-50 dark:border-emerald-500/35 dark:bg-emerald-950/20"
                      : "border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0f141c]";

              return (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3 text-xs ${border}`}
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {item.actor}
                    </span>
                    <span>{item.timestamp}</span>
                  </div>
                  <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-200">
                    {item.message}
                  </p>
                  {item.actionType && !item.actionHandled && !isReadOnly && (
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleLogAction(item.id)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold text-white ${
                          item.actionType === "stop_payment"
                            ? "bg-rose-600 hover:bg-rose-500"
                            : "bg-emerald-600 hover:bg-emerald-500"
                        }`}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {item.actionType === "fix_room"
                          ? t.fixNow
                          : item.actionType === "stop_payment"
                            ? "Stop Payment"
                            : "Approve"}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
