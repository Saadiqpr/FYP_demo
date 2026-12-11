import {
  ActivityLog,
  BuildingProject,
  MilestoneItem,
  RoomData,
  RoomStatus,
  SeismicZoneConfig,
  SeismicZoneId,
  UserPersona,
} from "@/types/buildops";
import {
  makeCommercialHallwayRoomGeometryMm,
  makeResidentialHallwayRoomGeometryMm,
} from "@/lib/roomGeometry";

export const SEISMIC_ZONES: Record<SeismicZoneId, SeismicZoneConfig> = {
  "2A": {
    id: "2A",
    simpleLabel: "Mild (Lahore)",
    city: "Lahore",
    pga: 0.16,
    baseShearFactor: 0.4,
    technicalRef: "BCP-2021 Seismic Zone 2A (PGA ~0.16g, Moderate-Low)",
  },
  "2B": {
    id: "2B",
    simpleLabel: "Medium (Islamabad)",
    city: "Islamabad",
    pga: 0.24,
    baseShearFactor: 0.62,
    technicalRef: "BCP-2021 Seismic Zone 2B (PGA ~0.24g, Moderate-High)",
  },
  "4": {
    id: "4",
    simpleLabel: "Strong (Quetta)",
    city: "Quetta",
    pga: 0.4,
    baseShearFactor: 1.12,
    technicalRef: "BCP-2021 Seismic Zone 4 (PGA ~0.40g, High)",
  },
};

export const PERSONA_META: Record<
  UserPersona,
  {
    id: UserPersona;
    label: string;
    shortLabel: string;
    roleNote: string;
    readOnly: boolean;
  }
> = {
  pm: {
    id: "pm",
    label: "Developer / Manager",
    shortLabel: "Manager",
    roleNote: "Full control of budget, schedule, 3D building & payments",
    readOnly: false,
  },
  auditor: {
    id: "auditor",
    label: "Building Inspector (QA)",
    shortLabel: "Inspector (QA)",
    roleNote: "Crack & seepage review, concept motion preview, and QA evidence",
    readOnly: false,
  },
  buyer: {
    id: "buyer",
    label: "Overseas Owner (View Only)",
    shortLabel: "Overseas Owner",
    roleNote: "Live Owner Link — View Only, verified photos & payment stops",
    readOnly: true,
  },
  engineer: {
    id: "engineer",
    label: "Site Worker (Phone Mode)",
    shortLabel: "Site Worker",
    roleNote: "Simple mobile screen for Urdu voice, photos & cement counts",
    readOnly: false,
  },
};

function makeMilestones(completedCount: number): MilestoneItem[] {
  const defs: Array<{
    key: MilestoneItem["key"];
    label: string;
    labelUr: string;
    weight: number;
  }> = [
    { key: "electrical", label: "Electrical", labelUr: "Bijli (Wire)", weight: 20 },
    { key: "plumbing", label: "Plumbing", labelUr: "Plumbing (Pipe)", weight: 20 },
    { key: "plastering", label: "Plaster", labelUr: "Plaster", weight: 25 },
    { key: "tiling", label: "Tiles", labelUr: "Tile / Farsh", weight: 20 },
    { key: "painting", label: "Paint", labelUr: "Rang / Paint", weight: 15 },
  ];
  return defs.map((d, idx) => ({
    ...d,
    completed: idx < completedCount,
  }));
}

export function computeRoomProgress(room: RoomData): number {
  return room.milestones.reduce(
    (sum, m) => (m.completed ? sum + m.weight : sum),
    0
  );
}

export function deriveRoomStatus(room: RoomData): RoomStatus {
  if (room.hasClash || room.photoVerified === "mismatch") {
    return "clash_or_failed";
  }
  if (room.delayDays > 0) {
    return "delayed";
  }
  const pct = computeRoomProgress(room);
  if (pct >= 100) return "verified_done";
  if (pct === 0) return "not_started";
  return "in_progress";
}

