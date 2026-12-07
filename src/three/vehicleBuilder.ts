import * as THREE from 'three';
import { BusSize, LiverySkinId, VehicleBuild, VehicleChassis } from '../types/game';
import {
  createContactShadowTexture,
  createLicensePlateTexture,
  getOrCreateGrilleTextures,
  getOrCreateVehicleSkinMaps,
} from './proceduralTextures';

export interface PlayerCarRig {
  root: THREE.Group;
  chassisGroup: THREE.Group;
  wheels: THREE.Group[];
  frontWheelSteerPivots: THREE.Group[];
  underglowMesh: THREE.Mesh;
  headlightSpots: THREE.SpotLight[];
  headlightBulbs: THREE.Mesh[];
  taillightMeshes: THREE.Mesh[];
  shadowPlane: THREE.Mesh;
  wheelRadius: number;
  dispose: () => void;
}

export interface CharacterRig {
  root: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  torso: THREE.Mesh;
}

interface GreenhouseSpec {
  beltY: number;
  frontCowlZ: number;
  frontCowlY: number;
  rearSillZ: number;
  rearSillY: number;
  roofFrontZ: number;
  roofRearZ: number;
  roofBotY: number;
  beltHalfW: number;
  roofHalfW: number;
  bPillarZs: number[];
  seatRows: number;
  hasRearWiper: boolean;
}

interface HullDimensions {
  bodyLen: number;
  bodyW: number;
  bodyH: number;
  wheelbase: number;
  wheelRadius: number;
  glassLen: number;
  glassZ: number;
  glassY: number;
  glassH: number;
  roofTopY: number;
  grilleY: number;
  headlightY: number;
  taillightY: number;
  greenhouse: GreenhouseSpec;
}

function getHullDimensions(chassis: VehicleChassis, busSize: BusSize = 'mini'): HullDimensions {
  if (chassis === 'bus') {
    if (busSize === 'full') {
      return {
        bodyLen: 7.8,
        bodyW: 2.24,
        bodyH: 2.05,
        wheelbase: 4.5,
        wheelRadius: 0.4,
        glassLen: 6.9,
        glassZ: 0.05,
        glassY: 1.72,
        glassH: 0.66,
        roofTopY: 2.42,
        grilleY: 0.72,
        headlightY: 0.74,
        taillightY: 0.85,
        greenhouse: {
          beltY: 1.13,
          frontCowlZ: -3.72,
          frontCowlY: 1.12,
          rearSillZ: 3.74,
          rearSillY: 1.14,
          roofFrontZ: -3.44,
          roofRearZ: 3.66,
          roofBotY: 2.22,
          beltHalfW: 1.09,
          roofHalfW: 1.0,
          bPillarZs: [-1.95, -0.95, 0.05, 1.05, 2.05, 2.95],
          seatRows: 6,
          hasRearWiper: true,
        },
      };
    }
    if (busSize === 'micro') {
      return {
        bodyLen: 4.6,
        bodyW: 1.92,
        bodyH: 1.54,
        wheelbase: 2.75,
        wheelRadius: 0.35,
        glassLen: 3.8,
        glassZ: 0.08,
        glassY: 1.38,
        glassH: 0.52,
        roofTopY: 1.88,
        grilleY: 0.66,
        headlightY: 0.68,
        taillightY: 0.74,
        greenhouse: {
          beltY: 1.03,
          frontCowlZ: -2.13,
          frontCowlY: 1.02,
          rearSillZ: 2.15,
          rearSillY: 1.04,
          roofFrontZ: -1.84,
          roofRearZ: 2.06,
          roofBotY: 1.72,
          beltHalfW: 0.93,
          roofHalfW: 0.84,
          bPillarZs: [-0.6, 0.3, 1.2],
          seatRows: 3,
          hasRearWiper: true,
        },
      };
    }
    return {
      bodyLen: 5.4,
      bodyW: 1.98,
      bodyH: 1.66,
      wheelbase: 3.15,
      wheelRadius: 0.36,
      glassLen: 4.55,
      glassZ: 0.08,
      glassY: 1.48,
      glassH: 0.56,
      roofTopY: 2.02,
      grilleY: 0.68,
      headlightY: 0.7,
      taillightY: 0.78,
      greenhouse: {
        beltY: 1.07,
        frontCowlZ: -2.53,
        frontCowlY: 1.06,
        rearSillZ: 2.55,
        rearSillY: 1.08,
        roofFrontZ: -2.23,
        roofRearZ: 2.46,
        roofBotY: 1.84,
        beltHalfW: 0.96,
        roofHalfW: 0.87,
        bPillarZs: [-0.95, 0.0, 0.9, 1.75],
        seatRows: 4,
        hasRearWiper: true,
      },
    };
  }

  if (chassis === 'sedan') {
    return {
      bodyLen: 4.38,
      bodyW: 1.84,
      bodyH: 1.34,
      wheelbase: 2.66,
      wheelRadius: 0.34,
      glassLen: 1.96,
      glassZ: 0.14,
      glassY: 1.07,
      glassH: 0.38,
      roofTopY: 1.36,
      grilleY: 0.56,
      headlightY: 0.6,
      taillightY: 0.68,
      greenhouse: {
        beltY: 0.86,
        frontCowlZ: -0.92,
        frontCowlY: 0.84,
        rearSillZ: 1.32,
        rearSillY: 0.89,
        roofFrontZ: -0.26,
        roofRearZ: 0.76,
        roofBotY: 1.24,
        beltHalfW: 0.89,
        roofHalfW: 0.72,
        bPillarZs: [0.22],
        seatRows: 2,
        hasRearWiper: false,
      },
    };
  }

  if (chassis === 'golf') {
    return {
      bodyLen: 3.88,
      bodyW: 1.78,
      bodyH: 1.38,
      wheelbase: 2.44,
      wheelRadius: 0.34,
      glassLen: 2.1,
      glassZ: 0.32,
      glassY: 1.1,
      glassH: 0.4,
      roofTopY: 1.4,
      grilleY: 0.57,
      headlightY: 0.61,
      taillightY: 0.67,
      greenhouse: {
        beltY: 0.86,
        frontCowlZ: -0.82,
        frontCowlY: 0.85,
        rearSillZ: 1.78,
        rearSillY: 0.86,
        roofFrontZ: -0.2,
        roofRearZ: 1.48,
        roofBotY: 1.27,
        beltHalfW: 0.86,
        roofHalfW: 0.71,
        bPillarZs: [0.35],
        seatRows: 2,
        hasRearWiper: true,
      },
    };
  }

  // hatchback / crossover
  return {
    bodyLen: 3.96,
    bodyW: 1.8,
    bodyH: 1.44,
    wheelbase: 2.46,
    wheelRadius: 0.34,
    glassLen: 2.06,
    glassZ: 0.28,
    glassY: 1.14,
    glassH: 0.41,
    roofTopY: 1.46,
    grilleY: 0.58,
    headlightY: 0.62,
    taillightY: 0.69,
    greenhouse: {
      beltY: 0.9,
      frontCowlZ: -0.88,
      frontCowlY: 0.89,
      rearSillZ: 1.78,
      rearSillY: 0.9,
      roofFrontZ: -0.26,
      roofRearZ: 1.4,
      roofBotY: 1.33,
      beltHalfW: 0.87,
      roofHalfW: 0.72,
      bPillarZs: [0.3],
      seatRows: 2,
      hasRearWiper: true,
    },
  };
}

interface WindowShellGeometries {
  front: THREE.BufferGeometry;
  rear: THREE.BufferGeometry;
  left: THREE.BufferGeometry;
  right: THREE.BufferGeometry;
}

const bodyGeometryCache = new Map<string, THREE.BufferGeometry>();
const roofGeometryCache = new Map<string, THREE.BufferGeometry>();
const windowShellCache = new Map<string, WindowShellGeometries>();

function applyAutomotiveUVs(
  geo: THREE.BufferGeometry,
  bodyLen: number,
  bodyW: number,
  totalH: number,
): THREE.BufferGeometry {
  const nonIndexed = geo.index ? geo.toNonIndexed() : geo;
  nonIndexed.computeVertexNormals();

  const pos = nonIndexed.getAttribute('position') as THREE.BufferAttribute;
  const norm = nonIndexed.getAttribute('normal') as THREE.BufferAttribute;
  const uvs = new Float32Array(pos.count * 2);

  const halfL = bodyLen * 0.5;
  const halfW = bodyW * 0.5;

  for (let i = 0; i < pos.count; i += 3) {
    const nx = (norm.getX(i) + norm.getX(i + 1) + norm.getX(i + 2)) / 3;
    const ny = (norm.getY(i) + norm.getY(i + 1) + norm.getY(i + 2)) / 3;

    for (let k = 0; k < 3; k++) {
      const idx = i + k;
      const vx = pos.getX(idx);
      const vy = pos.getY(idx);
      const vz = pos.getZ(idx);

      const lz = THREE.MathUtils.clamp((vz + halfL) / bodyLen, 0, 1);
      const wx = THREE.MathUtils.clamp((vx + halfW) / bodyW, 0, 1);
      const hy = THREE.MathUtils.clamp((vy - 0.2) / Math.max(0.4, totalH - 0.2), 0, 1);

      let u = 0.5;
      let v = 0.5;

      if (Math.abs(ny) > 0.56) {
        u = 0.03 + lz * 0.94;
        v = 0.54 + wx * 0.42;
      } else if (Math.abs(nx) > 0.48) {
        u = 0.03 + lz * 0.94;
        v = 0.04 + hy * 0.45;
      } else {
        u = lz < 0.5 ? 0.05 : 0.95;
        v = 0.54 + wx * 0.42;
      }

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;
    }
  }

  nonIndexed.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  nonIndexed.userData.shared = true;
  return nonIndexed;
}

