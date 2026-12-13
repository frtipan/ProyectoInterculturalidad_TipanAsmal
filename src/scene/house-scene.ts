import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { XRTargetRaySpace } from "three";
import {
  createHouseLayout,
  getDefaultWindowPlacements,
  getStaircaseLayout,
  type HouseDimensions,
  type WindowPlacement,
  type WindowWall,
  type StaircaseLayout
} from "../domain/house-layout";

export interface HouseSceneState {
  project: HouseDimensions & {
    name: string;
    floors: number;
    bedrooms: number;
    includeFurnishings: boolean;
    windowPlacements: WindowPlacement[];
  };
  active: number;
  progress: number[];
  floorFinish: "tile" | "concrete";
  exteriorPaintColor: string;
  interiorPaintColor: string;
}

interface SceneObjectInfo {
  title: string;
  value?: number;
  valueLabel?: string;
  quantity?: string;
  materials: string[];
}

export interface SceneEstimate {
  roofMaterials: number;
  staircaseMaterials: number;
}

const WALL_THICKNESS = 0.14;
const FLOOR_THICKNESS = 0.08;
const STRUCTURE_COLUMN_WIDTH = 0.2;
const WALKER_RADIUS = 0.18;
const DOOR_INTERACTION_DISTANCE = 2.2;
const DIMMED_FLOOR_OPACITY = 0.2;
const STAGE_ACTIONS = [4, 6, 10, 8, 6];
const STAGE_NAMES = ["Replanteo", "Cimentación", "Mampostería", "Confinamiento", "Cubierta y acabados"];

export class HouseScene {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(42, 1, 0.1, 250);
  private readonly renderer: THREE.WebGLRenderer;
  private readonly controls: OrbitControls;
  private readonly playerRig = new THREE.Group();
  private readonly root = new THREE.Group();
  private readonly roof = new THREE.Group();
  private readonly staircase = new THREE.Group();
  private readonly environment = new THREE.Group();
  private readonly residents = new THREE.Group();
  private readonly neighborhood = new THREE.Group();
  private readonly atmosphere = new THREE.Group();
  private readonly status: HTMLElement;
  private readonly roofButton: HTMLButtonElement;
  private readonly floorViewSelect: HTMLSelectElement;
  private readonly interiorButton: HTMLButtonElement;
  private readonly windowPlacementButton: HTMLButtonElement;
  private readonly autoPlaceWindowsButton: HTMLButtonElement;
  private readonly manualPlacementToggle: HTMLButtonElement;
  private readonly windowPlacementApplyButton: HTMLButtonElement;
  private readonly windowToEdit: HTMLSelectElement;
  private readonly windowPlacementWall: HTMLSelectElement;
  private readonly windowPlacementPosition: HTMLSelectElement;
  private vrButton: HTMLButtonElement | undefined;
  private vrPreview = false;
  private readonly expandSceneButton: HTMLButtonElement;
  private readonly sceneElement: HTMLElement;
  private readonly objectInfoPanel: HTMLElement;
  private readonly objectInfoName: HTMLElement;
  private readonly objectInfoValue: HTMLElement;
  private readonly objectInfoQuantity: HTMLElement;
  private readonly objectInfoMaterials: HTMLUListElement;
  private readonly doorRaycaster = new THREE.Raycaster();
  private readonly windowRaycaster = new THREE.Raycaster();
  private readonly windowPlacementSurfaces: THREE.Mesh[] = [];
  private windowPlacementMaterial: THREE.MeshBasicMaterial | undefined;
  private readonly vrControllerListeners: Array<{ controller: XRTargetRaySpace; listener: () => void }> = [];
  private pointerStart: THREE.Vector2 | null = null;
  private state: HouseSceneState;
  private readonly resizeObserver: ResizeObserver;
  private readonly pressedWalkKeys = new Set<string>();
  private readonly pressedLookKeys = new Set<string>();
  private constructionSteps: THREE.Group[][] = [];
  private upperConstructionSteps: THREE.Group[][] = [];
  private frontWallSteps = new Set<THREE.Group>();
  private ambientWalkers: Array<{
    group: THREE.Group;
    originX: number;
    originZ: number;
    radiusX: number;
    radiusZ: number;
    phase: number;
    speed: number;
    limbs: THREE.Object3D[];
    greetingArm?: THREE.Object3D;
    path?: THREE.Vector3[];
  }> = [];
  private cloudDrifts: Array<{ group: THREE.Group; originX: number; speed: number }> = [];
  private floorView: "all" | "1" | "2" = "all";
  private interiorMode = false;
  private vrSessionSupported: boolean | null = null;
  private lastAnimationTime = 0;
  private interiorFloorHeight = 0;
  private desktopInteriorMode = false;
  private roofUserToggled = false;
  private windowPlacementMode = false;
  private sceneEstimate: SceneEstimate = { roofMaterials: 0, staircaseMaterials: 0 };
  private desktopFloorView: "all" | "1" | "2" = "all";
  private readonly desktopCameraPosition = new THREE.Vector3();
  private readonly desktopCameraQuaternion = new THREE.Quaternion();
  private readonly uiListeners = new AbortController();
  private disposed = false;

