import { RoomData, RoomGeometryMm, RoomOpeningMm } from "@/types/buildops";

const MM_PER_M = 1000;

interface BoundsMeters {
  x: number;
  z: number;
  w: number;
  d: number;
}

export const HALLWAY_WIDTH_M = 1.2;

export function makeRoomGeometryMm(
  bounds: BoundsMeters,
  floorWidthM: number,
  floorDepthM: number,
  wallThicknessMm = 115
): RoomGeometryMm {
  const xMm = Math.round((bounds.x - bounds.w / 2) * MM_PER_M);
  const zMm = Math.round((bounds.z - bounds.d / 2) * MM_PER_M);
  const widthMm = Math.round(bounds.w * MM_PER_M);
  const depthMm = Math.round(bounds.d * MM_PER_M);
  const floorWidthMm = Math.round(floorWidthM * MM_PER_M);
  const floorDepthMm = Math.round(floorDepthM * MM_PER_M);
  const openings: RoomOpeningMm[] = [
    {
      id: "door-main",
      type: "door",
      wall: "south",
      offsetMm: Math.round((widthMm - 900) / 2),
      widthMm: 900,
      heightMm: 2100,
      sillHeightMm: 0,
    },
  ];

  const exteriorWalls: RoomOpeningMm["wall"][] = [];
  if (xMm <= -floorWidthMm / 2) exteriorWalls.push("west");
  if (xMm + widthMm >= floorWidthMm / 2) exteriorWalls.push("east");
  if (zMm <= -floorDepthMm / 2) exteriorWalls.push("south");
  if (zMm + depthMm >= floorDepthMm / 2) exteriorWalls.push("north");

  exteriorWalls.forEach((wall, index) => {
    if (wall === "south") return;
    const wallLength = wall === "north" ? widthMm : depthMm;
    const windowWidth = Math.min(1200, wallLength - 400);
    if (windowWidth <= 0) return;
    openings.push({
      id: `window-${wall}-${index + 1}`,
      type: "window",
      wall,
      offsetMm: Math.round((wallLength - windowWidth) / 2),
      widthMm: windowWidth,
      heightMm: 1200,
      sillHeightMm: 900,
    });
  });

  return { xMm, zMm, widthMm, depthMm, wallThicknessMm, openings };
}

function makeRoomGeometryWithDoor(
  bounds: BoundsMeters,
  floorWidthM: number,
  floorDepthM: number,
  doorWall: RoomOpeningMm["wall"]
): RoomGeometryMm {
  const geometry = makeRoomGeometryMm(bounds, floorWidthM, floorDepthM);
  const wallLength =
    doorWall === "north" || doorWall === "south"
      ? geometry.widthMm
      : geometry.depthMm;
  const doorWidthMm = 900;

  return {
    ...geometry,
    openings: [
      ...geometry.openings.filter((opening) => opening.type !== "door"),
      {
        id: "door-corridor",
        type: "door",
        wall: doorWall,
        offsetMm: Math.round((wallLength - doorWidthMm) / 2),
        widthMm: doorWidthMm,
        heightMm: 2100,
        sillHeightMm: 0,
      },
    ],
  };
}

export function makeResidentialHallwayRoomGeometryMm(
  floorWidthM: number,
  floorDepthM: number,
  column: 0 | 1,
  row: 0 | 1
): RoomGeometryMm {
  const hallwayWidth = Math.min(HALLWAY_WIDTH_M, floorWidthM * 0.16);
  const roomWidth = (floorWidthM - hallwayWidth) / 2;
  const roomDepth = floorDepthM / 2;
  const bounds = {
    x:
      column === 0
        ? -floorWidthM / 2 + roomWidth / 2
        : floorWidthM / 2 - roomWidth / 2,
    z: row === 0 ? -floorDepthM / 2 + roomDepth / 2 : floorDepthM / 2 - roomDepth / 2,
    w: roomWidth,
    d: roomDepth,
  };

  return makeRoomGeometryWithDoor(
    bounds,
    floorWidthM,
    floorDepthM,
    column === 0 ? "east" : "west"
  );
}

export function makeResidentialOpenConceptRoomGeometryMm(
  floorWidthM: number,
  floorDepthM: number,
  index: 0 | 1 | 2 | 3
): RoomGeometryMm {
  const hallwayWidth = Math.min(HALLWAY_WIDTH_M, floorWidthM * 0.16);
  const roomWidth = (floorWidthM - hallwayWidth) / 2;
  const isOpenLivingZone = index === 0;
  const sectionDepth = isOpenLivingZone ? floorDepthM : floorDepthM / 3;
  const row = isOpenLivingZone ? 0 : index - 1;
  const bounds = {
    x: isOpenLivingZone
      ? -floorWidthM / 2 + roomWidth / 2
      : floorWidthM / 2 - roomWidth / 2,
    z: isOpenLivingZone
      ? 0
      : -floorDepthM / 2 + sectionDepth * (row + 0.5),
    w: roomWidth,
    d: sectionDepth,
  };

  return makeRoomGeometryWithDoor(
    bounds,
    floorWidthM,
    floorDepthM,
    isOpenLivingZone ? "east" : "west"
  );
}

export function makeCommercialHallwayRoomGeometryMm(
  floorWidthM: number,
  floorDepthM: number,
  column: number,
  row: 0 | 1,
  columns = 3
): RoomGeometryMm {
  const hallwayDepth = Math.min(HALLWAY_WIDTH_M, floorDepthM * 0.16);
  const roomWidth = floorWidthM / columns;
  const roomDepth = (floorDepthM - hallwayDepth) / 2;
  const bounds = {
    x: -floorWidthM / 2 + roomWidth * (column + 0.5),
    z:
      row === 0
        ? -floorDepthM / 2 + roomDepth / 2
        : floorDepthM / 2 - roomDepth / 2,
    w: roomWidth,
    d: roomDepth,
  };

  return makeRoomGeometryWithDoor(
    bounds,
    floorWidthM,
    floorDepthM,
    row === 0 ? "south" : "north"
  );
}

