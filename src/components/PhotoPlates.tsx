"use client";

import React from "react";
import { DefectPin } from "@/types/buildops";

export function PaintedWallIllustration() {
  return (
    <svg
      viewBox="0 0 360 220"
      className="h-full w-full rounded-lg object-cover"
      aria-label="Finished painted room wall photo"
    >
      <defs>
        <linearGradient id="paintWallGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f1f5f9" />
          <stop offset="60%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <linearGradient id="paintFloorGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d6c7b2" />
          <stop offset="100%" stopColor="#a89882" />
        </linearGradient>
      </defs>
      {/* Wall */}
      <rect width="360" height="170" fill="url(#paintWallGrad)" />
      {/* Subtle sunbeam from window */}
      <polygon points="0,20 190,0 260,170 0,170" fill="#ffffff" opacity="0.35" />
      {/* Recessed ceiling light glow */}
      <ellipse cx="180" cy="14" rx="50" ry="8" fill="#fef3c7" opacity="0.85" />
      {/* Skirting board */}
      <rect y="158" width="360" height="12" fill="#94a3b8" />
      {/* Finished Tile Floor */}
      <rect y="170" width="360" height="50" fill="url(#paintFloorGrad)" />
      <line x1="60" y1="170" x2="20" y2="220" stroke="#8b7d6b" strokeWidth="1" />
      <line x1="140" y1="170" x2="120" y2="220" stroke="#8b7d6b" strokeWidth="1" />
      <line x1="220" y1="170" x2="240" y2="220" stroke="#8b7d6b" strokeWidth="1" />
      <line x1="300" y1="170" x2="340" y2="220" stroke="#8b7d6b" strokeWidth="1" />
      {/* Electrical Switchboard Installed */}
      <rect
        x="265"
        y="92"
        width="34"
        height="24"
        rx="3"
        fill="#ffffff"
        stroke="#64748b"
        strokeWidth="1.5"
      />
      <rect x="272" y="99" width="6" height="10" rx="1" fill="#cbd5e1" />
      <rect x="282" y="99" width="6" height="10" rx="1" fill="#cbd5e1" />
      {/* CV Detection Overlay */}
      <rect
        x="22"
        y="26"
        width="226"
        height="122"
        fill="none"
        stroke="#10b981"
        strokeWidth="2"
        strokeDasharray="6 3"
      />
      <rect x="22" y="10" width="188" height="18" rx="3" fill="#10b981" />
      <text
        x="28"
        y="22"
        fill="#022c22"
        fontSize="10"
        fontWeight="bold"
        fontFamily="monospace"
      >
        YOLOv8: smooth_paint_coat 0.96
      </text>
    </svg>
  );
}

export function RawBrickWallIllustration() {
  const rows = 9;
  const cols = 8;
  const bricks: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : -22;
    for (let c = 0; c <= cols; c++) {
      const shade = (r * 7 + c * 13) % 3;
      const fill =
        shade === 0 ? "#9a3412" : shade === 1 ? "#b45309" : "#7c2d12";
      bricks.push(
        <rect
          key={`${r}-${c}`}
          x={c * 46 + offset}
          y={r * 20}
          width={43}
          height={17}
          rx={1.5}
          fill={fill}
          opacity={0.92}
        />
      );
    }
  }

  return (
    <svg
      viewBox="0 0 360 220"
      className="h-full w-full rounded-lg object-cover"
      aria-label="Raw unplastered brick grey structure photo"
    >
      {/* Mortar background */}
      <rect width="360" height="220" fill="#64748b" />
      <g>{bricks}</g>
      {/* Exposed PVC conduit chase */}
      <rect x="240" y="0" width="14" height="160" fill="#475569" />
      <line x1="247" y1="0" x2="247" y2="160" stroke="#38bdf8" strokeWidth="4" />
      {/* Raw cement floor */}
      <rect y="180" width="360" height="40" fill="#475569" />
      {/* CV Detection Bounding Box */}
      <rect
        x="18"
        y="28"
        width="315"
        height="142"
        fill="#ef444418"
        stroke="#ef4444"
        strokeWidth="2.5"
      />
      <rect x="18" y="10" width="224" height="19" rx="3" fill="#ef4444" />
      <text
        x="24"
        y="23"
        fill="#ffffff"
        fontSize="10"
        fontWeight="bold"
        fontFamily="monospace"
      >
        MISMATCH: raw_brick_grey_structure 0.94
      </text>
    </svg>
  );
}

export function YoloDefectPlate({ defect }: { defect: DefectPin }) {
  const stroke =
    defect.severity === "high"
      ? "#ef4444"
      : defect.severity === "medium"
        ? "#f59e0b"
        : "#38bdf8";

  return (
    <svg
      viewBox="0 0 320 180"
      className="h-40 w-full rounded-xl border border-slate-700 bg-slate-950"
      aria-label={`YOLOv8 defect inspection for ${defect.title}`}
    >
      <defs>
        <linearGradient id="concreteWall" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill="url(#concreteWall)" />
      {/* Architectural concrete joint lines */}
      <line x1="0" y1="45" x2="320" y2="45" stroke="#475569" strokeWidth="1" />
      <line x1="160" y1="0" x2="160" y2="180" stroke="#475569" strokeWidth="1" />

      {defect.category === "Crack" && (
        <path
          d="M 105 48 L 126 72 L 118 89 L 152 118 L 168 135"
          fill="none"
          stroke="#1e293b"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      )}
      {defect.category === "Seepage" && (
        <g opacity="0.65">
          <ellipse cx="145" cy="108" rx="68" ry="34" fill="#334155" />
          <ellipse cx="160" cy="112" rx="45" ry="22" fill="#0f766e" opacity="0.45" />
        </g>
      )}
      {(defect.category === "Spalling" || defect.category === "Alignment") && (
        <g>
          <polygon
            points="125,52 175,65 168,125 118,112"
            fill="#475569"
            stroke="#1e293b"
            strokeWidth="1.5"
          />
          <line x1="138" y1="58" x2="138" y2="118" stroke="#9a3412" strokeWidth="2.5" />
          <line x1="154" y1="62" x2="154" y2="120" stroke="#9a3412" strokeWidth="2.5" />
        </g>
      )}

      {/* YOLOv8 Bounding Box */}
      <rect
        x={(defect.bbox.x / 100) * 320}
        y={(defect.bbox.y / 100) * 180}
        width={(defect.bbox.w / 100) * 320}
        height={(defect.bbox.h / 100) * 180}
        fill={`${stroke}22`}
        stroke={stroke}
        strokeWidth="2.5"
      />
      <rect
        x={(defect.bbox.x / 100) * 320}
        y={Math.max(4, (defect.bbox.y / 100) * 180 - 18)}
        width="175"
        height="18"
        rx="3"
        fill={stroke}
      />
      <text
        x={(defect.bbox.x / 100) * 320 + 6}
        y={Math.max(16, (defect.bbox.y / 100) * 180 - 5)}
        fill="#ffffff"
        fontSize="10"
        fontWeight="bold"
        fontFamily="monospace"
      >
        {defect.category.toUpperCase()} ({defect.confidence.toFixed(2)})
      </text>
    </svg>
  );
}
