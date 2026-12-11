"use client";

import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  QrCode,
  ShieldAlert,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { useBuildOps } from "@/context/BuildOpsContext";
import { computeRoomProgress } from "@/data/projects";
import { formatPkr, ROOM_STATUS_META } from "@/lib/statusStyles";
import { UI_TEXT } from "@/lib/i18n";
import { InfoPopover } from "@/components/InfoPopover";

export function RoomInspectorDrawer() {
  const {
    selectedRoom,
    inspectorOpen,
    setInspectorOpen,
    toggleMilestone,
    resolveRoomClash,
    setQrModalRoomId,
    isReadOnly,
    floorProgressMap,
    overallProgress,
    setActiveView,
    focusFloorIn3D,
    lang,
  } = useBuildOps();

  if (!inspectorOpen || !selectedRoom) return null;

  const t = UI_TEXT[lang];
  const roomPct = computeRoomProgress(selectedRoom);
  const floorPct = floorProgressMap[selectedRoom.floor] ?? 0;
  const statusMeta = ROOM_STATUS_META[selectedRoom.status];

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-950/50 backdrop-blur-[2px]">
      <div
        className="flex-1"
        onClick={() => setInspectorOpen(false)}
        aria-hidden="true"
      />
      <aside className="relative flex h-full w-full max-w-md flex-col border-l border-slate-800 bg-slate-900 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-cyan-500/15 px-2 py-0.5 font-mono text-xs font-semibold text-cyan-300">
                Room {selectedRoom.code}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusMeta.badgeClass}`}
              >
                {lang === "ur" ? statusMeta.labelUr : statusMeta.label}
              </span>
            </div>
            <h3 className="mt-1.5 text-lg font-bold text-white">
              {selectedRoom.name}
            </h3>
            <p className="text-xs text-slate-400">
              Floor {selectedRoom.floor} • Updated {selectedRoom.lastUpdated}
            </p>
          </div>
          <button
            onClick={() => setInspectorOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close Room Drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Live % Rollup */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <div className="text-[11px] text-slate-400">Room Done</div>
              <div className="mt-0.5 text-xl font-extrabold text-cyan-300">
                {roomPct}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <div className="text-[11px] text-slate-400">
                Floor {selectedRoom.floor}
              </div>
              <div className="mt-0.5 text-xl font-extrabold text-slate-100">
                {floorPct}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <div className="text-[11px] text-slate-400">Full Building</div>
              <div className="mt-0.5 text-xl font-extrabold text-emerald-300">
                {overallProgress}%
              </div>
            </div>
          </div>

          {/* Room Problem Box */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                <Users className="h-4 w-4 text-cyan-400" />
                Teams Working Here
                <InfoPopover
                  title="Room Capacity Rule"
                  details="Deterministic schedule engine enforces max 1 active trade per room to prevent workspace clashes and idle labor loss."
                />
              </div>
              <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                1 Team Max
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {selectedRoom.activeTrades.length > 0 ? (
                selectedRoom.activeTrades.map((trade) => (
                  <span
                    key={trade}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                      selectedRoom.hasClash
                        ? "border border-rose-500/40 bg-rose-500/15 text-rose-200"
                        : "border border-slate-700 bg-slate-800 text-slate-200"
                    }`}
                  >
                    {trade}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-500">
                  No team working right now
                </span>
              )}
            </div>

            {selectedRoom.hasClash && (
              <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <div className="text-xs text-rose-200">
                    <p className="font-bold text-rose-300">Room Problem</p>
                    <p className="mt-0.5 text-rose-200/90">
                      {selectedRoom.clashDetail ||
                        `2 teams booked in Room ${selectedRoom.code} at the same time.`}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => resolveRoomClash(selectedRoom.id)}
                  disabled={isReadOnly}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Wrench className="h-3.5 w-3.5" />
                  {t.fixNow}
                </button>
              </div>
            )}
          </div>

          {selectedRoom.photoVerified === "mismatch" && (
            <div className="rounded-xl border border-rose-500/50 bg-rose-950/50 p-3.5 text-xs text-rose-200">
              <div className="flex items-center gap-2 font-bold text-rose-300">
                <ShieldAlert className="h-4 w-4" />
                Wrong Photo! Payment Stopped
              </div>
              <p className="mt-1">{selectedRoom.photoNote}</p>
            </div>
          )}

          {selectedRoom.delayDays > 0 && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-200">
              <div className="flex items-center justify-between font-bold text-amber-300">
                <span>{selectedRoom.delayDays} Days Late</span>
                <span>+{formatPkr(selectedRoom.delayCostPkr)}</span>
              </div>
              {selectedRoom.delayReason && (
                <p className="mt-1 text-amber-200/90">
                  Reason: {selectedRoom.delayReason}
                </p>
              )}
            </div>
          )}

          {/* Work Checklist */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Work Checklist (Tap to Mark Done)
              </h4>
              {isReadOnly && (
                <span className="text-[11px] text-amber-400">View Only</span>
              )}
            </div>

            <div className="space-y-2">
              {selectedRoom.milestones.map((m) => (
                <button
                  key={m.key}
                  onClick={() => toggleMilestone(selectedRoom.id, m.key)}
                  disabled={isReadOnly}
                  className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-left transition ${
                    m.completed
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-100"
                      : "border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700"
                  } disabled:cursor-not-allowed disabled:opacity-75`}
                >
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2
                      className={`h-5 w-5 shrink-0 ${
                        m.completed ? "text-emerald-400" : "text-slate-600"
                      }`}
                    />
                    <span className="text-sm font-semibold">
                      {lang === "ur" ? m.labelUr : m.label}
                    </span>
                  </div>
                  <span className="rounded bg-slate-800/90 px-2 py-0.5 font-mono text-xs font-bold text-slate-300">
                    {m.weight}%
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex gap-2.5 border-t border-slate-800 bg-slate-950/70 px-5 py-3.5">
          <button
            onClick={() => setQrModalRoomId(selectedRoom.id)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-2.5 text-xs font-bold text-cyan-200 transition hover:bg-cyan-500/20"
          >
            <QrCode className="h-4 w-4" />
            {t.roomQrCode}
          </button>
          <button
            onClick={() => {
              setInspectorOpen(false);
              setActiveView("twin3d");
              focusFloorIn3D(selectedRoom.floor);
            }}
            className="flex-1 rounded-xl bg-cyan-500 px-3 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-cyan-400"
          >
            See in 3D
          </button>
        </div>
      </aside>
    </div>
  );
}
