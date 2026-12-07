import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CameraPreset,
  DifficultyLevel,
  EHailingTrip,
  HudSnapshot,
  KeyBindingMap,
  LandmarkNode,
  PlayerPosture,
  SeasonId,
  TouchInputState,
  TrafficSituationAlert,
  VehicleBuild,
} from '../types/game';
import {
  DIFFICULTY_CONFIG,
  LANDMARKS,
  PASSENGER_NAMES,
  ROAD_NETWORK,
  SPEED_HUMPS,
  TAXI_RANKS,
  TRAFFIC_LIGHTS,
  VENDOR_STALLS,
  WORLD_HALF_SIZE,
  ZEBRA_CROSSINGS,
} from '../data/mamelodiWorld';
import { getCatalogItemById } from '../data/vehicleCatalog';
import { SpatialAudioEngine } from '../audio/SpatialAudioEngine';
import {
  createAsphaltTexture,
  createGroundTexture,
  createSignTexture,
} from './proceduralTextures';
import {
  buildCharacterRig,
  buildPlayerCar,
  buildQuantumTaxiMesh,
  buildTrafficBusMesh,
  buildTrafficCarMesh,
  CharacterRig,
  PlayerCarRig,
} from './vehicleBuilder';
import {
  AnimatedIdleActor,
  buildTaxiRankStation,
  buildVendorStallMesh,
} from './worldPropsBuilder';

interface BuildingCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

interface TrafficAgent {
  mesh: THREE.Group;
  type: 'taxi' | 'car' | 'bus';
  axis: 'ns' | 'ew';
  laneCoord: number;
  posAlong: number;
  dir: 1 | -1;
  speed: number;
  baseSpeed: number;
  minLimit: number;
  maxLimit: number;
  honkCooldown: number;
}

interface WalkingPedestrian {
  rig: CharacterRig;
  axis: 'ns' | 'ew';
  laneCoord: number;
  posAlong: number;
  dir: 1 | -1;
  minLimit: number;
  maxLimit: number;
  speed: number;
  walkPhase: number;
  dodgeOffset: number;
  isCrosser: boolean;
}

interface TrafficLightVisual {
  id: string;
  x: number;
  z: number;
  phaseOffset: number;
  redMat: THREE.MeshStandardMaterial;
  amberMat: THREE.MeshStandardMaterial;
  greenMat: THREE.MeshStandardMaterial;
  state: 'green' | 'amber' | 'red';
}

interface SmokeParticle {
  mesh: THREE.Mesh;
  originX: number;
  originZ: number;
  vy: number;
  age: number;
  life: number;
}

export interface WorldCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onTripCompleted: (
    trip: EHailingTrip,
    earnedRands: number,
    rating: number,
    scoreGain: number,
    sessionScore: number,
  ) => void;
  onSituationCleared: (label: string, randsBonus: number) => void;
  onDistanceDriven?: (kmDelta: number) => void;
  onPauseToggle: () => void;
}

// Pre-allocated scratch math objects (zero GC in render loop)
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _camLookDesired = new THREE.Vector3();
const _skyColor = new THREE.Color();
const _horizonColor = new THREE.Color();
const _dummy = new THREE.Object3D();

export class MamelodiWorldScene {
  private container: HTMLElement;
  private audio: SpatialAudioEngine;
  private callbacks: WorldCallbacks;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private maxAnisotropy: number;

  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private streetLightGlows: THREE.MeshBasicMaterial[] = [];
  private treeCanopiesInstanced: THREE.InstancedMesh | null = null;
  private colliders: BuildingCollider[] = [];

  private playerCarRig: PlayerCarRig | null = null;
  private driverRig: CharacterRig;
  private passengerRig: CharacterRig;
  private pickupRing: THREE.Mesh;
  private dropoffRing: THREE.Mesh;
  private waypointArrow: THREE.Mesh;
  private smokeParticles: SmokeParticle[] = [];

  private trafficAgents: TrafficAgent[] = [];
  private trafficLightVisuals: TrafficLightVisual[] = [];
  private trafficGroup = new THREE.Group();
  private walkingPedestrians: WalkingPedestrian[] = [];
  private idleActors: AnimatedIdleActor[] = [];
  private crowdGroup = new THREE.Group();
  private rankHornCooldowns = new Map<string, number>();
  private nearestRankName: string | null = null;
  private pedestrianWarnCooldown = 0;

  // Simulation state
  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();
  private paused = true; // Starts in Title Screen camera showcase mode
  private modalOpen = false;

  private carX = -110;
  private carZ = -148;
  private carHeading = Math.PI * 0.5;
  private carSpeed = 0; // m/s
  private steerAngle = 0;
  private suspOffset = 0;
  private suspVelocity = 0;
  private hydraulicsTarget = 0;
  private carHealth = 100;
  private headlightsOn = true;

  private posture: PlayerPosture = 'driving';
  private walkX = -113;
  private walkZ = -148;
  private walkHeading = 0;
  private walkAnimPhase = 0;
  private footstepTimer = 0;

  private cameraPreset: CameraPreset = 'chase';
  private orbitYaw = 0.65;
  private orbitPitch = 0.3;
  private streetViewTarget: LandmarkNode | null = null;
  private streetViewAngle = 0;
  private screenShake = 0;

  private timeOfDayHours = 16.8; // Start at golden Highveld afternoon
  private difficulty: DifficultyLevel = 'rush';
  private seasonId: SeasonId = 'highveld_summer';
  private currentBuild: VehicleBuild;
  private keyBindings: KeyBindingMap;
  private gamepadRumble = true;

  // Input state
  private heldCodes = new Set<string>();
  private justPressedCodes = new Set<string>();
  private prevGamepadButtons: boolean[] = [];
  private gamepadConnected = false;
  private touchInput: TouchInputState = {
    steer: 0,
    throttle: 0,
    brake: 0,
    handbrake: false,
    sprint: false,
  };
  private touchActionQueue = {
    enterExit: false,
    horn: false,
    hydraulics: false,
    headlights: false,
  };

  // Gameplay / E-hailing state
  private activeTrip: EHailingTrip | null = null;
  private offeredTrip: EHailingTrip | null = null;
  private tripOfferCooldown = 2.5;
  private waypointTarget: { x: number; z: number; label: string } | null = null;
  private activeAlert: TrafficSituationAlert | null = null;
  private alertTimer = 0;
  private speedHumpCooldown = 0;
  private redLightCooldown = 0;
  private roadblockClearedCooldown = 0;
  private activeScore = 0;
  private sessionDistanceMeters = 0;
  private pendingDistanceMeters = 0;
  private hudEmitAccum = 0;

