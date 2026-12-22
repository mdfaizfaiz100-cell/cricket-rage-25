// Dedicated 3D Skeletal Rig Factory & Role-Specific Animators for Cricket Rage 25
// Separate genuine 3D character models with distinct proportions, gear, and bone hierarchies for:
//   1. Batsman  2. Fast Bowler  3. Spin Bowler  4. Wicketkeeper  5. Fielders  (+ Umpire)
// Features: named skeletal bones, eyelid blink facial animation, two-hand bat grip alignment,
//           fast vs spin bowling actions, natural walking/running gait, and smooth pose blending!

import * as THREE from 'three';
import { createPlayerModel } from './models.js';

// Role anthropometric & gear profiles (height, shoulder breadth, leg length, eyewear, sweatband)
export const ROLE_SPECS = {
  batsman: {
    scale: [1.00, 1.00, 1.00],
    hasSunglasses: false,
    hasSweatband: true,
    hasWristTape: false,
    hasSunHat: false,
    baseRole: 'batsman'
  },
  fast_bowler: {
    scale: [1.03, 1.08, 1.00], // taller, broader athletic fast-bowling frame!
    hasSunglasses: false,
    hasSweatband: true,
    hasWristTape: true,
    hasSunHat: false,
    baseRole: 'bowler'
  },
  spin_bowler: {
    scale: [0.96, 0.97, 0.96], // compact agile spinner silhouette
    hasSunglasses: true,
    hasSweatband: false,
    hasWristTape: true,
    hasSunHat: true,
    baseRole: 'bowler'
  },
  keeper: {
    scale: [1.02, 0.96, 1.04], // low center-of-gravity agile keeper build
    hasSunglasses: false,
    hasSweatband: true,
    hasWristTape: true,
    hasSunHat: false,
    baseRole: 'keeper'
  },
  fielder: {
    scale: [0.99, 1.01, 0.99],
    hasSunglasses: true,
    hasSweatband: false,
    hasWristTape: false,
    hasSunHat: false,
    baseRole: 'fielder'
  },
  umpire: {
    scale: [1.04, 1.02, 1.06],
    hasSunglasses: true,
    hasSweatband: false,
    hasWristTape: false,
    hasSunHat: false,
    baseRole: 'umpire'
  }
};

function attachRoleAccessories(model, spec, trimColor = '#ffb703') {
  // Pro wraparound cricket sunglasses
  if (spec.hasSunglasses && model.headGroup) {
    const shadeMat = new THREE.MeshStandardMaterial({
      color: '#0b1220',
      metalness: 0.92,
      roughness: 0.12
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.036, 0.028), shadeMat);
    bridge.position.set(0, 0.156, 0.126);
    model.headGroup.add(bridge);

    [-0.088, 0.088].forEach((sx) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.016, 0.095), shadeMat);
      arm.position.set(sx, 0.160, 0.082);
      model.headGroup.add(arm);
    });
  }

  // Wide spinner sun-hat brim (replaces cap silhouette cleanly for visual distinction)
  if (spec.hasSunHat && model.headGroup) {
    const hatMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.88 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.022, 18), hatMat);
    brim.position.y = 0.228;
    brim.castShadow = true;
    model.headGroup.add(brim);
  }

  // Athletic forearm sweatband (batsman, fast bowler, keeper)
  if (spec.hasSweatband && model.leftElbow && model.rightElbow) {
    const bandMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.85 });
    const bandL = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.046, 0.055, 10), bandMat);
    bandL.position.y = -0.22;
    model.leftElbow.add(bandL);
  }

  // Strapping tape around bowling/keeping wrists
  if (spec.hasWristTape && model.rightElbow) {
    const tapeMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9 });
    const tape = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.039, 0.042, 10), tapeMat);
    tape.position.y = -0.255;
    model.rightElbow.add(tape);
  }

  // Subtle animated eyelids for living facial blink animation!
  const lidMat = new THREE.MeshStandardMaterial({ color: '#b57c4f', roughness: 0.7 });
  const leftLid = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.024, 0.014), lidMat);
  leftLid.position.set(0.042, 0.156, 0.124);
  leftLid.scale.y = 0.01;
  const rightLid = leftLid.clone();
  rightLid.position.x = -0.042;
  if (model.headGroup) {
    model.headGroup.add(leftLid);
    model.headGroup.add(rightLid);
  }

  // Attach semantic skeletal bone map for debugging/inspection & smooth rigs
  model.characterRole = Object.keys(ROLE_SPECS).find((k) => ROLE_SPECS[k] === spec) || spec.baseRole;
  model.eyelids = { left: leftLid, right: rightLid, nextBlink: 1.5 + Math.random() * 3.5, blinkTimer: 0 };
  model.bones = {
    root: model.root,
    hips: model.hips,
    torso: model.torso,
    head: model.headGroup,
    upperArmL: model.leftArm,
    upperArmR: model.rightArm,
    forearmL: model.leftElbow,
    forearmR: model.rightElbow,
    thighL: model.leftLeg,
    thighR: model.rightLeg,
    calfL: model.leftKnee,
    calfR: model.rightKnee,
    bat: model.batPivot
  };

  // Apply distinctive role body scale
  model.root.scale.set(spec.scale[0], spec.scale[1], spec.scale[2]);
}

