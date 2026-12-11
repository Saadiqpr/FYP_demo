export type BuildingScale = string;

export type UserPersona = "pm" | "auditor" | "buyer" | "engineer";

export type AppLanguage = "en" | "ur";

export type AppTheme = "light" | "dark";

export type AppView = "dashboard" | "planner" | "twin3d" | "money" | "voice";

export type TwinLens = "build" | "heatmap" | "seismic";

export type RoomStatus =
  | "verified_done"
  | "in_progress"
  | "delayed"
  | "clash_or_failed"
  | "not_started";

export type MilestoneKey =
  | "electrical"
  | "plumbing"
  | "plastering"
  | "tiling"
  | "painting";

export interface MilestoneItem {
  key: MilestoneKey;
  label: string;
  labelUr: string;
  weight: number;
  completed: boolean;
}

export interface RoomOpeningMm {
  id: string;
  type: "door" | "window";
  wall: "north" | "south" | "east" | "west";
  offsetMm: number;
  widthMm: number;
  heightMm: number;
  sillHeightMm: number;
}

export interface RoomGeometryMm {
  xMm: number;
  zMm: number;
  widthMm: number;
  depthMm: number;
  wallThicknessMm: number;
  openings: RoomOpeningMm[];
}

export interface RoomData {
  id: string;
  code: string;
  name: string;
  areaSqFt?: number;
  floor: number;
  status: RoomStatus;
  geometryMm: RoomGeometryMm;
  planRevisionId?: string;
  milestones: MilestoneItem[];
  activeTrades: string[];
  hasClash: boolean;
  clashDetail?: string;
  delayDays: number;
  delayReason?: string;
  delayCostPkr: number;
  photoVerified: "verified" | "mismatch" | "pending";
  photoNote?: string;
  lastUpdated: string;
}

export type DefectSeverity = "high" | "medium" | "low";

export interface DefectPin {
  id: string;
  roomId: string;
  floor: number;
  title: string;
  category: "Crack" | "Seepage" | "Spalling" | "Alignment";
  severity: DefectSeverity;
  confidence: number;
  repairCostPkr: number;
  description: string;
  bbox: { x: number; y: number; w: number; h: number };
  pos3d: { x: number; yOffset: number; z: number };
  resolved: boolean;
}

export type SeismicZoneId = "2A" | "2B" | "4";

export interface SeismicZoneConfig {
  id: SeismicZoneId;
  simpleLabel: string;
  city: string;
  pga: number;
  baseShearFactor: number;
  technicalRef: string;
}

export interface StageSpendItem {
  id: string;
  stage: string;
  stageUr: string;
  plannedPkr: number;
  actualPkr: number;
}

export interface ContractorPaymentStage {
  id: string;
  stageName: string;
  stageNameUr: string;
  amountPkr: number;
  retentionPct: number;
  paid: boolean;
  requiresPhotoCheck: boolean;
  workReady: boolean;
  linkedRoomIds?: string[];
  requiredEvidence?: Array<{
    roomId: string;
    milestoneKey: MilestoneKey;
  }>;
  evidenceSubmitted?: boolean;
  approvedAt?: string;
  approvedGrossPkr?: number;
  retentionWithheldPkr?: number;
}

export type InstallmentStatus =
  | "Awaiting evidence"
  | "Awaiting review"
  | "On hold"
  | "Eligible for approval"
  | "Approved · awaiting payment"
  | "Paid";

export interface EvidenceSubmission {
  id: string;
  roomId: string;
  floor: number;
  milestoneKey: MilestoneKey;
  milestoneLabel: string;
  quantity?: number;
  unit?: string;
  fileName: string;
  previewDataUrl?: string;
  submittedAt: string;
  submittedBy: string;
  planRevisionId?: string;
  supersedesId?: string;
  status: "Awaiting review" | "Returned for re-photo" | "Evidence accepted";
  reviewHistory: Array<{
    action: "request_rephoto" | "accept";
    actor: string;
    at: string;
    reason?: string;
  }>;
}

export interface PaymentTransfer {
  id: string;
  stageId: string;
  amountPkr: number;
  reference: string;
  recordedAt: string;
  recordedBy: string;
}

export interface RetentionMovement {
  id: string;
  type: "opening" | "withheld" | "released";
  amountPkr: number;
  stageId?: string;
  reference: string;
  occurredAt?: string;
  recordedBy?: string;
}

export interface ApprovedVariation {
  id: string;
  description: string;
  amountPkr: number;
  approvedAt: string;
  reference: string;
  approvedBy: string;
}

export interface MaterialMovement {
  id: string;
  material: "cement" | "steel" | "bricks";
  type: "delivery" | "issued" | "adjustment";
  quantity: number;
  unit: "50 kg bags" | "kg" | "bricks";
  diameterMm?: number;
  note?: string;
  occurredAt: string;
}

export interface PlanRevision {
  id: string;
  number: number;
  description: string;
  changedRoomIds: string[];
  createdAt: string;
}

export interface ScheduleTaskRecord {
  roomId: string;
  trade: string;
  crew: string;
  startDay: number;
  durationDays: number;
  explanation?: string;
}

