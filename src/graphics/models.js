// Articulated 3D players (batsman, bowler, wicketkeeper, fielders, umpire), stumps/bails, pitch marker, target zones, trophy

import * as THREE from 'three';
import { STUMP_HEIGHT, STUMP_HALF_WIDTH } from '../data/constants.js';

const SKIN_TONES = ['#d29a6c', '#b57c4f', '#e0b08a', '#8d5524', '#c68642'];

function pickSkin(seed = 0) {
  return SKIN_TONES[Math.abs(seed) % SKIN_TONES.length];
}

export function createPlayerModel(options = {}) {
  const {
    primary = '#0077ff',
    secondary = '#ffb703',
    trousers = '#f1f5f9',
    role = 'fielder', // 'batsman' | 'bowler' | 'keeper' | 'fielder' | 'umpire'
    hand = 'R',
    seed = 0
  } = options;

  const isUmpire = role === 'umpire';
  const skinColor = pickSkin(seed);

  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.7 });
  const jerseyMat = new THREE.MeshStandardMaterial({
    color: isUmpire ? '#f8fafc' : primary,
    roughness: 0.55
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: isUmpire ? '#0f172a' : secondary,
    roughness: 0.5
  });
  const trouserMat = new THREE.MeshStandardMaterial({
    color: isUmpire ? '#1e293b' : trousers,
    roughness: 0.75
  });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.6 });
  const padMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.5 });
  const batWoodMat = new THREE.MeshStandardMaterial({ color: '#d8a665', roughness: 0.45 });
  const batGripMat = new THREE.MeshStandardMaterial({ color: secondary, roughness: 0.7 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: primary, roughness: 0.35, metalness: 0.15 });
  const grilleMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.7, roughness: 0.3 });

  // Torso pivot
  const hips = new THREE.Group();
  hips.position.y = 0.92;
  root.add(hips);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.24), jerseyMat);
  torso.position.y = 0.28;
  torso.castShadow = true;
  hips.add(torso);

  // Chest stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.1, 0.25), trimMat);
  stripe.position.y = 0.36;
  hips.add(stripe);

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.72;
  hips.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 12), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  if (role === 'batsman' || (role === 'keeper' && false)) {
    // Batting helmet + peak + grille
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.165, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
      helmetMat
    );
    helmet.position.y = 0.015;
    helmet.castShadow = true;
    headGroup.add(helmet);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.14), trimMat);
    visor.position.set(0, 0.025, 0.14);
    headGroup.add(visor);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.03), grilleMat);
    grille.position.set(0, -0.06, 0.165);
    headGroup.add(grille);
  } else if (isUmpire) {
    // Wide-brimmed umpire sun hat
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.03, 14), jerseyMat);
    brim.position.y = 0.08;
    brim.castShadow = true;
    headGroup.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.14, 12), jerseyMat);
    crown.position.y = 0.15;
    headGroup.add(crown);
  } else {
    // Sports cap
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.152, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      helmetMat
    );
    cap.position.y = 0.02;
    headGroup.add(cap);
    const bill = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.13), trimMat);
    bill.position.set(0, 0.035, 0.13);
    headGroup.add(bill);
  }

  // Arms
  const makeArm = (xOffset) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.50, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.052, 0.32, 8), jerseyMat);
    upper.position.y = -0.15;
    upper.castShadow = true;
    pivot.add(upper);

    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.30, 8), skinMat);
    fore.position.y = -0.43;
    fore.castShadow = true;
    pivot.add(fore);

    const gloveMat = (role === 'batsman' || role === 'keeper') ? padMat : skinMat;
    const gloveSize = role === 'keeper' ? 0.085 : role === 'batsman' ? 0.065 : 0.05;
    const handMesh = new THREE.Mesh(new THREE.SphereGeometry(gloveSize, 8, 8), gloveMat);
    handMesh.position.y = -0.58;
    pivot.add(handMesh);

    hips.add(pivot);
    return pivot;
  };

  const leftArm = makeArm(0.28);
  const rightArm = makeArm(-0.28);

  // Legs
  const makeLeg = (xOffset) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.072, 0.44, 8), trouserMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    pivot.add(thigh);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.058, 0.44, 8), trouserMat);
    shin.position.y = -0.64;
    shin.castShadow = true;
    pivot.add(shin);

    if (role === 'batsman' || role === 'keeper') {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.09), padMat);
      pad.position.set(0, -0.62, 0.06);
      pad.castShadow = true;
      pivot.add(pad);
    }

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.24), shoeMat);
    shoe.position.set(0, -0.88, 0.06);
    pivot.add(shoe);

    hips.add(pivot);
    return pivot;
  };

  const leftLeg = makeLeg(0.115);
  const rightLeg = makeLeg(-0.115);

  // Cricket bat for batsman
  let batPivot = null;
  if (role === 'batsman') {
    batPivot = new THREE.Group();
    batPivot.position.set(0, -0.56, 0.05);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.30, 8), batGripMat);
    handle.position.y = -0.14;
    batPivot.add(handle);

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.60, 0.042), batWoodMat);
    blade.position.y = -0.56;
    blade.castShadow = true;
    batPivot.add(blade);

    // Stylish sticker on bat
    const sticker = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.16, 0.046), trimMat);
    sticker.position.y = -0.45;
    batPivot.add(sticker);

    rightArm.add(batPivot);
  }

  // Contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 16),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.28, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  const model = {
    root,
    hips,
    torso,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    batPivot,
    role,
    hand,
    jerseyMat,
    trimMat,
    helmetMat,
    setColors(p, s) {
      jerseyMat.color.set(p);
      trimMat.color.set(s);
      helmetMat.color.set(p);
    },
    setHand(h) {
      model.hand = h;
      // Attach bat to appropriate side
      if (batPivot) {
        if (h === 'L') {
          if (batPivot.parent !== leftArm) leftArm.add(batPivot);
        } else {
          if (batPivot.parent !== rightArm) rightArm.add(batPivot);
        }
      }
    },
    setIdlePose() {
      hips.position.set(0, 0.92, 0);
      hips.rotation.set(0, 0, 0);
      headGroup.rotation.set(0, 0, 0);
      leftLeg.rotation.set(0, 0, 0);
      rightLeg.rotation.set(0, 0, 0);
      leftArm.rotation.set(0, 0, 0.08);
      rightArm.rotation.set(0, 0, -0.08);
      if (role === 'keeper') {
        hips.position.y = 0.60;
        hips.rotation.x = 0.44;
        headGroup.rotation.x = -0.32;
        leftLeg.rotation.x = -0.58;
        rightLeg.rotation.x = -0.58;
        leftArm.rotation.set(-0.55, 0, 0.34);
        rightArm.rotation.set(-0.55, 0, -0.34);
      } else if (role === 'batsman') {
        // Authentic side-on cricket batting stance!
        // With root.rotation.y = Math.PI, local -X = world +X (off-side for RHB).
        // Turning hips by -s * 1.18 puts RHB's LEFT shoulder down the pitch (-Z)
        // and chest facing open toward off-side (+X), with head turned toward bowler!
        const s = model.hand === 'L' ? -1 : 1;
        hips.position.y = 0.85;
        hips.rotation.set(0.16, s * -1.18, 0);
        headGroup.rotation.set(-0.12, s * 1.06, 0);
        leftLeg.rotation.set(-0.20, 0, 0.16);
        rightLeg.rotation.set(0.20, 0, -0.16);
        if (s > 0) {
          // Right-handed: bottom hand (right) & top hand (left) comfortably gripping bat
          rightArm.rotation.set(-0.78, 0.18, -0.20);
          leftArm.rotation.set(-0.92, -0.32, 0.40);
        } else {
          leftArm.rotation.set(-0.78, -0.18, 0.20);
          rightArm.rotation.set(-0.92, 0.32, -0.40);
        }
        if (batPivot) {
          batPivot.rotation.set(-0.18, 0, s * 0.22);
        }
      }
    }
  };

  model.setHand(hand);
  model.setIdlePose();
  return model;
}

