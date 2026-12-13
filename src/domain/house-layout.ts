export interface HouseDimensions {
  length: number;
  width: number;
  height: number;
  floors?: number;
  bedrooms?: number;
  windowsPerFloor?: number;
  windowPlacements?: WindowPlacement[];
}

export type WindowWall = "front" | "back" | "left" | "right";

export interface WindowPlacement {
  wall: WindowWall;
  position: number;
}

export interface Room {
  x: number;
  z: number;
  width: number;
  depth: number;
  area: number;
}

export interface HouseLayout {
  bedroom: Room;
  bedrooms: Room[];
  bedroomZoneWidth: number;
  bathroom: Room;
  social: Room;
  interiorDoorWidth: number;
  mainDoorWidth: number;
  doorHeight: number;
  windowHeight: number;
  windowWidth: number;
  windowPlacements: WindowPlacement[];
  perimeter: number;
  exteriorWallArea: number;
  interiorWallArea: number;
  plasterArea: number;
  windowArea: number;
}

export interface StaircaseLayout {
  width: number;
  depth: number;
  stepsPerFlight: number;
  riserHeight: number;
  treadDepth: number;
  landingDepth: number;
}

export const MAX_BEDROOMS_PER_FLOOR = 6;
export const MAX_WINDOWS_PER_FLOOR = 8;

export function getStaircaseLayout(
  height: number,
  availableWidth: number,
  availableDepth: number
): StaircaseLayout | undefined {
  if (
    !Number.isFinite(height) || height <= 0 ||
    !Number.isFinite(availableWidth) || !Number.isFinite(availableDepth)
  ) return undefined;

  const width = Math.min(1.82, availableWidth - 0.8);
  const stepsPerFlight = Math.ceil(height / 0.36);
  const landingDepth = 0.7;
  const treadDepth = Math.min(0.25, (availableDepth - landingDepth) / stepsPerFlight);
  if (width < 0.8 || treadDepth < 0.18) return undefined;

  return {
    width,
    depth: stepsPerFlight * treadDepth + landingDepth,
    stepsPerFlight,
    riserHeight: height / (stepsPerFlight * 2),
    treadDepth,
    landingDepth
  };
}

export function getUsefulFloorArea(dimensions: HouseDimensions): number {
  const floorArea = dimensions.length * dimensions.width;
  const floors = dimensions.floors ?? 1;
  if (floors <= 1) return floorArea;
  const layout = createHouseLayout(dimensions);
  const staircase = getStaircaseLayout(
    dimensions.height,
    layout.social.width,
    layout.social.depth
  );
  const stairwellArea = staircase ? staircase.width * staircase.depth : 0;
  return floorArea + (floors - 1) * Math.max(0, floorArea - stairwellArea);
}

export function getMaximumWindowCount(length: number): number {
  if (!Number.isFinite(length) || length <= 1.2) return 0;
  return Math.min(MAX_WINDOWS_PER_FLOOR, Math.floor((length - 1.2) / 1.8));
}

export function getDefaultWindowPlacements(dimensions: Pick<HouseDimensions, "length" | "windowsPerFloor">): WindowPlacement[] {
  const count = Math.min(
    getMaximumWindowCount(dimensions.length),
    Math.max(0, Math.floor(dimensions.windowsPerFloor ?? 2))
  );
  return Array.from({ length: count }, (_, index) => ({
    wall: index === 0 ? "front" : "back",
    position: index === 0 ? 0.25 : index / count
  }));
}

export function getMinimumHouseLength(bedrooms: number, floors = 1): number {
  const sharedSpaceLength = floors > 1 ? 4.2 : 4;
  return Math.max(
    6,
    bedrooms * 2.6 + sharedSpaceLength,
    sharedSpaceLength / 0.57
  );
}

export function getMaximumBedrooms(length: number, floors = 1): number {
  if (!Number.isFinite(length)) return 0;
  let bedrooms = 0;
  while (
    bedrooms < MAX_BEDROOMS_PER_FLOOR &&
    length >= getMinimumHouseLength(bedrooms + 1, floors)
  ) {
    bedrooms += 1;
  }
  return bedrooms;
}

export function getRecommendedCrew(dimensions: HouseDimensions): number {
  const floorArea = getUsefulFloorArea(dimensions);
  return Math.min(8, Math.max(2, Math.ceil(floorArea / 30)));
}

