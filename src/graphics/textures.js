// Procedural CanvasTextures for grass, pitch, leather ball, ad-boards, and dynamic jumbotron

import * as THREE from 'three';

export function createOutfieldTexture(color1 = '#228b3b', color2 = '#1b7a32') {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Alternating mown grass stripes radiating across the ground
  const stripeCount = 24;
  const stripeW = size / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? color1 : color2;
    ctx.fillRect(i * stripeW, 0, stripeW + 1, size);
  }

  // Subtle cross-mow checker tint
  for (let j = 0; j < stripeCount; j++) {
    if (j % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      ctx.fillRect(0, j * stripeW, size, stripeW);
    }
  }

  // Fine grass noise grain
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle radial darkening near edge
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.25, size / 2, size / 2, size * 0.52);
  grad.addColorStop(0, 'rgba(255,255,255,0.04)');
  grad.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createPitchTexture() {
  const w = 256;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Rolled dry clay turf base
  ctx.fillStyle = '#c8a97e';
  ctx.fillRect(0, 0, w, h);

  // Lighter worn batting center & darker green edges
  const sideGrad = ctx.createLinearGradient(0, 0, w, 0);
  sideGrad.addColorStop(0, '#9a8a59');
  sideGrad.addColorStop(0.14, '#c7ab80');
  sideGrad.addColorStop(0.5, '#d8be95');
  sideGrad.addColorStop(0.86, '#c7ab80');
  sideGrad.addColorStop(1, '#9a8a59');
  ctx.fillStyle = sideGrad;
  ctx.fillRect(0, 0, w, h);

  // Dry speckles & grass flecks
  for (let i = 0; i < 4000; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    ctx.fillStyle = Math.random() > 0.45 ? 'rgba(92,70,40,0.16)' : 'rgba(255,245,220,0.15)';
    ctx.fillRect(x, y, Math.random() * 3 + 1, Math.random() * 3 + 1);
  }

  // Worn scuff marks on good length and popping creases
  const scuffZones = [
    { y: h * 0.14, r: 42 },
    { y: h * 0.86, r: 42 },
    { y: h * 0.72, r: 30 },
    { y: h * 0.28, r: 28 }
  ];
  scuffZones.forEach((z) => {
    const g = ctx.createRadialGradient(w / 2, z.y, 4, w / 2, z.y, z.r);
    g.addColorStop(0, 'rgba(130,98,62,0.45)');
    g.addColorStop(1, 'rgba(130,98,62,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, z.y - z.r, w, z.r * 2);
  });

  // White crisp crease markings
  // Pitch mesh length = 22.8m; stumps at ±10.06m => fraction = 10.06/22.8 = 0.4412 from center
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 6;

  const pxPerM = h / 22.8;
  const drawEndCreases = (sign) => {
    const stumpsY = h / 2 + sign * (10.06 * pxPerM);
    const popY = h / 2 + sign * (8.84 * pxPerM);
    // Bowling crease (through stumps)
    ctx.beginPath();
    ctx.moveTo(w * 0.14, stumpsY);
    ctx.lineTo(w * 0.86, stumpsY);
    ctx.stroke();

    // Popping crease (extended)
    ctx.beginPath();
    ctx.moveTo(w * 0.04, popY);
    ctx.lineTo(w * 0.96, popY);
    ctx.stroke();

    // Return creases
    ctx.beginPath();
    ctx.moveTo(w * 0.14, popY);
    ctx.lineTo(w * 0.14, stumpsY + sign * 28);
    ctx.moveTo(w * 0.86, popY);
    ctx.lineTo(w * 0.86, stumpsY + sign * 28);
    ctx.stroke();

    // Subtle wide tramline guide marks
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.2, popY);
    ctx.lineTo(w * 0.2, stumpsY);
    ctx.moveTo(w * 0.8, popY);
    ctx.lineTo(w * 0.8, stumpsY);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
  };

  drawEndCreases(1);
  drawEndCreases(-1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createBallTexture(isWhite = true) {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = isWhite ? '#f8fafc' : '#a8141b';
  ctx.fillRect(0, 0, w, h);

  // Subtle leather sheen band
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(0,0,0,0.12)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.18)');
  g.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Classic stitched seam around equator
  ctx.fillStyle = isWhite ? '#1e293b' : '#f1f5f9';
  ctx.fillRect(0, h / 2 - 4, w, 8);
  ctx.strokeStyle = isWhite ? '#ef4444' : '#ffffff';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(0, h / 2 - 8);
  ctx.lineTo(w, h / 2 - 8);
  ctx.moveTo(0, h / 2 + 8);
  ctx.lineTo(w, h / 2 + 8);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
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
    { bg: '#0f172a', fg: '#ffb703', txt: 'CRICKET RAGE 25' },
    { bg: '#dc2626', fg: '#ffffff', txt: 'BLITZ ENERGY' },
    { bg: '#0284c7', fg: '#facc15', txt: 'APEX SPORT' },
    { bg: '#15803d', fg: '#ffffff', txt: 'TURBO WILLOW' }
  ];
  const segW = w / ads.length;
  ads.forEach((a, i) => {
    ctx.fillStyle = a.bg;
    ctx.fillRect(i * segW, 0, segW, h);
    ctx.fillStyle = a.fg;
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(a.txt, i * segW + segW / 2, h / 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 4;
    ctx.strokeRect(i * segW + 2, 2, segW - 4, h - 4);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(6, 1);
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
    ctx.fillStyle = '#070f1f';
    ctx.fillRect(0, 0, 512, 256);

    // Top bar
    const g = ctx.createLinearGradient(0, 0, 512, 0);
    g.addColorStop(0, '#ff3b30');
    g.addColorStop(1, '#ffb703');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 46);

    ctx.fillStyle = '#07111e';
    ctx.font = '900 26px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(info.title || 'CRICKET RAGE 25', 256, 32);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 78px Arial, sans-serif';
    ctx.fillText(`${info.runs ?? 0}/${info.wickets ?? 0}`, 256, 140);

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 30px Arial, sans-serif';
    ctx.fillText(`OVERS: ${info.overs || '0.0'}`, 256, 190);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillText(info.banner || 'LIVE STADIUM BROADCAST', 256, 232);

    tex.needsUpdate = true;
  };

  update();
  return { texture: tex, update };
}

export function createSkyTexture(mode = 'day') {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);

  if (mode === 'day') {
    g.addColorStop(0, '#1d4ed8');
    g.addColorStop(0.45, '#60a5fa');
    g.addColorStop(0.75, '#bae6fd');
    g.addColorStop(1, '#e0f2fe');
  } else if (mode === 'dusk') {
    g.addColorStop(0, '#1e1b4b');
    g.addColorStop(0.32, '#7c2d12');
    g.addColorStop(0.55, '#ea580c');
    g.addColorStop(0.74, '#fbbf24');
    g.addColorStop(1, '#fed7aa');
  } else {
    g.addColorStop(0, '#020617');
    g.addColorStop(0.45, '#0f172a');
    g.addColorStop(0.75, '#1e293b');
    g.addColorStop(1, '#0b1120');
  }

  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 512);

  if (mode === 'night') {
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.7})`;
      ctx.fillRect(Math.random() * 64, Math.random() * 240, 1.5, 1.5);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
