"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Box,
  CheckCircle2,
  Eye,
  Flame,
  Footprints,
  Layers,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  X,
  Waves,
} from "lucide-react";
import { useBuildOps } from "@/context/BuildOpsContext";
import { computeRoomProgress, SEISMIC_ZONES } from "@/data/projects";
import { formatPkr, ROOM_STATUS_META } from "@/lib/statusStyles";
import { UI_TEXT } from "@/lib/i18n";
import { geometryToBoundsMeters } from "@/lib/roomGeometry";
import { YoloDefectPlate } from "@/components/PhotoPlates";
import { InfoPopover } from "@/components/InfoPopover";
import { RoomData, TwinLens } from "@/types/buildops";

const PAKISTANI_CITIES = [
  { city: "Islamabad", zone: "2B", latitude: 33.6844, longitude: 73.0479 },
  { city: "Quetta", zone: "4", latitude: 30.1798, longitude: 66.975 },
  { city: "Karachi", zone: "2B", latitude: 24.8607, longitude: 67.0011 },
  { city: "Lahore", zone: "2A", latitude: 31.5204, longitude: 74.3587 },
  { city: "Muzaffarabad", zone: "4", latitude: 34.3700, longitude: 73.4711 },
] as const;

const HISTORICAL_SHAKE_PRESETS = [
  {
    id: "hindu-kush-2015",
    label: "2015 Hindu Kush · Mw 7.5 · 231 km",
    eventName: "2015 Hindu Kush",
    magnitudeMw: 7.5,
    depthKm: 231,
    latitude: 36.440,
    longitude: 70.724,
  },
  {
    id: "kashmir-2005",
    label: "2005 Kashmir · Mw 7.6 · 26 km",
    eventName: "2005 Kashmir",
    magnitudeMw: 7.6,
    depthKm: 26,
    latitude: 34.539,
    longitude: 73.588,
  },
] as const;

const MMI_LEVELS = [
  { roman: "I", description: "Not felt" },
  { roman: "II", description: "Weak" },
  { roman: "III", description: "Weak" },
  { roman: "IV", description: "Light" },
  { roman: "V", description: "Moderate" },
  { roman: "VI", description: "Strong" },
  { roman: "VII", description: "Very Strong" },
  { roman: "VIII", description: "Severe" },
  { roman: "IX", description: "Violent" },
  { roman: "X", description: "Extreme" },
] as const;

const INDICATIVE_PGA_PERCENT_G: Array<[number, number] | null> = [
  null,
  [0.1, 0.3],
  [0.3, 1],
  [1, 3],
  [3, 7],
  [7, 15],
  [15, 30],
  [30, 60],
  [60, 100],
  [100, 150],
];