export function createSimpleProject(): BuildingProject {
  // DHA 10-Marla House (Islamabad) — 2 Floors, 8 Rooms, Total Budget PKR 2.65 Crore
  // Initial room weights: (100+100+85+85+65+65+0+40)/8 = 67.5 -> 68%!
  const rooms: RoomData[] = [
    {
      id: "R-101",
      code: "101",
      name: "Drawing Lounge",
      floor: 1,
      status: "verified_done",
      geometryMm: makeResidentialHallwayRoomGeometryMm(12, 16, 0, 0),
      milestones: makeMilestones(5),
      activeTrades: ["Done"],
      hasClash: false,
      delayDays: 0,
      delayCostPkr: 0,
      photoVerified: "verified",
      photoNote: "Paint finished & checked",
      lastUpdated: "10:15 AM",
    },
    {
      id: "R-102",
      code: "102",
      name: "Main Kitchen",
      floor: 1,
      status: "verified_done",
      geometryMm: makeResidentialHallwayRoomGeometryMm(12, 16, 1, 0),
      milestones: makeMilestones(5),
      activeTrades: ["Done"],
      hasClash: false,
      delayDays: 0,
      delayCostPkr: 0,
      photoVerified: "verified",
      photoNote: "Tiles & pipes checked",
      lastUpdated: "10:42 AM",
    },
    {
      id: "R-103",
      code: "103",
      name: "Guest Bedroom",
      floor: 1,
      status: "in_progress",
      geometryMm: makeResidentialHallwayRoomGeometryMm(12, 16, 0, 1),
      milestones: makeMilestones(4),
      activeTrades: ["Paint Team"],
      hasClash: false,
      delayDays: 0,
      delayCostPkr: 0,
      photoVerified: "verified",
      photoNote: "Primer coat approved",
      lastUpdated: "11:05 AM",
    },
    {
      id: "R-104",
      code: "104",
      name: "Ground Bath",
      floor: 1,
      status: "in_progress",
      geometryMm: makeResidentialHallwayRoomGeometryMm(12, 16, 1, 1),
      milestones: makeMilestones(4),
      activeTrades: ["Paint Team"],
      hasClash: false,
      delayDays: 0,
      delayCostPkr: 0,
      photoVerified: "verified",
      lastUpdated: "11:18 AM",
    },
    {
      id: "R-201",
      code: "201",
      name: "Master Bedroom",
      floor: 2,
      status: "in_progress",
      geometryMm: makeResidentialHallwayRoomGeometryMm(12, 16, 0, 0),
      milestones: makeMilestones(3),
      activeTrades: ["Tile Team"],
      hasClash: false,
      delayDays: 0,
      delayCostPkr: 0,
      photoVerified: "verified",
      lastUpdated: "11:30 AM",
    },
    {
      id: "R-202",
      code: "202",
      name: "Upper TV Lounge",
      floor: 2,
      status: "delayed",
      geometryMm: makeResidentialHallwayRoomGeometryMm(12, 16, 1, 0),
      milestones: makeMilestones(3),
      activeTrades: ["Plaster Team"],
      hasClash: false,
      delayDays: 3,
      delayReason: "Rain curing delay",
      delayCostPkr: 24000,
      photoVerified: "verified",
      lastUpdated: "11:45 AM",
    },
    {
      id: "R-203",
      code: "203",
      name: "Kids Bedroom",
      floor: 2,
      status: "not_started",
      geometryMm: makeResidentialHallwayRoomGeometryMm(12, 16, 0, 1),
      milestones: makeMilestones(0),
      activeTrades: [],
      hasClash: false,
      delayDays: 0,
      delayCostPkr: 0,
      photoVerified: "pending",
      lastUpdated: "09:00 AM",
    },
    {
      id: "R-204",
      code: "204",
      name: "Master Bath",
      floor: 2,
      status: "clash_or_failed",
      geometryMm: makeResidentialHallwayRoomGeometryMm(12, 16, 1, 1),
      milestones: makeMilestones(2),
      activeTrades: ["Plumber", "Electrician"],
      hasClash: true,
      clashDetail: "2 teams booked in Room 204 at the same time.",
      delayDays: 0,
      delayCostPkr: 24000,
      photoVerified: "pending",
      lastUpdated: "12:04 PM",
    },
  ];

  return {
    scale: "simple",
    name: "DHA 10-Marla House (Islamabad)",
    location: "DHA Phase II, Islamabad",
    handoverDate: "18 Mar 2027",
    totalFloors: 2,
    floorHeightM: 3.4,
    footprintW: 12,
    footprintD: 16,
    totalBudgetPkr: 26500000, // PKR 2.65 Crore
    packageEstimatePkr: 26500000,
    spentToDatePkr: 17900000, // PKR 1.79 Crore
    retentionHoldPkr: 1325000,
    openingRetentionPkr: 1325000,
    retentionMovements: [
      {
        id: "ret-opening",
        type: "opening",
        amountPkr: 1325000,
        reference: "Opening balance (legacy)",
      },
    ],
    rooms,
    defects: [
      {
        id: "DEF-1",
        roomId: "R-204",
        floor: 2,
        title: "Wall Crack Near Door Beam",
        category: "Crack",
        severity: "high",
        confidence: 0.94,
        repairCostPkr: 38000,
        description: "Crack spotted above bathroom door frame on Floor 2.",
        bbox: { x: 28, y: 24, w: 42, h: 36 },
        pos3d: { x: 4.0, yOffset: 2.1, z: 5.2 },
        resolved: false,
      },
      {
        id: "DEF-2",
        roomId: "R-202",
        floor: 2,
        title: "Roof Seepage / Seelan Patch",
        category: "Seepage",
        severity: "medium",
        confidence: 0.89,
        repairCostPkr: 22000,
        description: "Damp water mark near balcony roof joint.",
        bbox: { x: 18, y: 42, w: 54, h: 34 },
        pos3d: { x: 3.4, yOffset: 1.6, z: -5.0 },
        resolved: false,
      },
      {
        id: "DEF-3",
        roomId: "R-104",
        floor: 1,
        title: "Chipped Concrete on Pillar",
        category: "Spalling",
        severity: "medium",
        confidence: 0.91,
        repairCostPkr: 26000,
        description: "Loose concrete cover showing steel bar near Ground Bath.",
        bbox: { x: 36, y: 20, w: 30, h: 58 },
        pos3d: { x: 5.1, yOffset: 1.5, z: 3.0 },
        resolved: false,
      },
    ],
    stageSpend: [
      { id: "st-1", stage: "Foundation", stageUr: "Buniyaad", plannedPkr: 3200000, actualPkr: 3250000 },
      { id: "st-2", stage: "Grey Structure", stageUr: "Dhancha", plannedPkr: 8800000, actualPkr: 9050000 },
      { id: "st-3", stage: "Plaster", stageUr: "Plaster", plannedPkr: 3100000, actualPkr: 2950000 },
      { id: "st-4", stage: "Tiling", stageUr: "Tiles", plannedPkr: 4400000, actualPkr: 1850000 },
      { id: "st-5", stage: "Finishing", stageUr: "Finishing", plannedPkr: 7000000, actualPkr: 800000 },
    ],
    paymentStages: [
      {
        id: "pay-1",
        stageName: "Foundation",
        stageNameUr: "Buniyaad",
        amountPkr: 3200000,
        retentionPct: 5,
        paid: true,
        requiresPhotoCheck: false,
        workReady: true,
      },
      {
        id: "pay-2",
        stageName: "Grey Structure",
        stageNameUr: "Dhancha",
        amountPkr: 8800000,
        retentionPct: 5,
        paid: true,
        requiresPhotoCheck: false,
        workReady: true,
      },
      {
        id: "pay-3",
        stageName: "Plaster",
        stageNameUr: "Plaster",
        amountPkr: 3100000,
        retentionPct: 5,
        paid: true,
        requiresPhotoCheck: false,
        workReady: true,
      },
      {
        id: "pay-4",
        stageName: "Finishing",
        stageNameUr: "Finishing (Paint & Tiles)",
        amountPkr: 2450000,
        retentionPct: 10,
        paid: false,
        requiresPhotoCheck: true,
        workReady: true,
        linkedRoomIds: ["R-204"],
        requiredEvidence: [{ roomId: "R-204", milestoneKey: "tiling" }],
        evidenceSubmitted: false,
      },
      {
        id: "pay-5",
        stageName: "Handover",
        stageNameUr: "Chabi / Handover",
        amountPkr: 1850000,
        retentionPct: 10,
        paid: false,
        requiresPhotoCheck: true,
        workReady: false,
        linkedRoomIds: ["R-201", "R-203"],
        requiredEvidence: [
          { roomId: "R-201", milestoneKey: "painting" },
          { roomId: "R-203", milestoneKey: "painting" },
        ],
        evidenceSubmitted: false,
      },
    ],
    materialEstimates: [
      { key: "cement", name: "Cement", nameUr: "Cement (Bori)", unit: "Bags", quantity: 1450, unitRatePkr: 1420 },
      { key: "steel", name: "Steel / Sariya", nameUr: "Sariya", unit: "Tonnes", quantity: 16.5, unitRatePkr: 268000 },
      { key: "bricks", name: "Bricks", nameUr: "Eentain", unit: "Bricks", quantity: 82000, unitRatePkr: 19 },
      { key: "sand", name: "Sand (Ravi/Law.)", nameUr: "Rait", unit: "Cu.Ft", quantity: 5600, unitRatePkr: 95 },
      { key: "crush", name: "Crush (Margalla)", nameUr: "Bajri", unit: "Cu.Ft", quantity: 4200, unitRatePkr: 155 },
    ],
    siteStore: {
      cementBagsLeft: 95,
      cementLowThreshold: 120,
      steelTonnesLeft: 2.4,
      bricksLeft: 14500,
      workersToday: 14,
      cementUsedToday: 24,
    },
    specs: {
      buildingType: "house",
      cityRule: "cda",
      sectorTier: "dha_f",
      plotWidthFt: 35,
      plotDepthFt: 70,
      plotAreaSqFt: 2450,
      plotAreaMarla: 10.9,
      isCornerPlot: false,
      setbacksFt: { front: 10, rear: 7, left: 0, right: 0 },
      buildableWidthFt: 35,
      buildableDepthFt: 53,
      footprintSqFt: 1855,
      groundCoveragePct: 75.7,
      totalCoveredSqFt: 3710,
      far: 1.51,
      farNote: "CDA excludes internal-access basement from FAR",
      floorHeightFt: 11,
      totalHeightFt: 22,
      hasBasement: false,
      hasMumty: true,
      finishQuality: "standard",
      finishVerdictTitle: "Standard Complete (Ready to Move In)",
      finishVerdictSummary:
        "Complete structure plus porcelain/ceramic floor tiles, paint, doors & windows, kitchen & washroom fittings, and electrical lights.",
      finishRatePerSqFt: 6500,
      basementRatePerSqFt: 3800,
      greyCostPkr: 11872000,
      finishingCostPkr: 14628000,
      basementCostPkr: 0,
      quotationDate: "10 Dec 2026",
      estBuildMonths: 10,
      peakWorkers: 18,
      wallThicknessText: '9" Outer / 4.5" Inner Walls',
      foundationTypeText: "RCC Strip Footing",
      earthquakeZoneId: "2B",
      earthquakeZoneLabel: "Medium (Islamabad — Zone 2B)",
      rccColumnsPerFloor: 9,
      roomsPerFloor: 4,
      rainwaterWellRequired: true,
      ruleOk: true,
      ruleMessage: "All Local Rules Passed",
      plotWidthM: 10.67,
      plotDepthM: 21.34,
      buildingOffsetXM: 0,
      buildingOffsetZM: -0.46,
    },
  };
}

