import { AgentId, SecurityAgentId } from '../types';

export type EmblemKey = AgentId | SecurityAgentId | 'core';

export interface LoadedCosmicAssets {
  nebulaImg: HTMLImageElement | null;
  moonImg: HTMLImageElement | null;
  planetImg: HTMLImageElement | null;
  ceoPortraitUrl: string | null;
  cooPortraitUrl: string | null;
  emblems: Record<EmblemKey, string>;
}

const IMAGE_PATHS = {
  nebula: '/src/assets/images/crystal_nebula_stars_1798522336428.jpg',
  moon: '/src/assets/images/crystal_moon_hero_1798522335998.jpg',
  planet: '/src/assets/images/ringed_planet_hero_1798522336370.jpg',
  ceo: '/src/assets/images/ai_ceo_portrait_1798521587914.jpg',
  coo: '/src/assets/images/ai_coo_portrait_1798521593083.jpg',
};

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  alpha: number,
  tint = '255,255,255',
  rays = true,
) {
  ctx.save();
  // Wide radiant diamond bloom halo
  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 2.8);
  halo.addColorStop(0, `rgba(255,255,255,${Math.min(1, alpha)})`);
  halo.addColorStop(0.22, `rgba(${tint},${Math.min(1, alpha * 0.85)})`);
  halo.addColorStop(0.5, `rgba(186,230,253,${alpha * 0.34})`);
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Optional diagonal micro flare rays for diamond brilliance
  if (rays && r >= 8) {
    const diag = r * 0.62;
    ctx.strokeStyle = `rgba(224,242,254,${alpha * 0.62})`;
    ctx.lineWidth = Math.max(0.8, r * 0.08);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - diag, cy - diag);
    ctx.lineTo(cx + diag, cy + diag);
    ctx.moveTo(cx + diag, cy - diag);
    ctx.lineTo(cx - diag, cy + diag);
    ctx.stroke();
  }

  // Razor-sharp 4-point diamond star spikes
  ctx.shadowColor = `rgba(${tint},1)`;
  ctx.shadowBlur = Math.max(8, r * 0.9);
  ctx.fillStyle = `rgba(255,255,255,${Math.min(1, alpha * 1.15)})`;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 1.25);
  ctx.quadraticCurveTo(cx + r * 0.14, cy - r * 0.14, cx + r * 1.25, cy);
  ctx.quadraticCurveTo(cx + r * 0.14, cy + r * 0.14, cx, cy + r * 1.25);
  ctx.quadraticCurveTo(cx - r * 0.14, cy + r * 0.14, cx - r * 1.25, cy);
  ctx.quadraticCurveTo(cx - r * 0.14, cy - r * 0.14, cx, cy - r * 1.25);
  ctx.closePath();
  ctx.fill();

  // Pure diamond glint center core
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(1.4, r * 0.18), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw a real luminous faceted cut diamond jewel floating in the cosmos. */
function drawFacetedDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  alpha = 0.96,
  angleDeg = 0,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((angleDeg * Math.PI) / 180);

  // Outer celestial aura
  const aura = ctx.createRadialGradient(0, 0, size * 0.1, 0, 0, size * 2.2);
  aura.addColorStop(0, `rgba(255,255,255,${alpha * 0.72})`);
  aura.addColorStop(0.4, `rgba(186,230,253,${alpha * 0.34})`);
  aura.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, size * 2.2, 0, Math.PI * 2);
  ctx.fill();

  const wTop = size * 0.48;
  const wMid = size * 0.92;
  const yTop = -size * 0.42;
  const yMid = -size * 0.04;
  const yBot = size * 0.88;

  ctx.shadowColor = 'rgba(255,255,255,0.95)';
  ctx.shadowBlur = size * 0.8;

  // Base metallic ice-pearl diamond body
  const bodyGrad = ctx.createLinearGradient(-wMid, yTop, wMid, yBot);
  bodyGrad.addColorStop(0, `rgba(255,255,255,${alpha})`);
  bodyGrad.addColorStop(0.32, `rgba(224,242,254,${alpha * 0.92})`);
  bodyGrad.addColorStop(0.65, `rgba(125,211,252,${alpha * 0.88})`);
  bodyGrad.addColorStop(1, `rgba(255,255,255,${alpha})`);

  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-wTop, yTop);
  ctx.lineTo(wTop, yTop);
  ctx.lineTo(wMid, yMid);
  ctx.lineTo(0, yBot);
  ctx.lineTo(-wMid, yMid);
  ctx.closePath();
  ctx.fill();

  // Sharp bright white facet highlights
  ctx.shadowBlur = 0;
  ctx.fillStyle = `rgba(255,255,255,${Math.min(1, alpha * 0.95)})`;
  ctx.beginPath();
  ctx.moveTo(-wTop, yTop);
  ctx.lineTo(wTop, yTop);
  ctx.lineTo(wTop * 0.45, yMid);
  ctx.lineTo(-wTop * 0.45, yMid);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = `rgba(186,230,253,${alpha * 0.65})`;
  ctx.beginPath();
  ctx.moveTo(0, yMid);
  ctx.lineTo(wTop * 0.45, yMid);
  ctx.lineTo(0, yBot);
  ctx.closePath();
  ctx.fill();

  // Crisp facet outline edges
  ctx.strokeStyle = `rgba(255,255,255,${Math.min(1, alpha * 1.05)})`;
  ctx.lineWidth = Math.max(1.1, size * 0.06);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-wTop, yTop);
  ctx.lineTo(wTop, yTop);
  ctx.lineTo(wMid, yMid);
  ctx.lineTo(0, yBot);
  ctx.lineTo(-wMid, yMid);
  ctx.closePath();
  ctx.moveTo(-wMid, yMid);
  ctx.lineTo(wMid, yMid);
  ctx.moveTo(-wTop, yTop);
  ctx.lineTo(-wTop * 0.45, yMid);
  ctx.lineTo(0, yBot);
  ctx.moveTo(wTop, yTop);
  ctx.lineTo(wTop * 0.45, yMid);
  ctx.lineTo(0, yBot);
  ctx.stroke();

  // Crown sparkle flare
  drawFourPointStar(ctx, -wTop * 0.55, yTop * 0.95, Math.max(5, size * 0.42), alpha, '255,255,255', false);
  ctx.restore();
}

