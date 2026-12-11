"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Droplets,
  Hammer,
  Home,
  Layers,
  Package,
  ShieldCheck,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { useBuildOps } from "@/context/BuildOpsContext";
import {
  calculateCustomBuildingMetrics,
  CustomBuildingInput,
  formatLakhShort,
  generateCustomBuildingProject,
  SECTOR_TIER_BENCHMARKS,
} from "@/lib/buildingGenerator";
import { formatCroreLakh } from "@/lib/statusStyles";
import {
  CityRulePreset,
  CustomBuildingType,
  SectorTier,
} from "@/types/buildops";

const PLOT_PRESETS: Array<{
  label: string;
  w: number;
  d: number;
  type: CustomBuildingType;
  floors: number;
}> = [
  {
    label: "5 Marla (25×50)",
    w: 25,
    d: 50,
    type: "house",
    floors: 2,
  },
  {
    label: "10 Marla (35×70)",
    w: 35,
    d: 70,
    type: "house",
    floors: 2,
  },
  {
    label: "1 Kanal (50×90)",
    w: 50,
    d: 90,
    type: "house",
    floors: 2,
  },
  {
    label: "Plaza (80×100)",
    w: 80,
    d: 100,
    type: "plaza",
    floors: 6,
  },
];

const CITY_RULES: Array<{ id: CityRulePreset; label: string }> = [
  { id: "cda", label: "Islamabad (CDA)" },
  { id: "lda", label: "Lahore (LDA)" },
  { id: "dha", label: "DHA" },
  { id: "custom", label: "User-defined" },
];