export function createPlazaProject(): BuildingProject {
  // Al-Noor Commercial Plaza (F-10, Islamabad) — 6 Floors, 36 Units, Total Budget PKR 18.5 Crore
  const rooms: RoomData[] = [];
  const unitLabels = [
    "Front Shop A",
    "Center Hall B",
    "Corner Office C",
    "West Suite D",
    "Service Core E",
    "Terrace Unit F",
  ];

  for (let floor = 1; floor <= 6; floor++) {
    for (let u = 1; u <= 6; u++) {
      const code = `${floor}0${u}`;
      const id = `R-${code}`;
      const idx = u - 1;

      let completedCount = 5;
      if (floor === 2) completedCount = u === 4 ? 2 : u === 1 ? 3 : 4;
      else if (floor === 3) completedCount = u % 2 === 0 ? 3 : 4;
      else if (floor === 4) completedCount = u <= 3 ? 2 : 1;
      else if (floor === 5) completedCount = u <= 2 ? 1 : 0;
      else if (floor === 6) completedCount = 0;

      const isR204 = id === "R-204";
      const isR305 = id === "R-305";
      const isR402 = id === "R-402";
      const hasClash = isR204 || isR305;
      const delayDays = isR402 ? 3 : floor === 2 && u === 2 ? 2 : 0;

      const room: RoomData = {
        id,
        code,
        name: `Unit ${code} — ${unitLabels[idx]}`,
        floor,
        status: "in_progress",
        geometryMm: makeCommercialHallwayRoomGeometryMm(
          18,
          14,
          idx % 3,
          idx < 3 ? 0 : 1
        ),
        milestones: makeMilestones(completedCount),
        activeTrades: hasClash
          ? ["Plumber", "AC Ducting"]
          : completedCount === 5
            ? ["Done"]
            : completedCount === 0
              ? []
              : ["Finishing Team"],
        hasClash,
        clashDetail: hasClash
          ? `2 teams booked in Room ${code} at the same time.`
          : undefined,
        delayDays,
        delayReason: delayDays > 0 ? "Lift material wait" : undefined,
        delayCostPkr: isR204 ? 24000 : delayDays * 14000,
        photoVerified: completedCount === 5 ? "verified" : "pending",
        lastUpdated: "12:10 PM",
      };
      room.status = deriveRoomStatus(room);
      rooms.push(room);
    }
  }

  return {
    scale: "plaza",
    name: "Al-Noor Commercial Plaza (F-10, Islamabad)",
    location: "F-10 Markaz, Islamabad",
    handoverDate: "12 Nov 2027",
    totalFloors: 6,
    floorHeightM: 3.4,
    footprintW: 18,
    footprintD: 14,
    totalBudgetPkr: 185000000, // PKR 18.5 Crore
    packageEstimatePkr: 185000000,
    spentToDatePkr: 98500000, // PKR 9.85 Crore
    retentionHoldPkr: 9250000,
    openingRetentionPkr: 9250000,
    retentionMovements: [
      {
        id: "ret-opening-plaza",
        type: "opening",
        amountPkr: 9250000,
        reference: "Opening balance (legacy)",
      },
    ],
    rooms,
    defects: [
      {
        id: "PDEF-1",
        roomId: "R-204",
        floor: 2,
        title: "Wall Crack Near Main Beam",
        category: "Crack",
        severity: "high",
        confidence: 0.95,
        repairCostPkr: 64000,
        description: "Shear crack above main girder on Floor 2.",
        bbox: { x: 25, y: 20, w: 46, h: 42 },
        pos3d: { x: -5.8, yOffset: 2.0, z: 4.5 },
        resolved: false,
      },
      {
        id: "PDEF-2",
        roomId: "R-205",
        floor: 2,
        title: "Bathroom Pipe Seepage / Seelan",
        category: "Seepage",
        severity: "medium",
        confidence: 0.88,
        repairCostPkr: 35000,
        description: "Water leak around vertical pipe shaft.",
        bbox: { x: 20, y: 38, w: 50, h: 35 },
        pos3d: { x: 0.5, yOffset: 1.4, z: 3.8 },
        resolved: false,
      },
      {
        id: "PDEF-3",
        roomId: "R-403",
        floor: 4,
        title: "Hollow Concrete on Pillar",
        category: "Spalling",
        severity: "high",
        confidence: 0.93,
        repairCostPkr: 78000,
        description: "Rough concrete patch at Floor 4 corner pillar.",
        bbox: { x: 34, y: 18, w: 32, h: 55 },
        pos3d: { x: 6.2, yOffset: 2.2, z: -2.8 },
        resolved: false,
      },
      {
        id: "PDEF-4",
        roomId: "R-501",
        floor: 5,
        title: "Uneven Slab Edge",
        category: "Alignment",
        severity: "low",
        confidence: 0.83,
        repairCostPkr: 19000,
        description: "Small shuttering lip along Floor 5 front edge.",
        bbox: { x: 16, y: 45, w: 62, h: 24 },
        pos3d: { x: -5.5, yOffset: 0.6, z: -5.2 },
        resolved: false,
      },
    ],
    stageSpend: [
      { id: "pst-1", stage: "Foundation", stageUr: "Buniyaad", plannedPkr: 24000000, actualPkr: 24600000 },
      { id: "pst-2", stage: "Grey Structure", stageUr: "Dhancha", plannedPkr: 74000000, actualPkr: 48000000 },
      { id: "pst-3", stage: "Plaster", stageUr: "Plaster", plannedPkr: 26000000, actualPkr: 14500000 },
      { id: "pst-4", stage: "Tiling", stageUr: "Tiles", plannedPkr: 28000000, actualPkr: 7400000 },
      { id: "pst-5", stage: "Finishing", stageUr: "Finishing", plannedPkr: 33000000, actualPkr: 4000000 },
    ],
    paymentStages: [
      {
        id: "ppay-1",
        stageName: "Foundation",
        stageNameUr: "Buniyaad",
        amountPkr: 24000000,
        retentionPct: 5,
        paid: true,
        requiresPhotoCheck: false,
        workReady: true,
      },
      {
        id: "ppay-2",
        stageName: "Grey Structure",
        stageNameUr: "Dhancha",
        amountPkr: 48000000,
        retentionPct: 5,
        paid: true,
        requiresPhotoCheck: false,
        workReady: true,
      },
      {
        id: "ppay-3",
        stageName: "Plaster",
        stageNameUr: "Plaster",
        amountPkr: 18500000,
        retentionPct: 5,
        paid: true,
        requiresPhotoCheck: false,
        workReady: true,
      },
      {
        id: "ppay-4",
        stageName: "Finishing",
        stageNameUr: "Finishing (Paint & Tiles)",
        amountPkr: 12500000,
        retentionPct: 10,
        paid: false,
        requiresPhotoCheck: true,
        workReady: true,
        linkedRoomIds: ["R-204"],
        evidenceSubmitted: true,
      },
      {
        id: "ppay-5",
        stageName: "Handover",
        stageNameUr: "Chabi / Handover",
        amountPkr: 11000000,
        retentionPct: 10,
        paid: false,
        requiresPhotoCheck: true,
        workReady: false,
        linkedRoomIds: ["R-601", "R-602"],
        evidenceSubmitted: false,
      },
    ],
    materialEstimates: [
      { key: "cement", name: "Cement", nameUr: "Cement (Bori)", unit: "Bags", quantity: 10800, unitRatePkr: 1420 },
      { key: "steel", name: "Steel / Sariya", nameUr: "Sariya", unit: "Tonnes", quantity: 132, unitRatePkr: 268000 },
      { key: "bricks", name: "Bricks", nameUr: "Eentain", unit: "Bricks", quantity: 540000, unitRatePkr: 19 },
      { key: "sand", name: "Sand (Ravi/Law.)", nameUr: "Rait", unit: "Cu.Ft", quantity: 42000, unitRatePkr: 95 },
      { key: "crush", name: "Crush (Margalla)", nameUr: "Bajri", unit: "Cu.Ft", quantity: 36000, unitRatePkr: 155 },
    ],
    siteStore: {
      cementBagsLeft: 340,
      cementLowThreshold: 400,
      steelTonnesLeft: 11.8,
      bricksLeft: 48000,
      workersToday: 46,
      cementUsedToday: 85,
    },
    specs: {
      buildingType: "plaza",
      cityRule: "cda",
      sectorTier: "dha_f",
      plotWidthFt: 70,
      plotDepthFt: 66,
      plotAreaSqFt: 4620,
      plotAreaMarla: 20.5,
      isCornerPlot: false,
      setbacksFt: { front: 12, rear: 8, left: 5, right: 5 },
      buildableWidthFt: 60,
      buildableDepthFt: 46,
      footprintSqFt: 2760,
      groundCoveragePct: 59.7,
      totalCoveredSqFt: 16560,
      far: 3.58,
      farNote: "CDA commercial markaz FAR limit: 4.5",
      floorHeightFt: 11,
      totalHeightFt: 66,
      hasBasement: false,
      hasMumty: true,
      finishQuality: "standard",
      finishVerdictTitle: "Standard Complete (Ready to Move In)",
      finishVerdictSummary:
        "Complete RCC frame plus commercial lobby tiles, aluminum glazing, paint, MEP risers, and washroom/office fittings.",
      finishRatePerSqFt: 6500,
      basementRatePerSqFt: 3800,
      greyCostPkr: 56300000,
      finishingCostPkr: 128700000,
      basementCostPkr: 0,
      quotationDate: "10 Dec 2026",
      estBuildMonths: 20,
      peakWorkers: 52,
      wallThicknessText: '9" Outer / 4.5" Inner Walls',
      foundationTypeText: "RCC Raft Foundation",
      earthquakeZoneId: "2B",
      earthquakeZoneLabel: "Medium (Islamabad — Zone 2B)",
      rccColumnsPerFloor: 12,
      roomsPerFloor: 6,
      rainwaterWellRequired: true,
      ruleOk: true,
      ruleMessage: "All Local Rules Passed",
      plotWidthM: 21.34,
      plotDepthM: 20.12,
      buildingOffsetXM: 0,
      buildingOffsetZM: -0.61,
    },
  };
}

export const INITIAL_ACTIVITY_LOGS: ActivityLog[] = [
  {
    id: "log-1",
    timestamp: "12:04 PM",
    actor: "Room Check",
    category: "clash",
    message: "Room 204 problem: Plumber & Electrician booked at same time.",
    severity: "danger",
    actionType: "fix_room",
    actionTarget: "R-204",
    actionHandled: false,
  },
  {
    id: "log-2",
    timestamp: "11:45 AM",
    actor: "Site Supervisor Bilal",
    category: "voice",
    message: "Floor 2 Room 202 plaster is 3 days late due to rain.",
    severity: "warning",
  },
  {
    id: "log-3",
    timestamp: "10:42 AM",
    actor: "Legacy Site Note",
    category: "photo",
    message: "Floor 1 Room 102 kitchen tiles & pipes reported complete; no reviewable photo is attached.",
    severity: "info",
    actionType: "approve_payment",
    actionTarget: "pay-3",
    actionHandled: true,
  },
];
