import {
  BuildingProject,
  CityRulePreset,
  CustomBuildingSpecs,
  CustomBuildingType,
  DefectPin,
  FinishQualityKey,
  FinishVerdictTier,
  MaterialRateItem,
  MilestoneItem,
  RoomData,
  SectorTier,
  SeismicZoneId,
} from "@/types/buildops";
import { deriveRoomStatus } from "@/data/projects";
import {
  HALLWAY_WIDTH_M,
  makeCommercialHallwayRoomGeometryMm,
  makeResidentialHallwayRoomGeometryMm,
} from "@/lib/roomGeometry";

export interface CustomBuildingInput {
  name: string;
  buildingType: CustomBuildingType;
  cityRule: CityRulePreset;
  sectorTier: SectorTier;
  plotWidthFt: number;
  plotDepthFt: number;
  isCornerPlot: boolean;
  floors: number;
  floorHeightFt: number;
  hasBasement: boolean;
  hasMumty: boolean;
  targetBudgetPkr: number;
  letSystemRecommend: boolean;
}

export const SECTOR_TIER_BENCHMARKS: Record<
  SectorTier,
  {
    label: string;
    greyMin: number;
    greyMid: number;
    standardMin: number;
    standardMid: number;
    premiumMin: number;
    premiumMid: number;
    basementRate: number;
  }
> = {
  dha_f: {
    label: "DHA / F-Sectors",
    greyMin: 2800,
    greyMid: 3250,
    standardMin: 4600,
    standardMid: 6500,
    premiumMin: 8000,
    premiumMid: 8800,
    basementRate: 3800,
  },
  bahria_gulberg: {
    label: "Bahria / Gulberg",
    greyMin: 2650,
    greyMid: 3050,
    standardMin: 4400,
    standardMid: 6100,
    premiumMin: 7600,
    premiumMid: 8300,
    basementRate: 3600,
  },
  standard: {
    label: "Standard Sectors",
    greyMin: 2500,
    greyMid: 2850,
    standardMin: 4200,
    standardMid: 5600,
    premiumMin: 7000,
    premiumMid: 7700,
    basementRate: 3400,
  },
};

export interface PackageComparison {
  key: FinishQualityKey;
  label: string;
  estimatedTotalPkr: number;
  deltaPkr: number; // positive = remaining, negative = shortfall
  fits: boolean;
}

const FT_TO_M = 0.3048;

export function formatLakhShort(pkr: number): string {
  const lakhs = Math.max(1, Math.round(pkr / 100000));
  if (lakhs >= 100) {
    return `PKR ${(lakhs / 100).toFixed(2)} Cr`;
  }
  return `PKR ${lakhs} Lakh`;
}

export interface CalculatedBuildingMetrics {
  specs: CustomBuildingSpecs;
  totalBudgetPkr: number;
  recommendedBudgetPkr: number;
  hasUserBudget: boolean;
  effectiveRatePerSqFt: number;
  quotationDate: string;
  packageComparisons: PackageComparison[];
  verdictTier: FinishVerdictTier;
  verdictTitle: string;
  verdictDetail: string;
  verdictNotIncluded?: string;
  verdictNudge?: string;
  bylawFix: {
    suggestedFloors: number;
    areaDeltaSqFt: number;
    savingsPkr: number;
    ruleChecked: string;
    label: string;
  } | null;
  cementBags: number;
  steelTonnes: number;
  bricks: number;
  sandCuFt: number;
  sandTrolleys: number;
  crushCuFt: number;
  tilesSqFt: number;
  paintLiters: number;
  waterproofingSqFt: number;
}

