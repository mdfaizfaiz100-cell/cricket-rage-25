// 3D Cricket Ball Physics: Swing, Spin, Pitch Bounce, Seam, Edge Deflection, Stump & Boundary Detection

import {
  BALL_RADIUS,
  STRIKER_STUMPS_Z,
  STUMP_HEIGHT,
  STUMP_HALF_WIDTH,
  BOWLER_CREASE_Z
} from '../data/constants.js';

export const GRAVITY = -10.8;

export function createBallState() {
  return {
    x: 0,
    y: 2.1,
    z: BOWLER_CREASE_Z,
    vx: 0,
    vy: 0,
    vz: 0,
    swingAccel: 0,      // lateral air acceleration (m/s^2)
    spinKickX: 0,       // sideways velocity kick on first bounce
    bounceRest: 0.62,   // vertical bounce restitution
    bounceFricZ: 0.92,  // pace retained after pitch bounce
    bounced: false,     // bounced since release
    bouncedAfterHit: false,
    bounceCount: 0,
    hitByBat: false,
    active: false,
    thrownByFielder: false,
    throwTargetEnd: 'striker', // 'striker' | 'nonstriker'
    variation: 'normal',
    bowlerType: 'fast',
    speedKmh: 135,
    flightTime: 0,
    peakHeight: 0,
    hitDistance: 0,
    lastTouchFielder: -1,
    targetHitThisBall: false,
    pitchBouncePos: null,
    isWide: false,
    isNoBall: false,
    trailColor: '#ffb703'
  };
}

export function launchDelivery(ball, params) {
  const {
    targetX = 0,
    targetZ = 3.2,
    bowlerType = 'fast',
    variation = 'normal',
    speedKmh = 135,
    hand = 'R',
    accuracy = 1.0, // 0..1 (1 = perfect)
    isNoBall = false,
    easyAssist = false
  } = params;

  // Release offset mimics over-the-wicket bowling hand
  const releaseX = hand === 'L' ? 0.42 : -0.42;
  const releaseY = bowlerType === 'fast' ? 2.12 : bowlerType === 'medium' ? 2.02 : 2.18;
  const releaseZ = BOWLER_CREASE_Z + (isNoBall ? 0.55 : -0.15);

  // Apply slight inaccuracy scatter
  const scatter = (1 - accuracy) * 0.65;
  const finalTargetX = targetX + (Math.random() - 0.5) * scatter;
  const finalTargetZ = Math.max(-2.5, Math.min(8.6, targetZ + (Math.random() - 0.5) * scatter * 2.2));

  // Determine delivery movement physics
  let swingAccel = 0;
  let spinKickX = 0;
  let bounceRest = bowlerType === 'fast' ? 0.64 : bowlerType === 'medium' ? 0.58 : 0.52;
  let bounceFricZ = 0.90;
  let effSpeedKmh = speedKmh;
  let trailColor = '#f8fafc';

  if (variation === 'inswing') {
    swingAccel = -3.4; // curves into RHB (+X -> -X)
    trailColor = '#38bdf8';
  } else if (variation === 'outswing') {
    swingAccel = 3.4;  // curves away from RHB (-X -> +X)
    trailColor = '#22d3ee';
  } else if (variation === 'yorker') {
    effSpeedKmh += 4;
    bounceRest = 0.44;
    trailColor = '#f97316';
  } else if (variation === 'bouncer') {
    bounceRest = 0.78;
    bounceFricZ = 0.94;
    trailColor = '#facc15';
  } else if (variation === 'slower') {
    effSpeedKmh *= 0.78;
    bounceRest = 0.52;
    bounceFricZ = 0.84;
    trailColor = '#c084fc';
  } else if (variation === 'flighted') {
    effSpeedKmh *= 0.9;
    bounceRest = 0.55;
    trailColor = '#fbbf24';
  } else if (variation === 'googly' || variation === 'doosra') {
    spinKickX = bowlerType === 'legspin' ? -3.1 : 3.1;
    trailColor = '#f472b6';
  } else if (variation === 'flipper' || variation === 'armball') {
    effSpeedKmh += 8;
    bounceRest = 0.42;
    spinKickX = bowlerType === 'legspin' ? 0.6 : -0.8;
    trailColor = '#60a5fa';
  } else if (bowlerType === 'offspin') {
    spinKickX = -2.8; // turns into RHB
    trailColor = '#34d399';
  } else if (bowlerType === 'legspin') {
    spinKickX = 3.2;  // turns away from RHB
    trailColor = '#10b981';
  }

  // Visual forward speed tuned for readable bounce & fair reaction time (slower & easier in Easy mode!)
  const assistScale = easyAssist ? 0.78 : 1.0;
  const baseFactor = (bowlerType === 'fast' ? 0.64 : bowlerType === 'medium' ? 0.62 : 0.58) * assistScale;
  const vz = (effSpeedKmh / 3.6) * baseFactor; // m/s along +Z

  const dz = Math.max(3.5, finalTargetZ - releaseZ);
  const tb = dz / vz; // time to bounce

  // Aim vx so ball pitches accurately at finalTargetX even with swing
  const vx = (finalTargetX - releaseX - 0.32 * swingAccel * tb * tb) / tb;
  const vy = (BALL_RADIUS - releaseY - 0.5 * GRAVITY * tb * tb) / tb;

  ball.x = releaseX;
  ball.y = releaseY;
  ball.z = releaseZ;
  ball.vx = vx;
  ball.vy = vy;
  ball.vz = vz;
  ball.swingAccel = swingAccel;
  ball.spinKickX = spinKickX;
  ball.bounceRest = bounceRest;
  ball.bounceFricZ = bounceFricZ;
  ball.bounced = false;
  ball.bouncedAfterHit = false;
  ball.bounceCount = 0;
  ball.hitByBat = false;
  ball.active = true;
  ball.thrownByFielder = false;
  ball.variation = variation;
  ball.bowlerType = bowlerType;
  ball.speedKmh = Math.round(effSpeedKmh);
  ball.flightTime = 0;
  ball.peakHeight = releaseY;
  ball.hitDistance = 0;
  ball.lastTouchFielder = -1;
  ball.targetHitThisBall = false;
  ball.pitchBouncePos = null;
  ball.isNoBall = isNoBall;
  ball.isWide = false;
  ball.trailColor = trailColor;
}