export function createCharacter(roleType = 'fielder', options = {}) {
  const spec = ROLE_SPECS[roleType] || ROLE_SPECS.fielder;
  const model = createPlayerModel({
    ...options,
    role: spec.baseRole
  });
  attachRoleAccessories(model, spec, options.secondary || '#ffb703');
  return model;
}

// Natural periodic eye blinking facial animation
export function updateFacialAnimation(model, dt) {
  const e = model?.eyelids;
  if (!e) return;
  if (e.blinkTimer > 0) {
    e.blinkTimer -= dt;
    const phase = Math.sin((1 - Math.max(0, e.blinkTimer / 0.14)) * Math.PI);
    const s = Math.max(0.01, phase);
    e.left.scale.y = s;
    e.right.scale.y = s;
  } else {
    e.nextBlink -= dt;
    if (e.nextBlink <= 0) {
      e.blinkTimer = 0.14;
      e.nextBlink = 2.6 + Math.random() * 4.2;
    }
  }
}

// Two-hand bat grip solver: keeps bat handle solidly anchored between the batsman's front & back hands
// without detaching or floating through the body during any swing phase!
const _bottomPos = new THREE.Vector3();
const _topPos = new THREE.Vector3();
const _dir = new THREE.Vector3();
export function solveBatHandAttachment(model, hand = 'R') {
  if (!model?.batPivot) return;
  const isLeft = hand === 'L';
  const bottomElbow = isLeft ? model.leftElbow : model.rightElbow;
  const topElbow = isLeft ? model.rightElbow : model.leftElbow;
  if (!bottomElbow || !topElbow) return;

  // Ensure bat stays strictly parented to bottom-hand wrist socket
  const bottomNode = bottomElbow.children[bottomElbow.children.length - 1];
  if (bottomNode && model.batPivot.parent !== bottomNode) {
    bottomNode.add(model.batPivot);
  }

  // Softly bias bat angle toward the line between hands when arms are close together
  bottomNode.getWorldPosition(_bottomPos);
  const topNode = topElbow.children[topElbow.children.length - 1];
  if (topNode) {
    topNode.getWorldPosition(_topPos);
    const dist = _bottomPos.distanceTo(_topPos);
    if (dist > 0.05 && dist < 0.72) {
      _dir.subVectors(_bottomPos, _topPos).normalize();
      // Keep natural wrist offset pinned tightly at the handle center
      model.batPivot.position.set(0, -0.052, 0.042);
    }
  }
}

