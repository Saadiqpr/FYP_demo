"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  Bot,
  CheckCircle2,
  Minus,
  Plus,
  QrCode,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Split,
  WandSparkles,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useBuildOps } from "@/context/BuildOpsContext";
import { computeRoomProgress } from "@/data/projects";
import { formatPkr } from "@/lib/statusStyles";
import {
  BuildingProject,
  PlannerDraft,
  RoomData,
  RoomGeometryMm,
} from "@/types/buildops";
import { InfoPopover } from "@/components/InfoPopover";
import {
  formatFeetInches,
  geometryToSvgRect,
  layoutIsValid,
  makeResidentialHallwayRoomGeometryMm,
  makeResidentialOpenConceptRoomGeometryMm,
  roomClearDimensions,
} from "@/lib/roomGeometry";

const SAMPLE_PLANS = [
  "Make plan for 3 floors finishing work",
  "Finish Floor 2 baths fast with 2 teams",
];

const PLAN_PRESETS = {
  "2-Bed + Lounge": [
    "Master Bedroom",
    "TV Lounge",
    "Kids Bedroom",
    "Bathroom",
  ],
  "3-Bed Family": [
    "Master Bedroom",
    "Kids Bedroom",
    "Guest Bedroom",
    "Family Lounge",
  ],
  "Open Concept": [
    "Open Living & Dining",
    "Kitchen",
    "Bedroom",
    "Bathroom",
  ],
} as const;

function roomFurnitureKind(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes("bath") || lower.includes("toilet")) return "bath";
  if (lower.includes("kitchen")) return "kitchen";
  if (lower.includes("lounge") || lower.includes("living")) return "lounge";
  if (lower.includes("corridor") || lower.includes("hall")) return "hall";
  return "bedroom";
}

function PlanFurniture({
  kind,
  x,
  y,
  w,
  h,
}: {
  kind: string;
  x: number;
  y: number;
  w: number;
  h: number;
}) {
  const sx = Math.max(0.55, Math.min(1.25, w / 210));
  const sy = Math.max(0.55, Math.min(1.25, h / 150));
  const transform = `translate(${x + w / 2},${y + h / 2}) scale(${sx},${sy}) translate(-100,-70)`;
  const common = {
    fill: "none",
    stroke: "#64748b",
    strokeWidth: 2,
    strokeLinejoin: "round" as const,
  };
  return (
    <g transform={transform} pointerEvents="none" opacity="0.82">
      {kind === "bedroom" && (
        <>
          <rect x="57" y="23" width="86" height="100" rx="4" {...common} fill="#e2e8f0" />
          <rect x="63" y="29" width="35" height="18" rx="3" {...common} fill="#fff" />
          <rect x="102" y="29" width="35" height="18" rx="3" {...common} fill="#fff" />
          <path d="M58 54h84" {...common} />
          <rect x="25" y="31" width="23" height="28" rx="2" {...common} fill="#f1f5f9" />
          <rect x="152" y="31" width="23" height="28" rx="2" {...common} fill="#f1f5f9" />
          <rect x="151" y="81" width="24" height="42" rx="2" {...common} fill="#cbd5e1" />
        </>
      )}
      {kind === "lounge" && (
        <>
          <path d="M33 37h67v28H56v37h-23z" {...common} fill="#dbeafe" />
          <path d="M41 43h19m9 0h19M41 74v17m0 0h12m16 0h18" {...common} />
          <rect x="75" y="76" width="47" height="28" rx="3" {...common} fill="#fef3c7" />
          <rect x="145" y="28" width="12" height="78" rx="2" {...common} fill="#cbd5e1" />
        </>
      )}
      {kind === "bath" && (
        <>
          <rect x="25" y="23" width="64" height="48" rx="3" {...common} fill="#e0f2fe" />
          <path d="M25 47h64M57 23v48" {...common} />
          <ellipse cx="130" cy="48" rx="17" ry="21" {...common} fill="#fff" />
          <rect x="116" y="62" width="29" height="18" rx="8" {...common} fill="#fff" />
          <rect x="106" y="91" width="47" height="20" rx="4" {...common} fill="#e2e8f0" />
          <ellipse cx="129" cy="101" rx="12" ry="5" {...common} fill="#fff" />
        </>
      )}
      {kind === "kitchen" && (
        <>
          <path d="M30 31h120v23H53v66H30z" {...common} fill="#f1f5f9" />
          <rect x="95" y="36" width="28" height="12" rx="2" {...common} fill="#fff" />
          <circle cx="65" cy="42" r="5" {...common} />
          <circle cx="79" cy="42" r="5" {...common} />
          <circle cx="65" cy="56" r="5" {...common} />
          <circle cx="79" cy="56" r="5" {...common} />
          <path d="M40 77h24v13H40z" {...common} fill="#fff" />
          <path d="M45 83h14m-7-6v13" {...common} />
        </>
      )}
    </g>
  );
}

