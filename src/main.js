// CRICKET RAGE 25 — App Bootstrap & Main Render Loop

import * as THREE from 'three';
import { loadSave } from './data/storage.js';
import { SoundEngine } from './audio/soundEngine.js';
import { StadiumBuilder } from './graphics/stadium.js';
import { CameraController } from './engine/camera.js';
import { InputController } from './engine/input.js';
import { MatchEngine } from './engine/matchEngine.js';
import { MenuUI } from './ui/menuUI.js';
import { HudUI } from './ui/hudUI.js';
import { ResultsUI } from './ui/resultsUI.js';

class CricketRageApp {
  constructor() {
    this.save = loadSave();
    this.canvas = document.querySelector('#game-canvas');

    const gfx = this.save.settings.graphics || 'high';
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: gfx !== 'low',
      powerPreference: 'high-performance'
    });
    const maxPR = gfx === 'ultra' ? 2.5 : gfx === 'high' ? 2.0 : gfx === 'medium' ? 1.5 : 1.0;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPR));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = gfx !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.25, 440);
    this.cameraCtrl = new CameraController(this.camera);

    this.sound = new SoundEngine(this.save.settings);
    this.stadium = new StadiumBuilder(this.scene, this.renderer);
    this.stadium.build('world', 'night', gfx);

    this.menu = new MenuUI(document.querySelector('#menu-layer'), this);
    this.hud = new HudUI(document.querySelector('#hud-layer'), document.querySelector('#impact-banner'), this);
    this.results = new ResultsUI(document.querySelector('#results-layer'), this);

    this.input = new InputController(this.canvas, {
      isPlaying: () => this.engine && this.engine.state !== 'MENU' && this.engine.state !== 'MATCH_END' && this.engine.state !== 'INNINGS_BREAK' && this.engine.state !== 'PAUSED',
      onAction: () => this.engine.triggerAction(),
      onLoftChange: (loft) => this.hud.showBanner(loft ? 'LOFT SHOT ON!' : 'GROUND SHOT', loft ? 'rage' : 'info'),
      onShotSelect: (shotId) => this.engine.setShotPreset(shotId),
      onRunCall: (type) => this.engine.requestRun(type),
      onPause: () => this.engine.togglePause()
    });

    this.engine = new MatchEngine({
      scene: this.scene,
      stadium: this.stadium,
      cameraCtrl: this.cameraCtrl,
      sound: this.sound,
      input: this.input,
      save: this.save,
      ui: {
        onStateChange: (h) => this.hud.update(h),
        onBanner: (txt, kind) => this.hud.showBanner(txt, kind),
        onInningsBreak: (h) => this.results.showInningsBreak(h),
        onMatchEnd: (res) => {
          this.hud.hide();
          this.results.showMatchEnd(res);
        }
      }
    });

    // Resize listener
    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    });

    // Unlock Web Audio on first user interaction
    window.addEventListener('pointerdown', () => this.sound.unlock(), { once: true });
    window.addEventListener('keydown', () => this.sound.unlock(), { once: true });

    // Show Main Menu over live rotating 3D stadium
    this.menu.showHome();

    // Start animation loop
    this.lastTime = performance.now();
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  showCoinToss(matchConfig) {
    this.menu.hide();
    this.results.showCoinToss(matchConfig);
  }

  applyGraphicsQuality(gfx) {
    const maxPR = gfx === 'ultra' ? 2.5 : gfx === 'high' ? 2.0 : gfx === 'medium' ? 1.5 : 1.0;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPR));
    this.renderer.shadowMap.enabled = gfx !== 'low';
    const venueId = this.engine?.match?.venueId || 'world';
    const tod = this.engine?.match?.timeOfDay || this.save.settings.timeOfDay || 'night';
    this.stadium.build(venueId, tod, gfx);
  }

  returnToMenu() {
    this.hud.hide();
    this.results.hide();
    this.engine.state = 'MENU';
    this.engine.match = null;
    this.stadium.build('world', 'night', this.save.settings.graphics);
    this.engine.trophyMesh.visible = false;
    this.menu.showHome();
  }

  _loop(now) {
    const dt = (now - this.lastTime) / 1000;
    this.lastTime = now;

    this.engine.update(dt);
    if (this.hud.visible && this.engine.match) {
      this.hud.update(this.engine.getHUDState());
    }

    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame(this._loop);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__CRICKET_RAGE_APP__ = new CricketRageApp();
});