  constructor(private readonly host: HTMLElement) {
    const project = this.readProject();
    const finish = document.querySelector<HTMLSelectElement>("#floorFinish")?.value;
    this.state = {
      project,
      active: 0,
      progress: [0, 0, 0, 0, 0],
      floorFinish: finish === "concrete" ? "concrete" : "tile",
      exteriorPaintColor: document.querySelector<HTMLInputElement>("#exteriorPaintColor")?.value || "#f0ede3",
      interiorPaintColor: document.querySelector<HTMLInputElement>("#interiorPaintColor")?.value || "#e7d8bd"
    };
    this.status = this.requireElement<HTMLElement>("#sceneStatus");
    this.roofButton = this.requireElement<HTMLButtonElement>("#roofToggle");
    this.floorViewSelect = this.requireElement<HTMLSelectElement>("#floorView");
    this.interiorButton = this.requireElement<HTMLButtonElement>("#interiorToggle");
    this.windowPlacementButton = this.requireElement<HTMLButtonElement>("#editWindowPlacement");
    this.autoPlaceWindowsButton = this.requireElement<HTMLButtonElement>("#autoPlaceWindows");
    this.manualPlacementToggle = this.requireElement<HTMLButtonElement>("#manualPlacementToggle");
    this.windowPlacementApplyButton = this.requireElement<HTMLButtonElement>("#applyWindowPlacement");
    this.windowToEdit = this.requireElement<HTMLSelectElement>("#windowToEdit");
    this.windowPlacementWall = this.requireElement<HTMLSelectElement>("#windowPlacementWall");
    this.windowPlacementPosition = this.requireElement<HTMLSelectElement>("#windowPlacementPosition");
    this.expandSceneButton = this.requireElement<HTMLButtonElement>("#expandSceneToggle");
    this.sceneElement = this.requireElement<HTMLElement>(".scene");
    this.objectInfoPanel = this.requireElement<HTMLElement>("#sceneObjectInfo");
    this.objectInfoName = this.requireElement<HTMLElement>("#sceneObjectName");
    this.objectInfoValue = this.requireElement<HTMLElement>("#sceneObjectValue");
    this.objectInfoQuantity = this.requireElement<HTMLElement>("#sceneObjectQuantity");
    this.objectInfoMaterials = this.requireElement<HTMLUListElement>("#sceneObjectMaterials");
    this.requireElement<HTMLButtonElement>("#closeSceneInfo").addEventListener(
      "click",
      () => { this.objectInfoPanel.hidden = true; },
      { signal: this.uiListeners.signal }
    );
    const secondFloorOption = this.floorViewSelect.querySelector<HTMLOptionElement>('option[value="2"]');
    if (secondFloorOption) secondFloorOption.disabled = project.floors < 2;
    this.floorViewSelect.addEventListener("change", () => {
      this.floorView = this.floorViewSelect.value as "all" | "1" | "2";
      this.applyConstructionProgress();
      if (this.interiorMode) this.setInteriorMode(true);
    }, { signal: this.uiListeners.signal });
    this.interiorButton.addEventListener("click", () => this.setInteriorMode(!this.interiorMode), { signal: this.uiListeners.signal });
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.xr.enabled = true;
    this.renderer.xr.setReferenceSpaceType("local-floor");
    this.renderer.domElement.setAttribute("aria-label", "Modelo tridimensional interactivo de la vivienda");
    this.renderer.domElement.setAttribute("aria-describedby", "sceneAccessibilityHelp");
    this.renderer.domElement.setAttribute("role", "img");
    this.renderer.domElement.tabIndex = 0;
    window.addEventListener("keydown", event => this.handleInteriorKeydown(event), { signal: this.uiListeners.signal });
    window.addEventListener("keyup", event => {
      this.pressedWalkKeys.delete(event.key.toLowerCase());
      this.pressedLookKeys.delete(event.key.toLowerCase());
    }, { signal: this.uiListeners.signal });
    window.addEventListener("blur", () => this.clearPressedKeys(), { signal: this.uiListeners.signal });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this.clearPressedKeys();
    }, { signal: this.uiListeners.signal });
    this.host.appendChild(this.renderer.domElement);

    this.scene.background = new THREE.Color("#b8d7e8");
    this.scene.fog = new THREE.Fog("#c9dfe9", 38, 125);
    this.camera.position.set(12, 10, 13);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.target.set(0, 1.1, 0);
    this.controls.minDistance = 3.8;
    this.controls.maxDistance = 45;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.screenSpacePanning = false;

    this.scene.add(new THREE.HemisphereLight("#ffffff", "#b8aa91", 2.1));
    const sun = new THREE.DirectionalLight("#fff5df", 3.1);
    sun.position.set(-18, 24, 16);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -26;
    sun.shadow.camera.right = 26;
    sun.shadow.camera.top = 26;
    sun.shadow.camera.bottom = -26;
    sun.shadow.camera.far = 90;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.04;
    this.scene.add(sun);
    this.scene.add(new THREE.AmbientLight("#ffffff", 0.35));
    this.playerRig.add(this.camera);
    this.scene.add(
      this.playerRig,
      this.root,
      this.roof,
      this.staircase,
      this.environment,
      this.residents,
      this.neighborhood,
      this.atmosphere
    );
    this.addAtmosphere();
    this.attachVrDoorInteraction();

    this.buildHouse();
    this.resetView();
    this.attachControls();
    this.addVrButton();

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.host);
    this.resize();
    this.renderer.setAnimationLoop((time, frame) => {
      const deltaSeconds = this.lastAnimationTime === 0 ? 0 : Math.min((time - this.lastAnimationTime) / 1000, 0.05);
      this.lastAnimationTime = time;
      this.updateAmbientWalkers(time);
      if (frame) this.updateVrLocomotion(deltaSeconds);
      else if (this.interiorMode) {
        this.updateDesktopLook(deltaSeconds);
        this.updateDesktopLocomotion(deltaSeconds);
      }
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    });
    this.status.textContent = this.constructionStatusMessage();
  }

  updateEstimate(estimate: SceneEstimate): void {
    this.sceneEstimate = estimate;
    const roofInfo = this.roof.userData.sceneInfo as SceneObjectInfo | undefined;
    if (roofInfo) roofInfo.value = estimate.roofMaterials;
    const staircaseInfo = this.staircase.userData.sceneInfo as SceneObjectInfo | undefined;
    if (staircaseInfo) staircaseInfo.value = estimate.staircaseMaterials;
  }

  update(state: HouseSceneState): void {
    const dimensionsChanged = state.project.length !== this.state.project.length ||
      state.project.width !== this.state.project.width ||
      state.project.height !== this.state.project.height ||
      state.project.floors !== this.state.project.floors ||
      state.project.bedrooms !== this.state.project.bedrooms ||
      state.project.windowsPerFloor !== this.state.project.windowsPerFloor ||
      JSON.stringify(state.project.windowPlacements) !== JSON.stringify(this.state.project.windowPlacements);
    this.state = state;
    const hasWindows = state.project.windowPlacements.length > 0;
    const placementDisabled = !hasWindows || this.hasPendingWindowDimensions(state.project);
    this.windowPlacementButton.disabled = placementDisabled;
    this.autoPlaceWindowsButton.disabled = placementDisabled;
    this.manualPlacementToggle.disabled = placementDisabled;
    this.windowPlacementApplyButton.disabled = placementDisabled;
    this.windowToEdit.disabled = placementDisabled;
    this.windowPlacementWall.disabled = placementDisabled;
    this.windowPlacementPosition.disabled = placementDisabled;
    if (state.project.windowPlacements.length === 0) this.setWindowPlacementMode(false);
    if (this.interiorMode && !this.isConstructionFinished() && !this.vrPreview) this.setInteriorMode(false);
    const secondFloorOption = this.floorViewSelect.querySelector<HTMLOptionElement>('option[value="2"]');
    if (secondFloorOption) secondFloorOption.disabled = state.project.floors < 2;
    if (state.project.floors < 2 && this.floorView === "2") {
      this.floorView = "all";
      this.floorViewSelect.value = "all";
      this.setInteriorMode(false);
    }
    this.buildHouse();
    if (this.windowPlacementMode) this.setWindowPlacementMode(true);
    if (dimensionsChanged) this.resetView();
    this.status.textContent = this.currentSceneStatusMessage();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.uiListeners.abort();
    this.vrControllerListeners.forEach(({ controller, listener }) => {
      controller.removeEventListener("selectstart", listener);
    });
    document.body.classList.remove("scene-expanded");
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.renderer.setAnimationLoop(null);
    this.renderer.dispose();
    this.host.replaceChildren();
  }

  rotateLeft(): void {
    this.controls.rotateLeft(Math.PI / 8);
    this.controls.update();
  }

  rotateRight(): void {
    this.controls.rotateLeft(-Math.PI / 8);
    this.controls.update();
  }

  zoomIn(): void {
    this.controls.dollyIn(1.2);
    this.controls.update();
  }

  zoomOut(): void {
    this.controls.dollyOut(1.2);
    this.controls.update();
  }

  resetView(): void {
    this.interiorMode = false;
    this.interiorFloorHeight = 0;
    this.clearPressedKeys();
    this.controls.minDistance = 3.8;
    this.controls.maxDistance = 45;
    this.controls.minPolarAngle = 0;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.interiorButton.textContent = "Entrar al interior";
    this.interiorButton.setAttribute("aria-pressed", "false");
    this.playerRig.position.set(0, 0, 0);
    const distance = Math.max(this.state.project.length, this.state.project.width) * 0.95 + this.state.project.height * (this.state.project.floors - 1);
    this.camera.position.set(distance * 0.9, Math.max(5.5, distance * 0.85), distance * 1.05);
    this.controls.target.set(0, this.state.project.height * 0.42, 0);
    this.controls.update();
    this.applyConstructionProgress();
    this.status.textContent = this.constructionStatusMessage();
  }

  toggleRoof(): boolean {
    if (this.state.progress[4] < STAGE_ACTIONS[4]) return false;
    const requested = this.roofButton.getAttribute("aria-pressed") !== "true";
    this.roofUserToggled = true;
    this.roofButton.setAttribute("aria-pressed", String(requested));
    this.roofButton.textContent = requested ? "Ocultar techo" : "Mostrar techo";
    this.roof.visible = requested && this.state.progress[4] >= STAGE_ACTIONS[4] && !this.interiorMode;
    return this.roof.visible;
  }

  private requireElement<T extends HTMLElement>(selector: string): T {
    const element = document.querySelector<T>(selector);
    if (!element) throw new Error(`No se encontró el elemento requerido ${selector}.`);
    return element;
  }

  private showSceneObjectInfo(object: THREE.Object3D): void {
    let target: THREE.Object3D | null = object;
    while (target && target !== this.scene && !target.userData.sceneInfo) {
      target = target.parent;
    }
    const storedInfo = target?.userData.sceneInfo as SceneObjectInfo | undefined;
    const meshMaterials = object instanceof THREE.Mesh
      ? (Array.isArray(object.material) ? object.material : [object.material])
      : [];
    const info: SceneObjectInfo = storedInfo || {
      title: object.name || meshMaterials.find(material => material.name)?.name || "Elemento de la casa",
      quantity: "Elemento del modelo 3D",
      materials: meshMaterials.map(material => material.name || "Material de acabado")
    };
    this.objectInfoName.textContent = info.title;
    this.objectInfoValue.textContent = typeof info.value === "number"
      ? `Valor estimado: ${new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" }).format(info.value)}`
      : info.valueLabel || "Valor referencial: no disponible para este elemento.";
    this.objectInfoQuantity.textContent = info.quantity || "";
    this.objectInfoMaterials.replaceChildren();
    (info.materials.length ? info.materials : ["Material del modelo 3D"]).forEach(material => {
      const item = document.createElement("li");
      item.textContent = material;
      this.objectInfoMaterials.appendChild(item);
    });
    this.objectInfoPanel.hidden = false;
  }

  private readProject(): HouseSceneState["project"] {
    const value = (selector: string, fallback: number): number => {
      const input = document.querySelector<HTMLInputElement>(selector);
      return input ? Number(input.value) || fallback : fallback;
    };
    const name = document.querySelector<HTMLInputElement>("#projectName")?.value || "Vivienda 01";
    return {
      name,
      length: value("#projectLength", 8),
      width: value("#projectWidth", 6),
      height: value("#projectHeight", 2.6),
      floors: value("#projectFloors", 1),
      bedrooms: value("#projectBedrooms", 1),
      windowsPerFloor: value("#projectWindows", 2),
      windowPlacements: getDefaultWindowPlacements({
        length: value("#projectLength", 8),
        windowsPerFloor: value("#projectWindows", 2)
      }),
      includeFurnishings: document.querySelector<HTMLInputElement>("#includeFurnishings")?.checked ?? true
    };
  }

  private setInteriorMode(enabled: boolean): void {
    if (enabled && !this.isConstructionFinished() && !this.vrPreview) {
      this.status.textContent = "Completa las cinco etapas para entrar y recorrer la vivienda.";
      return;
    }
    this.interiorMode = enabled;
    this.clearPressedKeys();
    this.interiorButton.textContent = enabled ? "Vista exterior" : "Entrar al interior";
    this.interiorButton.setAttribute("aria-pressed", String(enabled));
    this.roof.visible = enabled ? false : this.roofButton.getAttribute("aria-pressed") === "true";
    if (enabled) {
      this.controls.minDistance = 0.1;
      this.controls.maxDistance = Math.max(this.state.project.length, this.state.project.width);
      this.controls.minPolarAngle = 0.12;
      this.controls.maxPolarAngle = Math.PI - 0.12;
      const floor = this.floorView === "2" ? 1 : 0;
      this.interiorFloorHeight = floor * this.state.project.height;
      const start = this.getInteriorStartPosition(floor);
      const layout = createHouseLayout(this.state.project);
      const x0 = -this.state.project.length / 2;
      const z0 = -this.state.project.width / 2;
      const focus = floor === 1
        ? {
          x: x0 + layout.bedrooms[0].x + layout.bedrooms[0].width * 0.5,
          z: z0 + layout.bedrooms[0].depth * 0.5
        }
        : {
          x: x0 + layout.social.x + layout.social.width * 0.32,
          z: z0 + layout.social.z + layout.social.depth * 0.55
        };
      this.camera.position.set(start.x, this.interiorFloorHeight + 1.65, start.z);
      this.controls.target.set(focus.x, this.interiorFloorHeight + 1.45, focus.z);
      this.renderer.domElement.focus({ preventScroll: true });
    } else {
      this.resetView();
      return;
    }
    this.controls.update();
    this.applyConstructionProgress();
    this.status.textContent = this.currentSceneStatusMessage();
  }

  private currentSceneStatusMessage(): string {
    if (!this.interiorMode) return this.constructionStatusMessage();
    const floor = this.interiorFloorHeight >= this.state.project.height * 0.75 ? 2 : 1;
    return `Interior · piso ${floor}. WASD: girar la cámara · flechas: caminar · Espacio: abrir/cerrar puerta.`;
  }

  private getInteriorStartPosition(floor: number): THREE.Vector3 {
    const layout = createHouseLayout(this.state.project);
    const { length, width, height } = this.state.project;
    const x0 = -length / 2;
    const z0 = -width / 2;
    if (floor === 1 && this.state.project.floors > 1) {
      const bedroom = layout.bedrooms[0];
      return new THREE.Vector3(
        x0 + bedroom.x + bedroom.width * 0.27,
        height,
        z0 + bedroom.depth * 0.2
      );
    }
    const sharedFrontage = length - layout.bathroom.x - layout.bathroom.width;
    const mainDoorX = x0 + layout.bathroom.x + layout.bathroom.width + sharedFrontage * 0.55;
    return new THREE.Vector3(
      mainDoorX,
      0,
      z0 + 1.1
    );
  }

  private handleInteriorKeydown(event: KeyboardEvent): void {
    if (!this.interiorMode || this.renderer.xr.isPresenting) return;
    const target = event.target;
    if (target instanceof HTMLElement && (
      target.isContentEditable || ["INPUT", "SELECT", "TEXTAREA", "BUTTON"].includes(target.tagName)
    )) return;
    if (event.code === "Space") {
      event.preventDefault();
      if (!event.repeat) this.toggleDoorFromView();
      return;
    }
    const key = event.key.toLowerCase();
    if (["w", "a", "s", "d"].includes(key)) {
      event.preventDefault();
      this.pressedLookKeys.add(key);
      return;
    }
    if (!["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) return;
    event.preventDefault();
    this.pressedWalkKeys.add(key);
  }

  private clearPressedKeys(): void {
    this.pressedWalkKeys.clear();
    this.pressedLookKeys.clear();
  }

  private updateDesktopLook(deltaSeconds: number): void {
    if (deltaSeconds === 0 || this.pressedLookKeys.size === 0) return;
    const horizontal = Number(this.pressedLookKeys.has("d")) - Number(this.pressedLookKeys.has("a"));
    const vertical = Number(this.pressedLookKeys.has("w")) - Number(this.pressedLookKeys.has("s"));
    if (horizontal === 0 && vertical === 0) return;

    const offset = this.controls.target.clone().sub(this.camera.position);
    const spherical = new THREE.Spherical().setFromVector3(offset);
    spherical.theta += horizontal * 1.8 * deltaSeconds;
    spherical.phi = THREE.MathUtils.clamp(
      spherical.phi - vertical * 1.2 * deltaSeconds,
      0.12,
      Math.PI - 0.12
    );
    offset.setFromSpherical(spherical);
    this.controls.target.copy(this.camera.position).add(offset);
    this.controls.update();
  }

  private updateDesktopLocomotion(deltaSeconds: number): void {
    if (deltaSeconds === 0 || this.pressedWalkKeys.size === 0) return;
    const forwardInput = Number(this.pressedWalkKeys.has("arrowup")) -
      Number(this.pressedWalkKeys.has("arrowdown"));
    const sideInput = Number(this.pressedWalkKeys.has("arrowright")) -
      Number(this.pressedWalkKeys.has("arrowleft"));
    if (forwardInput === 0 && sideInput === 0) return;

    const forward = this.camera.getWorldDirection(new THREE.Vector3());
    forward.y = 0;
    forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    const movement = forward.multiplyScalar(forwardInput).addScaledVector(right, sideInput);
    if (movement.lengthSq() === 0) return;
    movement.normalize().multiplyScalar(2.2 * deltaSeconds);

    const current = this.camera.position.clone();
    const candidate = current.clone().add(movement);
    const movementOptions = [
      { x: candidate.x, z: candidate.z },
      { x: candidate.x, z: current.z },
      { x: current.x, z: candidate.z }
    ];
    let nextPosition: THREE.Vector3 | undefined;
    let floorHeight = this.interiorFloorHeight;
    for (const option of movementOptions) {
      const optionFloorHeight = this.getStairFloorHeight(option.x, option.z, this.interiorFloorHeight);
      if (optionFloorHeight === undefined) continue;
      if (!this.isSafeStairTransition(option.x, option.z, this.interiorFloorHeight, optionFloorHeight)) continue;
      if (this.isWalkPositionBlocked(option.x, option.z, optionFloorHeight)) continue;
      nextPosition = new THREE.Vector3(option.x, current.y, option.z);
      floorHeight = optionFloorHeight;
      break;
    }
    if (!nextPosition) return;

    const previousFloor = this.interiorFloorHeight >= this.state.project.height * 0.75 ? 2 : 1;
    const heightChange = floorHeight - this.interiorFloorHeight;
    nextPosition.y = floorHeight + 1.65;
    this.camera.position.copy(nextPosition);
    this.controls.target.add(new THREE.Vector3(nextPosition.x - current.x, heightChange, nextPosition.z - current.z));
    this.interiorFloorHeight = floorHeight;
    const currentFloor = floorHeight >= this.state.project.height * 0.75 ? 2 : 1;
    if (currentFloor !== previousFloor) {
      this.status.textContent = `Interior · piso ${currentFloor}. Usa flechas o WASD para continuar.`;
    }
  }

  private getStairFloorHeight(x: number, z: number, currentHeight: number): number | undefined {
    if (this.state.project.floors < 2) return 0;
    const layout = createHouseLayout(this.state.project);
    const { length, width, height } = this.state.project;
    const stairwell = this.getStairwell(layout, -length / 2, -width / 2, height);
    const gap = 0.12;
    const flightWidth = (stairwell.width - gap) / 2;
    const inFirstFlight = x >= stairwell.x - 0.12 && x <= stairwell.x + flightWidth + 0.12;
    const secondFlightX = stairwell.x + flightWidth + gap;
    const inSecondFlight = x >= secondFlightX - 0.12 && x <= secondFlightX + flightWidth + 0.12;
    const firstRun = stairwell.stepsPerFlight * stairwell.treadDepth;
    const landingStart = stairwell.z + firstRun;
    const landingEnd = stairwell.z + stairwell.depth;
    if (inFirstFlight && z >= stairwell.z && z <= landingStart) {
      return height / 2 * THREE.MathUtils.clamp((z - stairwell.z) / firstRun, 0, 1);
    }
    if (inSecondFlight && z >= landingEnd - firstRun && z <= landingEnd) {
      return height / 2 + height / 2 * THREE.MathUtils.clamp(
        (landingEnd - z) / firstRun,
        0,
        1
      );
    }
    if (x >= stairwell.x && x <= stairwell.x + stairwell.width &&
      z >= landingStart && z <= landingEnd) return height / 2;
    if (currentHeight <= 0.08) return 0;
    if (currentHeight >= height - 0.08) return height;
    return undefined;
  }

  private isSafeStairTransition(
    x: number,
    z: number,
    currentHeight: number,
    floorHeight: number
  ): boolean {
    const { length, width, height, floors } = this.state.project;
    if (floors < 2) return floorHeight === 0;
    if (currentHeight <= 0.08 || currentHeight >= height - 0.08) return true;
    if (floorHeight <= 0.08 || floorHeight >= height - 0.08) return true;
    const stairwell = this.getStairwell(
      createHouseLayout(this.state.project),
      -length / 2,
      -width / 2,
      height
    );
    return x >= stairwell.x - WALKER_RADIUS &&
      x <= stairwell.x + stairwell.width + WALKER_RADIUS &&
      z >= stairwell.z - WALKER_RADIUS &&
      z <= stairwell.z + stairwell.depth + WALKER_RADIUS;
  }

  private isWalkPositionBlocked(x: number, z: number, floorHeight: number): boolean {
    const { length, width } = this.state.project;
    const margin = WALKER_RADIUS;
    if (
      x < -length / 2 + margin || x > length / 2 - margin ||
      z < -width / 2 + margin || z > width / 2 - margin
    ) return true;

    let blocked = false;
    [this.root, this.staircase].forEach(group => {
      group.updateWorldMatrix(true, true);
      group.traverse(object => {
        if (blocked || !(object instanceof THREE.Mesh) || !object.userData.walkBarrier) return;
        let ancestor: THREE.Object3D | null = object;
        while (ancestor && ancestor.visible) ancestor = ancestor.parent;
        if (ancestor) return;
        const bounds = new THREE.Box3().setFromObject(object);
        if (floorHeight + 1.55 < bounds.min.y || floorHeight + 0.15 > bounds.max.y) return;
        if (
          x >= bounds.min.x - margin && x <= bounds.max.x + margin &&
          z >= bounds.min.z - margin && z <= bounds.max.z + margin
        ) blocked = true;
      });
    });
    return blocked;
  }

  private addVrButton(): void {
    const host = this.requireElement<HTMLElement>("#vrButtonHost");
    const button = document.createElement("button");
    this.vrButton = button;
    button.type = "button";
    button.textContent = "Comprobando visor...";
    button.setAttribute("aria-label", "Entrar a la vivienda en realidad virtual");
    host.appendChild(button);

    if (!window.isSecureContext) {
      button.disabled = true;
      button.textContent = "VR requiere HTTPS";
      return;
    }

    const xr = navigator.xr;
    if (!xr) {
      button.disabled = true;
      button.textContent = "Visor VR no disponible";
      return;
    }

    button.disabled = true;
    void xr.isSessionSupported("immersive-vr").then(supported => {
      this.vrSessionSupported = supported;
      button.disabled = !supported;
      button.textContent = !supported
        ? "Visor VR no compatible"
        : this.isConstructionFinished() ? "Entrar en VR" : "Entrar en VR (vista previa)";
      this.status.textContent = this.currentSceneStatusMessage();
    }).catch((error: unknown) => {
      this.vrSessionSupported = false;
      button.disabled = true;
      button.textContent = "No se pudo comprobar VR";
      const detail = error instanceof Error ? error.message : String(error);
      this.status.textContent = `No se pudo comprobar WebXR: ${detail}`;
      console.error("No se pudo comprobar la compatibilidad WebXR.", error);
    });

    button.addEventListener("click", async () => {
      try {
        let session: XRSession;
        try {
          this.renderer.xr.setReferenceSpaceType("local-floor");
          session = await xr.requestSession("immersive-vr", {
            requiredFeatures: ["local-floor"],
            optionalFeatures: ["bounded-floor", "hand-tracking"]
          });
        } catch {
          // Algunos visores o emuladores no ofrecen "local-floor": se reintenta con "local".
          this.renderer.xr.setReferenceSpaceType("local");
          session = await xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor", "hand-tracking"] });
        }
        await this.renderer.xr.setSession(session);
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        this.status.textContent = `No se pudo iniciar la sesión VR: ${detail}`;
        console.error("No se pudo iniciar la sesión WebXR.", error);
      }
    });

    this.renderer.xr.addEventListener("sessionstart", () => {
      this.controls.enabled = false;
      this.clearPressedKeys();
      this.desktopInteriorMode = this.interiorMode;
      this.desktopFloorView = this.floorView;
      this.desktopCameraPosition.copy(this.camera.position);
      this.desktopCameraQuaternion.copy(this.camera.quaternion);
      this.vrPreview = !this.isConstructionFinished();
      this.interiorMode = true;
      this.floorView = "all";
      this.floorViewSelect.value = "all";
      this.interiorFloorHeight = 0;
      this.interiorButton.textContent = "Vista exterior";
      this.interiorButton.setAttribute("aria-pressed", "true");
      this.applyConstructionProgress();
      this.camera.position.set(0, 0, 0);
      this.camera.quaternion.identity();
      const start = this.getInteriorStartPosition(0);
      this.playerRig.position.set(start.x, 0, start.z);
      this.status.textContent = this.vrPreview
        ? "VR activa (vista previa de la vivienda terminada): camina con la palanca izquierda."
        : "VR activa: camina con la palanca izquierda y recorre las gradas para cambiar de piso.";
    });
    this.renderer.xr.addEventListener("sessionend", () => {
      this.controls.enabled = true;
      this.clearPressedKeys();
      this.playerRig.position.set(0, 0, 0);
      this.vrPreview = false;
      this.interiorMode = false;
      this.floorView = this.desktopFloorView;
      this.floorViewSelect.value = this.desktopFloorView;
      this.interiorMode = this.desktopInteriorMode && this.isConstructionFinished();
      this.interiorButton.textContent = this.interiorMode ? "Vista exterior" : "Entrar al interior";
      this.interiorButton.setAttribute("aria-pressed", String(this.interiorMode));
      this.camera.position.copy(this.desktopCameraPosition);
      this.camera.quaternion.copy(this.desktopCameraQuaternion);
      this.interiorFloorHeight = this.desktopInteriorMode
        ? (this.desktopFloorView === "2" ? this.state.project.height : 0)
        : 0;
      this.applyConstructionProgress();
      this.controls.update();
      this.status.textContent = this.currentSceneStatusMessage();
    });
  }

  private updateVrLocomotion(deltaSeconds: number): void {
    const session = this.renderer.xr.getSession();
    const input = session ? [...session.inputSources].find(source => source.handedness === "left" && source.gamepad) : undefined;
    const gamepad = input?.gamepad;
    if (!gamepad) return;

    const axisStart = gamepad.axes.length >= 4 ? 2 : 0;
    const horizontal = gamepad.axes[axisStart] || 0;
    const vertical = gamepad.axes[axisStart + 1] || 0;
    if (Math.abs(horizontal) < 0.15 && Math.abs(vertical) < 0.15) return;
    const xrCamera = this.renderer.xr.getCamera();
    const forward = xrCamera.getWorldDirection(new THREE.Vector3());
    forward.y = 0;
    forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    const movement = forward.multiplyScalar(-vertical).addScaledVector(right, horizontal);
    if (movement.lengthSq() === 0) return;
    movement.normalize().multiplyScalar(2 * deltaSeconds);
    const candidate = this.playerRig.position.clone().add(movement);
    const currentHeight = this.playerRig.position.y;
    const floorHeight = this.getStairFloorHeight(candidate.x, candidate.z, currentHeight);
    if (
      floorHeight === undefined ||
      !this.isSafeStairTransition(candidate.x, candidate.z, currentHeight, floorHeight)
    ) return;
    candidate.y = floorHeight;
    if (this.isWalkPositionBlocked(candidate.x, candidate.z, floorHeight)) return;
    this.playerRig.position.copy(candidate);
    this.interiorFloorHeight = floorHeight;
  }

  private vrAvailabilityMessage(): string {
    if (!window.isSecureContext) return "VR requiere HTTPS o localhost. En un visor conectado por red, abre la versión publicada bajo HTTPS.";
    if (!("xr" in navigator)) return "Este navegador no expone WebXR. Abre la app en Meta Quest Browser u otro navegador WebXR.";
    if (this.vrSessionSupported === null) return "Comprobando si el navegador puede iniciar una sesión WebXR.";
    if (!this.vrSessionSupported) return "Este navegador o dispositivo no admite sesiones VR inmersivas.";
    const finished = this.state.progress.every((value, index) => value >= [4, 6, 10, 8, 6][index]);
    return `${this.state.project.name} · ${this.state.project.length.toFixed(2)} × ${this.state.project.width.toFixed(2)} m · ${finished ? "vivienda terminada" : "modelo 3D listo"}`;
  }

  private resize(): void {
    const width = Math.max(1, this.host.clientWidth);
    const height = Math.max(1, this.host.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  private clearGroup(group: THREE.Group): void {
    group.traverse(object => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach(material => {
          material.map?.dispose();
          material.dispose();
        });
      }
    });
    group.clear();
  }

  private captureSteps(startIndex: number, stepCount: number): THREE.Group[] {
    const added = this.root.children.slice(startIndex);
    added.forEach(object => object.removeFromParent());
    const steps = Array.from({ length: stepCount }, () => new THREE.Group());
    added.forEach((object, index) => {
      const stepIndex = Math.min(stepCount - 1, Math.floor(index * stepCount / Math.max(added.length, 1)));
      steps[stepIndex].add(object);
    });
    steps.forEach(step => this.root.add(step));
    return steps;
  }

  private applyConstructionProgress(): void {
    this.constructionSteps.forEach((steps, stageIndex) => {
      const completed = this.vrPreview ? STAGE_ACTIONS[stageIndex] : Math.min(this.state.progress[stageIndex] || 0, STAGE_ACTIONS[stageIndex]);
      steps.forEach((step, index) => {
        step.visible = index < completed;
        const opacity = this.interiorMode && this.frontWallSteps.has(step)
          ? 0.24
          : this.floorView === "2" ? DIMMED_FLOOR_OPACITY : 1;
        this.setGroupOpacity(step, opacity);
      });
      (this.upperConstructionSteps[stageIndex] || []).forEach((step, index) => {
        step.visible = index < completed;
        const opacity = this.interiorMode && this.frontWallSteps.has(step)
          ? 0.24
          : this.floorView === "1" ? DIMMED_FLOOR_OPACITY : 1;
        this.setGroupOpacity(step, opacity);
      });
    });
    const finished = this.isConstructionFinished() || this.vrPreview;
    this.interiorButton.disabled = !finished;
    this.interiorButton.title = finished
      ? "Entra a recorrer la vivienda terminada"
      : "Completa las cinco etapas para entrar a la vivienda";
    if (this.vrButton && this.vrSessionSupported !== null) {
      this.vrButton.disabled = !this.vrSessionSupported;
      this.vrButton.textContent = !this.vrSessionSupported
        ? "Visor VR no compatible"
        : this.isConstructionFinished() ? "Entrar en VR" : "Entrar en VR (vista previa)";
    }
    this.roofButton.disabled = !finished;
    if (!finished) {
      this.roofUserToggled = false;
      this.roofButton.setAttribute("aria-pressed", "false");
      this.roofButton.textContent = "Techo · incluido";
    } else if (!this.roofUserToggled) {
      this.roofButton.setAttribute("aria-pressed", "true");
      this.roofButton.textContent = "Ocultar techo";
    }
    this.roof.visible = this.roofButton.getAttribute("aria-pressed") === "true" && finished && !this.interiorMode;
    this.staircase.visible = this.state.project.floors > 1 && finished;
    this.residents.visible = finished && this.floorView !== "2";
    this.root.traverse(object => {
      if (object.userData.optionalFurnishings === true) {
        object.visible = this.state.project.includeFurnishings;
      }
    });
  }

  private isConstructionFinished(): boolean {
    return this.state.progress.every((value, index) => value >= STAGE_ACTIONS[index]);
  }

  private setGroupOpacity(group: THREE.Group, opacity: number): void {
    group.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      let materials = object.userData.floorViewMaterials as THREE.Material[] | undefined;
      if (!materials && opacity < 1) {
        const source = Array.isArray(object.material) ? object.material : [object.material];
        materials = source.map(material => {
          const clone = material.clone();
          clone.userData.floorViewBase = {
            opacity: clone.opacity,
            transparent: clone.transparent,
            depthWrite: clone.depthWrite
          };
          return clone;
        });
        object.userData.floorViewMaterials = materials;
        object.material = Array.isArray(object.material) ? materials : materials[0];
      }
      if (!materials) return;
      materials.forEach(material => {
        const base = material.userData.floorViewBase as {
          opacity: number;
          transparent: boolean;
          depthWrite: boolean;
        };
        material.opacity = base.opacity * opacity;
        material.transparent = opacity < 1 || base.transparent;
        material.depthWrite = opacity < 1 ? false : base.depthWrite;
        material.needsUpdate = true;
      });
    });
  }

  private constructionStatusMessage(): string {
    const finished = this.state.progress.every((value, index) => value >= STAGE_ACTIONS[index]);
    if (finished) return "Vivienda terminada. Usa los controles para revisar los espacios y la cubierta.";
    const stage = Math.min(this.state.active, STAGE_NAMES.length - 1);
    return `${STAGE_NAMES[stage]}: ${this.state.progress[stage]} de ${STAGE_ACTIONS[stage]} pasos visibles. Completa la etapa para continuar la construcción.`;
  }

  private addWindowPlacementSurfaces(
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    height: number,
    floors: number
  ): void {
    this.windowPlacementSurfaces.length = 0;
    const material = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      colorWrite: false,
      depthWrite: false,
      color: "#68a779",
      side: THREE.DoubleSide
    });
    this.windowPlacementMaterial = material;
    const addSurface = (wall: WindowWall, geometry: THREE.PlaneGeometry, x: number, z: number, rotationY = 0): void => {
      const surface = new THREE.Mesh(geometry, material);
      surface.position.set(x, 0, z);
      surface.rotation.y = rotationY;
      surface.userData.windowPlacementWall = wall;
      this.root.add(surface);
      this.windowPlacementSurfaces.push(surface);
    };
    for (let floor = 0; floor < floors; floor++) {
      const y = floor * height;
      const front = new THREE.PlaneGeometry(x1 - x0, height);
      front.translate(0, height / 2, 0);
      const back = front.clone();
      const side = new THREE.PlaneGeometry(z1 - z0, height);
      side.translate(0, height / 2, 0);
      const right = side.clone();
      addSurface("front", front, 0, z0 - WALL_THICKNESS / 2 - 0.015);
      addSurface("back", back, 0, z1 + WALL_THICKNESS / 2 + 0.015);
      addSurface("left", side, x0 - WALL_THICKNESS / 2 - 0.015, 0, Math.PI / 2);
      addSurface("right", right, x1 + WALL_THICKNESS / 2 + 0.015, 0, Math.PI / 2);
      this.windowPlacementSurfaces.slice(-4).forEach(surface => { surface.position.y = y; });
    }
  }

  private buildHouse(): void {
    this.clearGroup(this.root);
    this.clearGroup(this.roof);
    this.clearGroup(this.staircase);
    this.clearGroup(this.environment);
    this.clearGroup(this.residents);
    this.clearGroup(this.neighborhood);
    this.ambientWalkers = [];
    this.constructionSteps = [];
    this.upperConstructionSteps = [];
    this.frontWallSteps.clear();
    const { length, width, height } = this.state.project;
    const floors = this.state.project.floors;
    const layout = createHouseLayout(this.state.project);
    const x0 = -length / 2;
    const z0 = -width / 2;
    const x1 = length / 2;
    const z1 = width / 2;
    const bedroomX = x0 + layout.bedroomZoneWidth;
    const bedroomZ = z0 + layout.bedroom.depth;
    const bathroomX = x0 + layout.bathroom.x;
    const bathroomRightX = bathroomX + layout.bathroom.width;
    const bathroomZ = z0 + layout.bathroom.z;
    const bathroomZ1 = bathroomZ + layout.bathroom.depth;
    const wall = this.createStuccoMaterial(this.state.exteriorPaintColor, 0.82);
    const insideWall = this.createStuccoMaterial(this.state.interiorPaintColor, 0.88);
    wall.name = "Muro exterior con revoque y pintura";
    insideWall.name = "Muro interior con revoque y pintura";
    const frontWallMaterials = [wall, wall, wall, wall, insideWall, wall];
    const backWallMaterials = [wall, wall, wall, wall, wall, insideWall];
    const leftWallMaterials = [wall, insideWall, wall, wall, wall, wall];
    const rightWallMaterials = [insideWall, wall, wall, wall, wall, wall];
    const trim = new THREE.MeshStandardMaterial({ color: "#b9a58b", roughness: 0.65 });
    const wood = new THREE.MeshStandardMaterial({ color: "#8b5938", roughness: 0.56 });
    const doorWood = this.createWoodMaterial();
    trim.name = "Moldura de madera";
    wood.name = "Madera para mobiliario";
    doorWood.name = "Madera con veta natural";
    const stairMaterial = new THREE.MeshStandardMaterial({ color: "#c5beb0", roughness: 0.84 });
    const frame = new THREE.MeshStandardMaterial({ color: "#444e48", metalness: 0.55, roughness: 0.38 });
    frame.name = "Perfiles metálicos y herrajes";
    const glass = new THREE.MeshPhysicalMaterial({
      color: "#a7d6df",
      roughness: 0.12,
      metalness: 0.08,
      transmission: 0.28,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide
    });
    glass.name = "Vidrio incoloro";
    const white = new THREE.MeshStandardMaterial({ color: "#f7f5ef", roughness: 0.7 });
    const ceramic = new THREE.MeshStandardMaterial({ color: "#f1f0eb", roughness: 0.28 });
    const brass = new THREE.MeshStandardMaterial({ color: "#c5a45f", metalness: 0.72, roughness: 0.28 });
    white.name = "Loza sanitaria blanca";
    ceramic.name = "Cerámica esmaltada";
    brass.name = "Metal de grifería y herrajes";
    const teal = new THREE.MeshStandardMaterial({ color: "#54877a", roughness: 0.92 });
    const sofaFabric = new THREE.MeshStandardMaterial({ color: "#879b8c", roughness: 0.94 });
    const mattress = new THREE.MeshStandardMaterial({ color: "#e5ded2", roughness: 0.95 });
    const cabinet = new THREE.MeshStandardMaterial({ color: "#8a684d", roughness: 0.78 });
    const counter = new THREE.MeshStandardMaterial({ color: "#ded7ca", roughness: 0.46 });
    const base = this.boxMaterial("#d8c9b0", 0.86);

    const doorWidth = layout.mainDoorWidth;
    const sharedFrontage = length - layout.bathroom.x - layout.bathroom.width;
    const doorX = x0 + layout.bathroom.x + layout.bathroom.width + sharedFrontage * 0.55;
    const windowPlacements = layout.windowPlacements;
    const windowBottom = Math.min(0.95, height * 0.36);
    const getWindowCenter = (placement: WindowPlacement): number =>
      (placement.wall === "front" || placement.wall === "back")
        ? x0 + placement.position * length
        : z0 + placement.position * width;
    const getWindowOpenings = (wallName: WindowWall): Array<{
      center: number;
      width: number;
      bottom: number;
      top: number;
      kind: "window";
    }> => windowPlacements.filter(placement => placement.wall === wallName).map(placement => ({
      center: getWindowCenter(placement),
      width: layout.windowWidth,
      bottom: windowBottom,
      top: windowBottom + layout.windowHeight,
      kind: "window"
    }));
    this.addWindowPlacementSurfaces(x0, x1, z0, z1, height, floors);

    const settingOut = [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1]
    ];
    const stakeMaterial = this.boxMaterial("#9a7045", 0.85);
    const lineMaterial = new THREE.LineBasicMaterial({ color: "#cf8f45" });
    settingOut.forEach(([x, z], index) => {
      const start = this.root.children.length;
      const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.5, 8), stakeMaterial);
      stake.position.set(x, 0.25, z);
      this.root.add(stake);
      const next = settingOut[(index + 1) % settingOut.length];
      const line = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(x, 0.04, z),
        new THREE.Vector3(next[0], 0.04, next[1])
      ]);
      this.root.add(new THREE.Line(line, lineMaterial));
      this.constructionSteps[0] = [
        ...(this.constructionSteps[0] || []),
        ...this.captureSteps(start, 1)
      ];
    });

    const foundationMaterial = this.boxMaterial("#aaa79e", 0.9);
    const foundationPieces: Array<() => void> = [
      () => this.addBox(this.root, length, 0.34, 0.34, 0, -0.21, z0, foundationMaterial, true, true),
      () => this.addBox(this.root, length, 0.34, 0.34, 0, -0.21, z1, foundationMaterial, true, true),
      () => this.addBox(this.root, 0.34, 0.34, width, x0, -0.21, 0, foundationMaterial, true, true),
      () => this.addBox(this.root, 0.34, 0.34, width, x1, -0.21, 0, foundationMaterial, true, true),
      () => {
        this.addBox(this.root, layout.bedroomZoneWidth, 0.34, 0.34, (x0 + bedroomX) / 2, -0.21, bedroomZ, foundationMaterial, true, true);
        this.addBox(this.root, 0.34, 0.34, layout.bathroom.depth, bathroomRightX, -0.21, bathroomZ + layout.bathroom.depth / 2, foundationMaterial, true, true);
        this.addBox(this.root, layout.bathroom.width, 0.34, 0.34, (bathroomX + bathroomRightX) / 2, -0.21, bathroomZ1, foundationMaterial, true, true);
        this.addBox(this.root, 0.34, 0.34, layout.bedroom.depth, bedroomX, -0.21, z0 + layout.bedroom.depth / 2, foundationMaterial, true, true);
        layout.bedrooms.slice(1).forEach(room => {
          this.addBox(this.root, 0.34, 0.34, layout.bedroom.depth, x0 + room.x, -0.21, z0 + layout.bedroom.depth / 2, foundationMaterial, true, true);
        });
      }
    ];
    this.constructionSteps[1] = [];
    const slabStart = this.root.children.length;
    this.addBox(this.root, length + 0.2, FLOOR_THICKNESS, width + 0.2, 0, -FLOOR_THICKNESS / 2, 0, base, true, true);
    this.constructionSteps[1].push(...this.captureSteps(slabStart, 1));
    foundationPieces.forEach(addPiece => {
      const start = this.root.children.length;
      addPiece();
      this.constructionSteps[1].push(...this.captureSteps(start, 1));
    });

    this.constructionSteps[2] = [];
    const addWallStep = (addWall: () => void, steps: number): void => {
      const start = this.root.children.length;
      addWall();
      this.constructionSteps[2].push(...this.captureSteps(start, steps));
    };

    const frontWallStart = this.root.children.length;
    this.addWallAlongX(z0, x0, x1, height, [{
      center: doorX,
      width: doorWidth,
      bottom: 0,
      top: layout.doorHeight,
      kind: "door"
    }, ...getWindowOpenings("front")], frontWallMaterials);
    const frontWallGroups = this.captureSteps(frontWallStart, 3);
    frontWallGroups.forEach(group => this.frontWallSteps.add(group));
    this.constructionSteps[2].push(...frontWallGroups);
    addWallStep(() => this.addWallAlongX(z1, x0, x1, height, getWindowOpenings("back"), backWallMaterials), 2);
    addWallStep(() => this.addWallAlongZ(x0, z0, z1, height, getWindowOpenings("left"), leftWallMaterials), 1);
    addWallStep(() => this.addWallAlongZ(x1, z0, z1, height, getWindowOpenings("right"), rightWallMaterials), 1);

    const bathroomDoorZ = bathroomZ + layout.bathroom.depth * 0.55;
    addWallStep(() => {
      layout.bedrooms.slice(1).forEach(room => {
        this.addWallAlongZ(x0 + room.x, z0, bedroomZ, height, undefined, insideWall);
      });
    }, 1);
    addWallStep(() => {
      layout.bedrooms.forEach(room => {
        this.addWallAlongX(bedroomZ, x0 + room.x, x0 + room.x + room.width, height, {
          center: x0 + room.x + room.width / 2,
          width: layout.interiorDoorWidth,
          bottom: 0,
          top: layout.doorHeight,
          kind: "door"
        }, insideWall);
      });
      this.addWallAlongZ(bedroomX, z0, bedroomZ, height, undefined, insideWall);
    }, 1);
    addWallStep(() => {
      this.addWallAlongZ(bathroomRightX, bathroomZ, bathroomZ1, height, {
        center: bathroomDoorZ,
        width: layout.interiorDoorWidth,
        bottom: 0,
        top: layout.doorHeight,
        kind: "door"
      }, insideWall);
      this.addWallAlongX(bathroomZ1, bathroomX, bathroomRightX, height, undefined, insideWall);
    }, 1);

    this.constructionSteps[3] = [];
    const structureStart = this.root.children.length;
    this.addStructure(
      length, width, height, x0, x1, z0, z1, bedroomX, bedroomZ,
      bathroomX, bathroomRightX, bathroomZ, bathroomZ1, layout.bedrooms
    );
    if (floors > 1) {
      const stairwell = this.getStairwell(layout, x0, z0, height);
      this.addFloorWithOpening(
        this.root,
        x0,
        z0,
        length,
        width,
        height - 0.08,
        0.16,
        this.boxMaterial("#b9b7ae", 0.88),
        stairwell
      );
    }
    this.constructionSteps[3].push(...this.captureSteps(structureStart, STAGE_ACTIONS[3]));

    this.constructionSteps[4] = [];
    const addFinishStep = (addFinish: () => void): void => {
      const start = this.root.children.length;
      addFinish();
      this.constructionSteps[4].push(...this.captureSteps(start, 1));
    };
    addFinishStep(() => {
      this.addFloor(length, width);
      this.addBaseboards(length, width, trim);
      this.addExteriorTrim(length, width, height, floors, x0, x1, z0, z1);
    });
    addFinishStep(() => {
      this.addDoorOnX(doorX, z0, doorWidth, layout.doorHeight, doorWood, frame, brass, true);
      const canopyMaterial = this.boxMaterial("#d8d3c6", 0.85);
      this.addBox(this.root, doorWidth + 0.7, 0.08, 0.7, doorX, layout.doorHeight + 0.16, z0 - 0.36, canopyMaterial, true, true);
      this.addBox(this.root, doorWidth + 0.7, 0.2, 0.06, doorX, layout.doorHeight + 0.06, z0 - 0.68, canopyMaterial, true, true);
    });
    addFinishStep(() => {
      windowPlacements.forEach(placement => {
        const center = getWindowCenter(placement);
        if (placement.wall === "front") {
          this.addWindowOnX(center, z0, layout.windowWidth, windowBottom, layout.windowHeight, frame, glass);
        } else if (placement.wall === "back") {
          this.addWindowOnX(center, z1, layout.windowWidth, windowBottom, layout.windowHeight, frame, glass);
        } else {
          this.addWindowOnZ(placement.wall === "left" ? x0 : x1, center, layout.windowWidth, windowBottom, layout.windowHeight, frame, glass);
        }
        this.addWindowSill(placement, center, windowBottom, layout.windowWidth, x0, x1, z0, z1);
      });
    });
    addFinishStep(() => {
      const furnishings = new THREE.Group();
      furnishings.userData.optionalFurnishings = true;
      this.root.add(furnishings);
      layout.bedrooms.forEach((room, index) => {
        this.addDoorOnX(x0 + room.x + room.width / 2, bedroomZ, layout.interiorDoorWidth, layout.doorHeight, doorWood, frame, brass);
        this.addRoomLabel(`DORMITORIO ${index + 1}`, `${room.width.toFixed(2)} × ${room.depth.toFixed(2)} m · ${room.area.toFixed(2)} m²`, room, x0, z0, "#725a43");
        this.addBedroom(room, x0, z0, mattress, white, cabinet, wood, furnishings);
      });
      this.addRoomLabel("BAÑO", `${layout.bathroom.width.toFixed(2)} × ${layout.bathroom.depth.toFixed(2)} m · ${layout.bathroom.area.toFixed(2)} m²`, layout.bathroom, x0, z0, "#3d7478");
      this.addRoomLabel("SALA · COMEDOR · COCINA", `${layout.social.area.toFixed(2)} m² · área abierta`, layout.social, x0, z0, "#466356");
      this.addDimensions(length, width, x0, x1, z0, z1);
    });
    addFinishStep(() => {
      this.addDoorOnZ(bathroomRightX, bathroomDoorZ, layout.interiorDoorWidth, layout.doorHeight, doorWood, frame, brass);
      this.addBathroom(layout.bathroom, x0, z0, ceramic, white, frame, brass);
    });
    addFinishStep(() => {
      const furnishings = new THREE.Group();
      furnishings.userData.optionalFurnishings = true;
      this.root.add(furnishings);
      this.addSocial(layout.social, x0, z0, sofaFabric, teal, cabinet, counter, white, ceramic, brass, floors > 1, furnishings);
      this.addLights(length, width, height, brass, white);
      if (floors > 1) this.addStaircase(this.staircase, this.getStairwell(layout, x0, z0, height), height, stairMaterial, wood);
      this.addRoof(length, width, height * floors, this.createConcreteMaterial());
    });

    for (let stageIndex = 2; stageIndex < this.constructionSteps.length; stageIndex++) {
      this.upperConstructionSteps[stageIndex] = [];
      if (floors < 2) continue;
      this.constructionSteps[stageIndex].forEach((step, stepIndex) => {
        if (stageIndex === 4 && stepIndex === 5) return;
        if (stageIndex === 4 && stepIndex === 1) return;
        const upperStep = step.clone(true);
        upperStep.position.y += height;
        const clonedSlabs: THREE.Mesh[] = [];
        upperStep.traverse(object => {
          if (object instanceof THREE.Mesh && object.userData.upperFloorSlab) clonedSlabs.push(object);
        });
        clonedSlabs.forEach(mesh => mesh.removeFromParent());
        if (this.frontWallSteps.has(step)) {
          this.frontWallSteps.add(upperStep);
          if (stageIndex === 2 && stepIndex === 0) {
            this.addBox(
              upperStep,
              doorWidth,
              height,
              WALL_THICKNESS,
              doorX,
              height / 2,
              z0,
              frontWallMaterials,
              true,
              true
            );
          }
        }
        if (stageIndex === 4 && stepIndex === 0 && floors > 1) {
          const clonedFloorSurfaces: THREE.Mesh[] = [];
          upperStep.traverse(object => {
            if (object instanceof THREE.Mesh && object.userData.floorSurface) clonedFloorSurfaces.push(object);
          });
          clonedFloorSurfaces.forEach(mesh => mesh.removeFromParent());
          this.addFloorSections(
            upperStep,
            0.012,
            length,
            width,
            x0,
            z0,
            this.getStairwell(layout, x0, z0, height)
          );
        }
        this.root.add(upperStep);
        this.upperConstructionSteps[stageIndex].push(upperStep);
      });
    }

    this.addGarden(length, width, layout);
    this.addNeighborhood(length, width);
    this.addResidents(layout, x0, z0);
    this.applyConstructionProgress();
    this.controls.target.set(0, height * 0.42, 0);
    this.controls.update();
  }

  private getStairwell(
    layout: ReturnType<typeof createHouseLayout>,
    x0: number,
    z0: number,
    height: number
  ): StaircaseLayout & { x: number; z: number } {
    const staircase = getStaircaseLayout(height, layout.social.width, layout.social.depth);
    if (!staircase) throw new Error("No se pudo calcular una escalera para la vivienda de dos pisos.");
    return {
      ...staircase,
      x: x0 + layout.social.x + layout.social.width - staircase.width - 0.06,
      z: z0 + layout.social.z + (layout.social.depth - staircase.depth) / 2
    };
  }

  private addFloorWithOpening(
    parent: THREE.Group,
    x0: number,
    z0: number,
    length: number,
    width: number,
    y: number,
    thickness: number,
    material: THREE.Material,
    opening: { x: number; z: number; width: number; depth: number }
  ): void {
    const addSlab = (w: number, d: number, x: number, z: number): void => {
      if (w <= 0.08 || d <= 0.08) return;
      const slab = this.addBox(parent, w, thickness, d, x, y, z, material, true, true);
      slab.userData.upperFloorSlab = true;
    };
    const left = opening.x - x0;
    const right = x0 + length - opening.x - opening.width;
    const front = opening.z - z0;
    const back = z0 + width - opening.z - opening.depth;
    addSlab(left, width, x0 + left / 2, z0 + width / 2);
    addSlab(right, width, opening.x + opening.width + right / 2, z0 + width / 2);
    addSlab(opening.width, front, opening.x + opening.width / 2, z0 + front / 2);
    addSlab(opening.width, back, opening.x + opening.width / 2, opening.z + opening.depth + back / 2);
  }

  private addFloorSections(
    parent: THREE.Group,
    y: number,
    length: number,
    width: number,
    x0: number,
    z0: number,
    opening: { x: number; z: number; width: number; depth: number }
  ): void {
    const addSection = (sectionWidth: number, sectionDepth: number, x: number, z: number): void => {
      if (sectionWidth <= 0.08 || sectionDepth <= 0.08) return;
      const geometry = new THREE.PlaneGeometry(sectionWidth, sectionDepth);
      const material = this.state.floorFinish === "tile"
        ? this.createTileMaterial(sectionWidth, sectionDepth)
        : this.createConcreteMaterial();
      const floor = new THREE.Mesh(geometry, material);
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(x, y, z);
      floor.receiveShadow = true;
      floor.userData.floorSurface = true;
      parent.add(floor);
    };
    const left = opening.x - x0;
    const right = x0 + length - opening.x - opening.width;
    const front = opening.z - z0;
    const back = z0 + width - opening.z - opening.depth;
    addSection(left, width, x0 + left / 2, z0 + width / 2);
    addSection(right, width, opening.x + opening.width + right / 2, z0 + width / 2);
    addSection(opening.width, front, opening.x + opening.width / 2, z0 + front / 2);
    addSection(opening.width, back, opening.x + opening.width / 2, opening.z + opening.depth + back / 2);
  }

  private addStaircase(
    parent: THREE.Group,
    stairwell: StaircaseLayout & { x: number; z: number },
    height: number,
    concrete: THREE.Material,
    wood: THREE.Material
  ): void {
    const flightCount = stairwell.stepsPerFlight;
    const rise = stairwell.riserHeight;
    const treadDepth = stairwell.treadDepth;
    const flightRun = flightCount * treadDepth;
    const landingDepth = stairwell.landingDepth;
    const gap = 0.12;
    const flightWidth = (stairwell.width - gap) / 2;
    const landing = this.addBox(
      parent,
      stairwell.width,
      0.12,
      landingDepth,
      stairwell.x + stairwell.width / 2,
      height / 2 - 0.06,
      stairwell.z + flightRun + landingDepth / 2,
      concrete,
      true,
      true
    );
    landing.userData.stair = true;
    parent.userData.sceneInfo = {
      title: "Escalera interior de hormigón",
      value: this.sceneEstimate.staircaseMaterials,
      valueLabel: "El costo de materiales está incluido en Confinamiento; consulta el presupuesto editable.",
      quantity: `${flightCount * 2} contrahuellas · ${stairwell.width.toFixed(2)} × ${stairwell.depth.toFixed(2)} m`,
      materials: ["Hormigón para peldaños y descanso", "Pasamanos y baranda"]
    } satisfies SceneObjectInfo;

    for (let index = 0; index < flightCount; index++) {
      const firstTread = this.addBox(
        parent,
        flightWidth,
        0.1,
        treadDepth,
        stairwell.x + flightWidth / 2,
        rise * (index + 1) - 0.05,
        stairwell.z + treadDepth * (index + 0.5),
        concrete,
        true,
        true
      );
      firstTread.userData.stair = true;

      const secondTread = this.addBox(
        parent,
        flightWidth,
        0.1,
        treadDepth,
        stairwell.x + flightWidth + gap + flightWidth / 2,
        height / 2 + rise * (index + 1) - 0.05,
        stairwell.z + flightRun + landingDepth - treadDepth * (index + 0.5),
        concrete,
        true,
        true
      );
      secondTread.userData.stair = true;
    }

    this.addStairFlightRails(parent, stairwell.x, stairwell.z, flightWidth, flightRun, 0, height / 2, wood, 1, 0);
    this.addStairFlightRails(
      parent,
      stairwell.x + flightWidth + gap,
      stairwell.z + flightRun + landingDepth,
      flightWidth,
      flightRun,
      height / 2,
      height / 2,
      wood,
      -1,
      1
    );
  }

  private addStairFlightRails(
    parent: THREE.Group,
    x: number,
    z: number,
    width: number,
    run: number,
    startHeight: number,
    rise: number,
    material: THREE.Material,
    direction: 1 | -1,
    outerRailSide: 0 | 1
  ): void {
    const slope = Math.atan2(rise, run);
    const railLength = Math.hypot(rise, run);
    for (const [sideIndex, side] of [0.06, width - 0.06].entries()) {
      for (let index = 0; index <= 4; index++) {
        const progress = index / 4;
        const post = this.addBox(
          parent,
          0.055,
          0.86,
          0.055,
          x + side,
          startHeight + progress * rise + 0.47,
          z + direction * progress * run,
          material,
          true
        );
        post.userData.stair = true;
        if (sideIndex === outerRailSide) post.userData.walkBarrier = true;
      }
      const rail = this.addBox(
        parent,
        0.065,
        railLength,
        0.065,
        x + side,
        startHeight + rise / 2 + 0.93,
        z + direction * run / 2,
        material
      );
      rail.rotation.x = direction * slope;
      rail.userData.stair = true;
      if (sideIndex === outerRailSide) rail.userData.walkBarrier = true;
    }
  }

  private boxMaterial(color: string, roughness: number): THREE.MeshStandardMaterial {
    const material = new THREE.MeshStandardMaterial({ color, roughness });
    const materialNames: Record<string, string> = {
      "#aaa79e": "Hormigón de cimentación",
      "#b9b7ae": "Hormigón armado",
      "#b9b5aa": "Remate de hormigón",
      "#d8c9b0": "Losa de hormigón",
      "#c9c4b8": "Adoquín de acceso",
      "#9a7045": "Estaca de replanteo"
    };
    material.name = materialNames[color.toLowerCase()] || "Material de construcción";
    return material;
  }

  private addExteriorTrim(length: number, width: number, height: number, floors: number, x0: number, x1: number, z0: number, z1: number): void {
    const plinth = this.boxMaterial("#8f8a7e", 0.95);
    const band = this.boxMaterial("#f1ede2", 0.85);
    const t = 0.1;
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    // zócalo de hormigón visto alrededor de toda la vivienda
    this.addBox(this.root, length + 2 * t, 0.42, t, cx, 0.21, z0 - t / 2, plinth, true, true);
    this.addBox(this.root, length + 2 * t, 0.42, t, cx, 0.21, z1 + t / 2, plinth, true, true);
    this.addBox(this.root, t, 0.42, width, x0 - t / 2, 0.21, cz, plinth, true, true);
    this.addBox(this.root, t, 0.42, width, x1 + t / 2, 0.21, cz, plinth, true, true);
    // cinta de entrepiso en viviendas de dos pisos
    for (let floor = 1; floor < floors; floor++) {
      const y = height * floor;
      this.addBox(this.root, length + 0.16, 0.16, 0.08, cx, y, z0 - 0.04, band, true, true);
      this.addBox(this.root, length + 0.16, 0.16, 0.08, cx, y, z1 + 0.04, band, true, true);
      this.addBox(this.root, 0.08, 0.16, width, x0 - 0.04, y, cz, band, true, true);
      this.addBox(this.root, 0.08, 0.16, width, x1 + 0.04, y, cz, band, true, true);
    }
  }

  private addWindowSill(placement: WindowPlacement, center: number, bottom: number, windowWidth: number, x0: number, x1: number, z0: number, z1: number): void {
    const sill = this.boxMaterial("#e7e2d6", 0.8);
    const alongX = placement.wall === "front" || placement.wall === "back";
    const wallCoord = placement.wall === "front" ? z0 - 0.07 : placement.wall === "back" ? z1 + 0.07 : placement.wall === "left" ? x0 - 0.07 : x1 + 0.07;
    if (alongX) this.addBox(this.root, windowWidth + 0.16, 0.05, 0.16, center, bottom - 0.03, wallCoord, sill, true, true);
    else this.addBox(this.root, 0.16, 0.05, windowWidth + 0.16, wallCoord, bottom - 0.03, center, sill, true, true);
  }

  private addBox(
    parent: THREE.Group,
    width: number,
    height: number,
    depth: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material | THREE.Material[],
    castShadow = false,
    receiveShadow = false
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    const materialNames = Array.from(new Set(
      (Array.isArray(material) ? material : [material]).map(item => item.name || "Material de construcción")
    ));
    mesh.name = materialNames[0];
    if (!parent.userData.sceneInfo) {
      mesh.userData.sceneInfo = {
        title: materialNames.join(" · "),
        quantity: `${width.toFixed(2)} × ${height.toFixed(2)} × ${depth.toFixed(2)} m`,
        materials: materialNames,
        valueLabel: "Valor unitario referencial: no disponible para esta pieza."
      } satisfies SceneObjectInfo;
    }
    parent.add(mesh);
    return mesh;
  }

  private addFloor(length: number, width: number): void {
    const geometry = new THREE.PlaneGeometry(length, width);
    const material = this.state.floorFinish === "tile" ? this.createTileMaterial(length, width) : this.createConcreteMaterial();
    const floor = new THREE.Mesh(geometry, material);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.012;
    floor.receiveShadow = true;
    floor.userData.floorSurface = true;
    floor.userData.sceneInfo = {
      title: this.state.floorFinish === "tile" ? "Piso de baldosa cerámica" : "Piso de cemento afinado",
      value: length * width * (this.state.floorFinish === "tile" ? 27.15 : 14.7),
      quantity: `${length.toFixed(2)} × ${width.toFixed(2)} m · ${(length * width).toFixed(2)} m²`,
      materials: this.state.floorFinish === "tile"
        ? ["Baldosa cerámica", "Adhesivo y fragüe", "Colocación"]
        : ["Cemento afinado y pulido"]
    } satisfies SceneObjectInfo;
    this.root.add(floor);
  }

  private createTileMaterial(length: number, width: number): THREE.MeshStandardMaterial {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No se pudo crear la textura del hormigón.");
    context.fillStyle = "#d9d2c5";
    context.fillRect(0, 0, 256, 256);
    context.fillStyle = "#e9e3d8";
    context.fillRect(3, 3, 250, 250);
    context.fillStyle = "#aaa497";
    context.fillRect(0, 0, 256, 4);
    context.fillRect(0, 0, 4, 256);
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(length / 0.6, width / 0.6);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.7 });
    material.name = "Baldosa cerámica";
    return material;
  }

  private createConcreteMaterial(): THREE.MeshStandardMaterial {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No se pudo crear la textura del piso.");
    context.fillStyle = "#aaa79e";
    context.fillRect(0, 0, 128, 128);
    let seed = 41;
    for (let index = 0; index < 280; index++) {
      seed = (seed * 16807) % 2147483647;
      const shade = 130 + seed % 32;
      context.fillStyle = `rgba(${shade}, ${shade - 2}, ${shade - 7}, 0.18)`;
      context.fillRect(seed % 128, (seed >> 5) % 128, 1 + seed % 3, 1);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(5, 4);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.84 });
    material.name = "Hormigón texturizado";
    return material;
  }

  private createStuccoMaterial(color: string, roughness: number): THREE.MeshStandardMaterial {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No se pudo crear la textura de los muros.");
    context.fillStyle = "#eeeae2";
    context.fillRect(0, 0, canvas.width, canvas.height);
    let seed = 73;
    for (let index = 0; index < 900; index++) {
      seed = (seed * 16807) % 2147483647;
      const shade = 180 + seed % 65;
      context.fillStyle = `rgba(${shade}, ${shade - 2}, ${shade - 6}, 0.16)`;
      context.fillRect(seed % canvas.width, (seed >> 5) % canvas.height, 1 + seed % 2, 1 + (seed >> 7) % 2);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(3, 2);
    texture.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ color, map: texture, roughness });
  }

  private createWoodMaterial(): THREE.MeshStandardMaterial {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No se pudo crear la textura de madera.");
    const gradient = context.createLinearGradient(0, 0, canvas.width, 0);
    gradient.addColorStop(0, "#65402c");
    gradient.addColorStop(0.25, "#a46d45");
    gradient.addColorStop(0.5, "#75492f");
    gradient.addColorStop(0.75, "#b17b50");
    gradient.addColorStop(1, "#70452f");
    context.fillStyle = gradient;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = "rgba(54, 29, 17, 0.22)";
    context.lineWidth = 2;
    for (let y = 12; y < canvas.height; y += 24) {
      context.beginPath();
      context.moveTo(0, y);
      context.bezierCurveTo(64, y - 9, 176, y + 9, canvas.width, y - 2);
      context.stroke();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: texture, roughness: 0.72 });
  }

  private addBaseboards(length: number, width: number, material: THREE.Material): void {
    const x0 = -length / 2;
    const x1 = length / 2;
    const z0 = -width / 2;
    const z1 = width / 2;
    this.addBox(this.root, length, 0.11, 0.035, 0, 0.075, z0 + 0.075, material);
    this.addBox(this.root, length, 0.11, 0.035, 0, 0.075, z1 - 0.075, material);
    this.addBox(this.root, 0.035, 0.11, width, x0 + 0.075, 0.075, 0, material);
    this.addBox(this.root, 0.035, 0.11, width, x1 - 0.075, 0.075, 0, material);
  }

  private addWallAlongX(
    z: number,
    start: number,
    end: number,
    height: number,
    opening:
      | { center: number; width: number; bottom: number; top: number; kind: "door" | "window" }
      | Array<{ center: number; width: number; bottom: number; top: number; kind: "door" | "window" }>
      | undefined,
    material: THREE.Material | THREE.Material[]
  ): void {
    const openings = opening ? (Array.isArray(opening) ? opening : [opening]) : [];
    if (openings.length === 0) {
      this.addBarrierWall(end - start, height, WALL_THICKNESS, (start + end) / 2, height / 2, z, material);
      return;
    }
    let cursor = start;
    openings.slice().sort((first, second) => first.center - second.center).forEach(item => {
      const left = Math.max(cursor, item.center - item.width / 2);
      const right = Math.min(end, item.center + item.width / 2);
      if (left > cursor) {
        this.addBarrierWall(left - cursor, height, WALL_THICKNESS, (cursor + left) / 2, height / 2, z, material);
      }
      if (right <= left) return;
      if (item.bottom > 0) {
        this.addBarrierWall(right - left, item.bottom, WALL_THICKNESS, (left + right) / 2, item.bottom / 2, z, material);
      }
      if (item.top < height) {
        this.addBarrierWall(right - left, height - item.top, WALL_THICKNESS, (left + right) / 2, (height + item.top) / 2, z, material);
      }
      cursor = right;
    });
    if (cursor < end) {
      this.addBarrierWall(end - cursor, height, WALL_THICKNESS, (cursor + end) / 2, height / 2, z, material);
    }
  }

  private addBarrierWall(
    width: number,
    height: number,
    depth: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material | THREE.Material[]
  ): void {
    const wall = this.addBox(this.root, width, height, depth, x, y, z, material, true, true);
    wall.userData.walkBarrier = true;
  }

  private addWallAlongZ(
    x: number,
    start: number,
    end: number,
    height: number,
    opening:
      | { center: number; width: number; bottom: number; top: number; kind: "door" | "window" }
      | Array<{ center: number; width: number; bottom: number; top: number; kind: "door" | "window" }>
      | undefined,
    material: THREE.Material | THREE.Material[]
  ): void {
    const openings = opening ? (Array.isArray(opening) ? opening : [opening]) : [];
    if (openings.length === 0) {
      this.addBarrierWall(WALL_THICKNESS, height, end - start, x, height / 2, (start + end) / 2, material);
      return;
    }
    let cursor = start;
    openings.slice().sort((first, second) => first.center - second.center).forEach(item => {
      const near = Math.max(cursor, item.center - item.width / 2);
      const far = Math.min(end, item.center + item.width / 2);
      if (near > cursor) {
        this.addBarrierWall(WALL_THICKNESS, height, near - cursor, x, height / 2, (cursor + near) / 2, material);
      }
      if (far <= near) return;
      if (item.bottom > 0) {
        this.addBarrierWall(WALL_THICKNESS, item.bottom, far - near, x, item.bottom / 2, (near + far) / 2, material);
      }
      if (item.top < height) {
        this.addBarrierWall(WALL_THICKNESS, height - item.top, far - near, x, (height + item.top) / 2, (near + far) / 2, material);
      }
      cursor = far;
    });
    if (cursor < end) {
      this.addBarrierWall(WALL_THICKNESS, height, end - cursor, x, height / 2, (cursor + end) / 2, material);
    }
  }

  private addDoorOnX(
    x: number,
    z: number,
    width: number,
    height: number,
    wood: THREE.Material,
    frame: THREE.Material,
    handle: THREE.Material,
    main = false
  ): void {
    const leafWidth = width - 0.06;
    const pivot = new THREE.Group();
    pivot.position.set(x - width / 2 + 0.03, 0, z + 0.01);
    pivot.userData.interactiveDoor = true;
    pivot.userData.openAngle = -1.25;
    pivot.userData.sceneInfo = {
      title: main ? "Puerta principal de madera" : "Puerta interior de madera",
      value: main ? 325.82 : 214,
      quantity: `${width.toFixed(2)} × ${height.toFixed(2)} m · 1 unidad`,
      materials: [
        "Hoja de madera con textura",
        "Marco y bisagras metálicas",
        "Cerradura y manija",
        main ? "Instalación de puerta principal" : "Instalación de puerta interior"
      ]
    } satisfies SceneObjectInfo;
    this.root.add(pivot);
    const leaf = this.addBox(pivot, leafWidth, height - 0.04, 0.045, leafWidth / 2, height / 2, 0, wood, false, false);
    leaf.userData.interactiveDoorLeaf = true;
    leaf.userData.walkBarrier = true;
    this.addBox(this.root, 0.045, height, 0.075, x - width / 2 + 0.022, height / 2, z, frame);
    this.addBox(this.root, 0.045, height, 0.075, x + width / 2 - 0.022, height / 2, z, frame);
    this.addBox(this.root, width, 0.055, 0.075, x, height - 0.027, z, frame);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), handle);
    knob.position.set(leafWidth * 0.82, height * 0.48, 0.055);
    pivot.add(knob);
  }

  private addDoorOnZ(x: number, z: number, width: number, height: number, wood: THREE.Material, frame: THREE.Material, handle: THREE.Material): void {
    const leafWidth = width - 0.06;
    const pivot = new THREE.Group();
    pivot.position.set(x + 0.01, 0, z - width / 2 + 0.03);
    pivot.userData.interactiveDoor = true;
    pivot.userData.openAngle = 1.25;
    pivot.userData.sceneInfo = {
      title: "Puerta interior de madera",
      value: 214,
      quantity: `${width.toFixed(2)} × ${height.toFixed(2)} m · 1 unidad`,
      materials: ["Hoja de madera con textura", "Marco y bisagras metálicas", "Cerradura y manija", "Instalación"]
    } satisfies SceneObjectInfo;
    this.root.add(pivot);
    const leaf = this.addBox(pivot, 0.045, height - 0.04, leafWidth, 0, height / 2, leafWidth / 2, wood);
    leaf.userData.interactiveDoorLeaf = true;
    leaf.userData.walkBarrier = true;
    this.addBox(this.root, 0.075, height, 0.045, x, height / 2, z - width / 2 + 0.022, frame);
    this.addBox(this.root, 0.075, height, 0.045, x, height / 2, z + width / 2 - 0.022, frame);
    this.addBox(this.root, 0.075, 0.055, width, x, height - 0.027, z, frame);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), handle);
    knob.position.set(0.055, height * 0.48, leafWidth * 0.78);
    pivot.add(knob);
  }

  private addWindowOnX(x: number, z: number, width: number, sill: number, height: number, frame: THREE.Material, glass: THREE.Material): void {
    const window = new THREE.Group();
    window.userData.sceneInfo = {
      title: "Ventana de aluminio y vidrio",
      value: 219.15 + width * height * 25.19 + 35,
      quantity: `${width.toFixed(2)} × ${height.toFixed(2)} m · 1 unidad`,
      materials: ["Marco de aluminio", "Vidrio incoloro de 4 mm", "Instalación y sellado"]
    } satisfies SceneObjectInfo;
    this.root.add(window);
    this.addBox(window, width - 0.1, height - 0.1, 0.025, x, sill + height / 2, z, glass);
    this.addBox(window, width, 0.045, 0.075, x, sill, z, frame);
    this.addBox(window, width, 0.045, 0.075, x, sill + height, z, frame);
    this.addBox(window, 0.045, height, 0.075, x - width / 2, sill + height / 2, z, frame);
    this.addBox(window, 0.045, height, 0.075, x + width / 2, sill + height / 2, z, frame);
    this.addBox(window, 0.025, height - 0.1, 0.09, x, sill + height / 2, z, frame);
  }

  private addWindowOnZ(x: number, z: number, width: number, sill: number, height: number, frame: THREE.Material, glass: THREE.Material): void {
    const window = new THREE.Group();
    window.userData.sceneInfo = {
      title: "Ventana de aluminio y vidrio",
      value: 219.15 + width * height * 25.19 + 35,
      quantity: `${width.toFixed(2)} × ${height.toFixed(2)} m · 1 unidad`,
      materials: ["Marco de aluminio", "Vidrio incoloro de 4 mm", "Instalación y sellado"]
    } satisfies SceneObjectInfo;
    this.root.add(window);
    this.addBox(window, 0.025, height - 0.1, width - 0.1, x, sill + height / 2, z, glass);
    this.addBox(window, 0.075, 0.045, width, x, sill, z, frame);
    this.addBox(window, 0.075, 0.045, width, x, sill + height, z, frame);
    this.addBox(window, 0.075, height, 0.045, x, sill + height / 2, z - width / 2, frame);
    this.addBox(window, 0.075, height, 0.045, x, sill + height / 2, z + width / 2, frame);
    this.addBox(window, 0.09, height - 0.1, 0.025, x, sill + height / 2, z, frame);
  }

  private addRoomLabel(title: string, detail: string, room: { x: number; z: number; width: number; depth: number }, x0: number, z0: number, color: string): void {
    const label = this.createLabel(`${title}\n${detail}`, color);
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(room.width * 0.76, 2.1), 0.36), new THREE.MeshBasicMaterial({
      map: label,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide
    }));
    plaque.rotation.x = -Math.PI / 2;
    plaque.position.set(x0 + room.x + room.width / 2, 0.04, z0 + room.z + room.depth * 0.72);
    this.root.add(plaque);
  }

  private createLabel(text: string, color: string): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 128;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No se pudo crear una etiqueta del modelo.");
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "rgba(255,255,255,0.9)";
    context.strokeStyle = `${color}66`;
    context.lineWidth = 5;
    context.beginPath();
    context.roundRect(8, 8, 752, 112, 22);
    context.fill();
    context.stroke();
    context.fillStyle = color;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "700 31px system-ui, sans-serif";
    context.fillText(text.split("\n")[0], 384, 44);
    context.font = "500 24px system-ui, sans-serif";
    context.fillText(text.split("\n")[1] || "", 384, 84);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  private createDimensionLabel(text: string): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 80;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No se pudo crear una etiqueta de medida.");
    context.fillStyle = "rgba(33,66,48,0.92)";
    context.beginPath();
    context.roundRect(4, 4, 312, 72, 36);
    context.fill();
    context.fillStyle = "#ffffff";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "700 42px system-ui, sans-serif";
    context.fillText(text, 160, 42);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  private addDimensions(length: number, width: number, x0: number, x1: number, z0: number, z1: number): void {
    const material = new THREE.LineBasicMaterial({ color: "#4b6d59" });
    const lengthLine = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x0, 0.055, z1 + 0.48),
      new THREE.Vector3(x1, 0.055, z1 + 0.48)
    ]);
    const widthLine = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x1 + 0.5, 0.055, z0),
      new THREE.Vector3(x1 + 0.5, 0.055, z1)
    ]);
    this.root.add(new THREE.Line(lengthLine, material), new THREE.Line(widthLine, material));
    const lengthLabel = this.createDimensionLabel(`${length.toFixed(2)} m`);
    const widthLabel = this.createDimensionLabel(`${width.toFixed(2)} m`);
    const add = (texture: THREE.CanvasTexture, x: number, z: number): void => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
      sprite.position.set(x, 0.45, z);
      sprite.scale.set(1.9, 0.48, 1);
      sprite.renderOrder = 5;
      this.root.add(sprite);
    };
    add(lengthLabel, 0, z1 + 0.95);
    add(widthLabel, x1 + 0.95, 0);
  }

  private addBedroom(
    room: { x: number; width: number; depth: number },
    x0: number,
    z0: number,
    bed: THREE.Material,
    bedding: THREE.Material,
    wardrobe: THREE.Material,
    wood: THREE.Material,
    furnishings: THREE.Group
  ): void {
    const bedWidth = Math.max(0.9, Math.min(1.4, room.width - 0.8));
    const bedDepth = Math.max(0.9, Math.min(1.9, room.depth - 0.8));
    const x = x0 + room.x + room.width * 0.62;
    const z = z0 + room.depth * 0.6;
    const wardrobeWidth = Math.min(0.55, room.width * 0.25);
    const wardrobeX = x0 + room.x + room.width * 0.15;
    const wardrobeZ = z0 + room.depth * 0.18;
    this.addBox(furnishings, bedWidth, 0.25, bedDepth, x, 0.28, z, wood, true);
    this.addBox(furnishings, bedWidth - 0.04, 0.2, bedDepth - 0.08, x, 0.48, z, bed, true);
    this.addBox(furnishings, bedWidth - 0.08, 0.13, bedDepth * 0.72, x, 0.64, z + bedDepth * 0.04, bedding, true);
    this.addBox(furnishings, bedWidth * 0.35, 0.12, 0.32, x - bedWidth * 0.23, 0.76, z - bedDepth * 0.33, new THREE.MeshStandardMaterial({ color: "#fffdf7", roughness: 1 }));
    this.addBox(furnishings, bedWidth * 0.35, 0.12, 0.32, x + bedWidth * 0.23, 0.76, z - bedDepth * 0.33, new THREE.MeshStandardMaterial({ color: "#fffdf7", roughness: 1 }));
    this.addBox(furnishings, bedWidth - 0.06, 1.0, 0.09, x, 0.67, z - bedDepth / 2, wood, true);
    this.addBox(furnishings, wardrobeWidth, 1.65, 0.52, wardrobeX, 0.85, wardrobeZ, wardrobe, true);
    this.addBox(furnishings, wardrobeWidth + 0.03, 0.04, 0.55, wardrobeX, 1.45, wardrobeZ, wood);
  }

  private addBathroom(room: { x: number; z: number; width: number; depth: number }, x0: number, z0: number, ceramic: THREE.Material, white: THREE.Material, frame: THREE.Material, brass: THREE.Material): void {
    const roomX = x0 + room.x;
    const roomZ = z0 + room.z;
    const bathroomFloor = this.boxMaterial("#d8e5e2", 0.55);
    this.addBox(
      this.root,
      room.width - 0.08,
      0.025,
      room.depth - 0.08,
      roomX + room.width / 2,
      0.035,
      roomZ + room.depth / 2,
      bathroomFloor
    );

    const showerX = roomX + room.width * 0.24;
    const showerZ = roomZ + room.depth * 0.25;
    this.addBox(this.root, 0.82, 0.04, 0.82, showerX, 0.07, showerZ, ceramic);
    const showerGlass = new THREE.MeshPhysicalMaterial({
      color: "#b9dce0",
      roughness: 0.18,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide
    });
    this.addBox(this.root, 0.82, 1.95, 0.025, showerX, 1.04, showerZ - 0.4, showerGlass);
    this.addBox(this.root, 0.025, 1.95, 0.82, showerX - 0.4, 1.04, showerZ, showerGlass);
    for (const x of [showerX - 0.4, showerX + 0.4]) {
      this.addBox(this.root, 0.035, 1.95, 0.04, x, 1.04, showerZ - 0.4, frame);
    }
    for (const z of [showerZ - 0.4, showerZ + 0.4]) {
      this.addBox(this.root, 0.04, 1.95, 0.035, showerX - 0.4, 1.04, z, frame);
    }
    const toiletX = roomX + room.width * 0.74;
    const toiletZ = roomZ + room.depth * 0.27;
    this.addBox(this.root, 0.38, 0.17, 0.54, toiletX, 0.19, toiletZ, white);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.23, 0.22, 24), white);
    bowl.position.set(toiletX, 0.39, toiletZ);
    this.root.add(bowl);
    this.addBox(this.root, 0.38, 0.48, 0.18, toiletX, 0.68, roomZ + room.depth * 0.12, white);

    const sinkX = roomX + room.width * 0.74;
    const sinkZ = roomZ + room.depth * 0.76;
    this.addBox(this.root, 0.52, 0.72, 0.42, sinkX, 0.4, sinkZ, ceramic, true);
    const sink = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.2, 0.11, 24), white);
    sink.position.set(sinkX, 0.81, sinkZ);
    this.root.add(sink);
    this.addBox(this.root, 0.025, 0.34, 0.025, sinkX, 1.02, sinkZ, brass);
  }

  private addSocial(
    room: { x: number; z: number; width: number; depth: number },
    x0: number,
    z0: number,
    sofa: THREE.Material,
    teal: THREE.Material,
    cabinet: THREE.Material,
    counter: THREE.Material,
    white: THREE.Material,
    ceramic: THREE.Material,
    brass: THREE.Material,
    hasStairs: boolean,
    furnishings: THREE.Group
  ): void {
    const left = x0 + room.x;
    const front = z0 + room.z;
    const width = room.width;
    const depth = room.depth;
    const furnishingWidth = Math.max(0.5, width - (hasStairs ? 2 : 0));
    const sofaX = left + furnishingWidth * 0.52;
    const sofaZ = front + depth * 0.78;
    const sofaWidth = Math.min(1.8, furnishingWidth * 0.82);
    const sofaDepth = Math.min(0.78, depth * 0.28);
    this.addBox(furnishings, sofaWidth, 0.25, sofaDepth, sofaX, 0.32, sofaZ, sofa, true);
    this.addBox(
      furnishings,
      sofaWidth,
      0.72,
      0.2,
      sofaX,
      0.68,
      sofaZ + sofaDepth * 0.36,
      sofa,
      true
    );
    const armWidth = 0.16;
    const armOffset = sofaWidth / 2 - armWidth / 2;
    this.addBox(furnishings, armWidth, 0.58, sofaDepth, sofaX - armOffset, 0.57, sofaZ, sofa);
    this.addBox(furnishings, armWidth, 0.58, sofaDepth, sofaX + armOffset, 0.57, sofaZ, sofa);
    const diningWidth = Math.min(1.2, furnishingWidth * 0.62);
    const diningDepth = Math.min(0.78, depth * 0.28);
    const diningX = left + furnishingWidth * 0.5;
    const diningZ = front + depth * 0.32;
    this.addBox(
      furnishings,
      0.82,
      0.1,
      0.52,
      diningX,
      0.4,
      sofaZ - 0.65,
      teal
    );
    this.addBox(furnishings, diningWidth, 0.08, diningDepth, diningX, 0.82, diningZ, cabinet, true);
    for (const [dx, dz] of [
      [-diningWidth * 0.42, -diningDepth * 0.4],
      [diningWidth * 0.42, -diningDepth * 0.4],
      [-diningWidth * 0.42, diningDepth * 0.4],
      [diningWidth * 0.42, diningDepth * 0.4]
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.74, 12), cabinet);
      leg.position.set(diningX + dx, 0.43, diningZ + dz);
      furnishings.add(leg);
    }

    const kitchenLength = Math.max(0.8, Math.min(2.8, furnishingWidth - 0.75));
    const kitchenX = left + kitchenLength / 2;
    const kitchenZ = front + 0.34;
    this.addBox(this.root, kitchenLength, 0.78, 0.58, kitchenX, 0.44, kitchenZ, cabinet, true);
    this.addBox(this.root, kitchenLength + 0.04, 0.06, 0.66, kitchenX, 0.86, kitchenZ, counter, true);
    this.addBox(this.root, 0.46, 0.12, 0.34, kitchenX - kitchenLength * 0.24, 0.91, kitchenZ, ceramic);
    this.addBox(this.root, 0.4, 0.015, 0.28, kitchenX + kitchenLength * 0.25, 0.9, kitchenZ, brass);
    this.addBox(
      furnishings,
      0.65,
      1.72,
      0.65,
      Math.min(left + width - 0.36, left + kitchenLength + 0.36),
      0.92,
      kitchenZ,
      white,
      true
    );
    this.addBox(this.root, 0.12, 0.12, 0.12, kitchenX, 1.38, kitchenZ - 0.33, brass);
  }

  private addLights(length: number, width: number, height: number, metal: THREE.Material, shade: THREE.Material): void {
    for (const [x, z] of [[-length * 0.2, -width * 0.22], [-length * 0.2, width * 0.28], [length * 0.2, 0]]) {
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 8), metal);
      cable.position.set(x, height - 0.08, z);
      this.root.add(cable);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 12), shade);
      lamp.position.set(x, height - 0.18, z);
      this.root.add(lamp);
    }
  }

  private addStructure(
    length: number,
    width: number,
    height: number,
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    bedroomX: number,
    bedroomZ: number,
    bathroomX: number,
    bathroomRightX: number,
    bathroomZ: number,
    bathroomZ1: number,
    bedrooms: ReturnType<typeof createHouseLayout>["bedrooms"]
  ): void {
    const concrete = this.boxMaterial("#b9b7ae", 0.88);
    const points = [
      [x0, z0], [x1, z0], [x0, z1], [x1, z1],
      [0, z0], [0, z1], [x0, 0], [x1, z0 + width * 0.82],
      [bedroomX, z0], [bedroomX, bedroomZ], [bathroomX, bedroomZ], [bathroomX, bathroomZ1],
      [bathroomRightX, bathroomZ], [bathroomRightX, bathroomZ1]
    ];
    bedrooms.slice(1).forEach(room => points.push([x0 + room.x, z0], [x0 + room.x, bedroomZ]));
    const seen = new Set<string>();
    points.forEach(([x, z]) => {
      const key = `${x.toFixed(2)}:${z.toFixed(2)}`;
      if (seen.has(key)) return;
      seen.add(key);
      this.addBox(this.root, STRUCTURE_COLUMN_WIDTH, height, STRUCTURE_COLUMN_WIDTH, x, height / 2, z, concrete, true, true);
    });
    const beamHeight = 0.22;
    for (const z of [z0, z1]) {
      this.addBox(this.root, length, beamHeight, 0.22, 0, height - beamHeight / 2, z, concrete, true, true);
    }
    for (const x of [x0, x1]) {
      this.addBox(this.root, 0.22, beamHeight, width, x, height - beamHeight / 2, 0, concrete, true, true);
    }
    this.addBox(this.root, bedroomX - x0, beamHeight, 0.2, (x0 + bedroomX) / 2, height - beamHeight / 2, bedroomZ, concrete, true, true);
    this.addBox(this.root, 0.2, beamHeight, bedroomZ - z0, bedroomX, height - beamHeight / 2, (z0 + bedroomZ) / 2, concrete, true, true);
    this.addBox(this.root, 0.2, beamHeight, bathroomZ1 - bathroomZ, bathroomRightX, height - beamHeight / 2, (bathroomZ + bathroomZ1) / 2, concrete, true, true);
    this.addBox(this.root, bathroomRightX - bathroomX, beamHeight, 0.2, (bathroomX + bathroomRightX) / 2, height - beamHeight / 2, bathroomZ1, concrete, true, true);
    bedrooms.slice(1).forEach(room => {
      this.addBox(this.root, 0.2, beamHeight, bedroomZ - z0, x0 + room.x, height - beamHeight / 2, (z0 + bedroomZ) / 2, concrete, true, true);
    });
  }

  private addRoof(length: number, width: number, height: number, material: THREE.Material): void {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(length + 0.22, 0.16, width + 0.22), material);
    slab.position.set(0, height + 0.08, 0);
    slab.castShadow = true;
    slab.receiveShadow = true;
    slab.userData.sceneInfo = {
      title: "Cubierta de hormigón impermeabilizada",
      value: this.sceneEstimate.roofMaterials,
      quantity: `${length.toFixed(2)} × ${width.toFixed(2)} m · ${(length * width).toFixed(2)} m²`,
      materials: ["Hormigón premezclado y refuerzo", "Malla de cubierta", "Impermeabilización", "Sumidero y bajante"]
    } satisfies SceneObjectInfo;
    this.roof.userData.sceneInfo = slab.userData.sceneInfo;
    this.roof.add(slab);
    const lip = this.boxMaterial("#b9b5aa", 0.84);
    for (const x of [-length / 2, length / 2]) {
      this.addBox(this.roof, 0.06, 0.12, width + 0.22, x, height + 0.2, 0, lip);
    }
    for (const z of [-width / 2, width / 2]) {
      this.addBox(this.roof, length, 0.12, 0.06, 0, height + 0.2, z, lip);
    }
  }

  private addAtmosphere(): void {
    const canvas = document.createElement("canvas");
    canvas.width = 8;
    canvas.height = 256;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No se pudo crear el cielo de la escena.");
    const gradient = context.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, "#5796c4");
    gradient.addColorStop(0.58, "#a9d0e4");
    gradient.addColorStop(0.82, "#e4f0ed");
    gradient.addColorStop(1, "#dce6df");
    context.fillStyle = gradient;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const skyTexture = new THREE.CanvasTexture(canvas);
    skyTexture.colorSpace = THREE.SRGBColorSpace;
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(145, 32, 18),
      new THREE.MeshBasicMaterial({ map: skyTexture, side: THREE.BackSide, depthWrite: false, toneMapped: false })
    );
    sky.name = "Cielo de la residencia";
    this.atmosphere.add(sky);

    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 24, 16),
      new THREE.MeshBasicMaterial({ color: "#fff1bd", toneMapped: false })
    );
    sun.position.set(-38, 29, -46);
    sun.name = "Sol";
    this.atmosphere.add(sun);

    [[-26, 16, -24], [8, 21, -32], [34, 18, 12], [-10, 23, 38]].forEach(([x, y, z], index) => {
      const cloud = new THREE.Group();
      cloud.position.set(x, y, z);
      cloud.userData.sceneInfo = {
        title: "Nube de ambiente",
        valueLabel: "Elemento decorativo del entorno.",
        quantity: "Cielo exterior",
        materials: ["Nube volumétrica de la escena 3D"]
      } satisfies SceneObjectInfo;
      const cloudMaterial = new THREE.MeshStandardMaterial({
        color: "#fffdf9",
        roughness: 1,
        transparent: true,
        opacity: 0.88
      });
      for (let part = 0; part < 4; part++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(1.7 + (part % 2) * 0.55, 14, 10), cloudMaterial);
        puff.position.set((part - 1.5) * 1.65, (part % 2) * 0.45, Math.sin(part) * 0.3);
        cloud.add(puff);
      }
      this.atmosphere.add(cloud);
      this.cloudDrifts.push({ group: cloud, originX: x, speed: index % 2 === 0 ? 0.08 : -0.06 });
    });
  }

  private addNeighborhood(length: number, width: number): void {
    const z0 = -width / 2;
    const z1 = width / 2;
    const x0 = -length / 2;
    const x1 = length / 2;
    const roadZ = z0 - 10;
    const backRoadZ = z1 + 10;
    const asphalt = new THREE.MeshStandardMaterial({ color: "#454a4c", roughness: 0.97 });
    const curb = new THREE.MeshStandardMaterial({ color: "#c5c3ba", roughness: 0.9 });
    const yardGrass = this.createGrassMaterial(7.2, 8);
    const neighborhoodGround = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 180),
      this.createGrassMaterial(180, 180)
    );
    neighborhoodGround.rotation.x = -Math.PI / 2;
    neighborhoodGround.position.set(0, -0.19, 0);
    neighborhoodGround.receiveShadow = true;
    this.neighborhood.add(neighborhoodGround);
    const farLawn = new THREE.Mesh(
      new THREE.PlaneGeometry(length + 44, 26),
      this.createGrassMaterial(length + 44, 26)
    );
    farLawn.rotation.x = -Math.PI / 2;
    farLawn.position.set(0, -0.17, roadZ - 15);
    farLawn.receiveShadow = true;
    this.neighborhood.add(farLawn);
    const backLawn = new THREE.Mesh(
      new THREE.PlaneGeometry(length + 44, 26),
      this.createGrassMaterial(length + 44, 26)
    );
    backLawn.rotation.x = -Math.PI / 2;
    backLawn.position.set(0, -0.17, backRoadZ + 15);
    backLawn.receiveShadow = true;
    this.neighborhood.add(backLawn);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(length + 44, 6), asphalt);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, -0.14, roadZ);
    road.userData.sceneInfo = {
      title: "Calle de la residencia",
      valueLabel: "Infraestructura de ambientación; no incluida en el presupuesto de la vivienda.",
      quantity: "Vía local",
      materials: ["Pavimento asfáltico", "Bordillos de hormigón"]
    } satisfies SceneObjectInfo;
    this.neighborhood.add(road);
    const sidewalk = new THREE.Mesh(new THREE.PlaneGeometry(length + 44, 0.85), curb);
    sidewalk.rotation.x = -Math.PI / 2;
    sidewalk.position.set(0, -0.1, roadZ + 3.42);
    this.neighborhood.add(sidewalk);
    const farSidewalk = new THREE.Mesh(new THREE.PlaneGeometry(length + 44, 0.85), curb);
    farSidewalk.rotation.x = -Math.PI / 2;
    farSidewalk.position.set(0, -0.1, roadZ - 3.42);
    this.neighborhood.add(farSidewalk);
    const backRoad = new THREE.Mesh(new THREE.PlaneGeometry(length + 44, 6), asphalt);
    backRoad.rotation.x = -Math.PI / 2;
    backRoad.position.set(0, -0.14, backRoadZ);
    backRoad.userData.sceneInfo = {
      title: "Calle de la residencia",
      valueLabel: "Infraestructura de ambientación; no incluida en el presupuesto de la vivienda.",
      quantity: "Vía local",
      materials: ["Pavimento asfáltico", "Bordillos de hormigón"]
    } satisfies SceneObjectInfo;
    this.neighborhood.add(backRoad);
    for (const sidewalkZ of [backRoadZ - 3.42, backRoadZ + 3.42]) {
      const backSidewalk = new THREE.Mesh(new THREE.PlaneGeometry(length + 44, 0.85), curb);
      backSidewalk.rotation.x = -Math.PI / 2;
      backSidewalk.position.set(0, -0.1, sidewalkZ);
      this.neighborhood.add(backSidewalk);
    }
    const sideRoadLength = backRoadZ - roadZ + 6;
    const sideRoadCenterZ = (roadZ + backRoadZ) / 2;
    [x0 - 21, x1 + 21].forEach(sideRoadX => {
      const sideRoad = new THREE.Mesh(new THREE.PlaneGeometry(6, sideRoadLength), asphalt);
      sideRoad.rotation.x = -Math.PI / 2;
      sideRoad.position.set(sideRoadX, -0.138, sideRoadCenterZ);
      this.neighborhood.add(sideRoad);
      for (const sidewalkX of [sideRoadX - 3.42, sideRoadX + 3.42]) {
        const sideSidewalk = new THREE.Mesh(new THREE.PlaneGeometry(0.85, sideRoadLength), curb);
        sideSidewalk.rotation.x = -Math.PI / 2;
        sideSidewalk.position.set(sidewalkX, -0.1, sideRoadCenterZ);
        this.neighborhood.add(sideSidewalk);
      }
    });
    for (let x = -30; x <= 30; x += 6) {
      this.addTree(this.neighborhood, x, roadZ - 23.5, 1.25, Math.abs(x) % 5);
      this.addTree(this.neighborhood, x, backRoadZ + 23.5, 1.25, Math.abs(x) % 5);
    }
    const hillsideMaterial = new THREE.MeshStandardMaterial({ color: "#92b88a", roughness: 1 });
    [
      { x: -18, y: 1.15, z: roadZ - 34, scaleX: 20, scaleZ: 8 },
      { x: 16, y: 0.85, z: roadZ - 37, scaleX: 18, scaleZ: 7 },
      { x: -18, y: 1.05, z: backRoadZ + 34, scaleX: 20, scaleZ: 8 },
      { x: 16, y: 0.9, z: backRoadZ + 37, scaleX: 18, scaleZ: 7 },
      { x: x0 - 43, y: 0.9, z: 0, scaleX: 8, scaleZ: 28 },
      { x: x1 + 43, y: 1.1, z: 0, scaleX: 9, scaleZ: 30 }
    ].forEach(({ x, y, z, scaleX, scaleZ }) => {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), hillsideMaterial);
      hill.position.set(x, y, z);
      hill.scale.set(scaleX, y + 0.35, scaleZ);
      hill.receiveShadow = true;
      this.neighborhood.add(hill);
    });
    const lampPost = new THREE.MeshStandardMaterial({ color: "#56615c", roughness: 0.72, metalness: 0.35 });
    const lampLight = new THREE.MeshStandardMaterial({
      color: "#fff1bd",
      emissive: "#efce75",
      emissiveIntensity: 0.35,
      roughness: 0.45
    });
    [-length / 2 - 5, 0, length / 2 + 5].forEach(x => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 2.8, 8), lampPost);
      post.position.set(x, 1.3, roadZ + 3.3);
      post.castShadow = true;
      this.neighborhood.add(post);
      const light = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), lampLight);
      light.position.set(x, 2.72, roadZ + 3.3);
      this.neighborhood.add(light);
    });

    const wallColors = ["#e9dfcf", "#d7e1dc", "#e6d9d3", "#dce2e8", "#e4e6d8"];
    const roofColors = ["#55585a", "#485451", "#69564c", "#4c5661", "#62534b"];
    const doorColors = ["#77533e", "#6e5442", "#785447", "#53616a", "#775b44"];
    const nearRow = [
      { x: x0 - 15, z: 0, rotation: Math.PI, drivewayRoadZ: roadZ },
      { x: x0 - 7.8, z: 0, rotation: Math.PI, drivewayRoadZ: roadZ },
      { x: x1 + 7.8, z: 0, rotation: Math.PI, drivewayRoadZ: roadZ },
      { x: x1 + 15, z: 0, rotation: Math.PI, drivewayRoadZ: roadZ }
    ];
    const farRow = [-19, -11.5, -4, 3.5, 11, 18.5].map(x => ({
      x,
      z: roadZ - 7.6,
      rotation: 0,
      drivewayRoadZ: roadZ
    }));
    const backRow = [-19, -11.5, -4, 3.5, 11, 18.5].map(x => ({
      x,
      z: backRoadZ + 7.6,
      rotation: Math.PI,
      drivewayRoadZ: backRoadZ
    }));
    [x0 - 26, x1 + 26].forEach((treeX, sideIndex) => {
      [roadZ + 8, 0, backRoadZ - 8].forEach((treeZ, rowIndex) => {
        this.addTree(this.neighborhood, treeX, treeZ, 1.05, sideIndex + rowIndex);
      });
    });
    [...nearRow, ...farRow, ...backRow].forEach(({ x, z, rotation, drivewayRoadZ }, index) => {
      const lotGrass = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 8), yardGrass);
      lotGrass.rotation.x = -Math.PI / 2;
      lotGrass.position.set(x, -0.145, z);
      lotGrass.receiveShadow = true;
      this.neighborhood.add(lotGrass);
      const house = new THREE.Group();
      house.position.set(x, 0, z);
      house.rotation.y = rotation;
      house.userData.sceneInfo = {
        title: "Casa vecina del conjunto residencial",
        valueLabel: "Edificación ambiental; no forma parte del presupuesto de este proyecto.",
        quantity: "Vivienda de una planta con garaje y jardín frontal",
        materials: ["Mampostería pintada", "Techo a dos aguas", "Garaje, ventanas y jardín"]
      } satisfies SceneObjectInfo;
      const paletteIndex = index % wallColors.length;
      const walls = new THREE.MeshStandardMaterial({ color: wallColors[paletteIndex], roughness: 0.92 });
      const roof = new THREE.MeshStandardMaterial({ color: roofColors[paletteIndex], roughness: 0.86 });
      const glass = new THREE.MeshPhysicalMaterial({
        color: "#9bc5d0", roughness: 0.24, metalness: 0.08, transparent: true, opacity: 0.72
      });
      const trim = new THREE.MeshStandardMaterial({ color: "#f4f1e9", roughness: 0.84 });
      const doorMaterial = new THREE.MeshStandardMaterial({ color: doorColors[paletteIndex], roughness: 0.75 });
      const foundation = new THREE.MeshStandardMaterial({ color: "#aaa79e", roughness: 0.94 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(5.45, 0.18, 4.75), foundation);
      base.position.y = 0.08;
      house.add(base);
      const body = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.8, 4.5), walls);
      body.position.y = 1.4;
      body.castShadow = true;
      body.receiveShadow = true;
      house.add(body);
      const gableShape = new THREE.Shape();
      gableShape.moveTo(-2.6, 2.78);
      gableShape.lineTo(2.6, 2.78);
      gableShape.lineTo(0, 4.05);
      gableShape.closePath();
      const gableGeometry = new THREE.ShapeGeometry(gableShape);
      const gableFront = new THREE.Mesh(gableGeometry, walls);
      gableFront.position.z = 2.27;
      const gableBack = new THREE.Mesh(gableGeometry, walls);
      gableBack.position.z = -2.27;
      gableBack.rotation.y = Math.PI;
      house.add(gableFront, gableBack);
      for (const side of [-1, 1]) {
        const roofPanel = new THREE.Mesh(new THREE.BoxGeometry(5.75, 0.16, 3.05), roof);
        roofPanel.position.set(0, 3.42, side * 1.2);
        roofPanel.rotation.x = side * Math.atan(0.55);
        roofPanel.castShadow = true;
        roofPanel.receiveShadow = true;
        house.add(roofPanel);
      }
      const frontZ = 2.31;
      const garage = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.05, 0.1), trim);
      garage.position.set(-1.28, 1.12, frontZ);
      house.add(garage);
      for (let line = 0; line < 4; line++) {
        const groove = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.025, 0.012), foundation);
        groove.position.set(-1.28, 0.42 + line * 0.45, frontZ + 0.06);
        house.add(groove);
      }
      const neighborDoor = new THREE.Mesh(new THREE.BoxGeometry(0.86, 2.08, 0.1), doorMaterial);
      neighborDoor.position.set(1.62, 1.14, frontZ);
      house.add(neighborDoor);
      const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.14, 0.92), roof);
      porchRoof.position.set(1.62, 2.28, 2.62);
      porchRoof.castShadow = true;
      house.add(porchRoof);
      for (const side of [-0.52, 0.52]) {
        const porchPost = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.95, 0.09), trim);
        porchPost.position.set(1.62 + side, 1.06, 2.95);
        house.add(porchPost);
      }
      const frontWindow = new THREE.Group();
      frontWindow.position.set(0.05, 1.72, 2.31);
      const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.92, 0.045), glass);
      const frontFrame = new THREE.Mesh(new THREE.BoxGeometry(0.94, 1.04, 0.06), trim);
      frontWindow.add(frontFrame, frontGlass);
      frontWindow.userData.sceneInfo = house.userData.sceneInfo;
      house.add(frontWindow);
      const atticWindow = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.48, 0.06), glass);
      atticWindow.position.set(0, 3.4, 2.32);
      house.add(atticWindow);
      const drivewayStart = rotation === 0 ? z + 2.25 : z - 2.25;
      const drivewayEnd = rotation === 0 ? drivewayRoadZ - 3 : drivewayRoadZ + 3;
      const drivewayLength = Math.abs(drivewayEnd - drivewayStart);
      const drivewayZ = (drivewayStart + drivewayEnd) / 2;
      const driveway = new THREE.Mesh(new THREE.PlaneGeometry(2.6, drivewayLength), curb);
      driveway.rotation.x = -Math.PI / 2;
      driveway.position.set(x, -0.105, drivewayZ);
      driveway.userData.sceneInfo = house.userData.sceneInfo;
      this.neighborhood.add(driveway);
      for (const shrubX of [-2.8, 2.8]) {
        const shrub = new THREE.Mesh(
          new THREE.SphereGeometry(0.48, 14, 10),
          new THREE.MeshStandardMaterial({ color: "#50754d", roughness: 0.96 })
        );
        shrub.position.set(x + shrubX, 0.32, rotation === 0 ? z + 2.5 : z - 2.5);
        shrub.scale.set(1.45, 0.75, 0.9);
        shrub.castShadow = true;
        this.neighborhood.add(shrub);
      }
      if (index % 2 === 0) {
        this.addTree(
          this.neighborhood,
          x - 3.5,
          z + (rotation === 0 ? 0 : -0.2),
          0.9,
          index % wallColors.length
        );
      }
      this.neighborhood.add(house);
    });
    const sidewalkRoute = [
      new THREE.Vector3(x0 - 17.58, 0, roadZ + 3.42),
      new THREE.Vector3(x1 + 17.58, 0, roadZ + 3.42),
      new THREE.Vector3(x1 + 17.58, 0, backRoadZ - 3.42),
      new THREE.Vector3(x0 - 17.58, 0, backRoadZ - 3.42)
    ];
    [
      { color: "#547d67", phase: 1 },
      { color: "#a7654f", phase: 13 },
      { color: "#697c9c", phase: 27 }
    ].forEach(({ color, phase }) => {
      const pedestrian = this.createWalkingPerson(sidewalkRoute[0].x, sidewalkRoute[0].z, color);
      pedestrian.group.userData.sceneInfo = {
        title: "Peatón de la residencia",
        valueLabel: "Personaje ambiental que recorre las veredas; no forma parte del presupuesto.",
        quantity: "1 persona animada",
        materials: ["Figura 3D animada"]
      } satisfies SceneObjectInfo;
      this.neighborhood.add(pedestrian.group);
      this.ambientWalkers.push({
        ...pedestrian,
        originX: sidewalkRoute[0].x,
        originZ: sidewalkRoute[0].z,
        radiusX: 0,
        radiusZ: 0,
        phase,
        speed: 0.9,
        path: sidewalkRoute
      });
    });
  }

  private addTree(parent: THREE.Group, x: number, z: number, scale: number, variant: number): void {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.userData.sceneInfo = {
      title: "Árbol ornamental del vecindario",
      valueLabel: "Elemento de ambientación; no forma parte del presupuesto de la vivienda.",
      quantity: "Árbol con copa y tronco",
      materials: ["Tronco de madera", "Follaje ornamental"]
    } satisfies SceneObjectInfo;
    const trunk = new THREE.MeshStandardMaterial({ color: "#795338", roughness: 0.94 });
    const leafColors = ["#4e7950", "#5a8150", "#52794a", "#638657", "#55764d"];
    const leaves = new THREE.MeshStandardMaterial({
      color: leafColors[variant % leafColors.length],
      roughness: 0.92
    });
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * scale, 0.16 * scale, 1.65 * scale, 10), trunk);
    stem.position.y = 0.82 * scale;
    stem.castShadow = true;
    tree.add(stem);
    [
      [0, 1.85, 0, 0.72],
      [-0.38, 1.65, 0.16, 0.55],
      [0.4, 1.68, -0.13, 0.58],
      [0.04, 2.3, -0.05, 0.48]
    ].forEach(([dx, y, dz, radius]) => {
      const crown = new THREE.Mesh(new THREE.SphereGeometry(radius * scale, 14, 12), leaves);
      crown.position.set(dx * scale, y * scale, dz * scale);
      crown.castShadow = true;
      tree.add(crown);
    });
    parent.add(tree);
  }

  private addGarden(
    length: number,
    width: number,
    layout: ReturnType<typeof createHouseLayout>
  ): void {
    const x0 = -length / 2;
    const x1 = length / 2;
    const z0 = -width / 2;
    const z1 = width / 2;
    const lawn = new THREE.Mesh(
      new THREE.PlaneGeometry(length + 24, width + 24),
      this.createGrassMaterial(length + 24, width + 24)
    );
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.y = -0.15;
    lawn.receiveShadow = true;
    this.environment.add(lawn);

    const leaves = new THREE.MeshStandardMaterial({ color: "#4e7950", roughness: 0.92 });
    const flowers = new THREE.MeshStandardMaterial({ color: "#e5bd78", roughness: 0.8 });
    [
      [x0 - 3, z0 - 3.5],
      [x1 + 3, z0 - 3.5],
      [x0 - 3, z1 + 3.5],
      [x1 + 3, z1 + 3.5]
    ].forEach(([x, z], index) => this.addTree(this.environment, x, z, 1, index));

    const entryX = x0 + layout.bedroomZoneWidth + layout.bathroom.width +
      (length - layout.bedroomZoneWidth - layout.bathroom.width) * 0.55;
    const pathMaterial = this.boxMaterial("#c9c4b8", 0.93);
    for (let index = 0; index < 5; index++) {
      this.addBox(
        this.environment,
        1.25,
        0.06,
        0.62,
        entryX,
        -0.1,
        z0 - 0.65 - index * 0.72,
        pathMaterial,
        false,
        true
      );
    }

    [[x0 - 2.2, z0 - 0.1], [x1 + 2.1, z1 + 0.2], [x0 - 0.5, z1 + 2.3]].forEach(([x, z], index) => {
      for (let offset = 0; offset < 3; offset++) {
        const bush = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), leaves);
        bush.position.set(x + offset * 0.5, 0.22, z + (index === 2 ? 0 : offset * 0.08));
        bush.scale.set(1.2, 0.75, 0.95);
        bush.castShadow = true;
        this.environment.add(bush);
      }
    });
    for (let index = 0; index < 8; index++) {
      const flower = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), flowers);
      flower.position.set(x0 - 1.4 + (index % 4) * 0.35, 0.03, z0 - 0.2 + Math.floor(index / 4) * 0.35);
      this.environment.add(flower);
    }

    const dog = this.createWalkingDog(entryX - 1.8, z0 - 1.7);
    this.environment.add(dog.group);
    this.ambientWalkers.push({
      group: dog.group,
      originX: entryX - 1.8,
      originZ: z0 - 1.7,
      radiusX: 0,
      radiusZ: 0,
      phase: 0.4,
      speed: 0.72,
      limbs: dog.legs,
      path: [
        new THREE.Vector3(entryX - 1.8, 0, z0 - 1.7),
        new THREE.Vector3(entryX + 1.8, 0, z0 - 1.7),
        new THREE.Vector3(x1 + 1.8, 0, z0 - 1.7),
        new THREE.Vector3(x1 + 1.8, 0, z1 + 1.8),
        new THREE.Vector3(x0 - 1.8, 0, z1 + 1.8),
        new THREE.Vector3(x0 - 1.8, 0, z0 - 1.7),
        new THREE.Vector3(entryX - 1.8, 0, z0 - 1.7)
      ]
    });
  }

  private createGrassMaterial(length: number, width: number): THREE.MeshStandardMaterial {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 512;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No se pudo crear la textura del césped.");
    context.fillStyle = "#587a48";
    context.fillRect(0, 0, canvas.width, canvas.height);
    let seed = 109;
    for (let index = 0; index < 46; index++) {
      seed = (seed * 16807) % 2147483647;
      const x = seed % canvas.width;
      const y = (seed >> 5) % canvas.height;
      const radius = 20 + seed % 42;
      const patch = context.createRadialGradient(x, y, 2, x, y, radius);
      patch.addColorStop(0, "rgba(130, 151, 87, 0.28)");
      patch.addColorStop(1, "rgba(66, 104, 55, 0)");
      context.fillStyle = patch;
      context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    for (let index = 0; index < 6200; index++) {
      seed = (seed * 16807) % 2147483647;
      const shade = 70 + seed % 55;
      context.strokeStyle = `rgba(${shade - 25}, ${shade}, ${shade - 35}, 0.32)`;
      context.lineWidth = 1;
      context.beginPath();
      const x = seed % canvas.width;
      const y = (seed >> 5) % canvas.height;
      context.moveTo(x, y);
      context.lineTo(x + ((seed >> 8) % 3) - 1, y - 2 - (seed % 6));
      context.stroke();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(length / 7, width / 7);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    return new THREE.MeshStandardMaterial({ map: texture, roughness: 1 });
  }

  private createWalkingDog(x: number, z: number): { group: THREE.Group; legs: THREE.Object3D[] } {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.userData.interactiveCharacter = "dog";
    group.userData.sceneInfo = {
      title: "Perro de la residencia",
      valueLabel: "Animal de ambientación; no forma parte del presupuesto de obra.",
      quantity: "1 perro animado",
      materials: ["Figura 3D animada"]
    } satisfies SceneObjectInfo;
    const coat = new THREE.MeshStandardMaterial({ color: "#bd8d5f", roughness: 0.96 });
    const shade = new THREE.MeshStandardMaterial({ color: "#744b36", roughness: 0.96 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 14), coat);
    body.scale.set(0.78, 0.72, 1.45);
    body.position.set(0, 0.48, 0);
    body.castShadow = true;
    group.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), coat);
    head.position.set(0, 0.64, 0.42);
    head.castShadow = true;
    group.add(head);
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), shade);
    muzzle.scale.set(1.25, 0.72, 0.8);
    muzzle.position.set(0, 0.57, 0.58);
    group.add(muzzle);
    const legs: THREE.Object3D[] = [];
    for (const dx of [-0.2, 0.2]) {
      for (const dz of [-0.28, 0.28]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.35, 8), shade);
        leg.position.set(dx, 0.2, dz);
        group.add(leg);
        legs.push(leg);
      }
    }
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, 0.38, 8), coat);
    tail.position.set(0, 0.62, -0.5);
    tail.rotation.z = Math.PI / 3;
    group.add(tail);
    group.userData.tail = tail;
    const collar = new THREE.MeshStandardMaterial({ color: "#d46c51", roughness: 0.7 });
    const dogCollar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 18), collar);
    dogCollar.position.set(0, 0.62, 0.27);
    group.add(dogCollar);
    return { group, legs };
  }

  private addResidents(layout: ReturnType<typeof createHouseLayout>, x0: number, z0: number): void {
    const x = x0 + layout.social.x + layout.social.width * 0.52;
    const z = z0 + layout.social.z + layout.social.depth * 0.55;
    const first = this.createWalkingPerson(x, z, "#608b76");
    const second = this.createWalkingPerson(x + 0.45, z + 0.25, "#c77b57");
    const dog = this.createWalkingDog(x - 0.45, z + 0.25);
    this.residents.add(first.group, second.group, dog.group);
    this.ambientWalkers.push(
      { ...first, originX: x, originZ: z, radiusX: Math.max(0.3, layout.social.width * 0.16), radiusZ: Math.max(0.25, layout.social.depth * 0.15), phase: -0.6, speed: 0.00042 },
      { ...second, originX: x + 0.45, originZ: z + 0.25, radiusX: Math.max(0.3, layout.social.width * 0.14), radiusZ: Math.max(0.25, layout.social.depth * 0.13), phase: 1.8, speed: 0.00036 },
      { group: dog.group, originX: x - 0.45, originZ: z + 0.25, radiusX: Math.max(0.25, layout.social.width * 0.1), radiusZ: Math.max(0.2, layout.social.depth * 0.1), phase: 2.7, speed: 0.00062, limbs: dog.legs }
    );
  }

  private createWalkingPerson(
    x: number,
    z: number,
    shirtColor: string
  ): { group: THREE.Group; limbs: THREE.Object3D[]; greetingArm: THREE.Object3D } {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.userData.interactiveCharacter = "person";
    group.userData.sceneInfo = {
      title: "Residente de la vivienda",
      valueLabel: "Personaje de ambientación; no forma parte del presupuesto de obra.",
      quantity: "1 persona animada",
      materials: ["Figura 3D animada"]
    } satisfies SceneObjectInfo;
    const shirt = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.9 });
    const pants = new THREE.MeshStandardMaterial({ color: "#384a54", roughness: 0.92 });
    const skin = new THREE.MeshStandardMaterial({ color: "#bd8d6a", roughness: 0.93 });
    const shoe = new THREE.MeshStandardMaterial({ color: "#423a34", roughness: 0.95 });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.48, 4, 8), shirt);
    torso.position.y = 1.12;
    torso.castShadow = true;
    group.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), skin);
    head.position.y = 1.62;
    head.castShadow = true;
    group.add(head);
    const limbs: THREE.Object3D[] = [];
    for (const side of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.1, 0.79, 0);
      const legMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.43, 3, 7), pants);
      legMesh.position.y = -0.25;
      legMesh.castShadow = true;
      leg.add(legMesh);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.22), shoe);
      foot.position.set(0, -0.51, 0.04);
      leg.add(foot);
      group.add(leg);
      limbs.push(leg);
    }
    let greetingArm: THREE.Object3D | undefined;
    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(side * 0.27, 1.35, 0);
      const armMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.38, 3, 7), shirt);
      armMesh.position.y = -0.22;
      armMesh.castShadow = true;
      arm.add(armMesh);
      group.add(arm);
      limbs.push(arm);
      if (side === 1) greetingArm = arm;
    }
    if (!greetingArm) throw new Error("No se pudo crear el brazo interactivo.");
    return { group, limbs, greetingArm };
  }

  private updateAmbientWalkers(time: number): void {
    this.ambientWalkers.forEach(walker => {
      let gaitPhase: number;
      if (walker.path && walker.path.length > 1) {
        const totalLength = walker.path.reduce((total, point, index) =>
          total + point.distanceTo(walker.path![(index + 1) % walker.path!.length]), 0);
        let distance = (time * 0.001 * walker.speed + walker.phase) % totalLength;
        let start = walker.path[0];
        let end = walker.path[1];
        for (let index = 0; index < walker.path.length; index++) {
          start = walker.path[index];
          end = walker.path[(index + 1) % walker.path.length];
          const segmentLength = start.distanceTo(end);
          if (distance <= segmentLength) break;
          distance -= segmentLength;
        }
        const progress = distance / start.distanceTo(end);
        walker.group.position.lerpVectors(start, end, progress);
        walker.group.rotation.y = Math.atan2(end.x - start.x, end.z - start.z);
        gaitPhase = time * 0.012;
      } else {
        const phase = time * walker.speed + walker.phase;
        walker.group.position.x = walker.originX + Math.cos(phase) * walker.radiusX;
        walker.group.position.z = walker.originZ + Math.sin(phase) * walker.radiusZ;
        walker.group.rotation.y = Math.atan2(-Math.sin(phase) * walker.radiusZ, Math.cos(phase) * walker.radiusX);
        gaitPhase = phase * 5;
      }
      walker.limbs.forEach((limb, index) => {
        limb.rotation.x = Math.sin(gaitPhase + index * Math.PI) * 0.24;
      });
      if (walker.greetingArm) {
        const greeting = time < Number(walker.group.userData.greetedUntil || 0);
        walker.greetingArm.rotation.z = greeting
          ? -1.6 + Math.sin(time * 0.012) * 0.25
          : Math.sin(gaitPhase) * 0.16;
      }
      const tail = walker.group.userData.tail as THREE.Object3D | undefined;
      if (tail) tail.rotation.x = Math.sin(gaitPhase * 0.65) * 0.35;
    });
    this.cloudDrifts.forEach(cloud => {
      const drift = ((time * 0.001 * cloud.speed) % 18 + 18) % 18 - 9;
      cloud.group.position.x = cloud.originX + drift;
    });
  }

  private attachControls(): void {
    const controls: Record<string, () => void> = {
      "rotate-left": () => this.rotateLeft(),
      "rotate-right": () => this.rotateRight(),
      "zoom-in": () => this.zoomIn(),
      "zoom-out": () => this.zoomOut(),
      reset: () => this.resetView()
    };
    document.querySelectorAll<HTMLButtonElement>("[data-view]").forEach(button => {
      button.addEventListener("click", () => controls[button.dataset.view || ""]?.(), { signal: this.uiListeners.signal });
    });
    this.roofButton.addEventListener("click", () => this.toggleRoof(), { signal: this.uiListeners.signal });
    this.expandSceneButton.addEventListener("click", () => this.toggleExpandedScene(), { signal: this.uiListeners.signal });
    this.windowPlacementButton.addEventListener(
      "click",
      () => {
        const enabled = !this.windowPlacementMode;
        this.setWindowPlacementMode(enabled);
        if (enabled) {
          this.sceneElement.scrollIntoView({
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
            block: "center"
          });
        }
      },
      { signal: this.uiListeners.signal }
    );
    this.autoPlaceWindowsButton.addEventListener(
      "click",
      () => this.autoPlaceWindows(),
      { signal: this.uiListeners.signal }
    );
    this.windowPlacementApplyButton.addEventListener(
      "click",
      () => this.applyWindowPlacementFromForm(),
      { signal: this.uiListeners.signal }
    );
    window.addEventListener(
      "obraar:cancel-window-placement",
      () => this.setWindowPlacementMode(false),
      { signal: this.uiListeners.signal }
    );
    this.renderer.domElement.addEventListener("pointerdown", event => {
      this.pointerStart = new THREE.Vector2(event.clientX, event.clientY);
    }, { signal: this.uiListeners.signal });
    this.renderer.domElement.addEventListener("pointerup", event => {
      const start = this.pointerStart;
      this.pointerStart = null;
      if (!start || start.distanceTo(new THREE.Vector2(event.clientX, event.clientY)) > 6) return;
      const bounds = this.renderer.domElement.getBoundingClientRect();
      const pointer = new THREE.Vector2(
        ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
        -((event.clientY - bounds.top) / bounds.height) * 2 + 1
      );
      if (this.windowPlacementMode) {
        this.placeWindowFromPointer(pointer);
        return;
      }
      this.doorRaycaster.setFromCamera(pointer, this.camera);
      this.toggleDoorAlongRay(this.doorRaycaster.ray);
    }, { signal: this.uiListeners.signal });
    window.addEventListener("keydown", event => {
      if (event.key === "Escape" && this.sceneElement.classList.contains("scene-expanded")) {
        this.setExpandedScene(false);
      }
    }, { signal: this.uiListeners.signal });
  }

  private setWindowPlacementMode(enabled: boolean): void {
    this.windowPlacementMode = enabled && this.state.project.windowPlacements.length > 0;
    if (this.windowPlacementMaterial) {
      this.windowPlacementMaterial.colorWrite = this.windowPlacementMode;
      this.windowPlacementMaterial.opacity = this.windowPlacementMode ? 0.14 : 0;
      this.windowPlacementMaterial.needsUpdate = true;
    }
    this.windowPlacementButton.setAttribute("aria-pressed", String(this.windowPlacementMode));
    this.windowPlacementButton.textContent = this.windowPlacementMode
      ? "Cancelar colocación"
      : "Colocar en el modelo 3D";
    this.renderer.domElement.classList.toggle("window-placement-mode", this.windowPlacementMode);
    if (this.windowPlacementMode) {
      this.status.textContent = `Haz clic en un muro visible para colocar la ventana ${Number(this.windowToEdit.value) + 1}; no hagas clic en el suelo ni en el techo.`;
    }
  }

  private hasPendingWindowDimensions(project: HouseSceneState["project"]): boolean {
    return Number(this.requireElement<HTMLInputElement | HTMLSelectElement>("#projectLength").value) !== project.length ||
      Number(this.requireElement<HTMLInputElement | HTMLSelectElement>("#projectWidth").value) !== project.width ||
      Number(this.requireElement<HTMLInputElement | HTMLSelectElement>("#projectHeight").value) !== project.height ||
      Number(this.requireElement<HTMLInputElement | HTMLSelectElement>("#projectFloors").value) !== project.floors ||
      Number(this.requireElement<HTMLInputElement | HTMLSelectElement>("#projectBedrooms").value) !== project.bedrooms ||
      Number(this.requireElement<HTMLInputElement | HTMLSelectElement>("#projectWindows").value) !==
        (project.windowsPerFloor ?? project.windowPlacements.length);
  }

  private applyWindowPlacementFromForm(): void {
    const selectedIndex = Number(this.windowToEdit.value);
    const positionPercent = Number(this.windowPlacementPosition.value);
    const wallValue = this.windowPlacementWall.value;
    if (wallValue !== "front" && wallValue !== "back" && wallValue !== "left" && wallValue !== "right") {
      this.status.textContent = "Selecciona una fachada válida.";
      return;
    }
    if (!Number.isFinite(positionPercent) || positionPercent < 0 || positionPercent > 100) {
      this.status.textContent = "La posición debe ser un porcentaje entre 0 y 100.";
      this.windowPlacementPosition.focus();
      return;
    }
    this.applyWindowPlacement({ wall: wallValue, position: positionPercent / 100 }, selectedIndex);
  }

  private placeWindowFromPointer(pointer: THREE.Vector2): void {
    this.windowRaycaster.setFromCamera(pointer, this.camera);
    const hit = this.windowRaycaster.intersectObjects(this.windowPlacementSurfaces, false)[0];
    if (!hit) {
      this.status.textContent = "No se seleccionó un muro. Haz clic sobre una fachada visible de la vivienda.";
      return;
    }
    const wall = hit.object.userData.windowPlacementWall as WindowWall;
    const { length, width } = this.state.project;
    const span = wall === "front" || wall === "back" ? length : width;
    const axis = wall === "front" || wall === "back" ? hit.point.x : hit.point.z;
    const position = (axis + span / 2) / span;
    const selectedIndex = Number(this.windowToEdit.value);
    if (!Number.isInteger(selectedIndex) || !this.state.project.windowPlacements[selectedIndex]) {
      this.status.textContent = "Selecciona primero una ventana válida en el formulario.";
      return;
    }
    this.applyWindowPlacement({ wall, position }, selectedIndex);
  }

  private autoPlaceWindows(): void {
    if (this.windowPlacementMode) this.setWindowPlacementMode(false);
    const placements = this.state.project.windowPlacements.map(placement => ({ ...placement }));
    const positions = [0.5, 0.3, 0.7, 0.2, 0.8, 0.25, 0.75, 0.15, 0.85, 0.35, 0.65, 0.4, 0.6];
    for (let index = 0; index < placements.length; index += 1) {
      const walls: WindowWall[] = index % 2 === 0
        ? ["front", "back", "right", "left"]
        : ["back", "front", "left", "right"];
      let candidate: WindowPlacement | undefined;
      for (const wall of walls) {
        candidate = positions
          .map(position => ({ wall, position }))
          .find(option => this.isWindowPlacementValid(option, index, placements));
        if (candidate) break;
      }
      if (!candidate) {
        this.status.textContent = "No se encontró espacio para todas las ventanas. Prueba reducir la cantidad o cambia alguna de lugar.";
        return;
      }
      placements[index] = candidate;
    }
    window.dispatchEvent(new CustomEvent("obraar:window-placement", {
      detail: { placements }
    }));
    this.status.textContent = "Ventanas distribuidas automáticamente. Revisa el modelo y mueve cualquiera si prefieres otro lugar.";
  }

  private applyWindowPlacement(candidate: WindowPlacement, selectedIndex: number): void {
    if (!Number.isInteger(selectedIndex) || !this.state.project.windowPlacements[selectedIndex]) {
      this.status.textContent = "Selecciona primero una ventana válida en el formulario.";
      return;
    }
    if (!this.isWindowPlacementValid(candidate, selectedIndex)) {
      this.status.textContent = "Esa ubicación queda muy cerca de una esquina, otra ventana o la puerta principal.";
      return;
    }
    const placements = this.state.project.windowPlacements.map(placement => ({ ...placement }));
    placements[selectedIndex] = candidate;
    window.dispatchEvent(new CustomEvent("obraar:window-placement", {
      detail: { placements }
    }));
    this.status.textContent = `Ventana ${selectedIndex + 1} ubicada en la fachada ${this.getWallLabel(candidate.wall)}.`;
  }

  private isWindowPlacementValid(
    candidate: WindowPlacement,
    selectedIndex: number,
    placements: readonly WindowPlacement[] = this.state.project.windowPlacements
  ): boolean {
    const { length, width } = this.state.project;
    const layout = createHouseLayout(this.state.project);
    const span = candidate.wall === "front" || candidate.wall === "back" ? length : width;
    const center = candidate.position * span - span / 2;
    const edgeClearance = layout.windowWidth / 2 + 0.2;
    if (
      !Number.isFinite(candidate.position) ||
      center < -span / 2 + edgeClearance ||
      center > span / 2 - edgeClearance
    ) return false;
    if (candidate.wall === "front") {
      const sharedFrontage = length - layout.bathroom.x - layout.bathroom.width;
      const doorCenter = -length / 2 + layout.bathroom.x + layout.bathroom.width + sharedFrontage * 0.55;
      const minimumDoorGap = (layout.windowWidth + layout.mainDoorWidth) / 2 + 0.15;
      if (Math.abs(center - doorCenter) < minimumDoorGap) return false;
    }
    return placements.every((placement, index) =>
      index === selectedIndex ||
      placement.wall !== candidate.wall ||
      Math.abs((placement.position - candidate.position) * span) >= layout.windowWidth + 0.25
    );
  }

  private getWallLabel(wall: WindowWall): string {
    return {
      front: "frontal",
      back: "posterior",
      left: "lateral izquierda",
      right: "lateral derecha"
    }[wall];
  }

  private toggleExpandedScene(): void {
    this.setExpandedScene(!this.sceneElement.classList.contains("scene-expanded"));
  }

  private setExpandedScene(expanded: boolean): void {
    this.sceneElement.classList.toggle("scene-expanded", expanded);
    document.body.classList.toggle("scene-expanded", expanded);
    this.expandSceneButton.textContent = expanded ? "Cerrar ampliación" : "Ampliar casa";
    this.expandSceneButton.setAttribute("aria-pressed", String(expanded));
    this.expandSceneButton.title = expanded ? "Cerrar la vista ampliada (Esc)" : "Ampliar la casa";
    this.resize();
  }

  private attachVrDoorInteraction(): void {
    for (let index = 0; index < 2; index++) {
      const controller = this.renderer.xr.getController(index);
      const listener = (): void => {
        controller.updateWorldMatrix(true, false);
        const origin = new THREE.Vector3().setFromMatrixPosition(controller.matrixWorld);
        const direction = new THREE.Vector3(0, 0, -1).transformDirection(controller.matrixWorld);
        this.toggleDoorAlongRay(new THREE.Ray(origin, direction));
      };
      controller.addEventListener("selectstart", listener);
      this.vrControllerListeners.push({ controller, listener });
      this.scene.add(controller);
    }
  }

  private toggleDoorFromView(): void {
    const origin = this.camera.getWorldPosition(new THREE.Vector3());
    const direction = this.camera.getWorldDirection(new THREE.Vector3());
    const foundDoor = this.toggleDoorAlongRay(
      new THREE.Ray(origin, direction),
      DOOR_INTERACTION_DISTANCE
    );
    if (!foundDoor) this.status.textContent = "Acércate a una puerta y apunta hacia ella; luego pulsa Espacio.";
  }

  private toggleDoorAlongRay(ray: THREE.Ray, maxDistance = Infinity): boolean {
    this.doorRaycaster.ray.copy(ray);
    this.doorRaycaster.camera = this.camera;
    this.doorRaycaster.far = maxDistance;
    const intersections = this.doorRaycaster.intersectObjects(
      [
        ...this.root.children,
        ...this.roof.children,
        ...this.environment.children,
        ...this.residents.children,
        ...this.neighborhood.children
      ],
      true
    );
    for (const intersection of intersections) {
      let candidate: THREE.Object3D | null = intersection.object;
      while (
        candidate &&
        candidate !== this.scene &&
        !candidate.userData.interactiveDoor &&
        !candidate.userData.interactiveCharacter &&
        !candidate.userData.sceneInfo
      ) {
        candidate = candidate.parent;
      }
      if (!candidate || candidate === this.scene) candidate = intersection.object;
      let visible = true;
      let visibleAncestor: THREE.Object3D | null = candidate;
      while (visibleAncestor && visibleAncestor !== this.scene) {
        if (!visibleAncestor.visible) {
          visible = false;
          break;
        }
        visibleAncestor = visibleAncestor.parent;
      }
      if (!visible) continue;
      if (candidate.userData.interactiveCharacter) {
        const character = candidate.userData.interactiveCharacter === "dog" ? "perro" : "vecino";
        candidate.userData.greetedUntil = performance.now() + 1800;
        this.showSceneObjectInfo(candidate);
        this.status.textContent = character === "perro"
          ? "¡Guau! El perro está paseando por el jardín y la casa."
          : "¡Hola! Los residentes están recorriendo la casa.";
        this.doorRaycaster.far = Infinity;
        return true;
      }
      if (!candidate.userData.interactiveDoor) {
        this.showSceneObjectInfo(candidate);
        this.status.textContent = "Elemento seleccionado. Consulta sus materiales y valor referencial.";
        this.doorRaycaster.far = Infinity;
        return true;
      }
      let ancestor: THREE.Object3D | null = candidate;
      while (ancestor && ancestor !== this.root && ancestor.visible) ancestor = ancestor.parent;
      if (ancestor !== this.root) continue;
      const opened = !candidate.userData.isOpen;
      candidate.userData.isOpen = opened;
      candidate.rotation.y = opened ? candidate.userData.openAngle : 0;
      this.showSceneObjectInfo(candidate);
      candidate.traverse(object => {
        if (object instanceof THREE.Mesh && object.userData.interactiveDoorLeaf) {
          object.userData.walkBarrier = !opened;
        }
      });
      this.status.textContent = `Puerta ${opened ? "abierta" : "cerrada"}. Pulsa o haz clic de nuevo para cambiarla.`;
      this.doorRaycaster.far = Infinity;
      return true;
    }
    this.doorRaycaster.far = Infinity;
    return false;
  }
}
