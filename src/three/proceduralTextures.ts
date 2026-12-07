import * as THREE from 'three';

export function createAsphaltTexture(maxAnisotropy: number, isBoulevard: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isBoulevard ? '#262b36' : '#2c2f36';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle asphalt aggregate noise
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 35 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Yellow shoulder lines
  ctx.fillStyle = '#eab308';
  ctx.fillRect(6, 0, 5, 256);
  ctx.fillRect(245, 0, 5, 256);

  // Dashed center line
  ctx.fillStyle = '#f8fafc';
  for (let y = 12; y < 256; y += 48) {
    ctx.fillRect(125, y, 6, 26);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createGroundTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Highveld dry ochre earth & urban grass patches
  ctx.fillStyle = '#5c4b37';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = Math.random();
    ctx.fillStyle = shade > 0.6 ? '#4e5d3b' : shade > 0.25 ? '#6e573c' : '#4a3d2d';
    ctx.fillRect(x, y, 4, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 28);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSignTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  fgHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = fgHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 140);

  ctx.fillStyle = fgHex;
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title.toUpperCase(), 256, 62);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '600 24px sans-serif';
  ctx.fillText(subtitle, 256, 114);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createLicensePlateTexture(plateText: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  // Gauteng GP blue-gold plate look
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#f8fafc');
  grad.addColorStop(1, '#e2e8f0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 64);

  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 256, 10);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 54, 256, 10);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((plateText || 'MAM5 01 GP').toUpperCase().slice(0, 11), 128, 34);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 12, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.72)');
  grad.addColorStop(0.6, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface VehicleSkinMaps {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

interface SkinCacheKeyInput {
  chassis: 'golf' | 'sedan' | 'hatchback' | 'bus';
  paintColor: string;
  finish: 'gloss' | 'metallic' | 'matte';
  liverySkin: string;
  stripeColor?: string;
}

const vehicleSkinCache = new Map<string, VehicleSkinMaps>();
let cachedGrilleTextures: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null = null;

function adjustHexColor(hex: string, amount: number): string {
  const c = new THREE.Color(hex);
  if (amount >= 0) {
    c.lerp(new THREE.Color('#ffffff'), amount);
  } else {
    c.lerp(new THREE.Color('#090d16'), -amount);
  }
  return `#${c.getHexString()}`;
}

/**
 * Generates cached 512x512 PBR vehicle body skin maps:
 * - Upper band (v in 0.54..0.96 -> canvasY 20..236): hood, roof, trunk, front/rear fascias (v=0.75 is centerline)
 * - Lower band (v in 0.04..0.50 -> canvasY 256..492): left/right doors, fenders, wheel arches, rockers
 */
export function getOrCreateVehicleSkinMaps(
  input: SkinCacheKeyInput,
  maxAnisotropy: number,
): VehicleSkinMaps {
  const key = `${input.chassis}|${input.paintColor.toLowerCase()}|${input.finish}|${input.liverySkin}|${input.stripeColor || ''}`;
  const existing = vehicleSkinCache.get(key);
  if (existing) return existing;

  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const baseHex = input.paintColor;
  const lightHex = adjustHexColor(baseHex, 0.16);
  const darkHex = adjustHexColor(baseHex, -0.26);
  const deepHex = adjustHexColor(baseHex, -0.52);

  // 1. Base Albedo Paint + Vertical Metallic Body Shading
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Side vertical beltline gradient (canvasY 256..492 -> top shoulder to bottom rocker)
  const sideGrad = ctx.createLinearGradient(0, 250, 0, 496);
  sideGrad.addColorStop(0, lightHex);
  sideGrad.addColorStop(0.24, baseHex);
  sideGrad.addColorStop(0.32, lightHex); // subtle shoulder crease highlight
  sideGrad.addColorStop(0.65, baseHex);
  sideGrad.addColorStop(0.86, darkHex);
  sideGrad.addColorStop(1, '#111827'); // lower rocker sill
  ctx.fillStyle = sideGrad;
  ctx.fillRect(0, 250, size, 262);

  // Top hood/roof subtle centerline reflection sheen (canvasY 0..250, center ~128)
  const topGrad = ctx.createLinearGradient(0, 20, 0, 236);
  topGrad.addColorStop(0, darkHex);
  topGrad.addColorStop(0.25, baseHex);
  topGrad.addColorStop(0.5, lightHex);
  topGrad.addColorStop(0.75, baseHex);
  topGrad.addColorStop(1, darkHex);
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, size, 250);

  // Subtle metallic micro-flake texture
  if (input.finish === 'metallic') {
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    for (let i = 0; i < 1600; i++) {
      const fx = (i * 73) % size;
      const fy = (i * 137) % size;
      ctx.fillRect(fx, fy, 1.5, 1.5);
    }
  }

  // 2. Base Bump & Roughness Canvases
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const baseRoughVal = input.finish === 'matte' ? 165 : input.finish === 'metallic' ? 46 : 38;
  rCtx.fillStyle = `rgb(${baseRoughVal},${baseRoughVal},${baseRoughVal})`;
  rCtx.fillRect(0, 0, size, size);

  // Satin rocker sill roughness
  rCtx.fillStyle = 'rgb(195,195,195)';
  rCtx.fillRect(0, 466, size, 46);

  // 3. Apply Livery Skin Pattern
  const accentHex = input.stripeColor || (baseHex.toLowerCase() === '#f8fafc' ? '#eab308' : '#f8fafc');
  if (input.liverySkin === 'racing_stripes') {
    // Twin motorsport stripes along centerline (canvasY = 128)
    ctx.fillStyle = accentHex;
    ctx.fillRect(14, 102, 484, 20);
    ctx.fillRect(14, 134, 484, 20);
    // Matching subtle side sill stripe
    ctx.fillRect(28, 434, 456, 10);
    rCtx.fillStyle = 'rgb(64,64,64)';
    rCtx.fillRect(14, 102, 484, 52);
  } else if (input.liverySkin === 'carbon_hood') {
    // Woven carbon-fiber bonnet (u 0.03..0.34 -> x 15..175) & roof (x 215..365)
    const drawCarbonZone = (x0: number, w: number) => {
      ctx.fillStyle = '#141821';
      ctx.fillRect(x0, 32, w, 192);
      for (let cy = 32; cy < 224; cy += 8) {
        for (let cx = x0; cx < x0 + w; cx += 8) {
          ctx.fillStyle = ((cx + cy) / 8) % 2 === 0 ? '#232a38' : '#0d1017';
          ctx.fillRect(cx, cy, 4, 4);
          ctx.fillRect(cx + 4, cy + 4, 4, 4);
        }
      }
      bCtx.fillStyle = '#8b8b8b';
      for (let cy = 32; cy < 224; cy += 6) {
        bCtx.fillRect(x0, cy, w, 2);
      }
      rCtx.fillStyle = 'rgb(108,108,108)';
      rCtx.fillRect(x0, 32, w, 192);
    };
    drawCarbonZone(16, 158);
    drawCarbonZone(212, 150);
  } else if (input.liverySkin === 'kasi_twotone') {
    // Bold township two-tone lower body + roof accent
    const lowerAccent = adjustHexColor(baseHex, -0.58);
    ctx.fillStyle = lowerAccent;
    ctx.fillRect(0, 366, size, 128);
    // Gold/amber pinstripe separating upper and lower colors
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(12, 360, 488, 7);
    // Roof cap accent
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(190, 34, 185, 188);
  } else if (input.liverySkin === 'pinstripe') {
    // Classic Mzansi taxi / executive coach side beltline stripe + checkered badge
    ctx.fillStyle = accentHex;
    ctx.fillRect(12, 356, 488, 22);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(12, 378, 488, 6);
    if (input.chassis === 'bus') {
      for (let cx = 44; cx < 460; cx += 16) {
        ctx.fillStyle = (cx / 16) % 2 === 0 ? '#0f172a' : '#f8fafc';
        ctx.fillRect(cx, 359, 8, 8);
        ctx.fillStyle = (cx / 16) % 2 === 1 ? '#0f172a' : '#f8fafc';
        ctx.fillRect(cx, 367, 8, 8);
      }
    }
  }

  // 4. Crisp Automotive Panel Seams (Doors, Hood, Trunk, Fender Lines, Fuel Cap)
  const drawSeam = (x1: number, y1: number, x2: number, y2: number, width = 3) => {
    ctx.strokeStyle = deepHex;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Specular edge highlight next to gap
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x1 + 2, y1);
    ctx.lineTo(x2 + 2, y2);
    ctx.stroke();

    // Engraved dark line on bumpMap
    bCtx.strokeStyle = '#202020';
    bCtx.lineWidth = width + 1;
    bCtx.beginPath();
    bCtx.moveTo(x1, y1);
    bCtx.lineTo(x2, y2);
    bCtx.stroke();
  };

  if (input.chassis === 'bus') {
    // Bus sliding door, driver door, and rear tailgate panel gaps
    drawSeam(128, 260, 128, 468, 3);
    drawSeam(216, 260, 216, 468, 3);
    drawSeam(326, 260, 326, 468, 3);
    drawSeam(422, 260, 422, 468, 3);
    drawSeam(22, 344, 490, 344, 2); // beltline crease
  } else {
    // Car front fender, front door, rear door, quarter panel seams
    drawSeam(164, 272, 160, 464, 3);
    drawSeam(282, 264, 282, 464, 3);
    drawSeam(388, 272, 378, 456, 3);
    // Horizontal side rubbing strip / lower body crease
    drawSeam(30, 396, 482, 396, 2);
    // Top hood shut line & rear trunk shut line
    drawSeam(172, 40, 172, 216, 3);
    drawSeam(394, 42, 394, 214, 3);
    // Sculpted twin hood power bulges
    drawSeam(40, 72, 166, 62, 2);
    drawSeam(40, 184, 166, 194, 2);
    // Fuel filler flap on rear quarter
    ctx.strokeStyle = deepHex;
    ctx.lineWidth = 2;
    ctx.strokeRect(410, 316, 22, 18);
    bCtx.strokeStyle = '#262626';
    bCtx.lineWidth = 2;
    bCtx.strokeRect(410, 316, 22, 18);
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = maxAnisotropy;

  const entry = { map, bumpMap, roughnessMap };
  vehicleSkinCache.set(key, entry);
  return entry;
}

export function getOrCreateGrilleTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  if (cachedGrilleTextures) return cachedGrilleTextures;

  const w = 256;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const bc = document.createElement('canvas');
  bc.width = w;
  bc.height = h;
  const bCtx = bc.getContext('2d')!;

  ctx.fillStyle = '#090d14';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#252525';
  bCtx.fillRect(0, 0, w, h);

  // Honeycomb / motorsport mesh slats
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  bCtx.strokeStyle = '#dadada';
  bCtx.lineWidth = 3;

  for (let x = -h; x < w + h; x += 14) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + h * 0.65, h);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + h * 0.65, 0);
    ctx.lineTo(x, h);
    ctx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(x, 0);
    bCtx.lineTo(x + h * 0.65, h);
    bCtx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(x + h * 0.65, 0);
    bCtx.lineTo(x, h);
    bCtx.stroke();
  }

  // Horizontal structural louvres
  ctx.fillStyle = '#1e293b';
  bCtx.fillStyle = '#ffffff';
  for (let y = 24; y < h; y += 34) {
    ctx.fillRect(0, y, w, 5);
    bCtx.fillRect(0, y, w, 5);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = maxAnisotropy;

  cachedGrilleTextures = { map, bumpMap };
  return cachedGrilleTextures;
}