export function createHouseLayout(dimensions: HouseDimensions): HouseLayout {
  const { length, width, height } = dimensions;
  const bedroomCount = dimensions.bedrooms ?? 1;
  const floors = dimensions.floors ?? 1;
  const sharedSpaceLength = floors > 1 ? 4.2 : 4;
  const bedroomWidth = Math.min(3.2, (length - sharedSpaceLength) / bedroomCount);
  const bedroomZoneWidth = bedroomWidth * bedroomCount;
  const bedroomDepth = Math.min(3, width - 2);
  const bathroomWidth = 2;
  const bathroomDepth = Math.min(2.4, width - bedroomDepth);
  const socialDepth = width - bathroomDepth;
  const interiorDoorWidth = Math.min(0.7, length * 0.1);
  const doorHeight = Math.min(2.05, height * 0.9);
  const windowHeight = Math.max(0, Math.min(1.2, height * 0.47, height * 1.25 - 0.8));
  const windowsPerFloor = Math.min(
    getMaximumWindowCount(length),
    Math.max(0, Math.floor(dimensions.windowsPerFloor ?? 2))
  );
  const windowWidth = windowsPerFloor === 0
    ? 0
    : Math.min(1.2, Math.max(0.65, (length - 1.2) / windowsPerFloor));
  const mainDoorWidth = Math.min(0.8, length * 0.2);
  const defaults = getDefaultWindowPlacements({ length, windowsPerFloor });
  const providedPlacements = dimensions.windowPlacements;
  const hasValidPlacementShape = Array.isArray(providedPlacements) &&
      providedPlacements.length === windowsPerFloor &&
      providedPlacements.every(placement =>
        Boolean(placement) &&
        ["front", "back", "left", "right"].includes(placement.wall) &&
        Number.isFinite(placement.position) && placement.position >= 0 && placement.position <= 1
      );
  const candidatePlacements = hasValidPlacementShape ? providedPlacements : defaults;
  const doorFrontage = length - bedroomZoneWidth - bathroomWidth;
  const mainDoorCenter = -length / 2 + bedroomZoneWidth + bathroomWidth + doorFrontage * 0.55;
  // Columnas estructurales sobre los muros exteriores (coordenadas centradas en la vivienda).
  const frontBackColumns = [
    0,
    -length / 2 + bedroomZoneWidth,
    ...Array.from({ length: Math.max(0, bedroomCount - 1) }, (_, k) => -length / 2 + (k + 1) * bedroomWidth)
  ];
  const leftColumns = [0];
  const rightColumns = [width * 0.82 - width / 2];
  const COLUMN_CLEARANCE = 0.15 / 2 + 0.2;
  const isClear = (placement: WindowPlacement, index: number, list: WindowPlacement[]): boolean => {
    const span = placement.wall === "front" || placement.wall === "back" ? length : width;
    const center = placement.position * span - span / 2;
    const edgeClearance = windowWidth / 2 + 0.2;
    if (center < -span / 2 + edgeClearance || center > span / 2 - edgeClearance) return false;
    if (placement.wall === "front" &&
        Math.abs(center - mainDoorCenter) < (windowWidth + mainDoorWidth) / 2 + 0.15) return false;
    const columns = placement.wall === "left" ? leftColumns
      : placement.wall === "right" ? rightColumns : frontBackColumns;
    if (columns.some(column => Math.abs(center - column) < windowWidth / 2 + COLUMN_CLEARANCE)) return false;
    return list.every((other, otherIndex) =>
      otherIndex === index ||
      other.wall !== placement.wall ||
      Math.abs((other.position - placement.position) * span) >= windowWidth + 0.25
    );
  };
  const hasValidClearances = candidatePlacements.every((placement, index, list) => isClear(placement, index, list));
  const autoPlacements = (): WindowPlacement[] | undefined => {
    const placed: WindowPlacement[] = [];
    for (let i = 0; i < windowsPerFloor; i++) {
      const walls: WindowWall[] = i % 2 === 0 ? ["front", "back", "left", "right"] : ["back", "front", "left", "right"];
      const preferred = i === 0 ? 0.25 : (i + 0.5) / windowsPerFloor;
      let found: WindowPlacement | undefined;
      for (let w = 0; w < walls.length && !found; w++) {
        const wall = walls[w];
        const candidates = Array.from({ length: 91 }, (_, step) => 0.05 + step * 0.01)
          .sort((a, b) => Math.abs(a - preferred) - Math.abs(b - preferred));
        found = candidates
          .map(position => ({ wall, position: Math.round(position * 100) / 100 }))
          .find(candidate => isClear(candidate, placed.length, [...placed, candidate]));
      }
      if (!found) return undefined;
      placed.push(found);
    }
    return placed;
  };
  const windowPlacements = hasValidPlacementShape && hasValidClearances
    ? candidatePlacements.map(placement => ({ ...placement }))
    : (autoPlacements() ?? defaults);
  const perimeter = 2 * (length + width);
  const windowArea = windowWidth * windowHeight * windowPlacements.length * floors;
  const exteriorWallArea = Math.max(
    0,
    perimeter * height * floors - mainDoorWidth * doorHeight - windowArea
  );
  const interiorPartitionLength = bedroomZoneWidth + bedroomDepth * bedroomCount +
    bathroomDepth + bathroomWidth;
  const interiorWallArea = Math.max(
    0,
    (interiorPartitionLength * height - (bedroomCount + 1) * interiorDoorWidth * doorHeight) * floors
  );
  const bedrooms = Array.from({ length: bedroomCount }, (_, index) => ({
    x: index * bedroomWidth,
    z: 0,
    width: bedroomWidth,
    depth: bedroomDepth,
    area: bedroomWidth * bedroomDepth
  }));
  const bedroomArea = bedroomZoneWidth * bedroomDepth;
  const bathroomArea = bathroomWidth * bathroomDepth;
  const socialArea = Math.max(0, length * width - bedroomArea - bathroomArea);

  return {
    bedroom: bedrooms[0],
    bedrooms,
    bedroomZoneWidth,
    bathroom: {
      x: bedroomZoneWidth,
      z: 0,
      width: bathroomWidth,
      depth: bathroomDepth,
      area: bathroomArea
    },
    social: {
      x: bedroomZoneWidth,
      z: bathroomDepth,
      width: length - bedroomZoneWidth,
      depth: socialDepth,
      area: socialArea
    },
    interiorDoorWidth,
    mainDoorWidth,
    doorHeight,
    windowHeight,
    windowWidth,
    windowPlacements,
    perimeter,
    exteriorWallArea,
    interiorWallArea,
    plasterArea: exteriorWallArea * 2 + interiorWallArea * 2,
    windowArea
  };
}