export function calculateCustomBuildingMetrics(
  input: CustomBuildingInput
): CalculatedBuildingMetrics {
  const plotW = Math.max(18, Math.min(250, Number(input.plotWidthFt) || 35));
  const plotD = Math.max(25, Math.min(300, Number(input.plotDepthFt) || 70));
  const floors = Math.max(1, Math.min(10, Math.round(input.floors) || 2));
  const floorHeightFt = Math.max(
    9,
    Math.min(16, Number(input.floorHeightFt) || 11)
  );

  const plotAreaSqFt = Math.round(plotW * plotD);
  const plotAreaMarla = Number((plotAreaSqFt / 225).toFixed(1));

  // Open Margins (Setbacks) in ft based on building type, plot size & Corner Plot
  let front = 5;
  let rear = 5;
  let left = 0;
  let right = 0;

  if (input.buildingType === "house") {
    if (plotD >= 80) {
      front = 15;
      rear = 10;
    } else if (plotD >= 60) {
      front = 10;
      rear = 7;
    } else {
      front = 5;
      rear = 5;
    }
    if (plotW >= 45) {
      left = 5;
      right = 5;
    }
  } else {
    front = 12;
    rear = 8;
    if (plotW >= 60) {
      left = 5;
      right = 5;
    }
  }

  if (input.isCornerPlot) {
    left = Math.max(left + 5, 5);
  }

  const buildableWidthFt = Math.max(14, plotW - left - right);
  const buildableDepthFt = Math.max(16, plotD - front - rear);
  const footprintSqFt = Math.round(buildableWidthFt * buildableDepthFt);
  const groundCoveragePct = Number(
    ((footprintSqFt / plotAreaSqFt) * 100).toFixed(1)
  );

  const aboveGroundArea = footprintSqFt * floors;
  const totalCoveredSqFt = Math.round(
    aboveGroundArea + (input.hasBasement ? footprintSqFt : 0)
  );

  // CDA excludes internal-access basement from FAR; LDA/DHA includes it
  const farArea =
    input.cityRule === "cda" ? aboveGroundArea : totalCoveredSqFt;
  const far = Number((farArea / plotAreaSqFt).toFixed(2));
  const farNote =
    input.cityRule === "cda"
      ? input.hasBasement
        ? "CDA excludes internal-access basement from FAR"
        : "Total floor area allowed on your plot (CDA)"
      : input.hasBasement
        ? "Includes basement in FAR under LDA / DHA rules"
        : "Total floor area allowed on your plot";

  const totalHeightFt = Number((floors * floorHeightFt).toFixed(1));

  const bench = SECTOR_TIER_BENCHMARKS[input.sectorTier];
  const quotationDate = "10 Dec 2026";
  // Basement counted ONCE using exact buildable footprint
  const basementCostPkr = input.hasBasement
    ? footprintSqFt * bench.basementRate
    : 0;

  const greyPackageTotal = Math.round(
    aboveGroundArea * bench.greyMid + basementCostPkr
  );
  const standardPackageTotal = Math.round(
    aboveGroundArea * bench.standardMid + basementCostPkr
  );
  const premiumPackageTotal = Math.round(
    aboveGroundArea * bench.premiumMid + basementCostPkr
  );

  const recommendedBudgetPkr = standardPackageTotal;

  const hasUserBudget =
    !input.letSystemRecommend && Number(input.targetBudgetPkr) > 0;
  const activeBudgetPkr = !hasUserBudget
    ? recommendedBudgetPkr
    : Math.max(500000, Number(input.targetBudgetPkr) || recommendedBudgetPkr);

  const packageComparisons: PackageComparison[] = [
    {
      key: "grey",
      label: "Grey Structure",
      estimatedTotalPkr: greyPackageTotal,
      deltaPkr: activeBudgetPkr - greyPackageTotal,
      fits: activeBudgetPkr >= greyPackageTotal,
    },
    {
      key: "standard",
      label: "Standard Complete",
      estimatedTotalPkr: standardPackageTotal,
      deltaPkr: activeBudgetPkr - standardPackageTotal,
      fits: activeBudgetPkr >= standardPackageTotal,
    },
    {
      key: "premium",
      label: "Premium Turnkey",
      estimatedTotalPkr: premiumPackageTotal,
      deltaPkr: activeBudgetPkr - premiumPackageTotal,
      fits: activeBudgetPkr >= premiumPackageTotal,
    },
  ];

  const effectiveRate = Math.round(
    Math.max(0, activeBudgetPkr - basementCostPkr) / Math.max(1, aboveGroundArea)
  );

  let verdictTier: FinishVerdictTier = "standard";
  let finishQuality: FinishQualityKey = "standard";
  let verdictTitle = "Package Estimates for Your Building";
  let verdictDetail = "";
  let verdictNotIncluded: string | undefined;
  let verdictNudge: string | undefined;

  let greyCostPkr = greyPackageTotal - basementCostPkr;
  let finishingCostPkr = Math.max(
    0,
    activeBudgetPkr - basementCostPkr - greyCostPkr
  );

  if (!hasUserBudget) {
    verdictTier = "standard";
    finishQuality = "standard";
    verdictTitle = "Estimated Package Costs for Your Building";
    verdictDetail =
      "Compare the 3 package totals below for your exact plot size, floors, and options (no personal tier assumed).";
  } else if (activeBudgetPkr < greyPackageTotal) {
    verdictTier = "insufficient";
    finishQuality = "grey";
    verdictTitle = "Budget Below Lowest Package (Grey Structure)";
    greyCostPkr = Math.max(0, activeBudgetPkr - basementCostPkr);
    finishingCostPkr = 0;
    const shortfall = greyPackageTotal - activeBudgetPkr;
    verdictDetail = `Estimated grey-structure cost exceeds your budget by ${formatLakhShort(shortfall)}.`;
    verdictNotIncluded =
      "Floor tiles, paint, doors/windows, kitchen cabinets, and bathroom fittings.";
    verdictNudge = `Add ${formatLakhShort(shortfall)} to cover full Grey Structure (${formatLakhShort(greyPackageTotal)}).`;
  } else if (activeBudgetPkr < standardPackageTotal) {
    verdictTier = "grey";
    finishQuality = "grey";
    verdictTitle = "Fits Grey Structure Package";
    greyCostPkr = greyPackageTotal - basementCostPkr;
    finishingCostPkr = Math.max(0, activeBudgetPkr - greyPackageTotal);
    const neededStd = standardPackageTotal - activeBudgetPkr;
    verdictDetail =
      "Covers the solid skeleton (dhancha): foundation, brick walls, concrete roofs (lanter), main plaster, underground water tank, and concealed electrical/plumbing pipes.";
    verdictNotIncluded =
      "Floor tiles, paint, doors/windows, kitchen cabinets, and bathroom fittings.";
    verdictNudge = `Need ${formatLakhShort(neededStd)} more for Standard Complete (${formatLakhShort(standardPackageTotal)}).`;
  } else if (activeBudgetPkr >= premiumPackageTotal) {
    verdictTier = "premium";
    finishQuality = "premium";
    verdictTitle = "Fits Premium Turnkey Package";
    const remaining = activeBudgetPkr - premiumPackageTotal;
    verdictDetail = `Covers top-tier finishes: imported porcelain/marble flooring, designer false ceilings, solid woodwork, double-glazed windows, branded sanitary/kitchen fittings, and smart lighting${
      remaining >= 100000
        ? ` — with ${formatLakhShort(remaining)} remaining.`
        : "."
    }`;
  } else {
    verdictTier = "standard";
    finishQuality = "standard";
    verdictTitle = "Fits Standard Complete Package";
    const remaining = activeBudgetPkr - standardPackageTotal;
    verdictDetail = `Covers Grey Structure PLUS ready-to-live finishing: floor tiles, full paint, doors & windows, kitchen & washroom fittings, switches/lights, and main gate${
      remaining >= 100000
        ? ` — with ${formatLakhShort(remaining)} remaining.`
        : "."
    }`;
  }

  // City Rules & Previewable Adjustment (Plaza = Concept preview, Custom = User-defined)
  let ruleOk = true;
  let ruleMessage = "All Local Rules Passed";
  let bylawFix: CalculatedBuildingMetrics["bylawFix"] = null;

  if (input.buildingType === "plaza") {
    ruleOk = true;
    ruleMessage = "Concept preview — residential house rules do not apply";
  } else if (input.cityRule === "custom") {
    ruleOk = true;
    ruleMessage = "User-defined";
  } else if (input.cityRule === "cda") {
    if (floors > 2 || totalHeightFt > 30) {
      ruleOk = false;
      ruleMessage = `${floors} floors (${totalHeightFt} ft) exceeds CDA's 2-floor / 30 ft house rule.`;
      const droppedFloors = Math.max(1, floors - 2);
      const areaDeltaSqFt = droppedFloors * footprintSqFt;
      const saved = Math.round(
        areaDeltaSqFt *
          (verdictTier === "grey" || verdictTier === "insufficient"
            ? bench.greyMid
            : bench.standardMid)
      );
      bylawFix = {
        suggestedFloors: 2,
        areaDeltaSqFt,
        savingsPkr: saved,
        ruleChecked: "CDA Residential Max: 2 Floors / 30 ft height",
        label: "Preview suggested adjustment",
      };
    }
  } else if (input.cityRule === "lda" || input.cityRule === "dha") {
    const authName = input.cityRule === "lda" ? "LDA" : "DHA";
    if (floors > 3 || totalHeightFt > 38) {
      ruleOk = false;
      ruleMessage = `${floors} floors (${totalHeightFt} ft) exceeds ${authName}'s 3-floor / 38 ft house rule.`;
      const droppedFloors = Math.max(1, floors - 3);
      const areaDeltaSqFt = droppedFloors * footprintSqFt;
      const saved = Math.round(areaDeltaSqFt * bench.standardMid);
      bylawFix = {
        suggestedFloors: 3,
        areaDeltaSqFt,
        savingsPkr: saved,
        ruleChecked: `${authName} Residential Max: 3 Floors / 38 ft height`,
        label: "Preview suggested adjustment",
      };
    }
  }

  // Early material quantities are estimates, not a complete BOQ.
  const cementBags = Math.round(totalCoveredSqFt * 0.42);
  const steelTonnes = Number((totalCoveredSqFt * 0.0045).toFixed(1));
  const bricks = Math.round(totalCoveredSqFt * 22);
  const sandCuFt = Math.round(totalCoveredSqFt * 1.65);
  const sandTrolleys = Math.max(1, Math.round(sandCuFt / 250));
  const crushCuFt = Math.round(totalCoveredSqFt * 1.25);
  const tilesSqFt = Math.round(totalCoveredSqFt * 0.78 * 1.1); // +10% extra wastage
  const paintLiters = Math.round(totalCoveredSqFt * 0.14);
  const waterproofingSqFt = input.hasBasement
    ? Math.round(footprintSqFt + (buildableWidthFt + buildableDepthFt) * 2 * 10)
    : 0;

  const estBuildMonths = Math.round(
    5 + floors * 2.5 + (input.hasBasement ? 3 : 0)
  );
  const peakWorkers =
    input.buildingType === "house" ? 12 + floors * 4 : 22 + floors * 6;

  // Structure & Earthquake Zone by City
  const earthquakeZoneId: SeismicZoneId =
    input.cityRule === "lda" ? "2A" : "2B";
  const earthquakeZoneLabel =
    earthquakeZoneId === "2A"
      ? "Mild (Lahore — Zone 2A)"
      : "Medium (Islamabad — Zone 2B)";

  const footprintWM = Number((buildableWidthFt * FT_TO_M).toFixed(2));
  const footprintDM = Number((buildableDepthFt * FT_TO_M).toFixed(2));
  const colsXCount = footprintWM <= 14 ? 3 : 4;
  const colsZCount = footprintDM <= 18 ? 3 : 4;
  const rccColumnsPerFloor = colsXCount * colsZCount;
  const roomsPerFloor = input.buildingType === "house" ? 4 : 6;

  const foundationTypeText = input.hasBasement
    ? "RCC Raft + Retaining Wall"
    : input.buildingType === "plaza" || floors >= 4
      ? "RCC Raft Foundation"
      : "RCC Strip Footing";

  const plotWidthM = Number((plotW * FT_TO_M).toFixed(2));
  const plotDepthM = Number((plotD * FT_TO_M).toFixed(2));
  const buildingOffsetXM = Number((((left - right) / 2) * FT_TO_M).toFixed(2));
  const buildingOffsetZM = Number((((rear - front) / 2) * FT_TO_M).toFixed(2));

  return {
    specs: {
      buildingType: input.buildingType,
      cityRule: input.cityRule,
      sectorTier: input.sectorTier,
      plotWidthFt: plotW,
      plotDepthFt: plotD,
      plotAreaSqFt,
      plotAreaMarla,
      isCornerPlot: input.isCornerPlot,
      setbacksFt: { front, rear, left, right },
      buildableWidthFt,
      buildableDepthFt,
      footprintSqFt,
      groundCoveragePct,
      totalCoveredSqFt,
      far,
      farNote,
      floorHeightFt,
      totalHeightFt,
      hasBasement: input.hasBasement,
      hasMumty: input.hasMumty,
      finishQuality,
      finishVerdictTitle: verdictTitle,
      finishVerdictSummary: verdictDetail,
      finishRatePerSqFt: effectiveRate,
      basementRatePerSqFt: bench.basementRate,
      greyCostPkr,
      finishingCostPkr,
      basementCostPkr,
      quotationDate,
      estBuildMonths,
      peakWorkers,
      wallThicknessText: '9" Outer / 4.5" Inner Walls',
      foundationTypeText,
      earthquakeZoneId,
      earthquakeZoneLabel,
      rccColumnsPerFloor,
      roomsPerFloor,
      rainwaterWellRequired: input.cityRule === "cda" && input.buildingType === "house",
      ruleOk,
      ruleMessage,
      plotWidthM,
      plotDepthM,
      buildingOffsetXM,
      buildingOffsetZM,
    },
    totalBudgetPkr: activeBudgetPkr,
    recommendedBudgetPkr,
    hasUserBudget,
    effectiveRatePerSqFt: effectiveRate,
    quotationDate,
    packageComparisons,
    verdictTier,
    verdictTitle,
    verdictDetail,
    verdictNotIncluded,
    verdictNudge,
    bylawFix,
    cementBags,
    steelTonnes,
    bricks,
    sandCuFt,
    sandTrolleys,
    crushCuFt,
    tilesSqFt,
    paintLiters,
    waterproofingSqFt,
  };
}