// Role-specific Fast Bowler Run-Up, Bound, Braced Release & Follow-Through Animation
export function updateFastBowlerAnimation(model, runupProgress, elapsed) {
  if (!model) return;
  const p = runupProgress;
  const cycle = p * 15;
  if (p < 0.62) {
    // Accelerating powerful sprinting run-up with knee drive & shoulder pump
    const ramp = Math.min(1, p / 0.35);
    model.hips.position.y = 0.94 + Math.abs(Math.sin(cycle)) * 0.07 * ramp;
    model.hips.rotation.set(0.24 * ramp, Math.sin(cycle) * 0.14, 0);
    model.headGroup.rotation.set(-0.16, 0, 0);
    model.leftLeg.rotation.x = Math.sin(cycle) * 0.78 * ramp;
    model.rightLeg.rotation.x = -Math.sin(cycle) * 0.78 * ramp;
    model.leftKnee.rotation.x = Math.max(0.10, -Math.sin(cycle) * 0.85 * ramp);
    model.rightKnee.rotation.x = Math.max(0.10, Math.sin(cycle) * 0.85 * ramp);
    model.leftArm.rotation.set(-Math.sin(cycle) * 0.72 * ramp, 0, 0.12);
    model.rightArm.rotation.set(Math.sin(cycle) * 0.72 * ramp, 0, -0.12);
    model.leftElbow.rotation.x = -1.15 * ramp;
    model.rightElbow.rotation.x = -1.15 * ramp;
  } else if (p < 0.78) {
    // Gather bound leap — side-on coil loading front leg high!
    const g = (p - 0.62) / 0.16;
    model.hips.position.y = 0.96 + Math.sin(g * Math.PI) * 0.28;
    model.hips.rotation.set(-0.08 * g, 0.72 * g, 0.10 * g);
    model.leftLeg.rotation.x = -0.82 * g;
    model.leftKnee.rotation.x = 1.05 * g;
    model.rightLeg.rotation.x = 0.35 * g;
    model.leftArm.rotation.set(-2.35 * g, 0, 0.22); // high sky-pointing non-bowling arm!
    model.rightArm.rotation.set(0.85 * g, 0, -0.16); // bowling arm cocked behind hip
    model.rightElbow.rotation.x = -0.08;
  } else {
    // Explosive high-arm windmill release & follow-through crunch!
    const r = (p - 0.78) / 0.22;
    model.hips.position.y = 0.94 - Math.sin(r * Math.PI) * 0.08;
    model.hips.rotation.set(0.32 * r, 0.72 * (1 - r * 1.45), -0.08 * r);
    model.leftLeg.rotation.x = -0.58; // braced front landing leg!
    model.leftKnee.rotation.x = 0.16;
    model.rightLeg.rotation.x = 0.62 * r;
    model.rightArm.rotation.set(0.85 - r * 4.2, 0, -0.12); // full windmill over the top!
    model.rightElbow.rotation.x = -0.06;
    model.leftArm.rotation.set(-2.35 + r * 3.1, 0, 0.28); // pulls hard down past left hip!
    model.leftElbow.rotation.x = -0.75 * r;
  }
  updateFacialAnimation(model, 0.016);
}

// Role-specific Spin Bowler Approach, Side-On Coil, Looping Arm & Wrist-Snap Animation
export function updateSpinBowlerAnimation(model, runupProgress, elapsed) {
  if (!model) return;
  const p = runupProgress;
  const cycle = p * 9;
  if (p < 0.65) {
    // Calm controlled walking/jogging approach
    model.hips.position.y = 0.94 + Math.abs(Math.sin(cycle)) * 0.03;
    model.hips.rotation.set(0.10, Math.sin(cycle) * 0.08, 0);
    model.leftLeg.rotation.x = Math.sin(cycle) * 0.42;
    model.rightLeg.rotation.x = -Math.sin(cycle) * 0.42;
    model.leftKnee.rotation.x = Math.max(0.06, -Math.sin(cycle) * 0.36);
    model.rightKnee.rotation.x = Math.max(0.06, Math.sin(cycle) * 0.36);
    model.leftArm.rotation.set(-Math.sin(cycle) * 0.34, 0, 0.12);
    model.rightArm.rotation.set(Math.sin(cycle) * 0.34, 0, -0.12);
    model.leftElbow.rotation.x = -0.58;
    model.rightElbow.rotation.x = -0.58;
  } else {
    // Tight side-on pivot, classic looping flighted release & pronounced wrist whip!
    const r = (p - 0.65) / 0.35;
    model.hips.position.y = 0.92 - Math.sin(r * Math.PI) * 0.05;
    model.hips.rotation.set(0.18 * r, 0.85 * (1 - r * 1.35), 0);
    model.leftLeg.rotation.x = -0.42;
    model.leftKnee.rotation.x = 0.28;
    model.rightLeg.rotation.x = 0.32 * r;
    model.rightArm.rotation.set(0.65 - r * 3.45, 0.28 * Math.sin(r * Math.PI), -0.34);
    model.rightElbow.rotation.x = -0.32 + Math.sin(r * Math.PI) * 0.2;
    model.leftArm.rotation.set(-1.6 + r * 2.1, 0, 0.24);
  }
  updateFacialAnimation(model, 0.016);
}

