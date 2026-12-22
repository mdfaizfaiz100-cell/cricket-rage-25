// Sculpted Anatomical 3D Human Cricket Athletes (PBR materials, painted faces, gloved hands with fingers,
// ribbed batting pads, spiked shoes, steel-grille helmets, English willow bat), stumps/bails, pitch marker, target ring, trophy

import * as THREE from 'three';
import { STUMP_HEIGHT, STUMP_HALF_WIDTH } from '../data/constants.js';
import { createFaceTexture, createJerseyTexture, createWillowBatTexture } from './textures.js';

const SKIN_TONES = ['#d29a6c', '#b57c4f', '#e0b08a', '#8d5524', '#c68642'];
const JERSEY_NUMS = ['18', '45', '7', '10', '93', '33', '17', '9', '11', '4', '23'];

// Shared procedural sculpted geometries for crisp human silhouettes & fast GPU instancing
const TORSO_PROFILE = [
  new THREE.Vector2(0.00, 0.00),
  new THREE.Vector2(0.145, 0.02),
  new THREE.Vector2(0.155, 0.14), // athletic waist
  new THREE.Vector2(0.195, 0.34), // ribcage
  new THREE.Vector2(0.228, 0.48), // broad shoulders/chest
  new THREE.Vector2(0.195, 0.56), // collarbone taper
  new THREE.Vector2(0.078, 0.59), // neck base
  new THREE.Vector2(0.00, 0.59)
];
const TORSO_GEO = new THREE.LatheGeometry(TORSO_PROFILE, 18);
TORSO_GEO.scale(1.04, 1.0, 0.64); // wider side-to-side, realistic chest depth

const PELVIS_GEO = new THREE.LatheGeometry([
  new THREE.Vector2(0.00, -0.09),
  new THREE.Vector2(0.145, -0.04),
  new THREE.Vector2(0.165, 0.04),
  new THREE.Vector2(0.145, 0.09),
  new THREE.Vector2(0.00, 0.09)
], 16);
PELVIS_GEO.scale(1.06, 1.0, 0.72);

const UPPER_ARM_GEO = new THREE.LatheGeometry([
  new THREE.Vector2(0.00, -0.30),
  new THREE.Vector2(0.046, -0.28), // elbow
  new THREE.Vector2(0.056, -0.15), // bicep peak
  new THREE.Vector2(0.064, -0.02), // deltoid
  new THREE.Vector2(0.045, 0.03),
  new THREE.Vector2(0.00, 0.03)
], 12);

const FOREARM_GEO = new THREE.LatheGeometry([
  new THREE.Vector2(0.00, -0.27),
  new THREE.Vector2(0.034, -0.26), // wrist
  new THREE.Vector2(0.048, -0.08), // forearm muscle
  new THREE.Vector2(0.046, 0.00),
  new THREE.Vector2(0.00, 0.01)
], 12);

const THIGH_GEO = new THREE.LatheGeometry([
  new THREE.Vector2(0.00, -0.44),
  new THREE.Vector2(0.066, -0.42), // knee
  new THREE.Vector2(0.086, -0.22), // quad curve
  new THREE.Vector2(0.095, -0.04), // hip
  new THREE.Vector2(0.00, 0.02)
], 14);

const CALF_GEO = new THREE.LatheGeometry([
  new THREE.Vector2(0.00, -0.42),
  new THREE.Vector2(0.046, -0.40), // ankle
  new THREE.Vector2(0.068, -0.18), // calf muscle
  new THREE.Vector2(0.064, -0.02),
  new THREE.Vector2(0.00, 0.01)
], 14);

const HEAD_GEO = new THREE.SphereGeometry(0.132, 20, 18);
HEAD_GEO.scale(0.88, 1.07, 0.96); // realistic human cranium proportion