export function CustomBuildingModal() {
  const { customBuilderOpen, setCustomBuilderOpen, addCustomBuilding } =
    useBuildOps();

  const [form, setForm] = useState<CustomBuildingInput>({
    name: "My 10-Marla Home",
    buildingType: "house",
    cityRule: "cda",
    sectorTier: "dha_f",
    plotWidthFt: 35,
    plotDepthFt: 70,
    isCornerPlot: false,
    floors: 2,
    floorHeightFt: 11,
    hasBasement: false,
    hasMumty: true,
    targetBudgetPkr: 0,
    letSystemRecommend: true,
  });

  const calc = useMemo(() => calculateCustomBuildingMetrics(form), [form]);
  const [showFixPreview, setShowFixPreview] = useState(false);

  if (!customBuilderOpen) return null;

  const { specs } = calc;
  const targetLakh = Math.round(form.targetBudgetPkr / 100000);
  const maxSliderLakh = form.buildingType === "plaza" ? 3500 : 1200;

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const newProj = generateCustomBuildingProject(form);
    addCustomBuilding(newProj);
  };

  const verdictStyle =
    !calc.hasUserBudget
      ? "border-blue-200 bg-blue-50/90 text-blue-950 dark:border-blue-500/40 dark:bg-blue-950/25 dark:text-blue-100"
      : calc.verdictTier === "insufficient"
      ? "border-rose-300 bg-rose-50/90 text-rose-950 dark:border-rose-500/60 dark:bg-rose-950/35 dark:text-rose-100"
      : calc.verdictTier === "grey"
        ? "border-amber-300 bg-amber-50/90 text-amber-950 dark:border-amber-500/50 dark:bg-amber-950/30 dark:text-amber-100"
        : "border-emerald-300 bg-emerald-50/90 text-emerald-950 dark:border-emerald-500/50 dark:bg-emerald-950/30 dark:text-emerald-100";

  const roomPreviewText =
    form.buildingType === "house"
      ? "4 Rooms / Floor (Drawing, Kitchen, Bedrooms & Baths)"
      : "6 Units / Floor (Reception, Corridor, Shops & Offices)";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-5">
      <div className="flex max-h-[93vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-[#161d29] dark:text-slate-100">
        {/* Sticky Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-[#161d29]">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-600 p-2.5 text-white shadow-sm">
              <Hammer className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Build Your Own Project — Smart Advisor
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Answer 3 quick steps on the left — BuildOps estimates package costs, local rules, quantities for 7 materials &amp; an illustrative 3D model
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCustomBuilderOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Close Custom Building Wizard"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Inner Container */}
        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          <form
            onSubmit={handleGenerate}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12"
          >
            {/* LEFT COLUMN — Step 1 -> Step 2 -> Step 3 Simple Owner Questions */}
            <div className="space-y-4 lg:col-span-5">
              {/* STEP 1: Project Name, Type & City Rules */}
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#0f141c]">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[11px] text-white">
                    1
                  </span>
                  Name, Building Type &amp; City
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Project Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g., My 10-Marla Home"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#161d29] dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-400">
                      Building Type
                    </label>
                    <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-[#161d29]">
                      <button
                        type="button"
                        aria-pressed={form.buildingType === "house"}
                        onClick={() =>
                          setForm({ ...form, buildingType: "house" })
                        }
                        className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold transition ${
                          form.buildingType === "house"
                            ? "bg-blue-600 text-white"
                            : "text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        <Home className="h-3.5 w-3.5" />
                        House
                      </button>
                      <button
                        type="button"
                        aria-pressed={form.buildingType === "plaza"}
                        onClick={() =>
                          setForm({ ...form, buildingType: "plaza" })
                        }
                        className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold transition ${
                          form.buildingType === "plaza"
                            ? "bg-blue-600 text-white"
                            : "text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        <Building2 className="h-3.5 w-3.5" />
                        Plaza
                        <span className="text-[9px] opacity-75">(Concept)</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-400">
                      Sector Price Tier
                    </label>
                    <select
                      aria-label="Area Sector Tier"
                      value={form.sectorTier}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          sectorTier: e.target.value as SectorTier,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#161d29] dark:text-white"
                    >
                      {Object.entries(SECTOR_TIER_BENCHMARKS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-400">
                    City &amp; Authority Rules
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                    {CITY_RULES.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setForm({ ...form, cityRule: c.id })}
                        className={`rounded-xl border px-2 py-1.5 text-[11px] font-bold transition ${
                          form.cityRule === c.id
                            ? "border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-500/20 dark:text-blue-200"
                            : "border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:bg-[#161d29] dark:text-slate-300"
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* STEP 2: Plot Size, Corner, Floors, Basement & Roof */}
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#0f141c]">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[11px] text-white">
                    2
                  </span>
                  Plot Size, Floors &amp; Options
                </div>

                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {PLOT_PRESETS.map((p) => {
                    const active =
                      form.plotWidthFt === p.w && form.plotDepthFt === p.d;
                    return (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            plotWidthFt: p.w,
                            plotDepthFt: p.d,
                            buildingType: p.type,
                            floors: p.floors,
                          }))
                        }
                        className={`rounded-xl border px-2 py-2 text-[11px] font-bold transition ${
                          active
                            ? "border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-500/20 dark:text-blue-200"
                            : "border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:bg-[#161d29] dark:text-slate-300"
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-400">
                      Width (ft)
                    </label>
                    <input
                      type="number"
                      min={18}
                      max={250}
                      value={form.plotWidthFt}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          plotWidthFt: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-[#161d29] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-400">
                      Depth (ft)
                    </label>
                    <input
                      type="number"
                      min={25}
                      max={300}
                      value={form.plotDepthFt}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          plotDepthFt: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-[#161d29] dark:text-white"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() =>
                        setForm({ ...form, isCornerPlot: !form.isCornerPlot })
                      }
                      className={`flex w-full items-center justify-between rounded-xl border px-2.5 py-1.5 text-[11px] font-extrabold transition ${
                        form.isCornerPlot
                          ? "border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-500/20 dark:text-blue-200"
                          : "border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-[#161d29] dark:text-slate-300"
                      }`}
                    >
                      <span>Corner?</span>
                      <span>{form.isCornerPlot ? "Yes" : "No"}</span>
                    </button>
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-700 dark:text-slate-300">
                      Number of Floors
                    </span>
                    <span className="font-mono text-sm font-extrabold text-blue-600 dark:text-blue-400">
                      {form.floors} {form.floors === 1 ? "Floor" : "Floors"}
                    </span>
                  </div>
                  <input
                    aria-label="Number of Floors"
                    type="range"
                    min={1}
                    max={10}
                    step={1}
                    value={form.floors}
                    onChange={(e) =>
                      setForm({ ...form, floors: Number(e.target.value) })
                    }
                    className="w-full accent-blue-600"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="mb-1 block text-[10px] font-bold text-slate-500 dark:text-slate-400">
                      Floor Height (ft)
                    </label>
                    <input
                      type="number"
                      min={9}
                      max={16}
                      value={form.floorHeightFt}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          floorHeightFt: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-[#161d29] dark:text-white"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() =>
                        setForm({ ...form, hasBasement: !form.hasBasement })
                      }
                      className={`flex w-full items-center justify-between rounded-xl border px-2.5 py-1.5 text-[11px] font-extrabold transition ${
                        form.hasBasement
                          ? "border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-500/20 dark:text-blue-200"
                          : "border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-[#161d29] dark:text-slate-300"
                      }`}
                    >
                      <span>Basement</span>
                      <span>{form.hasBasement ? "Yes" : "No"}</span>
                    </button>
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() =>
                        setForm({ ...form, hasMumty: !form.hasMumty })
                      }
                      className={`flex w-full items-center justify-between rounded-xl border px-2.5 py-1.5 text-[11px] font-extrabold transition ${
                        form.hasMumty
                          ? "border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-500/20 dark:text-blue-200"
                          : "border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-[#161d29] dark:text-slate-300"
                      }`}
                    >
                      <span>Mumty</span>
                      <span>{form.hasMumty ? "Yes" : "No"}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* STEP 3: Target Budget (PKR) */}
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#0f141c]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[11px] text-white">
                      3
                    </span>
                    Your Target Budget (PKR)
                  </div>
                  <button
                    type="button"
                    aria-pressed={form.letSystemRecommend}
                    onClick={() =>
                      setForm({
                        ...form,
                        letSystemRecommend: !form.letSystemRecommend,
                      })
                    }
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                      form.letSystemRecommend
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-slate-300 bg-white text-slate-600 hover:border-blue-400 dark:border-slate-700 dark:bg-[#161d29] dark:text-slate-300"
                    }`}
                  >
                    {form.letSystemRecommend
                      ? "✓ Estimate a budget for me"
                      : "Estimate a budget for me"}
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    aria-label="Target Budget Slider (Lakh)"
                    type="range"
                    min={40}
                    max={maxSliderLakh}
                    step={5}
                    disabled={form.letSystemRecommend}
                    value={Math.min(
                      maxSliderLakh,
                      Math.max(
                        40,
                        form.letSystemRecommend
                          ? Math.round(calc.recommendedBudgetPkr / 100000)
                          : targetLakh
                      )
                    )}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        targetBudgetPkr: Number(e.target.value) * 100000,
                      })
                    }
                    className="flex-1 accent-blue-600 disabled:opacity-40"
                  />
                  <div className="flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-[#161d29]">
                    <input
                      aria-label="Target Budget (PKR Lakh)"
                      type="number"
                      min={10}
                      step={5}
                      disabled={form.letSystemRecommend}
                      value={form.targetBudgetPkr > 0 ? targetLakh : ""}
                      onChange={(e) => {
                        const value = e.target.value;
                        setForm({
                          ...form,
                          targetBudgetPkr: value
                            ? Math.max(10, Number(value)) * 100000
                            : 0,
                        });
                      }}
                      className="w-16 bg-transparent text-right font-mono text-xs font-extrabold text-slate-900 focus:outline-none disabled:opacity-50 dark:text-white"
                    />
                    <span className="text-[11px] font-bold text-slate-500">
                      Lakh
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <span>
                    {calc.hasUserBudget ? "Your target budget:" : "Estimated budget:"}{" "}
                    <strong className="text-slate-900 dark:text-white">
                      {formatCroreLakh(calc.totalBudgetPkr)}
                    </strong>
                  </span>
                  {calc.hasUserBudget && <span>
                    Recommended:{" "}
                    <strong className="text-blue-600 dark:text-blue-400">
                      {formatCroreLakh(calc.recommendedBudgetPkr)}
                    </strong>
                  </span>}
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN — 4 Luxury Smart Advisory Cards */}
            <div className="flex flex-col justify-between gap-4 lg:col-span-7">
              <div className="space-y-4">
                {/* CARD 1: System Finish Verdict & What You Actually Get */}
                <div className={`rounded-2xl border p-4 ${verdictStyle}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-extrabold">
                      <Sparkles className="h-4 w-4" />
                      {calc.verdictTitle}
                    </span>
                    <span className="rounded-full bg-white/80 px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-slate-900 dark:bg-black/30 dark:text-white">
                      ~PKR {calc.effectiveRatePerSqFt.toLocaleString()} / sq ft
                    </span>
                  </div>

                  <div className="mt-2 text-xs leading-relaxed">
                    <span className="font-extrabold">
                      What Happens in This Finish?{" "}
                    </span>
                    {calc.verdictDetail}
                  </div>

                  {calc.verdictNotIncluded && (
                    <div className="mt-2 rounded-xl bg-white/70 px-3 py-2 text-xs dark:bg-black/25">
                      <span className="font-extrabold">Not included yet: </span>
                      {calc.verdictNotIncluded}
                    </div>
                  )}

                  {calc.verdictNudge && (
                    <div className="mt-2 text-xs font-extrabold">
                      💡 {calc.verdictNudge}
                    </div>
                  )}

                  {/* Package Estimates Comparison (Exact Configured Building) */}
                  <div className="mt-3 rounded-xl border border-black/10 bg-white/60 p-2.5 dark:border-white/10 dark:bg-black/20">
                    <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider opacity-80">
                      <span>Package estimates for this building</span>
                      <span>Quotation ref: {calc.quotationDate}</span>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {calc.packageComparisons.map((pkg) => {
                        const isOver = pkg.deltaPkr < 0;
                        return (
                          <div
                            key={pkg.key}
                            className={`rounded-lg border px-2.5 py-2 text-[11px] ${
                              calc.hasUserBudget && pkg.fits
                                ? "border-emerald-300/70 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-950/25"
                                : "border-slate-200 bg-white/80 dark:border-slate-700 dark:bg-[#161d29]"
                            }`}
                          >
                            <div className="font-bold text-slate-800 dark:text-slate-200">
                              {pkg.label}
                            </div>
                            <div className="font-mono text-xs font-extrabold text-slate-900 dark:text-white">
                              {formatLakhShort(pkg.estimatedTotalPkr)}
                            </div>
                            {calc.hasUserBudget && (
                              <div
                                className={`text-[10px] font-bold ${
                                  isOver
                                    ? "text-rose-600 dark:text-rose-400"
                                    : "text-emerald-700 dark:text-emerald-400"
                                }`}
                              >
                                {isOver
                                  ? `Shortfall: ${formatLakhShort(Math.abs(pkg.deltaPkr))}`
                                  : pkg.deltaPkr === 0
                                    ? "Remaining: PKR 0"
                                    : `Remaining: ${formatLakhShort(pkg.deltaPkr)}`}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Cost Breakdown Strip */}
                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-black/10 pt-3 text-[11px] sm:grid-cols-5 dark:border-white/10">
                    <div>
                      <div className="opacity-75">Grey Structure</div>
                      <div className="font-extrabold">
                        {formatLakhShort(specs.greyCostPkr)}
                      </div>
                    </div>
                    <div>
                      <div className="opacity-75">Finishing</div>
                      <div className="font-extrabold">
                        {specs.finishingCostPkr > 0
                          ? formatLakhShort(specs.finishingCostPkr)
                          : "PKR 0"}
                      </div>
                    </div>
                    {specs.hasBasement && (
                      <div>
                        <div className="opacity-75">Basement</div>
                        <div className="font-extrabold">
                          {formatLakhShort(specs.basementCostPkr)}
                        </div>
                      </div>
                    )}
                    <div>
                      <div className="opacity-75">Build Time</div>
                      <div className="font-extrabold">
                        {specs.estBuildMonths} Months
                      </div>
                    </div>
                    <div>
                      <div className="opacity-75">Peak Workers</div>
                      <div className="font-extrabold">
                        {specs.peakWorkers} / day
                      </div>
                    </div>
                  </div>

                  <p className="mt-2 text-[10px] opacity-80">
                    Construction cost only — excludes plot price, CDA/DHA map fees, utility meters &amp; solar.
                  </p>
                </div>

                {/* CARD 2: Plot Rules, Open Margins & Bylaw Check */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0f141c]">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      {form.buildingType === "plaza"
                        ? "Plot Margins & Area Summary (Concept preview)"
                        : "Plot Rules, Open Margins & Bylaw Check"}
                    </div>
                    {form.buildingType === "plaza" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-800 dark:bg-slate-700 dark:text-slate-200">
                        Concept preview
                      </span>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                          specs.ruleOk
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                            : "bg-rose-600 text-white"
                        }`}
                      >
                        {specs.ruleOk ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5" />
                        )}
                        {form.cityRule === "custom"
                          ? "User-defined"
                          : specs.ruleOk
                            ? "All Local Rules Passed"
                            : "Rule Alert"}
                      </span>
                    )}
                  </div>

                  {form.buildingType !== "plaza" && !specs.ruleOk && (
                    <div className="mb-3 rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs text-rose-900 dark:border-rose-500/50 dark:bg-rose-950/35 dark:text-rose-100">
                      <div className="font-bold">{specs.ruleMessage}</div>
                      {calc.bylawFix && (
                        <div className="mt-2 space-y-2">
                          <button
                            type="button"
                            onClick={() => setShowFixPreview((v) => !v)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-500"
                          >
                            <Wand2 className="h-3.5 w-3.5" />
                            Preview suggested adjustment
                          </button>

                          {showFixPreview && (
                            <div className="rounded-lg border border-rose-200 bg-white p-2.5 text-[11px] text-slate-800 dark:border-rose-500/30 dark:bg-[#161d29] dark:text-slate-200">
                              <div className="font-bold text-slate-900 dark:text-white">
                                Rule checked: {calc.bylawFix.ruleChecked}
                              </div>
                              <div className="mt-1 grid grid-cols-2 gap-2">
                                <div>
                                  Usable area change:{" "}
                                  <strong className="text-rose-600 dark:text-rose-400">
                                    -{calc.bylawFix.areaDeltaSqFt.toLocaleString()} sq ft
                                  </strong>
                                </div>
                                <div>
                                  Package cost change:{" "}
                                  <strong className="text-emerald-700 dark:text-emerald-400">
                                    -{formatLakhShort(calc.bylawFix.savingsPkr)}
                                  </strong>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setForm((prev) => ({
                                    ...prev,
                                    floors: calc.bylawFix!.suggestedFloors,
                                  }));
                                  setShowFixPreview(false);
                                }}
                                className="mt-2 rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-emerald-500"
                              >
                                Apply adjustment ({calc.bylawFix.suggestedFloors} Floors)
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#161d29]">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        Plot Area
                      </div>
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {specs.plotAreaSqFt.toLocaleString()} sq ft ({specs.plotAreaMarla} Marla)
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#161d29]">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        Open Margins (Setbacks)
                      </div>
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                        F {specs.setbacksFt.front}ft • R {specs.setbacksFt.rear}ft • S {specs.setbacksFt.left}/{specs.setbacksFt.right}ft
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#161d29]">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        Plot Space Covered
                      </div>
                      <div className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                        {specs.groundCoveragePct}% ({Math.round(100 - specs.groundCoveragePct)}% open)
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#161d29]">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        Total Built Area
                      </div>
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {specs.totalCoveredSqFt.toLocaleString()} sq ft
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#161d29]">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        Floor Ratio (FAR)
                      </div>
                      <div className="text-xs font-extrabold text-blue-600 dark:text-blue-400">
                        {specs.far}
                      </div>
                      <div className="text-[9px] text-slate-400">
                        {specs.farNote}
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#161d29]">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        Total Height
                      </div>
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {specs.totalHeightFt} ft ({form.floors} Floors)
                      </div>
                    </div>
                  </div>

                  {form.buildingType !== "plaza" && specs.rainwaterWellRequired && (
                    <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-[11px] font-semibold text-blue-800 dark:border-blue-500/30 dark:bg-blue-950/30 dark:text-blue-200">
                      <Droplets className="h-3.5 w-3.5 shrink-0" />
                      Islamabad (CDA) Rule: Mandatory Rainwater Recharge Well included in site plan.
                    </div>
                  )}
                </div>

                {/* CARD 3: Estimated quantities for 7 materials */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0f141c]">
                  <div className="mb-2.5 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    <Package className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    Estimated quantities for 7 materials
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#161d29]">
                      <div className="text-[10px] text-slate-500">Cement</div>
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {calc.cementBags.toLocaleString()} Bags
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#161d29]">
                      <div className="text-[10px] text-slate-500">
                        Steel (Sariya)
                      </div>
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {calc.steelTonnes} Tonnes
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#161d29]">
                      <div className="text-[10px] text-slate-500">Bricks</div>
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {calc.bricks.toLocaleString()}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#161d29]">
                      <div className="text-[10px] text-slate-500">Sand</div>
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {calc.sandCuFt.toLocaleString()} CFT ({calc.sandTrolleys} Trolleys)
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#161d29]">
                      <div className="text-[10px] text-slate-500">
                        Margalla Crush
                      </div>
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {calc.crushCuFt.toLocaleString()} CFT
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#161d29]">
                      <div className="text-[10px] text-slate-500">
                        Floor Tiles (+10%)
                      </div>
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {calc.tilesSqFt.toLocaleString()} sq ft
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#161d29]">
                      <div className="text-[10px] text-slate-500">Wall Paint</div>
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {calc.paintLiters.toLocaleString()} Liters
                      </div>
                    </div>
                    {specs.hasBasement && (
                      <div className="rounded-xl border border-blue-200 bg-blue-50 p-2.5 dark:border-blue-500/30 dark:bg-blue-950/30">
                        <div className="text-[10px] text-blue-700 dark:text-blue-300">
                          Basement Waterproofing
                        </div>
                        <div className="text-xs font-extrabold text-blue-900 dark:text-white">
                          {calc.waterproofingSqFt.toLocaleString()} sq ft
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* CARD 4: Concept grid */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0f141c]">
                  <div className="mb-2.5 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    <Layers className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    Concept grid
                  </div>
                  <p className="mt-2 text-[10px] text-slate-500 dark:text-slate-400">
                    Illustrative layout only — not a structural drawing.
                  </p>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#161d29]">
                      <div className="text-[10px] text-slate-500">
                        Wall Thickness
                      </div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {specs.wallThicknessText}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#161d29]">
                      <div className="text-[10px] text-slate-500">
                        Foundation Type
                      </div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {specs.foundationTypeText}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#161d29]">
                      <div className="text-[10px] text-slate-500">
                        Earthquake Zone
                      </div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {specs.earthquakeZoneLabel}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#161d29]">
                      <div className="text-[10px] text-slate-500">
                        RCC Pillars
                      </div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {specs.rccColumnsPerFloor} Columns / Floor
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Rooms Created: <strong className="text-slate-900 dark:text-white">{roomPreviewText}</strong>
                  </div>
                </div>
              </div>

              {/* Big Green CTA */}
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3.5 text-sm font-extrabold text-white shadow-lg transition hover:bg-emerald-500"
              >
                Create My 3D Building &amp; Open Dashboard →
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
