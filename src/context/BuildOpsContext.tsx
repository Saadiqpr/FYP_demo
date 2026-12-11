"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityLog,
  AppLanguage,
  AppTheme,
  AppView,
  BuildingProject,
  BuildingScale,
  CopilotMessage,
  DefectPin,
  MaterialRateItem,
  MaterialMovement,
  EvidenceSubmission,
  ApprovedVariation,
  InstallmentStatus,
  MilestoneKey,
  PlannerDraft,
  RoomData,
  RoomGeometryMm,
  SeismicZoneId,
  ToastMessage,
  TwinLens,
  UserPersona,
  VoiceCommandDraft,
} from "@/types/buildops";
import {
  geometryToBoundsMeters,
  layoutIsValid,
  makeRoomGeometryMm,
} from "@/lib/roomGeometry";
import { assessInstallment } from "@/lib/installments";
import {
  computeRoomProgress,
  createPlazaProject,
  createSimpleProject,
  deriveRoomStatus,
  INITIAL_ACTIVITY_LOGS,
  PERSONA_META,
} from "@/data/projects";

interface BuildOpsContextValue {
  scale: BuildingScale;
  setScale: (scale: BuildingScale) => void;
  projectList: BuildingProject[];
  addCustomBuilding: (newProject: BuildingProject) => void;
  customBuilderOpen: boolean;
  setCustomBuilderOpen: (open: boolean) => void;
  persona: UserPersona;
  setPersona: (persona: UserPersona) => void;
  isReadOnly: boolean;

  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
  toggleTheme: () => void;

  activeView: AppView;
  setActiveView: (view: AppView) => void;

  project: BuildingProject;
  selectedFloor: number;
  setSelectedFloor: (floor: number) => void;
  selectedRoomId: string;
  selectRoom: (roomId: string, openDrawer?: boolean) => void;
  selectedRoom: RoomData | undefined;

  inspectorOpen: boolean;
  setInspectorOpen: (open: boolean) => void;
  qrModalRoomId: string | null;
  setQrModalRoomId: (roomId: string | null) => void;
  auditModalOpen: boolean;
  setAuditModalOpen: (open: boolean) => void;
  whatsappModalOpen: boolean;
  setWhatsappModalOpen: (open: boolean) => void;
  welcomeGuideOpen: boolean;
  setWelcomeGuideOpen: (open: boolean) => void;

  // 3D Controls
  lens: TwinLens;
  setLens: (lens: TwinLens) => void;
  explodeFactor: number;
  setExplodeFactor: (val: number) => void;
  visibleFloors: Record<number, boolean>;
  toggleFloorVisibility: (floor: number) => void;
  setAllFloorsVisible: () => void;
  walkMode: boolean;
  setWalkMode: (val: boolean) => void;
  walkFloor: number;
  setWalkFloor: (floor: number) => void;
  selectedDefectId: string | null;
  setSelectedDefectId: (id: string | null) => void;
  seismicZone: SeismicZoneId;
  setSeismicZone: (zone: SeismicZoneId) => void;
  seismicRunning: boolean;
  setSeismicRunning: (running: boolean) => void;
  seismicCity: string;
  setSeismicCity: (city: string) => void;
  seismicSourcePresetId: string;
  setSeismicSourcePresetId: (id: string) => void;
  publishedShakePresetActive: boolean;
  setPublishedShakePresetActive: (active: boolean) => void;
  focalDepthKm: number;
  setFocalDepthKm: (depthKm: number) => void;
  magnitudeMw: number;
  setMagnitudeMw: (magnitude: number) => void;
  siteMmi: number;
  setSiteMmi: (mmi: number) => void;
  wallRemoved: boolean;
  setWallRemoved: (removed: boolean) => void;
  extraFloorAdded: boolean;
  setExtraFloorAdded: (added: boolean) => void;
  cameraFocusFloor: number | null;
  cameraFocusNonce: number;
  focusFloorIn3D: (floor: number) => void;
  jumpToFloor: (floor: number, targetView?: "planner" | "twin3d") => void;

  // Computed KPIs
  hasCustomProject: boolean;
  isSampleProject: boolean;
  overallProgress: number;
  approvedProgressPct: number;
  floorProgressMap: Record<number, number>;
  activeClashesCount: number;
  openProblemsCount: number;
  issuesBlockingInstallmentCount: number;
  evidenceStats: {
    submittedCount: number;
    awaitingReviewCount: number;
    needsNewPhotoCount: number;
  };
  maxDelayDays: number;
  healthScore: number;
  estimatedDelayCostPkr: number;
  unresolvedHighDefects: DefectPin[];
  photoMismatchRooms: RoomData[];
  finishingPaymentLocked: boolean;
  photoVerifiedPct: number;
  onTimeScorePct: number;
  projectedFinalCostPkr: number;
  budgetEstimatePkr: number;
  actualSpendRecorded: boolean;
  actualSpendToDatePkr: number;
  forecastOverrunPkr: number;
  liveCostPerSqFt: number;
  nextPaymentStage: {
    id: string;
    stageName: string;
    amountPkr: number;
    locked: boolean;
    holdReasonCount: number;
    eligibilityStatus:
      InstallmentStatus;
    statusReason: string;
    linkedRoomIds: string[];
  } | null;
  installmentVerdict: {
    status: "safe" | "hold" | "caution";
    headline: string;
    reasons: string[];
  };

  // Actions
  toggleMilestone: (roomId: string, key: MilestoneKey) => void;
  setRoomQuickStatus: (
    roomId: string,
    mode: "done" | "working" | "problem"
  ) => void;
  resolveRoomClash: (roomId: string) => void;
  applyPlannerDraft: (draft: PlannerDraft) => void;
  applyRoomGeometry: (
    roomId: string,
    geometry: RoomGeometryMm,
    description: string
  ) => boolean;
  applyFloorLayoutChanges: (
    floor: number,
    rooms: Array<{ id: string; name: string; geometryMm: RoomGeometryMm }>,
    description: string
  ) => boolean;
  undoPlanChange: () => boolean;
  renameRoom: (roomId: string, name: string) => void;
  splitRoom: (roomId: string, mode?: "split" | "add") => boolean;
  applyVoiceCommand: (draft: VoiceCommandDraft) => void;
  submitEvidence: (submission: {
    roomId: string;
    milestoneKey: MilestoneKey;
    fileName: string;
    previewDataUrl?: string;
    quantity?: number;
    unit?: string;
  }) => boolean;
  reviewEvidence: (
    evidenceId: string,
    action: "request_rephoto" | "accept",
    reason?: string
  ) => void;
  toggleDefectResolved: (defectId: string) => void;

  // Money, Materials & Site Store Actions
  updateMaterialRate: (key: MaterialRateItem["key"], newRate: number) => void;
  adjustWorkersToday: (delta: number) => void;
  approveInstallment: (stageId: string) => void;
  releaseRetention: (reference: string) => boolean;
  recordApprovedVariation: (
    description: string,
    amountPkr: number,
    reference: string
  ) => boolean;
  recordPaymentTransfer: (
    stageId: string,
    amountPkr: number,
    reference: string
  ) => boolean;
  recordMaterialMovement: (
    movement: Omit<MaterialMovement, "id" | "occurredAt">
  ) => void;
  handleLogAction: (logId: string) => void;

  // Copilot
  copilotOpen: boolean;
  setCopilotOpen: (open: boolean) => void;
  copilotMessages: CopilotMessage[];
  sendCopilotPrompt: (prompt: string) => void;
  applyRecoveryOption: (messageId: string, optionId: string) => void;

  // Logs & Toasts
  logs: ActivityLog[];
  addLog: (
    actor: string,
    category: ActivityLog["category"],
    message: string,
    severity?: ActivityLog["severity"],
    extra?: Pick<ActivityLog, "actionType" | "actionTarget" | "actionHandled">
  ) => void;
  toasts: ToastMessage[];
  pushToast: (
    title: string,
    detail?: string,
    tone?: ToastMessage["tone"]
  ) => void;
  dismissToast: (id: string) => void;
}

const BuildOpsContext = createContext<BuildOpsContextValue | null>(null);