export function getQuantityScale(
  stageIndex: number,
  key: string,
  dimensions: HouseDimensions,
  baseline: HouseDimensions = { length: 8, width: 6, height: 2.6 }
): number | undefined {
  const current = createHouseLayout(dimensions);
  const initial = createHouseLayout({ ...baseline, floors: 1, bedrooms: 1 });
  if (stageIndex === 0 || stageIndex === 1) return current.perimeter / initial.perimeter;
  if (stageIndex === 2) {
    if (key === "exterior") return current.exteriorWallArea / initial.exteriorWallArea;
    if (key === "interior") return current.interiorWallArea / initial.interiorWallArea;
    if (key === "windowGlass") return current.windowArea / initial.windowArea;
    if (["mainDoor", "windowFrames"].includes(key)) return 1;
    return (current.exteriorWallArea + current.interiorWallArea)
      / (initial.exteriorWallArea + initial.interiorWallArea);
  }
  if (stageIndex === 3) {
    return (current.exteriorWallArea + current.interiorWallArea)
      / (initial.exteriorWallArea + initial.interiorWallArea);
  }
  if (stageIndex === 4) return current.plasterArea / initial.plasterArea;
  return undefined;
}

export function getCatalogQuantity(key: string, dimensions: HouseDimensions): number | undefined {
  const { length, width, height } = dimensions;
  const layout = createHouseLayout(dimensions);
  const floors = dimensions.floors ?? 1;
  const bedrooms = dimensions.bedrooms ?? 1;
  const floorArea = length * width;
  const roofArea = floorArea;
  const staircase = floors > 1
    ? getStaircaseLayout(height, layout.social.width, layout.social.depth)
    : undefined;
  const stairWellArea = staircase ? staircase.width * staircase.depth : 0;
  const upperFloorArea = floors > 1 ? Math.max(0, floorArea - stairWellArea) : 0;
  const finishedFloorArea = getUsefulFloorArea(dimensions);
  const quantities: Record<string, number> = {
    mainDoor: 1,
    windowFrames: layout.windowPlacements.length * floors,
    windowGlass: layout.windowArea,
    windowGlazingInstall: layout.windowArea,
    interiorDoors: (bedrooms + 1) * floors,
    interiorDoorLocks: (bedrooms + 1) * floors,
    mainDoorInstall: 1,
    windowInstall: layout.windowPlacements.length * floors,
    interiorDoorInstall: (bedrooms + 1) * floors,
    subfloorConcrete: finishedFloorArea * 0.08,
    roofConcrete: roofArea * 0.1,
    roofReinforcement: roofArea,
    roofWaterproofing: roofArea,
    roofDrainage: 1,
    upperFloorSlab: upperFloorArea * 0.12,
    stairConcrete: stairWellArea * 0.12,
    stairRailing: staircase
      ? 4 * Math.hypot(staircase.stepsPerFlight * staircase.treadDepth, height / 2)
      : 0,
    tileFloor: finishedFloorArea,
    tileAdhesive: finishedFloorArea * 0.18,
    tileGrout: finishedFloorArea * 0.25,
    tileInstallation: finishedFloorArea,
    concreteFloorFinish: finishedFloorArea,
    wallPaint: layout.plasterArea,
    toilet: floors,
    bathroomSink: floors,
    showerSet: floors,
    bathroomConnections: floors,
    kitchenCabinet: Math.min(4, Math.max(2.4, length * 0.38)),
    kitchenCountertop: Math.min(4, Math.max(2.4, length * 0.38)),
    kitchenSink: 1,
    cooktop: 1,
    refrigerator: 1,
    sofa: 1,
    coffeeTable: 1,
    diningSet: 1,
    bedSet: bedrooms * floors,
    wardrobe: bedrooms * floors,
    lightingSet: 3 * floors,
    electricalPackage: floors
  };
  return quantities[key];
}

export function isMaterialForSelectedFloor(
  material: { floorFinish?: string },
  floorFinish: "tile" | "concrete"
): boolean {
  return !material.floorFinish || material.floorFinish === floorFinish;
}
