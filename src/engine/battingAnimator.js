// Professional Multi-Phase Keyframe Cricket Batting Animation Engine
// Smoothly blends IDLE -> BACKLIFT -> STRIDE -> CONTACT -> FOLLOW-THROUGH -> RECOVER
// Supports all 7 distinct real-world cricket shots with automatic RHB / LHB mirroring!

// Pose schema (authored for Right-Handed Batsman, mirrored automatically for Left-Handed!):
// front = leading side (left side for RHB), back = trailing/bottom-hand side (right side for RHB)
// rootX: lateral offset (+ = off-side), rootZ: forward/back offset (- = toward bowler, + = back toward stumps)
// hipsY: center of gravity height (m)
// hipsX/Y/Z: pelvis/torso pitch (lean forward +), yaw (open to off -, rotate to leg +), roll
// headX/Y/Z: head tracking tilt & alignment looking down pitch at the ball
// fArmX/Y/Z, fElbow: front (top) arm & elbow flexion
// bArmX/Y/Z, bElbow: back (bottom) arm & elbow flexion
// fLegX/Z, fKnee: front leg hip & knee flexion
// bLegX/Z, bKnee: back leg hip & knee flexion
// batX/Y/Z: English willow bat wrist pitch/yaw/roll angle

const BASE_IDLE = {
  rootX: 0, rootZ: 0,
  hipsY: 0.87, hipsX: 0.16, hipsYRot: -1.18, hipsZ: 0,
  headX: -0.10, headY: 1.08, headZ: 0,
  fArmX: -0.82, fArmY: -0.28, fArmZ: 0.36, fElbow: -0.45,
  bArmX: -0.68, bArmY: 0.16, bArmZ: -0.18, bElbow: -0.55,
  fLegX: -0.24, fLegZ: 0.15, fKnee: 0.34,
  bLegX: -0.08, bLegZ: -0.15, bKnee: 0.24,
  batX: 0.24, batY: 0, batZ: 0.18
};

const BACKLIFT_POSE = {
  rootX: 0, rootZ: 0.04,
  hipsY: 0.86, hipsX: 0.18, hipsYRot: -1.28, hipsZ: 0,
  headX: -0.12, headY: 1.18, headZ: 0.02,
  fArmX: -1.02, fArmY: -0.35, fArmZ: 0.42, fElbow: -0.68,
  bArmX: -0.92, bArmY: 0.22, bArmZ: -0.24, bElbow: -0.85,
  fLegX: -0.26, fLegZ: 0.16, fKnee: 0.38,
  bLegX: -0.10, bLegZ: -0.16, bKnee: 0.28,
  batX: -0.58, batY: 0.12, batZ: 0.32
};