function drawShootingStar(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  len: number,
  angleDeg: number,
  intensity = 1.0,
) {
  const rad = (angleDeg * Math.PI) / 180;
  const tx = hx + Math.cos(rad) * len;
  const ty = hy - Math.sin(rad) * len;

  ctx.save();
  // Outer ice-diamond glowing wake
  const wake = ctx.createLinearGradient(hx, hy, tx, ty);
  wake.addColorStop(0, `rgba(224,242,254,${intensity * 0.9})`);
  wake.addColorStop(0.28, `rgba(125,211,252,${intensity * 0.5})`);
  wake.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.strokeStyle = wake;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(tx, ty);
  ctx.stroke();

  // Crisp pure white core streak
  const core = ctx.createLinearGradient(hx, hy, tx, ty);
  core.addColorStop(0, `rgba(255,255,255,${intensity})`);
  core.addColorStop(0.45, `rgba(224,242,254,${intensity * 0.78})`);
  core.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.strokeStyle = core;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(tx, ty);
  ctx.stroke();

  drawFourPointStar(ctx, hx, hy, 12.5, intensity, '224,242,254');
  ctx.restore();
}

/**
 * Draw a real celestial image preserving its TRUE aspect ratio so Saturn's wide
 * crystal rings NEVER get squashed or clipped, with intense brightness boost +
 * soft additive bloom halo + invisible pitch-black blending.
 */
