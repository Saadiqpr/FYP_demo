import { RoomStatus } from "@/types/buildops";

export const ROOM_STATUS_META: Record<
  RoomStatus,
  {
    label: string;
    labelUr: string;
    badgeClass: string;
    svgFill: string;
    svgStroke: string;
    hex3d: string;
  }
> = {
  verified_done: {
    label: "Work Done",
    labelUr: "Mukammal",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
    svgFill: "#10b98138",
    svgStroke: "#10b981",
    hex3d: "#10b981",
  },
  in_progress: {
    label: "Working",
    labelUr: "Kaam Jaari",
    badgeClass: "bg-sky-500/15 text-sky-300 border-sky-500/40",
    svgFill: "#0ea5e933",
    svgStroke: "#38bdf8",
    hex3d: "#0ea5e9",
  },
  delayed: {
    label: "Late",
    labelUr: "Der / Late",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/40",
    svgFill: "#f59e0b38",
    svgStroke: "#f59e0b",
    hex3d: "#f59e0b",
  },
  clash_or_failed: {
    label: "Problem / Stop",
    labelUr: "Masla / Rokein",
    badgeClass: "bg-rose-500/20 text-rose-300 border-rose-500/50",
    svgFill: "#f43f5e40",
    svgStroke: "#fb7185",
    hex3d: "#ef4444",
  },
  not_started: {
    label: "Not Started",
    labelUr: "Shuru Nahi",
    badgeClass: "bg-slate-500/15 text-slate-300 border-slate-500/40",
    svgFill: "#64748b2b",
    svgStroke: "#94a3b8",
    hex3d: "#64748b",
  },
};

export function formatPkr(amount: number): string {
  return `PKR ${Math.round(amount).toLocaleString("en-PK")}`;
}

export function formatCroreLakh(amount: number): string {
  if (amount >= 10000000) {
    return `PKR ${(amount / 10000000).toFixed(2)} Cr`;
  }
  if (amount >= 100000) {
    return `PKR ${(amount / 100000).toFixed(1)} Lakh`;
  }
  return formatPkr(amount);
}