// Individual professional shot keyframes (t in 0..1 across shot duration)
// 0.00 = backlift ready | 0.24 = foot planted / loaded | 0.38 = EXACT BAT-BALL CONTACT | 0.68 = full follow-through | 1.00 = recovery
export const SHOT_KEYFRAMES = {
  straight: [
    { t: 0.00, p: BACKLIFT_POSE },
    {
      t: 0.24, p: {
        // Front foot strides directly down the V, head leans cleanly over the ball
        rootX: -0.04, rootZ: -0.44,
        hipsY: 0.81, hipsX: 0.28, hipsYRot: -1.05, hipsZ: 0.02,
        headX: -0.14, headY: 0.96, headZ: 0.02,
        fArmX: -1.18, fArmY: -0.22, fArmZ: 0.28, fElbow: -0.78,
        bArmX: -1.05, bArmY: 0.18, bArmZ: -0.14, bElbow: -0.88,
        fLegX: -0.58, fLegZ: 0.10, fKnee: 0.62,
        bLegX: 0.28, bLegZ: -0.12, bKnee: 0.18,
        batX: -0.78, batY: 0.0, batZ: 0.14
      }
    },
    {
      t: 0.38, p: {
        // Vertical blade straight down the ground, high front elbow leading!
        rootX: -0.04, rootZ: -0.54,
        hipsY: 0.79, hipsX: 0.32, hipsYRot: -0.48, hipsZ: 0.0,
        headX: -0.16, headY: 0.44, headZ: 0.0,
        fArmX: -1.35, fArmY: -0.08, fArmZ: 0.14, fElbow: -0.24,
        bArmX: -1.18, bArmY: 0.06, bArmZ: -0.06, bElbow: -0.28,
        fLegX: -0.68, fLegZ: 0.10, fKnee: 0.68,
        bLegX: 0.38, bLegZ: -0.12, bKnee: 0.14,
        batX: 0.18, batY: 0.0, batZ: 0.0
      }
    },
    {
      t: 0.68, p: {
        // Classic textbook high follow-through straight overhead
        rootX: -0.02, rootZ: -0.50,
        hipsY: 0.82, hipsX: 0.14, hipsYRot: -0.08, hipsZ: -0.04,
        headX: -0.12, headY: 0.08, headZ: 0.0,
        fArmX: -2.42, fArmY: 0.10, fArmZ: 0.18, fElbow: -0.35,
        bArmX: -2.28, bArmY: -0.10, bArmZ: -0.12, bElbow: -0.42,
        fLegX: -0.56, fLegZ: 0.10, fKnee: 0.56,
        bLegX: 0.34, bLegZ: -0.12, bKnee: 0.18,
        batX: 0.92, batY: 0.08, batZ: -0.22
      }
    },
    { t: 1.00, p: BASE_IDLE }
  ],

  cover: [
    { t: 0.00, p: BACKLIFT_POSE },
    {
      t: 0.24, p: {
        // Front foot plants cleanly toward off-side (+X)
        rootX: 0.28, rootZ: -0.42,
        hipsY: 0.80, hipsX: 0.26, hipsYRot: -1.32, hipsZ: -0.06,
        headX: -0.16, headY: 1.12, headZ: -0.05,
        fArmX: -1.16, fArmY: -0.42, fArmZ: 0.44, fElbow: -0.74,
        bArmX: -1.02, bArmY: 0.28, bArmZ: -0.22, bElbow: -0.82,
        fLegX: -0.62, fLegZ: 0.26, fKnee: 0.64,
        bLegX: 0.26, bLegZ: -0.16, bKnee: 0.20,
        batX: -0.72, batY: -0.18, batZ: 0.44
      }
    },
    {
      t: 0.38, p: {
        // Elegant open-face drive through the cover pocket
        rootX: 0.34, rootZ: -0.52,
        hipsY: 0.78, hipsX: 0.30, hipsYRot: -0.82, hipsZ: -0.04,
        headX: -0.14, headY: 0.62, headZ: -0.04,
        fArmX: -1.42, fArmY: -0.35, fArmZ: 0.34, fElbow: -0.18,
        bArmX: -1.24, bArmY: -0.18, bArmZ: -0.12, bElbow: -0.24,
        fLegX: -0.72, fLegZ: 0.26, fKnee: 0.70,
        bLegX: 0.36, bLegZ: -0.18, bKnee: 0.14,
        batX: 0.26, batY: -0.28, batZ: 0.18
      }
    },
    {
      t: 0.68, p: {
        // Graceful flowing follow-through finishing above front shoulder!
        rootX: 0.32, rootZ: -0.46,
        hipsY: 0.82, hipsX: 0.14, hipsYRot: -0.32, hipsZ: 0.04,
        headX: -0.10, headY: 0.28, headZ: 0.0,
        fArmX: -2.48, fArmY: 0.32, fArmZ: 0.28, fElbow: -0.52,
        bArmX: -2.26, bArmY: 0.12, bArmZ: -0.26, bElbow: -0.60,
        fLegX: -0.56, fLegZ: 0.22, fKnee: 0.56,
        bLegX: 0.32, bLegZ: -0.16, bKnee: 0.18,
        batX: 0.88, batY: -0.22, batZ: -0.48
      }
    },
    { t: 1.00, p: BASE_IDLE }
  ],

  pull: [
    { t: 0.00, p: BACKLIFT_POSE },
    {
      t: 0.24, p: {
        // Back foot shifts back & pivots, opening hips to leg side
        rootX: -0.12, rootZ: 0.30,
        hipsY: 0.88, hipsX: 0.06, hipsYRot: -0.92, hipsZ: 0.06,
        headX: -0.06, headY: 0.88, headZ: 0.04,
        fArmX: -1.45, fArmY: -0.48, fArmZ: 0.62, fElbow: -0.95,
        bArmX: -1.32, bArmY: 0.34, bArmZ: -0.52, bElbow: -1.05,
        fLegX: 0.14, fLegZ: 0.24, fKnee: 0.22,
        bLegX: -0.38, bLegZ: -0.24, bKnee: 0.42,
        batX: -0.32, batY: 0.62, batZ: 1.15
      }
    },
    {
      t: 0.38, p: {
        // Horizontal cross-bat thunder strike across the body!
        rootX: -0.16, rootZ: 0.34,
        hipsY: 0.87, hipsX: 0.08, hipsYRot: 0.24, hipsZ: 0.04,
        headX: -0.06, headY: -0.14, headZ: 0.02,
        fArmX: -1.52, fArmY: 0.42, fArmZ: 0.32, fElbow: -0.32,
        bArmX: -1.46, bArmY: 0.38, bArmZ: -0.16, bElbow: -0.28,
        fLegX: 0.22, fLegZ: 0.26, fKnee: 0.26,
        bLegX: -0.32, bLegZ: -0.22, bKnee: 0.36,
        batX: 0.12, batY: 1.18, batZ: 1.28
      }
    },
    {
      t: 0.68, p: {
        // Full rotational whip finish wrapping around the left shoulder
        rootX: -0.14, rootZ: 0.28,
        hipsY: 0.88, hipsX: -0.04, hipsYRot: 0.92, hipsZ: -0.06,
        headX: -0.08, headY: -0.78, headZ: 0.0,
        fArmX: -1.78, fArmY: 0.95, fArmZ: 0.24, fElbow: -1.12,
        bArmX: -1.72, bArmY: 0.82, bArmZ: -0.28, bElbow: -0.95,
        fLegX: 0.18, fLegZ: 0.22, fKnee: 0.22,
        bLegX: -0.24, bLegZ: -0.18, bKnee: 0.28,
        batX: 0.48, batY: 1.38, batZ: 0.82
      }
    },
    { t: 1.00, p: BASE_IDLE }
  ],

  hook: [
    { t: 0.00, p: BACKLIFT_POSE },
    {
      t: 0.24, p: {
        // Deep back-foot stance, upper body leaning slightly under rising bouncer
        rootX: -0.14, rootZ: 0.36,
        hipsY: 0.89, hipsX: -0.10, hipsYRot: -0.85, hipsZ: 0.08,
        headX: -0.18, headY: 0.85, headZ: 0.06,
        fArmX: -1.92, fArmY: -0.42, fArmZ: 0.68, fElbow: -1.08,
        bArmX: -1.76, bArmY: 0.36, bArmZ: -0.58, bElbow: -1.15,
        fLegX: 0.18, fLegZ: 0.26, fKnee: 0.28,
        bLegX: -0.42, bLegZ: -0.26, bKnee: 0.46,
        batX: -0.44, batY: 0.72, batZ: 1.24
      }
    },
    {
      t: 0.38, p: {
        // High head-height whip swatting behind square leg!
        rootX: -0.18, rootZ: 0.38,
        hipsY: 0.88, hipsX: -0.14, hipsYRot: 0.42, hipsZ: 0.05,
        headX: -0.22, headY: -0.34, headZ: 0.04,
        fArmX: -2.02, fArmY: 0.56, fArmZ: 0.28, fElbow: -0.26,
        bArmX: -1.94, bArmY: 0.48, bArmZ: -0.18, bElbow: -0.24,
        fLegX: 0.24, fLegZ: 0.26, fKnee: 0.24,
        bLegX: -0.34, bLegZ: -0.24, bKnee: 0.36,
        batX: 0.06, batY: 1.32, batZ: 1.42
      }
    },
    {
      t: 0.68, p: {
        rootX: -0.14, rootZ: 0.32,
        hipsY: 0.89, hipsX: -0.18, hipsYRot: 1.15, hipsZ: -0.06,
        headX: -0.20, headY: -0.92, headZ: 0.0,
        fArmX: -2.28, fArmY: 1.05, fArmZ: 0.26, fElbow: -1.05,
        bArmX: -2.18, bArmY: 0.90, bArmZ: -0.32, bElbow: -0.88,
        fLegX: 0.16, fLegZ: 0.22, fKnee: 0.20,
        bLegX: -0.26, bLegZ: -0.20, bKnee: 0.28,
        batX: 0.42, batY: 1.52, batZ: 0.95
      }
    },
    { t: 1.00, p: BASE_IDLE }
  ],

  sweep: [
    { t: 0.00, p: BACKLIFT_POSE },
    {
      t: 0.26, p: {
        // Classic knee-drop down to the turf, body dipping low!
        rootX: -0.18, rootZ: -0.34,
        hipsY: 0.58, hipsX: 0.42, hipsYRot: -0.92, hipsZ: 0.04,
        headX: -0.34, headY: 0.82, headZ: 0.02,
        fArmX: -1.12, fArmY: -0.45, fArmZ: 0.52, fElbow: -0.82,
        bArmX: -0.98, bArmY: 0.28, bArmZ: -0.42, bElbow: -0.92,
        fLegX: -1.02, fLegZ: 0.16, fKnee: 1.24,
        bLegX: 0.48, bLegZ: -0.16, bKnee: 1.38,
        batX: -0.12, batY: 0.78, batZ: 1.22
      }
    },
    {
      t: 0.42, p: {
        // Low horizontal sweep cleanly across the line of spin
        rootX: -0.22, rootZ: -0.40,
        hipsY: 0.55, hipsX: 0.48, hipsYRot: 0.22, hipsZ: 0.06,
        headX: -0.36, headY: -0.18, headZ: 0.0,
        fArmX: -1.18, fArmY: 0.36, fArmZ: 0.28, fElbow: -0.24,
        bArmX: -1.10, bArmY: 0.34, bArmZ: -0.14, bElbow: -0.22,
        fLegX: -1.08, fLegZ: 0.16, fKnee: 1.32,
        bLegX: 0.54, bLegZ: -0.16, bKnee: 1.44,
        batX: 0.22, batY: 1.22, batZ: 1.34
      }
    },
    {
      t: 0.70, p: {
        rootX: -0.18, rootZ: -0.32,
        hipsY: 0.62, hipsX: 0.34, hipsYRot: 0.68, hipsZ: -0.02,
        headX: -0.28, headY: -0.58, headZ: 0.0,
        fArmX: -1.55, fArmY: 0.88, fArmZ: 0.22, fElbow: -0.95,
        bArmX: -1.48, bArmY: 0.76, bArmZ: -0.22, bElbow: -0.82,
        fLegX: -0.88, fLegZ: 0.16, fKnee: 1.12,
        bLegX: 0.42, bLegZ: -0.16, bKnee: 1.16,
        batX: 0.45, batY: 1.32, batZ: 0.78
      }
    },
    { t: 1.00, p: BASE_IDLE }
  ],

  defensive: [
    { t: 0.00, p: BACKLIFT_POSE },
    {
      t: 0.26, p: {
        // Compact controlled step, tight to the body
        rootX: 0.0, rootZ: -0.28,
        hipsY: 0.83, hipsX: 0.26, hipsYRot: -1.16, hipsZ: 0,
        headX: -0.16, headY: 1.08, headZ: 0,
        fArmX: -0.98, fArmY: -0.22, fArmZ: 0.24, fElbow: -0.62,
        bArmX: -0.84, bArmY: 0.14, bArmZ: -0.12, bElbow: -0.74,
        fLegX: -0.44, fLegZ: 0.12, fKnee: 0.48,
        bLegX: 0.14, bLegZ: -0.12, bKnee: 0.22,
        batX: -0.24, batY: 0.0, batZ: 0.08
      }
    },
    {
      t: 0.42, p: {
        // Dead-bat angle pointing gently downward right beside front pad!
        rootX: 0.0, rootZ: -0.34,
        hipsY: 0.82, hipsX: 0.28, hipsYRot: -0.96, hipsZ: 0,
        headX: -0.18, headY: 0.92, headZ: 0,
        fArmX: -1.04, fArmY: -0.10, fArmZ: 0.16, fElbow: -0.34,
        bArmX: -0.88, bArmY: 0.08, bArmZ: -0.08, bElbow: -0.46,
        fLegX: -0.50, fLegZ: 0.12, fKnee: 0.54,
        bLegX: 0.20, bLegZ: -0.12, bKnee: 0.20,
        batX: -0.20, batY: 0.0, batZ: 0.02
      }
    },
    {
      t: 0.72, p: {
        // Minimal soft-hands check — zero reckless follow-through
        rootX: 0.0, rootZ: -0.28,
        hipsY: 0.83, hipsX: 0.24, hipsYRot: -1.02, hipsZ: 0,
        headX: -0.14, headY: 0.98, headZ: 0,
        fArmX: -0.96, fArmY: -0.14, fArmZ: 0.18, fElbow: -0.42,
        bArmX: -0.82, bArmY: 0.10, bArmZ: -0.10, bElbow: -0.52,
        fLegX: -0.42, fLegZ: 0.12, fKnee: 0.44,
        bLegX: 0.12, bLegZ: -0.12, bKnee: 0.22,
        batX: -0.08, batY: 0.0, batZ: 0.06
      }
    },
    { t: 1.00, p: BASE_IDLE }
  ],

  loft: [
    { t: 0.00, p: BACKLIFT_POSE },
    {
      t: 0.22, p: {
        // Strong wide power base, deep torque coiled in hips & high backlift!
        rootX: -0.06, rootZ: -0.40,
        hipsY: 0.77, hipsX: 0.20, hipsYRot: -1.42, hipsZ: 0.04,
        headX: -0.12, headY: 1.24, headZ: 0.02,
        fArmX: -1.24, fArmY: -0.34, fArmZ: 0.46, fElbow: -0.88,
        bArmX: -1.16, bArmY: 0.28, bArmZ: -0.32, bElbow: -0.96,
        fLegX: -0.64, fLegZ: 0.22, fKnee: 0.72,
        bLegX: 0.30, bLegZ: -0.22, bKnee: 0.32,
        batX: -1.04, batY: 0.18, batZ: 0.42
      }
    },
    {
      t: 0.38, p: {
        // Explosive upward swing arc with massive hip-shoulder snap!
        rootX: -0.04, rootZ: -0.52,
        hipsY: 0.79, hipsX: -0.06, hipsYRot: -0.18, hipsZ: -0.05,
        headX: -0.16, headY: 0.16, headZ: 0.0,
        fArmX: -1.68, fArmY: 0.08, fArmZ: 0.20, fElbow: -0.18,
        bArmX: -1.58, bArmY: -0.04, bArmZ: -0.10, bElbow: -0.20,
        fLegX: -0.66, fLegZ: 0.20, fKnee: 0.62,
        bLegX: 0.38, bLegZ: -0.20, bKnee: 0.16,
        batX: 0.34, batY: 0.08, batZ: 0.08
      }
    },
    {
      t: 0.70, p: {
        // Towering sky-high bat follow-through watching the ball sail into the stands!
        rootX: 0.02, rootZ: -0.46,
        hipsY: 0.85, hipsX: -0.22, hipsYRot: 0.56, hipsZ: -0.08,
        headX: -0.30, headY: -0.32, headZ: -0.04,
        fArmX: -2.72, fArmY: 0.26, fArmZ: 0.24, fElbow: -0.42,
        bArmX: -2.58, bArmY: 0.14, bArmZ: -0.16, bElbow: -0.38,
        fLegX: -0.46, fLegZ: 0.18, fKnee: 0.38,
        bLegX: 0.32, bLegZ: -0.18, bKnee: 0.16,
        batX: 1.12, batY: 0.28, batZ: -0.45
      }
    },
    { t: 1.00, p: BASE_IDLE }
  ]
};