function drawCelestialBody(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  opacity: number,
  opts?: {
    brightness?: number;
    contrast?: number;
    bloomColor?: string;
    bloomRadius?: number;
    doubleBloom?: boolean;
    feather?: number; // 0.55–0.85 where fade begins
  },
) {
  const brightness = opts?.brightness ?? 1.24;
  const contrast = opts?.contrast ?? 1.16;
  const featherStart = opts?.feather ?? 0.68;

  // 1. Radiant glowing aura behind the Moon or Saturn
  if (opts?.bloomColor) {
    const cx = dx + dw * 0.5;
    const cy = dy + dh * 0.5;
    const br = opts.bloomRadius ?? Math.max(dw, dh) * 0.56;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const aura = ctx.createRadialGradient(cx, cy, br * 0.08, cx, cy, br);
    aura.addColorStop(0, `rgba(${opts.bloomColor},${Math.min(0.65, opacity * 0.55)})`);
    aura.addColorStop(0.42, `rgba(186,230,253,${Math.min(0.42, opacity * 0.34)})`);
    aura.addColorStop(0.76, `rgba(56,189,248,${Math.min(0.18, opacity * 0.14)})`);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2. Render full unclipped image with brightness/contrast enhancement + elliptical feather
  const off = document.createElement('canvas');
  off.width = Math.max(2, Math.round(dw));
  off.height = Math.max(2, Math.round(dh));
  const octx = off.getContext('2d');
  if (!octx) return;

  octx.filter = `brightness(${brightness}) contrast(${contrast})`;
  octx.drawImage(img, 0, 0, off.width, off.height);
  octx.filter = 'none';

  // Elliptical mask scaled to image aspect ratio so Saturn's wide rings stay 100% visible!
  octx.globalCompositeOperation = 'destination-in';
  octx.save();
  octx.translate(off.width / 2, off.height / 2);
  octx.scale(off.width / 2, off.height / 2);
  const mask = octx.createRadialGradient(0, 0, featherStart, 0, 0, 1.0);
  mask.addColorStop(0, 'rgba(255,255,255,1)');
  mask.addColorStop(0.78, 'rgba(255,255,255,0.92)');
  mask.addColorStop(1, 'rgba(255,255,255,0)');
  octx.fillStyle = mask;
  octx.beginPath();
  octx.arc(0, 0, 1.0, 0, Math.PI * 2);
  octx.fill();
  octx.restore();

  // 3. Draw with screen blend (black disappears completely, highlights blaze!)
  ctx.save();
  ctx.globalAlpha = Math.min(1, opacity);
  ctx.globalCompositeOperation = 'screen';
  ctx.drawImage(off, dx, dy, dw, dh);

  // 4. Optional second additive luminosity pass for unmistakable diamond highlight!
  if (opts?.doubleBloom) {
    ctx.globalAlpha = Math.min(0.62, opacity * 0.48);
    ctx.drawImage(off, dx, dy, dw, dh);
  }
  ctx.restore();
}

/** Draw sparkling diamond glints strictly along Saturn's sweeping crystal ring arc. */
function drawSaturnRingSparkles(
  ctx: CanvasRenderingContext2D,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  alpha = 0.96,
) {
  // Normalized points matching the real bright ring arc in ringed_planet_hero_1798522336370.jpg
  const pts: [number, number, number][] = [
    [0.14, 0.42, 11],
    [0.19, 0.56, 8.5],
    [0.27, 0.69, 10],
    [0.37, 0.80, 12],
    [0.49, 0.87, 9],
    [0.28, 0.28, 9.5],
    [0.48, 0.19, 11.5],
    [0.64, 0.15, 13],
    [0.83, 0.26, 9],
    [0.92, 0.44, 10.5],
  ];
  pts.forEach(([nx, ny, r], idx) => {
    const tint = idx % 2 === 0 ? '255,255,255' : '186,230,253';
    drawFourPointStar(ctx, dx + nx * dw, dy + ny * dh, r * (dw / 620), alpha, tint, idx % 3 === 0);
  });
}

/** Draw radiant diamond glints along the glowing crescent edge of the Crystal Moon. */
function drawMoonRimSparkles(
  ctx: CanvasRenderingContext2D,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  alpha = 0.98,
) {
  const pts: [number, number, number][] = [
    [0.42, 0.13, 10],
    [0.26, 0.26, 13],
    [0.17, 0.43, 14.5],
    [0.16, 0.61, 11.5],
    [0.25, 0.77, 13],
    [0.42, 0.86, 11],
    [0.61, 0.85, 8.5],
  ];
  pts.forEach(([nx, ny, r], idx) => {
    const tint = idx % 2 === 0 ? '255,255,255' : '186,230,253';
    drawFourPointStar(ctx, dx + nx * dw, dy + ny * dh, r * (dw / 520), alpha, tint, true);
  });
}

/** Deterministic pseudo-random helper so star positions look balanced and intentional. */
function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createSlideBackdropDataUrl(
  assets: LoadedCosmicAssets,
  options: {
    variant: 'heroMoon' | 'planetRight' | 'moonCorner' | 'nebulaClean' | 'closingMoon';
    seed: number;
  },
): string {
  const W = 1280;
  const H = 720;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Pure obsidian-cosmos pitch black base with luminous deep royal starlight glow
  ctx.fillStyle = '#010308';
  ctx.fillRect(0, 0, W, H);

  const bgGlow = ctx.createRadialGradient(W * 0.72, H * 0.28, 20, W * 0.6, H * 0.48, 860);
  bgGlow.addColorStop(0, 'rgba(56, 128, 210, 0.34)');
  bgGlow.addColorStop(0.5, 'rgba(18, 36, 72, 0.22)');
  bgGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = bgGlow;
  ctx.fillRect(0, 0, W, H);

  // Real generated crystal nebula stardust backdrop — vivid and crisp
  if (assets.nebulaImg) {
    ctx.save();
    ctx.filter = 'brightness(1.25) contrast(1.22)';
    ctx.globalAlpha = options.variant === 'heroMoon' || options.variant === 'closingMoon' ? 0.68 : 0.46;
    ctx.globalCompositeOperation = 'screen';
    ctx.drawImage(assets.nebulaImg, 0, 0, W, H);
    ctx.restore();
  }

  // Slight centered readability vignette drawn BEFORE celestial jewels & stars so nothing dims them!
  if (options.variant !== 'heroMoon' && options.variant !== 'closingMoon') {
    const readability = ctx.createRadialGradient(W * 0.46, H * 0.54, 140, W * 0.48, H * 0.52, 680);
    readability.addColorStop(0, 'rgba(1, 3, 8, 0.36)');
    readability.addColorStop(1, 'rgba(1, 3, 8, 0)');
    ctx.fillStyle = readability;
    ctx.fillRect(0, 0, W, H);
  }

  // HIGHLIGHTED Crystal Moon & FULL-ASPECT Ringed Saturn (16:9 native aspect = zero squashed rings!)
  const saturnAspect = assets.planetImg
    ? assets.planetImg.width / Math.max(1, assets.planetImg.height)
    : 16 / 9;

  if (options.variant === 'heroMoon') {
    if (assets.planetImg) {
      const sw = 540;
      const sh = sw / saturnAspect;
      const sx = W - 620;
      const sy = H - sh - 22;
      drawCelestialBody(ctx, assets.planetImg, sx, sy, sw, sh, 0.94, {
        brightness: 1.38,
        contrast: 1.24,
        bloomColor: '186,230,253',
        bloomRadius: 270,
        doubleBloom: true,
        feather: 0.72,
      });
      drawSaturnRingSparkles(ctx, sx, sy, sw, sh, 0.98);
    }
    if (assets.moonImg) {
      const mx = W - 525;
      const my = -10;
      const mw = 545;
      drawCelestialBody(ctx, assets.moonImg, mx, my, mw, mw, 1.0, {
        brightness: 1.36,
        contrast: 1.22,
        bloomColor: '255,255,255',
        bloomRadius: 310,
        doubleBloom: true,
        feather: 0.76,
      });
      drawMoonRimSparkles(ctx, mx, my, mw, mw, 1.0);
    }
  } else if (options.variant === 'closingMoon') {
    if (assets.moonImg) {
      const mw = 560;
      const mx = W / 2 - mw / 2;
      const my = -85;
      drawCelestialBody(ctx, assets.moonImg, mx, my, mw, mw, 0.94, {
        brightness: 1.35,
        contrast: 1.22,
        bloomColor: '255,255,255',
        bloomRadius: 320,
        doubleBloom: true,
        feather: 0.74,
      });
      drawMoonRimSparkles(ctx, mx, my, mw, mw, 0.98);
    }
    if (assets.planetImg) {
      const sw = 480;
      const sh = sw / saturnAspect;
      const sx = W - sw + 45;
      const sy = H - sh - 18;
      drawCelestialBody(ctx, assets.planetImg, sx, sy, sw, sh, 0.96, {
        brightness: 1.38,
        contrast: 1.24,
        bloomColor: '186,230,253',
        bloomRadius: 240,
        doubleBloom: true,
        feather: 0.72,
      });
      drawSaturnRingSparkles(ctx, sx, sy, sw, sh, 1.0);
    }
    if (assets.planetImg) {
      // Opposite balanced miniature glowing Saturn accent bottom-left
      const sw2 = 270;
      const sh2 = sw2 / saturnAspect;
      drawCelestialBody(ctx, assets.planetImg, -30, H - sh2 - 55, sw2, sh2, 0.72, {
        brightness: 1.32,
        contrast: 1.2,
        bloomColor: '125,211,252',
        bloomRadius: 145,
        feather: 0.7,
      });
    }
  } else if (options.variant === 'planetRight') {
    // Showcase Saturn & its blazing crystal rings at full unclipped 16:9 splendor!
    if (assets.planetImg) {
      const sw = 680;
      const sh = sw / saturnAspect;
      const sx = W - sw + 95;
      const sy = -22;
      drawCelestialBody(ctx, assets.planetImg, sx, sy, sw, sh, 0.96, {
        brightness: 1.4,
        contrast: 1.24,
        bloomColor: '224,242,254',
        bloomRadius: 310,
        doubleBloom: true,
        feather: 0.72,
      });
      drawSaturnRingSparkles(ctx, sx, sy, sw, sh, 1.0);
    }
    if (assets.moonImg) {
      const mw = 290;
      const mx = -55;
      const my = H - 235;
      drawCelestialBody(ctx, assets.moonImg, mx, my, mw, mw, 0.85, {
        brightness: 1.3,
        contrast: 1.18,
        bloomColor: '255,255,255',
        bloomRadius: 175,
        doubleBloom: true,
        feather: 0.74,
      });
      drawMoonRimSparkles(ctx, mx, my, mw, mw, 0.9);
    }
  } else if (options.variant === 'moonCorner') {
    if (assets.moonImg) {
      const mw = 460;
      const mx = W - 365;
      const my = -65;
      drawCelestialBody(ctx, assets.moonImg, mx, my, mw, mw, 0.98, {
        brightness: 1.36,
        contrast: 1.22,
        bloomColor: '255,255,255',
        bloomRadius: 265,
        doubleBloom: true,
        feather: 0.75,
      });
      drawMoonRimSparkles(ctx, mx, my, mw, mw, 1.0);
    }
    if (assets.planetImg) {
      const sw = 390;
      const sh = sw / saturnAspect;
      const sx = -40;
      const sy = H - sh + 25;
      drawCelestialBody(ctx, assets.planetImg, sx, sy, sw, sh, 0.86, {
        brightness: 1.35,
        contrast: 1.22,
        bloomColor: '186,230,253',
        bloomRadius: 200,
        doubleBloom: true,
        feather: 0.72,
      });
      drawSaturnRingSparkles(ctx, sx, sy, sw, sh, 0.95);
    }
  } else {
    // nebulaClean: balanced radiant Moon top-right + Saturn bottom-right so EVERY slide shines!
    if (assets.moonImg) {
      const mw = 390;
      const mx = W - 320;
      const my = -70;
      drawCelestialBody(ctx, assets.moonImg, mx, my, mw, mw, 0.92, {
        brightness: 1.34,
        contrast: 1.22,
        bloomColor: '255,255,255',
        bloomRadius: 230,
        doubleBloom: true,
        feather: 0.75,
      });
      drawMoonRimSparkles(ctx, mx, my, mw, mw, 0.96);
    }
    if (assets.planetImg) {
      const sw = 440;
      const sh = sw / saturnAspect;
      const sx = W - sw + 55;
      const sy = H - sh + 20;
      drawCelestialBody(ctx, assets.planetImg, sx, sy, sw, sh, 0.88, {
        brightness: 1.36,
        contrast: 1.22,
        bloomColor: '186,230,253',
        bloomRadius: 210,
        doubleBloom: true,
        feather: 0.72,
      });
      drawSaturnRingSparkles(ctx, sx, sy, sw, sh, 0.95);
    }
  }

  // Dense, blazing twinkling pinpoint starfield
  const rand = seededRand(options.seed);
  for (let i = 0; i < 230; i++) {
    const sx = rand() * W;
    const sy = rand() * H;
    const sr = 0.75 + rand() * 2.1;
    const alpha = 0.55 + rand() * 0.45;
    ctx.fillStyle =
      i % 5 === 0
        ? `rgba(186,230,253,${alpha})`
        : i % 8 === 0
        ? `rgba(224,242,254,${alpha})`
        : `rgba(255,255,255,${alpha})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hyper-bright sparkling 4-point diamond stars across the entire slide frame
  const diamondStarCount =
    options.variant === 'heroMoon' || options.variant === 'closingMoon' ? 38 : 26;
  for (let i = 0; i < diamondStarCount; i++) {
    const dx = 22 + rand() * (W - 44);
    const dy = 18 + rand() * (H - 36);
    const dr = 8 + rand() * 14;
    const tint = i % 3 === 0 ? '186,230,253' : '255,255,255';
    drawFourPointStar(ctx, dx, dy, dr, 0.88 + rand() * 0.12, tint, i % 2 === 0);
  }

  // Highlighted faceted floating CRYSTAL DIAMONDS framing the sky!
  if (options.variant === 'heroMoon') {
    drawFacetedDiamond(ctx, 118, 92, 16, 0.98, -14);
    drawFacetedDiamond(ctx, 642, 66, 20, 1.0, 10);
    drawFacetedDiamond(ctx, 795, 290, 14, 0.92, -18);
    drawFacetedDiamond(ctx, 1190, 108, 17, 0.96, 16);
    drawFacetedDiamond(ctx, 725, 625, 16, 0.95, -8);
    drawFacetedDiamond(ctx, 1218, 560, 19, 0.98, 12);
    drawFacetedDiamond(ctx, 66, 610, 13, 0.88, -22);
  } else if (options.variant === 'closingMoon') {
    drawFacetedDiamond(ctx, 190, 130, 19, 1.0, -14);
    drawFacetedDiamond(ctx, 1090, 128, 20, 1.0, 12);
    drawFacetedDiamond(ctx, 355, 235, 14, 0.92, 18);
    drawFacetedDiamond(ctx, 925, 232, 14, 0.92, -16);
    drawFacetedDiamond(ctx, 140, 560, 17, 0.94, 10);
    drawFacetedDiamond(ctx, 1145, 580, 19, 0.98, -12);
  } else {
    drawFacetedDiamond(ctx, 1212, 48, 16, 0.96, 12);
    drawFacetedDiamond(ctx, 42, 52, 14, 0.92, -14);
    drawFacetedDiamond(ctx, 44, 668, 14, 0.9, 16);
    drawFacetedDiamond(ctx, 1228, 664, 15, 0.94, -10);
    drawFacetedDiamond(ctx, 960 + rand() * 140, 42 + rand() * 24, 12, 0.9, -18);
  }

  // Intense luminous crystal falling shooting stars
  if (options.variant === 'heroMoon') {
    drawShootingStar(ctx, 185, 118, 250, 26, 1.0);
    drawShootingStar(ctx, 710, 76, 270, 24, 1.0);
    drawShootingStar(ctx, 975, 205, 195, 27, 1.0);
    drawShootingStar(ctx, 390, 595, 210, 25, 0.96);
    drawShootingStar(ctx, 640, 395, 165, 28, 0.9);
    drawShootingStar(ctx, 1110, 515, 190, 24, 0.95);
  } else if (options.variant === 'closingMoon') {
    drawShootingStar(ctx, 165, 158, 250, 24, 1.0);
    drawShootingStar(ctx, 885, 124, 260, 26, 1.0);
    drawShootingStar(ctx, 290, 590, 205, 25, 0.96);
    drawShootingStar(ctx, 985, 505, 200, 24, 0.95);
    drawShootingStar(ctx, 560, 88, 175, 26, 0.92);
  } else {
    drawShootingStar(ctx, 220 + rand() * 240, 62 + rand() * 44, 220, 25, 0.98);
    drawShootingStar(ctx, 810 + rand() * 200, 88 + rand() * 68, 210, 26, 0.96);
    drawShootingStar(ctx, 480 + rand() * 220, 625 + rand() * 48, 175, 24, 0.88);
  }

  return canvas.toDataURL('image/jpeg', 0.93);
}

/** Crop portrait smoothly with object-top framing + subtle dark bottom gradient for crisp overlay. */
export function createCroppedPortraitDataUrl(
  img: HTMLImageElement | null,
  targetW = 420,
  targetH = 320,
): string | null {
  if (!img) return null;
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const imgRatio = img.width / img.height;
  const targetRatio = targetW / targetH;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > targetRatio) {
    sw = img.height * targetRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / targetRatio;
    sy = 0; // Keep head/face cleanly at top (object-top)
  }

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);

  // Subtle bottom fade to obsidian black so white italic titles shine effortlessly
  const fade = ctx.createLinearGradient(0, targetH * 0.45, 0, targetH);
  fade.addColorStop(0, 'rgba(0,0,0,0)');
  fade.addColorStop(1, 'rgba(2,4,10,0.88)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, targetW, targetH);

  return canvas.toDataURL('image/jpeg', 0.92);
}

/** Render a glowing, diamond-highlighted AI agent symbol to high-DPI PNG data URL. */
export function renderEmblemDataUrl(key: EmblemKey): string {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const cx = S / 2;
  const cy = S / 2;

  const isSecurity =
    key === 'sentinel' || key === 'cipher' || key === 'aegis' || key === 'veritas';
  const isGrowth = key === 'sales' || key === 'marketing' || key === 'finance' || key === 'operations' || key === 'support';

  const glowRgb = isSecurity ? '56,189,248' : isGrowth ? '52,211,153' : '255,255,255';
  const strokeHex = isSecurity ? '#bae6fd' : isGrowth ? '#a7f3d0' : '#ffffff';

  // Radiant diamond aura backdrop
  const aura = ctx.createRadialGradient(cx, cy, 6, cx, cy, 118);
  aura.addColorStop(0, `rgba(${glowRgb},0.55)`);
  aura.addColorStop(0.45, `rgba(${glowRgb},0.2)`);
  aura.addColorStop(1, `rgba(${glowRgb},0)`);
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, S, S);

  // Outer glowing crystal ring
  ctx.save();
  ctx.strokeStyle = `rgba(${glowRgb},0.55)`;
  ctx.lineWidth = 3;
  ctx.shadowColor = `rgba(${glowRgb},0.95)`;
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(cx, cy, 98, 0, Math.PI * 2);
  ctx.stroke();

  // Sharp inner highlighted symbol geometry
  ctx.strokeStyle = strokeHex;
  ctx.fillStyle = `rgba(${glowRgb},0.14)`;
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = 14;

  switch (key) {
    case 'core': {
      ctx.beginPath();
      ctx.ellipse(cx, cy, 80, 32, Math.PI / 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, cy, 80, 32, -Math.PI / 5, 0, Math.PI * 2);
      ctx.stroke();
      drawFourPointStar(ctx, cx, cy, 52, 1, '255,255,255');
      break;
    }
    case 'sentinel': {
      ctx.beginPath();
      ctx.moveTo(cx, 44);
      ctx.lineTo(202, 72);
      ctx.lineTo(202, 134);
      ctx.quadraticCurveTo(202, 186, cx, 214);
      ctx.quadraticCurveTo(54, 186, 54, 134);
      ctx.lineTo(54, 72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Eye shape
      ctx.beginPath();
      ctx.moveTo(82, 126);
      ctx.quadraticCurveTo(cx, 88, 174, 126);
      ctx.quadraticCurveTo(cx, 164, 82, 126);
      ctx.closePath();
      ctx.stroke();
      drawFourPointStar(ctx, cx, 126, 20, 1, '186,230,253');
      break;
    }
    case 'cipher': {
      ctx.strokeRect(78, 114, 100, 76);
      ctx.fillRect(78, 114, 100, 76);
      ctx.beginPath();
      ctx.arc(cx, 108, 30, Math.PI, 0, false);
      ctx.stroke();
      drawFourPointStar(ctx, cx, 152, 16, 1, '186,230,253');
      break;
    }
    case 'aegis': {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 2;
        const px = cx + Math.cos(a) * 76;
        const py = cy + Math.sin(a) * 76;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(84, cy);
      ctx.lineTo(172, cy);
      ctx.moveTo(cx, 84);
      ctx.lineTo(cx, 172);
      ctx.stroke();
      drawFourPointStar(ctx, cx, cy, 18, 1, '186,230,253');
      break;
    }
    case 'veritas': {
      ctx.beginPath();
      ctx.arc(cx, cy, 72, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(84, 130);
      ctx.lineTo(116, 162);
      ctx.lineTo(174, 96);
      ctx.stroke();
      drawFourPointStar(ctx, cx, 56, 14, 1, '186,230,253');
      break;
    }
    case 'marketing': {
      ctx.beginPath();
      ctx.moveTo(cx, 54);
      ctx.lineTo(194, cy);
      ctx.lineTo(cx, 202);
      ctx.lineTo(62, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, 86);
      ctx.lineTo(162, cy);
      ctx.lineTo(cx, 170);
      ctx.lineTo(94, cy);
      ctx.closePath();
      ctx.stroke();
      drawFourPointStar(ctx, cx, cy, 20, 1, '167,243,208');
      break;
    }
    case 'sales': {
      ctx.beginPath();
      ctx.moveTo(cx, 52);
      ctx.lineTo(192, 184);
      ctx.lineTo(cx, 152);
      ctx.lineTo(64, 184);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, 52);
      ctx.lineTo(cx, 204);
      ctx.stroke();
      drawFourPointStar(ctx, cx, 120, 18, 1, '167,243,208');
      break;
    }
    case 'research': {
      ctx.beginPath();
      ctx.ellipse(cx, cy, 78, 34, 0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawFourPointStar(ctx, cx, cy, 22, 1);
      break;
    }
    case 'product': {
      // Isometric cube prism
      ctx.beginPath();
      ctx.moveTo(cx, 54);
      ctx.lineTo(192, 92);
      ctx.lineTo(192, 166);
      ctx.lineTo(cx, 204);
      ctx.lineTo(64, 166);
      ctx.lineTo(64, 92);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(64, 92);
      ctx.lineTo(cx, 130);
      ctx.lineTo(192, 92);
      ctx.moveTo(cx, 130);
      ctx.lineTo(cx, 204);
      ctx.stroke();
      drawFourPointStar(ctx, cx, 94, 16, 1);
      break;
    }
    case 'webdev': {
      // Crisp code brackets + core star
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(96, 86);
      ctx.lineTo(56, cy);
      ctx.lineTo(96, 170);
      ctx.moveTo(160, 86);
      ctx.lineTo(200, cy);
      ctx.lineTo(160, 170);
      ctx.moveTo(138, 72);
      ctx.lineTo(118, 184);
      ctx.stroke();
      drawFourPointStar(ctx, cx, cy, 18, 1);
      break;
    }
    case 'support': {
      // Connected shield rings
      ctx.beginPath();
      ctx.arc(cx, cy, 70, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 38, 0, Math.PI * 2);
      ctx.stroke();
      drawFourPointStar(ctx, cx, cy, 19, 1, '167,243,208');
      break;
    }
    case 'finance': {
      // Diamond ledger bars
      ctx.beginPath();
      ctx.moveTo(cx, 54);
      ctx.lineTo(190, cy);
      ctx.lineTo(cx, 202);
      ctx.lineTo(66, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(100, 152);
      ctx.lineTo(100, 122);
      ctx.moveTo(cx, 152);
      ctx.lineTo(cx, 94);
      ctx.moveTo(156, 152);
      ctx.lineTo(156, 108);
      ctx.stroke();
      break;
    }
    case 'operations': {
      // Interlocking triad triangles
      ctx.beginPath();
      ctx.moveTo(cx, 58);
      ctx.lineTo(190, 178);
      ctx.lineTo(66, 178);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, 198);
      ctx.lineTo(176, 86);
      ctx.lineTo(80, 86);
      ctx.closePath();
      ctx.stroke();
      drawFourPointStar(ctx, cx, cy, 18, 1, '167,243,208');
      break;
    }
    case 'strategy': {
      // Compass Northstar
      drawFourPointStar(ctx, cx, cy, 74, 0.98, '255,255,255');
      ctx.beginPath();
      ctx.arc(cx, cy, 62, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
  }

  ctx.restore();

  // Tiny corner diamond twinkle for extra brilliance
  drawFourPointStar(ctx, 192, 64, 14, 0.95);
  return canvas.toDataURL('image/png');
}

export async function loadAllCosmicAssets(): Promise<LoadedCosmicAssets> {
  const [nebulaImg, moonImg, planetImg, ceoImg, cooImg] = await Promise.all([
    loadImage(IMAGE_PATHS.nebula),
    loadImage(IMAGE_PATHS.moon),
    loadImage(IMAGE_PATHS.planet),
    loadImage(IMAGE_PATHS.ceo),
    loadImage(IMAGE_PATHS.coo),
  ]);

  const keys: EmblemKey[] = [
    'core',
    'marketing',
    'sales',
    'research',
    'product',
    'webdev',
    'support',
    'finance',
    'operations',
    'strategy',
    'sentinel',
    'cipher',
    'aegis',
    'veritas',
  ];

  const emblems = {} as Record<EmblemKey, string>;
  keys.forEach((k) => {
    emblems[k] = renderEmblemDataUrl(k);
  });

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // proceed gracefully if font loading promise rejects
    }
  }

  return {
    nebulaImg,
    moonImg,
    planetImg,
    ceoPortraitUrl: createCroppedPortraitDataUrl(ceoImg, 460, 260),
    cooPortraitUrl: createCroppedPortraitDataUrl(cooImg, 460, 260),
    emblems,
  };
}

/**
 * Render diamond-bright true cursive calligraphy headline to a high-DPI transparent PNG
 * so PowerPoint always shows the exact glowing calligraphy with zero missing fonts.
 */
export function renderDiamondTitleDataUrl(
  text: string,
  options?: {
    widthPx?: number;
    heightPx?: number;
    fontSizePx?: number;
    align?: 'left' | 'center';
    style?: 'cursive' | 'boldCursive';
  },
): string {
  const W = options?.widthPx ?? 1800;
  const H = options?.heightPx ?? 130;
  const fontSize = options?.fontSizePx ?? 78;
  const align = options?.align ?? 'left';
  const style = options?.style ?? 'cursive';

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const fontStack =
    style === 'cursive'
      ? `${fontSize}px "Great Vibes", "Playfair Display", Georgia, cursive`
      : `italic 800 ${fontSize}px "Playfair Display", Georgia, serif`;

  ctx.font = fontStack;
  ctx.textBaseline = 'middle';
  ctx.textAlign = align;

  const lines = text.split('\n');
  const lineHeight = fontSize * 1.15;
  const startY = H / 2 - ((lines.length - 1) * lineHeight) / 2;
  const x = align === 'center' ? W / 2 : 26;

  // Metallic diamond pearl gradient fill
  const grad = ctx.createLinearGradient(0, 0, W * 0.85, H);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.24, '#e0f2fe');
  grad.addColorStop(0.45, '#ffffff');
  grad.addColorStop(0.68, '#bae6fd');
  grad.addColorStop(0.86, '#ffffff');
  grad.addColorStop(1, '#f8fafc');

  lines.forEach((line, idx) => {
    const y = startY + idx * lineHeight;

    // Layer 1: Wide ice-diamond radiance halo
    ctx.save();
    ctx.shadowColor = 'rgba(186, 230, 253, 0.9)';
    ctx.shadowBlur = 28;
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillText(line, x, y);
    ctx.restore();

    // Layer 2: Intense pure white glow core
    ctx.save();
    ctx.shadowColor = 'rgba(255, 255, 255, 1)';
    ctx.shadowBlur = 12;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = style === 'cursive' ? 1.8 : 0.8;
    ctx.strokeText(line, x, y);
    ctx.fillStyle = grad;
    ctx.fillText(line, x, y);
    ctx.restore();

    // Layer 3: Subtle sparkling diamond glints near text width
    const measured = ctx.measureText(line).width;
    const leftEdge = align === 'center' ? x - measured / 2 : x;
    drawFourPointStar(ctx, Math.min(W - 30, leftEdge + measured * 0.14), y - fontSize * 0.28, 12, 0.92, '255,255,255');
    drawFourPointStar(ctx, Math.min(W - 26, leftEdge + measured * 0.86), y - fontSize * 0.18, 14, 0.95, '186,230,253');
    if (style === 'cursive' && lines.length > 1 && idx === 0) {
      drawFourPointStar(ctx, Math.min(W - 26, leftEdge + measured * 0.52), y - fontSize * 0.36, 11, 0.88, '255,255,255');
    }
  });

  return canvas.toDataURL('image/png');
}