function haversineDistanceKm(
  latitudeA: number,
  longitudeA: number,
  latitudeB: number,
  longitudeB: number
) {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const deltaLatitude = radians(latitudeB - latitudeA);
  const deltaLongitude = radians(longitudeB - longitudeA);
  const a =
    Math.sin(deltaLatitude / 2) ** 2 +
    Math.cos(radians(latitudeA)) *
      Math.cos(radians(latitudeB)) *
      Math.sin(deltaLongitude / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

interface FloorGroupRefs {
  floor: number;
  group: THREE.Group;
  columns: THREE.Mesh[];
  beams: THREE.Mesh[];
  slab: THREE.Mesh;
  wallMeshes: THREE.Mesh[];
  heatmapOverlay: THREE.Mesh;
  ghostEdges: THREE.LineSegments;
  roomPads: Array<{ roomId: string; mesh: THREE.Mesh }>;
  roomSprites: Array<{ roomId: string; sprite: THREE.Sprite }>;
  walkSigns: THREE.Sprite[];
  walkWalls: Array<{
    orientation: "x" | "z";
    position: number;
    start: number;
    end: number;
    openingStart: number;
    openingEnd: number;
  }>;
  removableWall?: THREE.Mesh;
}

// --- Procedural Canvas Textures (Zero External Downloads) ---
function makeSkyGradientTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 16;
  c.height = 256;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#38bdf8");
    g.addColorStop(0.55, "#bae6fd");
    g.addColorStop(0.88, "#fef3c7");
    g.addColorStop(1, "#fde68a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 16, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeConcreteTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.09)";
      ctx.fillRect((i * 37) % 128, (i * 53) % 128, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function makePlasterTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#f5f0e6";
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.22)" : "rgba(180,165,140,0.08)";
      ctx.fillRect((i * 29) % 128, (i * 61) % 128, 3, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBrickTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#94a3b8"; // mortar
    ctx.fillRect(0, 0, 128, 128);
    const bh = 16;
    const bw = 32;
    for (let row = 0; row < 8; row++) {
      const off = row % 2 === 0 ? 0 : -16;
      for (let col = 0; col <= 4; col++) {
        ctx.fillStyle =
          (row + col) % 3 === 0
            ? "#b45309"
            : (row + col) % 3 === 1
              ? "#9a3412"
              : "#c2410c";
        ctx.fillRect(col * bw + off + 1, row * bh + 1, bw - 2, bh - 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTileTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    for (let x = 0; x <= 128; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 128);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, x);
      ctx.lineTo(128, x);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeParquetTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#b88757";
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "#8b5e34";
    ctx.lineWidth = 2;
    for (let y = 0; y < 128; y += 32) {
      ctx.strokeRect(0, y, 64, 32);
      ctx.strokeRect(64, y, 64, 32);
      ctx.beginPath();
      ctx.moveTo(64, y);
      ctx.lineTo(64, y + 32);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDoorSignTexture(label: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#0f172a";
    ctx.roundRect(4, 4, 504, 120, 22);
    ctx.fill();
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 44px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label.slice(0, 22), 256, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRoomBadgeTexture(room: RoomData): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 72;
  const ctx = c.getContext("2d");
  if (ctx) {
    const icon =
      room.hasClash || room.photoVerified === "mismatch"
        ? "🛑"
        : room.delayDays > 0
          ? "⚠️"
          : computeRoomProgress(room) >= 100
            ? "✅"
            : "🔨";
    const bg =
      room.hasClash || room.photoVerified === "mismatch"
        ? "#be123c"
        : room.delayDays > 0
          ? "#b45309"
          : computeRoomProgress(room) >= 100
            ? "#047857"
            : "#0369a1";

    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    ctx.beginPath();
    ctx.roundRect(6, 6, 244, 60, 14);
    ctx.fill();
    ctx.strokeStyle = bg;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 24px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`Room ${room.code} ${icon}`, 128, 37);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHeatmapTexture(
  widthM: number,
  depthM: number,
  hotspots: Array<{ x: number; z: number; severity: "high" | "medium" | "low" }>
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "rgba(16, 185, 129, 0.25)";
    ctx.fillRect(0, 0, 256, 256);

    for (const spot of hotspots) {
      const cx = ((spot.x + widthM / 2) / widthM) * 256;
      const cy = ((spot.z + depthM / 2) / depthM) * 256;
      const radius = spot.severity === "high" ? 82 : spot.severity === "medium" ? 60 : 44;
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius);
      if (spot.severity === "high") {
        grad.addColorStop(0, "rgba(239, 68, 68, 0.94)");
        grad.addColorStop(0.45, "rgba(245, 158, 11, 0.72)");
        grad.addColorStop(1, "rgba(16, 185, 129, 0.0)");
      } else if (spot.severity === "medium") {
        grad.addColorStop(0, "rgba(245, 158, 11, 0.85)");
        grad.addColorStop(0.55, "rgba(234, 179, 8, 0.45)");
        grad.addColorStop(1, "rgba(16, 185, 129, 0.0)");
      } else {
        grad.addColorStop(0, "rgba(250, 204, 21, 0.65)");
        grad.addColorStop(1, "rgba(16, 185, 129, 0.0)");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        if ("map" in m && m.map && m.map instanceof THREE.Texture) {
          m.map.dispose();
        }
        m.dispose();
      }
    } else if (obj instanceof THREE.Sprite) {
      const m = obj.material;
      if (m.map) m.map.dispose();
      m.dispose();
    }
  });
}

function computeOrbitCameraPose(project: {
  totalFloors: number;
  floorHeightM: number;
  footprintW: number;
  footprintD: number;
  specs?: {
    plotWidthM: number;
    plotDepthM: number;
    buildingOffsetXM: number;
    buildingOffsetZM: number;
  };
}) {
  const plotW = project.specs?.plotWidthM ?? project.footprintW + 5.5;
  const plotD = project.specs?.plotDepthM ?? project.footprintD + 7.5;
  const bOffX = project.specs?.buildingOffsetXM ?? 0;
  const bOffZ = project.specs?.buildingOffsetZM ?? -0.8;
  const maxSpan = Math.max(plotW, plotD, project.totalFloors * project.floorHeightM);
  const camDist = Math.max(18, maxSpan * 1.12);
  return {
    plotW,
    plotD,
    bOffX,
    bOffZ,
    camPos: new THREE.Vector3(
      camDist * 0.78,
      Math.max(12, project.totalFloors * project.floorHeightM * 0.75 + 6),
      camDist * 0.96
    ),
    target: new THREE.Vector3(
      bOffX,
      Math.max(3, project.totalFloors * project.floorHeightM * 0.45),
      bOffZ
    ),
  };
}

export function Twin3DView() {
  const {
    project,
    scale,
    lang,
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
    seismicCity: selectedCity,
    setSeismicCity: setSelectedCity,
    seismicSourcePresetId: sourcePresetId,
    setSeismicSourcePresetId: setSourcePresetId,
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
    selectedRoomId,
    selectRoom,
    floorProgressMap,
    toggleDefectResolved,
    isReadOnly,
    addLog,
    pushToast,
  } = useBuildOps();

  const t = UI_TEXT[lang];
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [pinScreenCoords, setPinScreenCoords] = useState<
    Array<{ id: string; x: number; y: number; visible: boolean }>
  >([]);
  const [walkPosition, setWalkPosition] = useState({
    x: 0,
    z: 0,
    yaw: 0,
    floor: 1,
  });

  const liveStateRef = useRef({
    lens,
    explodeFactor,
    visibleFloors,
    walkMode,
    walkFloor,
    seismicZone,
    seismicRunning,
    focalDepthKm,
    magnitudeMw,
    siteMmi,
    wallRemoved,
    extraFloorAdded,
    project,
    floorProgressMap,
    selectedRoomId,
  });

  useEffect(() => {
    liveStateRef.current = {
      lens,
      explodeFactor,
      visibleFloors,
      walkMode,
      walkFloor,
      seismicZone,
      seismicRunning,
      focalDepthKm,
      magnitudeMw,
      siteMmi,
      wallRemoved,
      extraFloorAdded,
      project,
      floorProgressMap,
      selectedRoomId,
    };
  }, [
    lens,
    explodeFactor,
    visibleFloors,
    walkMode,
    walkFloor,
    seismicZone,
    seismicRunning,
    focalDepthKm,
    magnitudeMw,
    siteMmi,
    wallRemoved,
    extraFloorAdded,
    project,
    floorProgressMap,
    selectedRoomId,
  ]);

  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const sceneScaleRef = useRef(scale);
  const floorRefsList = useRef<FloorGroupRefs[]>([]);
  const extraFloorGroupRef = useRef<THREE.Group | null>(null);
  const roofGroupRef = useRef<THREE.Group | null>(null);
  const defectMeshesRef = useRef<
    Array<{ id: string; mesh: THREE.Mesh; floor: number; baseY: number }>
  >([]);
  const keysPressedRef = useRef<Record<string, boolean>>({});
  // Walk Mode Euler Angles (YXZ order)
  const walkLookRef = useRef<{ yaw: number; pitch: number }>({
    yaw: 0,
    pitch: 0,
  });
  const walkDragRef = useRef<{
    dragging: boolean;
    lastX: number;
    lastY: number;
  }>({ dragging: false, lastX: 0, lastY: 0 });

  const prevWalkModeRef = useRef<boolean>(false);

  // Build Three.js Daylight Architectural Scene when Building Scale changes
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    const preserveView = sceneScaleRef.current === scale;
    const previousCameraPose =
      preserveView && cameraRef.current
        ? {
            position: cameraRef.current.position.clone(),
            rotation: cameraRef.current.rotation.clone(),
          }
        : null;
    const previousTarget =
      preserveView && controlsRef.current
        ? controlsRef.current.target.clone()
        : null;
    sceneScaleRef.current = scale;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: "default",
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to initialize WebGL context.";
      container.innerHTML = `<div class="flex h-full items-center justify-center p-6 text-center text-sm text-rose-300">WebGL Warning: ${msg}</div>`;
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(
      container.clientWidth || 800,
      container.clientHeight || 540
    );
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const skyTex = makeSkyGradientTexture();
    scene.background = skyTex;
    scene.fog = new THREE.Fog("#dbeafe", 45, 115);

    const camera = new THREE.PerspectiveCamera(
      50,
      (container.clientWidth || 800) / (container.clientHeight || 540),
      0.1,
      220
    );
    camera.rotation.order = "YXZ";

    const pose = computeOrbitCameraPose(project);
    const plotW = pose.plotW;
    const plotD = pose.plotD;
    const offsetX = pose.bOffX;
    const offsetZ = pose.bOffZ;
    const defaultCamPos = pose.camPos;
    const defaultTarget = pose.target;

    camera.position.copy(previousCameraPose?.position ?? defaultCamPos);
    if (previousCameraPose) camera.rotation.copy(previousCameraPose.rotation);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2 - 0.02;
    controls.minDistance = 4;
    controls.maxDistance = 80;
    controls.target.copy(previousTarget ?? defaultTarget);
    controls.update();
    controlsRef.current = controls;

    // Daylight Lighting
    const hemi = new THREE.HemisphereLight("#fff1d6", "#64748b", 1.1);
    scene.add(hemi);

    const sunLight = new THREE.DirectionalLight("#fffbeb", 1.45);
    sunLight.position.set(20, 36, 24);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 95;
    const sd = 26;
    sunLight.shadow.camera.left = -sd;
    sunLight.shadow.camera.right = sd;
    sunLight.shadow.camera.top = sd;
    sunLight.shadow.camera.bottom = -sd;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    // Shared Procedural Textures
    const concreteTex = makeConcreteTexture();
    const plasterTex = makePlasterTexture();
    const brickTex = makeBrickTexture();
    const tileTex = makeTileTexture();

    // --- Real Site Plot, Green Lawn, Street & Boundary ---
    const groundEarth = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 120),
      new THREE.MeshStandardMaterial({ color: "#cbd5e1", roughness: 0.95 })
    );
    groundEarth.rotation.x = -Math.PI / 2;
    groundEarth.position.y = -0.06;
    groundEarth.receiveShadow = true;
    scene.add(groundEarth);

    // Green Lawn / Plot Setback Margin
    const lawn = new THREE.Mesh(
      new THREE.BoxGeometry(plotW, 0.08, plotD),
      new THREE.MeshStandardMaterial({ color: "#4ade80", roughness: 0.9 })
    );
    lawn.position.set(0, -0.01, 0);
    lawn.receiveShadow = true;
    scene.add(lawn);

    // Front Porch / Driveway Strip (visible front setback apron)
    const driveway = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(plotW * 0.42, 4.8), 0.09, Math.max(2.0, plotD / 2 - (offsetZ + project.footprintD / 2))),
      new THREE.MeshStandardMaterial({ map: concreteTex, color: "#cbd5e1", roughness: 0.85 })
    );
    const frontLawnZ = (plotD / 2 + (offsetZ + project.footprintD / 2)) / 2;
    driveway.position.set(offsetX - project.footprintW * 0.18, 0.0, frontLawnZ);
    driveway.receiveShadow = true;
    scene.add(driveway);

    // Paved Grey Street in Front
    const streetZ = plotD / 2 + 2.8;
    const street = new THREE.Mesh(
      new THREE.BoxGeometry(plotW + 14, 0.06, 5.2),
      new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.85 })
    );
    street.position.set(0, 0.0, streetZ);
    street.receiveShadow = true;
    scene.add(street);

    // Road Dashed White Center Line
    for (let dx = -Math.floor(plotW / 2) - 4; dx <= Math.floor(plotW / 2) + 4; dx += 4) {
      const dash = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 0.07, 0.18),
        new THREE.MeshBasicMaterial({ color: "#f8fafc" })
      );
      dash.position.set(dx, 0.01, streetZ);
      scene.add(dash);
    }

    // Plot Boundary Lines
    const boundaryLines = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(plotW + 0.1, 0.14, plotD + 0.1)),
      new THREE.LineBasicMaterial({ color: "#15803d" })
    );
    boundaryLines.position.set(0, 0.06, 0);
    scene.add(boundaryLines);

    // Building Root (positioned inside plot according to Front/Rear/Side Setbacks)
    const buildingRoot = new THREE.Group();
    buildingRoot.position.set(offsetX, 0, offsetZ);
    scene.add(buildingRoot);

    // Optional Recessed Basement Cutaway Plinth
    if (project.specs?.hasBasement) {
      const basementBox = new THREE.Mesh(
        new THREE.BoxGeometry(project.footprintW + 0.6, 1.5, project.footprintD + 0.6),
        new THREE.MeshStandardMaterial({
          map: concreteTex,
          color: "#334155",
          roughness: 0.9,
        })
      );
      basementBox.position.y = -0.65;
      buildingRoot.add(basementBox);

      const basementRim = new THREE.LineSegments(
        new THREE.EdgesGeometry(
          new THREE.BoxGeometry(project.footprintW + 0.65, 1.5, project.footprintD + 0.65)
        ),
        new THREE.LineBasicMaterial({ color: "#38bdf8" })
      );
      basementRim.position.y = -0.65;
      buildingRoot.add(basementRim);
    }

    // Concrete Foundation Plinth
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(
        project.footprintW + 0.8,
        0.35,
        project.footprintD + 0.8
      ),
      new THREE.MeshStandardMaterial({
        map: concreteTex,
        color: "#cbd5e1",
        roughness: 0.85,
      })
    );
    plinth.position.y = 0.175;
    plinth.receiveShadow = true;
    buildingRoot.add(plinth);

    // --- Architectural Floors ---
    const builtFloors: FloorGroupRefs[] = [];
    const builtDefectMeshes: Array<{
      id: string;
      mesh: THREE.Mesh;
      floor: number;
      baseY: number;
    }> = [];

    const floorH = project.floorHeightM;
    const slabThickness = 0.22;
    const wallH = floorH - slabThickness - 0.32;
    const wallY = slabThickness + wallH / 2;

    const colXs =
      project.footprintW <= 14
        ? [-project.footprintW / 2 + 0.22, 0, project.footprintW / 2 - 0.22]
        : [
            -project.footprintW / 2 + 0.25,
            -project.footprintW / 6,
            project.footprintW / 6,
            project.footprintW / 2 - 0.25,
          ];
    const colZs =
      project.footprintD <= 18
        ? [-project.footprintD / 2 + 0.22, 0, project.footprintD / 2 - 0.22]
        : [
            -project.footprintD / 2 + 0.25,
            -project.footprintD / 6,
            project.footprintD / 6,
            project.footprintD / 2 - 0.25,
          ];

    const addWindowAssembly = (
      parent: THREE.Group,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number
    ) => {
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({
          color: "#38bdf8",
          roughness: 0.15,
          metalness: 0.2,
          transparent: true,
          opacity: 0.45,
        })
      );
      glass.position.set(x, y, z);
      parent.add(glass);

      const frame = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.04, h + 0.04, d + 0.04)),
        new THREE.LineBasicMaterial({ color: "#1e293b" })
      );
      frame.position.set(x, y, z);
      parent.add(frame);
    };

    for (let f = 1; f <= project.totalFloors; f++) {
      const fGroup = new THREE.Group();
      const baseY = 0.35 + (f - 1) * floorH;
      fGroup.position.y = baseY;
      buildingRoot.add(fGroup);

      // Floor Slab with Tile Texture
      const slabMat = new THREE.MeshStandardMaterial({
        map: tileTex,
        color: "#e2e8f0",
        roughness: 0.72,
        transparent: true,
        opacity: 1,
      });
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(
          project.footprintW,
          slabThickness,
          project.footprintD
        ),
        slabMat
      );
      slab.position.y = slabThickness / 2;
      slab.castShadow = true;
      slab.receiveShadow = true;
      fGroup.add(slab);

      const ghostEdges = new THREE.LineSegments(
        new THREE.EdgesGeometry(
          new THREE.BoxGeometry(project.footprintW, floorH, project.footprintD)
        ),
        new THREE.LineBasicMaterial({
          color: "#0284c7",
          transparent: true,
          opacity: 0.3,
        })
      );
      ghostEdges.position.y = floorH / 2;
      fGroup.add(ghostEdges);

      // Heatmap Overlay
      const floorDefects = project.defects.filter((def) => def.floor === f);
      const heatTex = createHeatmapTexture(
        project.footprintW,
        project.footprintD,
        floorDefects.map((def) => ({
          x: def.pos3d.x,
          z: def.pos3d.z,
          severity: def.severity,
        }))
      );
      const heatmapOverlay = new THREE.Mesh(
        new THREE.PlaneGeometry(
          project.footprintW - 0.15,
          project.footprintD - 0.15
        ),
        new THREE.MeshBasicMaterial({
          map: heatTex,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
        })
      );
      heatmapOverlay.rotation.x = -Math.PI / 2;
      heatmapOverlay.position.y = slabThickness + 0.03;
      heatmapOverlay.visible = false;
      fGroup.add(heatmapOverlay);

      // RC Columns
      const columns: THREE.Mesh[] = [];
      for (const cx of colXs) {
        for (const cz of colZs) {
          const colMesh = new THREE.Mesh(
            new THREE.BoxGeometry(0.36, floorH - slabThickness, 0.36),
            new THREE.MeshStandardMaterial({
              map: concreteTex,
              color: "#cbd5e1",
              roughness: 0.65,
              transparent: true,
              opacity: 1,
            })
          );
          colMesh.position.set(
            cx,
            slabThickness + (floorH - slabThickness) / 2,
            cz
          );
          colMesh.castShadow = true;
          colMesh.receiveShadow = true;
          fGroup.add(colMesh);
          columns.push(colMesh);
        }
      }

      // Perimeter Beams
      const beams: THREE.Mesh[] = [];
      const beamDefs = [
        {
          x: 0,
          z: -project.footprintD / 2 + 0.18,
          w: project.footprintW,
          d: 0.32,
        },
        {
          x: 0,
          z: project.footprintD / 2 - 0.18,
          w: project.footprintW,
          d: 0.32,
        },
        {
          x: -project.footprintW / 2 + 0.18,
          z: 0,
          w: 0.32,
          d: project.footprintD,
        },
        {
          x: project.footprintW / 2 - 0.18,
          z: 0,
          w: 0.32,
          d: project.footprintD,
        },
      ];
      for (const bd of beamDefs) {
        const beamMesh = new THREE.Mesh(
          new THREE.BoxGeometry(bd.w, 0.32, bd.d),
          new THREE.MeshStandardMaterial({
            map: concreteTex,
            color: "#94a3b8",
            roughness: 0.7,
            transparent: true,
            opacity: 1,
          })
        );
        beamMesh.position.set(bd.x, floorH - 0.16, bd.z);
        beamMesh.castShadow = true;
        fGroup.add(beamMesh);
        beams.push(beamMesh);
      }

      // Hollow Perimeter & Partition Walls with Open Doorways + Windows
      const wallMeshes: THREE.Mesh[] = [];
      const makeWallMat = () =>
        new THREE.MeshStandardMaterial({
          map: plasterTex,
          color: "#f8fafc",
          roughness: 0.85,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
        });

      const addWall = (
        x: number,
        y: number,
        z: number,
        w: number,
        h: number,
        d: number
      ): THREE.Mesh => {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          makeWallMat()
        );
        m.position.set(x, y, z);
        m.castShadow = true;
        m.receiveShadow = true;
        fGroup.add(m);
        wallMeshes.push(m);
        return m;
      };

      // Front Wall (z = +footprintD/2) with central open doorway & windows
      const frontZ = project.footprintD / 2 - 0.11;
      const backZ = -project.footprintD / 2 + 0.11;
      const sideHalfW = project.footprintW / 2 - 1.0;

      // Front Left & Right Wall Piers + Window Sill
      addWall(-project.footprintW / 4 - 0.5, wallY, frontZ, sideHalfW - 0.8, wallH, 0.22);
      addWall(project.footprintW / 4 + 0.5, wallY, frontZ, sideHalfW - 0.8, wallH, 0.22);
      // Front Door Lintel
      addWall(0, slabThickness + wallH - 0.25, frontZ, 2.2, 0.5, 0.22);

      // Front Recessed Tinted Glass Windows
      addWindowAssembly(
        fGroup,
        -project.footprintW / 2 + 1.2,
        wallY + 0.15,
        frontZ,
        1.5,
        1.3,
        0.08
      );
      addWindowAssembly(
        fGroup,
        project.footprintW / 2 - 1.2,
        wallY + 0.15,
        frontZ,
        1.5,
        1.3,
        0.08
      );

      // Back Wall with central window
      addWall(-project.footprintW / 4 - 0.4, wallY, backZ, sideHalfW - 0.4, wallH, 0.22);
      addWall(project.footprintW / 4 + 0.4, wallY, backZ, sideHalfW - 0.4, wallH, 0.22);
      addWindowAssembly(fGroup, 0, wallY + 0.2, backZ, 2.4, 1.4, 0.08);

      // Left & Right Side Walls with central windows
      const leftX = -project.footprintW / 2 + 0.11;
      const rightX = project.footprintW / 2 - 0.11;
      addWall(leftX, wallY, -project.footprintD / 4 - 0.5, 0.22, wallH, project.footprintD / 2 - 1.4);
      addWall(leftX, wallY, project.footprintD / 4 + 0.5, 0.22, wallH, project.footprintD / 2 - 1.4);
      addWindowAssembly(fGroup, leftX, wallY + 0.15, 0, 0.08, 1.35, 2.0);

      addWall(rightX, wallY, -project.footprintD / 4 - 0.5, 0.22, wallH, project.footprintD / 2 - 1.4);
      addWall(rightX, wallY, project.footprintD / 4 + 0.5, 0.22, wallH, project.footprintD / 2 - 1.4);
      addWindowAssembly(fGroup, rightX, wallY + 0.15, 0, 0.08, 1.35, 2.0);

      const floorRooms = project.rooms.filter((r) => r.floor === f);
      const walkWalls: FloorGroupRefs["walkWalls"] = [];
      const walkSigns: THREE.Sprite[] = [];
      const wallKeys = new Set<string>();
      let removableWall: THREE.Mesh | undefined;
      const wallSides = ["north", "south", "east", "west"] as const;
      for (const room of floorRooms) {
        const bounds = geometryToBoundsMeters(room.geometryMm);
        const progress = computeRoomProgress(room);
        const isBathroom = /bath|toilet/i.test(room.name);
        const isKitchen = /kitchen/i.test(room.name);
        const isLounge = /lounge|living/i.test(room.name);
        const interiorFinish = new THREE.MeshStandardMaterial({
          map:
            progress < 50
              ? brickTex
              : isBathroom && progress > 80
                ? tileTex
                : plasterTex,
          color: progress < 50 ? "#fff7ed" : "#f8fafc",
          roughness: 0.86,
          side: THREE.DoubleSide,
        });
        for (const side of wallSides) {
          const horizontal = side === "north" || side === "south";
          const position =
            side === "north"
              ? bounds.z - bounds.d / 2
              : side === "south"
                ? bounds.z + bounds.d / 2
                : side === "west"
                  ? bounds.x - bounds.w / 2
                  : bounds.x + bounds.w / 2;
          if (
            (horizontal && Math.abs(position) >= project.footprintD / 2 - 0.02) ||
            (!horizontal && Math.abs(position) >= project.footprintW / 2 - 0.02)
          ) {
            continue;
          }
          const start = horizontal ? bounds.x - bounds.w / 2 : bounds.z - bounds.d / 2;
          const end = horizontal ? bounds.x + bounds.w / 2 : bounds.z + bounds.d / 2;
          const opening = room.geometryMm.openings.find(
            (item) => item.type === "door" && item.wall === side
          );
          const openingStart = opening
            ? start + opening.offsetMm / 1000
            : Number.NEGATIVE_INFINITY;
          const openingEnd = opening
            ? openingStart + opening.widthMm / 1000
            : Number.NEGATIVE_INFINITY;
          const wallKey = `${horizontal ? "z" : "x"}:${position.toFixed(3)}:${start.toFixed(3)}:${end.toFixed(3)}`;
          if (wallKeys.has(wallKey)) continue;
          wallKeys.add(wallKey);
          walkWalls.push({
            orientation: horizontal ? "z" : "x",
            position,
            start,
            end,
            openingStart,
            openingEnd,
          });
          const thickness = Math.max(0.1, room.geometryMm.wallThicknessMm / 1000);
          const addPartitionSection = (sectionStart: number, sectionEnd: number) => {
            if (sectionEnd - sectionStart < 0.05) return;
            const mesh = new THREE.Mesh(
              new THREE.BoxGeometry(
                horizontal ? sectionEnd - sectionStart : thickness,
                wallH,
                horizontal ? thickness : sectionEnd - sectionStart
              ),
              interiorFinish
            );
            mesh.position.set(
              horizontal ? (sectionStart + sectionEnd) / 2 : position,
              wallY,
              horizontal ? position : (sectionStart + sectionEnd) / 2
            );
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mesh.userData.roomProgress = progress;
            mesh.userData.roomType = isBathroom ? "bathroom" : isKitchen ? "kitchen" : isLounge ? "lounge" : "room";
            fGroup.add(mesh);
            wallMeshes.push(mesh);
            if (!removableWall) removableWall = mesh;
          };
          if (opening) {
            addPartitionSection(start, openingStart);
            addPartitionSection(openingEnd, end);
            const lintelHeight = Math.max(0.1, wallH - opening.heightMm / 1000);
            const lintel = new THREE.Mesh(
              new THREE.BoxGeometry(
                horizontal ? opening.widthMm / 1000 : thickness,
                lintelHeight,
                horizontal ? thickness : opening.widthMm / 1000
              ),
              interiorFinish
            );
            lintel.position.set(
              horizontal ? (openingStart + openingEnd) / 2 : position,
              slabThickness + wallH - lintelHeight / 2,
              horizontal ? position : (openingStart + openingEnd) / 2
            );
            lintel.castShadow = true;
            lintel.userData.roomProgress = progress;
            lintel.userData.roomType = isBathroom ? "bathroom" : isKitchen ? "kitchen" : isLounge ? "lounge" : "room";
            fGroup.add(lintel);
            wallMeshes.push(lintel);
          } else {
            addPartitionSection(start, end);
          }
        }

        const floorMaterial = new THREE.MeshStandardMaterial({
          map: isBathroom || isKitchen || isLounge ? tileTex : makeParquetTexture(),
          color: isBathroom ? "#e0f2fe" : isKitchen ? "#f8fafc" : "#fff7ed",
          roughness: 0.72,
        });
        const roomFloor = new THREE.Mesh(
          new THREE.PlaneGeometry(Math.max(0.5, bounds.w - 0.24), Math.max(0.5, bounds.d - 0.24)),
          floorMaterial
        );
        roomFloor.rotation.x = -Math.PI / 2;
        roomFloor.position.set(bounds.x, slabThickness + 0.025, bounds.z);
        roomFloor.receiveShadow = true;
        fGroup.add(roomFloor);
        if (progress >= 50) {
          const skirtingMaterial = new THREE.MeshStandardMaterial({
            color: "#f8fafc",
            roughness: 0.65,
          });
          const skirtingY = slabThickness + 0.09;
          const skirtingDefs = [
            { x: bounds.x, z: bounds.z - bounds.d / 2 + 0.12, w: bounds.w - 0.3, d: 0.05 },
            { x: bounds.x, z: bounds.z + bounds.d / 2 - 0.12, w: bounds.w - 0.3, d: 0.05 },
            { x: bounds.x - bounds.w / 2 + 0.12, z: bounds.z, w: 0.05, d: bounds.d - 0.3 },
            { x: bounds.x + bounds.w / 2 - 0.12, z: bounds.z, w: 0.05, d: bounds.d - 0.3 },
          ];
          for (const edge of skirtingDefs) {
            const skirting = new THREE.Mesh(
              new THREE.BoxGeometry(Math.max(0.1, edge.w), 0.12, Math.max(0.1, edge.d)),
              skirtingMaterial
            );
            skirting.position.set(edge.x, skirtingY, edge.z);
            fGroup.add(skirting);
          }
        }

        const furniture = new THREE.Group();
        const wood = new THREE.MeshStandardMaterial({ color: "#9a6b45", roughness: 0.72 });
        const fabric = new THREE.MeshStandardMaterial({ color: isLounge ? "#64748b" : "#d6c6ae", roughness: 0.9 });
        const porcelain = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.2 });
        const addProp = (
          geometry: THREE.BufferGeometry,
          material: THREE.Material,
          x: number,
          y: number,
          z: number,
          castShadow = true
        ) => {
          const prop = new THREE.Mesh(geometry, material);
          prop.position.set(x, y, z);
          prop.castShadow = castShadow;
          prop.receiveShadow = true;
          furniture.add(prop);
          return prop;
        };
        const floorY = slabThickness + 0.04;
        const roomX = bounds.x;
        const roomZ = bounds.z;
        if (isBathroom) {
          addProp(new THREE.BoxGeometry(1.05, 0.08, 1.0), porcelain, roomX - 0.9, floorY + 0.04, roomZ - 1.0);
          addProp(new THREE.BoxGeometry(0.88, 0.12, 0.72), new THREE.MeshStandardMaterial({ color: "#bae6fd", transparent: true, opacity: 0.75 }), roomX - 0.9, floorY + 0.12, roomZ - 1.0, false);
          addProp(new THREE.BoxGeometry(0.75, 0.78, 0.48), porcelain, roomX + 0.9, floorY + 0.39, roomZ - 0.8);
          addProp(new THREE.CylinderGeometry(0.21, 0.25, 0.1, 20), porcelain, roomX + 0.9, floorY + 0.83, roomZ - 0.8);
          addProp(new THREE.BoxGeometry(0.55, 0.4, 0.45), porcelain, roomX + 0.9, floorY + 0.2, roomZ + 0.05);
          addProp(new THREE.BoxGeometry(0.62, 0.06, 0.5), porcelain, roomX + 0.9, floorY + 0.43, roomZ + 0.05);
          addProp(new THREE.BoxGeometry(0.85, 0.8, 0.04), new THREE.MeshStandardMaterial({ color: "#bae6fd", metalness: 0.45, roughness: 0.16 }), roomX + 0.9, floorY + 1.45, roomZ + 0.05, false);
        } else if (isKitchen) {
          addProp(new THREE.BoxGeometry(2.2, 0.9, 0.55), wood, roomX - 0.75, floorY + 0.45, roomZ - 1.1);
          addProp(new THREE.BoxGeometry(0.55, 0.92, 2.15), wood, roomX - 1.55, floorY + 0.46, roomZ - 0.05);
          addProp(new THREE.BoxGeometry(2.15, 0.08, 0.57), porcelain, roomX - 0.75, floorY + 0.94, roomZ - 1.1);
          addProp(new THREE.BoxGeometry(0.6, 0.08, 2.15), porcelain, roomX - 1.55, floorY + 0.95, roomZ - 0.05);
          for (let burner = 0; burner < 4; burner++) {
            addProp(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 12), new THREE.MeshStandardMaterial({ color: "#334155", metalness: 0.4 }), roomX - 0.95 + (burner % 2) * 0.32, floorY + 1.0, roomZ - 1.1 + Math.floor(burner / 2) * 0.24, false);
          }
          addProp(new THREE.BoxGeometry(0.52, 0.05, 0.38), new THREE.MeshStandardMaterial({ color: "#bae6fd", metalness: 0.35 }), roomX - 1.55, floorY + 1.01, roomZ + 0.2, false);
        } else if (isLounge) {
          addProp(new THREE.BoxGeometry(2.5, 0.55, 0.85), fabric, roomX - 0.55, floorY + 0.32, roomZ - 1.15);
          addProp(new THREE.BoxGeometry(0.85, 0.55, 1.7), fabric, roomX + 0.35, floorY + 0.32, roomZ - 0.25);
          addProp(new THREE.BoxGeometry(1.2, 0.38, 0.75), wood, roomX, floorY + 0.22, roomZ + 0.45);
          addProp(new THREE.BoxGeometry(1.55, 0.12, 0.12), wood, roomX, floorY + 1.25, roomZ + bounds.d * 0.38);
          addProp(new THREE.BoxGeometry(1.3, 0.75, 0.08), new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.3 }), roomX, floorY + 1.8, roomZ + bounds.d * 0.38, false);
        } else {
          addProp(new THREE.BoxGeometry(2.1, 0.28, 2.65), wood, roomX, floorY + 0.18, roomZ - 0.65);
          addProp(new THREE.BoxGeometry(2.0, 0.17, 2.35), fabric, roomX, floorY + 0.4, roomZ - 0.65);
          addProp(new THREE.BoxGeometry(2.0, 0.65, 0.16), wood, roomX, floorY + 0.76, roomZ - 1.88);
          addProp(new THREE.BoxGeometry(0.7, 0.12, 0.38), porcelain, roomX - 0.48, floorY + 0.56, roomZ - 1.15);
          addProp(new THREE.BoxGeometry(0.7, 0.12, 0.38), porcelain, roomX + 0.48, floorY + 0.56, roomZ - 1.15);
          addProp(new THREE.BoxGeometry(0.8, 2.0, 0.55), wood, roomX + bounds.w * 0.34, floorY + 1.0, roomZ + bounds.d * 0.28);
          addProp(new THREE.BoxGeometry(0.12, 0.9, 0.12), new THREE.MeshStandardMaterial({ color: "#64748b" }), roomX - bounds.w * 0.35, floorY + 0.45, roomZ + bounds.d * 0.28);
        }
        fGroup.add(furniture);

        if (progress < 50) {
          const scaffoldMaterial = new THREE.MeshStandardMaterial({ color: "#f59e0b", metalness: 0.45, roughness: 0.5 });
          const scaffoldX = bounds.x + bounds.w * 0.34;
          const scaffoldZ = bounds.z + bounds.d * 0.34;
          for (const [dx, dz] of [[-0.35, -0.3], [0.35, -0.3], [-0.35, 0.3], [0.35, 0.3]]) {
            addProp(new THREE.CylinderGeometry(0.025, 0.025, 1.7, 6), scaffoldMaterial, scaffoldX + dx, floorY + 0.85, scaffoldZ + dz, false);
          }
          addProp(new THREE.CylinderGeometry(0.16, 0.19, 0.28, 12), new THREE.MeshStandardMaterial({ color: "#f97316" }), scaffoldX, floorY + 0.14, scaffoldZ, false);
        }

        const door = room.geometryMm.openings.find((item) => item.type === "door");
        if (door) {
          const horizontal = door.wall === "north" || door.wall === "south";
          const doorCenterAlong =
            (horizontal ? bounds.x - bounds.w / 2 : bounds.z - bounds.d / 2) +
            (door.offsetMm + door.widthMm / 2) / 1000;
          const doorX = horizontal
            ? doorCenterAlong
            : door.wall === "west"
              ? bounds.x - bounds.w / 2
              : bounds.x + bounds.w / 2;
          const doorZ = horizontal
            ? door.wall === "north"
              ? bounds.z - bounds.d / 2
              : bounds.z + bounds.d / 2
            : doorCenterAlong;
          const signTexture = makeDoorSignTexture(room.name);
          const signMaterial = new THREE.SpriteMaterial({ map: signTexture, transparent: true, depthTest: false });
          const sign = new THREE.Sprite(signMaterial);
          sign.scale.set(1.55, 0.38, 1);
          sign.position.set(doorX, floorH - 0.48, doorZ);
          fGroup.add(sign);
          walkSigns.push(sign);
        }
      }

      const boundsList = floorRooms.map((room) => geometryToBoundsMeters(room.geometryMm));
      const leftRoomEdge = Math.max(
        ...boundsList.filter((bounds) => bounds.x < 0).map((bounds) => bounds.x + bounds.w / 2)
      );
      const rightRoomEdge = Math.min(
        ...boundsList.filter((bounds) => bounds.x > 0).map((bounds) => bounds.x - bounds.w / 2)
      );
      const rearRoomEdge = Math.max(
        ...boundsList.filter((bounds) => bounds.z < 0).map((bounds) => bounds.z + bounds.d / 2)
      );
      const frontRoomEdge = Math.min(
        ...boundsList.filter((bounds) => bounds.z > 0).map((bounds) => bounds.z - bounds.d / 2)
      );
      const isCommercialPlaza = project.scale === "plaza";
      if (!isCommercialPlaza && Number.isFinite(leftRoomEdge) && Number.isFinite(rightRoomEdge) && rightRoomEdge > leftRoomEdge) {
        const corridorWidth = rightRoomEdge - leftRoomEdge;
        const corridorX = (leftRoomEdge + rightRoomEdge) / 2;
        const carpet = new THREE.Mesh(
          new THREE.PlaneGeometry(Math.max(0.5, corridorWidth * 0.7), project.footprintD * 0.88),
          new THREE.MeshStandardMaterial({ color: "#a16207", roughness: 0.95 })
        );
        carpet.rotation.x = -Math.PI / 2;
        carpet.position.set(corridorX, slabThickness + 0.045, 0);
        carpet.receiveShadow = true;
        fGroup.add(carpet);
        for (let lightZ = -project.footprintD * 0.3; lightZ <= project.footprintD * 0.3; lightZ += 2.4) {
          const downlight = new THREE.Mesh(
            new THREE.CylinderGeometry(0.16, 0.16, 0.04, 16),
            new THREE.MeshStandardMaterial({ color: "#fef3c7", emissive: "#fbbf24", emissiveIntensity: 0.25 })
          );
          downlight.position.set(corridorX, floorH - 0.12, lightZ);
          fGroup.add(downlight);
          const warmLight = new THREE.PointLight("#fde68a", 0.45, 4.5);
          warmLight.position.set(corridorX, floorH - 0.25, lightZ);
          fGroup.add(warmLight);
        }
      } else if (Number.isFinite(rearRoomEdge) && Number.isFinite(frontRoomEdge) && frontRoomEdge > rearRoomEdge) {
        const corridorDepth = frontRoomEdge - rearRoomEdge;
        const corridorZ = (rearRoomEdge + frontRoomEdge) / 2;
        const carpet = new THREE.Mesh(
          new THREE.PlaneGeometry(project.footprintW * 0.88, Math.max(0.5, corridorDepth * 0.7)),
          new THREE.MeshStandardMaterial({ color: "#a16207", roughness: 0.95 })
        );
        carpet.rotation.x = -Math.PI / 2;
        carpet.position.set(0, slabThickness + 0.045, corridorZ);
        carpet.receiveShadow = true;
        fGroup.add(carpet);
      }

      // Exterior Front Balcony with Glass/Metal Railing on Upper Floors (f >= 2)
      if (f >= 2) {
        const balc = new THREE.Mesh(
          new THREE.BoxGeometry(5.2, 0.16, 1.3),
          new THREE.MeshStandardMaterial({
            map: concreteTex,
            color: "#cbd5e1",
          })
        );
        balc.position.set(0, slabThickness / 2, project.footprintD / 2 + 0.65);
        balc.castShadow = true;
        fGroup.add(balc);

        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(5.2, 0.9, 0.08),
          new THREE.MeshStandardMaterial({
            color: "#38bdf8",
            transparent: true,
            opacity: 0.42,
          })
        );
        rail.position.set(0, slabThickness + 0.45, project.footprintD / 2 + 1.26);
        fGroup.add(rail);

        const topBar = new THREE.Mesh(
          new THREE.BoxGeometry(5.26, 0.08, 0.12),
          new THREE.MeshStandardMaterial({ color: "#1e293b", metalness: 0.5 })
        );
        topBar.position.set(0, slabThickness + 0.92, project.footprintD / 2 + 1.26);
        fGroup.add(topBar);
      }

      // Interactive Room Pads + Floating Sprite Badges
      const roomPads: Array<{ roomId: string; mesh: THREE.Mesh }> = [];
      const roomSprites: Array<{ roomId: string; sprite: THREE.Sprite }> = [];

      for (const r of floorRooms) {
        const bounds = geometryToBoundsMeters(r.geometryMm);
        const meta = ROOM_STATUS_META[r.status];
        const padMat = new THREE.MeshStandardMaterial({
          color: meta.hex3d,
          emissive: meta.hex3d,
          emissiveIntensity: 0.18,
          transparent: true,
          opacity: 0.42,
          roughness: 0.5,
        });
        const pad = new THREE.Mesh(
          new THREE.PlaneGeometry(Math.max(0.5, bounds.w - 0.3), Math.max(0.5, bounds.d - 0.3)),
          padMat
        );
        pad.rotation.x = -Math.PI / 2;
        pad.position.set(
          bounds.x,
          slabThickness + 0.04,
          bounds.z
        );
        pad.userData = { roomId: r.id };
        fGroup.add(pad);
        roomPads.push({ roomId: r.id, mesh: pad });

        const spriteTex = makeRoomBadgeTexture(r);
        const spriteMat = new THREE.SpriteMaterial({
          map: spriteTex,
          transparent: true,
        });
        const sprite = new THREE.Sprite(spriteMat);
        sprite.scale.set(2.5, 0.7, 1);
        sprite.position.set(bounds.x, floorH - 0.55, bounds.z);
        fGroup.add(sprite);
        roomSprites.push({ roomId: r.id, sprite });
      }

      // Defect Pins
      for (const def of floorDefects) {
        const pinColor =
          def.severity === "high"
            ? "#ef4444"
            : def.severity === "medium"
              ? "#f59e0b"
              : "#38bdf8";
        const pinMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 18, 18),
          new THREE.MeshStandardMaterial({
            color: pinColor,
            emissive: pinColor,
            emissiveIntensity: 0.7,
          })
        );
        pinMesh.position.set(def.pos3d.x, def.pos3d.yOffset, def.pos3d.z);
        pinMesh.userData = { defectId: def.id };
        pinMesh.visible = false;
        fGroup.add(pinMesh);
        builtDefectMeshes.push({
          id: def.id,
          mesh: pinMesh,
          floor: f,
          baseY: def.pos3d.yOffset,
        });
      }

      builtFloors.push({
        floor: f,
        group: fGroup,
        columns,
        beams,
        slab,
        wallMeshes,
        heatmapOverlay,
        ghostEdges,
        roomPads,
        roomSprites,
        walkSigns,
        walkWalls,
        removableWall: f === 1 ? removableWall : undefined,
      });
    }

    // --- Rooftop Parapet Walls, Pakistani Stair Mumty & Water Tank ---
    const roofGroup = new THREE.Group();
    const roofBaseY = 0.35 + project.totalFloors * floorH;
    roofGroup.position.y = roofBaseY;

    const roofSlab = new THREE.Mesh(
      new THREE.BoxGeometry(
        project.footprintW + 0.2,
        0.22,
        project.footprintD + 0.2
      ),
      new THREE.MeshStandardMaterial({ map: concreteTex, color: "#cbd5e1" })
    );
    roofSlab.position.y = 0.11;
    roofSlab.castShadow = true;
    roofSlab.receiveShadow = true;
    roofGroup.add(roofSlab);

    // Parapet Walls
    const parapetMat = new THREE.MeshStandardMaterial({
      map: plasterTex,
      color: "#f1f5f9",
    });
    const paraDefs = [
      { x: 0, z: -project.footprintD / 2, w: project.footprintW + 0.2, d: 0.2 },
      { x: 0, z: project.footprintD / 2, w: project.footprintW + 0.2, d: 0.2 },
      { x: -project.footprintW / 2, z: 0, w: 0.2, d: project.footprintD },
      { x: project.footprintW / 2, z: 0, w: 0.2, d: project.footprintD },
    ];
    for (const pd of paraDefs) {
      const pm = new THREE.Mesh(
        new THREE.BoxGeometry(pd.w, 0.95, pd.d),
        parapetMat
      );
      pm.position.set(pd.x, 0.22 + 0.475, pd.z);
      pm.castShadow = true;
      roofGroup.add(pm);
    }

    const hasMumty = project.specs?.hasMumty !== false;

    if (hasMumty) {
      // Stair Mumty Room
      const mumty = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 2.4, 3.6),
        new THREE.MeshStandardMaterial({ map: plasterTex, color: "#f8fafc" })
      );
      mumty.position.set(
        -project.footprintW / 4,
        0.22 + 1.2,
        -project.footprintD / 4
      );
      mumty.castShadow = true;
      roofGroup.add(mumty);
    }

    const tankBaseY = hasMumty ? 0.22 + 2.4 : 0.22;

    // Overhead Water Tank (Blue/Grey Tank on Mumty or Roof)
    const tankStand = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.35, 1.7),
      new THREE.MeshStandardMaterial({ color: "#64748b" })
    );
    tankStand.position.set(
      -project.footprintW / 4,
      tankBaseY + 0.175,
      -project.footprintD / 4
    );
    roofGroup.add(tankStand);

    const waterTank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.72, 0.72, 1.35, 18),
      new THREE.MeshStandardMaterial({ color: "#0284c7", roughness: 0.4 })
    );
    waterTank.position.set(
      -project.footprintW / 4,
      tankBaseY + 0.35 + 0.675,
      -project.footprintD / 4
    );
    waterTank.castShadow = true;
    roofGroup.add(waterTank);

    buildingRoot.add(roofGroup);
    roofGroupRef.current = roofGroup;

    // --- Illegal Extra Floor Group ---
    const extraGroup = new THREE.Group();
    extraGroup.position.y = roofBaseY;
    extraGroup.visible = false;

    const illegalSlab = new THREE.Mesh(
      new THREE.BoxGeometry(project.footprintW, slabThickness, project.footprintD),
      new THREE.MeshStandardMaterial({
        color: "#f43f5e",
        emissive: "#9f1239",
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0.65,
      })
    );
    illegalSlab.position.y = slabThickness / 2;
    extraGroup.add(illegalSlab);

    for (const cx of colXs) {
      for (const cz of colZs) {
        const ec = new THREE.Mesh(
          new THREE.BoxGeometry(0.34, floorH - slabThickness, 0.34),
          new THREE.MeshStandardMaterial({
            color: "#fb7185",
            transparent: true,
            opacity: 0.75,
          })
        );
        ec.position.set(cx, slabThickness + (floorH - slabThickness) / 2, cz);
        extraGroup.add(ec);
      }
    }

    const illegalRoof = new THREE.Mesh(
      new THREE.BoxGeometry(project.footprintW, 0.18, project.footprintD),
      new THREE.MeshStandardMaterial({
        color: "#e11d48",
        transparent: true,
        opacity: 0.45,
      })
    );
    illegalRoof.position.y = floorH;
    extraGroup.add(illegalRoof);

    buildingRoot.add(extraGroup);
    extraFloorGroupRef.current = extraGroup;

    floorRefsList.current = builtFloors;
    defectMeshesRef.current = builtDefectMeshes;

    // --- Pointer Handling: Orbit Click Selection + Walk Mode Drag Look-Around ---
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onPointerDown = (ev: PointerEvent) => {
      downPos = { x: ev.clientX, y: ev.clientY };
      if (liveStateRef.current.walkMode) {
        walkDragRef.current = {
          dragging: true,
          lastX: ev.clientX,
          lastY: ev.clientY,
        };
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (!liveStateRef.current.walkMode || !walkDragRef.current.dragging) {
        return;
      }
      const dx = ev.clientX - walkDragRef.current.lastX;
      const dy = ev.clientY - walkDragRef.current.lastY;
      walkDragRef.current.lastX = ev.clientX;
      walkDragRef.current.lastY = ev.clientY;

      walkLookRef.current.yaw -= dx * 0.0045;
      walkLookRef.current.pitch = Math.max(
        -Math.PI / 4,
        Math.min(Math.PI / 4, walkLookRef.current.pitch - dy * 0.0035)
      );
    };

    const onPointerUp = (ev: PointerEvent) => {
      walkDragRef.current.dragging = false;
      if (liveStateRef.current.walkMode) return;

      const dx = ev.clientX - downPos.x;
      const dy = ev.clientY - downPos.y;
      if (Math.hypot(dx, dy) > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      if (liveStateRef.current.lens === "heatmap") {
        const pinObjs = defectMeshesRef.current
          .filter((d) => d.mesh.visible)
          .map((d) => d.mesh);
        const pinHits = raycaster.intersectObjects(pinObjs, false);
        if (pinHits.length > 0) {
          const hitId = pinHits[0].object.userData?.defectId;
          if (hitId) {
            setSelectedDefectId(hitId);
            return;
          }
        }
      }

      const roomObjs = floorRefsList.current
        .filter((fg) => fg.group.visible)
        .flatMap((fg) => fg.roomPads.map((rm) => rm.mesh));
      const roomHits = raycaster.intersectObjects(roomObjs, false);
      if (roomHits.length > 0) {
        const roomId = roomHits[0].object.userData?.roomId;
        if (roomId) {
          selectRoom(roomId, true);
        }
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const onKeyDown = (e: KeyboardEvent) => {
      keysPressedRef.current[e.key.toLowerCase()] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    // --- Main Animation Loop ---
    let rafId = 0;
    const startMs = performance.now();
    const tempVec = new THREE.Vector3();
    let frameCounter = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = (performance.now() - startMs) * 0.001;
      const st = liveStateRef.current;
      const floorCount = st.project.totalFloors;

      // Update Floor Groups, Textures, X-Ray Lenses & Seismic Sway
      for (const fg of floorRefsList.current) {
        const isVisible = st.visibleFloors[fg.floor] ?? true;
        fg.group.visible = isVisible;
        if (!isVisible) continue;

        const targetY =
          0.35 + (fg.floor - 1) * (floorH + st.explodeFactor * 2.4);
        fg.group.position.y += (targetY - fg.group.position.y) * 0.16;

        if (fg.removableWall) {
          fg.removableWall.visible = !st.wallRemoved;
        }

        const fPct = st.floorProgressMap[fg.floor] ?? 0;
        const isUnfinished = fPct < 40;
        const slabMat = fg.slab.material as THREE.MeshStandardMaterial;

        // Wall textures & transparency by Lens
        for (const wm of fg.wallMeshes) {
          if (fg.removableWall && wm === fg.removableWall && st.wallRemoved) {
            continue;
          }
          const wMat = wm.material as THREE.MeshStandardMaterial;
          const wallProgress =
            typeof wm.userData.roomProgress === "number"
              ? wm.userData.roomProgress
              : fPct;
          const wallUnfinished = wallProgress < 50;
          if (st.lens === "build") {
            wMat.map = wallUnfinished
              ? brickTex
              : wm.userData.roomType === "bathroom" && wallProgress > 80
                ? tileTex
                : plasterTex;
            wMat.color.set(wallUnfinished ? "#ffffff" : wallProgress > 80 ? "#fffdf7" : "#f8fafc");
            wMat.opacity = wallUnfinished ? 0.78 : 0.96;
          } else if (st.lens === "heatmap") {
            wMat.map = plasterTex;
            wMat.color.set("#cbd5e1");
            wMat.opacity = 0.35;
          } else {
            wMat.map = plasterTex;
            wMat.color.set("#e2e8f0");
            wMat.opacity = 0.22;
          }
          wMat.needsUpdate = true;
        }

        slabMat.opacity =
          st.lens === "build" && isUnfinished
            ? 0.55
            : st.lens === "seismic"
              ? 0.48
              : 1.0;
        fg.ghostEdges.visible =
          (st.lens === "build" && isUnfinished) || st.lens === "seismic";

        // Room Pads & Sprites
        for (const rm of fg.roomPads) {
          const roomObj = st.project.rooms.find((r) => r.id === rm.roomId);
          const rmMat = rm.mesh.material as THREE.MeshStandardMaterial;
          if (roomObj) {
            const hex = ROOM_STATUS_META[roomObj.status].hex3d;
            rmMat.color.set(hex);
            rmMat.emissive.set(hex);
          }
          const isSel = rm.roomId === st.selectedRoomId;
          rm.mesh.visible = st.lens === "build" && !st.walkMode;
          rmMat.opacity = isSel ? 0.58 : 0.34;
          rmMat.emissiveIntensity = isSel ? 0.45 : 0.16;
        }

        for (const sp of fg.roomSprites) {
          sp.sprite.visible = st.lens === "build" && !st.walkMode;
        }
        for (const sign of fg.walkSigns) {
          sign.visible = st.walkMode && fg.floor === st.walkFloor;
        }

        // Lens 2 Heatmap
        fg.heatmapOverlay.visible = st.lens === "heatmap";

        // Illustrative motion only; this does not calculate structural response.
        const heightRatio = fg.floor / Math.max(1, floorCount);

        if (st.lens === "seismic" && st.seismicRunning) {
          const depthFactor =
            0.3 + 0.7 * Math.exp(-st.focalDepthKm / 100);
          const intensityFactor = 0.008 + (st.siteMmi / 10) * 0.42;
          const swayAmp =
            intensityFactor * depthFactor * Math.pow(heightRatio, 1.25);
          const waveFrequency =
            3 + (250 - st.focalDepthKm) / 45 + (st.siteMmi - 1) * 0.18;
          fg.group.position.x =
            Math.sin(elapsed * waveFrequency - fg.floor * 0.42) * swayAmp;
          fg.group.position.z =
            Math.sin(elapsed * waveFrequency * 0.62 - fg.floor * 0.2) *
            swayAmp *
            0.12;
        } else {
          fg.group.position.x += (0 - fg.group.position.x) * 0.18;
          fg.group.position.z += (0 - fg.group.position.z) * 0.18;
        }

        for (const col of fg.columns) {
          const cMat = col.material as THREE.MeshStandardMaterial;
          cMat.color.set("#cbd5e1");
          cMat.emissive.set("#000000");
          cMat.opacity = 1;
        }
        for (const beam of fg.beams) {
          const bMat = beam.material as THREE.MeshStandardMaterial;
          bMat.color.set("#cbd5e1");
          bMat.opacity = 1;
        }
      }

      // Roof & Extra Floor Position
      const topY =
        0.35 +
        floorCount * (floorH + st.explodeFactor * 2.4) +
        (st.extraFloorAdded ? floorH + st.explodeFactor * 2.4 : 0);
      if (roofGroupRef.current) {
        roofGroupRef.current.position.y +=
          (topY - roofGroupRef.current.position.y) * 0.16;
      }
      if (extraFloorGroupRef.current) {
        extraFloorGroupRef.current.visible = st.extraFloorAdded;
        const targetExtraY =
          0.35 + floorCount * (floorH + st.explodeFactor * 2.4);
        extraFloorGroupRef.current.position.y +=
          (targetExtraY - extraFloorGroupRef.current.position.y) * 0.16;
        if (st.lens === "seismic" && st.seismicRunning && st.extraFloorAdded) {
          const depthFactor =
            0.3 + 0.7 * Math.exp(-st.focalDepthKm / 100);
          const intensityFactor = 0.008 + (st.siteMmi / 10) * 0.42;
          const waveFrequency =
            3 + (250 - st.focalDepthKm) / 45 + (st.siteMmi - 1) * 0.18;
          extraFloorGroupRef.current.position.x =
            Math.sin(elapsed * waveFrequency - (floorCount + 1) * 0.42) *
            intensityFactor *
            depthFactor;
        } else {
          extraFloorGroupRef.current.position.x = 0;
        }
      }

      // Defect Pins
      for (const dp of defectMeshesRef.current) {
        const defObj = st.project.defects.find((d) => d.id === dp.id);
        const floorVisible = st.visibleFloors[dp.floor] ?? true;
        dp.mesh.visible =
          st.lens === "heatmap" &&
          floorVisible &&
          !(defObj?.resolved ?? false);
        if (dp.mesh.visible) {
          const pulse = 1 + 0.18 * Math.sin(elapsed * 4.5);
          dp.mesh.scale.setScalar(pulse);
          dp.mesh.position.y = dp.baseY + 0.1 * Math.sin(elapsed * 2.5);
        }
      }

      // --- CRITICAL WALK MODE CAMERA LOGIC (ZERO UPWARD FLOATING) ---
      if (st.walkMode) {
        // Strictly ensure OrbitControls stays disabled & NEVER call controls.update()
        if (controls.enabled) controls.enabled = false;

        // 1. Flat XZ Movement Only (Zero Y component!)
        const keys = keysPressedRef.current;
        const moveSpeed = 0.1;
        const turnSpeed = 0.032;

        if (keys["arrowleft"] || keys["q"]) walkLookRef.current.yaw += turnSpeed;
        if (keys["arrowright"] || keys["e"]) walkLookRef.current.yaw -= turnSpeed;

        // Forward vector in XZ plane from yaw (camera looks down -Z when yaw = 0)
        const forwardX = -Math.sin(walkLookRef.current.yaw);
        const forwardZ = -Math.cos(walkLookRef.current.yaw);
        const rightX = Math.cos(walkLookRef.current.yaw);
        const rightZ = -Math.sin(walkLookRef.current.yaw);

        let moveX = 0;
        let moveZ = 0;
        if (keys["w"] || keys["arrowup"]) {
          moveX += forwardX * moveSpeed;
          moveZ += forwardZ * moveSpeed;
        }
        if (keys["s"] || keys["arrowdown"]) {
          moveX -= forwardX * moveSpeed;
          moveZ -= forwardZ * moveSpeed;
        }
        if (keys["a"]) {
          moveX -= rightX * moveSpeed;
          moveZ -= rightZ * moveSpeed;
        }
        if (keys["d"]) {
          moveX += rightX * moveSpeed;
          moveZ += rightZ * moveSpeed;
        }

        const boundX = st.project.footprintW / 2 - 0.65;
        const boundZ = st.project.footprintD / 2 - 0.65;
        const bOffX = st.project.specs?.buildingOffsetXM ?? 0;
        const bOffZ = st.project.specs?.buildingOffsetZM ?? -0.8;
        const activeWalkFloor = floorRefsList.current.find(
          (floor) => floor.floor === st.walkFloor
        );
        const blocksInteriorWall = (nextX: number, nextZ: number) => {
          if (!activeWalkFloor) return false;
          const previousX = camera.position.x - bOffX;
          const previousZ = camera.position.z - bOffZ;
          const localX = nextX - bOffX;
          const localZ = nextZ - bOffZ;
          return activeWalkFloor.walkWalls.some((wall) => {
            const previousAxis = wall.orientation === "x" ? previousX : previousZ;
            const nextAxis = wall.orientation === "x" ? localX : localZ;
            const crossed =
              (previousAxis < wall.position && nextAxis >= wall.position) ||
              (previousAxis > wall.position && nextAxis <= wall.position);
            if (!crossed) return false;
            const alongWall =
              wall.orientation === "x" ? localZ : localX;
            if (alongWall < wall.start + 0.3 || alongWall > wall.end - 0.3) {
              return false;
            }
            return !(
              alongWall >= wall.openingStart + 0.25 &&
              alongWall <= wall.openingEnd - 0.25
            );
          });
        };
        const candidateX = Math.max(
          bOffX - boundX,
          Math.min(bOffX + boundX, camera.position.x + moveX)
        );
        if (!blocksInteriorWall(candidateX, camera.position.z)) {
          camera.position.x = candidateX;
        }
        const candidateZ = Math.max(
          bOffZ - boundZ,
          Math.min(bOffZ + boundZ, camera.position.z + moveZ)
        );
        if (!blocksInteriorWall(camera.position.x, candidateZ)) {
          camera.position.z = candidateZ;
        }

        // 2. Hard Eye-Level Y Lock on EVERY frame (impossible to float up!)
        const activeFloorSlabTopY =
          0.35 +
          (st.walkFloor - 1) * (floorH + st.explodeFactor * 2.4) +
          slabThickness;
        camera.position.y = activeFloorSlabTopY + 1.65;

        // 3. Apply clean yaw/pitch rotation (clamped pitch, zero roll)
        camera.rotation.y = walkLookRef.current.yaw;
        camera.rotation.x = walkLookRef.current.pitch;
        camera.rotation.z = 0;
        if (frameCounter % 8 === 0) {
          setWalkPosition({
            x: camera.position.x - bOffX,
            z: camera.position.z - bOffZ,
            yaw: walkLookRef.current.yaw,
            floor: st.walkFloor,
          });
        }
      } else {
        if (!controls.enabled) controls.enabled = true;
        controls.update();
      }

      renderer.render(scene, camera);

      frameCounter++;
      if (st.lens === "heatmap" && frameCounter % 3 === 0) {
        const w = container.clientWidth || 800;
        const h = container.clientHeight || 540;
        const nextCoords = defectMeshesRef.current.map((dp) => {
          if (!dp.mesh.visible) {
            return { id: dp.id, x: 0, y: 0, visible: false };
          }
          dp.mesh.getWorldPosition(tempVec);
          tempVec.project(camera);
          const visible = tempVec.z < 1 && tempVec.z > -1;
          return {
            id: dp.id,
            x: (tempVec.x * 0.5 + 0.5) * w,
            y: (-tempVec.y * 0.5 + 0.5) * h,
            visible,
          };
        });
        setPinScreenCoords(nextCoords);
      }
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      domEl.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      skyTex.dispose();
      concreteTex.dispose();
      plasterTex.dispose();
      brickTex.dispose();
      tileTex.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      floorRefsList.current = [];
      defectMeshesRef.current = [];
    };
    // Rebuild for plan/structure changes, not unrelated budget or workflow updates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    scale,
    project.rooms,
    project.footprintW,
    project.footprintD,
    project.totalFloors,
    project.floorHeightM,
    project.specs,
    project.defects,
    selectRoom,
    setSelectedDefectId,
  ]);

  // Handle Entering / Exiting Walk Mode & Switching Floors While Walking
  useEffect(() => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;

    if (walkMode) {
      ctrl.enabled = false;
      const bOffX = project.specs?.buildingOffsetXM ?? 0;
      const bOffZ = project.specs?.buildingOffsetZM ?? -0.8;
      const slabTopY =
        0.35 +
        (walkFloor - 1) * (project.floorHeightM + explodeFactor * 2.4) +
        0.22;
      // Only reset XZ + look orientation when first entering walk mode
      if (!prevWalkModeRef.current) {
        cam.position.set(bOffX, slabTopY + 1.65, bOffZ + 2.5);
        cam.lookAt(bOffX, slabTopY + 1.65, bOffZ - 2.0);
        walkLookRef.current = { yaw: 0, pitch: 0 };
      } else {
        cam.position.y = slabTopY + 1.65;
      }
      prevWalkModeRef.current = true;
    } else {
      if (prevWalkModeRef.current) {
        // Exiting walk mode: restore orbit camera cleanly
        ctrl.enabled = true;
        const pose = computeOrbitCameraPose({
          totalFloors: project.totalFloors,
          floorHeightM: project.floorHeightM,
          footprintW: project.footprintW,
          footprintD: project.footprintD,
          specs: project.specs,
        });
        cam.position.copy(pose.camPos);
        ctrl.target.copy(pose.target);
        ctrl.update();
      }
      prevWalkModeRef.current = false;
    }
  }, [walkMode, walkFloor, project.floorHeightM, project.totalFloors, project.footprintW, project.footprintD, project.specs, explodeFactor, scale]);

  // Focus Floor from Copilot / Dashboard Jump
  useEffect(() => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl || walkMode || !cameraFocusFloor) return;

    const bOffX = project.specs?.buildingOffsetXM ?? 0;
    const bOffZ = project.specs?.buildingOffsetZM ?? -0.8;
    const span = Math.max(project.footprintW, project.footprintD);
    const targetY =
      0.35 +
      (cameraFocusFloor - 1) * (project.floorHeightM + explodeFactor * 2.4) +
      1.5;
    cam.position.set(bOffX + span * 1.05, targetY + 6, bOffZ + span * 1.15);
    ctrl.target.set(bOffX, targetY, bOffZ);
    ctrl.update();
  }, [
    cameraFocusNonce,
    cameraFocusFloor,
    walkMode,
    project.floorHeightM,
    project.footprintW,
    project.footprintD,
    project.specs,
    explodeFactor,
    scale,
  ]);

  const resetCamera = () => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    setWalkMode(false);
    ctrl.enabled = true;
    const pose = computeOrbitCameraPose(project);
    cam.position.copy(pose.camPos);
    ctrl.target.copy(pose.target);
    ctrl.update();
  };

  const holdWalkKey = (key: string, down: boolean) => {
    keysPressedRef.current[key] = down;
  };

  const tapWalkKey = (key: string) => {
    keysPressedRef.current[key] = true;
    setTimeout(() => {
      keysPressedRef.current[key] = false;
    }, 220);
  };

  const selectedDefect = useMemo(
    () => project.defects.find((d) => d.id === selectedDefectId) || null,
    [project.defects, selectedDefectId]
  );

  const selectedRoomObj = useMemo(
    () => project.rooms.find((r) => r.id === selectedRoomId),
    [project.rooms, selectedRoomId]
  );

  const zoneInfo = SEISMIC_ZONES[seismicZone];
  const activeCity =
    PAKISTANI_CITIES.find(
      (city) => city.city === selectedCity && city.zone === seismicZone
    ) ??
    PAKISTANI_CITIES.find((city) => city.zone === seismicZone) ??
    PAKISTANI_CITIES[0];
  const activeSourcePreset =
    HISTORICAL_SHAKE_PRESETS.find(
      (preset) => preset.id === sourcePresetId
    ) ?? HISTORICAL_SHAKE_PRESETS[0];
  const epicentralDistanceKm = haversineDistanceKm(
    activeCity.latitude,
    activeCity.longitude,
    activeSourcePreset.latitude,
    activeSourcePreset.longitude
  );
  const hypocentralDistanceKm = Math.sqrt(
    epicentralDistanceKm ** 2 + focalDepthKm ** 2
  );
  const indicativePga = INDICATIVE_PGA_PERCENT_G[siteMmi - 1];
  const indicativePgaLabel = indicativePga
    ? `${indicativePga[0]}–${indicativePga[1]} %g`
    : "<0.1 %g";
  const waveformAmplitude = 2 + siteMmi * 1.15;
  const waveformPath = Array.from({ length: 33 }, (_, index) => {
    const x = (index / 32) * 240;
    const burst = Math.exp(-((index - 16) ** 2) / 42);
    const y = 24 - Math.sin(index * 1.55) * waveformAmplitude * burst;
    return `${index === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(" ");
  const floors = Array.from({ length: project.totalFloors }, (_, i) => i + 1);
  const walkRooms = project.rooms.filter((room) => room.floor === walkPosition.floor);
  const currentWalkRoom = walkRooms.find((room) => {
    const bounds = geometryToBoundsMeters(room.geometryMm);
    return (
      walkPosition.x >= bounds.x - bounds.w / 2 &&
      walkPosition.x <= bounds.x + bounds.w / 2 &&
      walkPosition.z >= bounds.z - bounds.d / 2 &&
      walkPosition.z <= bounds.z + bounds.d / 2
    );
  });
  const facingWalkRoom = walkRooms
    .map((room) => {
      const bounds = geometryToBoundsMeters(room.geometryMm);
      const dx = bounds.x - walkPosition.x;
      const dz = bounds.z - walkPosition.z;
      const forwardX = -Math.sin(walkPosition.yaw);
      const forwardZ = -Math.cos(walkPosition.yaw);
      const ahead = dx * forwardX + dz * forwardZ;
      return { room, distance: Math.hypot(dx, dz), ahead };
    })
    .filter((entry) => entry.ahead > 0.1)
    .sort((a, b) => a.distance - b.distance)[0]?.room;
  const walkRoomLabel = currentWalkRoom?.name ?? "Corridor";
  const facingRoomLabel = facingWalkRoom?.name ?? "Corridor";
  const miniScale = Math.min(208 / project.footprintW, 148 / project.footprintD);

  return (
    <div className="flex flex-col gap-4">
      {/* Main Daylight 3D Viewport */}
      <div className="relative h-[580px] w-full overflow-hidden rounded-2xl border border-slate-800 bg-sky-200 shadow-2xl">
        <div ref={mountRef} className="h-full w-full" />

        {walkMode && (
          <>
            <div className="absolute top-16 left-1/2 z-20 -translate-x-1/2 rounded-full border border-emerald-300/50 bg-slate-950/90 px-4 py-2 text-center text-xs font-bold text-white shadow-xl backdrop-blur-md">
              You are in: <span className="text-emerald-300">{walkRoomLabel}</span>
              <span className="mx-2 text-slate-400">→</span>
              Facing: <span className="text-sky-300">{facingRoomLabel}</span>
            </div>
            <div className="absolute bottom-4 left-4 z-20 w-60 rounded-2xl border border-slate-300 bg-white/95 p-2 shadow-xl backdrop-blur dark:border-slate-700 dark:bg-slate-950/95">
              <div className="mb-1 flex items-center justify-between px-1 text-[10px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                <span>Floor {walkPosition.floor} · Live plan</span>
                <span>North ↑</span>
              </div>
              <svg
                viewBox="0 0 240 180"
                role="img"
                aria-label={`Live mini-map, you are in ${walkRoomLabel} facing ${facingRoomLabel}`}
                className="w-full rounded-lg bg-slate-50 dark:bg-slate-900"
              >
                <rect x="16" y="16" width={project.footprintW * miniScale} height={project.footprintD * miniScale} fill="#fff" stroke="#334155" strokeWidth="3" />
                {walkRooms.map((room) => {
                  const bounds = geometryToBoundsMeters(room.geometryMm);
                  return (
                    <g key={room.id}>
                      <rect
                        x={16 + (bounds.x - bounds.w / 2 + project.footprintW / 2) * miniScale}
                        y={16 + (bounds.z - bounds.d / 2 + project.footprintD / 2) * miniScale}
                        width={bounds.w * miniScale}
                        height={bounds.d * miniScale}
                        fill="#eff6ff"
                        stroke="#64748b"
                        strokeWidth="1.5"
                      />
                      <text
                        x={16 + (bounds.x + project.footprintW / 2) * miniScale}
                        y={16 + (bounds.z + project.footprintD / 2) * miniScale}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="#334155"
                        fontSize="7"
                        fontWeight="bold"
                      >
                        {room.name.slice(0, 12)}
                      </text>
                    </g>
                  );
                })}
                {(() => {
                  const x = 16 + (walkPosition.x + project.footprintW / 2) * miniScale;
                  const y = 16 + (walkPosition.z + project.footprintD / 2) * miniScale;
                  const dx = -Math.sin(walkPosition.yaw);
                  const dy = -Math.cos(walkPosition.yaw);
                  const sideX = -dy * 4;
                  const sideY = dx * 4;
                  return (
                    <g>
                      <path d={`M ${x} ${y} L ${x + dx * 25 + sideX} ${y + dy * 25 + sideY} L ${x + dx * 25 - sideX} ${y + dy * 25 - sideY} Z`} fill="#0ea5e9" opacity="0.28" />
                      <circle cx={x} cy={y} r="4" fill="#0284c7" stroke="#fff" strokeWidth="2" />
                    </g>
                  );
                })()}
              </svg>
            </div>
          </>
        )}

        {/* 3 Big Visual X-Ray Mode Buttons (Right Over the 3D Building) */}
        <div className="absolute top-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-2xl border border-slate-700/80 bg-slate-900/92 p-1.5 shadow-xl backdrop-blur-md">
          {(
            [
              { id: "build", label: t.workProgressLens, icon: Box },
              { id: "heatmap", label: t.cracksLens, icon: Flame },
              { id: "seismic", label: t.earthquakeLens, icon: Activity },
            ] as Array<{ id: TwinLens; label: string; icon: typeof Box }>
          ).map((item) => {
            const Icon = item.icon;
            const active = lens === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setLens(item.id);
                  if (item.id !== "heatmap") setSelectedDefectId(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold whitespace-nowrap transition ${
                  active
                    ? item.id === "heatmap"
                      ? "bg-amber-500 text-slate-950"
                      : item.id === "seismic"
                        ? "bg-rose-500 text-white"
                        : "bg-sky-500 text-slate-950"
                    : "text-slate-200 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Floating Clickable Defect Pins (Lens 2) */}
        {lens === "heatmap" &&
          pinScreenCoords.map((pin) => {
            if (!pin.visible) return null;
            const def = project.defects.find((d) => d.id === pin.id);
            if (!def || def.resolved) return null;
            return (
              <button
                key={pin.id}
                onClick={() => setSelectedDefectId(def.id)}
                style={{ left: `${pin.x}px`, top: `${pin.y}px` }}
                className={`absolute z-10 -translate-x-1/2 -translate-y-full rounded-full border px-2.5 py-1 text-[11px] font-extrabold shadow-lg transition hover:scale-105 ${
                  def.severity === "high"
                    ? "border-rose-200 bg-rose-600 text-white"
                    : def.severity === "medium"
                      ? "border-amber-200 bg-amber-500 text-slate-950"
                      : "border-sky-200 bg-sky-500 text-slate-950"
                }`}
              >
                ⚠️ {def.category}: Room {def.roomId.replace("R-", "")}
              </button>
            );
          })}

        {/* Top-Left Viewport Tools: Explode, Floor Checkboxes, Walk Inside */}
        <div className="absolute top-16 left-3 z-10 flex w-60 flex-col gap-2.5 rounded-2xl border border-slate-700/80 bg-slate-900/92 p-3 text-xs text-slate-100 shadow-xl backdrop-blur-md">
          <div>
            <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-slate-300">
              <span className="flex items-center gap-1">
                <Layers className="h-3.5 w-3.5 text-sky-400" />
                Explode Floors
              </span>
              <span className="font-mono text-sky-300">
                {Math.round(explodeFactor * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={explodeFactor}
              onChange={(e) => setExplodeFactor(Number(e.target.value))}
              className="w-full accent-sky-400"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-slate-300">
              <span className="flex items-center gap-1">
                <Eye className="h-3.5 w-3.5 text-sky-400" />
                Show / Hide Floors
              </span>
              <button
                onClick={setAllFloorsVisible}
                className="text-[10px] font-bold text-sky-300 hover:underline"
              >
                Show All
              </button>
            </div>
            <div className="flex flex-wrap gap-1">
              {floors.map((f) => (
                <label
                  key={f}
                  className={`flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 font-mono text-[11px] font-bold transition ${
                    visibleFloors[f]
                      ? "bg-sky-500/20 text-sky-200 ring-1 ring-sky-500/50"
                      : "bg-slate-800 text-slate-500"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(visibleFloors[f])}
                    onChange={() => toggleFloorVisibility(f)}
                    className="hidden"
                  />
                  F{f}
                </label>
              ))}
            </div>
          </div>

          <div className="flex gap-1.5">
            <button
              onClick={() => setWalkMode(!walkMode)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-extrabold transition ${
                walkMode
                  ? "bg-rose-500 text-white"
                  : "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
              }`}
            >
              <Footprints className="h-3.5 w-3.5" />
              {walkMode ? t.exitWalkMode : t.walkInside}
            </button>
            <button
              onClick={resetCamera}
              title="Reset 3D View"
              className="rounded-xl border border-slate-700 bg-slate-800 p-2 text-slate-200 hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Bottom-Center Walk Mode Controls (Big Simple Buttons + Floor Switcher + Exit) */}
        {walkMode && (
          <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 flex-wrap items-center justify-center gap-3 rounded-2xl border border-emerald-500/50 bg-slate-900/95 px-4 py-3 text-xs text-white shadow-2xl backdrop-blur-md">
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-bold uppercase text-emerald-300">
                Walking Floor {walkFloor} (Drag mouse to look)
              </span>
              <div className="mt-1.5 flex items-center gap-1.5">
                <button
                  onMouseDown={() => holdWalkKey("a", true)}
                  onMouseUp={() => holdWalkKey("a", false)}
                  onMouseLeave={() => holdWalkKey("a", false)}
                  onClick={() => tapWalkKey("a")}
                  className="flex h-10 items-center gap-1 rounded-xl bg-slate-800 px-3 font-bold hover:bg-emerald-500 hover:text-slate-950"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Left
                </button>
                <button
                  onMouseDown={() => holdWalkKey("w", true)}
                  onMouseUp={() => holdWalkKey("w", false)}
                  onMouseLeave={() => holdWalkKey("w", false)}
                  onClick={() => tapWalkKey("w")}
                  className="flex h-10 items-center gap-1 rounded-xl bg-emerald-500 px-3 font-extrabold text-slate-950 hover:bg-emerald-400"
                >
                  <ArrowUp className="h-4 w-4" />
                  Forward
                </button>
                <button
                  onMouseDown={() => holdWalkKey("s", true)}
                  onMouseUp={() => holdWalkKey("s", false)}
                  onMouseLeave={() => holdWalkKey("s", false)}
                  onClick={() => tapWalkKey("s")}
                  className="flex h-10 items-center gap-1 rounded-xl bg-slate-800 px-3 font-bold hover:bg-emerald-500 hover:text-slate-950"
                >
                  <ArrowDown className="h-4 w-4" />
                  Back
                </button>
                <button
                  onMouseDown={() => holdWalkKey("d", true)}
                  onMouseUp={() => holdWalkKey("d", false)}
                  onMouseLeave={() => holdWalkKey("d", false)}
                  onClick={() => tapWalkKey("d")}
                  className="flex h-10 items-center gap-1 rounded-xl bg-slate-800 px-3 font-bold hover:bg-emerald-500 hover:text-slate-950"
                >
                  Right
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5 border-l border-slate-700 pl-3">
              <button
                onClick={() => setWalkFloor(walkFloor - 1)}
                disabled={walkFloor <= 1}
                className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold hover:bg-slate-700 disabled:opacity-40"
              >
                Down 1 Floor
              </button>
              <button
                onClick={() => setWalkFloor(walkFloor + 1)}
                disabled={walkFloor >= project.totalFloors}
                className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold hover:bg-slate-700 disabled:opacity-40"
              >
                Up 1 Floor
              </button>
              <button
                onClick={() => setWalkMode(false)}
                className="rounded-xl bg-rose-500 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-rose-400"
              >
                {t.exitWalkMode}
              </button>
            </div>
          </div>
        )}

        {/* Right Floating Card: Selected Room (Lens 1) OR Defect Inspection (Lens 2) */}
        {lens === "build" && !walkMode && selectedRoomObj && (
          <div className="absolute right-3 bottom-3 z-10 w-64 rounded-2xl border border-slate-700/80 bg-slate-900/92 p-3.5 text-xs text-slate-100 shadow-xl backdrop-blur-md">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-sky-300">
                Room {selectedRoomObj.code} • Floor {selectedRoomObj.floor}
              </span>
              <span className="font-mono font-extrabold text-white">
                {computeRoomProgress(selectedRoomObj)}%
              </span>
            </div>
            <div className="mt-1 font-bold text-white">
              {selectedRoomObj.name}
            </div>
            <div className="mt-1 text-[11px] text-slate-300">
              {selectedRoomObj.hasClash
                ? "⚠️ 2 teams booked at same time"
                : selectedRoomObj.photoVerified === "mismatch"
                  ? "🛑 Wrong photo — payment stopped"
                  : selectedRoomObj.activeTrades[0] || "Tap room in 3D to check"}
            </div>
            <button
              onClick={() => selectRoom(selectedRoomObj.id, true)}
              className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-3 py-2 text-[11px] font-extrabold text-slate-950 hover:bg-sky-400"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Open Room Tasks
            </button>
          </div>
        )}

        {lens === "heatmap" && selectedDefect && (
          <div className="absolute top-16 right-3 z-20 w-80 max-w-[calc(100%-1.5rem)] rounded-2xl border border-rose-500/50 bg-slate-900/95 p-4 text-xs text-slate-100 shadow-2xl backdrop-blur-md">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-rose-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-300">
                    {selectedDefect.severity.toUpperCase()}
                  </span>
                  <span className="font-mono text-[11px] font-bold text-sky-300">
                    Room {selectedDefect.roomId.replace("R-", "")}
                  </span>
                </div>
                <h4 className="mt-1 text-sm font-extrabold text-white">
                  {selectedDefect.title}
                </h4>
              </div>
              <button
                onClick={() => setSelectedDefectId(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-2.5">
              <YoloDefectPlate defect={selectedDefect} />
            </div>

            <p className="mt-2 text-[11px] leading-relaxed text-slate-300">
              {selectedDefect.description}
            </p>

            <div className="mt-3 flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 px-3 py-2">
              <span className="text-[11px] text-slate-400">Est. Repair Cost</span>
              <span className="font-mono text-xs font-extrabold text-amber-300">
                {formatPkr(selectedDefect.repairCostPkr)}
              </span>
            </div>

            <button
              onClick={() => toggleDefectResolved(selectedDefect.id)}
              disabled={isReadOnly}
              className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {selectedDefect.resolved ? "Fixed" : "Mark Fixed"}
            </button>
          </div>
        )}
      </div>

      {/* Earthquake scenarios, measured parameters, and illustrative motion */}
      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-rose-400" />
                <h3 className="text-sm font-extrabold text-white">
                  Earthquake Scenarios & Site Shaking
                </h3>
                <InfoPopover
                  title="Limits and source"
                  details="Historical source presets provide magnitude and focal depth. City-to-source distance uses approximate coordinates; MMI, PGA range, and Three.js movement are illustrative scenario controls, not measured site records or structural analysis."
                />
              </div>
              <p className="text-xs text-slate-400">
                Choose a Pakistani city and source scenario, then tune the source and site intensity.
              </p>
            </div>

            <button
              onClick={() => {
                if (lens !== "seismic") setLens("seismic");
                const next = !seismicRunning;
                setSeismicRunning(next);
                if (next) {
                  addLog(
                    "Illustrative Motion",
                    "seismic",
                    `Started an illustrative Mw ${magnitudeMw.toFixed(1)} scenario at ${focalDepthKm} km depth and MMI ${MMI_LEVELS[siteMmi - 1].roman} for ${activeCity.city}.`,
                    "info"
                  );
                }
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                seismicRunning
                  ? "bg-rose-500 text-white hover:bg-rose-400"
                  : "bg-sky-500 text-slate-950 hover:bg-sky-400"
              }`}
            >
              {seismicRunning ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  Stop Earthquake Shaking
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Start Earthquake Shaking
                </>
              )}
            </button>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="mb-2 flex items-center gap-2 text-[11px] font-bold text-slate-300">
              <MapPin className="h-3.5 w-3.5 text-sky-400" />
              Pakistani city · BCP-2021 zone
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PAKISTANI_CITIES.map((city) => (
                <button
                  key={city.city}
                  onClick={() => {
                    if (lens !== "seismic") setLens("seismic");
                    setSelectedCity(city.city);
                    setSeismicZone(city.zone);
                  }}
                  className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                    activeCity.city === city.city
                      ? "border-sky-400 bg-sky-500/15 text-sky-200"
                      : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500"
                  }`}
                >
                  {city.city} <span className="opacity-70">— Zone {city.zone}{city.zone === "4" ? " High" : ""}</span>
                </button>
              ))}
            </div>
            <div className="mt-3 border-t border-slate-800 pt-2">
              <div className="mb-1.5 text-[11px] font-bold text-slate-300">
                Historical source presets
              </div>
              <div className="flex flex-wrap gap-1.5">
                {HISTORICAL_SHAKE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => {
                      setSourcePresetId(preset.id);
                      setFocalDepthKm(preset.depthKm);
                      setMagnitudeMw(preset.magnitudeMw);
                      setPublishedShakePresetActive(true);
                      if (lens !== "seismic") setLens("seismic");
                    }}
                    className={`rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-bold transition ${
                      publishedShakePresetActive && sourcePresetId === preset.id
                        ? "border-amber-400 bg-amber-500/15 text-amber-200"
                        : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[10px] text-slate-500">
                Presets set source magnitude and depth only; site MMI / PGA remain scenario inputs, not published city ShakeMap readings.
              </p>
            </div>
          </div>

          <div className="grid gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3 sm:grid-cols-2">
            <label className="space-y-1.5 text-xs">
              <span className="flex justify-between font-bold text-slate-200">
                <span>Focal Depth (h)</span>
                <span className="font-mono text-sky-300">{focalDepthKm} km</span>
              </span>
              <input
                aria-label="Focal Depth (h) in km"
                type="range"
                min={5}
                max={250}
                step={1}
                value={focalDepthKm}
                onChange={(event) => {
                  setFocalDepthKm(Number(event.target.value));
                  setPublishedShakePresetActive(false);
                  if (lens !== "seismic") setLens("seismic");
                }}
                className="w-full accent-sky-500"
              />
              <span className="flex justify-between text-[10px] text-slate-500"><span>5 km · shallow</span><span>250 km · deep</span></span>
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="flex justify-between font-bold text-slate-200">
                <span>Magnitude (Mw)</span>
                <span className="font-mono text-amber-300">{magnitudeMw.toFixed(1)}</span>
              </span>
              <input
                aria-label="Earthquake Magnitude Mw"
                type="range"
                min={4}
                max={8.5}
                step={0.1}
                value={magnitudeMw}
                onChange={(event) => {
                  setMagnitudeMw(Number(event.target.value));
                  setPublishedShakePresetActive(false);
                  if (lens !== "seismic") setLens("seismic");
                }}
                className="w-full accent-amber-500"
              />
              <span className="flex justify-between text-[10px] text-slate-500"><span>Mw 4.0</span><span>Mw 8.5</span></span>
            </label>

            <label className="space-y-1.5 text-xs sm:col-span-2">
              <span className="flex justify-between font-bold text-slate-200">
                <span>Site Shaking Intensity (MMI)</span>
                <span className="font-mono text-rose-300">
                  MMI {MMI_LEVELS[siteMmi - 1].roman} · {MMI_LEVELS[siteMmi - 1].description}
                </span>
              </span>
              <input
                aria-label="Site Shaking Intensity MMI"
                type="range"
                min={1}
                max={10}
                step={1}
                value={siteMmi}
                onChange={(event) => {
                  setSiteMmi(Number(event.target.value));
                  setPublishedShakePresetActive(false);
                  if (lens !== "seismic") setLens("seismic");
                }}
                className="w-full accent-rose-500"
              />
              <span className="flex justify-between text-[10px] text-slate-500"><span>I · Not felt</span><span>X · Extreme</span></span>
            </label>
          </div>
        </div>

        {/* Measured scenario readout and safety what-if controls */}
        <div className="flex flex-col justify-between gap-3 lg:col-span-5">
          <div className="rounded-2xl border border-sky-400/40 bg-slate-950/90 p-4 text-slate-100 shadow-lg">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-sky-300">
                  Measured Seismic Readout
                </div>
                <div className="mt-1 text-sm font-extrabold text-white">
                  {activeCity.city} · BCP-2021 Zone {seismicZone}
                </div>
              </div>
              <span className={`rounded-full px-2 py-1 text-[9px] font-bold ${
                publishedShakePresetActive
                  ? "bg-amber-500/15 text-amber-200"
                  : "bg-slate-700 text-slate-200"
              }`}>
                {publishedShakePresetActive
                  ? `${activeSourcePreset.eventName} source preset`
                  : "Custom scenario"}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-slate-800 bg-slate-900 p-2.5">
                <div className="text-[10px] text-slate-400">Focal Depth (h)</div>
                <div className="mt-0.5 font-mono text-lg font-extrabold">{focalDepthKm} km</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900 p-2.5">
                <div className="text-[10px] text-slate-400">Epicentral Distance (D)</div>
                <div className="mt-0.5 font-mono text-lg font-extrabold">{epicentralDistanceKm.toFixed(1)} km</div>
              </div>
              <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 p-2.5">
                <div className="text-[10px] text-sky-200">Hypocentral Distance (R<sub>hyp</sub>)</div>
                <div className="mt-0.5 font-mono text-lg font-extrabold text-sky-100">{hypocentralDistanceKm.toFixed(1)} km</div>
                <div className="text-[9px] text-sky-200/75">√(D² + h²)</div>
              </div>
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5">
                <div className="text-[10px] text-amber-200">Source Magnitude (Mw)</div>
                <div className="mt-0.5 font-mono text-lg font-extrabold text-amber-100">{magnitudeMw.toFixed(1)}</div>
              </div>
              <div className="col-span-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-1">
                  <div className="text-[10px] font-bold uppercase tracking-wide text-rose-200">Site Intensity · distinct from Mw</div>
                  <div className="font-mono text-sm font-extrabold text-rose-100">MMI {MMI_LEVELS[siteMmi - 1].roman} · {MMI_LEVELS[siteMmi - 1].description}</div>
                </div>
                <div className="mt-1 text-[11px] text-rose-100/85">Indicative PGA attenuation range: <strong>{indicativePgaLabel}</strong></div>
              </div>
            </div>
            <div className="mt-3 rounded-lg border border-slate-800 bg-slate-900/80 p-2">
              <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-slate-300">
                <span className="inline-flex items-center gap-1.5"><Waves className="h-3.5 w-3.5 text-sky-300" />Live shaking waveform</span>
                <span className={seismicRunning ? "text-rose-300" : "text-slate-500"}>
                  {seismicRunning ? "SHAKING" : "STANDBY"}
                </span>
              </div>
              <svg viewBox="0 0 240 48" className="h-10 w-full" role="img" aria-label="Illustrative shaking waveform">
                <path d="M 0 24 H 240" stroke="#334155" strokeWidth="1" />
                <path
                  d={waveformPath}
                  fill="none"
                  stroke={seismicRunning ? "#fb7185" : "#38bdf8"}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={seismicRunning ? "seismic-wave-live" : ""}
                />
              </svg>
            </div>
            <p className="mt-2 text-[9px] leading-relaxed text-slate-400">
              Distances use approximate city-centre and event-source coordinates. PGA is an indicative range inferred from the selected MMI scenario, not a published ShakeMap reading.
            </p>
            <p className="mt-1 text-[9px] leading-relaxed text-slate-500">
              Code reference: {zoneInfo.technicalRef}; zone reference values are not the selected city’s live PGA.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
            <button
              onClick={() => {
                if (lens !== "seismic") setLens("seismic");
                const next = !wallRemoved;
                setWallRemoved(next);
                addLog(
                  "Massing Preview",
                  "seismic",
                  next
                    ? "Enabled a visual-only wall-removal massing preview."
                    : "Restored the original wall massing.",
                  "info"
                );
                if (next) {
                  pushToast(
                    "Concept preview only",
                    "This does not assess structural safety.",
                    "info"
                  );
                }
              }}
              className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-extrabold transition ${
                wallRemoved
                  ? "border-rose-500 bg-rose-500/20 text-rose-200"
                  : "border-slate-700 bg-slate-950/70 text-slate-200 hover:border-slate-500"
              }`}
            >
              <span className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-400" />
                Preview wall removed
              </span>
              <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-[10px]">
                {wallRemoved ? "ON" : "OFF"}
              </span>
            </button>

            <button
              onClick={() => {
                if (lens !== "seismic") setLens("seismic");
                const next = !extraFloorAdded;
                setExtraFloorAdded(next);
                addLog(
                  "Massing Preview",
                  "seismic",
                  next
                    ? "Enabled an illustrative extra-floor massing preview."
                    : "Removed the illustrative extra floor.",
                  "info"
                );
                if (next) {
                  pushToast(
                    "Concept preview only",
                    "Check approvals and have a qualified engineer assess proposed changes.",
                    "warning"
                  );
                }
              }}
              className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-extrabold transition ${
                extraFloorAdded
                  ? "border-rose-500 bg-rose-500/20 text-rose-200"
                  : "border-slate-700 bg-slate-950/70 text-slate-200 hover:border-slate-500"
              }`}
            >
              <span className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-rose-400" />
                + Preview extra floor
              </span>
              <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-[10px]">
                {extraFloorAdded ? "ON" : "OFF"}
              </span>
            </button>
          </div>

          <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-100">
            <div className="font-extrabold">Illustrative scenario only — no engineering verdict</div>
            <p className="mt-1 text-[11px] font-semibold leading-relaxed">
              Illustrates earthquake source geometry, site shaking parameters, and visual wave motion. Building structural capacity requires a separate licensed PEC structural assessment.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