const POSE_KEYS = Object.keys(BASE_IDLE);

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

export function samplePose(keyframes, t) {
  const clamped = Math.max(0, Math.min(1, t));
  let a = keyframes[0];
  let b = keyframes[keyframes.length - 1];
  for (let i = 0; i < keyframes.length - 1; i++) {
    if (clamped >= keyframes[i].t && clamped <= keyframes[i + 1].t) {
      a = keyframes[i];
      b = keyframes[i + 1];
      break;
    }
  }
  const span = Math.max(0.0001, b.t - a.t);
  const f = smoothstep((clamped - a.t) / span);
  const out = {};
  for (const k of POSE_KEYS) {
    out[k] = a.p[k] + (b.p[k] - a.p[k]) * f;
  }
  return out;
}

export function blendPoses(pA, pB, alpha) {
  const f = Math.max(0, Math.min(1, alpha));
  const out = {};
  for (const k of POSE_KEYS) {
    out[k] = pA[k] + (pB[k] - pA[k]) * f;
  }
  return out;
}

export function applyBattingPose(model, pose, baseX, baseZ, hand = 'R') {
  const s = hand === 'L' ? -1 : 1;

  model.root.position.set(baseX + pose.rootX * s, 0, baseZ + pose.rootZ);
  model.hips.position.y = pose.hipsY;
  model.hips.rotation.set(pose.hipsX, pose.hipsYRot * s, pose.hipsZ * s);
  model.headGroup.rotation.set(pose.headX, pose.headY * s, pose.headZ * s);

  if (s > 0) {
    // RHB: front = left, back = right
    model.leftArm.rotation.set(pose.fArmX, pose.fArmY, pose.fArmZ);
    model.leftElbow.rotation.set(pose.fElbow, 0, 0);
    model.rightArm.rotation.set(pose.bArmX, pose.bArmY, pose.bArmZ);
    model.rightElbow.rotation.set(pose.bElbow, 0, 0);
    model.leftLeg.rotation.set(pose.fLegX, 0, pose.fLegZ);
    model.leftKnee.rotation.set(pose.fKnee, 0, 0);
    model.rightLeg.rotation.set(pose.bLegX, 0, pose.bLegZ);
    model.rightKnee.rotation.set(pose.bKnee, 0, 0);
  } else {
    // LHB: exact mirrored biomechanics!
    model.rightArm.rotation.set(pose.fArmX, -pose.fArmY, -pose.fArmZ);
    model.rightElbow.rotation.set(pose.fElbow, 0, 0);
    model.leftArm.rotation.set(pose.bArmX, -pose.bArmY, -pose.bArmZ);
    model.leftElbow.rotation.set(pose.bElbow, 0, 0);
    model.rightLeg.rotation.set(pose.fLegX, 0, -pose.fLegZ);
    model.rightKnee.rotation.set(pose.fKnee, 0, 0);
    model.leftLeg.rotation.set(pose.bLegX, 0, -pose.bLegZ);
    model.leftKnee.rotation.set(pose.bKnee, 0, 0);
  }

  if (model.batPivot) {
    model.batPivot.rotation.set(pose.batX, pose.batY * s, pose.batZ * s);
  }
}