function getOrCreateLowerBodyGeometry(
  chassis: VehicleChassis,
  busSize: BusSize = 'mini',
): THREE.BufferGeometry {
  const key = `lower|${chassis}|${chassis === 'bus' ? busSize : 'std'}`;
  const existing = bodyGeometryCache.get(key);
  if (existing) return existing;

  const dims = getHullDimensions(chassis, busSize);
  const gh = dims.greenhouse;
  const halfL = dims.bodyLen * 0.5;
  const bevel = chassis === 'bus' ? 0.075 : 0.065;
  const innerW = Math.max(0.4, dims.bodyW - bevel * 2);

  const shape = new THREE.Shape();

  if (chassis === 'bus') {
    const bottomY = 0.29;
    const noseBumpY = 0.72;

    shape.moveTo(-halfL + 0.14, bottomY);
    shape.lineTo(halfL - 0.12, bottomY);
    shape.quadraticCurveTo(halfL + 0.02, bottomY + 0.08, halfL - 0.02, bottomY + 0.42);
    shape.lineTo(gh.rearSillZ, gh.rearSillY - bevel);
    shape.lineTo(gh.frontCowlZ, gh.frontCowlY - bevel);
    shape.quadraticCurveTo(-halfL - 0.02, noseBumpY, -halfL + 0.02, bottomY + 0.22);
    shape.quadraticCurveTo(-halfL + 0.04, bottomY, -halfL + 0.14, bottomY);
  } else if (chassis === 'sedan') {
    const bottomY = 0.26;
    const hoodY = 0.72;

    shape.moveTo(-halfL + 0.12, bottomY);
    shape.lineTo(halfL - 0.1, bottomY);
    shape.quadraticCurveTo(halfL + 0.04, bottomY + 0.14, halfL - 0.02, 0.54);
    shape.lineTo(halfL - 0.08, 0.82);
    shape.quadraticCurveTo(halfL - 0.12, 0.88, gh.rearSillZ, gh.rearSillY - bevel);
    shape.lineTo(gh.frontCowlZ, gh.frontCowlY - bevel);
    shape.quadraticCurveTo(-1.56, 0.79, -halfL + 0.08, hoodY - 0.04);
    shape.quadraticCurveTo(-halfL - 0.04, 0.52, -halfL + 0.02, bottomY + 0.12);
    shape.lineTo(-halfL + 0.12, bottomY);
  } else if (chassis === 'golf') {
    const bottomY = 0.26;
    const hoodY = 0.73;

    shape.moveTo(-halfL + 0.12, bottomY);
    shape.lineTo(halfL - 0.08, bottomY);
    shape.quadraticCurveTo(halfL + 0.04, 0.45, halfL - 0.05, 0.78);
    shape.lineTo(gh.rearSillZ, gh.rearSillY - bevel);
    shape.lineTo(gh.frontCowlZ, gh.frontCowlY - bevel);
    shape.quadraticCurveTo(-1.42, 0.8, -halfL + 0.06, hoodY - 0.05);
    shape.quadraticCurveTo(-halfL - 0.03, 0.5, -halfL + 0.02, bottomY + 0.12);
    shape.lineTo(-halfL + 0.12, bottomY);
  } else {
    // hatchback / crossover
    const bottomY = 0.28;
    const hoodY = 0.76;

    shape.moveTo(-halfL + 0.12, bottomY);
    shape.lineTo(halfL - 0.1, bottomY);
    shape.quadraticCurveTo(halfL + 0.04, 0.48, halfL - 0.06, 0.84);
    shape.lineTo(gh.rearSillZ, gh.rearSillY - bevel);
    shape.lineTo(gh.frontCowlZ, gh.frontCowlY - bevel);
    shape.quadraticCurveTo(-1.48, 0.83, -halfL + 0.08, hoodY - 0.05);
    shape.quadraticCurveTo(-halfL - 0.03, 0.52, -halfL + 0.02, bottomY + 0.12);
    shape.lineTo(-halfL + 0.12, bottomY);
  }

  const rawGeo = new THREE.ExtrudeGeometry(shape, {
    depth: innerW,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 10,
  });

  rawGeo.translate(0, 0, -innerW * 0.5);
  rawGeo.rotateY(-Math.PI / 2);

  const finalGeo = applyAutomotiveUVs(rawGeo, dims.bodyLen, dims.bodyW, dims.roofTopY);
  if (finalGeo !== rawGeo) rawGeo.dispose();

  bodyGeometryCache.set(key, finalGeo);
  return finalGeo;
}

function getOrCreateRoofCapGeometry(
  chassis: VehicleChassis,
  busSize: BusSize = 'mini',
): THREE.BufferGeometry {
  const key = `roof|${chassis}|${chassis === 'bus' ? busSize : 'std'}`;
  const existing = roofGeometryCache.get(key);
  if (existing) return existing;

  const dims = getHullDimensions(chassis, busSize);
  const gh = dims.greenhouse;
  const bevel = 0.032;
  const roofW = gh.roofHalfW * 2;
  const innerW = Math.max(0.3, roofW - bevel * 2);

  const frontX = gh.roofFrontZ + bevel;
  const rearX = gh.roofRearZ - bevel;
  const botY = gh.roofBotY + bevel;
  const topY = dims.roofTopY - bevel;
  const midX = (frontX + rearX) * 0.5;

  const shape = new THREE.Shape();
  shape.moveTo(frontX, botY);
  shape.lineTo(rearX, botY);
  shape.lineTo(rearX - 0.03, topY);
  shape.quadraticCurveTo(midX, topY + 0.02, frontX + 0.03, topY);
  shape.closePath();

  const rawGeo = new THREE.ExtrudeGeometry(shape, {
    depth: innerW,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 6,
  });

  rawGeo.translate(0, 0, -innerW * 0.5);
  rawGeo.rotateY(-Math.PI / 2);

  const finalGeo = applyAutomotiveUVs(rawGeo, dims.bodyLen, dims.bodyW, dims.roofTopY);
  if (finalGeo !== rawGeo) rawGeo.dispose();

  roofGeometryCache.set(key, finalGeo);
  return finalGeo;
}