function nowTimeStr(): string {
  return new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function makeFloorVisibility(totalFloors: number): Record<number, boolean> {
  const map: Record<number, boolean> = {};
  for (let i = 1; i <= totalFloors; i++) {
    map[i] = true;
  }
  return map;
}

export function BuildOpsProvider({ children }: { children: React.ReactNode }) {
  const [scale, setScaleState] = useState<BuildingScale>("simple");
  const [persona, setPersonaState] = useState<UserPersona>("pm");
  const [lang, setLang] = useState<AppLanguage>("en");
  const [theme, setTheme] = useState<AppTheme>("light");
  const [activeView, setActiveView] = useState<AppView>("dashboard");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  }, []);

  const [projects, setProjects] = useState<Record<string, BuildingProject>>(
    () => ({
      simple: createSimpleProject(),
      plaza: createPlazaProject(),
    })
  );
  const planUndoStacksRef = useRef<Record<string, RoomData[][]>>({});

  const [selectedFloor, setSelectedFloor] = useState<number>(2);
  const [selectedRoomId, setSelectedRoomId] = useState<string>("R-204");
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(false);
  const [qrModalRoomId, setQrModalRoomId] = useState<string | null>(null);
  const [auditModalOpen, setAuditModalOpen] = useState<boolean>(false);
  const [whatsappModalOpen, setWhatsappModalOpen] = useState<boolean>(false);
  const [customBuilderOpen, setCustomBuilderOpen] = useState<boolean>(false);
  const [welcomeGuideOpen, setWelcomeGuideOpen] = useState<boolean>(true);

  // 3D State
  const [lens, setLens] = useState<TwinLens>("build");
  const [explodeFactor, setExplodeFactor] = useState<number>(0);
  const [visibleFloors, setVisibleFloors] = useState<Record<number, boolean>>(() =>
    makeFloorVisibility(2)
  );
  const [walkMode, setWalkModeState] = useState<boolean>(false);
  const [walkFloor, setWalkFloorState] = useState<number>(2);
  const [selectedDefectId, setSelectedDefectId] = useState<string | null>(null);
  const [seismicZone, setSeismicZone] = useState<SeismicZoneId>("2B");
  const [seismicRunning, setSeismicRunning] = useState<boolean>(false);
  const [seismicCity, setSeismicCity] = useState("Islamabad");
  const [seismicSourcePresetId, setSeismicSourcePresetId] =
    useState("hindu-kush-2015");
  const [publishedShakePresetActive, setPublishedShakePresetActive] =
    useState(true);
  const [focalDepthKm, setFocalDepthKm] = useState(231);
  const [magnitudeMw, setMagnitudeMw] = useState(7.5);
  const [siteMmi, setSiteMmi] = useState(7);
  const [wallRemoved, setWallRemoved] = useState<boolean>(false);
  const [extraFloorAdded, setExtraFloorAdded] = useState<boolean>(false);
  const [cameraFocusFloor, setCameraFocusFloor] = useState<number | null>(null);
  const [cameraFocusNonce, setCameraFocusNonce] = useState<number>(0);

  const [logs, setLogs] = useState<ActivityLog[]>(INITIAL_ACTIVITY_LOGS);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [copilotOpen, setCopilotOpen] = useState<boolean>(false);
  const [copilotMessages, setCopilotMessages] = useState<CopilotMessage[]>([
    {
      id: "cp-welcome",
      role: "assistant",
      timestamp: "Ready",
      text: "Hello! I am BuildOps Helper. Tap a quick button to review Floor 2 issues, open the visual-only shaking preview, check a delay, or inspect a linked installment.",
    },
  ]);

  const project = projects[scale];
  const isReadOnly = PERSONA_META[persona].readOnly;

  const pushToast = useCallback(
    (
      title: string,
      detail?: string,
      tone: ToastMessage["tone"] = "info"
    ) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, detail, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addLog = useCallback(
    (
      actor: string,
      category: ActivityLog["category"],
      message: string,
      severity: ActivityLog["severity"] = "info",
      extra?: Pick<ActivityLog, "actionType" | "actionTarget" | "actionHandled">
    ) => {
      setLogs((prev) => [
        {
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowTimeStr(),
          actor,
          category,
          message,
          severity,
          ...extra,
        },
        ...prev,
      ]);
    },
    []
  );

  const setWalkMode = useCallback(
    (val: boolean) => {
      setWalkModeState(val);
      if (val) {
        const clamped = Math.min(projects[scale].totalFloors, Math.max(1, selectedFloor));
        setWalkFloorState(clamped);
        setVisibleFloors((prev) => ({ ...prev, [clamped]: true }));
      }
    },
    [projects, scale, selectedFloor]
  );

  const setWalkFloor = useCallback(
    (floor: number) => {
      const maxF = projects[scale].totalFloors;
      const clamped = Math.min(maxF, Math.max(1, floor));
      setWalkFloorState(clamped);
      setSelectedFloor(clamped);
      setVisibleFloors((prev) => ({ ...prev, [clamped]: true }));
    },
    [projects, scale]
  );

  const setScale = useCallback(
    (nextScale: BuildingScale) => {
      const nextProj = projects[nextScale];
      if (!nextProj) return;
      setScaleState(nextScale);
      setVisibleFloors(makeFloorVisibility(nextProj.totalFloors));
      const defaultFloor = Math.min(2, nextProj.totalFloors);
      setSelectedFloor(defaultFloor);
      setWalkFloorState(defaultFloor);
      const hasR204 = nextProj.rooms.some((r) => r.id === "R-204");
      setSelectedRoomId(hasR204 ? "R-204" : nextProj.rooms[0]?.id || "R-101");
      setSelectedDefectId(null);
      if (nextProj.specs?.earthquakeZoneId) {
        const zone = nextProj.specs.earthquakeZoneId;
        setSeismicZone(zone);
        setSeismicCity(zone === "4" ? "Quetta" : zone === "2A" ? "Lahore" : "Islamabad");
      }
      setWalkModeState(false);
      setCameraFocusFloor(null);
      setCameraFocusNonce((n) => n + 1);
      addLog(
        "Building Switch",
        "planner",
        `Loaded ${nextProj.name} (${nextProj.totalFloors} floors, ${nextProj.rooms.length} rooms).`,
        "info"
      );
      pushToast(
        `Switched to ${nextProj.name}`,
        `${nextProj.totalFloors} floors • ${nextProj.rooms.length} rooms updated`,
        "info"
      );
    },
    [projects, addLog, pushToast]
  );

  const addCustomBuilding = useCallback(
    (newProj: BuildingProject) => {
      setProjects((prev) => ({ ...prev, [newProj.scale]: newProj }));
      setScaleState(newProj.scale);
      setVisibleFloors(makeFloorVisibility(newProj.totalFloors));
      const defaultFloor = Math.min(2, newProj.totalFloors);
      setSelectedFloor(defaultFloor);
      setWalkFloorState(defaultFloor);
      const hasR204 = newProj.rooms.some((r) => r.id === "R-204");
      setSelectedRoomId(hasR204 ? "R-204" : newProj.rooms[0]?.id || "R-101");
      setSelectedDefectId(null);
      setWalkModeState(false);
      setWallRemoved(false);
      setExtraFloorAdded(false);
      if (newProj.specs?.earthquakeZoneId) {
        const zone = newProj.specs.earthquakeZoneId;
        setSeismicZone(zone);
        setSeismicCity(zone === "4" ? "Quetta" : zone === "2A" ? "Lahore" : "Islamabad");
      }
      setCustomBuilderOpen(false);
      setActiveView("dashboard");
      setCameraFocusFloor(null);
      setCameraFocusNonce((n) => n + 1);
      addLog(
        "Custom Builder",
        "planner",
        `Generated ${newProj.name} (${newProj.totalFloors} floors, ${newProj.rooms.length} rooms, Budget PKR ${(newProj.totalBudgetPkr / 10000000).toFixed(2)} Cr).`,
        newProj.specs && !newProj.specs.ruleOk ? "warning" : "success"
      );
      pushToast(
        `Built ${newProj.name}!`,
        `${newProj.totalFloors} floors & ${newProj.rooms.length} rooms synced to Home, Money & 3D`,
        "success"
      );
    },
    [addLog, pushToast]
  );

  const setPersona = useCallback(
    (nextPersona: UserPersona) => {
      setPersonaState(nextPersona);
      const meta = PERSONA_META[nextPersona];
      if (nextPersona === "auditor") {
        setLens("heatmap");
      } else if (nextPersona === "pm") {
        setLens("build");
      }
      pushToast(`Role: ${meta.shortLabel}`, meta.roleNote, "info");
    },
    [pushToast]
  );

  const selectRoom = useCallback(
    (roomId: string, openDrawer = true) => {
      const target = projects[scale].rooms.find((r) => r.id === roomId);
      if (target) {
        setSelectedRoomId(target.id);
        setSelectedFloor(target.floor);
        if (openDrawer) setInspectorOpen(true);
      }
    },
    [projects, scale]
  );

  const toggleFloorVisibility = useCallback((floor: number) => {
    setVisibleFloors((prev) => ({ ...prev, [floor]: !prev[floor] }));
  }, []);

  const setAllFloorsVisible = useCallback(() => {
    setVisibleFloors(makeFloorVisibility(projects[scale].totalFloors));
  }, [projects, scale]);

  const focusFloorIn3D = useCallback((floor: number) => {
    setVisibleFloors((prev) => ({ ...prev, [floor]: true }));
    setCameraFocusFloor(floor);
    setCameraFocusNonce((n) => n + 1);
  }, []);

  const jumpToFloor = useCallback(
    (floor: number, targetView: "planner" | "twin3d" = "planner") => {
      setSelectedFloor(floor);
      setWalkFloorState(floor);
      const firstOnFloor = projects[scale].rooms.find((r) => r.floor === floor);
      if (firstOnFloor) {
        setSelectedRoomId(firstOnFloor.id);
      }
      setActiveView(targetView);
      if (targetView === "twin3d") {
        focusFloorIn3D(floor);
      }
    },
    [projects, scale, focusFloorIn3D]
  );

  const updateProject = useCallback(
    (updater: (proj: BuildingProject) => BuildingProject) => {
      setProjects((prev) => {
        const updated = updater(prev[scale]);
        const nextRooms = updated.rooms.map((r) => ({
          ...r,
          status: deriveRoomStatus(r),
        }));
        return {
          ...prev,
          [scale]: { ...updated, rooms: nextRooms },
        };
      });
    },
    [scale]
  );

  const pushPlanUndoSnapshot = useCallback(
    (rooms: RoomData[]) => {
      const stack = planUndoStacksRef.current[scale] ?? [];
      planUndoStacksRef.current[scale] = [...stack, rooms];
    },
    [scale]
  );

  const toggleMilestone = useCallback(
    (roomId: string, key: MilestoneKey) => {
      if (isReadOnly) {
        pushToast("View Only", "Overseas Owner view cannot change tasks.", "warning");
        return;
      }
      let toggledLabel = "";
      let nextCompleted = false;
      updateProject((proj) => ({
        ...proj,
        rooms: proj.rooms.map((r) => {
          if (r.id !== roomId) return r;
          const nextMilestones = r.milestones.map((m) => {
            if (m.key !== key) return m;
            toggledLabel = m.label;
            nextCompleted = !m.completed;
            return { ...m, completed: nextCompleted };
          });
          return {
            ...r,
            milestones: nextMilestones,
            lastUpdated: nowTimeStr(),
          };
        }),
      }));
      if (toggledLabel) {
        addLog(
          PERSONA_META[persona].shortLabel,
          "planner",
          `${roomId}: ${toggledLabel} marked ${nextCompleted ? "Done" : "Not Done"}.`,
          nextCompleted ? "success" : "info"
        );
      }
    },
    [isReadOnly, updateProject, addLog, persona, pushToast]
  );

  const setRoomQuickStatus = useCallback(
    (roomId: string, mode: "done" | "working" | "problem") => {
      if (isReadOnly) {
        pushToast("View Only", "Switch out of View Only to update status.", "warning");
        return;
      }
      updateProject((proj) => ({
        ...proj,
        rooms: proj.rooms.map((r) => {
          if (r.id !== roomId) return r;
          if (mode === "done") {
            return {
              ...r,
              hasClash: false,
              clashDetail: undefined,
              delayDays: 0,
              delayReason: undefined,
              photoVerified: "verified",
              milestones: r.milestones.map((m) => ({ ...m, completed: true })),
              activeTrades: ["Done"],
              lastUpdated: nowTimeStr(),
            };
          }
          if (mode === "working") {
            return {
              ...r,
              hasClash: false,
              clashDetail: undefined,
              delayDays: 0,
              delayReason: undefined,
              photoVerified: r.photoVerified === "mismatch" ? "pending" : r.photoVerified,
              milestones: r.milestones.map((m, i) =>
                i < 2 ? { ...m, completed: true } : m
              ),
              activeTrades: ["Site Team"],
              lastUpdated: nowTimeStr(),
            };
          }
          return {
            ...r,
            delayDays: Math.max(2, r.delayDays),
            delayReason: "Site worker flagged problem / hold",
            delayCostPkr: r.delayCostPkr + 12000,
            lastUpdated: nowTimeStr(),
          };
        }),
      }));
      addLog(
        "Site Worker",
        "voice",
        `${roomId} tapped as "${mode === "done" ? "Work Done" : mode === "working" ? "Working" : "Problem / Late"}".`,
        mode === "done" ? "success" : mode === "problem" ? "warning" : "info"
      );
      pushToast(
        `${roomId.replace("R-", "Room ")} Updated`,
        mode === "done"
          ? "Marked 100% Work Done"
          : mode === "working"
            ? "Marked Working"
            : "Flagged Problem / Late",
        mode === "done" ? "success" : mode === "problem" ? "warning" : "info"
      );
    },
    [isReadOnly, updateProject, addLog, pushToast]
  );

  const resolveRoomClash = useCallback(
    (roomId: string) => {
      if (isReadOnly) {
        pushToast("View Only", "Manager or Worker role needed to fix.", "warning");
        return;
      }
      updateProject((proj) => ({
        ...proj,
        rooms: proj.rooms.map((r) => {
          if (r.id !== roomId) return r;
          return {
            ...r,
            hasClash: false,
            clashDetail: undefined,
            activeTrades: [r.activeTrades[0] || "Plumber"],
            delayCostPkr: Math.max(0, r.delayCostPkr - 12000),
            lastUpdated: nowTimeStr(),
          };
        }),
      }));
      addLog(
        "Room Fix",
        "clash",
        `Fixed ${roomId}: moved second team to next shift (1 team at a time).`,
        "success"
      );
      pushToast(
        `Problem Fixed (${roomId.replace("R-", "Room ")})`,
        "Only 1 team booked now. Saved PKR 12,000 wait cost.",
        "success"
      );
    },
    [isReadOnly, updateProject, addLog, pushToast]
  );

  const applyPlannerDraft = useCallback(
    (draft: PlannerDraft) => {
      if (isReadOnly) {
        pushToast("View Only", "Owner cannot push plan changes.", "warning");
        return;
      }
      const tasks = draft.jsonOutput.tasks;
      if (
        draft.checks.some((check) => !check.passed) ||
        tasks.some(
          (task) =>
            !project.rooms.some((room) => room.id === task.roomId) ||
            task.startDay < 1 ||
            task.durationDays < 1
        )
      ) {
        pushToast(
          "Schedule not applied",
          "Resolve all displayed checks and use valid room IDs and dates.",
          "warning"
        );
        return;
      }
      const tasksByRoom = new Map<string, string[]>();
      tasks.forEach((task) => {
        const trades = tasksByRoom.get(task.roomId) ?? [];
        tasksByRoom.set(task.roomId, [...trades, task.trade]);
      });
      updateProject((proj) => ({
        ...proj,
        rooms: proj.rooms.map((r) => {
          const trades = tasksByRoom.get(r.id);
          if (!trades) return r;
          return {
            ...r,
            activeTrades: Array.from(new Set(trades)),
            hasClash: false,
            clashDetail: undefined,
            lastUpdated: nowTimeStr(),
          };
        }),
        scheduleTasks: tasks.map((task) => ({ ...task })),
      }));
      addLog(
        "Smart Schedule",
        "planner",
        `Applied a schedule draft with ${tasks.length} task assignments; no work was marked complete.`,
        "success"
      );
      pushToast(
        "Schedule applied",
        "Room task labels updated; task completion remains unchanged.",
        "success"
      );
    },
    [isReadOnly, project.rooms, updateProject, addLog, pushToast]
  );

  const applyRoomGeometry = useCallback(
    (roomId: string, geometry: RoomGeometryMm, description: string) => {
      if (isReadOnly) {
        pushToast("View Only", "Only an editor can change the floor plan.", "warning");
        return false;
      }
      const currentRoom = project.rooms.find((room) => room.id === roomId);
      if (!currentRoom) return false;
      const candidateRooms = project.rooms.map((room) =>
        room.id === roomId ? { ...room, geometryMm: geometry } : room
      );
      if (
        !layoutIsValid(
          candidateRooms,
          currentRoom.floor,
          project.footprintW,
          project.footprintD
        )
      ) {
        pushToast(
          "Adjustment not applied",
          "The room must stay inside the floor boundary, avoid overlap, and keep valid openings.",
          "warning"
        );
        return false;
      }

      const revisionId = `plan-${Date.now()}`;
      const revisionNumber = (project.planRevisions?.length ?? 0) + 1;
      pushPlanUndoSnapshot(project.rooms);
      updateProject((proj) => ({
        ...proj,
        rooms: proj.rooms.map((room) =>
          room.id === roomId
            ? {
                ...room,
                geometryMm: geometry,
                planRevisionId: revisionId,
                lastUpdated: nowTimeStr(),
              }
            : room
        ),
        planRevisions: [
          ...(proj.planRevisions ?? []),
          {
            id: revisionId,
            number: revisionNumber,
            description,
            changedRoomIds: [roomId],
            createdAt: new Date().toISOString(),
          },
        ],
      }));
      addLog(
        PERSONA_META[persona].shortLabel,
        "planner",
        `Plan revision ${revisionNumber}: ${description}.`,
        "info"
      );
      pushToast("Plan revision saved", `${description} • Revision ${revisionNumber}`, "success");
      return true;
    },
    [isReadOnly, project, updateProject, addLog, persona, pushToast, pushPlanUndoSnapshot]
  );

  const applyFloorLayoutChanges = useCallback(
    (
      floor: number,
      roomUpdates: Array<{
        id: string;
        name: string;
        geometryMm: RoomGeometryMm;
      }>,
      description: string
    ) => {
      if (isReadOnly) {
        pushToast("View Only", "Only an editor can change the floor plan.", "warning");
        return false;
      }

      const updatesById = new Map(roomUpdates.map((room) => [room.id, room]));
      const candidateRooms = project.rooms.map((room) => {
        const update = updatesById.get(room.id);
        return room.floor === floor && update
          ? { ...room, name: update.name, geometryMm: update.geometryMm }
          : room;
      });
      const changedRoomIds = project.rooms
        .filter((room) => {
          const update = updatesById.get(room.id);
          return (
            room.floor === floor &&
            update &&
            (room.name !== update.name ||
              JSON.stringify(room.geometryMm) !==
                JSON.stringify(update.geometryMm))
          );
        })
        .map((room) => room.id);

      if (changedRoomIds.length === 0) return true;
      if (
        !layoutIsValid(
          candidateRooms,
          floor,
          project.footprintW,
          project.footprintD
        )
      ) {
        pushToast(
          "Layout needs a change",
          "Keep rooms inside the floor boundary, separated from one another, with valid doors and windows.",
          "warning"
        );
        return false;
      }

      const revisionId = `plan-${Date.now()}`;
      const revisionNumber = (project.planRevisions?.length ?? 0) + 1;
      pushPlanUndoSnapshot(project.rooms);
      updateProject((proj) => ({
        ...proj,
        rooms: candidateRooms.map((room) =>
          changedRoomIds.includes(room.id)
            ? { ...room, planRevisionId: revisionId, lastUpdated: nowTimeStr() }
            : room
        ),
        planRevisions: [
          ...(proj.planRevisions ?? []),
          {
            id: revisionId,
            number: revisionNumber,
            description,
            changedRoomIds,
            createdAt: new Date().toISOString(),
          },
        ],
      }));
      addLog(
        PERSONA_META[persona].shortLabel,
        "planner",
        `Plan revision ${revisionNumber}: ${description}.`,
        "info"
      );
      pushToast("Layout saved", `${description} • Revision ${revisionNumber}`, "success");
      return true;
    },
    [isReadOnly, project, updateProject, addLog, persona, pushToast, pushPlanUndoSnapshot]
  );

  const undoPlanChange = useCallback(() => {
    if (isReadOnly) {
      pushToast("View Only", "Only an editor can undo plan changes.", "warning");
      return false;
    }

    const stack = planUndoStacksRef.current[scale] ?? [];
    const previousRooms = stack[stack.length - 1];
    if (!previousRooms) {
      pushToast("Nothing to undo", "There are no saved plan changes to undo.", "info");
      return false;
    }

    planUndoStacksRef.current[scale] = stack.slice(0, -1);
    if (!previousRooms.some((room) => room.id === selectedRoomId)) {
      setSelectedRoomId(previousRooms[0]?.id ?? "R-101");
    }
    const revisionId = `plan-${Date.now()}`;
    const revisionNumber = (project.planRevisions?.length ?? 0) + 1;
    const currentRoomIds = new Set(project.rooms.map((room) => room.id));
    const changedRoomIds = Array.from(
      new Set([
        ...project.rooms
          .filter((room) => {
            const previous = previousRooms.find((entry) => entry.id === room.id);
            return (
              !previous ||
              room.name !== previous.name ||
              JSON.stringify(room.geometryMm) !==
                JSON.stringify(previous.geometryMm)
            );
          })
          .map((room) => room.id),
        ...previousRooms
          .filter((room) => !currentRoomIds.has(room.id))
          .map((room) => room.id),
      ])
    );

    updateProject((proj) => ({
      ...proj,
      rooms: previousRooms,
      planRevisions: [
        ...(proj.planRevisions ?? []),
        {
          id: revisionId,
          number: revisionNumber,
          description: "Undid the last floor plan change",
          changedRoomIds,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
    addLog(
      PERSONA_META[persona].shortLabel,
      "planner",
      "Undid the last floor plan change.",
      "info"
    );
    pushToast("Plan change undone", `Revision ${revisionNumber}`, "success");
    return true;
  }, [
    isReadOnly,
    scale,
    project,
    selectedRoomId,
    setSelectedRoomId,
    updateProject,
    addLog,
    persona,
    pushToast,
  ]);

  const renameRoom = useCallback(
    (roomId: string, name: string) => {
      if (isReadOnly) {
        pushToast("View Only", "Only an editor can rename a room.", "warning");
        return;
      }
      const nextName = name.trim();
      const room = project.rooms.find((candidate) => candidate.id === roomId);
      if (!room || !nextName || room.name === nextName) return;
      const revisionId = `plan-${Date.now()}`;
      const revisionNumber = (project.planRevisions?.length ?? 0) + 1;
      pushPlanUndoSnapshot(project.rooms);
      updateProject((proj) => ({
        ...proj,
        rooms: proj.rooms.map((candidate) =>
          candidate.id === roomId
            ? { ...candidate, name: nextName, planRevisionId: revisionId }
            : candidate
        ),
        planRevisions: [
          ...(proj.planRevisions ?? []),
          {
            id: revisionId,
            number: revisionNumber,
            description: `Renamed Room ${room.code} to "${nextName}"`,
            changedRoomIds: [roomId],
            createdAt: new Date().toISOString(),
          },
        ],
      }));
      addLog(
        PERSONA_META[persona].shortLabel,
        "planner",
        `Renamed Room ${room.code} to "${nextName}". Existing evidence remains linked to ${roomId}.`,
        "info"
      );
      pushToast("Room renamed", "Room ID and historical evidence are unchanged.", "success");
    },
    [isReadOnly, project, updateProject, addLog, persona, pushToast, pushPlanUndoSnapshot]
  );

  const splitRoom = useCallback(
    (roomId: string, mode: "split" | "add" = "split") => {
      if (isReadOnly) {
        pushToast("View Only", "Only an editor can split a room.", "warning");
        return false;
      }
      const room = project.rooms.find((candidate) => candidate.id === roomId);
      if (!room || room.geometryMm.widthMm < 5000) {
        pushToast(
          "Room cannot be split",
          "A room needs at least 5,000 mm of width for this split preview.",
          "warning"
        );
        return false;
      }
      const bounds = geometryToBoundsMeters(room.geometryMm);
      const halfWidth = bounds.w / 2;
      const makeSplitGeometry = (splitBounds: typeof bounds) => {
        const geometry = makeRoomGeometryMm(
          splitBounds,
          project.footprintW,
          project.footprintD
        );
        const sourceDoor = room.geometryMm.openings.find(
          (opening) => opening.type === "door"
        );
        if (!sourceDoor) return geometry;
        const wallLength =
          sourceDoor.wall === "north" || sourceDoor.wall === "south"
            ? geometry.widthMm
            : geometry.depthMm;
        const doorWidthMm = Math.min(sourceDoor.widthMm, wallLength - 100);
        return {
          ...geometry,
          openings: [
            ...geometry.openings.filter((opening) => opening.type !== "door"),
            {
              ...sourceDoor,
              offsetMm: Math.round((wallLength - doorWidthMm) / 2),
              widthMm: doorWidthMm,
            },
          ],
        };
      };
      const halfRooms = project.rooms
        .map((candidate) =>
          candidate.id !== roomId
            ? candidate
            : {
                ...candidate,
                geometryMm: makeSplitGeometry(
                  { ...bounds, x: bounds.x - bounds.w / 4, w: halfWidth },
                ),
              }
        );
      const maxNumericId = project.rooms.reduce((max, candidate) => {
        const numeric = Number(candidate.id.replace(/\D/g, ""));
        return Number.isFinite(numeric) ? Math.max(max, numeric) : max;
      }, 0);
      const code = String(maxNumericId + 1).padStart(3, "0");
      const newRoomId = `R-${code}`;
      const newBounds = { ...bounds, x: bounds.x + bounds.w / 4, w: halfWidth };
      const revisionId = `plan-${Date.now()}`;
      const revisionNumber = (project.planRevisions?.length ?? 0) + 1;
      const originalWithRevision = halfRooms.map((candidate) =>
        candidate.id === roomId
          ? {
              ...candidate,
              name: mode === "add" ? room.name : `${room.name} A`,
              planRevisionId: revisionId,
            }
          : candidate
      );
      const newRoom: RoomData = {
        ...room,
        id: newRoomId,
        code,
        name: mode === "add" ? "New Room" : `${room.name} B`,
        geometryMm: makeSplitGeometry(newBounds),
        status: "not_started",
        milestones: room.milestones.map((milestone) => ({
          ...milestone,
          completed: false,
        })),
        activeTrades: [],
        hasClash: false,
        clashDetail: undefined,
        delayDays: 0,
        delayReason: undefined,
        delayCostPkr: 0,
        photoVerified: "pending",
        photoNote: undefined,
        lastUpdated: nowTimeStr(),
        planRevisionId: revisionId,
      };
      const candidateRooms = [...originalWithRevision, newRoom];
      if (
        !layoutIsValid(
          candidateRooms,
          room.floor,
          project.footprintW,
          project.footprintD
        )
      ) {
        pushToast(
          "Split not applied",
          "The split must stay inside the floor boundary and avoid overlaps.",
          "warning"
        );
        return false;
      }
      pushPlanUndoSnapshot(project.rooms);
      updateProject((proj) => ({
        ...proj,
        rooms: candidateRooms,
        planRevisions: [
          ...(proj.planRevisions ?? []),
          {
            id: revisionId,
            number: revisionNumber,
            description:
              mode === "add"
                ? `Added a room by dividing Room ${room.code}; historical evidence stays with ${roomId}`
                : `Split Room ${room.code}; historical evidence stays with ${roomId}`,
            changedRoomIds: [roomId, newRoomId],
            createdAt: new Date().toISOString(),
          },
        ],
      }));
      addLog(
        PERSONA_META[persona].shortLabel,
        "planner",
        mode === "add"
          ? `Added ${newRoomId} by dividing Room ${room.code}. Historical evidence remains on ${roomId}.`
          : `Split Room ${room.code} into ${roomId} and ${newRoomId}. Historical evidence remains on ${roomId}.`,
        "info"
      );
      pushToast(
        mode === "add" ? "Room added" : "Room split saved",
        `Historical evidence stays with ${roomId}; ${newRoomId} starts without evidence.`,
        "success"
      );
      setSelectedRoomId(newRoomId);
      return true;
    },
    [
      isReadOnly,
      project,
      updateProject,
      addLog,
      persona,
      pushToast,
      setSelectedRoomId,
      pushPlanUndoSnapshot,
    ]
  );

  const applyVoiceCommand = useCallback(
    (draft: VoiceCommandDraft) => {
      if (isReadOnly) {
        pushToast("View Only", "Owner cannot push site voice logs.", "warning");
        return;
      }
      if (draft.action === "record_material") {
        const material = draft.material;
        const expectedUnit: MaterialMovement["unit"] | undefined = material
          ?           ({
              cement: "50 kg bags",
              steel: "kg",
              bricks: "bricks",
            } as const)[material]
          : undefined;
        if (
          !material ||
          !draft.quantity ||
          !Number.isFinite(draft.quantity) ||
          !expectedUnit ||
          draft.unit !== expectedUnit ||
          (material !== "steel" && !Number.isInteger(draft.quantity))
        ) {
          pushToast(
            "Voice update not applied",
            "Confirm a positive quantity, material, and matching unit.",
            "warning"
          );
          return;
        }
        const movementType = draft.materialMovementType ?? "issued";
        const signedQuantity =
          movementType === "delivery"
            ? Math.abs(draft.quantity)
            : movementType === "issued"
              ? -Math.abs(draft.quantity)
              : draft.quantity;
        const balance =
          material === "cement"
            ? project.siteStore.cementBagsLeft
            : material === "steel"
              ? project.siteStore.steelTonnesLeft * 1000
              : project.siteStore.bricksLeft;
        if (balance + signedQuantity < 0) {
          pushToast(
            "Voice update not applied",
            `${material} issue exceeds the available stock.`,
            "warning"
          );
          return;
        }
        const movement: MaterialMovement = {
          id: `material-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          material,
          type: movementType,
          quantity: signedQuantity,
          unit: expectedUnit,
          note: `Voice confirmed: ${draft.taskLabel}`,
          occurredAt: new Date().toISOString(),
        };
        updateProject((proj) => {
          const siteStore = { ...proj.siteStore };
          if (material === "cement") {
            siteStore.cementBagsLeft += signedQuantity;
            if (movementType === "issued") {
              siteStore.cementUsedToday += Math.abs(draft.quantity ?? 0);
            }
          } else if (material === "steel") {
            siteStore.steelTonnesLeft += signedQuantity / 1000;
          } else {
            siteStore.bricksLeft += signedQuantity;
          }
          return {
            ...proj,
            siteStore,
            materialMovements: [...(proj.materialMovements ?? []), movement],
          };
        });
        addLog(
          "Voice Update",
          "store",
          `${draft.reason} — ${movement.note}.`,
          "info"
        );
        pushToast("Material movement recorded", draft.reason, "success");
        return;
      }
      updateProject((proj) => {
        const nextRooms = proj.rooms.map((r) => {
          if (r.id !== draft.targetRoomId) return r;
          if (draft.action === "report_delay") {
            return {
              ...r,
              delayDays: r.delayDays + (draft.delayDays || 3),
              delayReason: draft.reason,
              delayCostPkr: r.delayCostPkr + draft.costImpactPkr,
              lastUpdated: nowTimeStr(),
            };
          }
          if (draft.action === "complete_milestone") {
            const nextMilestones = r.milestones.map((m) =>
              m.key === (draft.milestoneKey || "tiling")
                ? { ...m, completed: true }
                : m
            );
            return {
              ...r,
              milestones: nextMilestones,
              delayDays: 0,
              delayReason: undefined,
              hasClash: false,
              photoVerified: "verified" as const,
              photoNote: "Voice update confirmed",
              lastUpdated: nowTimeStr(),
            };
          }
          return {
            ...r,
            hasClash: true,
            clashDetail: draft.reason,
            delayCostPkr: r.delayCostPkr + draft.costImpactPkr,
            lastUpdated: nowTimeStr(),
          };
        });

        let nextDefects = proj.defects;
        if (draft.action === "flag_defect") {
          const newDefect: DefectPin = {
            id: `DEF-V-${Date.now()}`,
            roomId: draft.targetRoomId,
            floor: draft.targetFloor,
            title: "Seepage & Crack Reported",
            category: "Seepage",
            severity: "high",
            confidence: 0.92,
            repairCostPkr: draft.costImpactPkr,
            description: draft.reason,
            bbox: { x: 24, y: 26, w: 48, h: 38 },
            pos3d: { x: 3.6, yOffset: 1.9, z: 4.1 },
            resolved: false,
          };
          nextDefects = [newDefect, ...proj.defects];
        }

        return { ...proj, rooms: nextRooms, defects: nextDefects };
      });

      setSelectedRoomId(draft.targetRoomId);
      setSelectedFloor(draft.targetFloor);

      addLog(
        "Voice Update",
        "voice",
        `${draft.targetRoomId}: ${draft.reason}${
          draft.costImpactPkr > 0
            ? ` (+PKR ${draft.costImpactPkr.toLocaleString()})`
            : ""
        }`,
        draft.action === "complete_milestone" ? "success" : "warning"
      );
      pushToast(
        `${draft.targetRoomId.replace("R-", "Room ")} Updated Live`,
        draft.reason,
        draft.action === "complete_milestone" ? "success" : "warning"
      );
    },
    [
      isReadOnly,
      project.siteStore.bricksLeft,
      project.siteStore.cementBagsLeft,
      project.siteStore.steelTonnesLeft,
      updateProject,
      addLog,
      pushToast,
    ]
  );

  const submitEvidence = useCallback(
    (input: {
      roomId: string;
      milestoneKey: MilestoneKey;
      fileName: string;
      previewDataUrl?: string;
      quantity?: number;
      unit?: string;
    }) => {
      if (isReadOnly) {
        pushToast("View Only", "The current role cannot submit site evidence.", "warning");
        return false;
      }
      const room = project.rooms.find((candidate) => candidate.id === input.roomId);
      const milestone = room?.milestones.find(
        (candidate) => candidate.key === input.milestoneKey
      );
      if (!room || !milestone || !input.fileName.trim()) {
        pushToast("Evidence not submitted", "Choose a room, task, and photo file.", "warning");
        return false;
      }
      const superseded = (project.evidenceSubmissions ?? [])
        .filter(
          (submission) =>
            submission.roomId === room.id &&
            submission.milestoneKey === milestone.key
        )
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];
      const evidence: EvidenceSubmission = {
        id: `evidence-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        roomId: room.id,
        floor: room.floor,
        milestoneKey: milestone.key,
        milestoneLabel: milestone.label,
        quantity: input.quantity,
        unit: input.unit,
        fileName: input.fileName,
        previewDataUrl: input.previewDataUrl,
        submittedAt: new Date().toISOString(),
        submittedBy: PERSONA_META[persona].shortLabel,
        planRevisionId: room.planRevisionId,
        supersedesId:
          superseded?.status === "Returned for re-photo" ? superseded.id : undefined,
        status: "Awaiting review",
        reviewHistory: [],
      };
      updateProject((proj) => ({
        ...proj,
        evidenceSubmissions: [...(proj.evidenceSubmissions ?? []), evidence],
        rooms: proj.rooms.map((candidate) =>
          candidate.id === room.id
            ? {
                ...candidate,
                photoVerified: "pending",
                photoNote: `${milestone.label} photo submitted for review`,
                lastUpdated: nowTimeStr(),
              }
            : candidate
        ),
        paymentStages: proj.paymentStages.map((stage) =>
          !stage.paid && stage.linkedRoomIds?.includes(room.id)
            ? { ...stage, evidenceSubmitted: true }
            : stage
        ),
      }));
      setSelectedRoomId(room.id);
      setSelectedFloor(room.floor);
      addLog(
        PERSONA_META[persona].shortLabel,
        "photo",
        `Submitted ${milestone.label} evidence for Room ${room.code}; awaiting review.`,
        "info"
      );
      pushToast(
        "Evidence submitted",
        `${milestone.label} for Room ${room.code} is awaiting review.`,
        "success"
      );
      return true;
    },
    [isReadOnly, project, persona, updateProject, addLog, pushToast]
  );

  const reviewEvidence = useCallback(
    (
      evidenceId: string,
      action: "request_rephoto" | "accept",
      reason?: string
    ) => {
      if (persona !== "pm" && persona !== "auditor") {
        pushToast("Review not allowed", "A manager or QA reviewer must review evidence.", "warning");
        return;
      }
      const target = project.evidenceSubmissions?.find(
        (submission) => submission.id === evidenceId
      );
      if (!target || target.status !== "Awaiting review") return;
      const reviewReason =
        action === "request_rephoto"
          ? reason?.trim() || "Photo is unclear; submit a new photo showing the claimed task."
          : undefined;
      const reviewedAt = new Date().toISOString();
      const updatedEvidence = (project.evidenceSubmissions ?? []).map((submission) =>
        submission.id === evidenceId
          ? {
              ...submission,
              status:
                action === "accept"
                  ? ("Evidence accepted" as const)
                  : ("Returned for re-photo" as const),
              reviewHistory: [
                ...submission.reviewHistory,
                {
                  action,
                  actor: PERSONA_META[persona].shortLabel,
                  at: reviewedAt,
                  reason: reviewReason,
                },
              ],
            }
          : submission
      );
      const latestByMilestone = new Map<string, EvidenceSubmission>();
      updatedEvidence
        .filter((submission) => submission.roomId === target.roomId)
        .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt))
        .forEach((submission) =>
          latestByMilestone.set(submission.milestoneKey, submission)
        );
      const hasPendingRoomEvidence = Array.from(latestByMilestone.values()).some(
        (submission) =>
          submission.status === "Awaiting review" ||
          submission.status === "Returned for re-photo"
      );
      updateProject((proj) => ({
        ...proj,
        evidenceSubmissions: updatedEvidence,
        rooms: proj.rooms.map((room) =>
          room.id === target.roomId
            ? {
                ...room,
                photoVerified:
                  action === "accept" && !hasPendingRoomEvidence
                    ? "verified"
                    : "pending",
                photoNote:
                  action === "accept"
                    ? `${target.milestoneLabel} evidence accepted`
                    : reviewReason,
                milestones:
                  action === "accept"
                    ? room.milestones.map((milestone) =>
                        milestone.key === target.milestoneKey
                          ? { ...milestone, completed: true }
                          : milestone
                      )
                    : room.milestones,
                lastUpdated: nowTimeStr(),
              }
            : room
        ),
      }));
      addLog(
        PERSONA_META[persona].shortLabel,
        "photo",
        action === "accept"
          ? `Accepted ${target.milestoneLabel} evidence for Room ${target.roomId.replace("R-", "")}.`
          : `Requested a new ${target.milestoneLabel} photo for Room ${target.roomId.replace("R-", "")}: ${reviewReason}`,
        action === "accept" ? "success" : "warning"
      );
      pushToast(
        action === "accept" ? "Evidence accepted" : "New photo requested",
        action === "accept" ? "Task completion was recorded." : reviewReason,
        action === "accept" ? "success" : "warning"
      );
    },
    [persona, project.evidenceSubmissions, updateProject, addLog, pushToast]
  );

  const toggleDefectResolved = useCallback(
    (defectId: string) => {
      if (isReadOnly) {
        pushToast("View Only", "Inspector or Manager needed to close defects.", "warning");
        return;
      }
      let resolvedTitle = "";
      let nowResolved = false;
      updateProject((proj) => ({
        ...proj,
        defects: proj.defects.map((d) => {
          if (d.id !== defectId) return d;
          resolvedTitle = d.title;
          nowResolved = !d.resolved;
          return { ...d, resolved: nowResolved };
        }),
      }));
      if (resolvedTitle) {
        addLog(
          "Inspector (QA)",
          "seismic",
          `${resolvedTitle} marked ${nowResolved ? "Fixed" : "Open"}.`,
          nowResolved ? "success" : "warning"
        );
      }
    },
    [isReadOnly, updateProject, addLog, pushToast]
  );

  // Money & Site Store Actions
  const updateMaterialRate = useCallback(
    (key: MaterialRateItem["key"], newRate: number) => {
      if (isReadOnly) return;
      updateProject((proj) => ({
        ...proj,
        materialEstimates: proj.materialEstimates.map((m) =>
          m.key === key ? { ...m, unitRatePkr: Math.max(0, newRate) } : m
        ),
      }));
    },
    [isReadOnly, updateProject]
  );

  const adjustWorkersToday = useCallback(
    (delta: number) => {
      if (isReadOnly) return;
      let count = 0;
      updateProject((proj) => {
        count = Math.max(0, proj.siteStore.workersToday + delta);
        return {
          ...proj,
          siteStore: { ...proj.siteStore, workersToday: count },
        };
      });
      addLog(
        "Attendance",
        "store",
        `Workers on site today updated to ${count}.`,
        "info"
      );
    },
    [isReadOnly, updateProject, addLog]
  );

  const recordMaterialMovement = useCallback(
    (movement: Omit<MaterialMovement, "id" | "occurredAt">) => {
      if (isReadOnly) {
        pushToast("View Only", "The current role cannot update material movements.", "warning");
        return;
      }
      if (!Number.isFinite(movement.quantity) || movement.quantity === 0) {
        pushToast("Movement not saved", "Enter a non-zero material quantity.", "warning");
        return;
      }
      const expectedUnit = ({
        cement: "50 kg bags",
        steel: "kg",
        bricks: "bricks",
      } as const)[movement.material];
      if (
        movement.unit !== expectedUnit ||
        (movement.material !== "steel" && !Number.isInteger(movement.quantity))
      ) {
        pushToast(
          "Movement not saved",
          `Use ${expectedUnit} and whole units for ${movement.material}.`,
          "warning"
        );
        return;
      }
      const signedQuantity =
        movement.type === "delivery"
          ? Math.abs(movement.quantity)
          : movement.type === "issued"
            ? -Math.abs(movement.quantity)
            : movement.quantity;
      const currentBalance =
        movement.material === "cement"
          ? project.siteStore.cementBagsLeft
          : movement.material === "steel"
            ? project.siteStore.steelTonnesLeft * 1000
            : project.siteStore.bricksLeft;
      if (currentBalance + signedQuantity < 0) {
        pushToast(
          "Movement not saved",
          `${movement.material} issue exceeds the available stock.`,
          "warning"
        );
        return;
      }
      updateProject((proj) => {
        const nextStore = { ...proj.siteStore };
        if (movement.material === "cement") {
          const nextBags = nextStore.cementBagsLeft + signedQuantity;
          nextStore.cementBagsLeft = nextBags;
          if (movement.type === "issued") {
            nextStore.cementUsedToday += Math.abs(movement.quantity);
          }
        } else if (movement.material === "steel") {
          const nextKg = nextStore.steelTonnesLeft * 1000 + signedQuantity;
          nextStore.steelTonnesLeft = nextKg / 1000;
        } else {
          const nextBricks = nextStore.bricksLeft + signedQuantity;
          nextStore.bricksLeft = nextBricks;
        }
        return {
          ...proj,
          siteStore: nextStore,
          materialMovements: [
            ...(proj.materialMovements ?? []),
            {
              ...movement,
              quantity: signedQuantity,
              id: `material-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              occurredAt: new Date().toISOString(),
            },
          ],
        };
      });
      addLog(
        PERSONA_META[persona].shortLabel,
        "store",
        `${movement.type} ${Math.abs(movement.quantity).toLocaleString()} ${movement.unit} ${movement.material}${movement.note ? ` — ${movement.note}` : ""}.`,
        "info"
      );
      pushToast("Material movement recorded", `${movement.material} balance updated.`, "success");
    },
    [
      isReadOnly,
      project.siteStore.bricksLeft,
      project.siteStore.cementBagsLeft,
      project.siteStore.steelTonnesLeft,
      updateProject,
      persona,
      addLog,
      pushToast,
    ]
  );

  const approveInstallment = useCallback(
    (stageId: string) => {
      if (persona !== "pm") {
        pushToast("Approval not allowed", "A manager must approve the installment.", "warning");
        return;
      }
      const target = project.paymentStages.find((p) => p.id === stageId);
      if (!target) return;
      const assessment = assessInstallment(project, target);
      if (assessment.status !== "Eligible for approval") {
        pushToast(
          `Installment ${assessment.status.toLowerCase()}`,
          assessment.reason,
          "warning"
        );
        return;
      }
      const withheld = Math.round(
        target.amountPkr * Math.max(0, target.retentionPct) / 100
      );
      updateProject((proj) => ({
        ...proj,
        retentionWithheldPkr: (proj.retentionWithheldPkr ?? 0) + withheld,
        retentionHoldPkr: proj.retentionHoldPkr + withheld,
        retentionMovements: [
          ...(proj.retentionMovements ?? []),
          {
            id: `ret-withheld-${Date.now()}`,
            type: "withheld" as const,
            amountPkr: withheld,
            stageId,
            reference: `Retention withheld for ${target.stageName}`,
            occurredAt: new Date().toISOString(),
            recordedBy: PERSONA_META[persona].shortLabel,
          },
        ],
        paymentStages: proj.paymentStages.map((p) =>
          p.id === stageId
            ? {
                ...p,
                approvedAt: new Date().toISOString(),
                approvedGrossPkr: p.amountPkr,
                retentionWithheldPkr: withheld,
              }
            : p
        ),
      }));
      addLog(
        PERSONA_META[persona].shortLabel,
        "money",
        `Approved ${target.stageName} installment: PKR ${target.amountPkr.toLocaleString()} gross; PKR ${withheld.toLocaleString()} retained.`,
        "success"
      );
      pushToast(
        `${target.stageName} approved`,
        `PKR ${(target.amountPkr - withheld).toLocaleString()} net is ready for transfer.`,
        "success"
      );
    },
    [persona, project, updateProject, addLog, pushToast]
  );

  const releaseRetention = useCallback(
    (reference: string) => {
      if (persona !== "pm") {
        pushToast("Release not allowed", "A manager must record retention release.", "warning");
        return false;
      }
      const cleanReference = reference.trim();
      const allStagesPaid = project.paymentStages.every(
        (stage) => assessInstallment(project, stage).status === "Paid"
      );
      if (!allStagesPaid || project.retentionHoldPkr <= 0 || !cleanReference) {
        pushToast(
          "Retention not released",
          "All installments must be paid and a release reference is required.",
          "warning"
        );
        return false;
      }
      const amountPkr = project.retentionHoldPkr;
      updateProject((proj) => ({
        ...proj,
        retentionHoldPkr: 0,
        retentionReleasedPkr: (proj.retentionReleasedPkr ?? 0) + amountPkr,
        retentionMovements: [
          ...(proj.retentionMovements ?? []),
          {
            id: `ret-released-${Date.now()}`,
            type: "released" as const,
            amountPkr,
            reference: cleanReference,
            occurredAt: new Date().toISOString(),
            recordedBy: PERSONA_META[persona].shortLabel,
          },
        ],
      }));
      addLog(
        PERSONA_META[persona].shortLabel,
        "money",
        `Released PKR ${amountPkr.toLocaleString()} retention (${cleanReference}).`,
        "success"
      );
      pushToast("Retention released", `PKR ${amountPkr.toLocaleString()}`, "success");
      return true;
    },
    [persona, project, updateProject, addLog, pushToast]
  );

  const recordApprovedVariation = useCallback(
    (description: string, amountPkr: number, reference: string) => {
      if (persona !== "pm") {
        pushToast("Variation not recorded", "A manager must record an approved variation.", "warning");
        return false;
      }
      const cleanDescription = description.trim();
      const cleanReference = reference.trim();
      if (
        !cleanDescription ||
        !cleanReference ||
        !Number.isInteger(amountPkr) ||
        amountPkr <= 0
      ) {
        pushToast(
          "Variation not recorded",
          "Enter a description, positive whole-PKR amount, and approval reference.",
          "warning"
        );
        return false;
      }
      const variation: ApprovedVariation = {
        id: `variation-${Date.now()}`,
        description: cleanDescription,
        amountPkr,
        approvedAt: new Date().toISOString(),
        reference: cleanReference,
        approvedBy: PERSONA_META[persona].shortLabel,
      };
      updateProject((proj) => ({
        ...proj,
        approvedVariations: [...(proj.approvedVariations ?? []), variation],
      }));
      addLog(
        PERSONA_META[persona].shortLabel,
        "money",
        `Recorded approved variation ${cleanDescription}: PKR ${amountPkr.toLocaleString()} (${cleanReference}).`,
        "info"
      );
      pushToast("Approved variation recorded", `${cleanDescription} • PKR ${amountPkr.toLocaleString()}`, "success");
      return true;
    },
    [persona, updateProject, addLog, pushToast]
  );

  const recordPaymentTransfer = useCallback(
    (stageId: string, amountPkr: number, reference: string) => {
      if (persona !== "pm") {
        pushToast("Transfer not allowed", "A manager/finance role must record transfers.", "warning");
        return false;
      }
      const stage = project.paymentStages.find((candidate) => candidate.id === stageId);
      const transferReference = reference.trim();
      if (
        !stage ||
        !transferReference ||
        !Number.isInteger(amountPkr) ||
        amountPkr <= 0
      ) {
        pushToast("Transfer not saved", "Enter a positive amount and transfer reference.", "warning");
        return false;
      }
      const assessment = assessInstallment(project, stage);
      const outstanding = assessment.netPayablePkr - assessment.transferredPkr;
      if (
        assessment.status !== "Approved · awaiting payment" ||
        amountPkr > outstanding
      ) {
        pushToast(
          "Transfer not saved",
          assessment.status !== "Approved · awaiting payment"
            ? `Installment status is ${assessment.status}.`
            : `Transfer cannot exceed the remaining ${outstanding.toLocaleString()} PKR.`,
          "warning"
        );
        return false;
      }
      const transfer = {
        id: `transfer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        stageId,
        amountPkr: Math.round(amountPkr),
        reference: transferReference,
        recordedAt: new Date().toISOString(),
        recordedBy: PERSONA_META[persona].shortLabel,
      };
      const reachesPaid = assessment.transferredPkr + transfer.amountPkr >= assessment.netPayablePkr;
      updateProject((proj) => ({
        ...proj,
        paymentTransfers: [...(proj.paymentTransfers ?? []), transfer],
        paymentStages: proj.paymentStages.map((candidate) =>
          candidate.id === stageId
            ? { ...candidate, paid: reachesPaid }
            : candidate
        ),
      }));
      addLog(
        PERSONA_META[persona].shortLabel,
        "money",
        `Recorded PKR ${transfer.amountPkr.toLocaleString()} transfer for ${stage.stageName} (${transferReference}).`,
        reachesPaid ? "success" : "info"
      );
      pushToast(
        reachesPaid ? `${stage.stageName} paid` : "Partial transfer recorded",
        `${transfer.amountPkr.toLocaleString()} PKR • ${transferReference}`,
        reachesPaid ? "success" : "info"
      );
      return true;
    },
    [persona, project, updateProject, addLog, pushToast]
  );

  const handleLogAction = useCallback(
    (logId: string) => {
      const logItem = logs.find((l) => l.id === logId);
      if (!logItem) return;
      if (logItem.actionType === "fix_room" && logItem.actionTarget) {
        resolveRoomClash(logItem.actionTarget);
      } else if (logItem.actionType === "approve_payment") {
        const target = logItem.actionTarget
          ? project.paymentStages.find((stage) => stage.id === logItem.actionTarget)
          : project.paymentStages.find(
              (stage) =>
                assessInstallment(project, stage).status === "Eligible for approval"
            );
        if (target) approveInstallment(target.id);
      } else if (logItem.actionType === "stop_payment") {
        pushToast(
          "Payment Kept Stopped",
          "Contractor Finishing bill remains locked.",
          "danger"
        );
      }
      setLogs((prev) =>
        prev.map((l) => (l.id === logId ? { ...l, actionHandled: true } : l))
      );
    },
    [logs, resolveRoomClash, project, approveInstallment, pushToast]
  );

  // Computed KPIs
  const hasCustomProject = Object.values(projects).some((p) =>
    p.scale.startsWith("custom-")
  );
  const isSampleProject =
    project.scale === "simple" || project.scale === "plaza";

  const {
    overallProgress,
    approvedProgressPct,
    floorProgressMap,
    activeClashesCount,
    openProblemsCount,
    issuesBlockingInstallmentCount,
    evidenceStats,
    maxDelayDays,
    healthScore,
    estimatedDelayCostPkr,
    unresolvedHighDefects,
    photoMismatchRooms,
    finishingPaymentLocked,
    photoVerifiedPct,
    onTimeScorePct,
    projectedFinalCostPkr,
    budgetEstimatePkr,
    actualSpendRecorded,
    actualSpendToDatePkr,
    forecastOverrunPkr,
    liveCostPerSqFt,
    nextPaymentStage,
    installmentVerdict,
  } = useMemo(() => {
    const rooms = project.rooms;
    const latestEvidenceByKey = new Map<string, EvidenceSubmission>();
    (project.evidenceSubmissions ?? [])
      .slice()
      .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt))
      .forEach((submission) =>
        latestEvidenceByKey.set(
          `${submission.roomId}:${submission.milestoneKey}`,
          submission
        )
      );
    const latestEvidenceSubmissions = Array.from(latestEvidenceByKey.values());
    const progressDenominator = rooms.reduce(
      (sum, room) =>
        sum +
        room.milestones.reduce((roomSum, milestone) => roomSum + milestone.weight, 0),
      0
    );
    const reportedWeight = rooms.reduce(
      (sum, room) =>
        sum +
        room.milestones.reduce(
          (roomSum, milestone) =>
            roomSum + (milestone.completed ? milestone.weight : 0),
          0
        ),
      0
    );
    const approvedWeight = rooms.reduce(
      (sum, room) => {
        return (
          sum +
          room.milestones.reduce((roomSum, milestone) => {
            if (!milestone.completed) return roomSum;
            const latest = latestEvidenceByKey.get(
              `${room.id}:${milestone.key}`
            );
            const approved = latest?.status === "Evidence accepted";
            return roomSum + (approved ? milestone.weight : 0);
          }, 0)
        );
      },
      0
    );
    const overallProgressVal = progressDenominator
      ? Math.round((reportedWeight / progressDenominator) * 100)
      : 0;
    const approvedProgressVal = progressDenominator
      ? Math.round((approvedWeight / progressDenominator) * 100)
      : 0;

    const floorMap: Record<number, number> = {};
    for (let f = 1; f <= project.totalFloors; f++) {
      const fRooms = rooms.filter((r) => r.floor === f);
      const sum = fRooms.reduce((acc, r) => acc + computeRoomProgress(r), 0);
      floorMap[f] = fRooms.length ? Math.round(sum / fRooms.length) : 0;
    }

    const clashes = rooms.filter(
      (r) => r.hasClash || r.photoVerified === "mismatch"
    ).length;
    const mismatchRooms = rooms.filter((r) => r.photoVerified === "mismatch");
    const unresolved = project.defects.filter((d) => !d.resolved);
    const highDefects = unresolved.filter((d) => d.severity === "high");
    const maxDelay = rooms.reduce((m, r) => Math.max(m, r.delayDays), 0);
    const openProblems = clashes + unresolved.length;

    let score = 100;
    for (const d of unresolved) {
      score -= d.severity === "high" ? 7 : d.severity === "medium" ? 4 : 2;
    }
    score -= clashes * 3;
    score -= mismatchRooms.length * 10;
    const clampedScore = Math.max(0, Math.min(100, score));

    const delaySum = rooms.reduce((acc, r) => acc + r.delayCostPkr, 0);
    const repairSum = unresolved.reduce((acc, d) => acc + d.repairCostPkr, 0);
    const totalExposure = delaySum + repairSum;

    const stageOverrun = project.stageSpend.reduce(
      (acc, st) => (st.actualPkr > st.plannedPkr ? acc + (st.actualPkr - st.plannedPkr) : acc),
      0
    );
    const actualByStage = project.stageSpend.reduce((sum, stage) => sum + stage.actualPkr, 0);
    const actualSpendRecorded = project.spentToDatePkr > 0 || actualByStage > 0;
    const plannedTotal = project.stageSpend.reduce(
      (sum, stage) => sum + stage.plannedPkr,
      0
    );
    const budgetEstimate =
      project.packageEstimatePkr ??
      (plannedTotal > 0 ? plannedTotal : project.totalBudgetPkr);
    const actualSpend = Math.max(project.spentToDatePkr, actualByStage);
    const approvedVariations = (project.approvedVariations ?? []).reduce(
      (sum, variation) => sum + variation.amountPkr,
      0
    );
    const forecastOverrun = Math.max(0, approvedVariations + totalExposure + stageOverrun);
    const projectedFinal =
      (actualSpendRecorded ? Math.max(budgetEstimate, actualSpend) : budgetEstimate) +
      approvedVariations +
      totalExposure +
      stageOverrun;
    const coveredSqFt =
      project.specs?.totalCoveredSqFt ??
      (project.scale === "simple" ? 3710 : 16560);
    const costPerSqFt = Math.round(projectedFinal / Math.max(1, coveredSqFt));

    const startedRooms = rooms.filter((r) => computeRoomProgress(r) > 0);
    const verifiedStarted = startedRooms.filter(
      (room) => {
        const completedMilestones = room.milestones.filter(
          (milestone) => milestone.completed
        );
        return (
          completedMilestones.length > 0 &&
          completedMilestones.every(
            (milestone) =>
              latestEvidenceByKey.get(`${room.id}:${milestone.key}`)?.status ===
              "Evidence accepted"
          )
        );
      }
    ).length;
    const verifiedPct = startedRooms.length
      ? Math.round((verifiedStarted / startedRooms.length) * 100)
      : 100;

    const troubledRooms = rooms.filter(
      (r) => r.delayDays > 0 || r.hasClash || r.photoVerified === "mismatch"
    ).length;
    const onTimePct = rooms.length
      ? Math.round(((rooms.length - troubledRooms) / rooms.length) * 100)
      : 100;

    const nextStageRaw =
      project.paymentStages.find(
        (stage) => assessInstallment(project, stage).status !== "Paid"
      ) ?? null;
    const nextAssessment = nextStageRaw
      ? assessInstallment(project, nextStageRaw)
      : null;
    const linkedIds = nextStageRaw?.linkedRoomIds ?? [];
    const blockingCount = nextAssessment?.blockingCount ?? 0;
    const paymentLocked = !!nextAssessment && nextAssessment.status !== "Eligible for approval";
    const nextStage = nextStageRaw
      ? {
          id: nextStageRaw.id,
          stageName: nextStageRaw.stageName,
          amountPkr: nextAssessment?.netPayablePkr ?? nextStageRaw.amountPkr,
          locked: paymentLocked,
          holdReasonCount: blockingCount,
          eligibilityStatus: nextAssessment?.status ?? "Paid",
          statusReason: nextAssessment?.reason ?? "All stages paid",
          linkedRoomIds: linkedIds,
        }
      : null;

    const reasons = nextAssessment ? [nextAssessment.reason] : [];
    const status: "safe" | "hold" | "caution" =
      nextAssessment?.status === "On hold"
        ? "hold"
        : nextAssessment &&
            nextAssessment.status !== "Eligible for approval" &&
            nextAssessment.status !== "Approved · awaiting payment" &&
            nextAssessment.status !== "Paid"
          ? "caution"
          : "safe";
    const headline = nextStageRaw
      ? `${nextStageRaw.stageName}: ${nextAssessment?.status}`
      : "All installments paid";

    return {
      overallProgress: overallProgressVal,
      approvedProgressPct: approvedProgressVal,
      floorProgressMap: floorMap,
      activeClashesCount: clashes,
      openProblemsCount: openProblems,
      issuesBlockingInstallmentCount: blockingCount,
      evidenceStats: {
        submittedCount: latestEvidenceSubmissions.length,
        awaitingReviewCount: latestEvidenceSubmissions.filter(
          (submission) => submission.status === "Awaiting review"
        ).length,
        needsNewPhotoCount: latestEvidenceSubmissions.filter(
          (submission) => submission.status === "Returned for re-photo"
        ).length,
      },
      maxDelayDays: maxDelay,
      healthScore: clampedScore,
      estimatedDelayCostPkr: totalExposure,
      unresolvedHighDefects: highDefects,
      photoMismatchRooms: mismatchRooms,
      finishingPaymentLocked: paymentLocked,
      photoVerifiedPct: verifiedPct,
      onTimeScorePct: onTimePct,
      projectedFinalCostPkr: projectedFinal,
      budgetEstimatePkr: budgetEstimate,
      actualSpendRecorded,
      actualSpendToDatePkr: actualSpend,
      forecastOverrunPkr: forecastOverrun,
      liveCostPerSqFt: costPerSqFt,
      nextPaymentStage: nextStage,
      installmentVerdict: { status, headline, reasons },
    };
  }, [project]);

  const sendCopilotPrompt = useCallback(
    (rawPrompt: string) => {
      const prompt = rawPrompt.trim();
      if (!prompt) return;
      const userMsg: CopilotMessage = {
        id: `cp-u-${Date.now()}`,
        role: "user",
        text: prompt,
        timestamp: nowTimeStr(),
      };

      const lower = prompt.toLowerCase();
      let reply: CopilotMessage;

      if (
        lower.includes("crack") ||
        lower.includes("seepage") ||
        lower.includes("floor 2") ||
        lower.includes("flaw")
      ) {
        setActiveView("twin3d");
        setWalkModeState(false);
        setLens("heatmap");
        focusFloorIn3D(2);
        const f2Defects = project.defects.filter(
          (d) => d.floor === 2 && !d.resolved
        );
        const summary = f2Defects.length
          ? f2Defects
              .map(
                (d) =>
                  `• ${d.title} (${d.roomId.replace("R-", "Room ")}) — Est. Repair PKR ${d.repairCostPkr.toLocaleString()}`
              )
              .join("\n")
          : "No open cracks or seepage on Floor 2.";
        reply = {
          id: `cp-a-${Date.now()}`,
          role: "assistant",
          timestamp: nowTimeStr(),
          text: `Opened 3D Building on Floor 2 with "Find Cracks & Seepage" mode.\n\nIssues Found:\n${summary}`,
        };
      } else if (
        lower.includes("earthquake") ||
        lower.includes("islamabad") ||
        lower.includes("quetta") ||
        lower.includes("zalzala") ||
        lower.includes("test")
      ) {
        setActiveView("twin3d");
        setWalkModeState(false);
        setLens("seismic");
        setSeismicRunning(true);
        reply = {
          id: `cp-a-${Date.now()}`,
          role: "assistant",
          timestamp: nowTimeStr(),
          text: "Opened the visual-only shaking preview in 3D. It does not calculate site shaking values, structural response, or safety.",
        };
      } else if (
        lower.includes("fix") ||
        lower.includes("delay") ||
        lower.includes("recover") ||
        lower.includes("204")
      ) {
        reply = {
          id: `cp-a-${Date.now()}`,
          role: "assistant",
          timestamp: nowTimeStr(),
          text: "Here are 2 fast ways to catch up on the 3-day delay. Tap one to apply it live:",
          recoveryOptions: [
            {
              id: "opt-night",
              label: "Add evening shift for 2 days (Catch up all 3 days)",
              daysRecovered: 3,
              costPkr: 19500,
            },
            {
              id: "opt-move",
              label: "Move 2 workers from Room 203 (Catch up 2 days)",
              daysRecovered: 2,
              costPkr: 12000,
            },
          ],
          recoveryApplied: false,
        };
      } else if (
        lower.includes("pay") ||
        lower.includes("contractor") ||
        lower.includes("thekedar") ||
        lower.includes("money")
      ) {
        const yesNo =
          installmentVerdict.status === "safe"
            ? "YES — Safe to Pay"
            : "NO — Stop Payment";
        const reasonsStr = installmentVerdict.reasons.length
          ? installmentVerdict.reasons.map((r) => `• ${r}`).join("\n")
          : "• All photo checks passed and no serious cracks remain.";
        reply = {
          id: `cp-a-${Date.now()}`,
          role: "assistant",
          timestamp: nowTimeStr(),
          text: `${yesNo}\n\nBuilding Health: ${healthScore} / 100\n\nReasons:\n${reasonsStr}`,
        };
      } else {
        reply = {
          id: `cp-a-${Date.now()}`,
          role: "assistant",
          timestamp: nowTimeStr(),
          text: `Live Status (${project.name}):\n• Work Done: ${overallProgress}%\n• Health Score: ${healthScore}/100\n• Cement Left: ${project.siteStore.cementBagsLeft} bags\n• Workers Today: ${project.siteStore.workersToday}\n\nTry tapping one of the 4 quick buttons above!`,
        };
      }

      setCopilotMessages((prev) => [...prev, userMsg, reply]);
    },
    [
      project,
      focusFloorIn3D,
      installmentVerdict,
      healthScore,
      overallProgress,
    ]
  );

  const applyRecoveryOption = useCallback(
    (messageId: string, optionId: string) => {
      if (isReadOnly) {
        pushToast("View Only", "Switch to Manager to apply fix.", "warning");
        return;
      }
      const msg = copilotMessages.find((m) => m.id === messageId);
      const opt = msg?.recoveryOptions?.find((o) => o.id === optionId);
      if (!opt) return;

      updateProject((proj) => ({
        ...proj,
        rooms: proj.rooms.map((r) => {
          if (r.id !== "R-204" && r.id !== "R-202") return r;
          return {
            ...r,
            delayDays: 0,
            delayReason: undefined,
            hasClash: false,
            clashDetail: undefined,
            activeTrades: [r.activeTrades[0] || "Plaster Team"],
            delayCostPkr: r.id === "R-204" ? opt.costPkr : 0,
            lastUpdated: nowTimeStr(),
          };
        }),
      }));

      setCopilotMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, recoveryApplied: true } : m
        )
      );

      addLog(
        "Smart Helper",
        "copilot",
        `Applied fix "${opt.label}" — recovered ${opt.daysRecovered} days (PKR ${opt.costPkr.toLocaleString()}).`,
        "success"
      );
      pushToast(
        "Delay Fixed!",
        `Caught up ${opt.daysRecovered} days for PKR ${opt.costPkr.toLocaleString()}.`,
        "success"
      );
    },
    [isReadOnly, copilotMessages, updateProject, addLog, pushToast]
  );

  const selectedRoom = useMemo(
    () => project.rooms.find((r) => r.id === selectedRoomId) || project.rooms[0],
    [project.rooms, selectedRoomId]
  );

  const projectList = useMemo(() => Object.values(projects), [projects]);

  const value: BuildOpsContextValue = {
    scale,
    setScale,
    projectList,
    addCustomBuilding,
    customBuilderOpen,
    setCustomBuilderOpen,
    persona,
    setPersona,
    isReadOnly,
    lang,
    setLang,
    theme,
    setTheme,
    toggleTheme,
    activeView,
    setActiveView,
    project,
    selectedFloor,
    setSelectedFloor,
    selectedRoomId,
    selectRoom,
    selectedRoom,
    inspectorOpen,
    setInspectorOpen,
    qrModalRoomId,
    setQrModalRoomId,
    auditModalOpen,
    setAuditModalOpen,
    whatsappModalOpen,
    setWhatsappModalOpen,
    welcomeGuideOpen,
    setWelcomeGuideOpen,
    lens,
    setLens,
    explodeFactor,
    setExplodeFactor,
    visibleFloors,
    toggleFloorVisibility,
    setAllFloorsVisible,
    walkMode,
    setWalkMode,
    walkFloor,
    setWalkFloor,
    selectedDefectId,
    setSelectedDefectId,
    seismicZone,
    setSeismicZone,
    seismicRunning,
    setSeismicRunning,
    seismicCity,
    setSeismicCity,
    seismicSourcePresetId,
    setSeismicSourcePresetId,
    publishedShakePresetActive,
    setPublishedShakePresetActive,
    focalDepthKm,
    setFocalDepthKm,
    magnitudeMw,
    setMagnitudeMw,
    siteMmi,
    setSiteMmi,
    wallRemoved,
    setWallRemoved,
    extraFloorAdded,
    setExtraFloorAdded,
    cameraFocusFloor,
    cameraFocusNonce,
    focusFloorIn3D,
    jumpToFloor,
    hasCustomProject,
    isSampleProject,
    overallProgress,
    approvedProgressPct,
    floorProgressMap,
    activeClashesCount,
    openProblemsCount,
    issuesBlockingInstallmentCount,
    evidenceStats,
    maxDelayDays,
    healthScore,
    estimatedDelayCostPkr,
    unresolvedHighDefects,
    photoMismatchRooms,
    finishingPaymentLocked,
    photoVerifiedPct,
    onTimeScorePct,
    projectedFinalCostPkr,
    budgetEstimatePkr,
    actualSpendRecorded,
    actualSpendToDatePkr,
    forecastOverrunPkr,
    liveCostPerSqFt,
    nextPaymentStage,
    installmentVerdict,
    toggleMilestone,
    setRoomQuickStatus,
    resolveRoomClash,
    applyPlannerDraft,
    applyRoomGeometry,
    applyFloorLayoutChanges,
    undoPlanChange,
    renameRoom,
    splitRoom,
    applyVoiceCommand,
    submitEvidence,
    reviewEvidence,
    toggleDefectResolved,
    updateMaterialRate,
    adjustWorkersToday,
    approveInstallment,
    releaseRetention,
    recordApprovedVariation,
    recordPaymentTransfer,
    recordMaterialMovement,
    handleLogAction,
    copilotOpen,
    setCopilotOpen,
    copilotMessages,
    sendCopilotPrompt,
    applyRecoveryOption,
    logs,
    addLog,
    toasts,
    pushToast,
    dismissToast,
  };

  return (
    <BuildOpsContext.Provider value={value}>{children}</BuildOpsContext.Provider>
  );
}

export function useBuildOps(): BuildOpsContextValue {
  const ctx = useContext(BuildOpsContext);
  if (!ctx) {
    throw new Error("useBuildOps must be used inside BuildOpsProvider");
  }
  return ctx;
}
