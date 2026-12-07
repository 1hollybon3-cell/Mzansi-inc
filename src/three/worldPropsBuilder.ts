import * as THREE from 'three';
import { TaxiRankSpec, VendorStallSpec } from '../data/mamelodiWorld';
import { createSignTexture } from './proceduralTextures';
import {
  buildCharacterRig,
  buildQuantumTaxiMesh,
  buildTrafficBusMesh,
  CharacterRig,
} from './vehicleBuilder';

export interface AnimatedIdleActor {
  rig: CharacterRig;
  baseY: number;
  phase: number;
  speed: number;
  role: 'marshal' | 'commuter' | 'vendor';
}

export interface TaxiRankBuildResult {
  group: THREE.Group;
  idleActors: AnimatedIdleActor[];
  shelterCollider: { x: number; z: number; w: number; d: number };
  parkedColliders: Array<{ x: number; z: number; w: number; d: number }>;
}

const COMMUTER_JACKETS = ['#2563eb', '#e11d48', '#10b981', '#9333ea', '#f97316', '#06b6d4', '#cbd5e1'];
const SKIN_TONES = ['#6b4226', '#4a2c18', '#7d5233', '#5a351e'];

export function buildTaxiRankStation(
  spec: TaxiRankSpec,
  maxAnisotropy: number,
  seedOffset: number,
): TaxiRankBuildResult {
  const group = new THREE.Group();
  group.position.set(spec.x, 0, spec.z);
  group.rotation.y = spec.heading;

  // 1. Concrete loading apron
  const apronMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const apron = new THREE.Mesh(new THREE.BoxGeometry(22, 0.08, 11.5), apronMat);
  apron.position.set(0, 0.04, 0);
  apron.receiveShadow = true;
  group.add(apron);

  // 2. Yellow Taxi Rank Bay Stripes
  const lineMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    roughness: 0.55,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  for (const bx of [-6.8, -2.2, 2.4, 7.0]) {
    const bayLine = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 5.8), lineMat);
    bayLine.rotation.x = -Math.PI / 2;
    bayLine.position.set(bx, 0.095, 2.2);
    group.add(bayLine);
  }

  // Curb edge strip
  const curb = new THREE.Mesh(new THREE.BoxGeometry(22, 0.16, 0.35), lineMat);
  curb.position.set(0, 0.08, -1.6);
  group.add(curb);

  // 3. Corrugated Taxi Shelter Roof + Pillars (along back edge z = -3.4)
  const steelMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.72, roughness: 0.35 });
  const roofMat = new THREE.MeshStandardMaterial({ color: spec.accentColor, roughness: 0.42, metalness: 0.25 });

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.28, 3.6), roofMat);
  canopy.position.set(0, 3.35, -3.4);
  canopy.castShadow = true;
  group.add(canopy);

  for (const px of [-7.2, -2.4, 2.4, 7.2]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.3, 10), steelMat);
    pillar.position.set(px, 1.65, -4.4);
    pillar.castShadow = true;
    group.add(pillar);
  }

  // Commuter bench under shelter
  const bench = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 0.42, 0.65),
    new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.65 }),
  );
  bench.position.set(0, 0.45, -3.9);
  group.add(bench);

  // 4. Illuminated Rank Sign Board (front & back faces)
  const signTex = createSignTexture(
    spec.name,
    spec.routeText,
    '#0f172a',
    spec.accentColor,
    maxAnisotropy,
  );
  const signMat = new THREE.MeshBasicMaterial({ map: signTex });
  const signFront = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 1.5), signMat);
  signFront.position.set(0, 4.25, -2.2);
  group.add(signFront);

  const signBack = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 1.5), signMat);
  signBack.position.set(0, 4.25, -2.28);
  signBack.rotation.y = Math.PI;
  group.add(signBack);

  const idleActors: AnimatedIdleActor[] = [];

  // 5. Parked Quantums / MVECO Minibuses queued in bays (leaving rightmost bay open for player!)
  const bayOffsets = [-4.5, 0.1, 4.7];
  const parkedCount = Math.min(2, spec.parkedCount);
  const parkedColliders: Array<{ x: number; z: number; w: number; d: number }> = [];
  const cosRaw = Math.cos(spec.heading);
  const sinRaw = Math.sin(spec.heading);

  for (let i = 0; i < parkedCount; i++) {
    const isCoach = i === 1 && spec.landmarkId === 'denneboom';
    const parkedVeh = isCoach
      ? buildTrafficBusMesh('#0284c7', maxAnisotropy)
      : buildQuantumTaxiMesh('#f8fafc', spec.accentColor, maxAnisotropy);
    const lx = bayOffsets[i];
    const lz = 2.3;
    parkedVeh.position.set(lx, 0.08, lz);
    parkedVeh.rotation.y = (i % 2 === 0 ? 0.14 : -0.1) + Math.PI;
    group.add(parkedVeh);

    const vehW = 1.96;
    const vehL = isCoach ? 5.3 : 4.5;
    parkedColliders.push({
      x: spec.x + lx * cosRaw + lz * sinRaw,
      z: spec.z - lx * sinRaw + lz * cosRaw,
      w: Math.abs(cosRaw) * vehW + Math.abs(sinRaw) * vehL,
      d: Math.abs(sinRaw) * vehW + Math.abs(cosRaw) * vehL,
    });
  }

  // 6. Rank Marshal in High-Vis Vest
  const marshal = buildCharacterRig({
    highVis: true,
    pantsColor: '#0f172a',
    skinColor: SKIN_TONES[seedOffset % SKIN_TONES.length],
    hatColor: '#facc15',
  });
  marshal.root.position.set(5.4, 0.08, -1.2);
  marshal.root.rotation.y = 0.35;
  group.add(marshal.root);
  idleActors.push({
    rig: marshal,
    baseY: 0.08,
    phase: seedOffset * 0.9,
    speed: 2.8,
    role: 'marshal',
  });

  // 7. Queuing Commuters waiting under the shelter
  for (let c = 0; c < 4; c++) {
    const commuter = buildCharacterRig({
      jacketColor: COMMUTER_JACKETS[(seedOffset + c * 2) % COMMUTER_JACKETS.length],
      pantsColor: c % 2 === 0 ? '#1e293b' : '#334155',
      skinColor: SKIN_TONES[(seedOffset + c) % SKIN_TONES.length],
      hatColor: c % 2 === 0 ? '#0f172a' : null,
    });
    commuter.root.position.set(-5.2 + c * 2.5, 0.08, -2.5 + (c % 2) * 0.35);
    commuter.root.rotation.y = (c % 3 - 1) * 0.25;
    group.add(commuter.root);
    idleActors.push({
      rig: commuter,
      baseY: 0.08,
      phase: c * 1.4 + seedOffset,
      speed: 1.6,
      role: 'commuter',
    });
  }

  // Compute world-aligned approximate collider for the back shelter structure only
  const cos = Math.abs(cosRaw);
  const sin = Math.abs(sinRaw);
  const shelterWorldX = spec.x + sinRaw * -3.6;
  const shelterWorldZ = spec.z + cosRaw * -3.6;
  const w = cos > sin ? 16.5 : 3.8;
  const d = cos > sin ? 3.8 : 16.5;

  return {
    group,
    idleActors,
    shelterCollider: { x: shelterWorldX, z: shelterWorldZ, w, d },
    parkedColliders,
  };
}

