// Bowling AI, Batting AI, and Fielding AI (chasing, catching, diving, boundary save, throws)

import { BOWLING_VARIATIONS, STRIKER_STUMPS_Z, BOWLER_STUMPS_Z } from '../data/constants.js';

export function chooseAIBowl(opts) {
  const {
    bowlerType = 'fast',
    difficulty = 0.5,
    batsmanHand = 'R',
    forcedVariation = null,
    ballsRemaining = 12,
    targetNeeded = 10
  } = opts;

  const list = BOWLING_VARIATIONS[bowlerType] || BOWLING_VARIATIONS.medium;
  let picked = list[Math.floor(Math.random() * list.length)];

  if (forcedVariation) {
    picked = list.find((v) => v.id === forcedVariation) || picked;
  } else if (difficulty > 0.65 && ballsRemaining <= 3 && targetNeeded <= 10) {
    // Smart death bowling: yorkers & slower balls!
    const r = Math.random();
    if (r < 0.45) picked = list.find((v) => v.id === 'yorker') || picked;
    else if (r < 0.72) picked = list.find((v) => v.id === 'slower') || picked;
  }

  // Pick smart pitch landing spot (x, z)
  const offSign = batsmanHand === 'L' ? -1 : 1;
  let targetX = (Math.random() * 0.55 - 0.12) * offSign;
  let targetZ = 2.8 + Math.random() * 3.0; // good length

  if (picked.id === 'yorker') {
    targetZ = 7.4 + Math.random() * 1.1;
    targetX = (Math.random() - 0.5) * 0.34;
  } else if (picked.id === 'bouncer') {
    targetZ = -1.6 + Math.random() * 2.4;
    targetX = (Math.random() - 0.5) * 0.38;
  } else if (picked.id === 'inswing') {
    targetX = 0.38 * offSign;
    targetZ = 4.6 + Math.random() * 1.6;
  } else if (picked.id === 'outswing') {
    targetX = -0.1 * offSign;
    targetZ = 4.8 + Math.random() * 1.4;
  } else if (bowlerType === 'offspin' || bowlerType === 'legspin') {
    targetZ = 4.0 + Math.random() * 2.6;
    targetX = (Math.random() - 0.3) * 0.52 * offSign;
  }

  // Occasional wide or no-ball on lower difficulty for realism
  let isNoBall = false;
  if (!forcedVariation && Math.random() < Math.max(0.015, (1 - difficulty) * 0.055)) {
    isNoBall = true;
  }
  if (!forcedVariation && !isNoBall && Math.random() < Math.max(0.02, (1 - difficulty) * 0.065)) {
    targetX = (Math.random() > 0.5 ? 1 : -1) * (1.28 + Math.random() * 0.32);
  }

  const accuracy = 0.55 + difficulty * 0.42;
  return {
    variation: picked.id,
    variationLabel: picked.label,
    speedKmh: picked.speed + (Math.random() - 0.5) * 6,
    targetX,
    targetZ,
    accuracy,
    isNoBall
  };
}

export function decideAIShot(ball, difficulty = 0.65, requiredRate = 8, isFreeHit = false) {
  // Check if ball is way wide
  if (Math.abs(ball.x) > 1.15) {
    return { shouldSwing: false };
  }

  const aggressive = requiredRate >= 9 || isFreeHit || Math.random() < 0.42;
  const hitChance = 0.68 + difficulty * 0.24 - (ball.variation === 'yorker' ? 0.16 : 0) - (ball.variation === 'bouncer' ? 0.08 : 0);

  if (!isFreeHit && Math.random() > hitChance) {
    return { shouldSwing: false }; // beaten!
  }

  // Choose realistic shot angle & timing scatter
  const r = Math.random();
  let shotType = 'straight';
  let aimAngle = (Math.random() - 0.5) * 0.85;
  let loft = aggressive && Math.random() < (0.35 + difficulty * 0.25);

  if (ball.pitchBouncePos && ball.pitchBouncePos.z < 1.8) {
    shotType = Math.random() < 0.5 ? 'pull' : 'hook';
    aimAngle = -1.1 + (Math.random() - 0.5) * 0.55;
  } else if (ball.x > 0.28) {
    shotType = 'cover';
    aimAngle = 0.72 + (Math.random() - 0.5) * 0.45;
  } else if (ball.bowlerType === 'offspin' || ball.bowlerType === 'legspin') {
    if (r < 0.35) {
      shotType = 'sweep';
      aimAngle = -1.15 + (Math.random() - 0.5) * 0.35;
    } else if (r < 0.65) {
      shotType = 'straight';
      aimAngle = (Math.random() - 0.5) * 0.6;
    }
  }

  const timingSpread = 0.19 - difficulty * 0.075;
  const timingError = (Math.random() - 0.5) * timingSpread * 2.1;

  return {
    shouldSwing: true,
    shotType,
    aimAngle,
    loft,
    timingError
  };
}