const BAT_BLADE_SHAPE = new THREE.Shape();
BAT_BLADE_SHAPE.moveTo(-0.058, 0.0);
BAT_BLADE_SHAPE.lineTo(0.058, 0.0);
BAT_BLADE_SHAPE.quadraticCurveTo(0.064, -0.28, 0.056, -0.56);
BAT_BLADE_SHAPE.quadraticCurveTo(0.0, -0.61, -0.056, -0.56);
BAT_BLADE_SHAPE.quadraticCurveTo(-0.064, -0.28, -0.058, 0.0);
const BAT_BLADE_GEO = new THREE.ExtrudeGeometry(BAT_BLADE_SHAPE, {
  depth: 0.036,
  bevelEnabled: true,
  bevelThickness: 0.008,
  bevelSize: 0.006,
  bevelSegments: 2
});
BAT_BLADE_GEO.translate(0, -0.02, -0.018);

function buildArticulatedHand(mat, isGloved, isKeeper) {
  const hand = new THREE.Group();
  const s = isKeeper ? 1.48 : isGloved ? 1.18 : 1.0;

  // Palm
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.062 * s, 0.072 * s, 0.032 * s), mat);
  palm.position.y = -0.032 * s;
  palm.castShadow = true;
  hand.add(palm);

  // 4 distinct fingers with slight natural curl
  for (let i = 0; i < 4; i++) {
    const fx = (-0.022 + i * 0.0145) * s;
    const flen = (i === 0 || i === 3 ? 0.044 : 0.054) * s;
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.0075 * s, 0.006 * s, flen, 6), mat);
    f.position.set(fx, -0.088 * s, 0.006 * s);
    f.rotation.x = 0.25;
    hand.add(f);
  }

  // Opposing thumb
  const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.0085 * s, 0.007 * s, 0.042 * s, 6), mat);
  thumb.position.set(0.036 * s, -0.045 * s, 0.012 * s);
  thumb.rotation.z = -0.6;
  thumb.rotation.x = 0.3;
  hand.add(thumb);

  return hand;
}

function buildBattingPad(padMat, strapMat) {
  const group = new THREE.Group();
  // Main contoured shin shell
  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.082, 0.068, 0.44, 12, 1, false, -Math.PI * 0.55, Math.PI * 1.1),
    padMat
  );
  shell.position.set(0, -0.22, 0.018);
  shell.castShadow = true;
  group.add(shell);

  // 3 classic horizontal knee rolls
  [0.0, -0.055, -0.11].forEach((ry) => {
    const roll = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.042, 0.038), padMat);
    roll.position.set(0, ry - 0.01, 0.072);
    roll.castShadow = true;
    group.add(roll);
  });

  // Top curved knee flap
  const flap = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), padMat);
  flap.position.set(0, 0.04, 0.045);
  flap.scale.set(1, 0.85, 0.65);
  group.add(flap);

  // Back velcro straps
  [-0.14, -0.28, -0.39].forEach((sy) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.022, 0.095), strapMat);
    strap.position.set(0, sy, 0.01);
    group.add(strap);
  });

  return group;
}