function buildSimplePlan(prompt: string, project: BuildingProject): PlannerDraft {
  const lower = prompt.toLowerCase();
  const crewMatch = prompt.match(/(\d+)\s*(team|crew)/i);
  const crews = crewMatch ? Math.max(1, Math.min(6, Number(crewMatch[1]))) : 2;
  const floorMatch = lower.match(/floor\s*(\d+)/);
  const priorityFloor = Math.min(
    project.totalFloors,
    Math.max(1, floorMatch ? Number(floorMatch[1]) : Math.min(2, project.totalFloors))
  );
  const floorRooms = project.rooms.filter((room) => room.floor === priorityFloor);
  const bathRooms = floorRooms.filter((room) => room.name.toLowerCase().includes("bath"));
  const selectedRooms = [...bathRooms, ...floorRooms]
    .filter((room, index, list) => list.findIndex((item) => item.id === room.id) === index)
    .slice(0, 2);
  const trades = ["Electrical", "Plumbing", "Plaster", "Tiles", "Paint"];
  const tasks = selectedRooms.flatMap((room, roomIndex) =>
    trades.map((trade, tradeIndex) => ({
      roomId: room.id,
      trade,
      crew: `Team ${roomIndex % crews === 0 ? "A" : "B"}`,
      startDay: (crews === 1 ? roomIndex * trades.length : 0) + tradeIndex + 1,
      durationDays: 1,
      explanation: `${trade} is scheduled after the prior task in this room.`,
    }))
  );
  const roomOverlap = tasks.some((task, index) =>
    tasks.slice(index + 1).some(
      (other) =>
        task.roomId === other.roomId &&
        task.startDay < other.startDay + other.durationDays &&
        other.startDay < task.startDay + task.durationDays
    )
  );
  const outOfOrder = selectedRooms.some((room) => {
    const roomTasks = tasks.filter((task) => task.roomId === room.id);
    return roomTasks.some(
      (task, index) =>
        index > 0 && task.startDay < roomTasks[index - 1].startDay + 1
    );
  });
  const planDays = tasks.reduce(
    (max, task) => Math.max(max, task.startDay + task.durationDays - 1),
    0
  );

  return {
    prompt,
    jsonOutput: {
      project: project.name,
      crews,
      priorityFloor,
      tasks,
    },
    checks: [
      {
        name: "1 Team Per Room",
        passed: !roomOverlap,
        detail: roomOverlap
          ? "A room has overlapping assignments."
          : "No room has overlapping work assignments.",
      },
      {
        name: "Correct Work Order",
        passed: !outOfOrder,
        detail: outOfOrder
          ? "A room has a task scheduled before its prior task ends."
          : "Trade tasks are ordered without overlapping predecessors.",
      },
      {
        name: "Team Limit OK",
        passed:
          new Set(tasks.map((task) => task.crew)).size <= crews,
        detail: `Uses at most ${crews} named crews.`,
      },
      {
        name: "Room IDs Exist",
        passed: tasks.every((task) =>
          project.rooms.some((room) => room.id === task.roomId)
        ),
        detail: "Every scheduled task is linked to a room in this project.",
      },
    ],
    baselineComparison: {
      aiDays: planDays,
      baselineDays: planDays,
      savingsPkr: 0,
    },
  };
}