export function updateFieldersAI(fielders, ball, dt, boundaryRadius) {
  let result = null;

  // Choose closest fielder to chase active hit ball
  let chaserIdx = -1;
  if (ball.hitByBat && !ball.thrownByFielder) {
    let bestScore = Infinity;
    fielders.forEach((f, i) => {
      // Predict intercept point lightly ahead of ball
      const tx = ball.x + ball.vx * 0.28;
      const tz = ball.z + ball.vz * 0.28;
      const d = Math.hypot(f.x - tx, f.z - tz);
      if (d < bestScore) {
        bestScore = d;
        chaserIdx = i;
      }
    });
  }

  fielders.forEach((f, i) => {
    const isChaser = i === chaserIdx;
    let goalX = f.homeX;
    let goalZ = f.homeZ;
    let speed = 3.2;

    if (isChaser) {
      goalX = ball.x + ball.vx * 0.18;
      goalZ = ball.z + ball.vz * 0.18;
      // Keep inside boundary rope
      const gDist = Math.hypot(goalX, goalZ);
      if (gDist > boundaryRadius - 0.8) {
        goalX *= (boundaryRadius - 0.8) / gDist;
        goalZ *= (boundaryRadius - 0.8) / gDist;
      }
      speed = f.sprintSpeed || 7.6;
    } else if (ball.hitByBat && !ball.thrownByFielder) {
      // Backup fielders drift slightly toward stumps/ball
      goalX = f.homeX * 0.85 + ball.x * 0.15;
      goalZ = f.homeZ * 0.85 + ball.z * 0.15;
      speed = 4.6;
    }

    const dx = goalX - f.x;
    const dz = goalZ - f.z;
    const distGoal = Math.hypot(dx, dz);

    if (distGoal > 0.25) {
      const move = Math.min(distGoal, speed * dt);
      f.x += (dx / distGoal) * move;
      f.z += (dz / distGoal) * move;
      f.facing = Math.atan2(dx, dz);
      f.moving = true;
      f.runPhase += dt * speed * 1.9;
    } else {
      f.moving = false;
      f.facing = Math.atan2(-f.x, STRIKER_STUMPS_Z - f.z);
    }

    // Intercept checks ONLY for chaser (or very close fielder)
    if (ball.hitByBat && !ball.thrownByFielder && ball.flightTime > 0.14) {
      const distBall = Math.hypot(f.x - ball.x, f.z - ball.z);

      // Catch attempt! (before ball bounces after bat hit)
      if (!ball.bouncedAfterHit && ball.y >= 0.35 && ball.y <= 2.35 && distBall < 1.75) {
        const catchProb = Math.min(0.92, f.catchSkill || 0.78);
        if (ball.lastTouchFielder !== i) {
          ball.lastTouchFielder = i;
          if (Math.random() < catchProb) {
            result = { event: 'caught', fielderIdx: i, fielderRole: f.role };
          } else {
            // Dropped catch deflects ball down!
            ball.vy = 1.4;
            ball.vx *= 0.45;
            ball.vz *= 0.45;
            ball.bouncedAfterHit = true;
            f.diving = 0.65;
            result = { event: 'dropped', fielderIdx: i };
          }
        }
      }
      // Ground fielding stop / dive!
      else if (ball.bouncedAfterHit && ball.y <= 0.95 && distBall < (f.diving > 0 ? 2.0 : 1.55)) {
        const ballSpeed = Math.hypot(ball.vx, ball.vz);
        if (ballSpeed > 18 && Math.random() < 0.22) {
          // Great diving effort, slightly slows it!
          f.diving = 0.6;
          ball.vx *= 0.55;
          ball.vz *= 0.55;
        } else {
          f.diving = ballSpeed > 11 ? 0.55 : 0;
          result = { event: 'fielded', fielderIdx: i, fielderRole: f.role, pos: { x: f.x, z: f.z } };
        }
      }
    }

    if (f.diving > 0) f.diving = Math.max(0, f.diving - dt);
  });

  return result;
}

export function computeThrowToStumps(fromX, fromZ, end = 'striker') {
  const tz = end === 'striker' ? STRIKER_STUMPS_Z : BOWLER_STUMPS_Z;
  const dx = -fromX;
  const dz = tz - fromZ;
  const dist = Math.hypot(dx, dz);
  const speed = Math.min(31, Math.max(18, dist * 1.15));
  const flightTime = Math.max(0.28, dist / speed);
  const vx = dx / flightTime;
  const vz = dz / flightTime;
  const vy = (0.65 - 1.35 + 0.5 * 10.8 * flightTime * flightTime) / flightTime;
  return { vx, vy, vz, flightTime, targetZ: tz };
}