function buildAthleticShoe(shoeMat, trimMat) {
  const shoe = new THREE.Group();
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.028, 0.245), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.9 }));
  sole.position.set(0, -0.01, 0.058);
  shoe.add(sole);

  const upper = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.062, 0.225), shoeMat);
  upper.position.set(0, 0.025, 0.052);
  upper.castShadow = true;
  shoe.add(upper);

  const toe = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), shoeMat);
  toe.scale.set(1.02, 0.62, 1.25);
  toe.position.set(0, 0.02, 0.145);
  shoe.add(toe);

  const accent = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.018, 0.12), trimMat);
  accent.position.set(0, 0.024, 0.045);
  shoe.add(accent);

  return shoe;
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
  const skinColor = SKIN_TONES[Math.abs(seed) % SKIN_TONES.length];
  const jerseyNum = JERSEY_NUMS[Math.abs(seed) % JERSEY_NUMS.length];

  const root = new THREE.Group();

  // Realistic non-plastic PBR materials
  const faceTex = createFaceTexture(skinColor, seed % 3 !== 0);
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.68, metalness: 0.02 });
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.66, metalness: 0.02 });

  const jerseyTex = isUmpire ? null : createJerseyTexture(primary, secondary, jerseyNum);
  const jerseyMat = new THREE.MeshStandardMaterial({
    color: isUmpire ? '#f8fafc' : '#ffffff',
    map: jerseyTex,
    roughness: 0.86,
    metalness: 0.02
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: isUmpire ? '#f8fafc' : primary,
    roughness: 0.85,
    metalness: 0.02
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: isUmpire ? '#0f172a' : secondary,
    roughness: 0.65,
    metalness: 0.05
  });
  const trouserMat = new THREE.MeshStandardMaterial({
    color: isUmpire ? '#1e293b' : trousers,
    roughness: 0.88,
    metalness: 0.02
  });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55, metalness: 0.08 });
  const padMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.62, metalness: 0.03 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.58, metalness: 0.04 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: primary, roughness: 0.36, metalness: 0.24 });
  const grilleMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.92, roughness: 0.22 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#1b1410', roughness: 0.88 });

  // Pelvis / Hips root
  const hips = new THREE.Group();
  hips.position.y = 0.95;
  root.add(hips);

  const pelvis = new THREE.Mesh(PELVIS_GEO, trouserMat);
  pelvis.castShadow = true;
  hips.add(pelvis);

  // Sculpted Athletic Torso
  const torso = new THREE.Mesh(TORSO_GEO, jerseyMat);
  torso.position.y = 0.02;
  torso.castShadow = true;
  torso.receiveShadow = true;
  hips.add(torso);

  // Polo collar ring
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.018, 8, 18), trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.59;
  hips.add(collar);

  // Belt / waist trim
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.032, 16), trimMat);
  belt.scale.set(1.06, 1, 0.72);
  belt.position.y = 0.03;
  hips.add(belt);

  // Neck + Sculpted Head + Painted Realistic Face
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.62;
  hips.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.068, 0.12, 12), skinMat);
  neck.position.y = 0.02;
  neck.castShadow = true;
  headGroup.add(neck);

  const head = new THREE.Mesh(HEAD_GEO, faceMat);
  head.position.y = 0.145;
  head.rotation.y = -Math.PI / 2; // align painted face directly toward +Z
  head.castShadow = true;
  headGroup.add(head);

  // Ears
  [-0.114, 0.114].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), skinMat);
    ear.scale.set(0.45, 1.0, 0.75);
    ear.position.set(ex, 0.14, -0.01);
    headGroup.add(ear);
  });

  // Subtle nose geometry for real 3D silhouette profile
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.048, 6), skinMat);
  nose.rotation.x = Math.PI * 0.56;
  nose.position.set(0, 0.135, 0.128);
  headGroup.add(nose);

  if (role === 'batsman') {
    // Pro Carbon-Matte Cricket Helmet with visor, vents, chin strap & curved steel grille!
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.158, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      helmetMat
    );
    shell.position.set(0, 0.155, -0.01);
    shell.scale.set(0.96, 1.02, 1.08);
    shell.castShadow = true;
    headGroup.add(shell);

    // Visor peak
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.024, 0.145), helmetMat);
    visor.position.set(0, 0.185, 0.14);
    visor.rotation.x = 0.18;
    visor.castShadow = true;
    headGroup.add(visor);

    // Center raised protective crown ridge
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.026, 0.24), trimMat);
    ridge.position.set(0, 0.30, -0.01);
    headGroup.add(ridge);

    // Curved Titanium Face Grille (3 horizontal bars + 2 vertical guards!)
    [0.088, 0.118, 0.148].forEach((gy) => {
      const bar = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.0045, 6, 16, Math.PI * 0.72), grilleMat);
      bar.rotation.x = Math.PI / 2;
      bar.rotation.z = -Math.PI * 0.36;
      bar.position.set(0, gy, 0.042);
      headGroup.add(bar);
    });
    [-0.042, 0.042].forEach((gx) => {
      const vbar = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.095, 6), grilleMat);
      vbar.position.set(gx, 0.122, 0.162);
      headGroup.add(vbar);
    });

    // Protective padded ear guards & chin strap for authentic pro helmet profile!
    [-0.132, 0.132].forEach((ex) => {
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.115, 0.095), helmetMat);
      guard.position.set(ex, 0.118, 0.015);
      guard.castShadow = true;
      headGroup.add(guard);
    });
    const strap = new THREE.Mesh(
      new THREE.TorusGeometry(0.102, 0.0085, 6, 16, Math.PI * 0.9),
      new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.85 })
    );
    strap.rotation.z = Math.PI * 1.05;
    strap.position.set(0, 0.088, 0.055);
    headGroup.add(strap);
  } else if (isUmpire) {
    // Classic wide-brimmed international umpire hat
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.026, 20), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 }));
    brim.position.y = 0.235;
    brim.castShadow = true;
    headGroup.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.145, 0.13, 18), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 }));
    crown.position.y = 0.29;
    headGroup.add(crown);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.146, 0.146, 0.024, 18), trimMat);
    band.position.y = 0.255;
    headGroup.add(band);
  } else {
    // Natural styled hair under crisp athletic team cap
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.138, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54), hairMat);
    hair.position.set(0, 0.155, -0.02);
    headGroup.add(hair);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.144, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48), helmetMat);
    cap.position.set(0, 0.175, -0.005);
    cap.scale.set(0.95, 0.92, 1.04);
    headGroup.add(cap);

    const bill = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.018, 0.125), trimMat);
    bill.position.set(0, 0.20, 0.13);
    bill.rotation.x = 0.12;
    headGroup.add(bill);
  }

  // Articulated Arms (Shoulder -> Upper Arm -> Elbow -> Forearm -> Gloved Hand with Fingers!)
  const makeArm = (side) => {
    const xOff = side * 0.245;
    const pivot = new THREE.Group();
    pivot.position.set(xOff, 0.51, 0);

    // Rounded deltoid shoulder cap
    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), sleeveMat);
    deltoid.castShadow = true;
    pivot.add(deltoid);

    const upper = new THREE.Mesh(UPPER_ARM_GEO, sleeveMat);
    upper.castShadow = true;
    pivot.add(upper);

    // Elbow pivot for real forearm bending
    const elbow = new THREE.Group();
    elbow.position.y = -0.29;
    pivot.add(elbow);

    const fore = new THREE.Mesh(FOREARM_GEO, role === 'batsman' || isUmpire ? sleeveMat : skinMat);
    fore.castShadow = true;
    elbow.add(fore);

    // Wristband / glove cuff
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.042, 0.06, 10), role === 'batsman' || role === 'keeper' ? trimMat : skinMat);
    cuff.position.y = -0.255;
    elbow.add(cuff);

    // Gloved / bare multi-finger hand
    const handNode = buildArticulatedHand(
      role === 'batsman' || role === 'keeper' ? gloveMat : skinMat,
      role === 'batsman',
      role === 'keeper'
    );
    handNode.position.y = -0.27;
    elbow.add(handNode);

    hips.add(pivot);
    return { pivot, elbow, handNode };
  };

  const leftArmObj = makeArm(1);
  const rightArmObj = makeArm(-1);

  // Articulated Legs (Hip -> Thigh -> Knee -> Calf -> Ribbed Pads -> Spiked Shoes!)
  const makeLeg = (side) => {
    const xOff = side * 0.112;
    const pivot = new THREE.Group();
    pivot.position.set(xOff, 0.0, 0);

    const thigh = new THREE.Mesh(THIGH_GEO, trouserMat);
    thigh.castShadow = true;
    pivot.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.43;
    pivot.add(knee);

    const calf = new THREE.Mesh(CALF_GEO, trouserMat);
    calf.castShadow = true;
    knee.add(calf);

    if (role === 'batsman' || role === 'keeper') {
      const pad = buildBattingPad(padMat, trimMat);
      knee.add(pad);
    }

    const shoe = buildAthleticShoe(shoeMat, trimMat);
    shoe.position.y = -0.42;
    knee.add(shoe);

    hips.add(pivot);
    return { pivot, knee };
  };

  const leftLegObj = makeLeg(1);
  const rightLegObj = makeLeg(-1);

  // Realistic Sculpted English Willow Cricket Bat
  let batPivot = null;
  if (role === 'batsman') {
    batPivot = new THREE.Group();
    batPivot.position.set(0, -0.055, 0.042);

    // Cane handle with ribbed rubber grip rings
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.019, 0.022, 0.28, 12),
      new THREE.MeshStandardMaterial({ color: secondary, roughness: 0.78 })
    );
    handle.position.y = -0.14;
    batPivot.add(handle);

    for (let r = 0; r < 5; r++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.021, 0.004, 6, 12),
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.9 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -0.04 - r * 0.048;
      batPivot.add(ring);
    }

    // Contoured beveled English willow blade with grain & sponsor sticker
    const willowMat = new THREE.MeshStandardMaterial({
      map: createWillowBatTexture(secondary),
      roughness: 0.44,
      metalness: 0.04
    });
    const blade = new THREE.Mesh(BAT_BLADE_GEO, willowMat);
    blade.position.y = -0.26;
    blade.castShadow = true;
    batPivot.add(blade);

    // Subtle back spine ridge
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.48, 0.024), willowMat);
    spine.position.set(0, -0.52, -0.024);
    batPivot.add(spine);

    rightArmObj.handNode.add(batPivot);
  }

  // Soft ground contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 20),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.30, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.022;
  root.add(shadow);

  const model = {
    root,
    hips,
    torso,
    headGroup,
    leftArm: leftArmObj.pivot,
    rightArm: rightArmObj.pivot,
    leftElbow: leftArmObj.elbow,
    rightElbow: rightArmObj.elbow,
    leftLeg: leftLegObj.pivot,
    rightLeg: rightLegObj.pivot,
    leftKnee: leftLegObj.knee,
    rightKnee: rightLegObj.knee,
    batPivot,
    role,
    hand,
    jerseyMat,
    sleeveMat,
    trimMat,
    helmetMat,
    setColors(p, s) {
      if (!isUmpire) {
        jerseyMat.map = createJerseyTexture(p, s, jerseyNum);
        jerseyMat.needsUpdate = true;
        sleeveMat.color.set(p);
      }
      trimMat.color.set(s);
      helmetMat.color.set(p);
    },
    setHand(h) {
      model.hand = h;
      if (batPivot) {
        const targetHand = h === 'L' ? leftArmObj.handNode : rightArmObj.handNode;
        if (batPivot.parent !== targetHand) targetHand.add(batPivot);
      }
    },
    setIdlePose() {
      hips.position.set(0, 0.94, 0);
      hips.rotation.set(0, 0, 0);
      headGroup.rotation.set(0, 0, 0);
      leftLegObj.pivot.rotation.set(0, 0, 0);
      rightLegObj.pivot.rotation.set(0, 0, 0);
      leftLegObj.knee.rotation.set(0.06, 0, 0);
      rightLegObj.knee.rotation.set(0.06, 0, 0);
      leftArmObj.pivot.rotation.set(0, 0, 0.09);
      rightArmObj.pivot.rotation.set(0, 0, -0.09);
      leftArmObj.elbow.rotation.set(-0.18, 0, 0);
      rightArmObj.elbow.rotation.set(-0.18, 0, 0);

      if (role === 'keeper') {
        hips.position.y = 0.62;
        hips.rotation.x = 0.42;
        headGroup.rotation.x = -0.34;
        leftLegObj.pivot.rotation.set(-0.85, 0, 0.14);
        rightLegObj.pivot.rotation.set(-0.85, 0, -0.14);
        leftLegObj.knee.rotation.set(1.12, 0, 0);
        rightLegObj.knee.rotation.set(1.12, 0, 0);
        leftArmObj.pivot.rotation.set(-0.62, 0, 0.28);
        rightArmObj.pivot.rotation.set(-0.62, 0, -0.28);
        leftArmObj.elbow.rotation.set(-0.45, 0, 0);
        rightArmObj.elbow.rotation.set(-0.45, 0, 0);
      } else if (role === 'batsman') {
        // Textbook side-on athletic batting stance with natural knee flex & elbow bend!
        const s = model.hand === 'L' ? -1 : 1;
        hips.position.y = 0.87;
        hips.rotation.set(0.16, s * -1.18, 0);
        headGroup.rotation.set(-0.10, s * 1.08, 0);
        leftLegObj.pivot.rotation.set(-0.24, 0, 0.15);
        rightLegObj.pivot.rotation.set(-0.08, 0, -0.15);
        leftLegObj.knee.rotation.set(0.32, 0, 0);
        rightLegObj.knee.rotation.set(0.24, 0, 0);
        if (s > 0) {
          rightArmObj.pivot.rotation.set(-0.68, 0.16, -0.18);
          rightArmObj.elbow.rotation.set(-0.55, 0, 0);
          leftArmObj.pivot.rotation.set(-0.82, -0.28, 0.36);
          leftArmObj.elbow.rotation.set(-0.45, 0, 0);
        } else {
          leftArmObj.pivot.rotation.set(-0.68, -0.16, 0.18);
          leftArmObj.elbow.rotation.set(-0.55, 0, 0);
          rightArmObj.pivot.rotation.set(-0.82, 0.28, -0.36);
          rightArmObj.elbow.rotation.set(-0.45, 0, 0);
        }
        if (batPivot) {
          batPivot.rotation.set(0.24, 0, s * 0.18);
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

  const woodMat = new THREE.MeshStandardMaterial({ color: '#e6c186', roughness: 0.42, metalness: 0.04 });
  const bailMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.35 });
  const ledMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#f59e0b',
    emissiveIntensity: 0.18,
    roughness: 0.25
  });

  const stumps = [];
  const xs = [-STUMP_HALF_WIDTH, 0, STUMP_HALF_WIDTH];
  xs.forEach((x) => {
    const stumpGroup = new THREE.Group();
    stumpGroup.position.set(x, 0, 0);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.021, STUMP_HEIGHT, 12), woodMat);
    mesh.position.y = STUMP_HEIGHT / 2;
    mesh.castShadow = true;
    stumpGroup.add(mesh);

    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.042, 12), ledMat);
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
    const bail = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, STUMP_HALF_WIDTH - 0.01, 10), bailMat);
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
    ledMat.emissiveIntensity = on ? 2.8 : 0.18;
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
    new THREE.RingGeometry(0.28, 0.40, 32),
    new THREE.MeshBasicMaterial({ color: '#ffb703', side: THREE.DoubleSide, transparent: true, opacity: 0.92, depthWrite: false })
  );
  outer.rotation.x = -Math.PI / 2;
  outer.position.y = 0.036;
  group.add(outer);

  const inner = new THREE.Mesh(
    new THREE.CircleGeometry(0.18, 28),
    new THREE.MeshBasicMaterial({ color: '#ff3b30', side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false })
  );
  inner.rotation.x = -Math.PI / 2;
  inner.position.y = 0.039;
  group.add(inner);

  const setColor = (hex) => outer.material.color.set(hex);
  const pulse = (t) => {
    const s = 0.92 + Math.sin(t * 7) * 0.14;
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
    metalness: 0.92,
    roughness: 0.16,
    emissive: '#d97706',
    emissiveIntensity: 0.22
  });
  const baseMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.25, metalness: 0.48 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.58, 0.35, 24), baseMat);
  base.position.y = 0.18;
  group.add(base);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 0.65, 20), goldMat);
  stem.position.y = 0.65;
  group.add(stem);

  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.18, 0.82, 24), goldMat);
  cup.position.y = 1.32;
  group.add(cup);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.05, 12, 32), goldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.72;
  group.add(rim);

  [-0.56, 0.56].forEach((x) => {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 10, 20, Math.PI * 1.4), goldMat);
    h.position.set(x, 1.35, 0);
    h.rotation.z = x > 0 ? -Math.PI * 0.7 : Math.PI * 0.7;
    group.add(h);
  });

  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 20), goldMat);
  ball.position.y = 1.98;
  group.add(ball);

  return group;
}