export function Planner2DView() {
  const {
    project,
    selectedFloor,
    setSelectedFloor,
    selectedRoomId,
    selectedRoom,
    selectRoom,
    setQrModalRoomId,
    applyPlannerDraft,
    applyFloorLayoutChanges,
    undoPlanChange,
    isReadOnly,
  } = useBuildOps();

  const [promptInput, setPromptInput] = useState(SAMPLE_PLANS[0]);
  const [draft, setDraft] = useState<PlannerDraft>(() =>
    buildSimplePlan(SAMPLE_PLANS[0], project)
  );
  const [approved, setApproved] = useState(false);
  const [layoutCheck, setLayoutCheck] = useState<string | null>(null);
  const [planZoom, setPlanZoom] = useState(1);

  const floorRooms = useMemo(
    () => project.rooms.filter((r) => r.floor === selectedFloor),
    [project.rooms, selectedFloor]
  );

  const floors = Array.from({ length: project.totalFloors }, (_, i) => i + 1);
  const planViewWidth = 1000;
  const planViewHeight = Math.round(
    planViewWidth * (project.footprintD / project.footprintW)
  );
  const zoomedViewWidth = planViewWidth / planZoom;
  const zoomedViewHeight = planViewHeight / planZoom;
  const planViewBox = `${(planViewWidth - zoomedViewWidth) / 2} ${(planViewHeight - zoomedViewHeight) / 2} ${zoomedViewWidth} ${zoomedViewHeight}`;
  const floorOutline = geometryToSvgRect(
    {
      xMm: -Math.round(project.footprintW * 500),
      zMm: -Math.round(project.footprintD * 500),
      widthMm: Math.round(project.footprintW * 1000),
      depthMm: Math.round(project.footprintD * 1000),
      wallThicknessMm: 0,
      openings: [],
    },
    project.footprintW,
    project.footprintD,
    planViewWidth,
    planViewHeight
  );

  const handleGenerate = () => {
    setApproved(false);
    setDraft(buildSimplePlan(promptInput, project));
  };

  const handleApprove = () => {
    applyPlannerDraft(draft);
    setApproved(true);
  };

  const applyPreset = (preset: keyof typeof PLAN_PRESETS) => {
    if (floorRooms.length !== 4 || project.name.toLowerCase().includes("plaza")) {
      setLayoutCheck("Presets need four residential rooms on the selected floor.");
      return;
    }
    const positions = [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ] as const;
    const changes = floorRooms.map((room, index) => ({
      id: room.id,
      name: PLAN_PRESETS[preset][index],
      geometryMm:
        preset === "Open Concept"
          ? makeResidentialOpenConceptRoomGeometryMm(
              project.footprintW,
              project.footprintD,
              index as 0 | 1 | 2 | 3
            )
          : makeResidentialHallwayRoomGeometryMm(
              project.footprintW,
              project.footprintD,
              positions[index][0],
              positions[index][1]
            ),
    }));
    const success = applyFloorLayoutChanges(
      selectedFloor,
      changes,
      `Applied ${preset} concept layout`
    );
    setLayoutCheck(
      success ? `${preset} layout applied. Review the concept before construction.` : "Preset could not be applied: check the floor boundary and room overlaps."
    );
  };

  const isPlazaConcept = project.scale === "plaza";

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* Left: Interactive 2D Floor Plan */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5 xl:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-white">
              2D Floor Plan Editor
            </h2>
            <p className="text-xs text-slate-400">
              {project.specs
                ? `Buildable ${project.specs.buildableWidthFt}×${project.specs.buildableDepthFt} ft (Front Setback ${project.specs.setbacksFt.front} ft, Rear ${project.specs.setbacksFt.rear} ft) • `
                : ""}
              Concept grid from integer-mm room geometry • Select a room to inspect dimensions and openings
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-800 bg-slate-950 p-1">
            {floors.map((f) => (
              <button
                key={f}
                onClick={() => setSelectedFloor(f)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  selectedFloor === f
                    ? "bg-sky-500 text-slate-950"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`}
              >
                Floor {f}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(PLAN_PRESETS) as Array<keyof typeof PLAN_PRESETS>).map((preset) => (
              <button
                key={preset}
                onClick={() => applyPreset(preset)}
                disabled={isReadOnly || floorRooms.length !== 4 || isPlazaConcept}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:border-sky-300 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {preset}
              </button>
            ))}
          </div>
          <button
            onClick={() =>
              setLayoutCheck(
                layoutIsValid(project.rooms, selectedFloor, project.footprintW, project.footprintD)
                  ? "Layout checks passed: rooms fit the floor boundary without overlaps."
                  : "Layout needs attention: a room is outside the boundary, overlaps, or has an invalid opening."
              )
            }
            className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-sky-500"
          >
            <Check className="h-3.5 w-3.5" />
            Check Layout
          </button>
        </div>
        {layoutCheck && (
          <div className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-[11px] font-medium text-sky-900 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200">
            {layoutCheck}
          </div>
        )}

        {/* SVG Floor Map */}
        <div className="relative min-h-[520px] overflow-hidden rounded-2xl border border-slate-200 bg-[#f8fafc] p-2 dark:border-slate-800 dark:bg-slate-950">
          <svg
            viewBox={planViewBox}
            className="h-auto min-h-[520px] w-full select-none"
            style={{ aspectRatio: `${planViewWidth} / ${planViewHeight}` }}
            role="img"
            aria-label={`Floor ${selectedFloor} concept floor plan with rooms, doors, windows and furniture`}
          >
            <defs>
              <pattern
                id="planGrid"
                width="20"
                height="20"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 20 0 L 0 0 0 20"
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="0.8"
                />
              </pattern>
            </defs>
            <rect width={planViewWidth} height={planViewHeight} fill="url(#planGrid)" />
            <rect
              x={floorOutline.x}
              y={floorOutline.y}
              width={floorOutline.w}
              height={floorOutline.h}
              fill="#fff"
              stroke="#334155"
              strokeWidth="8"
            />

            {(() => {
              const rects = floorRooms.map((room) =>
                geometryToSvgRect(
                  room.geometryMm,
                  project.footprintW,
                  project.footprintD,
                  planViewWidth,
                  planViewHeight
                )
              );
              const leftEdge = Math.max(...rects.filter((r) => r.x + r.w < 500).map((r) => r.x + r.w));
              const rightEdge = Math.min(...rects.filter((r) => r.x > 500).map((r) => r.x));
              const centerY = planViewHeight / 2;
              const topEdge = Math.max(...rects.filter((r) => r.y + r.h < centerY).map((r) => r.y + r.h));
              const bottomEdge = Math.min(...rects.filter((r) => r.y > centerY).map((r) => r.y));
              const verticalHall = Number.isFinite(leftEdge) && Number.isFinite(rightEdge) && rightEdge > leftEdge;
              const horizontalHall = Number.isFinite(topEdge) && Number.isFinite(bottomEdge) && bottomEdge > topEdge;
              const hasCenterRoom = rects.some((r) => r.x < planViewWidth / 2 && r.x + r.w > planViewWidth / 2);
              if ((!verticalHall || hasCenterRoom) && !horizontalHall) return null;
              return (
                <g pointerEvents="none">
                  {verticalHall && !hasCenterRoom && (
                    <g>
                      <rect x={leftEdge} y={floorOutline.y + 4} width={rightEdge - leftEdge} height={floorOutline.h - 8} fill="#f1f5f9" />
                      <path d={`M ${(leftEdge + rightEdge) / 2} ${floorOutline.y + 30} V ${floorOutline.y + floorOutline.h - 30}`} stroke="#94a3b8" strokeWidth="2" strokeDasharray="4 7" />
                      <text x={(leftEdge + rightEdge) / 2} y={floorOutline.y + 22} textAnchor="middle" fill="#475569" fontSize="11" fontWeight="bold">CORRIDOR</text>
                      <rect x={(leftEdge + rightEdge) / 2 - 22} y={floorOutline.y + floorOutline.h - 36} width="44" height="14" rx="2" fill="#e2e8f0" stroke="#64748b" />
                    </g>
                  )}
                  {(!verticalHall || hasCenterRoom) && horizontalHall && (
                    <g>
                      <rect x={floorOutline.x + 4} y={topEdge} width={floorOutline.w - 8} height={bottomEdge - topEdge} fill="#f1f5f9" />
                      <path d={`M ${floorOutline.x + 24} ${(topEdge + bottomEdge) / 2} H ${floorOutline.x + floorOutline.w - 24}`} stroke="#94a3b8" strokeWidth="2" strokeDasharray="4 7" />
                      <text x={floorOutline.x + floorOutline.w / 2} y={(topEdge + bottomEdge) / 2 - 7} textAnchor="middle" fill="#475569" fontSize="11" fontWeight="bold">CORRIDOR</text>
                    </g>
                  )}
                </g>
              );
            })()}

            {floorRooms.map((room) => {
              const pct = computeRoomProgress(room);
              const isSelected = room.id === selectedRoomId;
              const { x, y, w, h, scale } = geometryToSvgRect(
                room.geometryMm,
                project.footprintW,
                project.footprintD,
                planViewWidth,
                planViewHeight
              );
              const dimensions = roomClearDimensions(room);
              const wallStroke = Math.max(4, room.geometryMm.wallThicknessMm * scale);

              return (
                <g
                  key={room.id}
                  onClick={() => selectRoom(room.id, true)}
                  className="cursor-pointer transition-opacity hover:opacity-95"
                >
                  <rect x={x} y={y} width={w} height={h} fill={roomFurnitureKind(room.name) === "bath" ? "#f0f9ff" : "#fff"} stroke={isSelected ? "#0284c7" : "#334155"} strokeWidth={wallStroke} />
                  <PlanFurniture kind={roomFurnitureKind(room.name)} x={x} y={y} w={w} h={h} />
                  {room.geometryMm.openings.map((opening) => {
                    const isHorizontal = opening.wall === "north" || opening.wall === "south";
                    const lengthScale = scale;
                    const openingStart = opening.offsetMm * lengthScale;
                    const openingWidth = opening.widthMm * lengthScale;
                    const position =
                      opening.wall === "north"
                        ? { x1: x + openingStart, y1: y, x2: x + openingStart + openingWidth, y2: y }
                        : opening.wall === "south"
                          ? { x1: x + openingStart, y1: y + h, x2: x + openingStart + openingWidth, y2: y + h }
                          : opening.wall === "west"
                            ? { x1: x, y1: y + openingStart, x2: x, y2: y + openingStart + openingWidth }
                            : { x1: x + w, y1: y + openingStart, x2: x + w, y2: y + openingStart + openingWidth };
                    const mx = (position.x1 + position.x2) / 2;
                    const my = (position.y1 + position.y2) / 2;
                    const radius = Math.max(10, openingWidth);
                    return (
                      <g key={opening.id} pointerEvents="none">
                        <line
                          {...position}
                          stroke="#fff"
                          strokeWidth={wallStroke + 3}
                        />
                        <line
                          {...position}
                          stroke={opening.type === "window" ? "#0ea5e9" : "#64748b"}
                          strokeWidth={opening.type === "window" ? 3 : 1.5}
                        />
                        {opening.type === "door" && (
                          <path
                            d={isHorizontal
                              ? `M ${mx} ${my} A ${radius} ${radius} 0 0 ${opening.wall === "south" ? 0 : 1} ${mx + radius} ${my + (opening.wall === "south" ? -radius : radius)}`
                              : `M ${mx} ${my} A ${radius} ${radius} 0 0 ${opening.wall === "west" ? 1 : 0} ${mx + (opening.wall === "west" ? radius : -radius)} ${my + radius}`}
                            fill="none"
                            stroke="#64748b"
                            strokeWidth="1.5"
                          />
                        )}
                      </g>
                    );
                  })}
                  <text
                    x={x + 12}
                    y={y + 18}
                    fill="#334155"
                    fontSize="10"
                    fontWeight="bold"
                    fontFamily="sans-serif"
                  >
                    {room.code}
                  </text>
                  <text
                    x={x + w / 2}
                    y={y + h - 15}
                    textAnchor="middle"
                    fill="#0f172a"
                    fontSize="12"
                    fontWeight="800"
                  >
                    {room.name.length > 26
                      ? `${room.name.slice(0, 24)}…`
                      : room.name}
                  </text>
                  <text
                    x={x + w / 2}
                    y={y + h - 2}
                    textAnchor="middle"
                    fill="#475569"
                    fontSize="9"
                    fontFamily="sans-serif"
                  >
                    {dimensions.widthText} × {dimensions.depthText} · {pct}% complete
                  </text>
                </g>
              );
            })}
          </svg>
          <div className="absolute right-4 top-4 z-10 flex flex-wrap justify-end gap-1.5">
            <button
              onClick={() => setPlanZoom((zoom) => Math.min(3, Number((zoom + 0.25).toFixed(2))))}
              disabled={planZoom >= 3}
              aria-label="Zoom In"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white/95 px-2.5 py-2 text-[11px] font-bold text-slate-800 shadow-sm hover:bg-white disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100"
            >
              <ZoomIn className="h-3.5 w-3.5" /> + Zoom In
            </button>
            <button
              onClick={() => setPlanZoom((zoom) => Math.max(1, Number((zoom - 0.25).toFixed(2))))}
              disabled={planZoom <= 1}
              aria-label="Zoom Out"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white/95 px-2.5 py-2 text-[11px] font-bold text-slate-800 shadow-sm hover:bg-white disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100"
            >
              <ZoomOut className="h-3.5 w-3.5" /> − Zoom Out
            </button>
            <button
              onClick={() => setPlanZoom(1)}
              className="rounded-lg border border-slate-300 bg-white/95 px-2.5 py-2 text-[11px] font-bold text-slate-800 shadow-sm hover:bg-white dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100"
            >
              Fit to Screen
            </button>
          </div>
          <div className="pointer-events-none absolute bottom-3 right-3 rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1.5 text-[10px] leading-5 text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-200">
            <div><span className="font-bold">Solid thick</span> = Wall · <span className="font-bold">Arc</span> = Door</div>
            <div><span className="font-bold text-sky-600">Blue gap</span> = Window · Furnishings are illustrative</div>
          </div>
        </div>

        {/* Selected Room Quick Bar */}
        {selectedRoom && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="rounded-lg bg-sky-500/15 px-2.5 py-1 font-mono text-xs font-bold text-sky-300">
                Room {selectedRoom.code}
              </span>
              <div>
                <div className="text-xs font-extrabold text-white">
                  {selectedRoom.name} ({computeRoomProgress(selectedRoom)}%)
                </div>
                <div className="text-[11px] text-slate-400">
                  {selectedRoom.hasClash
                    ? "2 teams booked at same time"
                    : "Tap Open Room to tick electrical, plumbing, tiles & paint"}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setQrModalRoomId(selectedRoom.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
              >
                <QrCode className="h-3.5 w-3.5 text-sky-300" />
                Show Room QR
              </button>
              <button
                onClick={() => selectRoom(selectedRoom.id, true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-sky-400"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Open Room
              </button>
            </div>
          </div>
        )}

        {selectedRoom && (
          <RoomGeometryEditor
            key={`${selectedRoom.id}:${selectedRoom.name}:${selectedRoom.geometryMm.xMm}:${selectedRoom.geometryMm.zMm}:${selectedRoom.geometryMm.widthMm}:${selectedRoom.geometryMm.depthMm}:${selectedRoom.geometryMm.wallThicknessMm}`}
            room={selectedRoom}
            project={project}
            isReadOnly={isReadOnly}
            onUndo={undoPlanChange}
          />
        )}
      </div>

      {/* Right: Simple AI Plan Maker (3 Visual Steps) */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5 xl:col-span-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-sky-500/15 p-2 text-sky-300">
              <Bot className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white">Task Schedule Draft</h3>
              <p className="text-[11px] text-slate-400">
                Prepare a simple, reviewable crew sequence
              </p>
            </div>
          </div>
          <InfoPopover
            title="Schedule draft checks"
            details="A local prototype creates a draft from this project's rooms and checks room overlap, task order, crew count, and room IDs. It is not an external AI or certified scheduling solver."
          />
        </div>

        {/* 2 Clickable Sample Buttons */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Quick Sample Plans
          </div>
          <div className="flex flex-col gap-1.5">
            {SAMPLE_PLANS.map((p) => (
              <button
                key={p}
                onClick={() => {
                  setPromptInput(p);
                  setApproved(false);
                  setDraft(buildSimplePlan(p, project));
                }}
                className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                  promptInput === p
                    ? "border-sky-500/60 bg-sky-500/15 text-sky-100"
                    : "border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700"
                }`}
              >
                &ldquo;{p}&rdquo;
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            placeholder="Write what work you want to plan..."
            className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
          />
          <button
            onClick={handleGenerate}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-sky-400"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Make Plan
          </button>
        </div>

        {(project.scheduleTasks ?? []).length > 0 && (
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3">
            <div className="text-[11px] font-extrabold text-emerald-300">
              Applied schedule · {(project.scheduleTasks ?? []).length} task assignments
            </div>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {(project.scheduleTasks ?? []).slice(0, 6).map((task, index) => (
                <span key={`${task.roomId}-${task.trade}-${index}`} className="rounded-md bg-slate-900 px-2 py-1 text-[10px] text-slate-300">
                  {task.trade} · Room {task.roomId.replace("R-", "")} · Day {task.startDay}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* 3 Simple Visual Steps */}
        <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
          {/* Step 1 */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-extrabold text-sky-300">
              <span>1. Drafts Tasks From This Project</span>
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-300">
                {draft.baselineComparison.aiDays} day plan span
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {draft.jsonOutput.tasks.map((task, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-[11px]"
                >
                  <div className="font-bold text-white">
                    Room {task.roomId.replace("R-", "")}: {task.trade}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {task.crew} • Day {task.startDay}–{task.startDay + task.durationDays - 1}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Step 2 */}
          <div className="space-y-1.5 border-t border-slate-800 pt-3">
            <div className="text-xs font-extrabold text-emerald-300">
              2. System Checks Problems
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {draft.checks.map((chk) => (
                <div
                  key={chk.name}
                  className={`flex items-start gap-1.5 rounded-lg border p-2 text-[11px] ${
                    chk.passed
                      ? "border-emerald-500/25 bg-emerald-500/5"
                      : "border-rose-500/35 bg-rose-500/5"
                  }`}
                >
                  <CheckCircle2 className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${chk.passed ? "text-emerald-400" : "text-rose-400"}`} />
                  <div>
                    <div className="font-bold text-white">{chk.name}</div>
                    <div className="text-[10px] text-slate-400">{chk.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Step 3 */}
          <div className="border-t border-slate-800 pt-3">
            <div className="mb-2 text-xs font-extrabold text-white">
              3. Apply Schedule
            </div>
            <button
              onClick={handleApprove}
              disabled={isReadOnly || draft.checks.some((check) => !check.passed)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              {approved ? "Schedule Applied (work not completed)" : "Apply Schedule"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function RoomGeometryEditor({
  room,
  project,
  isReadOnly,
  onUndo,
}: {
  room: RoomData;
  project: BuildingProject;
  isReadOnly: boolean;
  onUndo: () => boolean;
}) {
  const { applyRoomGeometry, renameRoom, splitRoom } = useBuildOps();
  const [geometry, setGeometry] = useState(room.geometryMm);
  const [name, setName] = useState(room.name);
  const [renaming, setRenaming] = useState(false);
  const [preview, setPreview] = useState<{
    geometry: RoomGeometryMm;
    usableAreaDeltaSqM: number;
    estimatedCostDeltaPkr: number;
    valid: boolean;
    rule: string;
  } | null>(null);
  const [ruleResult, setRuleResult] = useState<string | null>(null);
  const [layoutMessage, setLayoutMessage] = useState<string | null>(null);

  const previewSuggestedAdjustment = () => {
    const candidateWidth = geometry.widthMm - 300;
    const candidate = {
      ...geometry,
      widthMm: candidateWidth,
      openings: geometry.openings.map((opening) => {
        const horizontal = opening.wall === "north" || opening.wall === "south";
        const wallLength = horizontal ? candidateWidth : geometry.depthMm;
        const widthMm = Math.min(opening.widthMm, wallLength);
        return {
          ...opening,
          widthMm,
          offsetMm: Math.min(
            opening.offsetMm,
            Math.max(0, wallLength - widthMm)
          ),
        };
      }),
    };
    const candidateRooms = project.rooms.map((candidateRoom) =>
      candidateRoom.id === room.id
        ? { ...candidateRoom, geometryMm: candidate }
        : candidateRoom
    );
    const beforeArea =
      Math.max(0, geometry.widthMm - geometry.wallThicknessMm * 2) *
      Math.max(0, geometry.depthMm - geometry.wallThicknessMm * 2);
    const afterArea =
      Math.max(0, candidate.widthMm - candidate.wallThicknessMm * 2) *
      Math.max(0, candidate.depthMm - candidate.wallThicknessMm * 2);
    const totalUsableArea = project.rooms.reduce(
      (sum, candidateRoom) =>
        sum +
        Math.max(
          0,
          candidateRoom.geometryMm.widthMm -
            candidateRoom.geometryMm.wallThicknessMm * 2
        ) *
          Math.max(
            0,
            candidateRoom.geometryMm.depthMm -
              candidateRoom.geometryMm.wallThicknessMm * 2
          ),
      0
    );
    const estimatedCost =
      project.packageEstimatePkr ?? project.totalBudgetPkr;
    setPreview({
      geometry: candidate,
      usableAreaDeltaSqM: (afterArea - beforeArea) / 1_000_000,
      estimatedCostDeltaPkr: Math.round(
        (estimatedCost * (afterArea - beforeArea)) /
          Math.max(1, totalUsableArea)
      ),
      valid: layoutIsValid(
        candidateRooms,
        room.floor,
        project.footprintW,
        project.footprintD
      ),
      rule: "Stay within the floor boundary, avoid all room overlaps, and keep each door/window opening within its wall.",
    });
  };

  const resizeRoom = (field: "widthMm" | "depthMm", deltaMm: number) => {
    const next = {
      ...geometry,
      [field]: Math.max(1800, geometry[field] + deltaMm),
    };
    const adjusted = {
      ...next,
      openings: geometry.openings.map((opening) => {
        const horizontal = opening.wall === "north" || opening.wall === "south";
        const wallLength =
          opening.wall === field.replace("Mm", "")
            ? next[field]
            : horizontal
              ? next.widthMm
              : next.depthMm;
        const widthMm = Math.min(opening.widthMm, wallLength);
        return {
          ...opening,
          widthMm,
          offsetMm: Math.min(opening.offsetMm, Math.max(0, wallLength - widthMm)),
        };
      }),
    };
    if (applyGeometry(adjusted, `Resized Room ${room.code} by six inches`)) {
      setGeometry(adjusted);
      setPreview(null);
      setRuleResult(null);
    }
  };

  const applyGeometry = (candidate: RoomGeometryMm, description: string) => {
    const success = applyRoomGeometry(room.id, candidate, description);
    setRuleResult(
      success
        ? "Layout checks passed. The updated room dimensions have been saved."
        : "Layout check failed: this change would overlap another room, cross the floor boundary, or invalidate an opening."
    );
    return success;
  };

  const checkSelectedLayout = () => {
    const candidateRooms = project.rooms.map((candidateRoom) =>
      candidateRoom.id === room.id
        ? { ...candidateRoom, geometryMm: geometry }
        : candidateRoom
    );
    setLayoutMessage(
      layoutIsValid(candidateRooms, room.floor, project.footprintW, project.footprintD)
        ? "Layout checks passed for this floor."
        : "Layout check found a boundary, overlap, wall, or opening issue."
    );
  };

  const dimensionControls = (
    field: "widthMm" | "depthMm",
    label: string,
    current: number
  ) => (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-900">
      <div>
        <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{label}</div>
        <div className="font-mono text-sm font-bold text-slate-900 dark:text-slate-100">{formatFeetInches(current)}</div>
      </div>
      <div className="flex gap-1">
        <button
          aria-label={`Decrease ${label.toLowerCase()} by 6 inches`}
          onClick={() => resizeRoom(field, -152)}
          disabled={isReadOnly}
          className="rounded-md border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          aria-label={`Increase ${label.toLowerCase()} by 6 inches`}
          onClick={() => resizeRoom(field, 152)}
          disabled={isReadOnly}
          className="rounded-md border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/70">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Room editor · {room.id}</h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Adjust by 6 inches at a time. Dimensions remain stored in millimetres.
          </p>
        </div>
        <button
          onClick={() => splitRoom(room.id, "split")}
          disabled={isReadOnly}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Split className="mr-1 inline h-3.5 w-3.5" /> Split Room
        </button>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {dimensionControls("widthMm", "Width", geometry.widthMm)}
        {dimensionControls("depthMm", "Depth", geometry.depthMm)}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setRenaming((value) => !value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Rename Room
        </button>
        <button
          onClick={() => splitRoom(room.id, "add")}
          disabled={isReadOnly}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Add Room
        </button>
        <button
          onClick={() => {
            setRuleResult(null);
            onUndo();
          }}
          disabled={isReadOnly}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Undo
        </button>
        <button
          onClick={checkSelectedLayout}
          className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-2 text-xs font-bold text-white hover:bg-sky-500"
        >
          <Check className="h-3.5 w-3.5" /> Check Layout
        </button>
      </div>
      {renaming && (
        <div className="flex gap-2">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-label="Room name"
            className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <button
            onClick={() => {
              renameRoom(room.id, name);
              setRenaming(false);
            }}
            disabled={isReadOnly || name.trim() === room.name}
            className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-bold text-white disabled:opacity-50 dark:bg-slate-700"
          >
            Save
          </button>
        </div>
      )}
      {layoutMessage && <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:bg-slate-900 dark:text-slate-300">{layoutMessage}</p>}

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => applyGeometry(geometry, `Adjusted geometry for Room ${room.code}`)}
          disabled={isReadOnly}
          className="rounded-lg bg-sky-600 px-3 py-2 text-xs font-extrabold text-white disabled:opacity-50"
        >
          Apply Dimensions
        </button>
        <button
          onClick={previewSuggestedAdjustment}
          disabled={isReadOnly}
          className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-xs font-bold text-sky-700 disabled:opacity-50 dark:text-sky-200"
        >
          <WandSparkles className="h-3.5 w-3.5" /> Preview suggested adjustment
        </button>
      </div>
      {ruleResult && <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">{ruleResult}</p>}

      {preview && (
        <div className="space-y-2 rounded-xl border border-sky-500/30 bg-sky-50 p-3 text-xs dark:bg-sky-500/5">
          <p className="font-bold text-slate-900 dark:text-white">
            Usable area: {preview.usableAreaDeltaSqM.toFixed(2)} m² · estimated package cost impact: {formatPkr(preview.estimatedCostDeltaPkr)}
          </p>
          <p className="text-[11px] text-slate-700 dark:text-slate-300">
            Rule checked before applying: {preview.rule}
          </p>
          <button
            onClick={() => {
              if (preview.valid && applyGeometry(preview.geometry, `Applied the previewed width adjustment for Room ${room.code}`)) {
                setGeometry(preview.geometry);
                setPreview(null);
              }
            }}
            disabled={!preview.valid || isReadOnly}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {preview.valid ? "Apply suggested adjustment" : "Rule check failed"}
          </button>
        </div>
      )}

      {(project.planRevisions ?? []).length > 0 && (
        <div className="border-t border-slate-200 pt-2 dark:border-slate-800">
          <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Plan history</div>
          <div className="mt-1 space-y-1">
            {(project.planRevisions ?? []).slice(-3).reverse().map((revision) => (
              <div key={revision.id} className="text-[10px] text-slate-500 dark:text-slate-400">
                Revision {revision.number} · {revision.description}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