export class BattingAnimator {
  constructor() {
    this.mode = 'idle'; // 'idle' | 'backlift' | 'shot'
    this.shotType = 'straight';
    this.shotTime = 0;
    this.shotDuration = 0.72;
    this.backliftBlend = 0;
    this.currentPose = { ...BASE_IDLE };
  }

  reset() {
    this.mode = 'idle';
    this.shotTime = 0;
    this.backliftBlend = 0;
    this.currentPose = { ...BASE_IDLE };
  }

  startBacklift() {
    if (this.mode !== 'shot') this.mode = 'backlift';
  }

  playShot(shotType = 'straight', timingQuality = 'perfect') {
    this.shotType = SHOT_KEYFRAMES[shotType] ? shotType : 'straight';
    this.mode = 'shot';
    this.shotTime = 0;
    // Fast explosive swing on loft/pull/hook, calm controlled tempo on defensive block!
    const baseDur =
      shotType === 'defensive' ? 0.62 :
      shotType === 'sweep' ? 0.76 :
      shotType === 'loft' || shotType === 'hook' ? 0.68 :
      0.72;
    this.shotDuration = timingQuality === 'poor' ? baseDur * 1.12 : baseDur;
  }

  update(dt, elapsed, model, baseX, baseZ, hand = 'R') {
    let targetPose;
    if (this.mode === 'shot') {
      this.shotTime += dt;
      const u = Math.min(1, this.shotTime / this.shotDuration);
      targetPose = samplePose(SHOT_KEYFRAMES[this.shotType], u);
      if (u >= 1) {
        this.mode = 'idle';
        this.backliftBlend = 0;
      }
      // Crisp responsiveness during swing (fast blend so keyframes read sharply!)
      this.currentPose = blendPoses(this.currentPose, targetPose, 1 - Math.exp(-28 * dt));
    } else if (this.mode === 'backlift') {
      this.backliftBlend = Math.min(1, this.backliftBlend + dt * 3.8);
      targetPose = blendPoses(BASE_IDLE, BACKLIFT_POSE, smoothstep(this.backliftBlend));
      this.currentPose = blendPoses(this.currentPose, targetPose, 1 - Math.exp(-14 * dt));
    } else {
      this.backliftBlend = Math.max(0, this.backliftBlend - dt * 3.2);
      // Living breathing athletic idle stance + subtle bat tap rhythm
      const breathe = Math.sin(elapsed * 3.4);
      const tap = Math.max(0, Math.sin(elapsed * 4.2));
      targetPose = {
        ...BASE_IDLE,
        hipsY: BASE_IDLE.hipsY + breathe * 0.014,
        hipsX: BASE_IDLE.hipsX + breathe * 0.012,
        batX: BASE_IDLE.batX - tap * 0.14
      };
      this.currentPose = blendPoses(this.currentPose, targetPose, 1 - Math.exp(-12 * dt));
    }

    applyBattingPose(model, this.currentPose, baseX, baseZ, hand);
  }
}
