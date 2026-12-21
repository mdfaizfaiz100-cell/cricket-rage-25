// Ultra-detailed procedural PBR CanvasTextures: grass, pitch cracks, faces, woven jerseys, willow bat, stadium seating & IBL env map

import * as THREE from 'three';

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function createOutfieldTextures(color1 = '#217a36', color2 = '#19662b') {
  const size = 1024;
  const cMap = document.createElement('canvas');
  cMap.width = cMap.height = size;
  const ctx = cMap.getContext('2d');

  const cBump = document.createElement('canvas');
  cBump.width = cBump.height = 512;
  const bctx = cBump.getContext('2d');

  // Dual-axis stadium cross-hatch mowing stripes (like Lord's / MCG / Narendra Modi Stadium)
  const stripes = 20;
  const sw = size / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? color1 : color2;
    ctx.fillRect(i * sw, 0, sw + 1, size);
  }

  for (let j = 0; j < stripes; j++) {
    ctx.fillStyle = j % 2 === 0 ? 'rgba(255,255,240,0.045)' : 'rgba(0,18,6,0.05)';
    ctx.fillRect(0, j * sw, size, sw + 1);
  }

  // Subtle infield foot-traffic wear ring
  const wear = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.25);
  wear.addColorStop(0, 'rgba(130, 118, 72, 0.16)');
  wear.addColorStop(0.65, 'rgba(110, 115, 68, 0.05)');
  wear.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = wear;
  ctx.fillRect(0, 0, size, size);

  // Dense individual grass blade flecks
  for (let i = 0; i < 24000; i++) {
    const x = hash(i) * size;
    const y = hash(i + 9999) * size;
    const h = 2 + hash(i + 333) * 4;
    const bright = hash(i + 77) > 0.5;
    ctx.fillStyle = bright ? 'rgba(145, 210, 105, 0.11)' : 'rgba(10, 42, 16, 0.14)';
    ctx.fillRect(x, y, 1.4, h);
  }

  // Outer perimeter shade vignette
  const vig = ctx.createRadialGradient(size / 2, size / 2, size * 0.30, size / 2, size / 2, size * 0.52);
  vig.addColorStop(0, 'rgba(255,255,255,0.02)');
  vig.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, size, size);

  // Bump map for realistic matte blade micro-relief
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16000; i++) {
    const x = hash(i * 1.7) * 512;
    const y = hash(i * 2.3) * 512;
    const v = 90 + Math.floor(hash(i + 55) * 90);
    bctx.fillStyle = `rgb(${v},${v},${v})`;
    bctx.fillRect(x, y, 1.5, 2.5);
  }

  const map = new THREE.CanvasTexture(cMap);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(8, 8);

  return { map, bumpMap };
}