function makeQuadGeometry(
  bl: [number, number, number],
  br: [number, number, number],
  tr: [number, number, number],
  tl: [number, number, number],
): THREE.BufferGeometry {
  const positions = new Float32Array([
    bl[0], bl[1], bl[2],
    br[0], br[1], br[2],
    tr[0], tr[1], tr[2],
    bl[0], bl[1], bl[2],
    tr[0], tr[1], tr[2],
    tl[0], tl[1], tl[2],
  ]);
  const uvs = new Float32Array([
    0, 0,
    1, 0,
    1, 1,
    0, 0,
    1, 1,
    0, 1,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  geo.userData.shared = true;
  return geo;
}

function getOrCreateWindowShellGeometries(
  chassis: VehicleChassis,
  busSize: BusSize = 'mini',
): WindowShellGeometries {
  const key = `win|${chassis}|${chassis === 'bus' ? busSize : 'std'}`;
  const existing = windowShellCache.get(key);
  if (existing) return existing;

  const gh = getHullDimensions(chassis, busSize).greenhouse;
  const bw = gh.beltHalfW - 0.025;
  const rw = gh.roofHalfW - 0.025;

  const front = makeQuadGeometry(
    [-bw, gh.frontCowlY, gh.frontCowlZ + 0.015],
    [bw, gh.frontCowlY, gh.frontCowlZ + 0.015],
    [rw, gh.roofBotY + 0.01, gh.roofFrontZ + 0.015],
    [-rw, gh.roofBotY + 0.01, gh.roofFrontZ + 0.015],
  );

  const rear = makeQuadGeometry(
    [bw, gh.rearSillY, gh.rearSillZ - 0.015],
    [-bw, gh.rearSillY, gh.rearSillZ - 0.015],
    [-rw, gh.roofBotY + 0.01, gh.roofRearZ - 0.015],
    [rw, gh.roofBotY + 0.01, gh.roofRearZ - 0.015],
  );

  const left = makeQuadGeometry(
    [-bw, gh.frontCowlY, gh.frontCowlZ + 0.02],
    [-bw, gh.rearSillY, gh.rearSillZ - 0.02],
    [-rw, gh.roofBotY + 0.01, gh.roofRearZ - 0.02],
    [-rw, gh.roofBotY + 0.01, gh.roofFrontZ + 0.02],
  );

  const right = makeQuadGeometry(
    [bw, gh.rearSillY, gh.rearSillZ - 0.02],
    [bw, gh.frontCowlY, gh.frontCowlZ + 0.02],
    [rw, gh.roofBotY + 0.01, gh.roofFrontZ + 0.02],
    [rw, gh.roofBotY + 0.01, gh.roofRearZ - 0.02],
  );

  const bundle: WindowShellGeometries = { front, rear, left, right };
  windowShellCache.set(key, bundle);
  return bundle;
}

// Shared cabin interior, seals, wipers, and reflective mirror assets
const UP_VEC = new THREE.Vector3(0, 1, 0);
const UNIT_BOX_GEO = new THREE.BoxGeometry(1, 1, 1);
UNIT_BOX_GEO.userData.shared = true;
const UNIT_CYL_GEO = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
UNIT_CYL_GEO.userData.shared = true;
const STEERING_RING_GEO = new THREE.TorusGeometry(0.155, 0.022, 8, 18);
STEERING_RING_GEO.userData.shared = true;
const STEERING_BUS_RING_GEO = new THREE.TorusGeometry(0.21, 0.026, 8, 18);
STEERING_BUS_RING_GEO.userData.shared = true;
const MIRROR_FACE_GEO = new THREE.PlaneGeometry(1, 1);
MIRROR_FACE_GEO.userData.shared = true;

const INTERIOR_FLOOR_MAT = new THREE.MeshStandardMaterial({
  color: '#11151d',
  roughness: 0.9,
  metalness: 0.05,
});
INTERIOR_FLOOR_MAT.userData.shared = true;

const INTERIOR_DASH_MAT = new THREE.MeshStandardMaterial({
  color: '#181c24',
  roughness: 0.72,
  metalness: 0.14,
});
INTERIOR_DASH_MAT.userData.shared = true;

const INTERIOR_SEAT_MAT = new THREE.MeshStandardMaterial({
  color: '#2b3240',
  roughness: 0.82,
  metalness: 0.06,
});
INTERIOR_SEAT_MAT.userData.shared = true;

const INTERIOR_HEADREST_MAT = new THREE.MeshStandardMaterial({
  color: '#1f2532',
  roughness: 0.78,
  metalness: 0.08,
});
INTERIOR_HEADREST_MAT.userData.shared = true;

const INTERIOR_GAUGE_MAT = new THREE.MeshStandardMaterial({
  color: '#38bdf8',
  emissive: '#0ea5e9',
  emissiveIntensity: 0.9,
  roughness: 0.25,
});
INTERIOR_GAUGE_MAT.userData.shared = true;

const MIRROR_GLASS_MAT = new THREE.MeshStandardMaterial({
  color: '#e2e8f0',
  metalness: 0.96,
  roughness: 0.04,
});
MIRROR_GLASS_MAT.userData.shared = true;

const SEAL_WIPER_MAT = new THREE.MeshStandardMaterial({
  color: '#0f172a',
  roughness: 0.78,
  metalness: 0.15,
});
SEAL_WIPER_MAT.userData.shared = true;

const TRAFFIC_FRONT_GLASS_MAT = new THREE.MeshPhysicalMaterial({
  color: '#d8eefc',
  roughness: 0.04,
  metalness: 0.14,
  transparent: true,
  opacity: 0.24,
  clearcoat: 1.0,
  clearcoatRoughness: 0.03,
  depthWrite: false,
  side: THREE.DoubleSide,
});
TRAFFIC_FRONT_GLASS_MAT.userData.shared = true;

const TRAFFIC_REAR_SIDE_GLASS_MAT = new THREE.MeshPhysicalMaterial({
  color: '#b8dbf2',
  roughness: 0.06,
  metalness: 0.16,
  transparent: true,
  opacity: 0.3,
  clearcoat: 1.0,
  clearcoatRoughness: 0.04,
  depthWrite: false,
  side: THREE.DoubleSide,
});
TRAFFIC_REAR_SIDE_GLASS_MAT.userData.shared = true;

const _p1 = new THREE.Vector3();
const _p2 = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _dir = new THREE.Vector3();

function createStrutMesh(
  p1: [number, number, number],
  p2: [number, number, number],
  width: number,
  depth: number,
  mat: THREE.Material,
): THREE.Mesh {
  _p1.set(p1[0], p1[1], p1[2]);
  _p2.set(p2[0], p2[1], p2[2]);
  _mid.addVectors(_p1, _p2).multiplyScalar(0.5);
  _dir.subVectors(_p2, _p1);
  const len = _dir.length();
  const mesh = new THREE.Mesh(UNIT_BOX_GEO, mat);
  mesh.position.copy(_mid);
  mesh.scale.set(width, Math.max(0.01, len), depth);
  if (len > 1e-4) {
    _dir.divideScalar(len);
    mesh.quaternion.setFromUnitVectors(UP_VEC, _dir);
  }
  return mesh;
}

function addGreenhouseAndGlass(
  parent: THREE.Group,
  dims: HullDimensions,
  chassis: VehicleChassis,
  busSize: BusSize,
  paintMat: THREE.Material,
  pillarTrimMat: THREE.Material,
  frontGlassMat: THREE.Material,
  sideRearGlassMat: THREE.Material,
): void {
  const gh = dims.greenhouse;
  const isBus = chassis === 'bus';

  // 1. Sculpted Roof Canopy Cap (uses automotive UVs so stripes/skins wrap onto roof!)
  const roofMesh = new THREE.Mesh(getOrCreateRoofCapGeometry(chassis, busSize), paintMat);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  parent.add(roofMesh);

  // 2. Structural A, B, C/D Pillars + Rubber Window Seals
  const bw = gh.beltHalfW - 0.012;
  const rw = gh.roofHalfW - 0.012;
  const pillarW = isBus ? 0.075 : 0.065;
  const bPillarW = isBus ? 0.068 : 0.072;

  for (const side of [-1, 1]) {
    // A-Pillar
    parent.add(
      createStrutMesh(
        [side * bw, gh.frontCowlY - 0.01, gh.frontCowlZ + 0.02],
        [side * rw, gh.roofBotY + 0.02, gh.roofFrontZ + 0.02],
        pillarW,
        pillarW * 1.15,
        paintMat,
      ),
    );
    // C/D-Pillar
    parent.add(
      createStrutMesh(
        [side * bw, gh.rearSillY - 0.01, gh.rearSillZ - 0.02],
        [side * rw, gh.roofBotY + 0.02, gh.roofRearZ - 0.02],
        pillarW * 1.15,
        pillarW * 1.3,
        paintMat,
      ),
    );
    // B-Pillars & Bus Window Mullions
    for (const bz of gh.bPillarZs) {
      parent.add(
        createStrutMesh(
          [side * (bw - 0.008), gh.beltY - 0.02, bz],
          [side * (rw - 0.008), gh.roofBotY + 0.02, bz],
          0.038,
          bPillarW,
          pillarTrimMat,
        ),
      );
    }
  }

  // Windshield & windscreen perimeter rubber seal strips
  const frontCowlSeal = new THREE.Mesh(UNIT_BOX_GEO, SEAL_WIPER_MAT);
  frontCowlSeal.position.set(0, gh.frontCowlY + 0.008, gh.frontCowlZ + 0.015);
  frontCowlSeal.scale.set(bw * 1.9, 0.024, 0.035);
  parent.add(frontCowlSeal);

  const frontHeaderSeal = new THREE.Mesh(UNIT_BOX_GEO, SEAL_WIPER_MAT);
  frontHeaderSeal.position.set(0, gh.roofBotY + 0.004, gh.roofFrontZ + 0.015);
  frontHeaderSeal.scale.set(rw * 1.92, 0.026, 0.036);
  parent.add(frontHeaderSeal);

  const rearSillSeal = new THREE.Mesh(UNIT_BOX_GEO, SEAL_WIPER_MAT);
  rearSillSeal.position.set(0, gh.rearSillY + 0.008, gh.rearSillZ - 0.015);
  rearSillSeal.scale.set(bw * 1.9, 0.024, 0.035);
  parent.add(rearSillSeal);

  const rearHeaderSeal = new THREE.Mesh(UNIT_BOX_GEO, SEAL_WIPER_MAT);
  rearHeaderSeal.position.set(0, gh.roofBotY + 0.004, gh.roofRearZ - 0.015);
  rearHeaderSeal.scale.set(rw * 1.92, 0.026, 0.036);
  parent.add(rearHeaderSeal);

  // 3. Front Windshield Wipers (twin wipers resting just above cowl)
  const wiperSpan = isBus ? 0.56 : 0.44;
  const frontRun = gh.roofFrontZ - gh.frontCowlZ;
  const frontRise = gh.roofBotY - gh.frontCowlY;
  const frontTilt = Math.atan2(frontRun, frontRise);

  for (const wx of [-bw * 0.34, bw * 0.24]) {
    const wiper = new THREE.Mesh(UNIT_BOX_GEO, SEAL_WIPER_MAT);
    wiper.position.set(wx, gh.frontCowlY + 0.045, gh.frontCowlZ + 0.01);
    wiper.rotation.set(frontTilt, 0, 0.14);
    wiper.scale.set(wiperSpan, 0.018, 0.018);
    parent.add(wiper);
  }

  // Optional rear windscreen wiper on hatchbacks, golfs, and buses
  if (gh.hasRearWiper) {
    const rearWiper = new THREE.Mesh(UNIT_BOX_GEO, SEAL_WIPER_MAT);
    rearWiper.position.set(-0.08, gh.rearSillY + 0.048, gh.rearSillZ - 0.01);
    rearWiper.rotation.set(0, 0, -0.1);
    rearWiper.scale.set(isBus ? 0.44 : 0.34, 0.016, 0.016);
    parent.add(rearWiper);
  }

  // 4. Clear Glass Windshield, Rear Windscreen & Side Windows
  const shells = getOrCreateWindowShellGeometries(chassis, busSize);

  const frontGlass = new THREE.Mesh(shells.front, frontGlassMat);
  frontGlass.renderOrder = 2;
  frontGlass.castShadow = false;
  parent.add(frontGlass);

  const rearGlass = new THREE.Mesh(shells.rear, sideRearGlassMat);
  rearGlass.renderOrder = 2;
  rearGlass.castShadow = false;
  parent.add(rearGlass);

  const leftGlass = new THREE.Mesh(shells.left, sideRearGlassMat);
  leftGlass.renderOrder = 2;
  leftGlass.castShadow = false;
  parent.add(leftGlass);

  const rightGlass = new THREE.Mesh(shells.right, sideRearGlassMat);
  rightGlass.renderOrder = 2;
  rightGlass.castShadow = false;
  parent.add(rightGlass);
}

function addSeatModule(
  parent: THREE.Group,
  x: number,
  yFloor: number,
  z: number,
  width: number,
  heightScale = 1,
): void {
  const seatGroup = new THREE.Group();
  seatGroup.position.set(x, yFloor, z);

  // Base cushion
  const cushion = new THREE.Mesh(UNIT_BOX_GEO, INTERIOR_SEAT_MAT);
  cushion.position.set(0, 0.09, 0);
  cushion.scale.set(width, 0.12, 0.42);
  seatGroup.add(cushion);

  // Slightly reclined backrest
  const backrest = new THREE.Mesh(UNIT_BOX_GEO, INTERIOR_SEAT_MAT);
  backrest.position.set(0, 0.28 * heightScale + 0.06, 0.16);
  backrest.rotation.x = 0.14;
  backrest.scale.set(width * 0.94, 0.44 * heightScale, 0.11);
  seatGroup.add(backrest);

  // Contrasting headrest visible cleanly through front & rear windshields
  const headrest = new THREE.Mesh(UNIT_BOX_GEO, INTERIOR_HEADREST_MAT);
  headrest.position.set(0, 0.54 * heightScale + 0.06, 0.2);
  headrest.rotation.x = 0.08;
  headrest.scale.set(width * 0.56, 0.16, 0.09);
  seatGroup.add(headrest);

  parent.add(seatGroup);
}

function addCabinInterior(
  parent: THREE.Group,
  dims: HullDimensions,
  chassis: VehicleChassis,
): void {
  const gh = dims.greenhouse;
  const isBus = chassis === 'bus';
  const isSedan = chassis === 'sedan';
  const cabinW = gh.beltHalfW * 1.72;
  const floorY = isBus ? 0.62 : 0.48;

  // 1. Dark cabin floor & rear bulkhead/shelf so glass never shows empty ground underneath
  const cabinLen = Math.max(1.2, gh.rearSillZ - gh.frontCowlZ - 0.12);
  const cabinCenterZ = (gh.frontCowlZ + gh.rearSillZ) * 0.5;
  const floorMesh = new THREE.Mesh(UNIT_BOX_GEO, INTERIOR_FLOOR_MAT);
  floorMesh.position.set(0, floorY - 0.03, cabinCenterZ);
  floorMesh.scale.set(cabinW, 0.06, cabinLen);
  parent.add(floorMesh);

  if (isSedan) {
    const parcelShelf = new THREE.Mesh(UNIT_BOX_GEO, INTERIOR_FLOOR_MAT);
    parcelShelf.position.set(0, gh.rearSillY - 0.08, gh.rearSillZ - 0.26);
    parcelShelf.scale.set(cabinW * 0.96, 0.05, 0.46);
    parent.add(parcelShelf);
  }

  // 2. Sculpted Dashboard & Right-Hand-Drive (+X) Instrument Cluster + Steering Wheel
  const dashZ = gh.frontCowlZ + (isBus ? 0.22 : 0.26);
  const dashY = gh.frontCowlY - 0.09;

  const dashMain = new THREE.Mesh(UNIT_BOX_GEO, INTERIOR_DASH_MAT);
  dashMain.position.set(0, dashY, dashZ);
  dashMain.scale.set(cabinW * 0.96, isBus ? 0.24 : 0.2, 0.34);
  parent.add(dashMain);

  const driverX = isBus ? gh.beltHalfW * 0.48 : gh.beltHalfW * 0.43;

  // Instrument binnacle hood & backlit cluster
  const binnacle = new THREE.Mesh(UNIT_BOX_GEO, INTERIOR_DASH_MAT);
  binnacle.position.set(driverX, dashY + 0.12, dashZ + 0.02);
  binnacle.scale.set(0.36, 0.1, 0.18);
  parent.add(binnacle);

  const gaugeScreen = new THREE.Mesh(UNIT_BOX_GEO, INTERIOR_GAUGE_MAT);
  gaugeScreen.position.set(driverX, dashY + 0.12, dashZ + 0.1);
  gaugeScreen.scale.set(0.28, 0.065, 0.02);
  parent.add(gaugeScreen);

  // Center infotainment / console screen
  const centerDisplay = new THREE.Mesh(UNIT_BOX_GEO, INTERIOR_GAUGE_MAT);
  centerDisplay.position.set(0, dashY + 0.1, dashZ + 0.15);
  centerDisplay.scale.set(0.2, 0.09, 0.02);
  parent.add(centerDisplay);

  // Steering column + steering wheel tilted toward RHD driver
  const colPitch = isBus ? 0.85 : 0.42;
  const wheelY = dashY + (isBus ? 0.12 : 0.08);
  const wheelZ = dashZ + (isBus ? 0.22 : 0.25);

  const column = new THREE.Mesh(UNIT_CYL_GEO, SEAL_WIPER_MAT);
  column.position.set(driverX, wheelY - 0.04, wheelZ - 0.09);
  column.rotation.x = Math.PI / 2 - colPitch;
  column.scale.set(0.055, 0.22, 0.055);
  parent.add(column);

  const steeringWheel = new THREE.Mesh(
    isBus ? STEERING_BUS_RING_GEO : STEERING_RING_GEO,
    SEAL_WIPER_MAT,
  );
  steeringWheel.position.set(driverX, wheelY, wheelZ);
  steeringWheel.rotation.x = -colPitch;
  parent.add(steeringWheel);

  // 3. Interior Rear-View Mirror (mounted inside upper front windshield header)
  const mirrorY = gh.roofBotY - 0.07;
  const mirrorZ = gh.roofFrontZ + 0.14;

  const mirrorStalk = new THREE.Mesh(UNIT_BOX_GEO, SEAL_WIPER_MAT);
  mirrorStalk.position.set(0, gh.roofBotY - 0.03, mirrorZ - 0.01);
  mirrorStalk.scale.set(0.026, 0.075, 0.03);
  parent.add(mirrorStalk);

  const intMirrorW = isBus ? 0.28 : 0.22;
  const intMirrorH = isBus ? 0.068 : 0.052;
  const intMirrorBody = new THREE.Mesh(UNIT_BOX_GEO, SEAL_WIPER_MAT);
  intMirrorBody.position.set(0, mirrorY, mirrorZ);
  intMirrorBody.rotation.y = -0.1; // subtle tilt toward RHD driver
  intMirrorBody.scale.set(intMirrorW, intMirrorH, 0.028);
  parent.add(intMirrorBody);

  const intMirrorGlass = new THREE.Mesh(MIRROR_FACE_GEO, MIRROR_GLASS_MAT);
  intMirrorGlass.position.set(0, mirrorY, mirrorZ + 0.016);
  intMirrorGlass.rotation.y = -0.1;
  intMirrorGlass.scale.set(intMirrorW * 0.88, intMirrorH * 0.8, 1);
  parent.add(intMirrorGlass);

  // 4. Cabin Seats
  if (isBus) {
    // Bus driver seat behind steering wheel
    addSeatModule(parent, driverX, floorY, gh.frontCowlZ + 0.62, 0.44, 1.15);

    // Passenger twin bench rows down the aisle, visible through side & rear windows
    const firstRowZ = gh.frontCowlZ + 1.35;
    const lastRowZ = gh.rearSillZ - 0.48;
    const rows = Math.max(2, gh.seatRows);
    const aisleX = gh.beltHalfW * 0.48;

    for (let r = 0; r < rows; r++) {
      const t = rows === 1 ? 0 : r / (rows - 1);
      const rz = THREE.MathUtils.lerp(firstRowZ, lastRowZ, t);
      addSeatModule(parent, -aisleX, floorY, rz, 0.56, 1.08);
      addSeatModule(parent, aisleX, floorY, rz, 0.56, 1.08);
    }
  } else {
    // 2 Front bucket seats
    addSeatModule(parent, -driverX, floorY, 0.06, 0.44, 1.0);
    addSeatModule(parent, driverX, floorY, 0.06, 0.44, 1.0);

    // Rear bench + left/right headrests clearly visible through rear windscreen
    const rearBenchZ = isSedan ? 0.78 : 0.88;
    const benchW = cabinW * 0.84;
    const rearCushion = new THREE.Mesh(UNIT_BOX_GEO, INTERIOR_SEAT_MAT);
    rearCushion.position.set(0, floorY + 0.09, rearBenchZ);
    rearCushion.scale.set(benchW, 0.13, 0.42);
    parent.add(rearCushion);

    const rearBack = new THREE.Mesh(UNIT_BOX_GEO, INTERIOR_SEAT_MAT);
    rearBack.position.set(0, floorY + 0.32, rearBenchZ + 0.16);
    rearBack.rotation.x = 0.16;
    rearBack.scale.set(benchW, 0.42, 0.12);
    parent.add(rearBack);

    for (const hx of [-benchW * 0.3, benchW * 0.3]) {
      const headrest = new THREE.Mesh(UNIT_BOX_GEO, INTERIOR_HEADREST_MAT);
      headrest.position.set(hx, floorY + 0.56, rearBenchZ + 0.21);
      headrest.scale.set(0.22, 0.15, 0.09);
      parent.add(headrest);
    }
  }
}

function addExteriorMirrors(
  parent: THREE.Group,
  dims: HullDimensions,
  chassis: VehicleChassis,
  busSize: BusSize,
  housingMat: THREE.Material,
  armMat: THREE.Material,
): void {
  const gh = dims.greenhouse;
  const isBus = chassis === 'bus';

  for (const side of [-1, 1]) {
    if (isBus) {
      // Extended dual-arm tubular coach mirrors jutting forward & outward from bus A-pillars
      const isFull = busSize === 'full';
      const mountZ = gh.frontCowlZ + 0.12;
      const headZ = gh.frontCowlZ - (isFull ? 0.2 : 0.16);
      const mountX = side * gh.beltHalfW;
      const headX = side * (gh.beltHalfW + (isFull ? 0.22 : 0.18));
      const upperMountY = gh.frontCowlY + (isFull ? 0.46 : 0.38);
      const lowerMountY = gh.frontCowlY + 0.12;
      const headY = (upperMountY + lowerMountY) * 0.5;
      const headH = isFull ? 0.32 : 0.25;
      const headW = isFull ? 0.11 : 0.095;
      const headD = isFull ? 0.085 : 0.075;

      // Upper & lower support arms
      parent.add(
        createStrutMesh(
          [mountX, upperMountY, mountZ],
          [headX, headY + headH * 0.35, headZ],
          0.024,
          0.024,
          armMat,
        ),
      );
      parent.add(
        createStrutMesh(
          [mountX, lowerMountY, mountZ],
          [headX, headY - headH * 0.35, headZ],
          0.024,
          0.024,
          armMat,
        ),
      );

      // Vertical coach mirror housing
      const housing = new THREE.Mesh(UNIT_BOX_GEO, housingMat);
      housing.position.set(headX, headY, headZ);
      housing.rotation.y = side * -0.18;
      housing.scale.set(headW, headH, headD);
      parent.add(housing);

      // Reflective mirror glass on rear (+Z) driver-facing side
      const glass = new THREE.Mesh(MIRROR_FACE_GEO, MIRROR_GLASS_MAT);
      glass.position.set(headX, headY, headZ + headD * 0.52);
      glass.rotation.y = side * -0.18;
      glass.scale.set(headW * 0.8, headH * 0.88, 1);
      parent.add(glass);
    } else {
      // Sculpted aerodynamic car side mirrors with stalk + housing + reflective mirror insert
      const mountX = side * gh.beltHalfW;
      const mountY = gh.frontCowlY + 0.01;
      const mountZ = gh.frontCowlZ + 0.22;
      const headX = side * (gh.beltHalfW + 0.12);
      const headY = mountY + 0.04;
      const headZ = mountZ + 0.02;

      parent.add(
        createStrutMesh(
          [mountX, mountY, mountZ],
          [headX - side * 0.03, headY, headZ],
          0.032,
          0.045,
          armMat,
        ),
      );

      const housing = new THREE.Mesh(UNIT_BOX_GEO, housingMat);
      housing.position.set(headX, headY, headZ);
      housing.rotation.y = side * -0.16;
      housing.scale.set(0.15, 0.088, 0.1);
      parent.add(housing);

      const glass = new THREE.Mesh(MIRROR_FACE_GEO, MIRROR_GLASS_MAT);
      glass.position.set(headX, headY, headZ + 0.052);
      glass.rotation.y = side * -0.16;
      glass.scale.set(0.125, 0.068, 1);
      parent.add(glass);
    }
  }
}

const ARCH_FLARE_GEO_CAR = new THREE.TorusGeometry(0.41, 0.048, 8, 16, Math.PI);
ARCH_FLARE_GEO_CAR.userData.shared = true;
const ARCH_FLARE_GEO_BUS = new THREE.TorusGeometry(0.44, 0.052, 8, 16, Math.PI);
ARCH_FLARE_GEO_BUS.userData.shared = true;

const TIRE_GEO_STD = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 24);
TIRE_GEO_STD.userData.shared = true;
const TIRE_SIDEWALL_GEO = new THREE.TorusGeometry(0.29, 0.032, 8, 22);
TIRE_SIDEWALL_GEO.userData.shared = true;
const BRAKE_ROTOR_GEO = new THREE.CylinderGeometry(0.2, 0.2, 0.028, 18);
BRAKE_ROTOR_GEO.userData.shared = true;
const BRAKE_CALIPER_GEO = new THREE.BoxGeometry(0.065, 0.13, 0.085);
BRAKE_CALIPER_GEO.userData.shared = true;

function buildRimMesh(style: VehicleBuild['rimStyle'], rimColor: string): THREE.Group {
  const g = new THREE.Group();
  const rimMat = new THREE.MeshStandardMaterial({
    color: rimColor,
    metalness: 0.9,
    roughness: 0.18,
  });
  const barrelMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    metalness: 0.92,
    roughness: 0.14,
  });

  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 10, 24), barrelMat);
  lip.rotation.y = Math.PI / 2;
  g.add(lip);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.075, 14), rimMat);
  hub.rotation.z = Math.PI / 2;
  g.add(hub);

  const spokeCount = style === 'bbs_gold' ? 8 : style === 'turbine_black' ? 6 : style === 'deep_dish' ? 5 : 4;
  for (let i = 0; i < spokeCount; i++) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.42, style === 'deep_dish' ? 0.055 : 0.032),
      rimMat,
    );
    spoke.rotation.x = (i / spokeCount) * Math.PI;
    spoke.position.x = style === 'deep_dish' ? -0.025 : 0;
    g.add(spoke);
  }
  return g;
}