export function createStumpsSet(zPos) {
  const group = new THREE.Group();
  group.position.set(0, 0, zPos);

  const woodMat = new THREE.MeshStandardMaterial({ color: '#e8c48d', roughness: 0.45 });
  const bailMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.4 });
  const ledMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#f59e0b',
    emissiveIntensity: 0.15,
    roughness: 0.3
  });

  const stumps = [];
  const xs = [-STUMP_HALF_WIDTH, 0, STUMP_HALF_WIDTH];
  xs.forEach((x) => {
    const stumpGroup = new THREE.Group();
    stumpGroup.position.set(x, 0, 0);
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.019, 0.021, STUMP_HEIGHT, 10),
      woodMat
    );
    mesh.position.y = STUMP_HEIGHT / 2;
    mesh.castShadow = true;
    stumpGroup.add(mesh);

    // Subtle Zing-style glowing cap ring
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 10), ledMat);
    ring.position.y = STUMP_HEIGHT - 0.02;
    stumpGroup.add(ring);

    group.add(stumpGroup);
    stumps.push({
      mesh: stumpGroup,
      basePos: new THREE.Vector3(x, 0, 0),
      vel: new THREE.Vector3(),
      angVel: new THREE.Vector3(),
      hit: false
    });
  });

  const bails = [];
  [-STUMP_HALF_WIDTH / 2, STUMP_HALF_WIDTH / 2].forEach((x) => {
    const bail = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, STUMP_HALF_WIDTH - 0.01, 8), bailMat);
    bail.rotation.z = Math.PI / 2;
    bail.position.set(x, STUMP_HEIGHT + 0.012, 0);
    bail.castShadow = true;
    group.add(bail);
    bails.push({
      mesh: bail,
      basePos: new THREE.Vector3(x, STUMP_HEIGHT + 0.012, 0),
      vel: new THREE.Vector3(),
      angVel: new THREE.Vector3(),
      hit: false
    });
  });

  const setLedGlow = (on) => {
    ledMat.emissiveIntensity = on ? 2.4 : 0.15;
    ledMat.color.set(on ? '#ff2a2a' : '#fef08a');
  };

  const reset = () => {
    setLedGlow(false);
    stumps.forEach((s) => {
      s.mesh.position.copy(s.basePos);
      s.mesh.rotation.set(0, 0, 0);
      s.vel.set(0, 0, 0);
      s.angVel.set(0, 0, 0);
      s.hit = false;
    });
    bails.forEach((b) => {
      b.mesh.position.copy(b.basePos);
      b.mesh.rotation.set(0, 0, Math.PI / 2);
      b.vel.set(0, 0, 0);
      b.angVel.set(0, 0, 0);
      b.hit = false;
    });
  };

  const triggerHit = (ballVel) => {
    setLedGlow(true);
    stumps.forEach((s, i) => {
      s.hit = true;
      const spread = (i - 1) * 1.4 + (Math.random() - 0.5) * 1.2;
      s.vel.set(ballVel.x * 0.18 + spread, 2.2 + Math.random() * 1.6, ballVel.z * 0.28 + (Math.random() - 0.5) * 2);
      s.angVel.set((Math.random() - 0.5) * 10 + 4, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 9);
    });
    bails.forEach((b, i) => {
      b.hit = true;
      b.vel.set((i === 0 ? -2.4 : 2.4) + ballVel.x * 0.22, 4.5 + Math.random() * 2.5, ballVel.z * 0.35 + (Math.random() - 0.5) * 2);
      b.angVel.set(12 + Math.random() * 10, 8 + Math.random() * 8, 14 + Math.random() * 10);
    });
  };

  const update = (dt) => {
    const g = -11.5;
    stumps.forEach((s) => {
      if (!s.hit) return;
      s.vel.y += g * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.rotation.x += s.angVel.x * dt;
      s.mesh.rotation.y += s.angVel.y * dt;
      s.mesh.rotation.z += s.angVel.z * dt;
      if (s.mesh.position.y < 0.04) {
        s.mesh.position.y = 0.04;
        s.vel.y *= -0.3;
        s.vel.x *= 0.65;
        s.vel.z *= 0.65;
        s.angVel.multiplyScalar(0.6);
      }
    });
    bails.forEach((b) => {
      if (!b.hit) return;
      b.vel.y += g * dt;
      b.mesh.position.addScaledVector(b.vel, dt);
      b.mesh.rotation.x += b.angVel.x * dt;
      b.mesh.rotation.y += b.angVel.y * dt;
      b.mesh.rotation.z += b.angVel.z * dt;
      if (b.mesh.position.y < 0.02) {
        b.mesh.position.y = 0.02;
        b.vel.y *= -0.35;
        b.vel.x *= 0.7;
        b.vel.z *= 0.7;
        b.angVel.multiplyScalar(0.65);
      }
    });
  };

  return { group, stumps, bails, reset, triggerHit, update, setLedGlow };
}