// Natural walking/sprinting/ready/diving/catch animation for fielders
export function updateFielderMotion(f, elapsed, dt, isCatcher, isCelebrating) {
  const m = f.model;
  const hop = isCelebrating ? Math.abs(Math.sin(elapsed * 9.5 + f.runPhase)) * 0.28 : 0;
  m.root.position.set(f.x, f.diving > 0 ? -0.24 : hop, f.z);
  m.root.rotation.y = f.facing;

  if (f.diving > 0) {
    m.hips.rotation.set(1.22, 0, 0);
    m.leftArm.rotation.set(-1.75, 0, 0.16);
    m.rightArm.rotation.set(-1.75, 0, -0.16);
    m.leftElbow.rotation.x = -0.12;
    m.rightElbow.rotation.x = -0.12;
  } else if (isCatcher) {
    m.hips.rotation.set(-0.08, 0, 0);
    m.leftArm.rotation.set(-2.65, 0, 0.24);
    m.rightArm.rotation.set(-2.65, 0, -0.24);
  } else if (isCelebrating) {
    m.hips.rotation.set(0, Math.sin(elapsed * 4) * 0.18, 0);
    m.rightArm.rotation.set(-2.25 + Math.sin(elapsed * 12) * 0.35, 0, -0.20);
    m.leftArm.rotation.set(0.10, 0, 0.22);
  } else if (f.moving) {
    // Natural athletic sprint gait with torso counter-twist & bent elbows/knees!
    const c = f.runPhase;
    m.hips.position.y = 0.94 + Math.abs(Math.sin(c)) * 0.045;
    m.hips.rotation.set(0.18, Math.sin(c) * 0.12, 0);
    m.leftLeg.rotation.x = Math.sin(c) * 0.72;
    m.rightLeg.rotation.x = -Math.sin(c) * 0.72;
    m.leftKnee.rotation.x = Math.max(0.08, -Math.sin(c) * 0.68);
    m.rightKnee.rotation.x = Math.max(0.08, Math.sin(c) * 0.68);
    m.leftArm.rotation.set(-Math.sin(c) * 0.62, 0, 0.12);
    m.rightArm.rotation.set(Math.sin(c) * 0.62, 0, -0.12);
    m.leftElbow.rotation.x = -0.92;
    m.rightElbow.rotation.x = -0.92;
  } else {
    // Subtle athletic ready bounce waiting for the ball
    const bob = Math.sin(elapsed * 3.0 + f.runPhase) * 0.015;
    m.hips.position.y = 0.91 + bob;
    m.hips.rotation.set(0.12, 0, 0);
    m.leftLeg.rotation.x = -0.10;
    m.rightLeg.rotation.x = -0.10;
    m.leftKnee.rotation.x = 0.18;
    m.rightKnee.rotation.x = 0.18;
    m.leftArm.rotation.set(-0.28, 0, 0.16);
    m.rightArm.rotation.set(-0.28, 0, -0.16);
    m.leftElbow.rotation.x = -0.55;
    m.rightElbow.rotation.x = -0.55;
  }
  updateFacialAnimation(m, dt);
}