  constructor(
    container: HTMLElement,
    initialBuild: VehicleBuild,
    initialBindings: KeyBindingMap,
    difficulty: DifficultyLevel,
    seasonId: SeasonId,
    audio: SpatialAudioEngine,
    callbacks: WorldCallbacks,
  ) {
    this.container = container;
    this.currentBuild = initialBuild;
    this.keyBindings = { ...initialBindings };
    this.difficulty = difficulty;
    this.seasonId = seasonId;
    this.audio = audio;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    this.maxAnisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#f59e0b');
    this.scene.fog = new THREE.FogExp2('#f59e0b', 0.0022);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(62, w / h, 0.25, 950);
    this.camera.position.set(this.carX + 6, 3.2, this.carZ + 8);

    this.setupLighting();
    this.buildMamelodiWorld();

    // Player car & articulated driver
    this.rebuildPlayerVehicle(initialBuild);
    this.driverRig = buildCharacterRig('#f59e0b');
    this.driverRig.root.visible = false;
    this.scene.add(this.driverRig.root);

    // Passenger NPC & E-Hailing Beacons
    this.passengerRig = buildCharacterRig('#22d3ee');
    this.passengerRig.root.visible = false;
    this.scene.add(this.passengerRig.root);

    this.pickupRing = new THREE.Mesh(
      new THREE.RingGeometry(2.4, 3.3, 32),
      new THREE.MeshBasicMaterial({
        color: '#22d3ee',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      }),
    );
    this.pickupRing.rotation.x = -Math.PI / 2;
    this.pickupRing.position.y = 0.08;
    this.pickupRing.visible = false;
    this.scene.add(this.pickupRing);

    this.dropoffRing = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.6, 32),
      new THREE.MeshBasicMaterial({
        color: '#10b981',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
      }),
    );
    this.dropoffRing.rotation.x = -Math.PI / 2;
    this.dropoffRing.position.y = 0.08;
    this.dropoffRing.visible = false;
    this.scene.add(this.dropoffRing);

    // Floating directional GPS arrow above car/character
    const arrowGeo = new THREE.ConeGeometry(0.42, 1.1, 4);
    arrowGeo.rotateX(Math.PI / 2);
    this.waypointArrow = new THREE.Mesh(
      arrowGeo,
      new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: '#f59e0b',
        emissiveIntensity: 0.65,
        roughness: 0.25,
      }),
    );
    this.waypointArrow.visible = false;
    this.scene.add(this.waypointArrow);

    this.scene.add(this.trafficGroup);
    this.scene.add(this.crowdGroup);
    this.spawnTraffic();
    this.spawnPedestrians();
    this.applySeasonTheme(seasonId);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.clock.start();
    this.tick();
  }

  private setupLighting(): void {
    this.hemiLight = new THREE.HemisphereLight('#bae6fd', '#6b4f35', 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#fff2d6', 2.2);
    this.keyLight.position.set(50, 75, 35);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    const d = 55;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.camera.near = 5;
    this.keyLight.shadow.camera.far = 210;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);
  }

  private buildMamelodiWorld(): void {
    // 1. Extended Highveld ground plane (no floating void!)
    const groundTex = createGroundTexture(this.maxAnisotropy);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1600, 1600),
      new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.94, metalness: 0.02 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // 2. Magaliesberg / Pretoria North Ridge Backdrop silhouettes
    const ridgeMat = new THREE.MeshStandardMaterial({ color: '#3b4252', roughness: 0.95 });
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2;
      const dist = 520 + (i % 3) * 40;
      const hill = new THREE.Mesh(
        new THREE.ConeGeometry(85 + (i % 4) * 25, 42 + (i % 3) * 18, 7),
        ridgeMat,
      );
      hill.position.set(Math.cos(angle) * dist, 18, Math.sin(angle) * dist);
      hill.scale.set(1.6, 1, 0.9);
      this.scene.add(hill);
    }

    // 3. Road Network with asphalt textures + offset Y
    const townshipAsphalt = createAsphaltTexture(this.maxAnisotropy, false);
    const blvdAsphalt = createAsphaltTexture(this.maxAnisotropy, true);

    ROAD_NETWORK.forEach((seg, idx) => {
      const length = seg.end - seg.start;
      const center = (seg.start + seg.end) / 2;
      const tex = (seg.districtStyle === 'boulevard' ? blvdAsphalt : townshipAsphalt).clone();
      tex.needsUpdate = true;
      tex.repeat.set(1, Math.max(4, Math.round(length / 18)));
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.78,
        metalness: 0.05,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(seg.width, length), mat);
      roadMesh.rotation.x = -Math.PI / 2;
      roadMesh.receiveShadow = true;
      const yOffset = 0.02 + idx * 0.002;
      if (seg.orientation === 'ns') {
        roadMesh.position.set(seg.coord, yOffset, center);
      } else {
        roadMesh.rotation.z = Math.PI / 2;
        roadMesh.position.set(center, yOffset, seg.coord);
      }
      this.scene.add(roadMesh);
    });

    // 4. Speed Humps
    const humpMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.72 });
    for (const h of SPEED_HUMPS) {
      const hump = new THREE.Mesh(new THREE.BoxGeometry(14, 0.18, 1.3), humpMat);
      hump.position.set(h.x, 0.08, h.z);
      if (h.orientation === 'ns') {
        // spans across NS road
      } else {
        hump.rotation.y = Math.PI / 2;
      }
      hump.receiveShadow = true;
      this.scene.add(hump);
    }

    // 5. Traffic Lights (Robots)
    const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.6, roughness: 0.4 });
    const housingMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5 });
    for (const tl of TRAFFIC_LIGHTS) {
      const group = new THREE.Group();
      group.position.set(tl.x + 10.5, 0, tl.z + 10.5);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 5.2, 10), poleMat);
      pole.position.y = 2.6;
      group.add(pole);

      const box = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.45, 0.45), housingMat);
      box.position.y = 4.6;
      group.add(box);

      const redMat = new THREE.MeshStandardMaterial({ color: '#7f1d1d', emissive: '#ef4444', emissiveIntensity: 0 });
      const amberMat = new THREE.MeshStandardMaterial({ color: '#78350f', emissive: '#f59e0b', emissiveIntensity: 0 });
      const greenMat = new THREE.MeshStandardMaterial({ color: '#064e3b', emissive: '#10b981', emissiveIntensity: 1.5 });

      const redOrb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), redMat);
      redOrb.position.set(0, 5.05, 0.24);
      const amberOrb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), amberMat);
      amberOrb.position.set(0, 4.6, 0.24);
      const greenOrb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), greenMat);
      greenOrb.position.set(0, 4.15, 0.24);
      group.add(redOrb, amberOrb, greenOrb);

      this.scene.add(group);
      this.trafficLightVisuals.push({
        id: tl.id,
        x: tl.x,
        z: tl.z,
        phaseOffset: tl.phaseOffset,
        redMat,
        amberMat,
        greenMat,
        state: 'green',
      });
    }

    // 6. Authentic Mamelodi & Pretoria East Landmarks + Colliders
    this.buildLandmarkStructures();

    // 7. Township RDP Houses, Spaza Shops & Pretoria East Homes (composite 3-part groups)
    this.buildTownshipBlocks();

    // 8. N4 Gateway Overpass Bridge + Metro Roadblock Cones
    this.buildN4OverpassAndRoadblock();

    // 9. Taxi Ranks across all 8 landmarks, Zebra Crossings & Street Vendor Stalls
    this.buildTaxiRanksAndVendors();

    // 10. InstancedMesh Jacaranda Trees & Streetlights
    this.buildInstancedFoliageAndStreetlights();
  }

  private buildTaxiRanksAndVendors(): void {
    // Paint Zebra Crossings
    const zebraMat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      roughness: 0.6,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    for (const zc of ZEBRA_CROSSINGS) {
      const stripes = 6;
      const span = zc.roadWidth * 0.78;
      for (let i = 0; i < stripes; i++) {
        const offset = -span / 2 + ((i + 0.5) / stripes) * span;
        const stripe = new THREE.Mesh(
          new THREE.PlaneGeometry(zc.orientation === 'ew' ? 2.8 : 1.0, zc.orientation === 'ew' ? 1.0 : 2.8),
          zebraMat,
        );
        stripe.rotation.x = -Math.PI / 2;
        if (zc.orientation === 'ew') {
          stripe.position.set(zc.x, 0.045, zc.z + offset);
        } else {
          stripe.position.set(zc.x + offset, 0.045, zc.z);
        }
        this.scene.add(stripe);
      }
    }

    // Build all 8 Landmark Taxi Ranks (shelters, bays, signs, parked Quantums, marshals, commuters)
    TAXI_RANKS.forEach((spec, idx) => {
      const built = buildTaxiRankStation(spec, this.maxAnisotropy, idx);
      this.scene.add(built.group);
      this.idleActors.push(...built.idleActors);
      this.addCollider(
        built.shelterCollider.x,
        built.shelterCollider.z,
        built.shelterCollider.w,
        built.shelterCollider.d,
      );
      for (const pc of built.parkedColliders) {
        this.addCollider(pc.x, pc.z, pc.w, pc.d);
      }
    });

    // Build Street Vendor & Hawker Stalls
    VENDOR_STALLS.forEach((spec, idx) => {
      const built = buildVendorStallMesh(spec, idx + 3);
      this.scene.add(built.group);
      this.idleActors.push(built.vendorActor);
      this.addCollider(spec.x, spec.z, 2.5, 1.4);
    });
  }

  private addCollider(x: number, z: number, w: number, d: number): void {
    this.colliders.push({
      minX: x - w / 2 - 0.8,
      maxX: x + w / 2 + 0.8,
      minZ: z - d / 2 - 0.8,
      maxZ: z + d / 2 + 0.8,
    });
  }

  private buildLandmarkStructures(): void {
    const concreteMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.78 });
    const darkSteelMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.7, roughness: 0.35 });
    const glassTowerMat = new THREE.MeshPhysicalMaterial({
      color: '#1e3a5f',
      metalness: 0.5,
      roughness: 0.12,
      clearcoat: 1.0,
    });

    // Denneboom Station & Rank (-210, -160 -> building offset north)
    {
      const g = new THREE.Group();
      g.position.set(-236, 0, -192);
      const concourse = new THREE.Mesh(new THREE.BoxGeometry(28, 6.5, 14), concreteMat);
      concourse.position.y = 3.25;
      concourse.castShadow = true;
      g.add(concourse);
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(34, 0.7, 18),
        new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.4 }),
      );
      canopy.position.y = 6.9;
      g.add(canopy);
      const signTex = createSignTexture('DENNEBOOM STATION', 'TAXI RANK & RAIL HUB', '#0f172a', '#f59e0b', this.maxAnisotropy);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(18, 4.5), new THREE.MeshBasicMaterial({ map: signTex }));
      sign.position.set(0, 5.2, 7.2);
      g.add(sign);
      this.scene.add(g);
      this.addCollider(-236, -192, 28, 14);
    }

    // Mamelodi Crossing + Car Wash Bay (-110, -135 -> offset south of Tsamaya)
    {
      const g = new THREE.Group();
      g.position.set(-110, 0, -112);
      const plaza = new THREE.Mesh(
        new THREE.BoxGeometry(28, 7.2, 14),
        new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.7 }),
      );
      plaza.position.y = 3.6;
      plaza.castShadow = true;
      g.add(plaza);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(30, 0.8, 16), darkSteelMat);
      roof.position.y = 7.6;
      g.add(roof);
      const signTex = createSignTexture('MAMELODI CROSSING', 'PLAZA & KASI CAR WASH', '#111827', '#22d3ee', this.maxAnisotropy);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(18, 4.4), new THREE.MeshBasicMaterial({ map: signTex }));
      sign.position.set(0, 5.4, -7.2);
      sign.rotation.y = Math.PI;
      g.add(sign);
      this.scene.add(g);
      this.addCollider(-110, -112, 28, 14);

      // Interactive Car Wash Pad
      const washPad = new THREE.Mesh(
        new THREE.PlaneGeometry(9, 7),
        new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.35 }),
      );
      washPad.rotation.x = -Math.PI / 2;
      washPad.position.set(-110, 0.05, -132);
      this.scene.add(washPad);
    }

    // Mams Mall (Mahube Valley) (x: 34, z: -195)
    {
      const g = new THREE.Group();
      g.position.set(36, 0, -196);
      const mainHall = new THREE.Mesh(
        new THREE.BoxGeometry(36, 11, 20),
        new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.5 }),
      );
      mainHall.position.y = 5.5;
      mainHall.castShadow = true;
      g.add(mainHall);
      const glassAtrium = new THREE.Mesh(new THREE.BoxGeometry(22, 9.5, 2.5), glassTowerMat);
      glassAtrium.position.set(0, 4.8, 10.5);
      g.add(glassAtrium);
      const signTex = createSignTexture('MAMS MALL', 'MAHUBE VALLEY • M10', '#064e3b', '#34d399', this.maxAnisotropy);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(19, 4.8), new THREE.MeshBasicMaterial({ map: signTex }));
      sign.position.set(0, 9.2, 12);
      g.add(sign);
      this.scene.add(g);
      this.addCollider(36, -196, 36, 20);
    }

    // Tsamaya Chisa Nyama & Stance Lounge (x: 230, z: -190)
    {
      const g = new THREE.Group();
      g.position.set(228, 0, -190);
      const lounge = new THREE.Mesh(
        new THREE.BoxGeometry(20, 5.2, 13),
        new THREE.MeshStandardMaterial({ color: '#9f1239', roughness: 0.65 }),
      );
      lounge.position.y = 2.6;
      lounge.castShadow = true;
      g.add(lounge);
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(22, 0.4, 6),
        new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.45 }),
      );
      awning.position.set(0, 4.4, 8.2);
      g.add(awning);
      const signTex = createSignTexture('TSAMAYA SHISANYAMA', 'BRAAI • AMAPIANO • STANCE', '#4c0519', '#fb7185', this.maxAnisotropy);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(16, 4), new THREE.MeshBasicMaterial({ map: signTex }));
      sign.position.set(0, 5.6, 6.7);
      g.add(sign);
      this.scene.add(g);
      this.addCollider(228, -190, 20, 13);

      // Braai smoke particle emitters
      const smokeMat = new THREE.MeshBasicMaterial({ color: '#e2e8f0', transparent: true, opacity: 0.45 });
      for (let i = 0; i < 10; i++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), smokeMat.clone());
        puff.position.set(224 + (i % 3) * 1.4, 1.4 + i * 0.4, -180);
        this.scene.add(puff);
        this.smokeParticles.push({
          mesh: puff,
          originX: 224 + (i % 3) * 1.4,
          originZ: -180,
          vy: 1.4 + (i % 3) * 0.35,
          age: i * 0.35,
          life: 3.5,
        });
      }
    }

    // Menlyn Park Boulevard Towers (x: -180, z: 266)
    {
      const g = new THREE.Group();
      g.position.set(-180, 0, 268);
      const podium = new THREE.Mesh(new THREE.BoxGeometry(44, 10, 22), concreteMat);
      podium.position.y = 5;
      podium.castShadow = true;
      g.add(podium);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(18, 28, 14), glassTowerMat);
      tower.position.set(-8, 19, 0);
      tower.castShadow = true;
      g.add(tower);
      const tower2 = new THREE.Mesh(new THREE.BoxGeometry(14, 22, 12), glassTowerMat);
      tower2.position.set(11, 16, 2);
      g.add(tower2);
      const signTex = createSignTexture('MENLYN PARK BLVD', 'PRETORIA EAST PRECINCT', '#2e1065', '#c084fc', this.maxAnisotropy);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(24, 5.5), new THREE.MeshBasicMaterial({ map: signTex }));
      sign.position.set(0, 8.2, -11.3);
      sign.rotation.y = Math.PI;
      g.add(sign);
      this.scene.add(g);
      this.addCollider(-180, 268, 44, 22);
    }

    // Silver Lakes / Hazelwood landmarks
    {
      const arch = new THREE.Group();
      arch.position.set(232, 0, 130);
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(16, 6.2, 10),
        new THREE.MeshStandardMaterial({ color: '#e7e5e4', roughness: 0.72 }),
      );
      wall.position.y = 3.1;
      wall.castShadow = true;
      arch.add(wall);
      const signTex = createSignTexture('SILVER LAKES', 'PRETORIA EAST BOULEVARD', '#064e3b', '#a7f3d0', this.maxAnisotropy);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(13, 3.6), new THREE.MeshBasicMaterial({ map: signTex }));
      sign.position.set(-8.2, 4.2, 0);
      sign.rotation.y = -Math.PI / 2;
      arch.add(sign);
      this.scene.add(arch);
      this.addCollider(232, 130, 16, 10);
    }
  }

  private buildTownshipBlocks(): void {
    const housePalette = ['#d97706', '#0284c7', '#e11d48', '#16a34a', '#cbd5e1', '#f59e0b'];
    const roofMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.45, roughness: 0.6 });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.8 });

    const spots: Array<{ x: number; z: number; w: number; d: number; h: number }> = [
      // Mamelodi West & East RDP & Spaza blocks (avoiding road corridors)
      { x: -160, z: -205, w: 12, d: 9, h: 3.4 },
      { x: -130, z: -205, w: 11, d: 9, h: 3.6 },
      { x: -85, z: -205, w: 13, d: 9, h: 3.5 },
      { x: -45, z: -205, w: 12, d: 10, h: 4.0 },
      { x: 90, z: -205, w: 14, d: 10, h: 3.8 },
      { x: 135, z: -205, w: 12, d: 9, h: 3.5 },
      { x: -165, z: -90, w: 14, d: 10, h: 3.8 },
      { x: -60, z: -85, w: 15, d: 10, h: 4.1 },
      { x: 65, z: -90, w: 16, d: 10, h: 4.2 },
      { x: 135, z: -90, w: 14, d: 10, h: 3.7 },
      // Nellmapius & Pretoria East modern blocks
      { x: -120, z: -12, w: 16, d: 12, h: 5.5 },
      { x: -65, z: -12, w: 14, d: 12, h: 6.2 },
      { x: 75, z: -14, w: 18, d: 12, h: 6.8 },
      { x: 140, z: 92, w: 20, d: 14, h: 7.5 },
      { x: -110, z: 165, w: 22, d: 14, h: 11 },
      { x: 75, z: 175, w: 20, d: 14, h: 8.5 },
      { x: 140, z: 270, w: 22, d: 16, h: 9.2 },
    ];

    spots.forEach((b, idx) => {
      const group = new THREE.Group();
      group.position.set(b.x, 0, b.z);
      const wallMat = new THREE.MeshStandardMaterial({
        color: housePalette[idx % housePalette.length],
        roughness: 0.78,
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), wallMat);
      body.position.y = b.h / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.8, 0.45, b.d + 0.8), roofMat);
      roof.position.y = b.h + 0.22;
      group.add(roof);

      const doorway = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, 0.2), trimMat);
      doorway.position.set(0, 1.1, b.d / 2 + 0.05);
      group.add(doorway);

      this.scene.add(group);
      this.addCollider(b.x, b.z, b.w, b.d);
    });
  }

  private buildN4OverpassAndRoadblock(): void {
    // N4 Highway Arch spanning Solomon Mahlangu Dr at z = 62
    const concreteMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.75 });
    const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(56, 1.4, 8), concreteMat);
    bridgeDeck.position.set(0, 7.8, 66);
    bridgeDeck.castShadow = true;
    this.scene.add(bridgeDeck);

    for (const sx of [-24, 24]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(4, 8, 8), concreteMat);
      pillar.position.set(sx, 4, 66);
      this.scene.add(pillar);
      this.addCollider(sx, 66, 4, 8);
    }

    // Metro Roadblock cones on N4 Gate approach (z = 22)
    const coneMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.5 });
    for (const cx of [-6.5, -4.2, 4.2, 6.5]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.75, 10), coneMat);
      cone.position.set(cx, 0.37, 22);
      this.scene.add(cone);
    }
  }

  private buildInstancedFoliageAndStreetlights(): void {
    const nearRankOrStall = (x: number, z: number) =>
      TAXI_RANKS.some((r) => Math.hypot(x - r.x, z - r.z) < 15) ||
      VENDOR_STALLS.some((v) => Math.hypot(x - v.x, z - v.z) < 7);

    const treePositions: Array<{ x: number; z: number }> = [];
    for (let x = -250; x <= 250; x += 45) {
      if (Math.abs(x) < 16 || Math.abs(x + 210) < 16 || Math.abs(x - 200) < 16) continue;
      if (!nearRankOrStall(x, 215)) treePositions.push({ x, z: 215 });
      if (!nearRankOrStall(x, 245)) treePositions.push({ x, z: 245 });
      if (!nearRankOrStall(x, 54)) treePositions.push({ x, z: 54 });
    }
    for (let z = -220; z <= 260; z += 52) {
      if (Math.abs(z + 160) < 18 || Math.abs(z - 40) < 18 || Math.abs(z - 230) < 18) continue;
      if (!nearRankOrStall(-16, z)) treePositions.push({ x: -16, z });
      if (!nearRankOrStall(16, z)) treePositions.push({ x: 16, z });
      if (!nearRankOrStall(215, z)) treePositions.push({ x: 215, z });
    }

    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 3.2, 8);
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.9 });
    const canopyGeo = new THREE.DodecahedronGeometry(2.3, 1);
    const canopyMat = new THREE.MeshStandardMaterial({ color: '#3f7d3a', roughness: 0.85 });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treePositions.length);
    canopies.castShadow = !this.isSoftwareGl;

    treePositions.forEach((tp, idx) => {
      const s = 0.88 + (idx % 5) * 0.08;
      _dummy.position.set(tp.x, 1.6 * s, tp.z);
      _dummy.scale.set(s, s, s);
      _dummy.updateMatrix();
      trunks.setMatrixAt(idx, _dummy.matrix);

      _dummy.position.set(tp.x, 4.1 * s, tp.z);
      _dummy.scale.set(s * 1.1, s * 0.9, s * 1.1);
      _dummy.updateMatrix();
      canopies.setMatrixAt(idx, _dummy.matrix);
    });
    trunks.computeBoundingSphere();
    canopies.computeBoundingSphere();
    this.scene.add(trunks, canopies);
    this.treeCanopiesInstanced = canopies;

    // Streetlights along main avenues
    const poleGeo = new THREE.CylinderGeometry(0.1, 0.14, 6.2, 8);
    const poleMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.6, roughness: 0.4 });
    const lampMat = new THREE.MeshBasicMaterial({ color: '#fde68a' });
    this.streetLightGlows.push(lampMat);

    const lightCoords: Array<[number, number]> = [
      [-10.5, -220], [10.5, -120], [-10.5, -30], [10.5, 90], [-10.5, 160], [10.5, 250],
      [-140, -170], [-40, -150], [90, -170], [160, -150],
      [-130, 220], [-50, 240], [120, 220],
    ];
    const poles = new THREE.InstancedMesh(poleGeo, poleMat, lightCoords.length);
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 8, 8), lampMat, lightCoords.length);
    lightCoords.forEach(([lx, lz], i) => {
      _dummy.position.set(lx, 3.1, lz);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      poles.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(lx, 6.25, lz);
      _dummy.updateMatrix();
      bulbs.setMatrixAt(i, _dummy.matrix);
    });
    poles.computeBoundingSphere();
    bulbs.computeBoundingSphere();
    this.scene.add(poles, bulbs);
  }

  private disposeObjectTree(obj: THREE.Object3D): void {
    obj.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.geometry && !mesh.geometry.userData.shared) {
        mesh.geometry.dispose();
      }
      if (mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of mats) {
          if (!mat.userData?.shared) mat.dispose();
        }
      }
    });
  }

  private spawnTraffic(): void {
    this.trafficAgents.forEach((t) => {
      this.trafficGroup.remove(t.mesh);
      this.disposeObjectTree(t.mesh);
    });
    this.trafficAgents = [];

    const cfg = DIFFICULTY_CONFIG[this.difficulty];
    const cruiserColors = ['#e11d48', '#2563eb', '#94a3b8', '#10b981', '#1e293b', '#f59e0b', '#f8fafc', '#06b6d4'];
    const busColors = ['#0284c7', '#d97706', '#16a34a', '#dc2626'];
    const silhouettes: Array<'golf' | 'sedan' | 'hatchback'> = ['golf', 'sedan', 'hatchback'];

    for (let i = 0; i < cfg.trafficCount; i++) {
      const agentType: 'taxi' | 'car' | 'bus' =
        i % 7 === 0 ? 'bus' : i % 3 === 0 ? 'taxi' : 'car';

      const mesh =
        agentType === 'taxi'
          ? buildQuantumTaxiMesh('#f8fafc', i % 2 === 0 ? '#eab308' : '#22d3ee', this.maxAnisotropy)
          : agentType === 'bus'
            ? buildTrafficBusMesh(busColors[i % busColors.length], this.maxAnisotropy)
            : buildTrafficCarMesh(
                cruiserColors[i % cruiserColors.length],
                silhouettes[i % silhouettes.length],
                this.maxAnisotropy,
              );

      const road = ROAD_NETWORK[i % ROAD_NETWORK.length];
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const laneOffset = dir * (road.lanes === 4 ? 4.1 : 3.4);
      const span = road.end - road.start - 24;
      const posAlong = road.start + 12 + ((i * 61) % span);
      const baseSpeed =
        agentType === 'taxi'
          ? 12.5 + cfg.taxiAggression * 2.5
          : agentType === 'bus'
            ? 10.5 + cfg.taxiAggression * 1.5
            : 11.5 + cfg.taxiAggression * 2.5;

      if (road.orientation === 'ns') {
        mesh.position.set(road.coord + laneOffset, 0, posAlong);
        mesh.rotation.y = dir === 1 ? Math.PI : 0;
      } else {
        mesh.position.set(posAlong, 0, road.coord - laneOffset);
        mesh.rotation.y = dir === 1 ? -Math.PI / 2 : Math.PI / 2;
      }

      this.trafficGroup.add(mesh);
      this.trafficAgents.push({
        mesh,
        type: agentType,
        axis: road.orientation,
        laneCoord: road.orientation === 'ns' ? road.coord + laneOffset : road.coord - laneOffset,
        posAlong,
        dir,
        speed: baseSpeed,
        baseSpeed,
        minLimit: road.start + 12,
        maxLimit: road.end - 12,
        honkCooldown: 2 + Math.random() * 6,
      });
    }
  }

  private spawnPedestrians(): void {
    this.walkingPedestrians.forEach((p) => this.crowdGroup.remove(p.rig.root));
    this.walkingPedestrians = [];

    const jacketPalette = ['#e11d48', '#2563eb', '#10b981', '#f59e0b', '#9333ea', '#06b6d4', '#f8fafc', '#ea580c'];
    const pantsPalette = ['#1e293b', '#334155', '#0f172a', '#475569'];
    const skinPalette = ['#6b4226', '#4a2c18', '#7d5233', '#5a351e'];

    const corridors: Array<{
      axis: 'ns' | 'ew';
      laneCoord: number;
      min: number;
      max: number;
      count: number;
    }> = [
      { axis: 'ew', laneCoord: -150.2, min: -255, max: 245, count: 8 }, // Tsamaya South Sidewalk
      { axis: 'ew', laneCoord: -169.8, min: -255, max: 245, count: 7 }, // Tsamaya North Sidewalk
      { axis: 'ns', laneCoord: -11.2, min: -220, max: 255, count: 6 },  // M10 West Sidewalk
      { axis: 'ns', laneCoord: 11.2, min: -220, max: 255, count: 5 },   // M10 East Sidewalk
      { axis: 'ew', laneCoord: 219.2, min: -230, max: 200, count: 5 },  // Menlyn North Sidewalk
      { axis: 'ns', laneCoord: -199.5, min: -220, max: 220, count: 4 }, // Denneboom Sidewalk
    ];

    let idx = 0;
    for (const c of corridors) {
      for (let i = 0; i < c.count; i++) {
        const rig = buildCharacterRig({
          jacketColor: jacketPalette[idx % jacketPalette.length],
          pantsColor: pantsPalette[idx % pantsPalette.length],
          skinColor: skinPalette[idx % skinPalette.length],
          hatColor: idx % 3 === 0 ? '#0f172a' : idx % 5 === 0 ? '#f59e0b' : null,
        });
        const dir: 1 | -1 = idx % 2 === 0 ? 1 : -1;
        const posAlong = c.min + ((i * 57 + idx * 19) % (c.max - c.min));
        const speed = 1.45 + (idx % 4) * 0.25;

        if (c.axis === 'ns') {
          rig.root.position.set(c.laneCoord, 0, posAlong);
          rig.root.rotation.y = dir === 1 ? Math.PI : 0;
        } else {
          rig.root.position.set(posAlong, 0, c.laneCoord);
          rig.root.rotation.y = dir === 1 ? -Math.PI / 2 : Math.PI / 2;
        }

        this.crowdGroup.add(rig.root);
        this.walkingPedestrians.push({
          rig,
          axis: c.axis,
          laneCoord: c.laneCoord,
          posAlong,
          dir,
          minLimit: c.min,
          maxLimit: c.max,
          speed,
          walkPhase: idx * 0.8,
          dodgeOffset: 0,
          isCrosser: false,
        });
        idx++;
      }
    }

    // Zebra Crossing Pedestrians (2 per crossing walking across road shoulders)
    ZEBRA_CROSSINGS.forEach((zc, zIdx) => {
      for (let k = 0; k < 2; k++) {
        const rig = buildCharacterRig({
          jacketColor: jacketPalette[(idx + k) % jacketPalette.length],
          pantsColor: pantsPalette[(idx + k) % pantsPalette.length],
          skinColor: skinPalette[(idx + k) % skinPalette.length],
          hatColor: k === 0 ? '#1e293b' : null,
        });
        const axis: 'ns' | 'ew' = zc.orientation === 'ew' ? 'ns' : 'ew';
        const roadCenter = zc.orientation === 'ew' ? zc.z : zc.x;
        const laneCoord = zc.orientation === 'ew' ? zc.x + (k === 0 ? -1 : 1) : zc.z + (k === 0 ? -1 : 1);
        const halfCross = zc.roadWidth * 0.56;
        const dir: 1 | -1 = k === 0 ? 1 : -1;
        const posAlong = roadCenter + (k === 0 ? -halfCross * 0.5 : halfCross * 0.5);

        this.crowdGroup.add(rig.root);
        this.walkingPedestrians.push({
          rig,
          axis,
          laneCoord,
          posAlong,
          dir,
          minLimit: roadCenter - halfCross,
          maxLimit: roadCenter + halfCross,
          speed: 1.55 + k * 0.2,
          walkPhase: zIdx + k * 2.1,
          dodgeOffset: 0,
          isCrosser: true,
        });
        idx++;
      }
    });
  }

  public rebuildPlayerVehicle(build: VehicleBuild): void {
    this.currentBuild = build;
    if (this.playerCarRig) {
      this.scene.remove(this.playerCarRig.root);
      this.playerCarRig.dispose();
    }
    this.playerCarRig = buildPlayerCar(build, this.maxAnisotropy, this.isSoftwareGl);
    this.playerCarRig.root.position.set(this.carX, 0, this.carZ);
    this.playerCarRig.root.rotation.y = this.carHeading;
    this.scene.add(this.playerCarRig.root);
    this.updateHeadlightsVisual();
  }

  public applySeasonTheme(seasonId: SeasonId): void {
    this.seasonId = seasonId;
    if (this.treeCanopiesInstanced) {
      const mat = this.treeCanopiesInstanced.material as THREE.MeshStandardMaterial;
      if (seasonId === 'jacaranda_bloom') {
        mat.color.set('#9333ea'); // Signature Pretoria Jacaranda bloom purple!
      } else if (seasonId === 'dezemba_stance') {
        mat.color.set('#15803d');
      } else {
        mat.color.set('#3f7d3a');
      }
      mat.needsUpdate = true;
    }
  }

  public setDifficulty(diff: DifficultyLevel): void {
    if (this.difficulty !== diff) {
      this.difficulty = diff;
      this.spawnTraffic();
    }
  }

  public setKeyBindings(bindings: KeyBindingMap): void {
    this.keyBindings = { ...bindings };
  }

  public setGamepadRumble(enabled: boolean): void {
    this.gamepadRumble = enabled;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.heldCodes.clear();
      this.resetTouchInput();
    }
  }

  public setModalOpen(open: boolean): void {
    this.modalOpen = open;
    if (open) {
      this.heldCodes.clear();
      this.resetTouchInput();
    }
  }

  public setTouchInput(next: Partial<TouchInputState>): void {
    this.touchInput = {
      ...this.touchInput,
      ...next,
    };
  }

  public triggerTouchAction(action: 'enterExit' | 'horn' | 'hydraulics' | 'headlights'): void {
    if (this.paused || this.modalOpen) return;
    this.touchActionQueue[action] = true;
  }

  private resetTouchInput(): void {
    this.touchInput.steer = 0;
    this.touchInput.throttle = 0;
    this.touchInput.brake = 0;
    this.touchInput.handbrake = false;
    this.touchInput.sprint = false;
  }

  public setTimeOfDay(hours: number): void {
    this.timeOfDayHours = ((hours % 24) + 24) % 24;
  }

  public setCameraPreset(preset: CameraPreset): void {
    this.cameraPreset = preset;
    if (preset !== 'street_view') {
      this.streetViewTarget = null;
    }
  }

  public enterStreetView(landmark: LandmarkNode): void {
    this.streetViewTarget = landmark;
    this.streetViewAngle = landmark.streetViewHeading;
    this.cameraPreset = 'street_view';
  }

  public setWaypoint(x: number, z: number, label: string): void {
    this.waypointTarget = { x, z, label };
  }

  public acceptOfferedTrip(): void {
    if (!this.offeredTrip) return;
    const trip: EHailingTrip = { ...this.offeredTrip, status: 'pickup' };
    this.activeTrip = trip;
    this.offeredTrip = null;
    const pickup = LANDMARKS.find((l) => l.id === trip.pickupId)!;
    this.waypointTarget = { x: pickup.x, z: pickup.z, label: `Pickup: ${pickup.name}` };
    this.pickupRing.position.set(pickup.x, 0.08, pickup.z);
    this.pickupRing.visible = true;
    this.dropoffRing.visible = false;

    this.passengerRig.root.position.set(pickup.x + 2.5, 0, pickup.z + 2.5);
    this.passengerRig.root.visible = true;
    this.audio.playTripChime('pickup');
  }

  public declineOfferedTrip(): void {
    this.offeredTrip = null;
    this.tripOfferCooldown = 4.5;
  }

  public dispatchTripBetween(pickupId: string, dropoffId: string): void {
    const pickup = LANDMARKS.find((l) => l.id === pickupId);
    const dropoff = LANDMARKS.find((l) => l.id === dropoffId);
    if (!pickup || !dropoff || pickup.id === dropoff.id) return;
    const dist = Math.hypot(dropoff.x - pickup.x, dropoff.z - pickup.z);
    const cfg = DIFFICULTY_CONFIG[this.difficulty];
    const vehSpec = getCatalogItemById(this.currentBuild.id);
    const baseFare = Math.round((45 + dist * 0.35) * cfg.fareMultiplier * vehSpec.fareBonusMultiplier);
    const patienceMax = Math.round((dist / 10 + 35) * cfg.timerScale);
    this.offeredTrip = {
      id: `trip_${Date.now()}`,
      passengerName: PASSENGER_NAMES[Math.floor(Math.random() * PASSENGER_NAMES.length)],
      pickupId: pickup.id,
      dropoffId: dropoff.id,
      pickupName: pickup.name,
      dropoffName: dropoff.name,
      distanceMeters: Math.round(dist * 3.2),
      baseFare,
      tipBonus: Math.round(baseFare * 0.35),
      patienceMax,
      patienceRemaining: patienceMax,
      rideComfort: 100,
      status: 'offered',
      situationHint:
        this.difficulty === 'nightshift'
          ? 'Metro roadblock near N4 & dense late traffic!'
          : 'Watch speed humps on Tsamaya & taxi bays!',
    };
    this.acceptOfferedTrip();
  }

  public cancelActiveTrip(): void {
    if (!this.activeTrip) return;
    this.activeTrip = null;
    this.pickupRing.visible = false;
    this.dropoffRing.visible = false;
    this.passengerRig.root.visible = false;
    this.waypointTarget = null;
    this.tripOfferCooldown = 2.5;
    this.audio.playTripChime('alert');
    this.pushAlert('Trip Cancelled', 'Wait for the next e-hailing request or dispatch from Map.', 'info');
  }

  public repairVehicle(): void {
    this.carHealth = 100;
    this.audio.playTripChime('pickup');
    this.pushAlert('Roadside Repair Complete', 'Body & chassis restored to 100%.', 'info');
  }

  public triggerHydraulicsHop(): void {
    this.hydraulicsTarget = this.hydraulicsTarget > 0.05 ? 0 : 0.16;
    this.suspVelocity += 2.6;
    this.audio.playHydraulics();
    this.triggerRumble(140, 0.4, 0.6);
  }

  public captureSnapshotDataUrl(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  public triggerRumble(durationMs = 150, weak = 0.4, strong = 0.6): void {
    if (!this.gamepadRumble) return;
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    for (const pad of pads) {
      if (!pad || !pad.vibrationActuator) continue;
      void pad.vibrationActuator.playEffect('dual-rumble', {
        startDelay: 0,
        duration: durationMs,
        weakMagnitude: Math.min(1, Math.max(0, weak)),
        strongMagnitude: Math.min(1, Math.max(0, strong)),
      });
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    this.renderer.domElement.addEventListener('pointermove', this.onPointerMove);
  }

  private onResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onWindowBlur = (): void => {
    this.heldCodes.clear();
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (e.buttons === 1 && !this.modalOpen) {
      this.orbitYaw -= e.movementX * 0.006;
      this.orbitPitch = THREE.MathUtils.clamp(this.orbitPitch + e.movementY * 0.004, 0.08, 0.85);
      if (this.cameraPreset === 'street_view') {
        this.streetViewAngle -= e.movementX * 0.006;
      }
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.code === 'Escape') {
      this.callbacks.onPauseToggle();
      return;
    }

    if (this.paused || this.modalOpen) return;

    if (!this.heldCodes.has(e.code)) {
      this.justPressedCodes.add(e.code);
    }
    this.heldCodes.add(e.code);

    if (e.code === 'Space' || e.code.startsWith('Arrow')) {
      e.preventDefault();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.heldCodes.delete(e.code);
  };

  private pollGamepad(): {
    steer: number;
    throttle: number;
    brake: number;
    sprint: boolean;
    handbrake: boolean;
    justEnterExit: boolean;
    justHydraulics: boolean;
    justHorn: boolean;
    justCamera: boolean;
  } {
    let steer = 0;
    let throttle = 0;
    let brake = 0;
    let sprint = false;
    let handbrake = false;
    let justEnterExit = false;
    let justHydraulics = false;
    let justHorn = false;
    let justCamera = false;

    const pads = navigator.getGamepads?.();
    const pad = pads ? Array.from(pads).find((p) => p && p.connected) : undefined;
    this.gamepadConnected = Boolean(pad);

    if (pad) {
      const deadzone = 0.14;
      const ax0 = Math.abs(pad.axes[0] || 0) > deadzone ? pad.axes[0] : 0;
      const ax1 = Math.abs(pad.axes[1] || 0) > deadzone ? pad.axes[1] : 0;
      steer = -ax0;
      // Right trigger (7) & Left trigger (6) or stick Y
      const rt = pad.buttons[7]?.value || 0;
      const lt = pad.buttons[6]?.value || 0;
      throttle = rt > 0.1 ? rt : ax1 < -deadzone ? -ax1 : 0;
      brake = lt > 0.1 ? lt : ax1 > deadzone ? ax1 : 0;
      handbrake = Boolean(pad.buttons[0]?.pressed); // A / Cross
      sprint = Boolean(pad.buttons[2]?.pressed || pad.buttons[10]?.pressed);

      const btnPressed = (idx: number) => {
        const cur = Boolean(pad.buttons[idx]?.pressed);
        const prev = Boolean(this.prevGamepadButtons[idx]);
        this.prevGamepadButtons[idx] = cur;
        return cur && !prev;
      };
      justEnterExit = btnPressed(3); // Y / Triangle
      justHydraulics = btnPressed(1); // B / Circle
      justHorn = btnPressed(2); // X / Square
      justCamera = btnPressed(9) || btnPressed(4); // LB
    }

    return {
      steer,
      throttle,
      brake,
      sprint,
      handbrake,
      justEnterExit,
      justHydraulics,
      justHorn,
      justCamera,
    };
  }

  private tick = (): void => {
    if (this.disposed) return;

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);

    this.updateDayNightCycle(dt);
    this.updateTraffic(dt);
    this.updatePedestriansAndCrowds(dt);
    this.updateSmoke(dt);

    if (!this.paused && !this.modalOpen) {
      this.updatePlayerAndGameplay(dt);
    } else {
      if (this.paused) {
        // Title screen slow cinematic camera orbit around parked car
        this.orbitYaw += dt * 0.18;
      }
      // Silence engine synth & tire screech whenever paused or viewing modals
      this.audio.updateListenerAndVehicle({
        camX: this.camera.position.x,
        camY: this.camera.position.y,
        camZ: this.camera.position.z,
        fwdX: 0,
        fwdY: 0,
        fwdZ: -1,
        isDriving: false,
        speedKmh: 0,
        rpm: 0,
        driftAmount: 0,
      });
    }

    this.updateCamera(dt);
    this.justPressedCodes.clear();

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateDayNightCycle(dt: number): void {
    // 1 real second = 0.08 game hours (~5 minutes full 24h cycle)
    this.timeOfDayHours = (this.timeOfDayHours + dt * 0.08) % 24;

    const hour = this.timeOfDayHours;
    const sunAngle = ((hour - 6) / 24) * Math.PI * 2;
    const sunElev = Math.sin(sunAngle);
    const isNight = sunElev < -0.05;
    const isGolden = sunElev >= -0.08 && sunElev < 0.34;

    if (isNight) {
      _skyColor.set('#0b1021');
      _horizonColor.set('#1e1b4b');
    } else if (isGolden) {
      _skyColor.set('#ea580c');
      _horizonColor.set('#f59e0b');
    } else {
      _skyColor.set('#38bdf8');
      _horizonColor.set('#bae6fd');
    }

    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(_horizonColor);
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(_horizonColor);
      this.scene.fog.density = isNight ? 0.0028 : 0.0018;
    }

    const focusX = this.posture === 'driving' ? this.carX : this.walkX;
    const focusZ = this.posture === 'driving' ? this.carZ : this.walkZ;
    const sunDist = 90;
    this.keyLight.position.set(
      focusX + Math.cos(sunAngle) * sunDist,
      Math.max(18, Math.abs(sunElev) * sunDist),
      focusZ + 35,
    );
    this.keyLight.target.position.set(focusX, 0, focusZ);
    this.keyLight.intensity = isNight ? 0.55 : isGolden ? 2.1 : 2.35;
    this.keyLight.color.set(isNight ? '#93c5fd' : isGolden ? '#fdba74' : '#fff7ed');
    this.hemiLight.intensity = isNight ? 0.48 : 0.9;

    for (const m of this.streetLightGlows) {
      m.color.set(isNight || isGolden ? '#fde047' : '#94a3b8');
    }
    if (isNight && !this.headlightsOn) {
      this.headlightsOn = true;
      this.updateHeadlightsVisual();
    }
  }

  private updateHeadlightsVisual(): void {
    if (!this.playerCarRig) return;
    for (const s of this.playerCarRig.headlightSpots) {
      s.intensity = this.headlightsOn ? 2.8 : 0;
    }
    for (const b of this.playerCarRig.headlightBulbs) {
      (b.material as THREE.MeshStandardMaterial).emissiveIntensity = this.headlightsOn ? 1.8 : 0.15;
    }
    const ugMat = this.playerCarRig.underglowMesh.material as THREE.MeshBasicMaterial;
    ugMat.opacity = this.currentBuild.underglowColor && this.headlightsOn ? 0.48 : 0.08;
  }

  private updateTraffic(dt: number): void {
    const elapsed = this.clock.getElapsedTime();
    for (const tl of this.trafficLightVisuals) {
      const cycle = (elapsed + tl.phaseOffset) % 14;
      const next: 'green' | 'amber' | 'red' = cycle < 7 ? 'green' : cycle < 9 ? 'amber' : 'red';
      if (next !== tl.state) {
        tl.state = next;
        tl.redMat.emissiveIntensity = next === 'red' ? 2.2 : 0;
        tl.amberMat.emissiveIntensity = next === 'amber' ? 2.2 : 0;
        tl.greenMat.emissiveIntensity = next === 'green' ? 2.0 : 0;
      }
    }

    const playerX = this.posture === 'driving' ? this.carX : this.walkX;
    const playerZ = this.posture === 'driving' ? this.carZ : this.walkZ;

    for (let i = 0; i < this.trafficAgents.length; i++) {
      const agent = this.trafficAgents[i];
      let targetSpeed = agent.baseSpeed;

      // Light scenic cruisers: brief courtesy slow near red robots (minimal stops, keeps boulevard flow)
      const curX = agent.axis === 'ns' ? agent.laneCoord : agent.posAlong;
      const curZ = agent.axis === 'ns' ? agent.posAlong : agent.laneCoord;
      for (const tl of this.trafficLightVisuals) {
        if (tl.state === 'red') {
          const d = Math.hypot(curX - tl.x, curZ - tl.z);
          if (d < 16) {
            targetSpeed = Math.min(targetSpeed, agent.baseSpeed * 0.58);
          }
        }
      }

      // Maintain smooth headway behind vehicle ahead in same lane
      for (let j = 0; j < this.trafficAgents.length; j++) {
        if (i === j) continue;
        const other = this.trafficAgents[j];
        if (other.axis === agent.axis && other.dir === agent.dir && Math.abs(other.laneCoord - agent.laneCoord) < 1.2) {
          const gap = (other.posAlong - agent.posAlong) * agent.dir;
          if (gap > 0 && gap < 12) {
            targetSpeed = Math.min(targetSpeed, Math.max(4.5, other.speed * 0.92));
          }
        }
      }

      // Yield or stop cleanly near player & hoot
      const distPlayer = Math.hypot(curX - playerX, curZ - playerZ);
      agent.honkCooldown -= dt;
      if (distPlayer < 10.5) {
        if (this.posture === 'driving' && distPlayer < 6.2) {
          targetSpeed = 0;
        } else {
          targetSpeed = Math.min(targetSpeed, 4.8);
        }
        if (agent.type === 'taxi' && agent.honkCooldown <= 0) {
          this.audio.playHorn(curX, curZ);
          agent.honkCooldown = 7 + Math.random() * 6;
        }
      }

      agent.speed = THREE.MathUtils.damp(agent.speed, targetSpeed, 4.5, dt);
      agent.posAlong += agent.dir * agent.speed * dt;
      if (agent.posAlong > agent.maxLimit) agent.posAlong = agent.minLimit;
      if (agent.posAlong < agent.minLimit) agent.posAlong = agent.maxLimit;

      if (agent.axis === 'ns') {
        agent.mesh.position.set(agent.laneCoord, 0, agent.posAlong);
      } else {
        agent.mesh.position.set(agent.posAlong, 0, agent.laneCoord);
      }

      // Spin traffic vehicle wheels
      const wheels = agent.mesh.userData.wheels as THREE.Group[] | undefined;
      const wheelRadius = (agent.mesh.userData.wheelRadius as number | undefined) || 0.34;
      if (wheels) {
        const rotDelta = (-agent.speed / wheelRadius) * dt;
        for (const w of wheels) {
          w.rotation.x += rotDelta;
        }
      }
    }
  }

  private updatePedestriansAndCrowds(dt: number): void {
    this.pedestrianWarnCooldown = Math.max(0, this.pedestrianWarnCooldown - dt);
    const elapsed = this.clock.getElapsedTime();

    const focusX = this.posture === 'driving' ? this.carX : this.walkX;
    const focusZ = this.posture === 'driving' ? this.carZ : this.walkZ;

    // 1. Animate taxi rank marshals, queued commuters & street vendors
    for (const actor of this.idleActors) {
      const wave = Math.sin(elapsed * actor.speed + actor.phase);
      if (actor.role === 'marshal') {
        actor.rig.rightArm.rotation.x = -0.6 + wave * 0.45;
        actor.rig.leftArm.rotation.x = wave * 0.15;
      } else if (actor.role === 'vendor') {
        actor.rig.rightArm.rotation.x = -0.35 + wave * 0.3;
        actor.rig.leftArm.rotation.x = 0.2 - wave * 0.2;
      } else {
        actor.rig.leftArm.rotation.x = wave * 0.08;
        actor.rig.rightArm.rotation.x = -wave * 0.08;
      }
    }

    // 2. Animate sidewalk walkers & zebra crossing pedestrians
    for (const ped of this.walkingPedestrians) {
      const curX = ped.axis === 'ns' ? ped.laneCoord + ped.dodgeOffset : ped.posAlong;
      const curZ = ped.axis === 'ns' ? ped.posAlong : ped.laneCoord + ped.dodgeOffset;
      const distToCar = Math.hypot(curX - this.carX, curZ - this.carZ);

      let activeSpeed = ped.speed;
      if (this.posture === 'driving' && distToCar < 7.5 && !this.paused) {
        activeSpeed *= 1.65;
        const sideDir =
          ped.axis === 'ns'
            ? curX >= this.carX ? 1 : -1
            : curZ >= this.carZ ? 1 : -1;
        ped.dodgeOffset = THREE.MathUtils.damp(ped.dodgeOffset, sideDir * 1.6, 6, dt);

        if (distToCar < 1.85 && Math.abs(this.carSpeed) > 7 && this.pedestrianWarnCooldown <= 0) {
          this.pedestrianWarnCooldown = 5.0;
          this.audio.playHorn(curX, curZ);
          this.triggerRumble(120, 0.35, 0.5);
          if (this.activeTrip) {
            this.activeTrip.rideComfort = Math.max(20, this.activeTrip.rideComfort - 6);
          }
          this.pushAlert('Watch Pedestrians!', 'Ease off near zebra crossings & sidewalks.', 'warning');
        }
      } else {
        ped.dodgeOffset = THREE.MathUtils.damp(ped.dodgeOffset, 0, 3, dt);
      }

      ped.posAlong += ped.dir * activeSpeed * dt;
      if (ped.posAlong >= ped.maxLimit) {
        ped.posAlong = ped.maxLimit;
        ped.dir = -1;
      } else if (ped.posAlong <= ped.minLimit) {
        ped.posAlong = ped.minLimit;
        ped.dir = 1;
      }

      const nextX = ped.axis === 'ns' ? ped.laneCoord + ped.dodgeOffset : ped.posAlong;
      const nextZ = ped.axis === 'ns' ? ped.posAlong : ped.laneCoord + ped.dodgeOffset;
      ped.rig.root.position.set(nextX, 0, nextZ);
      ped.rig.root.rotation.y =
        ped.axis === 'ns'
          ? ped.dir === 1 ? Math.PI : 0
          : ped.dir === 1 ? -Math.PI / 2 : Math.PI / 2;

      // Only animate limbs smoothly when reasonably near camera focus
      if (Math.hypot(nextX - focusX, nextZ - focusZ) < 110) {
        ped.walkPhase += dt * activeSpeed * 4.4;
        const swing = Math.sin(ped.walkPhase) * 0.45;
        ped.rig.leftLeg.rotation.x = swing;
        ped.rig.rightLeg.rotation.x = -swing;
        ped.rig.leftArm.rotation.x = -swing * 0.8;
        ped.rig.rightArm.rotation.x = swing * 0.8;
      }
    }
  }

  private updateSmoke(dt: number): void {
    for (const p of this.smokeParticles) {
      p.age += dt;
      if (p.age >= p.life) {
        p.age = 0;
        p.mesh.position.set(p.originX, 1.3, p.originZ);
        p.mesh.scale.setScalar(0.7);
      }
      const t = p.age / p.life;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.x = p.originX + Math.sin(p.age * 2.4) * 0.45;
      p.mesh.scale.setScalar(0.7 + t * 2.2);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.42;
    }
  }

  private updatePlayerAndGameplay(dt: number): void {
    const gp = this.pollGamepad();
    const kb = this.keyBindings;

    const held = (action: keyof KeyBindingMap) => this.heldCodes.has(kb[action]);
    const justPressed = (action: keyof KeyBindingMap) => this.justPressedCodes.has(kb[action]);

    if (justPressed('camera') || gp.justCamera) {
      const order: CameraPreset[] = ['chase', 'low_stance', 'hood', 'orbit'];
      const idx = order.indexOf(this.cameraPreset);
      this.cameraPreset = order[(idx + 1) % order.length];
      this.streetViewTarget = null;
    }

    if (justPressed('headlights') || this.touchActionQueue.headlights) {
      this.headlightsOn = !this.headlightsOn;
      this.updateHeadlightsVisual();
    }

    // Track rank cooldowns & nearby Taxi Rank detection
    for (const [rk, cd] of this.rankHornCooldowns.entries()) {
      if (cd > 0) this.rankHornCooldowns.set(rk, Math.max(0, cd - dt));
    }
    const px = this.posture === 'driving' ? this.carX : this.walkX;
    const pz = this.posture === 'driving' ? this.carZ : this.walkZ;
    let activeRank = null;
    for (const rank of TAXI_RANKS) {
      if (Math.hypot(px - rank.x, pz - rank.z) < 16) {
        activeRank = rank;
        break;
      }
    }
    this.nearestRankName = activeRank ? activeRank.name : null;

    if (justPressed('horn') || gp.justHorn || this.touchActionQueue.horn) {
      this.audio.playHorn();
      if (activeRank) {
        const cd = this.rankHornCooldowns.get(activeRank.landmarkId) || 0;
        if (cd <= 0) {
          this.rankHornCooldowns.set(activeRank.landmarkId, 28);
          this.audio.playTripChime('pickup');
          this.callbacks.onSituationCleared(`${activeRank.name} Crew Greeted`, 25);
          this.pushAlert('Rank Respect!', `Hooted at ${activeRank.name} — marshals wave you through (+R25).`, 'info');
        }
      }
    }

    if (justPressed('hydraulics') || gp.justHydraulics || this.touchActionQueue.hydraulics) {
      this.triggerHydraulicsHop();
    }

    // Enter / Exit Vehicle toggle
    if (justPressed('enterExit') || gp.justEnterExit || this.touchActionQueue.enterExit) {
      if (this.posture === 'driving') {
        if (Math.abs(this.carSpeed) < 6.5) {
          this.carSpeed *= 0.2;
          this.posture = 'walking';
          this.walkX = this.carX - Math.cos(this.carHeading) * 2.3;
          this.walkZ = this.carZ + Math.sin(this.carHeading) * 2.3;
          this.walkHeading = this.carHeading;
          this.driverRig.root.visible = true;
          this.driverRig.root.position.set(this.walkX, 0, this.walkZ);
        } else {
          this.pushAlert('Slow Down First', 'Come near a stop to step out onto the street.', 'info');
        }
      } else {
        const distToCar = Math.hypot(this.walkX - this.carX, this.walkZ - this.carZ);
        if (distToCar < 5.2) {
          this.posture = 'driving';
          this.driverRig.root.visible = false;
        } else {
          this.pushAlert('Walk Closer to Your Ride', 'Approach your car to hop back in.', 'info');
        }
      }
    }

    this.touchActionQueue.enterExit = false;
    this.touchActionQueue.horn = false;
    this.touchActionQueue.hydraulics = false;
    this.touchActionQueue.headlights = false;

    let driftAmount = 0;

    if (this.posture === 'driving' && this.playerCarRig) {
      const throttleIn = Math.min(1, Math.max(held('forward') ? 1 : 0, gp.throttle, this.touchInput.throttle));
      const brakeIn = Math.min(1, Math.max(held('backward') ? 1 : 0, gp.brake, this.touchInput.brake));
      const keySteer = (held('left') ? 1 : 0) - (held('right') ? 1 : 0);
      const steerIn = THREE.MathUtils.clamp(keySteer + gp.steer + this.touchInput.steer, -1, 1);
      const handbrake = held('handbrake') || gp.handbrake || this.touchInput.handbrake;

      const vehSpec = getCatalogItemById(this.currentBuild.id);
      const isLimpMode = this.carHealth <= 0;
      const accel = 22 * vehSpec.accelMultiplier * (isLimpMode ? 0.55 : 1);
      const maxForward = isLimpMode ? 12.5 : vehSpec.topSpeedKmh / 3.6;
      const maxReverse = -13;

      if (throttleIn > 0) {
        this.carSpeed += accel * throttleIn * dt;
      } else if (brakeIn > 0) {
        this.carSpeed -= (this.carSpeed > 0 ? 32 : 16) * brakeIn * dt;
      } else {
        this.carSpeed *= Math.exp(-1.7 * dt);
      }

      if (handbrake) {
        this.carSpeed *= Math.exp(-3.4 * dt);
      }
      this.carSpeed = THREE.MathUtils.clamp(this.carSpeed, maxReverse, maxForward);

      const speedFactor = Math.min(1, Math.abs(this.carSpeed) / 6);
      const turnRate = (handbrake ? 2.8 : 2.1) * speedFactor * (this.carSpeed >= -0.2 ? 1 : -1);
      this.carHeading += steerIn * turnRate * dt;
      this.steerAngle = THREE.MathUtils.damp(this.steerAngle, steerIn * 0.45, 10, dt);

      const prevX = this.carX;
      const prevZ = this.carZ;
      this.carX -= Math.sin(this.carHeading) * this.carSpeed * dt;
      this.carZ -= Math.cos(this.carHeading) * this.carSpeed * dt;

      // Track driven distance
      const stepMeters = Math.hypot(this.carX - prevX, this.carZ - prevZ);
      this.sessionDistanceMeters += stepMeters;
      this.pendingDistanceMeters += stepMeters;
      if (this.pendingDistanceMeters >= 200) {
        const deltaKm = Number((this.pendingDistanceMeters / 1000).toFixed(3));
        this.pendingDistanceMeters = 0;
        this.callbacks.onDistanceDriven?.(deltaKm);
      }

      // World perimeter bounds
      this.carX = THREE.MathUtils.clamp(this.carX, -WORLD_HALF_SIZE, WORLD_HALF_SIZE);
      this.carZ = THREE.MathUtils.clamp(this.carZ, -WORLD_HALF_SIZE, WORLD_HALF_SIZE);

      // Building & Parked Taxi Collisions (push out cleanly + hard crash stop & heavy damage)
      for (const c of this.colliders) {
        if (this.carX > c.minX && this.carX < c.maxX && this.carZ > c.minZ && this.carZ < c.maxZ) {
          const penLeft = this.carX - c.minX;
          const penRight = c.maxX - this.carX;
          const penTop = this.carZ - c.minZ;
          const penBottom = c.maxZ - this.carZ;
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);

          if (minPen === penLeft) this.carX = c.minX - 0.03;
          else if (minPen === penRight) this.carX = c.maxX + 0.03;
          else if (minPen === penTop) this.carZ = c.minZ - 0.03;
          else this.carZ = c.maxZ + 0.03;

          const impactSpeed = Math.abs(this.carSpeed);
          if (impactSpeed > 4.2) {
            const dmg = Math.min(24, Math.round(8 + impactSpeed * 0.55));
            this.carHealth = Math.max(0, this.carHealth - dmg);
            this.screenShake = Math.min(0.65, 0.28 + impactSpeed * 0.015);
            this.audio.playBump(1.0);
            this.triggerRumble(250, 0.85, 1.0);
            if (this.activeTrip) {
              this.activeTrip.rideComfort = Math.max(10, this.activeTrip.rideComfort - 14);
            }
            this.pushAlert(
              this.carHealth <= 0 ? 'Vehicle Wrecked (Limp Mode)!' : 'Hard Impact!',
              this.carHealth <= 0
                ? 'Body at 0% — use Repair on HUD or limp to Car Wash.'
                : `Hard collision (-${dmg}% body).`,
              'alert',
            );
          }
          this.carSpeed = 0;
          break;
        }
      }

      // AI Traffic Collisions (separate along normal so player never gets trapped + hard stop & heavy damage)
      for (const ag of this.trafficAgents) {
        const ax = ag.axis === 'ns' ? ag.laneCoord : ag.posAlong;
        const az = ag.axis === 'ns' ? ag.posAlong : ag.laneCoord;
        const hitRadius = ag.type === 'bus' ? 3.55 : 3.0;
        const dx = this.carX - ax;
        const dz = this.carZ - az;
        const dist = Math.hypot(dx, dz);
        if (dist < hitRadius) {
          let nx = dist > 0.01 ? dx / dist : prevX - ax;
          let nz = dist > 0.01 ? dz / dist : prevZ - az;
          const nLen = Math.hypot(nx, nz) || 1;
          nx /= nLen;
          nz /= nLen;
          this.carX = THREE.MathUtils.clamp(ax + nx * (hitRadius + 0.08), -WORLD_HALF_SIZE, WORLD_HALF_SIZE);
          this.carZ = THREE.MathUtils.clamp(az + nz * (hitRadius + 0.08), -WORLD_HALF_SIZE, WORLD_HALF_SIZE);

          const relSpeed = Math.abs(this.carSpeed) + (ag.speed > 2 ? ag.speed * 0.4 : 0);
          if (relSpeed > 4.2) {
            const dmg = Math.min(26, Math.round(10 + relSpeed * 0.5));
            this.carHealth = Math.max(0, this.carHealth - dmg);
            this.screenShake = 0.55;
            this.audio.playBump(1.0);
            this.audio.playHorn(ax, az);
            this.triggerRumble(260, 0.85, 1.0);
            if (this.activeTrip) {
              this.activeTrip.rideComfort = Math.max(10, this.activeTrip.rideComfort - 16);
            }
            this.pushAlert(
              this.carHealth <= 0 ? 'Vehicle Wrecked (Limp Mode)!' : 'Traffic Crash!',
              this.carHealth <= 0
                ? 'Body at 0% — use Repair on HUD or limp to Car Wash.'
                : `Hard collision with traffic (-${dmg}% body).`,
              'alert',
            );
          }
          this.carSpeed = 0;
          ag.speed = 0;
          break;
        }
      }

      // Spring suspension & hydraulics physics
      const force = -140 * (this.suspOffset - this.hydraulicsTarget) - 12 * this.suspVelocity;
      this.suspVelocity += force * dt;
      this.suspOffset += this.suspVelocity * dt;

      // Update car transform + wheel spin + steering
      this.playerCarRig.root.position.set(this.carX, 0, this.carZ);
      this.playerCarRig.root.rotation.y = this.carHeading;
      this.playerCarRig.chassisGroup.position.y =
        this.currentBuild.rideHeight + this.suspOffset + Math.sin(this.clock.getElapsedTime() * 14) * 0.002 * this.currentBuild.bassLevel;
      this.playerCarRig.chassisGroup.rotation.z = steerIn * Math.min(1, Math.abs(this.carSpeed) / 18) * 0.04;
      this.playerCarRig.chassisGroup.rotation.x = -throttleIn * 0.02 + brakeIn * 0.025;

      for (const piv of this.playerCarRig.frontWheelSteerPivots) {
        piv.rotation.y = this.steerAngle;
      }
      const wheelRotDelta = (-this.carSpeed / (this.playerCarRig.wheelRadius || 0.34)) * dt;
      for (const w of this.playerCarRig.wheels) {
        w.rotation.x += wheelRotDelta;
      }

      driftAmount = (handbrake && Math.abs(this.carSpeed) > 9) || (Math.abs(steerIn) > 0.7 && Math.abs(this.carSpeed) > 22) ? 0.9 : 0;

      // Check real-life situations (speed humps, robots, car wash, roadblock)
      this.checkDrivingSituations(dt);
    } else {
      // WALK & RUN ON FOOT OUTSIDE VEHICLE (turn with Left/Right without camera feedback spin)
      const keyMoveZ = (held('forward') ? 1 : 0) - (held('backward') ? 1 : 0);
      const keyTurn = (held('left') ? 1 : 0) - (held('right') ? 1 : 0);
      const moveZ = THREE.MathUtils.clamp(
        keyMoveZ + (gp.throttle - gp.brake) + (this.touchInput.throttle - this.touchInput.brake),
        -1,
        1,
      );
      const turnIn = THREE.MathUtils.clamp(keyTurn + gp.steer + this.touchInput.steer, -1, 1);
      const sprinting = held('sprint') || gp.sprint || this.touchInput.sprint;
      const turning = Math.abs(turnIn) > 0.08;
      const moving = Math.abs(moveZ) > 0.08;

      if (turning) {
        this.walkHeading += turnIn * 2.5 * dt;
      }

      this.posture = sprinting && moving ? 'running' : 'walking';
      if (moving) {
        const moveSpeed = sprinting ? 10.5 : 5.2;
        const stepZ = moveZ * moveSpeed * dt;
        const dx = -Math.sin(this.walkHeading) * stepZ;
        const dz = -Math.cos(this.walkHeading) * stepZ;
        const candX = THREE.MathUtils.clamp(this.walkX + dx, -WORLD_HALF_SIZE, WORLD_HALF_SIZE);
        const candZ = THREE.MathUtils.clamp(this.walkZ + dz, -WORLD_HALF_SIZE, WORLD_HALF_SIZE);

        const blockedX = this.colliders.some(
          (c) => candX > c.minX && candX < c.maxX && this.walkZ > c.minZ && this.walkZ < c.maxZ,
        );
        if (!blockedX) this.walkX = candX;

        const blockedZ = this.colliders.some(
          (c) => this.walkX > c.minX && this.walkX < c.maxX && candZ > c.minZ && candZ < c.maxZ,
        );
        if (!blockedZ) this.walkZ = candZ;

        this.walkAnimPhase += dt * (sprinting ? 14 : 8.5);
        this.footstepTimer -= dt;
        if (this.footstepTimer <= 0) {
          this.audio.playFootstep(sprinting);
          this.footstepTimer = sprinting ? 0.28 : 0.44;
        }
      } else {
        this.walkAnimPhase = 0;
      }

      const swing = moving ? Math.sin(this.walkAnimPhase) * (sprinting ? 0.78 : 0.48) : 0;
      this.driverRig.root.position.set(this.walkX, 0, this.walkZ);
      this.driverRig.root.rotation.y = this.walkHeading;
      this.driverRig.leftLeg.rotation.x = swing;
      this.driverRig.rightLeg.rotation.x = -swing;
      this.driverRig.leftArm.rotation.x = -swing * 0.85;
      this.driverRig.rightArm.rotation.x = swing * 0.85;

      // On-foot interaction with Car Wash
      if (Math.hypot(this.walkX + 110, this.walkZ + 132) < 9 && this.carHealth < 100) {
        this.carHealth = 100;
        this.audio.playTripChime('pickup');
        this.pushAlert('Car Wash Shine!', 'Your ride is spotless and 100% repaired.', 'info');
      }
    }

    // E-Hailing trip lifecycle update
    this.updateEHailingLoop(dt);

    // Update 3D Spatial Audio Listener & Engine
    const speedKmh = this.posture === 'driving' ? Math.abs(this.carSpeed) * 3.6 : 0;
    const rpm = 900 + (speedKmh / 140) * 5800;
    _vecA.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
    this.audio.updateListenerAndVehicle({
      camX: this.camera.position.x,
      camY: this.camera.position.y,
      camZ: this.camera.position.z,
      fwdX: _vecA.x,
      fwdY: _vecA.y,
      fwdZ: _vecA.z,
      isDriving: this.posture === 'driving',
      speedKmh,
      rpm,
      driftAmount,
    });
  }

  private checkDrivingSituations(dt: number): void {
    this.speedHumpCooldown = Math.max(0, this.speedHumpCooldown - dt);
    this.redLightCooldown = Math.max(0, this.redLightCooldown - dt);
    this.roadblockClearedCooldown = Math.max(0, this.roadblockClearedCooldown - dt);

    const speedKmh = Math.abs(this.carSpeed) * 3.6;

    // 1. Speed Humps
    if (this.speedHumpCooldown <= 0) {
      for (const h of SPEED_HUMPS) {
        if (Math.hypot(this.carX - h.x, this.carZ - h.z) < 3.4) {
          this.speedHumpCooldown = 3.0;
          if (speedKmh > 38) {
            this.suspVelocity += 3.2;
            this.screenShake = 0.28;
            this.audio.playBump(0.75);
            this.triggerRumble(160, 0.55, 0.75);
            if (this.activeTrip) {
              this.activeTrip.rideComfort = Math.max(20, this.activeTrip.rideComfort - 8);
            }
            this.pushAlert('Speed Hump Scrape!', `Hit ${h.label} too fast — raise air-ride or slow down!`, 'warning');
          } else {
            this.suspVelocity += 1.1;
            this.triggerRumble(70, 0.2, 0.3);
          }
          break;
        }
      }
    }

    // 2. Red Traffic Robot check
    if (this.redLightCooldown <= 0 && speedKmh > 34) {
      for (const tl of this.trafficLightVisuals) {
        if (tl.state === 'red' && Math.hypot(this.carX - tl.x, this.carZ - tl.z) < 8.5) {
          this.redLightCooldown = 6.0;
          this.triggerRumble(180, 0.5, 0.6);
          if (this.activeTrip) {
            this.activeTrip.rideComfort = Math.max(15, this.activeTrip.rideComfort - 12);
          }
          this.pushAlert('Red Robot Violation!', 'Slow down for red traffic robots to keep 5-star ratings.', 'alert');
          break;
        }
      }
    }

    // 3. Metro Roadblock check at N4 Gate (x ~ 0, z ~ 22)
    if (this.roadblockClearedCooldown <= 0 && Math.hypot(this.carX, this.carZ - 22) < 9.5) {
      this.roadblockClearedCooldown = 14.0;
      if (speedKmh <= 45) {
        this.callbacks.onSituationCleared('Metro Roadblock Cleared', 35);
        this.pushAlert('Metro Check Passed', 'Clean papers & stance! +R35 courtesy bonus.', 'info');
      } else {
        this.pushAlert('Metro Roadblock Speeding!', 'Blew past N4 Metro checkpoint over 45 km/h!', 'alert');
        this.triggerRumble(220, 0.8, 0.9);
      }
    }

    // 4. Car Wash Drive-Through at Mamelodi Crossing
    if (Math.hypot(this.carX + 110, this.carZ + 132) < 6 && this.carHealth < 99) {
      this.carHealth = 100;
      this.audio.playTripChime('pickup');
      this.pushAlert('Kasi Car Wash Complete', 'Body & chassis restored to 100%.', 'info');
    }

    if (this.alertTimer > 0) {
      this.alertTimer -= dt;
      if (this.alertTimer <= 0) this.activeAlert = null;
    }
  }

  private pushAlert(title: string, detail: string, severity: TrafficSituationAlert['severity']): void {
    this.activeAlert = { id: String(Date.now()), title, detail, severity };
    this.alertTimer = 4.2;
  }

  private updateEHailingLoop(dt: number): void {
    if (!this.activeTrip && !this.offeredTrip) {
      this.tripOfferCooldown -= dt;
      if (this.tripOfferCooldown <= 0) {
        // Generate an authentic Mamelodi <-> Pretoria East trip offer
        const pIdx = Math.floor(Math.random() * LANDMARKS.length);
        let dIdx = Math.floor(Math.random() * LANDMARKS.length);
        if (dIdx === pIdx) dIdx = (pIdx + 3) % LANDMARKS.length;
        const pickup = LANDMARKS[pIdx];
        const dropoff = LANDMARKS[dIdx];
        const dist = Math.hypot(dropoff.x - pickup.x, dropoff.z - pickup.z);
        const cfg = DIFFICULTY_CONFIG[this.difficulty];
        const vehSpec = getCatalogItemById(this.currentBuild.id);
        const baseFare = Math.round((55 + dist * 0.36) * cfg.fareMultiplier * vehSpec.fareBonusMultiplier);
        const patienceMax = Math.round((dist / 9.5 + 38) * cfg.timerScale);

        this.offeredTrip = {
          id: `trip_${Date.now()}`,
          passengerName: PASSENGER_NAMES[Math.floor(Math.random() * PASSENGER_NAMES.length)],
          pickupId: pickup.id,
          dropoffId: dropoff.id,
          pickupName: pickup.name,
          dropoffName: dropoff.name,
          distanceMeters: Math.round(dist * 3.2),
          baseFare,
          tipBonus: Math.round(baseFare * 0.35),
          patienceMax,
          patienceRemaining: patienceMax,
          rideComfort: 100,
          status: 'offered',
          situationHint:
            pickup.district !== dropoff.district
              ? 'Cross-corridor run via Solomon Mahlangu Dr (M10)'
              : 'Local street run — watch speed humps & taxis',
        };
        this.audio.playTripChime('pickup');
      }
    }

    if (!this.activeTrip) return;

    this.activeTrip.patienceRemaining = Math.max(0, this.activeTrip.patienceRemaining - dt);
    if (this.activeTrip.patienceRemaining <= 0 && !this.activeTrip.isOvertime) {
      this.activeTrip.isOvertime = true;
      this.audio.playTripChime('alert');
      this.pushAlert(
        'Trip Overtime!',
        'Countdown expired — complete for base fare (tip lost) or Cancel Ride.',
        'warning',
      );
    }

    if (this.activeTrip.status === 'pickup') {
      const pickup = LANDMARKS.find((l) => l.id === this.activeTrip!.pickupId)!;
      const dist = Math.hypot(this.carX - pickup.x, this.carZ - pickup.z);
      if (dist < 10 && Math.abs(this.carSpeed) < 5.5 && this.posture === 'driving') {
        this.activeTrip.status = 'enroute';
        this.pickupRing.visible = false;
        this.passengerRig.root.visible = false;
        const dropoff = LANDMARKS.find((l) => l.id === this.activeTrip!.dropoffId)!;
        this.dropoffRing.position.set(dropoff.x, 0.08, dropoff.z);
        this.dropoffRing.visible = true;
        this.waypointTarget = { x: dropoff.x, z: dropoff.z, label: `Dropoff: ${dropoff.name}` };
        this.audio.playTripChime('pickup');
        this.pushAlert('Passenger Boarded!', `${this.activeTrip.passengerName} is in — head to ${dropoff.name}.`, 'info');
      }
    } else if (this.activeTrip.status === 'enroute') {
      const dropoff = LANDMARKS.find((l) => l.id === this.activeTrip!.dropoffId)!;
      const dist = Math.hypot(this.carX - dropoff.x, this.carZ - dropoff.z);
      if (dist < 11 && Math.abs(this.carSpeed) < 6 && this.posture === 'driving') {
        const timeRatio = this.activeTrip.patienceRemaining / Math.max(1, this.activeTrip.patienceMax);
        const comfortRatio = this.activeTrip.rideComfort / 100;
        const rating = this.activeTrip.isOvertime
          ? Number((3.1 + comfortRatio * 0.65).toFixed(2))
          : Number((3.6 + timeRatio * 0.7 + comfortRatio * 0.7).toFixed(2));
        const earned = this.activeTrip.isOvertime
          ? Math.round(this.activeTrip.baseFare * 0.85)
          : this.activeTrip.baseFare +
            (timeRatio > 0.35 ? this.activeTrip.tipBonus : Math.round(this.activeTrip.tipBonus * 0.3));
        const scoreGain = Math.round(earned * 8 + rating * 150);
        this.activeScore += scoreGain;

        const completedTrip = { ...this.activeTrip, status: 'completed' as const };
        this.activeTrip = null;
        this.dropoffRing.visible = false;
        this.waypointTarget = null;
        this.tripOfferCooldown = 3.5;

        this.audio.playTripChime('complete');
        this.triggerRumble(180, 0.35, 0.55);
        this.callbacks.onTripCompleted(
          completedTrip,
          earned,
          Math.min(5, rating),
          scoreGain,
          this.activeScore,
        );
      }
    }
  }

  private updateCamera(dt: number): void {
    if (this.cameraPreset === 'street_view' && this.streetViewTarget) {
      this.streetViewAngle += dt * 0.14;
      const lx = this.streetViewTarget.x;
      const lz = this.streetViewTarget.z;
      _camDesired.set(lx, 2.8, lz);
      _camLookDesired.set(
        lx + Math.cos(this.streetViewAngle) * 18,
        2.2,
        lz + Math.sin(this.streetViewAngle) * 18,
      );
      this.camera.position.lerp(_camDesired, 1 - Math.exp(-5 * dt));
      this.camera.lookAt(_camLookDesired);
      this.waypointArrow.visible = false;
      return;
    }

    const focusX = this.posture === 'driving' ? this.carX : this.walkX;
    const focusZ = this.posture === 'driving' ? this.carZ : this.walkZ;
    const heading = this.posture === 'driving' ? this.carHeading : this.walkHeading;

    if (this.paused || this.cameraPreset === 'orbit') {
      const dist = this.paused ? 7.2 : 8.5;
      _camDesired.set(
        focusX + Math.sin(this.orbitYaw) * dist * Math.cos(this.orbitPitch),
        1.5 + Math.sin(this.orbitPitch) * dist,
        focusZ + Math.cos(this.orbitYaw) * dist * Math.cos(this.orbitPitch),
      );
      _camLookDesired.set(focusX, 1.0, focusZ);
    } else if (this.posture !== 'driving') {
      _camDesired.set(
        focusX + Math.sin(heading) * 4.5,
        2.3,
        focusZ + Math.cos(heading) * 4.5,
      );
      _camLookDesired.set(focusX, 1.35, focusZ);
    } else if (this.cameraPreset === 'hood') {
      _camDesired.set(
        focusX - Math.sin(heading) * 0.4,
        1.48,
        focusZ - Math.cos(heading) * 0.4,
      );
      _camLookDesired.set(
        focusX - Math.sin(heading) * 16,
        1.25,
        focusZ - Math.cos(heading) * 16,
      );
    } else if (this.cameraPreset === 'low_stance') {
      _camDesired.set(
        focusX + Math.sin(heading - 0.35) * 6.2,
        1.15,
        focusZ + Math.cos(heading - 0.35) * 6.2,
      );
      _camLookDesired.set(focusX, 0.72, focusZ);
    } else {
      // Dynamic chase cam
      const speedExtra = Math.min(2.2, Math.abs(this.carSpeed) * 0.06);
      _camDesired.set(
        focusX + Math.sin(heading) * (7.2 + speedExtra),
        2.85 + speedExtra * 0.2,
        focusZ + Math.cos(heading) * (7.2 + speedExtra),
      );
      _camLookDesired.set(
        focusX - Math.sin(heading) * 5,
        1.05,
        focusZ - Math.cos(heading) * 5,
      );
    }

    const damp = 1 - Math.exp(-8.5 * dt);
    this.camera.position.lerp(_camDesired, damp);

    if (this.screenShake > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.screenShake;
      this.camera.position.y += (Math.random() - 0.5) * this.screenShake * 0.6;
      this.screenShake = Math.max(0, this.screenShake - dt * 1.8);
    }

    this.camera.lookAt(_camLookDesired);

    // Floating GPS waypoint arrow
    if (this.waypointTarget && !this.paused) {
      this.waypointArrow.visible = true;
      this.waypointArrow.position.set(focusX, 2.75, focusZ);
      this.waypointArrow.lookAt(this.waypointTarget.x, 2.75, this.waypointTarget.z);
    } else {
      this.waypointArrow.visible = false;
    }
  }

  private emitHud(): void {
    const px = this.posture === 'driving' ? this.carX : this.walkX;
    const pz = this.posture === 'driving' ? this.carZ : this.walkZ;
    const speedKmh = this.posture === 'driving' ? Math.round(Math.abs(this.carSpeed) * 3.6) : 0;
    const gear =
      this.carSpeed < -0.5
        ? 'R'
        : speedKmh < 3
          ? 'N'
          : speedKmh < 28
            ? '1'
            : speedKmh < 55
              ? '2'
              : speedKmh < 88
                ? '3'
                : speedKmh < 118
                  ? '4'
                  : '5';

    let nearestLm = LANDMARKS[0];
    let nearestDist = Infinity;
    for (const lm of LANDMARKS) {
      const d = Math.hypot(px - lm.x, pz - lm.z);
      if (d < nearestDist) {
        nearestDist = d;
        nearestLm = lm;
      }
    }

    let currentStreet = nearestLm.street;
    for (const seg of ROAD_NETWORK) {
      const dist = seg.orientation === 'ns' ? Math.abs(px - seg.coord) : Math.abs(pz - seg.coord);
      if (dist < seg.width * 0.7) {
        currentStreet = seg.name;
        break;
      }
    }

    const hrs = Math.floor(this.timeOfDayHours);
    const mins = Math.floor((this.timeOfDayHours - hrs) * 60);
    const timeLabel = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;

    let nearInteractable: string | null = null;
    if (this.nearestRankName) nearInteractable = `${this.nearestRankName} · Press Hoot (E) for Crew Bonus`;
    else if (Math.hypot(px + 110, pz + 132) < 12) nearInteractable = 'Mamelodi Crossing Car Wash';
    else if (Math.hypot(px - 200, pz + 160) < 18) nearInteractable = 'Tsamaya Shisanyama Stance Spot';

    this.callbacks.onHudUpdate({
      speedKmh,
      rpm: this.posture === 'driving' ? Math.round(850 + (speedKmh / 140) * 5900) : 0,
      gear,
      posture: this.posture,
      nearCar: Math.hypot(this.walkX - this.carX, this.walkZ - this.carZ) < 5.2,
      nearInteractable,
      timeOfDayHours: this.timeOfDayHours,
      timeLabel,
      carHealth: Math.round(this.carHealth),
      playerX: px,
      playerZ: pz,
      playerHeading: this.posture === 'driving' ? this.carHeading : this.walkHeading,
      currentStreet,
      currentLandmark: nearestDist < 55 ? nearestLm.name : `${nearestLm.district} Approach`,
      cameraPreset: this.cameraPreset,
      hydraulicsHeight: this.hydraulicsTarget,
      headlightsOn: this.headlightsOn,
      gamepadConnected: this.gamepadConnected,
      activeTrip: this.activeTrip ? { ...this.activeTrip } : null,
      offeredTrip: this.offeredTrip ? { ...this.offeredTrip } : null,
      waypointTarget: this.waypointTarget ? { ...this.waypointTarget } : null,
      trafficAlert: this.activeAlert ? { ...this.activeAlert } : null,
      trafficPositions: this.trafficAgents.map((a) => ({
        x: a.axis === 'ns' ? a.laneCoord : a.posAlong,
        z: a.axis === 'ns' ? a.posAlong : a.laneCoord,
        type: a.type,
      })),
      activeRankName: this.nearestRankName,
      pedestrianCount: this.walkingPedestrians.length + this.idleActors.length,
      trafficCount: this.trafficAgents.length,
      activeScore: this.activeScore,
      sessionDistanceKm: Number((this.sessionDistanceMeters / 1000).toFixed(2)),
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    this.renderer.domElement.removeEventListener('pointermove', this.onPointerMove);
    this.playerCarRig?.dispose();
    this.disposeObjectTree(this.scene);
    if (this.scene.environment instanceof THREE.Texture) {
      this.scene.environment.dispose();
    }
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