export function createPitchMarker() {
  const group = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.38, 28),
    new THREE.MeshBasicMaterial({ color: '#ffb703', side: THREE.DoubleSide, transparent: true, opacity: 0.92, depthWrite: false })
  );
  outer.rotation.x = -Math.PI / 2;
  outer.position.y = 0.035;
  group.add(outer);

  const inner = new THREE.Mesh(
    new THREE.CircleGeometry(0.16, 24),
    new THREE.MeshBasicMaterial({ color: '#ff3b30', side: THREE.DoubleSide, transparent: true, opacity: 0.8, depthWrite: false })
  );
  inner.rotation.x = -Math.PI / 2;
  inner.position.y = 0.038;
  group.add(inner);

  const setColor = (hex) => {
    outer.material.color.set(hex);
  };
  const pulse = (t) => {
    const s = 0.9 + Math.sin(t * 7) * 0.14;
    outer.scale.set(s, s, 1);
  };

  return { group, setColor, pulse };
}

export function createTargetZoneRing(radius = 6.5) {
  const group = new THREE.Group();
  const mat1 = new THREE.MeshBasicMaterial({ color: '#ff3b30', transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false });
  const mat2 = new THREE.MeshBasicMaterial({ color: '#ffb703', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });

  const outer = new THREE.Mesh(new THREE.RingGeometry(radius * 0.72, radius, 40), mat1);
  outer.rotation.x = -Math.PI / 2;
  outer.position.y = 0.08;
  group.add(outer);

  const mid = new THREE.Mesh(new THREE.RingGeometry(radius * 0.34, radius * 0.66, 36), mat2);
  mid.rotation.x = -Math.PI / 2;
  mid.position.y = 0.09;
  group.add(mid);

  const bull = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.3, 28), mat1);
  bull.rotation.x = -Math.PI / 2;
  bull.position.y = 0.1;
  group.add(bull);

  group.visible = false;
  return { group, radius };
}

export function createTrophyMesh() {
  const group = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    metalness: 0.85,
    roughness: 0.2,
    emissive: '#f59e0b',
    emissiveIntensity: 0.25
  });
  const baseMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.3, metalness: 0.4 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.58, 0.35, 16), baseMat);
  base.position.y = 0.18;
  group.add(base);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 0.65, 16), goldMat);
  stem.position.y = 0.65;
  group.add(stem);

  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.18, 0.82, 20), goldMat);
  cup.position.y = 1.32;
  group.add(cup);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.05, 10, 24), goldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.72;
  group.add(rim);

  [-0.56, 0.56].forEach((x) => {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 16, Math.PI * 1.4), goldMat);
    h.position.set(x, 1.35, 0);
    h.rotation.z = x > 0 ? -Math.PI * 0.7 : Math.PI * 0.7;
    group.add(h);
  });

  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 16), goldMat);
  ball.position.y = 1.98;
  group.add(ball);

  return group;
}
