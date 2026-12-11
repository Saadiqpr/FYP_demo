"use client";

import React, { useEffect, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import {
  Box,
  Building2,
  Coins,
  Compass,
  FileCheck2,
  Languages,
  LayoutDashboard,
  Lock,
  Map,
  MessageCircle,
  Mic,
  Moon,
  QrCode,
  Sun,
  UserCheck,
} from "lucide-react";
import { useBuildOps } from "@/context/BuildOpsContext";
import { PERSONA_META } from "@/data/projects";
import { NAV_LABELS, UI_TEXT } from "@/lib/i18n";
import { AppView, BuildingScale, UserPersona } from "@/types/buildops";
import { DashboardView } from "@/components/views/DashboardView";
import { Planner2DView } from "@/components/views/Planner2DView";
import { Twin3DView } from "@/components/views/Twin3DView";
import { MoneyView } from "@/components/views/MoneyView";
import { VoiceAndPhotoView } from "@/components/views/VoiceAndPhotoView";
import { SiteEngineerMobileFrame } from "@/components/SiteEngineerMobileFrame";
import { RoomInspectorDrawer } from "@/components/modals/RoomInspectorDrawer";
import { QrPassportModal } from "@/components/modals/QrPassportModal";
import { HealthAuditModal } from "@/components/modals/HealthAuditModal";
import { WhatsAppModal } from "@/components/modals/WhatsAppModal";
import { CustomBuildingModal } from "@/components/modals/CustomBuildingModal";
import { CopilotDrawer } from "@/components/CopilotDrawer";
import { ToastStack } from "@/components/ToastStack";
import { InfoPopover } from "@/components/InfoPopover";

const NAV_ORDER: Array<{
  id: AppView;
  icon: typeof LayoutDashboard;
}> = [
  { id: "dashboard", icon: LayoutDashboard },
  { id: "planner", icon: Map },
  { id: "twin3d", icon: Box },
  { id: "money", icon: Coins },
  { id: "voice", icon: Mic },
];

export function BuildOpsShell() {
  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const {
    scale,
    setScale,
    projectList,
    setCustomBuilderOpen,
    persona,
    setPersona,
    isReadOnly,
    lang,
    setLang,
    theme,
    toggleTheme,
    activeView,
    setActiveView,
    healthScore,
    overallProgress,
    selectedRoomId,
    selectRoom,
    setQrModalRoomId,
    setAuditModalOpen,
    setWhatsappModalOpen,
    welcomeGuideOpen,
    setWelcomeGuideOpen,
  } = useBuildOps();

  const searchParams = useSearchParams();
  const roomParam = searchParams.get("room");

  useEffect(() => {
    if (roomParam) {
      setActiveView("planner");
      selectRoom(roomParam, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomParam]);

  const labels = NAV_LABELS[lang];
  const t = UI_TEXT[lang];

  if (!isClient) {
    return (
      <div
        suppressHydrationWarning
        className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-semibold text-slate-500"
      >
        Loading BuildOps...
      </div>
    );
  }

  return (
    <div
      data-theme={theme}
      className="flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-[#0f141c] dark:text-slate-100"
    >
      {/* Persistent Global Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur-md dark:border-slate-800 dark:bg-[#161d29]/95">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2.5">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                  BuildOps
                </h1>
                <InfoPopover
                  title="About BuildOps Prototype"
                  details="Plot-to-Handover Digital Twin prototype using Next.js App Router, Three.js WebGL, simulated YOLOv8 photo/crack checks, OR-Tools style schedule verification, and BCP-2021 preliminary screening."
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Plot-to-Handover Building, Money &amp; Safety
              </p>
            </div>
          </div>

          {/* Controls: [Building Switcher] + [+ New Building] + [Role Switcher] + [EN/Urdu] + [Theme Toggle] + [WhatsApp] */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Building Switcher (Widened so full names never truncate) */}
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-slate-700 dark:bg-[#0f141c]">
              <Building2 className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
              <div className="flex flex-col">
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Building
                </span>
                <select
                  aria-label="Building Switcher"
                  value={scale}
                  onChange={(e) => setScale(e.target.value as BuildingScale)}
                  className="min-w-[235px] bg-transparent text-xs font-bold text-slate-900 focus:outline-none sm:min-w-[285px] dark:text-slate-100"
                >
                  {projectList.map((proj) => (
                    <option
                      key={proj.scale}
                      value={proj.scale}
                      className="bg-white text-slate-900 dark:bg-[#161d29] dark:text-slate-100"
                    >
                      {proj.name} — {proj.totalFloors}F
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* + New Custom Building Button */}
            <button
              type="button"
              onClick={() => setCustomBuilderOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-600 hover:text-white dark:border-blue-500/40 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-600 dark:hover:text-white"
            >
              {lang === "ur" ? "+ Naya Naqsha" : "+ New Building"}
            </button>

            {/* User Role Switcher */}
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-slate-700 dark:bg-[#0f141c]">
              <UserCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <div className="flex flex-col">
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Role
                </span>
                <select
                  aria-label="User Role Switcher"
                  value={persona}
                  onChange={(e) => setPersona(e.target.value as UserPersona)}
                  className="bg-transparent text-xs font-bold text-slate-900 focus:outline-none dark:text-slate-100"
                >
                  {Object.values(PERSONA_META).map((p) => (
                    <option
                      key={p.id}
                      value={p.id}
                      className="bg-white text-slate-900 dark:bg-[#161d29] dark:text-slate-100"
                    >
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* EN / Urdu Toggle */}
            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "ur" : "en")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-[#0f141c] dark:text-slate-200 dark:hover:border-blue-500/50 dark:hover:text-blue-300"
              title="Switch English / Roman Urdu"
            >
              <Languages className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              {lang === "en" ? "EN / Urdu" : "Urdu / EN"}
            </button>

            {/* First-Time Guide Pill */}
            <button
              type="button"
              onClick={() => {
                setWelcomeGuideOpen(!welcomeGuideOpen);
                setActiveView("dashboard");
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                welcomeGuideOpen
                  ? "border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-500/50 dark:bg-blue-500/15 dark:text-blue-300"
                  : "border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-400 dark:border-slate-700 dark:bg-[#0f141c] dark:text-slate-200"
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">First-Time Guide</span>
            </button>

            {/* Light / Dark Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-[#0f141c] dark:text-slate-200 dark:hover:border-blue-500/50 dark:hover:text-blue-300"
              aria-label={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
              title={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
            >
              {theme === "light" ? (
                <>
                  <Moon className="h-3.5 w-3.5 text-slate-700" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Light</span>
                </>
              )}
            </button>

            {/* Green WhatsApp Report Button */}
            <button
              type="button"
              onClick={() => setWhatsappModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500"
            >
              <MessageCircle className="h-4 w-4" />
              {t.whatsappBtn}
            </button>
          </div>
        </div>
      </header>

      {/* Overseas Owner View-Only Banner */}
      {isReadOnly && (
        <div className="border-b border-blue-200 bg-blue-50 px-4 py-2 text-xs text-blue-900 dark:border-blue-500/30 dark:bg-blue-950/40 dark:text-blue-200">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-bold">
              <Lock className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              Live Owner Link — View Only
            </span>
            <span className="text-[11px] font-semibold">
              Work Done: {overallProgress}% • Building Health: {healthScore}/100
            </span>
          </div>
        </div>
      )}

      {/* Body: Phone Mode OR Desktop Sidebar + Main View */}
      {persona === "engineer" ? (
        <SiteEngineerMobileFrame />
      ) : (
        <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col md:flex-row">
          {/* Left Sidebar (No duplicate Ask BuildOps link) */}
          <aside className="flex shrink-0 flex-row gap-1.5 overflow-x-auto border-b border-slate-200 bg-white p-3 md:w-56 md:flex-col md:border-r md:border-b-0 dark:border-slate-800 dark:bg-[#161d29]">
            {NAV_ORDER.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              const itemText = labels[item.id];
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setActiveView(item.id)}
                  className={`flex shrink-0 items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition md:w-full ${
                    active
                      ? "border-blue-200 bg-blue-50 text-blue-700 shadow-xs dark:border-blue-500/40 dark:bg-blue-500/15 dark:text-white"
                      : "border-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active
                        ? "text-blue-600 dark:text-blue-400"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  />
                  <span className="block min-w-0">
                    <span className="block text-xs font-extrabold whitespace-nowrap">
                      {itemText.label}
                    </span>
                    <span className="hidden truncate text-[10px] text-slate-500 md:block dark:text-slate-400">
                      {itemText.sub}
                    </span>
                  </span>
                </button>
              );
            })}

            <div className="mt-auto hidden space-y-2 border-t border-slate-200 pt-3 md:block dark:border-slate-800">
              <button
                type="button"
                onClick={() => setQrModalRoomId(selectedRoomId)}
                className="flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:border-blue-300 hover:text-blue-700 dark:border-slate-800 dark:bg-[#0f141c] dark:text-slate-300 dark:hover:border-blue-500/40 dark:hover:text-blue-300"
              >
                <QrCode className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                {t.roomQrCode} ({selectedRoomId.replace("R-", "")})
              </button>
              <button
                type="button"
                onClick={() => setAuditModalOpen(true)}
                className="flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-800 dark:bg-[#0f141c] dark:text-slate-300 dark:hover:border-emerald-500/40 dark:hover:text-emerald-300"
              >
                <FileCheck2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                {t.openFullReport}
              </button>
            </div>
          </aside>

          {/* Main Screen with generous bottom padding so floating helper never overlaps cards */}
          <main className="min-w-0 flex-1 p-4 pb-24 sm:p-6 sm:pb-24">
            {activeView === "dashboard" && <DashboardView />}
            {activeView === "planner" && <Planner2DView />}
            {activeView === "twin3d" && <Twin3DView />}
            {activeView === "money" && <MoneyView />}
            {activeView === "voice" && <VoiceAndPhotoView />}
          </main>
        </div>
      )}

      <RoomInspectorDrawer />
      <QrPassportModal />
      <HealthAuditModal />
      <WhatsAppModal />
      <CustomBuildingModal />
      <CopilotDrawer />
      <ToastStack />
    </div>
  );
}