function addGrilleAndBrandTrim(
  chassisGroup: THREE.Group,
  dims: HullDimensions,
  brand: string,
  chassis: VehicleChassis,
  maxAnisotropy: number,
  trimMat: THREE.Material,
  chromeMat: THREE.Material,
): void {
  const grilleTex = getOrCreateGrilleTextures(maxAnisotropy);
  const grilleMat = new THREE.MeshStandardMaterial({
    map: grilleTex.map,
    bumpMap: grilleTex.bumpMap,
    bumpScale: 0.015,
    roughness: 0.42,
    metalness: 0.45,
  });

  const frontZ = -dims.bodyLen * 0.5 - 0.01;

  if (brand === 'Fosla' && chassis !== 'bus') {
    const aeroBar = new THREE.Mesh(new THREE.BoxGeometry(dims.bodyW * 0.58, 0.04, 0.04), chromeMat);
    aeroBar.position.set(0, dims.grilleY + 0.04, frontZ - 0.01);
    chassisGroup.add(aeroBar);
  } else if (brand === 'AMG' && chassis !== 'bus') {
    for (const side of [-1, 1]) {
      const kidney = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.05), grilleMat);
      kidney.position.set(side * 0.19, dims.grilleY, frontZ);
      chassisGroup.add(kidney);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.21, 0.03), chromeMat);
      frame.position.set(side * 0.19, dims.grilleY, frontZ + 0.01);
      chassisGroup.add(frame);
    }
  } else {
    const gw = dims.bodyW * (chassis === 'bus' ? 0.66 : 0.52);
    const gh = chassis === 'bus' ? 0.24 : 0.17;
    const grille = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, 0.05), grilleMat);
    grille.position.set(0, dims.grilleY, frontZ);
    chassisGroup.add(grille);

    const bar = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.04, 0.025, 0.06), chromeMat);
    bar.position.set(0, dims.grilleY + gh * 0.44, frontZ - 0.005);
    chassisGroup.add(bar);

    if (chassis === 'golf') {
      const gtiStripe = new THREE.Mesh(
        new THREE.BoxGeometry(gw + 0.04, 0.03, 0.062),
        new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.3 }),
      );
      gtiStripe.position.set(0, dims.grilleY - gh * 0.42, frontZ - 0.006);
      chassisGroup.add(gtiStripe);
    }
  }

  const lowerIntake = new THREE.Mesh(
    new THREE.BoxGeometry(dims.bodyW * 0.64, 0.13, 0.06),
    grilleMat,
  );
  lowerIntake.position.set(0, 0.34, frontZ - 0.01);
  chassisGroup.add(lowerIntake);

  const diffuser = new THREE.Mesh(
    new THREE.BoxGeometry(dims.bodyW * 0.72, 0.12, 0.08),
    trimMat,
  );
  diffuser.position.set(0, 0.29, dims.bodyLen * 0.5 + 0.01);
  chassisGroup.add(diffuser);
}

