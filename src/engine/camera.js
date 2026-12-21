// Dynamic Broadcast Camera System with spring lerping, orbit menu, ball follow, six zoom, and hit shake

import * as THREE from 'three';

export class CameraController {
  constructor(camera) {
    this.camera = camera;
    this.mode = 'menu'; // 'menu' | 'batting' | 'bowling' | 'follow' | 'wicket' | 'celebration'
    this.targetPos = new THREE.Vector3(0, 26, 52);
    this.targetLook = new THREE.Vector3(0, 2, 0);
    this.currentLook = new THREE.Vector3(0, 2, 0);
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.angle = 0;
  }

  setMode(mode) {
    this.mode = mode;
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
      isLoftHit = false
    } = ctx;

    let lerpSpeed = 5.5;

    if (this.mode === 'menu') {
      this.angle += dt * 0.12;
      const r = boundaryRadius * 0.86;
      this.targetPos.set(Math.sin(this.angle) * r, 21 + Math.sin(elapsed * 0.35) * 3.5, Math.cos(this.angle) * r);
      this.targetLook.set(0, 3.0, 0);
      lerpSpeed = 2.6;
    } else if (this.mode === 'batting') {
      // Iconic WCC1 over-the-shoulder batting view: clear view of batsman stance, stumps, pitch marker & bowler!
      const sideBias = batsmanHand === 'L' ? 0.38 : -0.38;
      this.targetPos.set(batsmanX * 0.55 + sideBias, 3.55, 14.9);
      this.targetLook.set(0.05 + batsmanX * 0.12, 0.90, -3.8);
      lerpSpeed = 6.5;
    } else if (this.mode === 'bowling') {
      // Elevated behind-bowler tactical view looking +Z toward striker
      this.targetPos.set(pitchMarkerX * 0.35, 5.4, -18.2);
      this.targetLook.set(pitchMarkerX * 0.5, 0.35, Math.max(1.5, pitchMarkerZ + 2.5));
      lerpSpeed = 5.5;
    } else if (this.mode === 'follow' && ball) {
      const dist = Math.hypot(ball.x, ball.z);
      if (isLoftHit || ball.y > 4.2) {
        // Sweeping broadcast high-flyer tracking camera!
        const dirX = ball.x / Math.max(1, dist);
        const dirZ = ball.z / Math.max(1, dist);
        this.targetPos.set(ball.x - dirX * 14, Math.max(8, ball.y * 0.6 + 6.5), ball.z - dirZ * 14);
        this.targetLook.set(ball.x, Math.max(1.2, ball.y * 0.85), ball.z);
        lerpSpeed = 4.6;
      } else {
        // High wide broadcast stadium view so you clearly see fielders, chase & running!
        this.targetPos.set(ball.x * 0.45, Math.min(24, 10.5 + dist * 0.16), Math.max(16, ball.z * 0.32 + 18));
        this.targetLook.set(ball.x * 0.72, 0.6, ball.z * 0.72);
        lerpSpeed = 4.2;
      }
    } else if (this.mode === 'wicket') {
      this.targetPos.set(3.2, 1.85, 13.6);
      this.targetLook.set(0, 0.65, 10.0);
      lerpSpeed = 7.5;
    } else if (this.mode === 'celebration') {
      this.angle += dt * 0.55;
      this.targetPos.set(Math.sin(this.angle) * 10.5, 4.4, 2.0 + Math.cos(this.angle) * 10.5);
      this.targetLook.set(0, 1.4, 2.0);
      lerpSpeed = 3.2;
    }

    const alpha = 1 - Math.exp(-lerpSpeed * dt);
    this.camera.position.lerp(this.targetPos, alpha);
    this.currentLook.lerp(this.targetLook, alpha);

    // Subtle impact screen shake
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      const s = this.shakeIntensity * (this.shakeTime / 0.28);
      this.camera.position.x += (Math.random() - 0.5) * s;
      this.camera.position.y += (Math.random() - 0.5) * s;
    } else {
      this.shakeIntensity = 0;
    }

    this.camera.lookAt(this.currentLook);
  }
}