export function stepBall(ball, dt, boundaryRadius) {
  if (!ball.active) return null;

  const prevZ = ball.z;
  ball.flightTime += dt;

  // Air drag + lateral swing before bat hit
  if (!ball.hitByBat && !ball.thrownByFielder) {
    if (!ball.bounced) {
      ball.vx += ball.swingAccel * dt;
    }
    ball.vy += GRAVITY * dt;
  } else {
    // Realistic aerodynamic drag after bat hit
    const drag = ball.y > BALL_RADIUS + 0.08 ? 0.14 : 0.42;
    ball.vx *= Math.max(0, 1 - drag * dt);
    ball.vz *= Math.max(0, 1 - drag * dt);
    ball.vy += GRAVITY * dt;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;

  if (ball.y > ball.peakHeight) ball.peakHeight = ball.y;
  if (ball.hitByBat) {
    ball.hitDistance = Math.hypot(ball.x, ball.z - 9.0);
  }

  // Ground bounce
  if (ball.y <= BALL_RADIUS) {
    ball.y = BALL_RADIUS;
    if (Math.abs(ball.vy) > 0.75) {
      const rest = ball.hitByBat ? 0.48 : ball.bounceRest;
      ball.vy = Math.abs(ball.vy) * rest;

      if (!ball.bounced && !ball.hitByBat && !ball.thrownByFielder) {
        ball.bounced = true;
        ball.pitchBouncePos = { x: ball.x, z: ball.z };
        ball.vx += ball.spinKickX;
        ball.vz *= ball.bounceFricZ;
      } else if (ball.hitByBat) {
        ball.bouncedAfterHit = true;
        ball.vx *= 0.88;
        ball.vz *= 0.88;
      }
      ball.bounceCount += 1;
      return { event: 'bounce', intensity: Math.min(1, Math.abs(ball.vy) / 8) };
    } else {
      ball.vy = 0;
      if (ball.hitByBat) {
        ball.bouncedAfterHit = true;
      }
      // Turf rolling friction
      const rollFric = Math.exp(-1.28 * dt);
      ball.vx *= rollFric;
      ball.vz *= rollFric;
      if (ball.hitByBat && Math.hypot(ball.vx, ball.vz) < 0.45) {
        return { event: 'stopped' };
      }
    }
  }

  // Striker stumps collision (only on unhit deliveries)
  if (!ball.hitByBat && !ball.thrownByFielder && prevZ <= STRIKER_STUMPS_Z && ball.z >= STRIKER_STUMPS_Z) {
    const tCross = (STRIKER_STUMPS_Z - prevZ) / Math.max(0.0001, ball.z - prevZ);
    const xAt = ball.x - ball.vx * dt * (1 - tCross);
    const yAt = ball.y - ball.vy * dt * (1 - tCross);
    if (Math.abs(xAt) <= STUMP_HALF_WIDTH + BALL_RADIUS * 1.15 && yAt <= STUMP_HEIGHT + BALL_RADIUS * 0.9 && yAt >= 0) {
      return { event: 'stumps_hit', x: xAt, y: yAt };
    }
  }

  // Boundary detection after bat hit
  if (ball.hitByBat && !ball.thrownByFielder) {
    const dist = Math.hypot(ball.x, ball.z);
    if (dist >= boundaryRadius) {
      if (!ball.bouncedAfterHit && ball.y > 0.28) {
        return { event: 'boundary_six', distance: Math.round(dist + Math.max(0, ball.y * 1.35)) };
      }
      return { event: 'boundary_four', distance: Math.round(dist) };
    }
  }

  // Past keeper detection (dot/wide/bye)
  if (!ball.hitByBat && !ball.thrownByFielder && ball.z > STRIKER_STUMPS_Z + 3.8) {
    return { event: 'keeper_take' };
  }

  return null;
}

// Compute where the ball arrives at the popping crease for timing bar & AI!
export function predictArrivalAtZ(ball, targetZ = 9.0) {
  if (!ball.active || ball.vz <= 0.1) return null;
  const dz = targetZ - ball.z;
  const timeLeft = dz / ball.vz;
  const predX = ball.x + ball.vx * timeLeft + (ball.bounced ? 0 : 0.5 * ball.swingAccel * timeLeft * timeLeft);
  return { timeLeft, predX, dz };
}

// Compute shot velocity from timing quality, shot type, aim direction, and loft flag
export function computeShotVelocity(opts) {
  const {
    shotType = 'straight',
    aimAngle = 0,     // radians, 0 = straight down -Z, + = right (+X off-side), - = left (-X leg-side)
    loft = false,
    timingError = 0,  // signed seconds (- = early, + = late)
    ball,
    batsmanHand = 'R',
    powerBonus = 1.0,
    easyAssist = false
  } = opts;

  const absErr = Math.abs(timingError);
  const perfWin = easyAssist ? 0.11 : 0.06;
  const goodWin = easyAssist ? 0.21 : 0.135;
  const earlyWin = easyAssist ? 0.30 : 0.22;

  // Matchup factor: authentic shot selection rewards reading pitch length & pace!
  const bounceZ = ball.pitchBouncePos ? ball.pitchBouncePos.z : 4.0;
  let matchupBonus = 1.0;
  if ((shotType === 'straight' || shotType === 'cover') && bounceZ >= 3.2 && bounceZ <= 7.2) {
    matchupBonus = 1.08; // half-volley / good-length drive zone!
  } else if ((shotType === 'pull' || shotType === 'hook') && bounceZ < 2.2) {
    matchupBonus = 1.12; // short-pitched bouncer crunched!
  } else if ((shotType === 'pull' || shotType === 'hook') && bounceZ > 7.2) {
    matchupBonus = 0.78; // trying to pull a full yorker -> mistimed!
  } else if (shotType === 'sweep' && (ball.bowlerType === 'offspin' || ball.bowlerType === 'legspin')) {
    matchupBonus = 1.10; // sweeps love spin!
  } else if (shotType === 'defensive' && bounceZ > 7.0) {
    matchupBonus = 1.05; // solid yorker defense!
  }

  // Natural pace transfer from fast bowling (extra ping off the middle!)
  const paceFactor = 0.94 + Math.min(0.14, Math.max(0, ((ball.speedKmh || 120) - 85) / 480));

  let quality = 'good';
  let powerMult = 1.0;
  let elevDeg = loft ? 32 : 4;
  let angleJitter = 0;

  if (absErr <= perfWin) {
    quality = 'perfect';
    powerMult = 1.20;
    elevDeg = loft ? 35 : 3;
    angleJitter = (Math.random() - 0.5) * 0.04;
  } else if (absErr <= goodWin) {
    quality = 'good';
    powerMult = 0.98;
    elevDeg = loft ? 33 : 5;
    angleJitter = (Math.random() - 0.5) * 0.11;
  } else if (absErr <= earlyWin) {
    quality = timingError < 0 ? 'early' : 'late';
    powerMult = easyAssist ? 0.74 : 0.65;
    elevDeg = loft ? (easyAssist ? 42 : 49) : 14;
    angleJitter = (timingError < 0 ? -0.26 : 0.26) + (Math.random() - 0.5) * 0.15;
  } else {
    quality = 'edge';
    const edgeSign = batsmanHand === 'L' ? -1 : 1;
    const edgeAngle = Math.PI - edgeSign * (0.28 + Math.random() * 0.55);
    const speed = 13 + Math.random() * 8;
    const elev = ((28 + Math.random() * 24) * Math.PI) / 180;
    return {
      vx: Math.sin(edgeAngle) * Math.cos(elev) * speed,
      vy: Math.sin(elev) * speed,
      vz: -Math.cos(edgeAngle) * Math.cos(elev) * speed,
      quality,
      timingLabel: timingError < 0 ? 'POOR · TOO EARLY' : 'POOR · EDGED!'
    };
  }

  // Shot-specific tuning matching real bat face angle & trajectory
  let baseSpeed = 24.5;
  let targetAngle = aimAngle + angleJitter;

  if (shotType === 'defensive') {
    baseSpeed = 5.8;
    elevDeg = 2;
    powerMult = 0.75;
  } else if (shotType === 'straight') {
    baseSpeed = loft ? 28.8 : 26.2;
  } else if (shotType === 'cover') {
    baseSpeed = loft ? 28.2 : 25.8;
  } else if (shotType === 'pull') {
    baseSpeed = loft ? 29.0 : 26.5;
  } else if (shotType === 'hook') {
    baseSpeed = 29.4;
    elevDeg = quality === 'perfect' ? 34 : 44;
  } else if (shotType === 'sweep') {
    baseSpeed = loft ? 26.8 : 24.2;
  } else if (shotType === 'loft') {
    baseSpeed = 31.0;
    elevDeg = quality === 'perfect' ? 34 : quality === 'good' ? 38 : 50;
  }

  const speed = baseSpeed * powerMult * powerBonus * matchupBonus * paceFactor;
  const elev = (elevDeg * Math.PI) / 180;

  return {
    vx: Math.sin(targetAngle) * Math.cos(elev) * speed,
    vy: Math.sin(elev) * speed,
    vz: -Math.cos(targetAngle) * Math.cos(elev) * speed,
    quality,
    timingLabel:
      quality === 'perfect'
        ? 'PERFECT TIMING!'
        : quality === 'good'
        ? 'GOOD TIMING'
        : timingError < 0
        ? 'POOR · EARLY'
        : 'POOR · LATE'
  };
}