export function buildPlayerCar(
  build: VehicleBuild,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): PlayerCarRig {
  const root = new THREE.Group();
  const chassisGroup = new THREE.Group();
  root.add(chassisGroup);

  const busSize: BusSize = build.busSize || 'mini';
  const dims = getHullDimensions(build.chassis, busSize);
  const livery: LiverySkinId = build.liverySkin || 'factory_seams';
  const skinMaps = getOrCreateVehicleSkinMaps(
    {
      chassis: build.chassis,
      paintColor: build.paintColor,
      finish: build.finish,
      liverySkin: livery,
    },
    maxAnisotropy,
  );

  const isRough = build.finish === 'matte';
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    map: skinMaps.map,
    bumpMap: skinMaps.bumpMap,
    bumpScale: 0.018,
    roughnessMap: skinMaps.roughnessMap,
    metalness: build.finish === 'metallic' ? 0.72 : build.finish === 'matte' ? 0.16 : 0.42,
    roughness: isRough ? 0.72 : 0.22,
    clearcoat: isRough ? 0.05 : 1.0,
    clearcoatRoughness: 0.09,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: '#111827',
    roughness: 0.68,
    metalness: 0.2,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: 0.15,
    metalness: 0.94,
  });

  // Front windshield is always crystal clear so dashboard, steering wheel, seats & rear-view mirror show cleanly
  const frontGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#d8eefc',
    roughness: 0.04,
    metalness: 0.12,
    transparent: true,
    opacity: THREE.MathUtils.clamp(build.tintOpacity * 0.48, 0.2, 0.32),
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const sideRearOpacity = THREE.MathUtils.clamp(build.tintOpacity, 0.22, 0.85);
  const sideRearGlassMat = new THREE.MeshPhysicalMaterial({
    color: sideRearOpacity > 0.55 ? '#64748b' : '#b8dbf2',
    roughness: 0.05,
    metalness: 0.14,
    transparent: true,
    opacity: sideRearOpacity,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const isBus = build.chassis === 'bus';
  const isGolf = build.chassis === 'golf';
  const isSedan = build.chassis === 'sedan';

  // 1. Hollow-Greenhouse Sculpted Lower Body Hull with Procedural Panel Seams & Livery Skin
  const hullGeo = getOrCreateLowerBodyGeometry(build.chassis, busSize);
  const hullMesh = new THREE.Mesh(hullGeo, paintMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  chassisGroup.add(hullMesh);

  // 2. Cabin Interior (Dashboard, RHD Steering Wheel, Gauge Cluster, Seats & Interior Rear-View Mirror)
  addCabinInterior(chassisGroup, dims, build.chassis);

  // 3. Roof Cap, A/B/C/D Pillars, Rubber Seals, Wipers & Clear Front/Rear/Side Glass
  addGreenhouseAndGlass(
    chassisGroup,
    dims,
    build.chassis,
    busSize,
    paintMat,
    trimMat,
    frontGlassMat,
    sideRearGlassMat,
  );

  // Bus Destination Sign tucked cleanly onto the upper roof brow above the panoramic windshield
  if (isBus) {
    const gh = dims.greenhouse;
    const destSign = new THREE.Mesh(
      new THREE.BoxGeometry(gh.roofHalfW * 1.38, 0.11, 0.05),
      new THREE.MeshStandardMaterial({
        color: '#0f172a',
        emissive: '#f59e0b',
        emissiveIntensity: 0.85,
        roughness: 0.3,
      }),
    );
    destSign.position.set(0, (gh.roofBotY + dims.roofTopY) * 0.5, gh.roofFrontZ - 0.015);
    destSign.rotation.x = -0.1;
    chassisGroup.add(destSign);
  }

  // 4. Exterior Side Mirrors / Extended Dual-Arm Bus Coach Mirrors with Reflective Glass
  addExteriorMirrors(
    chassisGroup,
    dims,
    build.chassis,
    busSize,
    isBus ? trimMat : paintMat,
    trimMat,
  );

  // 5. Front Chin Splitter & Flared Fender Wheel Arches
  const frontLip = new THREE.Mesh(
    new THREE.BoxGeometry(dims.bodyW + 0.06, 0.055, 0.28),
    isGolf ? new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.32 }) : trimMat,
  );
  frontLip.position.set(0, 0.24, -dims.bodyLen * 0.5 - 0.03);
  chassisGroup.add(frontLip);

  const archGeo = isBus ? ARCH_FLARE_GEO_BUS : ARCH_FLARE_GEO_CAR;
  const wheelX = dims.bodyW * 0.5 - 0.01;
  for (const [ax, az] of [
    [-wheelX, -dims.wheelbase * 0.5],
    [wheelX, -dims.wheelbase * 0.5],
    [-wheelX, dims.wheelbase * 0.5],
    [wheelX, dims.wheelbase * 0.5],
  ]) {
    const flare = new THREE.Mesh(archGeo, trimMat);
    flare.rotation.y = Math.PI / 2;
    flare.position.set(ax, dims.wheelRadius + 0.02, az);
    chassisGroup.add(flare);
  }

  // 6. Sculpted Brand Grille, Lower Intake & Rear Diffuser
  addGrilleAndBrandTrim(
    chassisGroup,
    dims,
    build.brand,
    build.chassis,
    maxAnisotropy,
    trimMat,
    chromeMat,
  );

  // 7. Multi-Element LED Headlights + Amber DRL Corners + Taillight Bar
  const headlightBulbs: THREE.Mesh[] = [];
  const headlightSpots: THREE.SpotLight[] = [];
  const amberMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#f59e0b',
    emissiveIntensity: 0.7,
    roughness: 0.2,
  });

  for (const side of [-1, 1]) {
    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#fef9c3',
      emissive: '#fef08a',
      emissiveIntensity: 1.5,
      roughness: 0.08,
    });
    const hlGeo = isGolf
      ? new THREE.CylinderGeometry(0.095, 0.095, 0.06, 16)
      : new THREE.BoxGeometry(0.28, 0.11, 0.06);
    const hl = new THREE.Mesh(hlGeo, bulbMat);
    if (isGolf) hl.rotation.x = Math.PI / 2;
    hl.position.set(side * (dims.bodyW * 0.34), dims.headlightY, -dims.bodyLen * 0.5 - 0.01);
    chassisGroup.add(hl);
    headlightBulbs.push(hl);

    const turnCorner = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.065), amberMat);
    turnCorner.position.set(side * (dims.bodyW * 0.45), dims.headlightY, -dims.bodyLen * 0.5 + 0.02);
    chassisGroup.add(turnCorner);

    if (!isSoftwareGl) {
      const spot = new THREE.SpotLight('#fff7d6', 2.6, 48, Math.PI / 5.5, 0.45, 1.5);
      spot.position.set(side * (dims.bodyW * 0.34), dims.headlightY + 0.02, -dims.bodyLen * 0.5 - 0.1);
      spot.target.position.set(side * 1.1, 0.1, -18);
      chassisGroup.add(spot);
      chassisGroup.add(spot.target);
      headlightSpots.push(spot);
    }
  }

  const taillightMeshes: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const tlMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#dc2626',
      emissiveIntensity: 1.25,
      roughness: 0.18,
    });
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.06), tlMat);
    tl.position.set(side * (dims.bodyW * 0.33), dims.taillightY, dims.bodyLen * 0.5 + 0.01);
    chassisGroup.add(tl);
    taillightMeshes.push(tl);
  }

  // 8. GP License Plates (front & rear)
  const plateTex = createLicensePlateTexture(build.plateText, maxAnisotropy);
  const plateMat = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.35 });
  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.13), plateMat);
  rearPlate.position.set(0, 0.46, dims.bodyLen * 0.5 + 0.045);
  chassisGroup.add(rearPlate);

  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.12), plateMat);
  frontPlate.position.set(0, 0.42, -dims.bodyLen * 0.5 - 0.045);
  frontPlate.rotation.y = Math.PI;
  chassisGroup.add(frontPlate);

  // 9. 3D Door Handles & Dual Chrome Exhaust
  for (const side of [-1, 1]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.18, 12), chromeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(side * 0.46, 0.25, dims.bodyLen * 0.5 + 0.06);
    chassisGroup.add(pipe);

    const handleFront = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.15), chromeMat);
    handleFront.position.set(side * (dims.bodyW * 0.5 + 0.005), isBus ? 0.92 : 0.72, -0.02);
    chassisGroup.add(handleFront);

    if (!isBus) {
      const handleRear = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.15), chromeMat);
      handleRear.position.set(side * (dims.bodyW * 0.5 + 0.005), 0.73, 0.72);
      chassisGroup.add(handleRear);
    }
  }

  // 10. Optional Rear Wing Spoiler & Roof Rack
  if (build.spoiler && !isBus) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(dims.bodyW * 0.88, 0.045, 0.21), trimMat);
    wing.position.set(0, isSedan ? 1.0 : dims.roofTopY + 0.01, dims.bodyLen * 0.5 - 0.2);
    wing.castShadow = true;
    chassisGroup.add(wing);

    for (const side of [-1, 1]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.14, 0.11), trimMat);
      strut.position.set(side * 0.52, isSedan ? 0.92 : dims.roofTopY - 0.06, dims.bodyLen * 0.5 - 0.2);
      chassisGroup.add(strut);
    }
  }

  if (build.roofRack) {
    const rackGroup = new THREE.Group();
    const rackLen = isBus ? dims.bodyLen * 0.52 : 1.02;
    const rackW = dims.greenhouse.roofHalfW * 1.48;
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.055, rackLen), chromeMat);
      rail.position.set(side * (rackW * 0.48), dims.roofTopY + 0.03, dims.glassZ);
      rackGroup.add(rail);
    }
    for (let i = -2; i <= 2; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(rackW, 0.028, 0.045), trimMat);
      bar.position.set(0, dims.roofTopY + 0.05, dims.glassZ + i * (rackLen * 0.2));
      rackGroup.add(bar);
    }
    chassisGroup.add(rackGroup);
  }

  chassisGroup.position.y = build.rideHeight;

  // 11. Four Wheels with Negative Camber, Brake Discs, Painted Calipers & Rim Styles
  const wheels: THREE.Group[] = [];
  const frontWheelSteerPivots: THREE.Group[] = [];
  const tireMat = new THREE.MeshStandardMaterial({ color: '#171717', roughness: 0.85, metalness: 0.05 });
  const rotorMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.88, roughness: 0.28 });
  const caliperColor =
    build.brand === 'AMG' || build.brand === 'BRABUS' || build.brand === 'Fosla'
      ? '#dc2626'
      : '#f59e0b';
  const caliperMat = new THREE.MeshStandardMaterial({ color: caliperColor, roughness: 0.3, metalness: 0.35 });
  const camberRad = THREE.MathUtils.degToRad(build.camber);

  const wheelCoords: Array<{ x: number; z: number; isFront: boolean }> = [
    { x: -dims.bodyW * 0.5 + 0.02, z: -dims.wheelbase * 0.5, isFront: true },
    { x: dims.bodyW * 0.5 - 0.02, z: -dims.wheelbase * 0.5, isFront: true },
    { x: -dims.bodyW * 0.5 + 0.02, z: dims.wheelbase * 0.5, isFront: false },
    { x: dims.bodyW * 0.5 - 0.02, z: dims.wheelbase * 0.5, isFront: false },
  ];

  const wheelScale = dims.wheelRadius / 0.34;

  for (const wc of wheelCoords) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wc.x, dims.wheelRadius, wc.z);
    root.add(steerPivot);
    if (wc.isFront) frontWheelSteerPivots.push(steerPivot);

    const camberPivot = new THREE.Group();
    camberPivot.rotation.z = wc.x < 0 ? -camberRad : camberRad;
    camberPivot.scale.setScalar(wheelScale);
    steerPivot.add(camberPivot);

    const caliper = new THREE.Mesh(BRAKE_CALIPER_GEO, caliperMat);
    caliper.position.set(wc.x < 0 ? -0.05 : 0.05, 0.06, 0.14);
    camberPivot.add(caliper);

    const spinGroup = new THREE.Group();
    camberPivot.add(spinGroup);

    const tire = new THREE.Mesh(TIRE_GEO_STD, tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    spinGroup.add(tire);

    const sidewall = new THREE.Mesh(TIRE_SIDEWALL_GEO, tireMat);
    sidewall.rotation.y = Math.PI / 2;
    sidewall.position.x = wc.x < 0 ? -0.105 : 0.105;
    spinGroup.add(sidewall);

    const rotor = new THREE.Mesh(BRAKE_ROTOR_GEO, rotorMat);
    rotor.rotation.z = Math.PI / 2;
    rotor.position.x = wc.x < 0 ? -0.04 : 0.04;
    spinGroup.add(rotor);

    const rim = buildRimMesh(build.rimStyle, build.rimColor);
    rim.position.x = wc.x < 0 ? -0.11 : 0.11;
    spinGroup.add(rim);

    wheels.push(spinGroup);
  }

  // 12. Underglow Neon Strip Plane
  const underglowMat = new THREE.MeshBasicMaterial({
    color: build.underglowColor || '#22d3ee',
    transparent: true,
    opacity: build.underglowColor ? 0.42 : 0,
    depthWrite: false,
  });
  const underglowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(dims.bodyW + 0.5, dims.bodyLen + 0.4),
    underglowMat,
  );
  underglowMesh.rotation.x = -Math.PI / 2;
  underglowMesh.position.y = 0.03;
  root.add(underglowMesh);

  // 13. Soft Radial Contact Shadow Plane
  const shadowTex = createContactShadowTexture();
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(dims.bodyW + 0.9, dims.bodyLen + 0.9),
    shadowMat,
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.02;
  root.add(shadowPlane);

  const dispose = () => {
    root.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry && !m.geometry.userData.shared) {
        m.geometry.dispose();
      }
      if (m.material) {
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) {
          if (!mat.userData?.shared) mat.dispose();
        }
      }
    });
    plateTex.dispose();
    shadowTex.dispose();
  };

  return {
    root,
    chassisGroup,
    wheels,
    frontWheelSteerPivots,
    underglowMesh,
    headlightSpots,
    headlightBulbs,
    taillightMeshes,
    shadowPlane,
    wheelRadius: dims.wheelRadius,
    dispose,
  };
}