export function createPitchTextures() {
  const w = 512;
  const h = 2048;
  const cMap = document.createElement('canvas');
  cMap.width = w;
  cMap.height = h;
  const ctx = cMap.getContext('2d');

  const cBump = document.createElement('canvas');
  cBump.width = w;
  cBump.height = h;
  const bctx = cBump.getContext('2d');

  // Dry rolled natural clay strip transitioning softly into green grass fringes
  const baseGrad = ctx.createLinearGradient(0, 0, w, 0);
  baseGrad.addColorStop(0.00, '#3e6e2c');
  baseGrad.addColorStop(0.06, '#7b784b');
  baseGrad.addColorStop(0.14, '#c0a378');
  baseGrad.addColorStop(0.32, '#cdb389');
  baseGrad.addColorStop(0.50, '#d8c098');
  baseGrad.addColorStop(0.68, '#cdb389');
  baseGrad.addColorStop(0.86, '#c0a378');
  baseGrad.addColorStop(0.94, '#7b784b');
  baseGrad.addColorStop(1.00, '#3e6e2c');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const edgeFactor = Math.abs(x / w - 0.5) * 2;
    if (edgeFactor > 0.72 || Math.random() < 0.14) {
      ctx.fillStyle = 'rgba(72, 112, 46, 0.22)';
      ctx.fillRect(x, y, 2, 4);
    } else {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(92, 68, 42, 0.14)' : 'rgba(248, 232, 200, 0.16)';
      ctx.fillRect(x, y, 2.5, 2.5);
    }
    const bv = 110 + Math.floor(Math.random() * 40);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, 2, 2);
  }

  // Authentic dry pitch cracks radiating down good-length areas
  ctx.strokeStyle = 'rgba(78, 56, 36, 0.44)';
  bctx.strokeStyle = '#323232';
  for (let c = 0; c < 46; c++) {
    let cx = w * (0.18 + Math.random() * 0.64);
    let cy = h * (0.10 + Math.random() * 0.80);
    ctx.lineWidth = 0.9 + Math.random() * 1.4;
    bctx.lineWidth = ctx.lineWidth + 0.5;
    ctx.beginPath();
    bctx.beginPath();
    ctx.moveTo(cx, cy);
    bctx.moveTo(cx, cy);
    const segs = 3 + Math.floor(Math.random() * 4);
    for (let s = 0; s < segs; s++) {
      cx += (Math.random() - 0.5) * 28;
      cy += (Math.random() - 0.5) * 34;
      ctx.lineTo(cx, cy);
      bctx.lineTo(cx, cy);
    }
    ctx.stroke();
    bctx.stroke();
  }

  // Bowler rough footmarks & worn good-length patches
  const marks = [
    { x: w * 0.50, y: h * 0.14, rx: 68, ry: 85, op: 0.36 },
    { x: w * 0.50, y: h * 0.86, rx: 68, ry: 85, op: 0.36 },
    { x: w * 0.38, y: h * 0.72, rx: 46, ry: 68, op: 0.28 },
    { x: w * 0.62, y: h * 0.28, rx: 46, ry: 68, op: 0.28 },
    { x: w * 0.50, y: h * 0.66, rx: 52, ry: 90, op: 0.18 },
    { x: w * 0.50, y: h * 0.34, rx: 52, ry: 90, op: 0.18 }
  ];
  marks.forEach((m) => {
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.scale(1, m.ry / m.rx);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, m.rx);
    g.addColorStop(0, `rgba(116, 86, 54, ${m.op})`);
    g.addColorStop(1, 'rgba(116, 86, 54, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, m.rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Crisp slightly chalk-textured white crease markings
  const pxPerM = h / 22.8;
  const drawEndCreases = (sign) => {
    const stumpsY = h / 2 + sign * (10.06 * pxPerM);
    const popY = h / 2 + sign * (8.84 * pxPerM);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(w * 0.14, stumpsY);
    ctx.lineTo(w * 0.86, stumpsY);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(w * 0.04, popY);
    ctx.lineTo(w * 0.96, popY);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(w * 0.14, popY);
    ctx.lineTo(w * 0.14, stumpsY + sign * 56);
    ctx.moveTo(w * 0.86, popY);
    ctx.lineTo(w * 0.86, stumpsY + sign * 56);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(w * 0.21, popY);
    ctx.lineTo(w * 0.21, stumpsY);
    ctx.moveTo(w * 0.79, popY);
    ctx.lineTo(w * 0.79, stumpsY);
    ctx.stroke();
  };
  drawEndCreases(1);
  drawEndCreases(-1);

  const map = new THREE.CanvasTexture(cMap);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

export function createBallTextures(isWhite = true) {
  const w = 512;
  const h = 256;
  const cMap = document.createElement('canvas');
  cMap.width = w;
  cMap.height = h;
  const ctx = cMap.getContext('2d');

  const cBump = document.createElement('canvas');
  cBump.width = w;
  cBump.height = h;
  const bctx = cBump.getContext('2d');

  ctx.fillStyle = isWhite ? '#f1f5f9' : '#8f1119';
  ctx.fillRect(0, 0, w, h);

  bctx.fillStyle = '#7a7a7a';
  bctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    ctx.fillStyle = isWhite
      ? (Math.random() > 0.5 ? 'rgba(180, 175, 162, 0.14)' : 'rgba(255,255,255,0.16)')
      : (Math.random() > 0.5 ? 'rgba(50, 4, 8, 0.16)' : 'rgba(220, 60, 60, 0.12)');
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.fillStyle = isWhite ? '#1e293b' : '#580a0f';
  ctx.fillRect(0, h / 2 - 14, w, 28);
  bctx.fillStyle = '#e5e5e5';
  bctx.fillRect(0, h / 2 - 13, w, 26);

  const stitchCol = isWhite ? '#f8fafc' : '#fef3c7';
  ctx.strokeStyle = stitchCol;
  ctx.lineWidth = 3;
  [-9, -4, 4, 9].forEach((off) => {
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(0, h / 2 + off);
    ctx.lineTo(w, h / 2 + off);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  const map = new THREE.CanvasTexture(cMap);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(cBump);
  return { map, bumpMap };
}

export function createFaceTexture(skinHex = '#c68642', hasBeard = true) {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Wrap around sphere so front face sits at u = 0.5 (or u = 0.25 depending on SphereGeometry rotation)
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, w, h);

  // Subtle cheek warmth
  const radL = ctx.createRadialGradient(w * 0.41, h * 0.54, 2, w * 0.41, h * 0.54, 26);
  radL.addColorStop(0, 'rgba(180, 75, 65, 0.22)');
  radL.addColorStop(1, 'rgba(180, 75, 65, 0)');
  ctx.fillStyle = radL;
  ctx.fillRect(0, 0, w, h);

  const radR = ctx.createRadialGradient(w * 0.59, h * 0.54, 2, w * 0.59, h * 0.54, 26);
  radR.addColorStop(0, 'rgba(180, 75, 65, 0.22)');
  radR.addColorStop(1, 'rgba(180, 75, 65, 0)');
  ctx.fillStyle = radR;
  ctx.fillRect(0, 0, w, h);

  // Hairline back & top shadow
  ctx.fillStyle = '#1c1512';
  ctx.fillRect(0, 0, w, h * 0.25);

  // Trimmed athletic beard / stubble shadow
  if (hasBeard) {
    ctx.fillStyle = 'rgba(22, 16, 13, 0.45)';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.67, w * 0.16, h * 0.13, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillRect(w * 0.42, h * 0.61, w * 0.16, h * 0.032);
  }

  // Eyebrows
  ctx.fillStyle = '#1a120e';
  ctx.fillRect(w * 0.37, h * 0.40, w * 0.10, 5.5);
  ctx.fillRect(w * 0.53, h * 0.40, w * 0.10, 5.5);

  // Eyes (sclera + iris + pupil + glint)
  [0.42, 0.58].forEach((ex) => {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(w * ex, h * 0.455, 10, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2d1e15';
    ctx.beginPath();
    ctx.arc(w * ex, h * 0.455, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(w * ex, h * 0.455, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath();
    ctx.arc(w * ex - 1.4, h * 0.448, 1.2, 0, Math.PI * 2);
    ctx.fill();
  });

  // Nose bridge shading
  ctx.fillStyle = 'rgba(60, 32, 18, 0.25)';
  ctx.fillRect(w * 0.482, h * 0.45, w * 0.036, h * 0.11);
  ctx.fillStyle = 'rgba(255, 235, 215, 0.22)';
  ctx.fillRect(w * 0.493, h * 0.45, w * 0.014, h * 0.095);

  // Lips
  ctx.fillStyle = 'rgba(130, 60, 55, 0.78)';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.66, 15, 4.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(55, 20, 18, 0.62)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(w * 0.445, h * 0.66);
  ctx.lineTo(w * 0.555, h * 0.66);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createJerseyTexture(primary = '#0077ff', secondary = '#ffb703', number = '18') {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, w, h);

  // Breathable athletic micro-mesh fabric texture
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let y = 0; y < h; y += 8) {
    for (let x = (y % 16 === 0 ? 0 : 4); x < w; x += 8) {
      ctx.fillRect(x, y, 3, 3);
    }
  }

  // Modern V-panel shoulder stripe
  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, h * 0.14);
  ctx.lineTo(w * 0.5, h * 0.25);
  ctx.lineTo(0, h * 0.14);
  ctx.closePath();
  ctx.fill();

  // Cloth crease & torso contour AO
  const ao = ctx.createLinearGradient(0, 0, w, 0);
  ao.addColorStop(0, 'rgba(0,0,0,0.25)');
  ao.addColorStop(0.22, 'rgba(0,0,0,0)');
  ao.addColorStop(0.78, 'rgba(0,0,0,0)');
  ao.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = ao;
  ctx.fillRect(0, 0, w, h);

  // Side piping stripes
  ctx.fillStyle = secondary;
  ctx.fillRect(10, 0, 14, h);
  ctx.fillRect(w - 24, 0, 14, h);

  // Subtle vertical cloth folds
  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(0,0,0,0.09)' : 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w * (0.2 + i * 0.1), h * 0.32);
    ctx.quadraticCurveTo(w * (0.22 + i * 0.1), h * 0.65, w * (0.18 + i * 0.1), h * 0.94);
    ctx.stroke();
  }

  // Subtle bold athletic number
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '900 112px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(number), w * 0.5, h * 0.55);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWillowBatTexture(accent = '#ff3b30') {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, '#c09359');
  g.addColorStop(0.5, '#ead4ac');
  g.addColorStop(1, '#b88b52');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 28; i++) {
    const x = (i / 28) * w + Math.random() * 4;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(128, 86, 40, 0.25)' : 'rgba(165, 118, 62, 0.15)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (Math.random() - 0.5) * 6, h);
    ctx.stroke();
  }

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(14, h * 0.24, w - 28, h * 0.28);
  ctx.fillStyle = accent;
  ctx.fillRect(14, h * 0.24, w - 28, 22);
  ctx.fillRect(14, h * 0.49, w - 28, 16);
  ctx.fillStyle = '#ffb703';
  ctx.font = '900 44px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RAGE', w / 2, h * 0.37);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 22px Arial, sans-serif';
  ctx.fillText('PRO EDITION', w / 2, h * 0.44);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStadiumSeatingTexture() {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#151e30';
  ctx.fillRect(0, 0, w, h);

  const palette = ['#1d4ed8', '#1e40af', '#0369a1', '#cbd5e1', '#b91c1c', '#0f172a'];
  const rows = 16;
  const rowH = h / rows;
  const cols = 128;
  const colW = w / cols;

  for (let r = 0; r < rows; r++) {
    ctx.fillStyle = '#090e18';
    ctx.fillRect(0, r * rowH, w, 3);
    for (let c = 0; c < cols; c++) {
      if (c % 16 === 0 || c % 16 === 15) {
        ctx.fillStyle = '#475569';
        ctx.fillRect(c * colW, r * rowH + 3, colW, rowH - 3);
      } else {
        const idx = Math.floor(hash(r * 131 + c * 17) * palette.length);
        ctx.fillStyle = palette[idx];
        ctx.fillRect(c * colW + 1, r * rowH + 3, colW - 2, rowH - 4);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(8, 1);
  return tex;
}

export function createAdBoardTexture() {
  const w = 1024;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const ads = [
    { bg: '#0b1220', fg: '#ffb703', txt: 'CRICKET RAGE 25' },
    { bg: '#b91c1c', fg: '#ffffff', txt: 'BLITZ ENERGY' },
    { bg: '#0369a1', fg: '#fde047', txt: 'APEX SPORT' },
    { bg: '#047857', fg: '#ffffff', txt: 'TURBO WILLOW' }
  ];
  const segW = w / ads.length;
  ads.forEach((a, i) => {
    ctx.fillStyle = a.bg;
    ctx.fillRect(i * segW, 0, segW, h);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    for (let y = 0; y < h; y += 6) ctx.fillRect(i * segW, y, segW, 2);

    ctx.fillStyle = a.fg;
    ctx.font = '900 32px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(a.txt, i * segW + segW / 2, h / 2);

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3;
    ctx.strokeRect(i * segW + 2, 2, segW - 4, h - 4);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(8, 1);
  return tex;
}

export function createScoreboardScreen() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const update = (info = {}) => {
    ctx.fillStyle = '#050b16';
    ctx.fillRect(0, 0, 512, 256);

    const g = ctx.createLinearGradient(0, 0, 512, 0);
    g.addColorStop(0, '#dc2626');
    g.addColorStop(0.5, '#f59e0b');
    g.addColorStop(1, '#2563eb');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 48);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 26px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(info.title || 'CRICKET RAGE 25', 256, 33);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 84px Arial, sans-serif';
    ctx.fillText(`${info.runs ?? 0}/${info.wickets ?? 0}`, 256, 140);

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.fillText(`OVERS: ${info.overs || '0.0'}`, 256, 190);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText(info.banner || 'LIVE INTERNATIONAL BROADCAST', 256, 232);

    tex.needsUpdate = true;
  };

  update();
  return { texture: tex, update };
}

export function createSkyTexture(mode = 'day') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);

  if (mode === 'day') {
    g.addColorStop(0, '#0c4a9e');
    g.addColorStop(0.32, '#3b82f6');
    g.addColorStop(0.62, '#93c5fd');
    g.addColorStop(0.84, '#e0f2fe');
    g.addColorStop(1, '#f0f9ff');
  } else if (mode === 'dusk') {
    g.addColorStop(0, '#0f172a');
    g.addColorStop(0.28, '#4c1d4b');
    g.addColorStop(0.52, '#c2410c');
    g.addColorStop(0.72, '#f59e0b');
    g.addColorStop(0.88, '#fed7aa');
    g.addColorStop(1, '#ffedd5');
  } else {
    g.addColorStop(0, '#02050f');
    g.addColorStop(0.38, '#0b1528');
    g.addColorStop(0.70, '#17253e');
    g.addColorStop(1, '#0f1a2d');
  }

  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);

  if (mode !== 'night') {
    ctx.fillStyle = mode === 'dusk' ? 'rgba(255, 210, 160, 0.22)' : 'rgba(255, 255, 255, 0.28)';
    for (let i = 0; i < 18; i++) {
      const x = hash(i * 19) * 256;
      const y = 110 + hash(i * 23) * 180;
      const rw = 22 + hash(i * 7) * 52;
      const rh = 6 + hash(i * 11) * 10;
      ctx.beginPath();
      ctx.ellipse(x, y, rw, rh, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    for (let i = 0; i < 95; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.25 + hash(i * 31) * 0.7})`;
      ctx.fillRect(hash(i * 13) * 256, hash(i * 17) * 220, 1.4, 1.4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createEnvironmentMap(renderer, timeOfDay = 'night') {
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();

    const skyTex = createSkyTexture(timeOfDay);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(20, 16, 12),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })
    );
    envScene.add(dome);

    const turf = new THREE.Mesh(
      new THREE.CircleGeometry(18, 24),
      new THREE.MeshBasicMaterial({ color: timeOfDay === 'night' ? '#0e361c' : '#2a7538', side: THREE.DoubleSide })
    );
    turf.rotation.x = -Math.PI / 2;
    turf.position.y = -2;
    envScene.add(turf);

    if (timeOfDay !== 'day') {
      const lampMat = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.6), lampMat);
        p.position.set(Math.sin(a) * 12, 8, Math.cos(a) * 12);
        p.lookAt(0, 0, 0);
        envScene.add(p);
      }
    }

    const rt = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return rt.texture;
  } catch {
    return null;
  }
}
