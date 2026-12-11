export interface CatalogMaterial {
  key: string;
  name: string;
  net: number;
  amount: number;
  requested: number;
  unit: string;
  waste: number;
  unitPrice: number;
  floorFinish?: "tile" | "concrete";
}

export interface StageMaterial {
  stageIndex: number;
  material: CatalogMaterial;
}

function line(
  key: string,
  name: string,
  unit: string,
  unitPrice: number,
  net: number,
  waste = 0,
  floorFinish?: "tile" | "concrete"
): CatalogMaterial {
  return { key, name, unit, unitPrice, net, amount: net * (1 + waste / 100), requested: net * (1 + waste / 100), waste, floorFinish };
}

export function createAdditionalCostLines(): StageMaterial[] {
  return [
    { stageIndex: 2, material: line("interiorDoors", "Puerta interior completa 0,70 × 2,05 m", "u", 155, 2) },
    { stageIndex: 2, material: line("interiorDoorLocks", "Cerradura y herrajes para puertas interiores", "u", 24, 2) },
    { stageIndex: 2, material: line("mainDoorInstall", "Instalación de puerta principal", "u", 55, 1) },
    { stageIndex: 2, material: line("windowInstall", "Montaje y sellado de ventana de aluminio", "u", 81.82, 2) },
    { stageIndex: 2, material: line("windowGlazingInstall", "Colocación y sellado de vidrio", "m²", 5.29, 2.88) },
    { stageIndex: 2, material: line("interiorDoorInstall", "Instalación de puertas interiores", "u", 35, 2) },
    { stageIndex: 4, material: line("subfloorConcrete", "Losa de piso de hormigón (8 cm)", "m³", 118, 38.4, 5) },
    { stageIndex: 4, material: line("roofConcrete", "Hormigón premezclado para cubierta (10 cm)", "m³", 135, 4.8, 5) },
    { stageIndex: 4, material: line("roofReinforcement", "Malla de refuerzo para cubierta", "m²", 13.5, 48, 5) },
    { stageIndex: 4, material: line("roofWaterproofing", "Impermeabilización de cubierta", "m²", 11.5, 48, 10) },
    { stageIndex: 4, material: line("roofDrainage", "Sumidero y bajante pluvial", "u", 78, 1) },
    { stageIndex: 3, material: line("upperFloorSlab", "Losa de hormigón del entrepiso (12 cm)", "m³", 135, 0) },
    { stageIndex: 3, material: line("stairConcrete", "Hormigón para grada interior", "m³", 135, 0) },
    { stageIndex: 3, material: line("stairRailing", "Pasamanos y baranda de grada", "m", 68, 0) },
    { stageIndex: 4, material: line("tileFloor", "Baldosa cerámica para piso", "m²", 16.5, 48, 10, "tile") },
    { stageIndex: 4, material: line("tileAdhesive", "Adhesivo para baldosa (saco de 20 kg)", "saco", 9.5, 8.64, 5, "tile") },
    { stageIndex: 4, material: line("tileGrout", "Fragüe para juntas de baldosa", "kg", 2.2, 12, 5, "tile") },
    { stageIndex: 4, material: line("tileInstallation", "Colocación de baldosa y zócalo", "m²", 9, 48, 0, "tile") },
    { stageIndex: 4, material: line("concreteFloorFinish", "Cemento afinado y pulido para piso", "m²", 14, 48, 5, "concrete") },
    { stageIndex: 4, material: line("wallPaint", "Pintura interior y exterior (material y aplicación)", "m²", 4.8, 180, 5) },
    { stageIndex: 4, material: line("toilet", "Inodoro con tanque y accesorios", "u", 185, 1) },
    { stageIndex: 4, material: line("bathroomSink", "Lavamanos con mueble y grifería", "u", 165, 1) },
    { stageIndex: 4, material: line("showerSet", "Ducha, mezcladora, desagüe y mampara", "u", 245, 1) },
    { stageIndex: 4, material: line("bathroomConnections", "Conexiones sanitarias del baño (material y montaje)", "juego", 320, 1) },
    { stageIndex: 4, material: line("kitchenCabinet", "Muebles bajos de cocina", "m", 235, 3.04) },
    { stageIndex: 4, material: line("kitchenCountertop", "Mesón de cocina", "m", 145, 3.04) },
    { stageIndex: 4, material: line("kitchenSink", "Fregadero y grifería de cocina", "u", 155, 1) },
    { stageIndex: 4, material: line("cooktop", "Cocina empotrable", "u", 185, 1) },
    { stageIndex: 4, material: line("refrigerator", "Refrigeradora", "u", 620, 1) },
    { stageIndex: 4, material: line("sofa", "Sofá de sala", "u", 480, 1) },
    { stageIndex: 4, material: line("coffeeTable", "Mesa de centro", "u", 95, 1) },
    { stageIndex: 4, material: line("diningSet", "Comedor con mesa y cuatro sillas", "juego", 420, 1) },
    { stageIndex: 4, material: line("bedSet", "Cama y colchón", "juego", 460, 1) },
    { stageIndex: 4, material: line("wardrobe", "Armario de dormitorio", "u", 285, 1) },
    { stageIndex: 4, material: line("lightingSet", "Luminarias LED para la vivienda", "juego", 145, 1) },
    { stageIndex: 4, material: line("electricalPackage", "Instalación eléctrica básica (cables, tomas y montaje)", "juego", 520, 1) }
  ];
}