export interface CharacterRigOptions {
  jacketColor?: string;
  pantsColor?: string;
  skinColor?: string;
  hatColor?: string | null;
  highVis?: boolean;
}

const PED_TORSO_GEO = new THREE.BoxGeometry(0.44, 0.56, 0.24);
PED_TORSO_GEO.userData.shared = true;
const PED_HEAD_GEO = new THREE.SphereGeometry(0.15, 12, 10);
PED_HEAD_GEO.userData.shared = true;
const PED_HAT_BRIM_GEO = new THREE.CylinderGeometry(0.23, 0.24, 0.04, 12);
PED_HAT_BRIM_GEO.userData.shared = true;
const PED_HAT_TOP_GEO = new THREE.CylinderGeometry(0.15, 0.17, 0.12, 12);
PED_HAT_TOP_GEO.userData.shared = true;
const PED_ARM_GEO = new THREE.BoxGeometry(0.13, 0.5, 0.13);
PED_ARM_GEO.userData.shared = true;
const PED_LEG_GEO = new THREE.BoxGeometry(0.17, 0.7, 0.17);
PED_LEG_GEO.userData.shared = true;
const PED_SHOE_GEO = new THREE.BoxGeometry(0.2, 0.11, 0.27);
PED_SHOE_GEO.userData.shared = true;
const PED_SHADOW_GEO = new THREE.CircleGeometry(0.38, 12);
PED_SHADOW_GEO.userData.shared = true;
const PED_SHADOW_MAT = new THREE.MeshBasicMaterial({
  color: '#000000',
  transparent: true,
  opacity: 0.34,
  depthWrite: false,
});
PED_SHADOW_MAT.userData.shared = true;