export function buildVendorStallMesh(
  spec: VendorStallSpec,
  seedOffset: number,
): { group: THREE.Group; vendorActor: AnimatedIdleActor } {
  const group = new THREE.Group();
  group.position.set(spec.x, 0, spec.z);
  group.rotation.y = spec.rotY;

  // 1. Folding Wood Table
  const tableMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.86 });
  const legMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.6, roughness: 0.45 });

  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 1.15), tableMat);
  tableTop.position.set(0, 0.86, 0);
  tableTop.castShadow = true;
  group.add(tableTop);

  for (const [lx, lz] of [
    [-1.1, -0.45],
    [1.1, -0.45],
    [-1.1, 0.45],
    [1.1, 0.45],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.86, 6), legMat);
    leg.position.set(lx, 0.43, lz);
    group.add(leg);
  }

  // 2. Colorful Hawker Umbrella Canopy
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.75, 8), legMat);
  pole.position.set(0, 1.38, -0.2);
  group.add(pole);

  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(2.05, 0.72, 8),
    new THREE.MeshStandardMaterial({ color: spec.canopyColor, roughness: 0.68 }),
  );
  canopy.position.set(0, 2.65, -0.2);
  canopy.castShadow = true;
  group.add(canopy);

  const trim = new THREE.Mesh(
    new THREE.CylinderGeometry(2.04, 2.04, 0.16, 8, 1, true),
    new THREE.MeshStandardMaterial({ color: spec.stripeColor, roughness: 0.65, side: THREE.DoubleSide }),
  );
  trim.position.set(0, 2.26, -0.2);
  group.add(trim);

  // 3. Produce Crates & Cooler Box on/beside Table
  const crateColors = ['#f97316', '#22c55e', '#ef4444'];
  for (let i = 0; i < 3; i++) {
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.24, 0.45),
      new THREE.MeshStandardMaterial({ color: crateColors[i], roughness: 0.7 }),
    );
    crate.position.set(-0.75 + i * 0.75, 1.03, 0.12);
    group.add(crate);
  }

  const cooler = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.46, 0.48),
    new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.45 }),
  );
  cooler.position.set(1.55, 0.23, 0);
  group.add(cooler);

  // 4. Street Vendor / Hawker NPC waving behind stall
  const vendorRig = buildCharacterRig({
    jacketColor: spec.canopyColor,
    pantsColor: '#1e293b',
    skinColor: SKIN_TONES[seedOffset % SKIN_TONES.length],
    hatColor: spec.stripeColor,
  });
  vendorRig.root.position.set(-0.2, 0, -0.95);
  group.add(vendorRig.root);

  return {
    group,
    vendorActor: {
      rig: vendorRig,
      baseY: 0,
      phase: seedOffset * 1.3,
      speed: 2.2,
      role: 'vendor',
    },
  };
}
