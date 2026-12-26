import * as THREE from 'three';

// Deterministic pseudo-random helper so textures stay crisp & consistent across reloads
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex) {
  const c = hex.replace('#', '');
  const n = parseInt(c, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function rgbStr(r, g, b) {
  return `rgb(${clampByte(r)},${clampByte(g)},${clampByte(b)})`;
}

function configureTexture(canvas, { repeatX = 1, repeatY = 1, isColor = true, maxAnisotropy = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates exterior trowel stucco / plaster albedo + bump + roughness maps.
 */
export function createPlasterMaps(baseHex, { contrast = 14, pores = 900, boardForm = false, seed = 101 } = {}) {
  const size = 512;
  const rng = mulberry32(seed);
  const base = hexToRgb(baseHex);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, size, size);

  // Soft cloudy trowel mottling
  for (let i = 0; i < 60; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 24 + rng() * 96;
    const delta = (rng() - 0.5) * contrast * 1.4;
    const grad = cCtx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(${clampByte(base.r + delta)},${clampByte(base.g + delta)},${clampByte(base.b + delta)},0.22)`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    cCtx.fillStyle = grad;
    cCtx.fillRect(x - r, y - r, r * 2, r * 2);

    const bVal = clampByte(128 + delta * 1.8);
    const bGrad = bCtx.createRadialGradient(x, y, 0, x, y, r);
    bGrad.addColorStop(0, `rgba(${bVal},${bVal},${bVal},0.18)`);
    bGrad.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = bGrad;
    bCtx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Fine mineral grain
  for (let i = 0; i < pores; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const sz = 1 + rng() * 2.2;
    const d = (rng() - 0.5) * contrast * 1.6;
    cCtx.fillStyle = `rgba(${clampByte(base.r + d)},${clampByte(base.g + d)},${clampByte(base.b + d)},0.32)`;
    cCtx.fillRect(x, y, sz, sz);
    const bv = clampByte(128 + d * 2.2);
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.36)`;
    bCtx.fillRect(x, y, sz, sz);
  }

  // Optional architectural fair-faced concrete panel seams & tie holes
  if (boardForm) {
    cCtx.strokeStyle = `rgba(${clampByte(base.r - 36)},${clampByte(base.g - 36)},${clampByte(base.b - 36)},0.48)`;
    cCtx.lineWidth = 2;
    bCtx.strokeStyle = 'rgb(70,70,70)';
    bCtx.lineWidth = 2.5;

    for (let y = 0; y <= size; y += 128) {
      cCtx.beginPath(); cCtx.moveTo(0, y); cCtx.lineTo(size, y); cCtx.stroke();
      bCtx.beginPath(); bCtx.moveTo(0, y); bCtx.lineTo(size, y); bCtx.stroke();
    }
    for (let x = 0; x <= size; x += 256) {
      cCtx.beginPath(); cCtx.moveTo(x, 0); cCtx.lineTo(x, size); cCtx.stroke();
      bCtx.beginPath(); bCtx.moveTo(x, 0); bCtx.lineTo(x, size); bCtx.stroke();
    }
    // Formwork tie cones
    const holes = [
      [42, 64], [214, 64], [298, 64], [470, 64],
      [42, 192], [214, 192], [298, 192], [470, 192],
      [42, 320], [214, 320], [298, 320], [470, 320],
      [42, 448], [214, 448], [298, 448], [470, 448],
    ];
    holes.forEach(([hx, hy]) => {
      cCtx.fillStyle = `rgba(${clampByte(base.r - 48)},${clampByte(base.g - 48)},${clampByte(base.b - 48)},0.58)`;
      cCtx.beginPath(); cCtx.arc(hx, hy, 4.2, 0, Math.PI * 2); cCtx.fill();
      bCtx.fillStyle = 'rgb(30,30,30)';
      bCtx.beginPath(); bCtx.arc(hx, hy, 4.5, 0, Math.PI * 2); bCtx.fill();
    });
  }

  return {
    map: configureTexture(colorCanvas, { isColor: true }),
    bumpMap: configureTexture(bumpCanvas, { isColor: false }),
  };
}

/**
 * Generates realistic architectural stone cladding / ashlar / ledger stacked stone maps.
 */
export function createStoneMaps(baseHex, {
  mortarHex = '#cfc7b9',
  rows = 8,
  cols = 3,
  stacked = false,
  porous = false,
  variation = 22,
  seed = 202,
} = {}) {
  const size = 512;
  const rng = mulberry32(seed);
  const base = hexToRgb(baseHex);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  cCtx.fillStyle = mortarHex;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = 'rgb(65,65,65)';
  bCtx.fillRect(0, 0, size, size);

  const rowH = size / rows;
  const gap = stacked ? 2.5 : 4;

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const rowCols = stacked ? cols + Math.floor(rng() * 2) : cols;
    const offset = (r % 2 === 1 ? 0.5 : 0) * (size / rowCols) + (stacked ? (rng() - 0.5) * 40 : 0);

    // Draw wrapping horizontally so tiles seam cleanly
    for (let c = -1; c <= rowCols + 1; c++) {
      const w = size / rowCols;
      const x = c * w + offset;
      const vShift = (rng() - 0.5) * variation * 2;
      const warmShift = (rng() - 0.5) * 12;

      const br = base.r + vShift + warmShift;
      const bg = base.g + vShift + warmShift * 0.4;
      const bb = base.b + vShift - warmShift * 0.3;

      cCtx.fillStyle = rgbStr(br, bg, bb);
      cCtx.fillRect(x + gap * 0.5, y + gap * 0.5, w - gap, rowH - gap);

      // Subtle bevel/relief height per stone
      const stoneHeight = clampByte(145 + (rng() - 0.5) * (stacked ? 85 : 35));
      bCtx.fillStyle = `rgb(${stoneHeight},${stoneHeight},${stoneHeight})`;
      bCtx.fillRect(x + gap * 0.5, y + gap * 0.5, w - gap, rowH - gap);

      // Horizontal sedimentary striations
      const streaks = stacked ? 4 : 6;
      for (let s = 0; s < streaks; s++) {
        const sy = y + gap + rng() * (rowH - gap * 2);
        const sd = (rng() - 0.5) * 20;
        cCtx.fillStyle = `rgba(${clampByte(br + sd)},${clampByte(bg + sd)},${clampByte(bb + sd)},0.28)`;
        cCtx.fillRect(x + gap * 0.5, sy, w - gap, 1.5 + rng() * 3.5);
      }

      // Natural stone pores (for laterite / travertine)
      if (porous) {
        const count = 24;
        for (let p = 0; p < count; p++) {
          const px = x + gap + rng() * (w - gap * 2);
          const py = y + gap + rng() * (rowH - gap * 2);
          const pr = 1 + rng() * 3.2;
          cCtx.fillStyle = `rgba(${clampByte(br - 46)},${clampByte(bg - 42)},${clampByte(bb - 38)},0.42)`;
          cCtx.beginPath();
          cCtx.ellipse(px, py, pr * 1.4, pr * 0.8, 0, 0, Math.PI * 2);
          cCtx.fill();

          bCtx.fillStyle = 'rgb(75,75,75)';
          bCtx.beginPath();
          bCtx.ellipse(px, py, pr * 1.4, pr * 0.8, 0, 0, Math.PI * 2);
          bCtx.fill();
        }
      }
    }
  }

  return {
    map: configureTexture(colorCanvas, { isColor: true }),
    bumpMap: configureTexture(bumpCanvas, { isColor: false }),
  };
}

/**
 * Generates realistic architectural timber / WPC wood grain with plank seams.
 */
export function createWoodMaps(baseHex, { plankCount = 8, seed = 303, grainStrength = 24 } = {}) {
  const size = 512;
  const rng = mulberry32(seed);
  const base = hexToRgb(baseHex);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  const plankW = size / plankCount;

  for (let p = 0; p < plankCount; p++) {
    const px = p * plankW;
    const toneShift = (rng() - 0.5) * 18;
    const pr = base.r + toneShift;
    const pg = base.g + toneShift * 0.85;
    const pb = base.b + toneShift * 0.7;

    cCtx.fillStyle = rgbStr(pr, pg, pb);
    cCtx.fillRect(px, 0, plankW, size);

    bCtx.fillStyle = 'rgb(142,142,142)';
    bCtx.fillRect(px, 0, plankW, size);

    // Fine longitudinal wood grain lines
    const phase = rng() * Math.PI * 2;
    for (let x = 0; x < plankW; x += 2) {
      const wave = Math.sin((x / plankW) * Math.PI * (3 + rng() * 2) + phase);
      const streak = wave * grainStrength * 0.45 + (rng() - 0.5) * grainStrength * 0.55;
      cCtx.fillStyle = `rgba(${clampByte(pr + streak)},${clampByte(pg + streak * 0.82)},${clampByte(pb + streak * 0.65)},0.55)`;
      cCtx.fillRect(px + x, 0, 2, size);

      const bv = clampByte(138 + streak * 1.4);
      bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.45)`;
      bCtx.fillRect(px + x, 0, 2, size);
    }

    // Occasional soft organic fiber curve
    for (let k = 0; k < 5; k++) {
      const sx = px + 6 + rng() * (plankW - 12);
      const sy = rng() * size;
      const len = 60 + rng() * 140;
      cCtx.strokeStyle = `rgba(${clampByte(pr - 34)},${clampByte(pg - 28)},${clampByte(pb - 22)},0.22)`;
      cCtx.lineWidth = 1.4;
      cCtx.beginPath();
      cCtx.moveTo(sx, sy);
      cCtx.bezierCurveTo(sx + (rng() - 0.5) * 14, sy + len * 0.3, sx + (rng() - 0.5) * 14, sy + len * 0.7, sx, sy + len);
      cCtx.stroke();
    }

    // Plank seam
    cCtx.fillStyle = `rgba(${clampByte(pr - 55)},${clampByte(pg - 48)},${clampByte(pb - 40)},0.65)`;
    cCtx.fillRect(px, 0, 2, size);
    bCtx.fillStyle = 'rgb(45,45,45)';
    bCtx.fillRect(px, 0, 2.5, size);
  }

  return {
    map: configureTexture(colorCanvas, { isColor: true }),
    bumpMap: configureTexture(bumpCanvas, { isColor: false }),
  };
}

/**
 * Generates brushed metallic / powder-coated micro grain map.
 */
export function createMetalMaps(baseHex, { brushed = true, seed = 404 } = {}) {
  const size = 256;
  const rng = mulberry32(seed);
  const base = hexToRgb(baseHex);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, size, size);

  if (brushed) {
    for (let y = 0; y < size; y++) {
      const d = (rng() - 0.5) * 14;
      cCtx.fillStyle = `rgba(${clampByte(base.r + d)},${clampByte(base.g + d)},${clampByte(base.b + d)},0.35)`;
      cCtx.fillRect(0, y, size, 1);
      const bv = clampByte(128 + d * 2);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(0, y, size, 1);
    }
  } else {
    for (let i = 0; i < 1200; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const d = (rng() - 0.5) * 10;
      cCtx.fillStyle = `rgba(${clampByte(base.r + d)},${clampByte(base.g + d)},${clampByte(base.b + d)},0.25)`;
      cCtx.fillRect(x, y, 2, 2);
    }
  }

  return {
    map: configureTexture(colorCanvas, { isColor: true }),
    bumpMap: configureTexture(bumpCanvas, { isColor: false }),
  };
}

/**
 * Generates geometric Indian modernist laser-cut jali alpha map so shadows pierce cleanly through!
 */
export function createJaliAlphaMap() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // White = solid frame, Black = perforated cutout
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#000000';
  const cells = 4;
  const step = size / cells;

  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const cx = (c + 0.5) * step;
      const cy = (r + 0.5) * step;
      const rad = step * 0.36;

      // Central chamfered diamond cutout
      ctx.beginPath();
      ctx.moveTo(cx, cy - rad);
      ctx.lineTo(cx + rad * 0.55, cy - rad * 0.55);
      ctx.lineTo(cx + rad, cy);
      ctx.lineTo(cx + rad * 0.55, cy + rad * 0.55);
      ctx.lineTo(cx, cy + rad);
      ctx.lineTo(cx - rad * 0.55, cy + rad * 0.55);
      ctx.lineTo(cx - rad, cy);
      ctx.lineTo(cx - rad * 0.55, cy - rad * 0.55);
      ctx.closePath();
      ctx.fill();

      // Corner petal cutouts
      const cornerOff = step * 0.44;
      const petal = step * 0.14;
      [
        [-cornerOff, -cornerOff],
        [cornerOff, -cornerOff],
        [cornerOff, cornerOff],
        [-cornerOff, cornerOff],
      ].forEach(([ox, oy]) => {
        ctx.beginPath();
        ctx.arc(cx + ox, cy + oy, petal, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  // Crisp inner ribs inside each cutout for traditional jaali depth
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const cx = (c + 0.5) * step;
      const cy = (r + 0.5) * step;
      ctx.beginPath();
      ctx.arc(cx, cy, step * 0.16, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const tex = configureTexture(canvas, { isColor: false });
  return tex;
}

/**
 * Generates modern tiled driveway / courtyard paving with clean mortar joints.
 */
export function createPavingMaps(baseHex, { tileSize = 128, jointColor = '#3f4144', seed = 505 } = {}) {
  const size = 512;
  const rng = mulberry32(seed);
  const base = hexToRgb(baseHex);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  cCtx.fillStyle = jointColor;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(50,50,50)';
  bCtx.fillRect(0, 0, size, size);

  const rows = size / tileSize;
  const cols = size / tileSize;
  const gap = 5;

  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (tileSize * 0.5);
    for (let c = -1; c <= cols + 1; c++) {
      const x = c * tileSize + off;
      const y = r * tileSize;
      const v = (rng() - 0.5) * 18;
      cCtx.fillStyle = rgbStr(base.r + v, base.g + v, base.b + v);
      cCtx.fillRect(x + gap, y + gap, tileSize - gap * 2, tileSize - gap * 2);

      const bv = clampByte(155 + (rng() - 0.5) * 28);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + gap, y + gap, tileSize - gap * 2, tileSize - gap * 2);

      // Subtle stone flecks
      for (let i = 0; i < 40; i++) {
        const fx = x + gap + rng() * (tileSize - gap * 2);
        const fy = y + gap + rng() * (tileSize - gap * 2);
        const fd = (rng() - 0.5) * 22;
        cCtx.fillStyle = `rgba(${clampByte(base.r + v + fd)},${clampByte(base.g + v + fd)},${clampByte(base.b + v + fd)},0.32)`;
        cCtx.fillRect(fx, fy, 2 + rng() * 3, 2 + rng() * 3);
      }
    }
  }

  return {
    map: configureTexture(colorCanvas, { isColor: true }),
    bumpMap: configureTexture(bumpCanvas, { isColor: false }),
  };
}

/**
 * Generates lush soft courtyard lawn grass texture.
 */
export function createGrassTexture() {
  const size = 512;
  const rng = mulberry32(606);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#5e7c4c';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 90; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 20 + rng() * 70;
    const d = (rng() - 0.5) * 22;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(${clampByte(94 + d)},${clampByte(126 + d * 1.1)},${clampByte(74 + d)},0.28)`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  for (let i = 0; i < 5000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const d = (rng() - 0.5) * 34;
    ctx.fillStyle = `rgba(${clampByte(88 + d)},${clampByte(122 + d * 1.2)},${clampByte(68 + d)},0.45)`;
    ctx.fillRect(x, y, 1.5, 4 + rng() * 4);
  }

  return configureTexture(canvas, { isColor: true, repeatX: 6, repeatY: 6 });
}