export function buildCharacterRig(
  jacketOrOpts: string | CharacterRigOptions = '#f59e0b',
): CharacterRig {
  const opts: CharacterRigOptions =
    typeof jacketOrOpts === 'string' ? { jacketColor: jacketOrOpts } : jacketOrOpts;

  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: opts.skinColor || '#6b4226',
    roughness: 0.72,
  });
  const jacketMat = new THREE.MeshStandardMaterial({
    color: opts.highVis ? '#facc15' : opts.jacketColor || '#f59e0b',
    emissive: opts.highVis ? '#eab308' : '#000000',
    emissiveIntensity: opts.highVis ? 0.28 : 0,
    roughness: 0.55,
  });
  const jeansMat = new THREE.MeshStandardMaterial({
    color: opts.pantsColor || '#1e293b',
    roughness: 0.82,
  });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45 });

  const torso = new THREE.Mesh(PED_TORSO_GEO, jacketMat);
  torso.position.y = 1.14;
  torso.castShadow = true;
  root.add(torso);

  if (opts.highVis) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.1, 0.26),
      new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.35 }),
    );
    stripe.position.y = 1.14;
    root.add(stripe);
  }

  const head = new THREE.Mesh(PED_HEAD_GEO, skinMat);
  head.position.y = 1.6;
  head.castShadow = true;
  root.add(head);

  if (opts.hatColor !== null) {
    const hatMat = new THREE.MeshStandardMaterial({
      color: opts.hatColor || '#0f172a',
      roughness: 0.85,
    });
    const hatBrim = new THREE.Mesh(PED_HAT_BRIM_GEO, hatMat);
    hatBrim.position.y = 1.7;
    root.add(hatBrim);

    const hatTop = new THREE.Mesh(PED_HAT_TOP_GEO, hatMat);
    hatTop.position.y = 1.77;
    root.add(hatTop);
  }

  const makeArm = () => {
    const pivot = new THREE.Group();
    const mesh = new THREE.Mesh(PED_ARM_GEO, jacketMat);
    mesh.position.y = -0.25;
    pivot.add(mesh);
    return pivot;
  };

  const makeLeg = () => {
    const pivot = new THREE.Group();
    const mesh = new THREE.Mesh(PED_LEG_GEO, jeansMat);
    mesh.position.y = -0.35;
    pivot.add(mesh);
    const sneaker = new THREE.Mesh(PED_SHOE_GEO, shoeMat);
    sneaker.position.set(0, -0.73, -0.03);
    pivot.add(sneaker);
    return pivot;
  };

  const leftArm = makeArm();
  leftArm.position.set(-0.29, 1.38, 0);
  root.add(leftArm);

  const rightArm = makeArm();
  rightArm.position.set(0.29, 1.38, 0);
  root.add(rightArm);

  const leftLeg = makeLeg();
  leftLeg.position.set(-0.12, 0.82, 0);
  root.add(leftLeg);

  const rightLeg = makeLeg();
  rightLeg.position.set(0.12, 0.82, 0);
  root.add(rightLeg);

  const shadow = new THREE.Mesh(PED_SHADOW_GEO, PED_SHADOW_MAT);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  return { root, leftArm, rightArm, leftLeg, rightLeg, torso };
}

// Shared traffic wheel & trim assets for fast live-traffic rendering
const TRAFFIC_TRIM_MAT = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.72 });
TRAFFIC_TRIM_MAT.userData.shared = true;
const TRAFFIC_TIRE_MAT = new THREE.MeshStandardMaterial({ color: '#171717', roughness: 0.86 });
TRAFFIC_TIRE_MAT.userData.shared = true;
const TRAFFIC_HL_MAT = new THREE.MeshStandardMaterial({
  color: '#fef08a',
  emissive: '#fef08a',
  emissiveIntensity: 1.15,
  roughness: 0.15,
});
TRAFFIC_HL_MAT.userData.shared = true;
const TRAFFIC_TL_MAT = new THREE.MeshStandardMaterial({
  color: '#ef4444',
  emissive: '#dc2626',
  emissiveIntensity: 1.05,
  roughness: 0.2,
});
TRAFFIC_TL_MAT.userData.shared = true;
const TRAFFIC_TIRE_CAR_GEO = new THREE.CylinderGeometry(0.32, 0.32, 0.2, 16);
TRAFFIC_TIRE_CAR_GEO.userData.shared = true;
const TRAFFIC_RIM_CAR_GEO = new THREE.CylinderGeometry(0.19, 0.19, 0.22, 12);
TRAFFIC_RIM_CAR_GEO.userData.shared = true;
const TRAFFIC_TIRE_BUS_GEO = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 16);
TRAFFIC_TIRE_BUS_GEO.userData.shared = true;
const TRAFFIC_RIM_BUS_GEO = new THREE.CylinderGeometry(0.21, 0.21, 0.26, 12);
TRAFFIC_RIM_BUS_GEO.userData.shared = true;

export function buildQuantumTaxiMesh(
  bodyColor = '#f8fafc',
  stripeColor = '#eab308',
  maxAnisotropy = 4,
): THREE.Group {
  const g = new THREE.Group();
  const dims = getHullDimensions('bus', 'micro');
  const skin = getOrCreateVehicleSkinMaps(
    {
      chassis: 'bus',
      paintColor: bodyColor,
      finish: 'gloss',
      liverySkin: 'pinstripe',
      stripeColor,
    },
    maxAnisotropy,
  );
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    map: skin.map,
    bumpMap: skin.bumpMap,
    bumpScale: 0.016,
    roughnessMap: skin.roughnessMap,
    roughness: 0.24,
    clearcoat: 0.85,
  });

  const hull = new THREE.Mesh(getOrCreateLowerBodyGeometry('bus', 'micro'), bodyMat);
  hull.castShadow = true;
  g.add(hull);

  addCabinInterior(g, dims, 'bus');
  addGreenhouseAndGlass(
    g,
    dims,
    'bus',
    'micro',
    bodyMat,
    TRAFFIC_TRIM_MAT,
    TRAFFIC_FRONT_GLASS_MAT,
    TRAFFIC_REAR_SIDE_GLASS_MAT,
  );
  addExteriorMirrors(g, dims, 'bus', 'micro', TRAFFIC_TRIM_MAT, TRAFFIC_TRIM_MAT);

  const grilleTex = getOrCreateGrilleTextures(maxAnisotropy);
  const grille = new THREE.Mesh(
    new THREE.BoxGeometry(dims.bodyW * 0.62, 0.22, 0.06),
    new THREE.MeshStandardMaterial({ map: grilleTex.map, bumpMap: grilleTex.bumpMap, roughness: 0.45 }),
  );
  grille.position.set(0, dims.grilleY, -dims.bodyLen * 0.5 - 0.01);
  g.add(grille);

  const roofSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.16, 0.26),
    new THREE.MeshStandardMaterial({ color: stripeColor, emissive: stripeColor, emissiveIntensity: 0.35 }),
  );
  roofSign.position.set(0, dims.roofTopY + 0.06, -1.25);
  g.add(roofSign);

  for (const side of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.13, 0.06), TRAFFIC_HL_MAT);
    hl.position.set(side * (dims.bodyW * 0.34), dims.headlightY, -dims.bodyLen * 0.5 - 0.01);
    g.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.13, 0.06), TRAFFIC_TL_MAT);
    tl.position.set(side * (dims.bodyW * 0.34), dims.taillightY, dims.bodyLen * 0.5 + 0.01);
    g.add(tl);

    const archF = new THREE.Mesh(ARCH_FLARE_GEO_BUS, TRAFFIC_TRIM_MAT);
    archF.rotation.y = Math.PI / 2;
    archF.position.set(side * (dims.bodyW * 0.5 - 0.01), 0.36, -dims.wheelbase * 0.5);
    g.add(archF);

    const archR = new THREE.Mesh(ARCH_FLARE_GEO_BUS, TRAFFIC_TRIM_MAT);
    archR.rotation.y = Math.PI / 2;
    archR.position.set(side * (dims.bodyW * 0.5 - 0.01), 0.36, dims.wheelbase * 0.5);
    g.add(archR);
  }

  const rimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.22 });
  const wheels: THREE.Group[] = [];
  for (const [wx, wz] of [
    [-dims.bodyW * 0.48, -dims.wheelbase * 0.5],
    [dims.bodyW * 0.48, -dims.wheelbase * 0.5],
    [-dims.bodyW * 0.48, dims.wheelbase * 0.5],
    [dims.bodyW * 0.48, dims.wheelbase * 0.5],
  ]) {
    const wPivot = new THREE.Group();
    wPivot.position.set(wx, 0.35, wz);
    const w = new THREE.Mesh(TRAFFIC_TIRE_BUS_GEO, TRAFFIC_TIRE_MAT);
    w.rotation.z = Math.PI / 2;
    wPivot.add(w);
    const hub = new THREE.Mesh(TRAFFIC_RIM_BUS_GEO, rimMat);
    hub.rotation.z = Math.PI / 2;
    wPivot.add(hub);
    g.add(wPivot);
    wheels.push(wPivot);
  }

  g.userData.wheels = wheels;
  g.userData.wheelRadius = 0.35;
  return g;
}

