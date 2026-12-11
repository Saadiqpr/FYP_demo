"use client";

import React, { useState } from "react";
import {
  Camera,
  CheckCircle2,
  Hammer,
  Mic,
  Minus,
  Package,
  Plus,
  QrCode,
  Signal,
  Smartphone,
  Users,
  AlertTriangle,
  Wifi,
} from "lucide-react";
import { useBuildOps } from "@/context/BuildOpsContext";
import { VoiceUpdaterPanel } from "@/components/widgets/VoiceUpdaterPanel";
import { PhotoLieDetectorPanel } from "@/components/widgets/PhotoLieDetectorPanel";
import { computeRoomProgress } from "@/data/projects";

export function SiteEngineerMobileFrame() {
  const {
    project,
    selectedRoom,
    selectRoom,
    setRoomQuickStatus,
    recordMaterialMovement,
    adjustWorkersToday,
    setQrModalRoomId,
    setPersona,
  } = useBuildOps();

  const [subScreen, setSubScreen] = useState<"home" | "voice" | "photo">("home");

  const activeRoom = selectedRoom || project.rooms[0];

  return (
    <div className="flex flex-1 flex-col items-center justify-start overflow-y-auto px-4 py-5">
      <div className="mb-3 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 font-semibold text-blue-700 dark:border-sky-500/40 dark:bg-sky-500/10 dark:text-sky-300">
          <Smartphone className="h-3.5 w-3.5" />
          Site Worker Phone Mode (Easy Tap &amp; Speak)
        </span>
        <button
          type="button"
          onClick={() => setPersona("pm")}
          className="rounded-full border border-slate-300 bg-white px-3 py-1 font-semibold text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:text-white"
        >
          Back to Full Screen
        </button>
      </div>

      {/* Centered Mobile Phone Frame */}
      <div className="relative flex h-[760px] w-full max-w-[395px] flex-col overflow-hidden rounded-[42px] border-[6px] border-slate-700 bg-slate-950 shadow-[0_25px_70px_-15px_rgba(14,165,233,0.3)]">
        {/* Top Status Bar */}
        <div className="flex items-center justify-between bg-slate-900 px-6 pt-3 pb-2 text-[11px] font-semibold text-slate-300">
          <span>12:15</span>
          <div className="h-4 w-24 rounded-full bg-slate-950" />
          <div className="flex items-center gap-1.5">
            <Signal className="h-3 w-3 text-emerald-400" />
            <Wifi className="h-3 w-3 text-sky-400" />
          </div>
        </div>

        {/* Phone Header with Room Picker */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-4 py-2.5">
          <div>
            <div className="text-xs font-extrabold text-white">
              BuildOps Worker
            </div>
            <div className="text-[11px] text-sky-300">
              Room {activeRoom.code} • {computeRoomProgress(activeRoom)}% Done
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <select
              aria-label="Pick Room"
              value={activeRoom.id}
              onChange={(e) => selectRoom(e.target.value, false)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs font-bold text-white"
            >
              {project.rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  Room {r.code}
                </option>
              ))}
            </select>
            <button
              onClick={() => setQrModalRoomId(activeRoom.id)}
              className="rounded-lg bg-slate-800 p-1.5 text-cyan-300 hover:bg-slate-700"
              aria-label="Show Room QR"
            >
              <QrCode className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Phone Scroll Area */}
        <div className="flex-1 overflow-y-auto p-4">
          {subScreen === "home" && (
            <div className="space-y-4">
              {/* Huge Round Blue Microphone Button + Huge Camera Button */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setSubScreen("voice")}
                  className="flex flex-col items-center justify-center gap-2.5 rounded-3xl bg-sky-500 p-4 text-center text-slate-950 shadow-lg shadow-sky-950/50 transition active:scale-95 hover:bg-sky-400"
                >
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/90 text-sky-600 shadow-inner">
                    <Mic className="h-8 w-8" />
                  </div>
                  <span className="text-xs leading-tight font-extrabold">
                    Speak Update (Urdu / English)
                  </span>
                </button>

                <button
                  onClick={() => setSubScreen("photo")}
                  className="flex flex-col items-center justify-center gap-2.5 rounded-3xl border-2 border-cyan-500/50 bg-slate-900 p-4 text-center text-white shadow-lg transition active:scale-95 hover:border-cyan-400"
                >
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-cyan-500/20 text-cyan-300">
                    <Camera className="h-8 w-8" />
                  </div>
                  <span className="text-xs leading-tight font-extrabold">
                    Take Room Photo
                  </span>
                </button>
              </div>

              {/* 3 Giant Color Tap Cards */}
              <div>
                <div className="mb-2 text-center text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Tap Room {activeRoom.code} Status
                </div>
                <div className="grid grid-cols-1 gap-2.5">
                  <button
                    onClick={() => setRoomQuickStatus(activeRoom.id, "done")}
                    className="flex items-center justify-between rounded-2xl border-2 border-emerald-500/60 bg-emerald-500/20 px-4 py-3.5 text-left transition active:scale-[0.98] hover:bg-emerald-500/30"
                  >
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="h-7 w-7 text-emerald-400" />
                      <div>
                        <div className="text-sm font-extrabold text-white">
                          Work Done ✅
                        </div>
                        <div className="text-[11px] text-emerald-200">
                          Kaam Mukammal
                        </div>
                      </div>
                    </div>
                    <span className="rounded-lg bg-emerald-500 px-2.5 py-1 text-xs font-extrabold text-slate-950">
                      100%
                    </span>
                  </button>

                  <button
                    onClick={() => setRoomQuickStatus(activeRoom.id, "working")}
                    className="flex items-center justify-between rounded-2xl border-2 border-sky-500/60 bg-sky-500/20 px-4 py-3.5 text-left transition active:scale-[0.98] hover:bg-sky-500/30"
                  >
                    <div className="flex items-center gap-3">
                      <Hammer className="h-7 w-7 text-sky-400" />
                      <div>
                        <div className="text-sm font-extrabold text-white">
                          Working 🔨
                        </div>
                        <div className="text-[11px] text-sky-200">
                          Kaam Jaari Hai
                        </div>
                      </div>
                    </div>
                    <span className="rounded-lg bg-sky-500 px-2.5 py-1 text-xs font-extrabold text-slate-950">
                      ACTIVE
                    </span>
                  </button>

                  <button
                    onClick={() => setRoomQuickStatus(activeRoom.id, "problem")}
                    className="flex items-center justify-between rounded-2xl border-2 border-amber-500/60 bg-amber-500/20 px-4 py-3.5 text-left transition active:scale-[0.98] hover:bg-amber-500/30"
                  >
                    <div className="flex items-center gap-3">
                      <AlertTriangle className="h-7 w-7 text-amber-400" />
                      <div>
                        <div className="text-sm font-extrabold text-white">
                          Problem / Late ⚠️
                        </div>
                        <div className="text-[11px] text-amber-200">
                          Masla / Der Ho Gayi
                        </div>
                      </div>
                    </div>
                    <span className="rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-extrabold text-slate-950">
                      ALERT
                    </span>
                  </button>
                </div>
              </div>

              {/* Today's Cement & Workers +/- Counters */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-3.5">
                <div className="mb-2.5 text-xs font-extrabold text-white">
                  Today&apos;s Cement & Workers
                </div>
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between rounded-xl bg-slate-950 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-amber-400" />
                      <div>
                        <div className="text-xs font-bold text-white">
                          Cement Used
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Left: {project.siteStore.cementBagsLeft} bags
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-8 text-center font-mono text-sm font-extrabold text-amber-300">
                        {project.siteStore.cementUsedToday}
                      </span>
                      <button
                        onClick={() =>
                          recordMaterialMovement({
                            material: "cement",
                            type: "issued",
                            quantity: 1,
                            unit: "50 kg bags",
                            note: "Site worker daily issue",
                          })
                        }
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-slate-950 hover:bg-amber-400"
                        aria-label="Increase cement used"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-slate-950 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-emerald-400" />
                      <div>
                        <div className="text-xs font-bold text-white">
                          Workers Today
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Mazdoor Hazri
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => adjustWorkersToday(-1)}
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 text-white hover:bg-slate-700"
                        aria-label="Decrease workers"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-8 text-center font-mono text-sm font-extrabold text-emerald-300">
                        {project.siteStore.workersToday}
                      </span>
                      <button
                        onClick={() => adjustWorkersToday(1)}
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                        aria-label="Increase workers"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {subScreen === "voice" && (
            <div className="space-y-3">
              <button
                onClick={() => setSubScreen("home")}
                className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200"
              >
                ← Back to Big Buttons
              </button>
              <VoiceUpdaterPanel compact />
            </div>
          )}

          {subScreen === "photo" && (
            <div className="space-y-3">
              <button
                onClick={() => setSubScreen("home")}
                className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200"
              >
                ← Back to Big Buttons
              </button>
              <PhotoLieDetectorPanel compact />
            </div>
          )}
        </div>

        {/* Bottom Phone Tab Bar */}
        <div className="grid grid-cols-3 border-t border-slate-800 bg-slate-900 px-2 py-2">
          <button
            onClick={() => setSubScreen("home")}
            className={`flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-bold ${
              subScreen === "home" ? "text-sky-300" : "text-slate-400"
            }`}
          >
            <Hammer className="h-4 w-4" />
            Quick Tap
          </button>
          <button
            onClick={() => setSubScreen("voice")}
            className={`flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-bold ${
              subScreen === "voice" ? "text-sky-300" : "text-slate-400"
            }`}
          >
            <Mic className="h-4 w-4" />
            Speak Urdu
          </button>
          <button
            onClick={() => setSubScreen("photo")}
            className={`flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-bold ${
              subScreen === "photo" ? "text-sky-300" : "text-slate-400"
            }`}
          >
            <Camera className="h-4 w-4" />
            Photo Check
          </button>
        </div>
      </div>
    </div>
  );
}