function makeChecklist(completedCount: number): MilestoneItem[] {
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
  return defs.map((d, idx) => ({ ...d, completed: idx < completedCount }));
}

export function generateCustomBuildingProject(
  input: CustomBuildingInput
): BuildingProject {
  const calc = calculateCustomBuildingMetrics(input);
  const { specs, totalBudgetPkr } = calc;
  const packageEstimatePkr =
    calc.packageComparisons.find(
      (comparison) => comparison.key === specs.finishQuality
    )?.estimatedTotalPkr ?? totalBudgetPkr;

  const footprintWM = Number((specs.buildableWidthFt * FT_TO_M).toFixed(2));
  const footprintDM = Number((specs.buildableDepthFt * FT_TO_M).toFixed(2));
  const floorHeightM = Number((specs.floorHeightFt * FT_TO_M).toFixed(2));
  const floors = Math.max(1, Math.min(10, Math.round(input.floors) || 2));

  const isHouse = input.buildingType === "house";
  const cols = isHouse ? 2 : 3;
  const rows = 2;

  const houseFloor1Names = [
    "Drawing & Dining",
    "Main Kitchen",
    "Guest Bedroom",
    "Lounge & Bath",
  ];
  const houseUpperNames = [
    "Master Bedroom",
    "TV Lounge",
    "Kids Bedroom",
    "Master Bath",
  ];
  const plazaNames = [
    "Reception & Shop A",
    "Center Office B",
    "Corner Suite C",
    "Corridor & Bay D",
    "Service Unit E",
    "Front Terrace F",
  ];

  const hallwayWidth = Math.min(
    HALLWAY_WIDTH_M,
    (isHouse ? footprintWM : footprintDM) * 0.16
  );
  const roomAreaM2 = isHouse
    ? ((footprintWM - hallwayWidth) * footprintDM) / (cols * rows)
    : ((footprintDM - hallwayWidth) * footprintWM) / (cols * rows);
  const roomSqFt = Math.round(roomAreaM2 * 10.7639);

  const rooms: RoomData[] = [];
  for (let f = 1; f <= floors; f++) {
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const unitNum = idx + 1;
        const code = `${f}0${unitNum}`;
        const id = `R-${code}`;

        const labelList =
          input.buildingType === "house"
            ? f === 1
              ? houseFloor1Names
              : houseUpperNames
            : plazaNames;
        const baseName = labelList[idx % labelList.length];

        let completedCount = 0;
        if (f === 1) completedCount = idx < 2 ? 5 : 4;
        else if (f === 2) completedCount = idx === 3 ? 2 : 3;
        else if (f === 3) completedCount = idx % 2 === 0 ? 2 : 1;

        const hasClash = f === 2 && idx === 3;
        const delayDays = f === 2 && idx === 1 ? 2 : 0;

        const room: RoomData = {
          id,
          code,
          name: `${baseName} (${roomSqFt} sq ft)`,
          areaSqFt: roomSqFt,
          floor: f,
          status: "in_progress",
          geometryMm: isHouse
            ? makeResidentialHallwayRoomGeometryMm(
                footprintWM,
                footprintDM,
                c === 0 ? 0 : 1,
                r === 0 ? 0 : 1
              )
            : makeCommercialHallwayRoomGeometryMm(
                footprintWM,
                footprintDM,
                c,
                r === 0 ? 0 : 1,
                cols
              ),
          milestones: makeChecklist(completedCount),
          activeTrades: hasClash
            ? ["Plumber", "Electrician"]
            : completedCount === 5
              ? ["Done"]
              : completedCount === 0
                ? []
                : ["Site Team"],
          hasClash,
          clashDetail: hasClash
            ? `2 teams booked in Room ${code} at the same time.`
            : undefined,
          delayDays,
          delayReason: delayDays > 0 ? "Material delivery wait" : undefined,
          delayCostPkr: hasClash ? 18000 : delayDays * 10000,
          photoVerified: completedCount >= 4 ? "verified" : "pending",
          lastUpdated: "Just now",
        };
        room.status = deriveRoomStatus(room);
        rooms.push(room);
        idx++;
      }
    }
  }

  const defects: DefectPin[] = [
    {
      id: `CDEF-${Date.now()}-1`,
      roomId:
        rooms.find((r) => r.floor === Math.min(2, floors))?.id || rooms[0].id,
      floor: Math.min(2, floors),
      title: "Wall Crack Near Beam",
      category: "Crack",
      severity: "high",
      confidence: 0.93,
      repairCostPkr: 34000,
      description: "Hairline crack spotted near door beam.",
      bbox: { x: 28, y: 24, w: 42, h: 36 },
      pos3d: {
        x: Number((footprintWM * 0.25).toFixed(2)),
        yOffset: 2.0,
        z: Number((footprintDM * 0.25).toFixed(2)),
      },
      resolved: false,
    },
    {
      id: `CDEF-${Date.now()}-2`,
      roomId: rooms[0].id,
      floor: 1,
      title: "Damp Patch / Seepage",
      category: "Seepage",
      severity: "medium",
      confidence: 0.88,
      repairCostPkr: 21000,
      description: "Moisture check flagged near wet pipe wall.",
      bbox: { x: 20, y: 40, w: 50, h: 32 },
      pos3d: {
        x: Number((-footprintWM * 0.22).toFixed(2)),
        yOffset: 1.5,
        z: Number((-footprintDM * 0.2).toFixed(2)),
      },
      resolved: false,
    },
  ];

  const fndShare = Math.round(totalBudgetPkr * 0.14);
  const greyShare = Math.round(totalBudgetPkr * 0.36);
  const plastShare = Math.round(totalBudgetPkr * 0.14);
  const tileShare = Math.round(totalBudgetPkr * 0.16);
  const finShare =
    totalBudgetPkr - (fndShare + greyShare + plastShare + tileShare);
  const spentToDatePkr = 0;

  const handoverDateObj = new Date();
  handoverDateObj.setMonth(handoverDateObj.getMonth() + specs.estBuildMonths);
  const handoverDate = handoverDateObj.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const cityLabel =
    input.cityRule === "cda"
      ? "Islamabad (CDA)"
      : input.cityRule === "lda"
        ? "Lahore (LDA)"
        : input.cityRule === "dha"
          ? "DHA"
          : "Custom City Plot";

  const materialEstimates: MaterialRateItem[] = [
    {
      key: "cement",
      name: "Cement",
      nameUr: "Cement (Bori)",
      unit: "Bags",
      quantity: calc.cementBags,
      unitRatePkr: 1420,
    },
    {
      key: "steel",
      name: "Steel / Sariya",
      nameUr: "Sariya",
      unit: "Tonnes",
      quantity: calc.steelTonnes,
      unitRatePkr: 268000,
    },
    {
      key: "bricks",
      name: "Bricks",
      nameUr: "Eentain",
      unit: "Bricks",
      quantity: calc.bricks,
      unitRatePkr: 19,
    },
    {
      key: "sand",
      name: "Sand (Ravi/Law.)",
      nameUr: "Rait",
      unit: "Cu.Ft",
      quantity: calc.sandCuFt,
      unitRatePkr: 95,
    },
    {
      key: "crush",
      name: "Crush (Margalla)",
      nameUr: "Bajri",
      unit: "Cu.Ft",
      quantity: calc.crushCuFt,
      unitRatePkr: 155,
    },
    {
      key: "tiles",
      name: "Floor Tiles (+10%)",
      nameUr: "Farsh Tiles",
      unit: "Sq.Ft",
      quantity: calc.tilesSqFt,
      unitRatePkr: 340,
    },
    {
      key: "paint",
      name: "Wall Paint",
      nameUr: "Rang / Paint",
      unit: "Liters",
      quantity: calc.paintLiters,
      unitRatePkr: 1450,
    },
  ];

  if (input.hasBasement && calc.waterproofingSqFt > 0) {
    materialEstimates.push({
      key: "waterproofing",
      name: "Basement Waterproofing",
      nameUr: "Basement Seelan Guard",
      unit: "Sq.Ft",
      quantity: calc.waterproofingSqFt,
      unitRatePkr: 185,
    });
  }

  return {
    scale: `custom-${Date.now()}`,
    name:
      input.name.trim() ||
      `Custom ${specs.plotAreaMarla}-Marla ${
        input.buildingType === "house" ? "House" : "Plaza"
      }`,
    location: `${cityLabel} • ${specs.plotWidthFt}×${specs.plotDepthFt} ft`,
    handoverDate,
    totalFloors: floors,
    floorHeightM,
    footprintW: footprintWM,
    footprintD: footprintDM,
    totalBudgetPkr,
    packageEstimatePkr,
    packageEstimateDate: calc.quotationDate,
    spentToDatePkr,
    retentionHoldPkr: Math.round(totalBudgetPkr * 0.05),
    openingRetentionPkr: Math.round(totalBudgetPkr * 0.05),
    retentionMovements: [
      {
        id: "ret-opening",
        type: "opening",
        amountPkr: Math.round(totalBudgetPkr * 0.05),
        reference: "Opening balance (legacy)",
      },
    ],
    rooms,
    defects,
    stageSpend: [
      {
        id: "cs-1",
        stage: "Foundation",
        stageUr: "Buniyaad",
        plannedPkr: fndShare,
        actualPkr: 0,
      },
      {
        id: "cs-2",
        stage: "Grey Structure",
        stageUr: "Dhancha",
        plannedPkr: greyShare,
        actualPkr: 0,
      },
      {
        id: "cs-3",
        stage: "Plaster",
        stageUr: "Plaster",
        plannedPkr: plastShare,
        actualPkr: 0,
      },
      {
        id: "cs-4",
        stage: "Tiling",
        stageUr: "Tiles",
        plannedPkr: tileShare,
        actualPkr: 0,
      },
      {
        id: "cs-5",
        stage: "Finishing",
        stageUr: "Finishing",
        plannedPkr: finShare,
        actualPkr: 0,
      },
    ],
    paymentStages: [
      {
        id: "cp-1",
        stageName: "Foundation",
        stageNameUr: "Buniyaad",
        amountPkr: fndShare,
        retentionPct: 5,
        paid: false,
        requiresPhotoCheck: false,
        workReady: true,
        linkedRoomIds: ["R-101"],
        evidenceSubmitted: false,
      },
      {
        id: "cp-2",
        stageName: "Grey Structure",
        stageNameUr: "Dhancha",
        amountPkr: greyShare,
        retentionPct: 5,
        paid: false,
        requiresPhotoCheck: false,
        workReady: false,
        linkedRoomIds: ["R-102"],
        evidenceSubmitted: false,
      },
      {
        id: "cp-3",
        stageName: "Plaster",
        stageNameUr: "Plaster",
        amountPkr: plastShare,
        retentionPct: 5,
        paid: false,
        requiresPhotoCheck: false,
        workReady: false,
        linkedRoomIds: ["R-103"],
        evidenceSubmitted: false,
      },
      {
        id: "cp-4",
        stageName: "Finishing",
        stageNameUr: "Finishing",
        amountPkr: Math.round((tileShare + finShare) * 0.65),
        retentionPct: 10,
        paid: false,
        requiresPhotoCheck: true,
        workReady: false,
        linkedRoomIds: ["R-204"],
        evidenceSubmitted: false,
      },
      {
        id: "cp-5",
        stageName: "Handover",
        stageNameUr: "Handover",
        amountPkr: Math.round((tileShare + finShare) * 0.35),
        retentionPct: 10,
        paid: false,
        requiresPhotoCheck: true,
        workReady: false,
        linkedRoomIds: ["R-201"],
        evidenceSubmitted: false,
      },
    ],
    materialEstimates,
    siteStore: {
      cementBagsLeft: Math.max(80, Math.round(calc.cementBags * 0.1)),
      cementLowThreshold: Math.max(100, Math.round(calc.cementBags * 0.12)),
      steelTonnesLeft: Number((calc.steelTonnes * 0.15).toFixed(1)),
      bricksLeft: Math.round(calc.bricks * 0.15),
      workersToday: specs.peakWorkers,
      cementUsedToday: 25 + floors * 6,
    },
    specs,
  };
}