export function geometryToBoundsMeters(geometry: RoomGeometryMm): BoundsMeters {
  return {
    x: (geometry.xMm + geometry.widthMm / 2) / MM_PER_M,
    z: (geometry.zMm + geometry.depthMm / 2) / MM_PER_M,
    w: geometry.widthMm / MM_PER_M,
    d: geometry.depthMm / MM_PER_M,
  };
}

export function formatFeetInches(mm: number): string {
  const totalInches = Math.round(mm / 25.4);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}' ${inches}"`;
}

export function roomClearDimensions(room: RoomData) {
  const clearWidth = Math.max(
    0,
    room.geometryMm.widthMm - room.geometryMm.wallThicknessMm * 2
  );
  const clearDepth = Math.max(
    0,
    room.geometryMm.depthMm - room.geometryMm.wallThicknessMm * 2
  );
  return {
    widthMm: clearWidth,
    depthMm: clearDepth,
    widthText: formatFeetInches(clearWidth),
    depthText: formatFeetInches(clearDepth),
  };
}

export function geometryToSvgRect(
  geometry: RoomGeometryMm,
  floorWidthM: number,
  floorDepthM: number,
  viewWidth = 1000,
  viewHeight = 600
) {
  const margin = 48;
  const floorWidthMm = floorWidthM * MM_PER_M;
  const floorDepthMm = floorDepthM * MM_PER_M;
  const scale = Math.min(
    (viewWidth - margin * 2) / floorWidthMm,
    (viewHeight - margin * 2) / floorDepthMm
  );
  return {
    x: margin + (geometry.xMm + floorWidthMm / 2) * scale,
    y: margin + (geometry.zMm + floorDepthMm / 2) * scale,
    w: geometry.widthMm * scale,
    h: geometry.depthMm * scale,
    scale,
    margin,
  };
}

export function geometryIsInsideBoundary(
  geometry: RoomGeometryMm,
  floorWidthM: number,
  floorDepthM: number
): boolean {
  const widthMm = Math.round(floorWidthM * MM_PER_M);
  const depthMm = Math.round(floorDepthM * MM_PER_M);
  return (
    geometry.xMm >= -widthMm / 2 &&
    geometry.zMm >= -depthMm / 2 &&
    geometry.xMm + geometry.widthMm <= widthMm / 2 &&
    geometry.zMm + geometry.depthMm <= depthMm / 2
  );
}

export function geometriesOverlap(a: RoomGeometryMm, b: RoomGeometryMm): boolean {
  return (
    a.xMm < b.xMm + b.widthMm &&
    a.xMm + a.widthMm > b.xMm &&
    a.zMm < b.zMm + b.depthMm &&
    a.zMm + a.depthMm > b.zMm
  );
}

export function openingsFitGeometry(geometry: RoomGeometryMm): boolean {
  const openingsValid = geometry.openings.every((opening) => {
    const wallLength =
      opening.wall === "north" || opening.wall === "south"
        ? geometry.widthMm
        : geometry.depthMm;
    return (
      Number.isInteger(opening.offsetMm) &&
      Number.isInteger(opening.widthMm) &&
      Number.isInteger(opening.heightMm) &&
      Number.isInteger(opening.sillHeightMm) &&
      opening.widthMm > 0 &&
      opening.heightMm > 0 &&
      opening.sillHeightMm >= 0 &&
      opening.offsetMm >= 0 &&
      opening.offsetMm + opening.widthMm <= wallLength &&
      (opening.type !== "door" ||
        (opening.widthMm >= 750 && opening.sillHeightMm === 0))
    );
  });
  if (!openingsValid) return false;
  return (["north", "south", "east", "west"] as const).every((wall) => {
    const wallOpenings = geometry.openings
      .filter((opening) => opening.wall === wall)
      .sort((a, b) => a.offsetMm - b.offsetMm);
    return wallOpenings.every(
      (opening, index) =>
        index === 0 ||
        wallOpenings[index - 1].offsetMm + wallOpenings[index - 1].widthMm <=
          opening.offsetMm
    );
  });
}

export function layoutIsValid(
  rooms: RoomData[],
  floor: number,
  floorWidthM: number,
  floorDepthM: number
): boolean {
  const roomsOnFloor = rooms.filter((room) => room.floor === floor);
  return roomsOnFloor.every(
    (room, index) =>
      Number.isInteger(room.geometryMm.xMm) &&
      Number.isInteger(room.geometryMm.zMm) &&
      Number.isInteger(room.geometryMm.widthMm) &&
      Number.isInteger(room.geometryMm.depthMm) &&
      Number.isInteger(room.geometryMm.wallThicknessMm) &&
      room.geometryMm.wallThicknessMm >= 100 &&
      room.geometryMm.wallThicknessMm <= 500 &&
      room.geometryMm.widthMm > room.geometryMm.wallThicknessMm * 2 &&
      room.geometryMm.depthMm > room.geometryMm.wallThicknessMm * 2 &&
      geometryIsInsideBoundary(room.geometryMm, floorWidthM, floorDepthM) &&
      openingsFitGeometry(room.geometryMm) &&
      roomsOnFloor
        .slice(index + 1)
        .every(
          (other) =>
            !geometriesOverlap(room.geometryMm, other.geometryMm)
        )
  );
}

