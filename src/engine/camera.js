// Pro Television Cricket Broadcast Camera Suite:
// 1. Main Batting Broadcast  2. Bowler Run-Up  3. Ball-Follow  4. Boundary Rope  5. Close-Up Batting  6. Slow-Mo Replay

import * as THREE from 'three';

export class CameraController {
  constructor(camera) {
    this.camera = camera;
    this.mode = 'menu'; // 'menu' | 'batting' | 'closeup' | 'bowling' | 'runup' | 'follow' | 'boundary' | 'wicket' | 'replay' | 'celebration'
    this.battingPreset = 'broadcast'; // 'broadcast' | 'closeup'
    this.targetPos = new THREE.Vector3(0, 26, 52);
    this.targetLook = new THREE.Vector3(0, 2, 0);
    this.currentLook = new THREE.Vector3(0, 2, 0);
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.angle = 0;
    this.replayAngle = 0;
    this.baseFov = camera.fov || 48;
    this.fovPunchTarget = this.baseFov;
    this.fovPunchTimer = 0;
  }

  punchFOV(targetFov = 41, duration = 0.45) {
    this.fovPunchTarget = targetFov;
    this.fovPunchTimer = duration;
  }

  setMode(mode) {
    this.mode = mode;
  }

  toggleBattingView() {
    this.battingPreset = this.battingPreset === 'broadcast' ? 'closeup' : 'broadcast';
    return this.battingPreset;
  }

  addShake(intensity = 0.25, duration = 0.28) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  snapTo(pos, look) {
    this.camera.position.copy(pos);
    this.currentLook.copy(look);
    this.targetPos.copy(pos);
    this.targetLook.copy(look);
    this.camera.lookAt(look);
  }

  update(dt, elapsed, ctx = {}) {
    const {
      ball = null,
      batsmanX = 0,
      batsmanHand = 'R',
      pitchMarkerX = 0,
      pitchMarkerZ = 3,
      boundaryRadius = 64,
      isLoftHit = false,
      runupProgress = 0
    } = ctx;

    let lerpSpeed = 5.8;

    if (this.mode === 'menu') {
      this.angle += dt * 0.11;
      const r = boundaryRadius * 0.85;
      this.targetPos.set(Math.sin(this.angle) * r, 21 + Math.sin(elapsed * 0.35) * 3.5, Math.cos(this.angle) * r);
      this.targetLook.set(0, 2.8, 0);
      lerpSpeed = 2.6;
    } else if (this.mode === 'batting') {
      const sideBias = batsmanHand === 'L' ? 0.38 : -0.38;
      if (this.battingPreset === 'closeup') {
        // Dramatic close-up batting camera showing sculpted player, helmet grille & willow bat!
        this.targetPos.set(batsmanX * 0.65 + sideBias * 1.4, 2.45, 13.4);
        this.targetLook.set(batsmanX * 0.25, 1.05, -2.5);
        lerpSpeed = 7.2;
      } else {
        // Classic TV broadcast over-the-shoulder view
        this.targetPos.set(batsmanX * 0.55 + sideBias, 3.55, 14.9);
        this.targetLook.set(0.05 + batsmanX * 0.12, 0.90, -3.8);
        lerpSpeed = 6.5;
      }
    } else if (this.mode === 'runup') {
      // Dynamic push-in bowler run-up camera
      this.targetPos.set(-1.8 + runupProgress * 1.1, 3.2 - runupProgress * 0.4, -18.5 + runupProgress * 4.5);
      this.targetLook.set(0, 1.35, 8.5);
      lerpSpeed = 5.5;
    } else if (this.mode === 'bowling') {
      this.targetPos.set(pitchMarkerX * 0.35, 5.2, -18.0);
      this.targetLook.set(pitchMarkerX * 0.5, 0.4, Math.max(1.5, pitchMarkerZ + 2.5));
      lerpSpeed = 5.5;
    } else if (this.mode === 'follow' && ball) {
      const dist = Math.hypot(ball.x, ball.z);
      if (dist > boundaryRadius * 0.72) {
        // Dramatic low Boundary Rope camera watching the ball cross for 4/6!
        const dirX = ball.x / Math.max(1, dist);
        const dirZ = ball.z / Math.max(1, dist);
        this.targetPos.set(dirX * (boundaryRadius + 2.8) - dirZ * 8.5, Math.max(3.2, ball.y * 0.35 + 2.4), dirZ * (boundaryRadius + 2.8) + dirX * 8.5);
        this.targetLook.set(ball.x, Math.max(1.0, ball.y * 0.8), ball.z);
        lerpSpeed = 4.5;
      } else if (isLoftHit || ball.y > 4.2) {
        const dirX = ball.x / Math.max(1, dist);
        const dirZ = ball.z / Math.max(1, dist);
        this.targetPos.set(ball.x - dirX * 14, Math.max(8, ball.y * 0.6 + 6.5), ball.z - dirZ * 14);
        this.targetLook.set(ball.x, Math.max(1.2, ball.y * 0.85), ball.z);
        lerpSpeed = 4.6;
      } else {
        this.targetPos.set(ball.x * 0.45, Math.min(24, 10.5 + dist * 0.16), Math.max(16, ball.z * 0.32 + 18));
        this.targetLook.set(ball.x * 0.72, 0.6, ball.z * 0.72);
        lerpSpeed = 4.2;
      }
    } else if (this.mode === 'wicket') {
      this.targetPos.set(2.9, 1.65, 13.0);
      this.targetLook.set(0, 0.68, 10.0);
      lerpSpeed = 7.5;
    } else if (this.mode === 'replay') {
      // Sweeping slow-motion cinematic replay orbit right around the dramatic moment!
      this.replayAngle += dt * 0.68;
      this.targetPos.set(Math.sin(this.replayAngle) * 5.6, 2.35, 9.2 + Math.cos(this.replayAngle) * 5.6);
      this.targetLook.set(0, 1.05, 8.8);
      lerpSpeed = 4.2;
    } else if (this.mode === 'celebration') {
      this.angle += dt * 0.52;
      this.targetPos.set(Math.sin(this.angle) * 10.5, 4.2, 2.0 + Math.cos(this.angle) * 10.5);
      this.targetLook.set(0, 1.4, 2.0);
      lerpSpeed = 3.2;
    }

    const alpha = 1 - Math.exp(-lerpSpeed * dt);
    this.camera.position.lerp(this.targetPos, alpha);
    this.currentLook.lerp(this.targetLook, alpha);

    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      const s = this.shakeIntensity * (this.shakeTime / 0.28);
      this.camera.position.x += (Math.random() - 0.5) * s;
      this.camera.position.y += (Math.random() - 0.5) * s;
    } else {
      this.shakeIntensity = 0;
    }

    // Dynamic broadcast lens FOV zoom punch on big crunched shots!
    if (this.fovPunchTimer > 0) {
      this.fovPunchTimer -= dt;
      this.camera.fov += (this.fovPunchTarget - this.camera.fov) * Math.min(1, dt * 14);
      this.camera.updateProjectionMatrix();
    } else if (Math.abs(this.camera.fov - this.baseFov) > 0.05) {
      this.camera.fov += (this.baseFov - this.camera.fov) * Math.min(1, dt * 4.5);
      this.camera.updateProjectionMatrix();
    }

    this.camera.lookAt(this.currentLook);
  }
}