export function buildTrafficCarMesh(
  colorHex: string,
  silhouette: 'golf' | 'sedan' | 'hatchback' = 'sedan',
  maxAnisotropy = 4,
): THREE.Group {
  const g = new THREE.Group();
  const dims = getHullDimensions(silhouette);
  const skin = getOrCreateVehicleSkinMaps(
    {
      chassis: silhouette,
      paintColor: colorHex,
      finish: 'metallic',
      liverySkin: silhouette === 'golf' ? 'kasi_twotone' : 'factory_seams',
    },
    maxAnisotropy,
  );

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    map: skin.map,
    bumpMap: skin.bumpMap,
    bumpScale: 0.015,
    roughnessMap: skin.roughnessMap,
    metalness: 0.52,
    roughness: 0.24,
    clearcoat: 0.85,
  });

  const hull = new THREE.Mesh(getOrCreateLowerBodyGeometry(silhouette), bodyMat);
  hull.castShadow = true;
  g.add(hull);

  addCabinInterior(g, dims, silhouette);
  addGreenhouseAndGlass(
    g,
    dims,
    silhouette,
    'mini',
    bodyMat,
    TRAFFIC_TRIM_MAT,
    TRAFFIC_FRONT_GLASS_MAT,
    TRAFFIC_REAR_SIDE_GLASS_MAT,
  );
  addExteriorMirrors(g, dims, silhouette, 'mini', bodyMat, TRAFFIC_TRIM_MAT);

  const grilleTex = getOrCreateGrilleTextures(maxAnisotropy);
  const grille = new THREE.Mesh(
    new THREE.BoxGeometry(dims.bodyW * 0.5, 0.16, 0.05),
    new THREE.MeshStandardMaterial({ map: grilleTex.map, bumpMap: grilleTex.bumpMap, roughness: 0.45 }),
  );
  grille.position.set(0, dims.grilleY, -dims.bodyLen * 0.5 - 0.01);
  g.add(grille);

  for (const side of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.06), TRAFFIC_HL_MAT);
    hl.position.set(side * (dims.bodyW * 0.34), dims.headlightY, -dims.bodyLen * 0.5 - 0.01);
    g.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.06), TRAFFIC_TL_MAT);
    tl.position.set(side * (dims.bodyW * 0.33), dims.taillightY, dims.bodyLen * 0.5 + 0.01);
    g.add(tl);

    const archF = new THREE.Mesh(ARCH_FLARE_GEO_CAR, TRAFFIC_TRIM_MAT);
    archF.rotation.y = Math.PI / 2;
    archF.position.set(side * (dims.bodyW * 0.5 - 0.01), 0.35, -dims.wheelbase * 0.5);
    g.add(archF);

    const archR = new THREE.Mesh(ARCH_FLARE_GEO_CAR, TRAFFIC_TRIM_MAT);
    archR.rotation.y = Math.PI / 2;
    archR.position.set(side * (dims.bodyW * 0.5 - 0.01), 0.35, dims.wheelbase * 0.5);
    g.add(archR);
  }

  const rimMat = new THREE.MeshStandardMaterial({
    color: silhouette === 'golf' ? '#fbbf24' : '#cbd5e1',
    metalness: 0.88,
    roughness: 0.2,
  });

  const wheels: THREE.Group[] = [];
  for (const [wx, wz] of [
    [-dims.bodyW * 0.48, -dims.wheelbase * 0.5],
    [dims.bodyW * 0.48, -dims.wheelbase * 0.5],
    [-dims.bodyW * 0.48, dims.wheelbase * 0.5],
    [dims.bodyW * 0.48, dims.wheelbase * 0.5],
  ]) {
    const wPivot = new THREE.Group();
    wPivot.position.set(wx, 0.32, wz);
    const w = new THREE.Mesh(TRAFFIC_TIRE_CAR_GEO, TRAFFIC_TIRE_MAT);
    w.rotation.z = Math.PI / 2;
    wPivot.add(w);
    const hub = new THREE.Mesh(TRAFFIC_RIM_CAR_GEO, rimMat);
    hub.rotation.z = Math.PI / 2;
    wPivot.add(hub);
    g.add(wPivot);
    wheels.push(wPivot);
  }

  g.userData.wheels = wheels;
  g.userData.wheelRadius = 0.32;
  return g;
}

export function buildTrafficBusMesh(colorHex: string, maxAnisotropy = 4): THREE.Group {
  const g = new THREE.Group();
  const dims = getHullDimensions('bus', 'mini');
  const skin = getOrCreateVehicleSkinMaps(
    {
      chassis: 'bus',
      paintColor: colorHex,
      finish: 'gloss',
      liverySkin: 'pinstripe',
      stripeColor: '#f8fafc',
    },
    maxAnisotropy,
  );
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    map: skin.map,
    bumpMap: skin.bumpMap,
    bumpScale: 0.016,
    roughnessMap: skin.roughnessMap,
    roughness: 0.3,
    clearcoat: 0.65,
  });

  const hull = new THREE.Mesh(getOrCreateLowerBodyGeometry('bus', 'mini'), bodyMat);
  hull.castShadow = true;
  g.add(hull);

  addCabinInterior(g, dims, 'bus');
  addGreenhouseAndGlass(
    g,
    dims,
    'bus',
    'mini',
    bodyMat,
    TRAFFIC_TRIM_MAT,
    TRAFFIC_FRONT_GLASS_MAT,
    TRAFFIC_REAR_SIDE_GLASS_MAT,
  );
  addExteriorMirrors(g, dims, 'bus', 'mini', TRAFFIC_TRIM_MAT, TRAFFIC_TRIM_MAT);

  // Destination sign tucked cleanly into upper roof brow above front windshield
  const gh = dims.greenhouse;
  const dest = new THREE.Mesh(
    new THREE.BoxGeometry(gh.roofHalfW * 1.38, 0.11, 0.05),
    new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#f59e0b', emissiveIntensity: 0.85 }),
  );
  dest.position.set(0, (gh.roofBotY + dims.roofTopY) * 0.5, gh.roofFrontZ - 0.015);
  dest.rotation.x = -0.1;
  g.add(dest);

  const grilleTex = getOrCreateGrilleTextures(maxAnisotropy);
  const grille = new THREE.Mesh(
    new THREE.BoxGeometry(dims.bodyW * 0.65, 0.22, 0.06),
    new THREE.MeshStandardMaterial({ map: grilleTex.map, bumpMap: grilleTex.bumpMap, roughness: 0.45 }),
  );
  grille.position.set(0, dims.grilleY, -dims.bodyLen * 0.5 - 0.01);
  g.add(grille);

  for (const side of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.13, 0.06), TRAFFIC_HL_MAT);
    hl.position.set(side * (dims.bodyW * 0.34), dims.headlightY, -dims.bodyLen * 0.5 - 0.01);
    g.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.13, 0.06), TRAFFIC_TL_MAT);
    tl.position.set(side * (dims.bodyW * 0.34), dims.taillightY, dims.bodyLen * 0.5 + 0.01);
    g.add(tl);
  }

  const rimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.8, roughness: 0.25 });
  const wheels: THREE.Group[] = [];
  for (const [wx, wz] of [
    [-dims.bodyW * 0.48, -dims.wheelbase * 0.5],
    [dims.bodyW * 0.48, -dims.wheelbase * 0.5],
    [-dims.bodyW * 0.48, dims.wheelbase * 0.5],
    [dims.bodyW * 0.48, dims.wheelbase * 0.5],
  ]) {
    const wPivot = new THREE.Group();
    wPivot.position.set(wx, 0.36, wz);
    const w = new THREE.Mesh(TRAFFIC_TIRE_BUS_GEO, TRAFFIC_TIRE_MAT);
    w.rotation.z = Math.PI / 2;
    wPivot.add(w);
    const hub = new THREE.Mesh(TRAFFIC_RIM_BUS_GEO, rimMat);
    hub.rotation.z = Math.PI / 2;
    wPivot.add(hub);
    g.add(wPivot);
    wheels.push(wPivot);
  }

  g.userData.wheels = wheels;
  g.userData.wheelRadius = 0.36;
  return g;
}