export interface MaterialRateItem {
  key:
    | "cement"
    | "steel"
    | "bricks"
    | "sand"
    | "crush"
    | "tiles"
    | "paint"
    | "waterproofing";
  name: string;
  nameUr: string;
  unit: string;
  quantity: number;
  unitRatePkr: number;
}

export interface SiteStoreState {
  cementBagsLeft: number;
  cementLowThreshold: number;
  steelTonnesLeft: number;
  bricksLeft: number;
  workersToday: number;
  cementUsedToday: number;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  actor: string;
  category:
    | "voice"
    | "photo"
    | "planner"
    | "clash"
    | "seismic"
    | "copilot"
    | "qr"
    | "money"
    | "store";
  message: string;
  severity: "info" | "success" | "warning" | "danger";
  actionType?: "approve_payment" | "stop_payment" | "fix_room";
  actionTarget?: string;
  actionHandled?: boolean;
}

export interface ToastMessage {
  id: string;
  title: string;
  detail?: string;
  tone: "info" | "success" | "warning" | "danger";
}

export type CustomBuildingType = "house" | "plaza";
export type CityRulePreset = "cda" | "lda" | "dha" | "custom";
export type SectorTier = "dha_f" | "bahria_gulberg" | "standard";
export type FinishQualityKey = "grey" | "standard" | "premium";
export type FinishVerdictTier = "insufficient" | "grey" | "standard" | "premium";

export interface CustomBuildingSpecs {
  buildingType: CustomBuildingType;
  cityRule: CityRulePreset;
  sectorTier: SectorTier;
  plotWidthFt: number;
  plotDepthFt: number;
  plotAreaSqFt: number;
  plotAreaMarla: number;
  isCornerPlot: boolean;
  setbacksFt: {
    front: number;
    rear: number;
    left: number;
    right: number;
  };
  buildableWidthFt: number;
  buildableDepthFt: number;
  footprintSqFt: number;
  groundCoveragePct: number;
  totalCoveredSqFt: number;
  far: number;
  farNote: string;
  floorHeightFt: number;
  totalHeightFt: number;
  hasBasement: boolean;
  hasMumty: boolean;
  finishQuality: FinishQualityKey;
  finishVerdictTitle: string;
  finishVerdictSummary: string;
  finishRatePerSqFt: number;
  basementRatePerSqFt: number;
  greyCostPkr: number;
  finishingCostPkr: number;
  basementCostPkr: number;
  quotationDate: string;
  estBuildMonths: number;
  peakWorkers: number;
  wallThicknessText: string;
  foundationTypeText: string;
  earthquakeZoneId: SeismicZoneId;
  earthquakeZoneLabel: string;
  rccColumnsPerFloor: number;
  roomsPerFloor: number;
  rainwaterWellRequired: boolean;
  ruleOk: boolean;
  ruleMessage: string;
  plotWidthM: number;
  plotDepthM: number;
  buildingOffsetXM: number;
  buildingOffsetZM: number;
}

export interface BuildingProject {
  scale: BuildingScale;
  name: string;
  location: string;
  handoverDate: string;
  totalFloors: number;
  floorHeightM: number;
  footprintW: number;
  footprintD: number;
  totalBudgetPkr: number;
  spentToDatePkr: number;
  retentionHoldPkr: number;
  rooms: RoomData[];
  defects: DefectPin[];
  stageSpend: StageSpendItem[];
  paymentStages: ContractorPaymentStage[];
  materialEstimates: MaterialRateItem[];
  siteStore: SiteStoreState;
  specs?: CustomBuildingSpecs;
  packageEstimatePkr?: number;
  packageEstimateDate?: string;
  approvedVariations?: ApprovedVariation[];
  openingRetentionPkr?: number;
  retentionWithheldPkr?: number;
  retentionReleasedPkr?: number;
  paymentTransfers?: PaymentTransfer[];
  retentionMovements?: RetentionMovement[];
  evidenceSubmissions?: EvidenceSubmission[];
  materialMovements?: MaterialMovement[];
  planRevisions?: PlanRevision[];
  scheduleTasks?: ScheduleTaskRecord[];
  northOrientationDeg?: number;
}

export interface VoiceCommandDraft {
  transcript: string;
  targetRoomId: string;
  targetFloor: number;
  action:
    | "report_delay"
    | "complete_milestone"
    | "flag_defect"
    | "record_material";
  milestoneKey?: MilestoneKey;
  taskLabel: string;
  quantity?: number;
  unit?: string;
  material?: MaterialMovement["material"];
  materialMovementType?: MaterialMovement["type"];
  delayDays?: number;
  costImpactPkr: number;
  reason: string;
  jsonPayload: Record<string, unknown>;
}

export interface PlannerDraft {
  prompt: string;
  jsonOutput: {
    project: string;
    crews: number;
    priorityFloor: number;
    tasks: ScheduleTaskRecord[];
  };
  checks: Array<{
    name: string;
    passed: boolean;
    detail: string;
  }>;
  baselineComparison: {
    aiDays: number;
    baselineDays: number;
    savingsPkr: number;
  };
}

export interface CopilotMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  recoveryOptions?: Array<{
    id: string;
    label: string;
    daysRecovered: number;
    costPkr: number;
  }>;
  recoveryApplied?: boolean;
}
