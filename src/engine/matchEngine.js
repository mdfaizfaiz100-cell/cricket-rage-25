// Core Cricket Rage 25 Match Engine & 3D Gameplay Simulation

import * as THREE from 'three';
import {
  TEAMS,
  VENUES,
  FIELD_PRESETS,
  BOWLING_VARIATIONS,
  STRIKER_STUMPS_Z,
  BOWLER_STUMPS_Z,
  STRIKER_CREASE_Z,
  BOWLER_CREASE_Z,
  BALL_RADIUS,
  pickCommentary
} from '../data/constants.js';
import {
  createPlayerModel,
  createStumpsSet,
  createPitchMarker,
  createTargetZoneRing,
  createTrophyMesh
} from '../graphics/models.js';
import { createBallTextures } from '../graphics/textures.js';
import {
  createBallState,
  launchDelivery,
  stepBall,
  predictArrivalAtZ,
  computeShotVelocity
} from './physics.js';
import {
  chooseAIBowl,
  decideAIShot,
  updateFieldersAI,
  computeThrowToStumps
} from './ai.js';
import { BattingAnimator } from './battingAnimator.js';
import { getAllTeams } from '../data/storage.js';

export class MatchEngine {
  constructor(deps) {
    this.scene = deps.scene;
    this.stadium = deps.stadium;
    this.cameraCtrl = deps.cameraCtrl;
    this.sound = deps.sound;
    this.input = deps.input;
    this.ui = deps.ui; // callbacks to update HUD / Results
    this.save = deps.save;

    this.actorsGroup = new THREE.Group();
    this.scene.add(this.actorsGroup);

    // Build reusable core 3D actors
    this.strikerStumps = createStumpsSet(STRIKER_STUMPS_Z);
    this.bowlerStumps = createStumpsSet(BOWLER_STUMPS_Z);
    this.actorsGroup.add(this.strikerStumps.group);
    this.actorsGroup.add(this.bowlerStumps.group);

    this.pitchMarker = createPitchMarker();
    this.actorsGroup.add(this.pitchMarker.group);

    this.targetZone = createTargetZoneRing(6.8);
    this.actorsGroup.add(this.targetZone.group);

    this.trophyMesh = createTrophyMesh();
    this.trophyMesh.visible = false;
    this.trophyMesh.position.set(0, 0, 2.0);
    this.actorsGroup.add(this.trophyMesh);

    // Ball mesh with stitched seam PBR texture & bump relief
    this.ballTexWhite = createBallTextures(true);
    this.ballTexRed = createBallTextures(false);
    this.ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(BALL_RADIUS * 1.38, 20, 20),
      new THREE.MeshStandardMaterial({
        map: this.ballTexWhite.map,
        bumpMap: this.ballTexWhite.bumpMap,
        bumpScale: 0.015,
        roughness: 0.30,
        metalness: 0.12
      })
    );
    this.ballMesh.castShadow = true;
    this.actorsGroup.add(this.ballMesh);

    // Aim direction arrow on the pitch for batting
    this.aimArrow = new THREE.Group();
    const arrowLine = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 5.2),
      new THREE.MeshBasicMaterial({ color: '#ffb703', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })
    );
    arrowLine.rotation.x = -Math.PI / 2;
    arrowLine.position.set(0, 0.05, -2.8);
    this.aimArrow.add(arrowLine);
    const arrowHead = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 1.1, 4),
      new THREE.MeshBasicMaterial({ color: '#ff3b30', transparent: true, opacity: 0.85, depthWrite: false })
    );
    arrowHead.rotation.x = -Math.PI / 2;
    arrowHead.position.set(0, 0.06, -5.6);
    this.aimArrow.add(arrowHead);
    this.aimArrow.position.set(0, 0, STRIKER_CREASE_Z);
    this.actorsGroup.add(this.aimArrow);

    // Characters
    this.batsmanModel = createPlayerModel({ role: 'batsman', seed: 1 });
    this.nonStrikerModel = createPlayerModel({ role: 'batsman', seed: 2 });
    this.bowlerModel = createPlayerModel({ role: 'bowler', seed: 3 });
    this.keeperModel = createPlayerModel({ role: 'keeper', seed: 4 });
    this.umpireModel = createPlayerModel({ role: 'umpire', seed: 5 });

    this.actorsGroup.add(this.batsmanModel.root);
    this.actorsGroup.add(this.nonStrikerModel.root);
    this.actorsGroup.add(this.bowlerModel.root);
    this.actorsGroup.add(this.keeperModel.root);
    this.actorsGroup.add(this.umpireModel.root);

    this.fielders = [];
    for (let i = 0; i < 9; i++) {
      const model = createPlayerModel({ role: 'fielder', seed: 10 + i });
      this.actorsGroup.add(model.root);
      this.fielders.push({
        model,
        x: 0,
        z: 0,
        homeX: 0,
        homeZ: 0,
        facing: 0,
        role: 'Fielder',
        sprintSpeed: 7.4 + (i % 3) * 0.45,
        catchSkill: 0.78,
        moving: false,
        diving: 0,
        runPhase: Math.random() * 6
      });
    }

    // Core runtime state
    this.state = 'MENU'; // MENU | READY | BOWLING_AIM | BOWLING_METER | BOWLER_RUNUP | BALL_IN_FLIGHT | BALL_IN_PLAY | EVENT_PAUSE | INNINGS_BREAK | MATCH_END | PAUSED
    this.prevState = 'MENU';
    this.ball = createBallState();
    this.match = null;
    this.elapsed = 0;
    this.stateTimer = 0;
    this.hitStopTimer = 0;

    // Batting / bowling dynamic params
    this.batsmanX = 0;
    this.battingAnim = new BattingAnimator();
    this.shotSwung = false;
    this.shotAnimTime = 0;
    this.shotAnimType = 'straight';
    this.pitchMarkerX = 0;
    this.pitchMarkerZ = 3.5;
    this.selectedVariation = 'normal';
    this.selectedBowlerType = 'fast';
    this.bowlMeterVal = 0;
    this.bowlMeterDir = 1;
    this.runupProgress = 0;
    this.pendingBowl = null;
    this.isLoftHit = false;
    this.lastUmpireSignal = null;
    this.umpireSignalTimer = 0;

    // Running between wickets state
    this.running = {
      active: false,
      runsCompleted: 0,
      direction: 1, // +1 striker heading to bowler end (-Z), -1 returning
      progress: 0,  // 0..1 between creases
      requestedRuns: 1,
      diving: false,
      safeInCrease: true
    };

    // Place initial scenic positions for live menu backdrop
    this.applyFieldPreset('world_final', 'R');
    this._resetActorsToCrease();
  }

  startMatch(config) {
    // config: { mode, userTeamId, oppTeamId, overs, venueId, timeOfDay, userBatsFirst, difficulty, target, wickets, maxBalls, careerLevel, rageChallenge, practiceRole, tournamentRound, fieldPreset }
    const allTeams = getAllTeams(this.save, TEAMS);
    const userTeam = allTeams.find((t) => t.id === config.userTeamId) || allTeams[0];
    const oppTeam = allTeams.find((t) => t.id === config.oppTeamId) || allTeams[1];
    const venueId = config.venueId || 'world';
    const timeOfDay = config.timeOfDay || this.save.settings.timeOfDay || 'night';
    const venue = VENUES[venueId] || VENUES.world;

    // Build stadium!
    this.stadium.build(venueId, timeOfDay, this.save.settings.graphics);
    const bt = timeOfDay === 'day' && venue.style !== 'world' ? this.ballTexRed : this.ballTexWhite;
    this.ballMesh.material.map = bt.map;
    this.ballMesh.material.bumpMap = bt.bumpMap;
    this.ballMesh.material.needsUpdate = true;
    this.trophyMesh.visible = false;

    const overs = config.overs || 2;
    const maxBalls = config.maxBalls || overs * 6;
    const userBatsFirst = config.userBatsFirst !== undefined ? config.userBatsFirst : true;

    const isChasingOnly = config.mode === 'career' || config.mode === 'rage' || config.mode === 'practice';

    // Determine initial batting / bowling teams
    const battingTeam = (config.mode === 'rage' && config.rageChallenge?.role === 'bowl') || (config.mode === 'practice' && config.practiceRole === 'bowl')
      ? oppTeam
      : userBatsFirst ? userTeam : oppTeam;
    const bowlingTeam = battingTeam.id === userTeam.id ? oppTeam : userTeam;

    this.match = {
      mode: config.mode,
      userTeam,
      oppTeam,
      venueId,
      venue,
      timeOfDay,
      overs,
      maxBalls,
      maxWickets: config.wickets ?? 10,
      difficulty: config.difficulty ?? 0.55,
      inningsNum: 1,
      isChasingOnly,
      careerLevel: config.careerLevel || null,
      rageChallenge: config.rageChallenge || null,
      practiceRole: config.practiceRole || 'bat',
      tournamentRound: config.tournamentRound || null,
      fieldPreset: config.fieldPreset || 'balanced',
      fieldPresetIndex: 0,
      // Live innings state
      battingTeam,
      bowlingTeam,
      userIsBatting: battingTeam.id === userTeam.id,
      runs: 0,
      wickets: 0,
      legalBalls: 0,
      extras: 0,
      target: config.target || null, // null in 1st innings of full match
      targetsHit: 0,
      freeHit: false,
      thisOver: [],
      wagonShots: [], // { angle, dist, runs }
      strikerIdx: 0,
      nonStrikerIdx: 1,
      nextBatIdx: 2,
      bowlerIdx: 6,
      batStats: this._initBatStats(battingTeam, config.mode === 'career' || config.mode === 'quick' || config.mode === 'tournament'),
      bowlStats: this._initBowlStats(bowlingTeam),
      innings1Summary: null,
      firstInningsScore: null,
      bannerText: '',
      commentary: 'Welcome to Cricket Rage 25! Let’s get ready for live action!',
      manOfMatch: null,
      practiceBowlerType: 'fast',
      practiceVariation: 'auto'
    };

    // Custom player hand override on opener!
    if (this.match.userIsBatting && this.match.battingTeam.players[0]) {
      this.match.batStats[0].name = this.save.profile.name || this.match.battingTeam.players[0].name;
      this.match.batStats[0].hand = this.save.profile.hand || 'R';
    }

    this._syncTeamColors();
    this.selectedBowlerType = this._currentBowlerType();
    this.selectedVariation = (BOWLING_VARIATIONS[this.selectedBowlerType] || [])[0]?.id || 'normal';

    if (this.match.rageChallenge?.isTargetMode) {
      this._placeNewTargetZone();
    } else {
      this.targetZone.group.visible = false;
    }

    this.applyFieldPreset(this.match.fieldPreset, this._currentStrikerHand());
    this._resetActorsToCrease();
    this.updateJumbotron();

    this.prepareNextBall();
  }

  _initBatStats(team, applyProfileName = false) {
    return team.players.map((p, i) => ({
      name: applyProfileName && i === 0 ? p.name : p.name,
      hand: p.hand || 'R',
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      out: false,
      dismissal: ''
    }));
  }

  _initBowlStats(team) {
    return team.players.map((p) => ({
      name: p.name,
      type: p.bowlType || 'medium',
      balls: 0,
      runs: 0,
      wickets: 0
    }));
  }

  _currentStrikerHand() {
    if (!this.match) return 'R';
    return this.match.batStats[this.match.strikerIdx]?.hand || 'R';
  }

  _currentBowlerType() {
    if (!this.match) return 'fast';
    if (this.match.mode === 'practice' && this.match.practiceRole === 'bat') {
      if (this.match.practiceBowlerType === 'random') {
        const types = ['fast', 'medium', 'offspin', 'legspin'];
        return types[Math.floor(Math.random() * types.length)];
      }
      return this.match.practiceBowlerType;
    }
    if (this.match.rageChallenge?.bowlerType === 'mixed') {
      return this.match.legalBalls % 2 === 0 ? 'fast' : 'legspin';
    }
    if (this.match.rageChallenge?.bowlerType) {
      return this.match.rageChallenge.bowlerType;
    }
    return this.match.bowlStats[this.match.bowlerIdx]?.type || 'fast';
  }

  _syncTeamColors() {
    const bat = this.match.battingTeam;
    const bowl = this.match.bowlingTeam;
    this.batsmanModel.setColors(bat.primary, bat.secondary);
    this.nonStrikerModel.setColors(bat.primary, bat.secondary);
    this.batsmanModel.setHand(this._currentStrikerHand());
    this.bowlerModel.setColors(bowl.primary, bowl.secondary);
    this.keeperModel.setColors(bowl.primary, bowl.secondary);
    this.fielders.forEach((f) => f.model.setColors(bowl.primary, bowl.secondary));
  }

  applyFieldPreset(presetId = 'balanced', hand = 'R') {
    const preset = FIELD_PRESETS[presetId] || FIELD_PRESETS.balanced;
    const R = (this.match?.venue?.boundaryRadius || 64) - 2.2;
    const mirror = hand === 'L' ? -1 : 1;
    const diff = this.match?.difficulty ?? 0.55;
    preset.forEach((pos, i) => {
      if (!this.fielders[i]) return;
      const f = this.fielders[i];
      f.homeX = pos.x * R * mirror;
      f.homeZ = pos.z * R;
      f.x = f.homeX;
      f.z = f.homeZ;
      f.role = pos.role;
      f.sprintSpeed = 6.5 + diff * 2.2 + (i % 2) * 0.35;
      f.catchSkill = 0.62 + diff * 0.28;
      f.diving = 0;
      f.moving = false;
      f.model.root.position.set(f.x, 0, f.z);
    });
  }

  _placeNewTargetZone() {
    const R = (this.match?.venue?.boundaryRadius || 56) * 0.64;
    const angle = (Math.random() - 0.5) * 1.9; // wide sweep in front of wicket!
    const dist = 19 + Math.random() * (R - 20);
    const tx = Math.sin(angle) * dist;
    const tz = -Math.cos(angle) * dist;
    this.targetZone.group.position.set(tx, 0, tz);
    this.targetZone.group.visible = true;
  }

  _resetActorsToCrease() {
    const hand = this._currentStrikerHand();
    // Realistic leg-stump guard so off-stump & middle-stump are clearly visible
    this.batsmanX = hand === 'L' ? 0.34 : -0.34;
    this.battingAnim.reset();
    this.batsmanModel.setHand(hand);
    this.batsmanModel.setIdlePose();
    this.batsmanModel.root.position.set(this.batsmanX, 0, STRIKER_CREASE_Z - 0.1);
    this.batsmanModel.root.rotation.y = Math.PI; // facing -Z toward bowler

    this.nonStrikerModel.setIdlePose();
    this.nonStrikerModel.root.position.set(hand === 'L' ? -1.05 : 1.05, 0, BOWLER_CREASE_Z + 0.1);
    this.nonStrikerModel.root.rotation.y = 0;

    this.bowlerModel.setIdlePose();
    this.bowlerModel.root.position.set(hand === 'L' ? 0.45 : -0.45, 0, BOWLER_CREASE_Z - 6.0);
    this.bowlerModel.root.rotation.y = 0;

    // Position keeper crouched slightly off-stump so camera sightline to batsman & pitch is unobstructed!
    this.keeperModel.setIdlePose();
    this.keeperModel.root.position.set(hand === 'L' ? -0.58 : 0.58, 0, STRIKER_STUMPS_Z + 3.4);
    this.keeperModel.root.rotation.y = Math.PI;

    this.umpireModel.setIdlePose();
    this.umpireModel.root.position.set(0, 0, BOWLER_STUMPS_Z - 2.3);
    this.umpireModel.root.rotation.y = 0;

    this.strikerStumps.reset();
    this.bowlerStumps.reset();
    this.stadium.updateBallTrail(null, false);
    this.ballMesh.visible = true;
    this.ballMesh.position.set(-0.45, 1.35, BOWLER_CREASE_Z - 5.6);
  }

  prepareNextBall() {
    if (!this.match) return;

    // Rage Unexpected Field Trap swaps field every delivery!
    if (this.match.rageChallenge?.dynamicFieldTrap) {
      const traps = ['trap_off', 'trap_leg', 'hook_trap', 'attacking'];
      this.match.fieldPreset = traps[this.match.legalBalls % traps.length];
    }

    this._syncTeamColors();
    this.applyFieldPreset(this.match.fieldPreset, this._currentStrikerHand());
    this._resetActorsToCrease();

    this.shotSwung = false;
    this.shotAnimTime = 0;
    this.isLoftHit = false;
    this.isReplaying = false;
    this.celebrationTimer = 0;
    this.celebrationType = null; // 'wicket' | 'six' | null
    this.catchFielderIdx = -1;
    this.running.active = false;
    this.running.runsCompleted = 0;
    this.running.progress = 0;
    this.running.direction = 1;
    this.running.requestedRuns = 1;
    this.running.diving = false;
    this.running.safeInCrease = true;
    this.ball.active = false;
    this.ball.hitByBat = false;
    this.ball.thrownByFielder = false;

    this.selectedBowlerType = this._currentBowlerType();
    if (!this.match.userIsBatting) {
      // Player is bowling: interactive pitch aim!
      this.state = 'BOWLING_AIM';
      this.pitchMarkerX = 0.1;
      this.pitchMarkerZ = 3.8;
      this.pitchMarker.group.visible = true;
      this.pitchMarker.group.position.set(this.pitchMarkerX, 0, this.pitchMarkerZ);
      this.aimArrow.visible = false;
      this.cameraCtrl.setMode('bowling');
    } else {
      // Player is batting: AI prepares delivery and auto-starts brief run-up
      this.state = 'READY';
      this.stateTimer = 0.65;
      this.pendingBowl = chooseAIBowl({
        bowlerType: this.selectedBowlerType,
        difficulty: this.match.difficulty,
        batsmanHand: this._currentStrikerHand(),
        forcedVariation:
          this.match.mode === 'practice' && this.match.practiceVariation !== 'auto'
            ? this.match.practiceVariation
            : this.match.rageChallenge?.forcedVariation || null,
        ballsRemaining: Math.max(1, this.match.maxBalls - this.match.legalBalls),
        targetNeeded: this.match.target ? this.match.target - this.match.runs : 12
      });
      this.pitchMarker.group.visible = true;
      this.pitchMarker.group.position.set(this.pendingBowl.targetX, 0, this.pendingBowl.targetZ);
      const varColor = (BOWLING_VARIATIONS[this.selectedBowlerType] || []).find((v) => v.id === this.pendingBowl.variation)?.color || '#ffb703';
      this.pitchMarker.setColor(varColor);
      this.aimArrow.visible = true;
      this.cameraCtrl.setMode('batting');
    }

    this.updateJumbotron();
    this.ui.onStateChange && this.ui.onStateChange(this.getHUDState());
  }

  // Triggered by Space / Canvas Tap / Mobile Big Action Button
  triggerAction() {
    this.sound.unlock();
    if (!this.match || this.state === 'PAUSED') return;

    if (this.state === 'BOWLING_AIM') {
      // Start oscillating speed/accuracy meter!
      this.state = 'BOWLING_METER';
      this.bowlMeterVal = 0.15;
      this.bowlMeterDir = 1;
      this.sound.playUI('click');
      return;
    }

    if (this.state === 'BOWLING_METER') {
      // Lock delivery! Center around 0.78 is the SWEET SPOT green zone!
      const err = Math.abs(this.bowlMeterVal - 0.78);
      const accuracy = Math.max(0.18, 1 - err * 1.9);
      const isNoBall = this.bowlMeterVal > 0.965;
      const list = BOWLING_VARIATIONS[this.selectedBowlerType] || BOWLING_VARIATIONS.medium;
      const vObj = list.find((v) => v.id === this.selectedVariation) || list[0];

      this.pendingBowl = {
        variation: vObj.id,
        variationLabel: vObj.label,
        speedKmh: vObj.speed + (this.bowlMeterVal - 0.7) * 14,
        targetX: this.pitchMarkerX,
        targetZ: this.pitchMarkerZ,
        accuracy,
        isNoBall
      };
      this.pitchMarker.group.visible = false;
      this.state = 'BOWLER_RUNUP';
      this.cameraCtrl.setMode('runup');
      this.runupProgress = 0;
      this.battingAnim.startBacklift();
      this.sound.playUI('select');
      return;
    }

    if (this.state === 'BALL_IN_FLIGHT' && this.match.userIsBatting && !this.shotSwung) {
      this._executeBatSwing();
      return;
    }

    if (this.state === 'BALL_IN_PLAY' && this.match.userIsBatting) {
      // Pressing action during live chase requests an extra run!
      this.requestRun('run');
      return;
    }
  }

  requestRun(type = 'run') {
    if (!this.match || this.state !== 'BALL_IN_PLAY') return;
    if (type === 'run') {
      if (!this.running.active) {
        this.running.active = true;
        this.running.direction = 1;
        this.running.progress = 0;
        this.running.requestedRuns = 1;
      } else {
        this.running.requestedRuns = Math.min(4, this.running.runsCompleted + 2);
      }
      this.running.diving = true;
      this.sound.playUI('click');
    } else if (type === 'cancel') {
      if (this.running.active && this.running.progress < 0.55) {
        this.running.direction *= -1;
        this.running.requestedRuns = this.running.runsCompleted;
      }
    }
  }

  setShotPreset(shotId) {
    this.input.shotType = shotId;
    if (shotId === 'loft' || shotId === 'hook') {
      this.input.loft = true;
    } else if (shotId === 'defensive' || shotId === 'sweep') {
      this.input.loft = false;
    }
    const presetAngles = {
      defensive: 0,
      straight: 0,
      cover: 0.65,
      pull: -0.95,
      hook: -1.38,
      sweep: -1.18,
      loft: this.input.aimAngle
    };
    if (shotId !== 'loft' && presetAngles[shotId] !== undefined) {
      this.input.aimAngle = presetAngles[shotId] * (this._currentStrikerHand() === 'L' ? -1 : 1);
    }
    this.sound.playUI('click');
    this.ui.onStateChange && this.ui.onStateChange(this.getHUDState());
  }

  setBowlingVariation(varId) {
    this.selectedVariation = varId;
    const list = BOWLING_VARIATIONS[this.selectedBowlerType] || [];
    const found = list.find((v) => v.id === varId);
    if (found) {
      this.pitchMarker.setColor(found.color);
      if (varId === 'yorker') this.pitchMarkerZ = 7.9;
      else if (varId === 'bouncer') this.pitchMarkerZ = -0.2;
      else this.pitchMarkerZ = 3.8;
      this.pitchMarker.group.position.set(this.pitchMarkerX, 0, this.pitchMarkerZ);
    }
    this.sound.playUI('click');
    this.ui.onStateChange && this.ui.onStateChange(this.getHUDState());
  }

  setFieldPreset(presetId) {
    if (!this.match) return;
    this.match.fieldPreset = presetId;
    this.applyFieldPreset(presetId, this._currentStrikerHand());
    this.sound.playUI('click');
    this.ui.onStateChange && this.ui.onStateChange(this.getHUDState());
  }

  setPracticeOptions(bowlerType, variation) {
    if (!this.match) return;
    if (bowlerType) this.match.practiceBowlerType = bowlerType;
    if (variation) this.match.practiceVariation = variation;
    this.prepareNextBall();
  }

  togglePause() {
    if (this.state === 'MENU' || this.state === 'MATCH_END' || this.state === 'INNINGS_BREAK') return;
    if (this.state === 'PAUSED') {
      this.state = this.prevState;
    } else {
      this.prevState = this.state;
      this.state = 'PAUSED';
    }
    this.ui.onStateChange && this.ui.onStateChange(this.getHUDState());
  }

  startSecondInnings() {
    if (!this.match) return;
    const m = this.match;
    m.innings1Summary = {
      team: m.battingTeam.name,
      short: m.battingTeam.short,
      runs: m.runs,
      wickets: m.wickets,
      overs: this._formatOvers(m.legalBalls),
      batStats: m.batStats,
      bowlStats: m.bowlStats
    };
    m.firstInningsScore = m.runs;
    m.target = m.runs + 1;

    // Swap teams!
    const oldBat = m.battingTeam;
    m.battingTeam = m.bowlingTeam;
    m.bowlingTeam = oldBat;
    m.userIsBatting = m.battingTeam.id === m.userTeam.id;
    m.inningsNum = 2;
    m.runs = 0;
    m.wickets = 0;
    m.legalBalls = 0;
    m.extras = 0;
    m.freeHit = false;
    m.thisOver = [];
    m.wagonShots = [];
    m.strikerIdx = 0;
    m.nonStrikerIdx = 1;
    m.nextBatIdx = 2;
    m.bowlerIdx = 6;
    m.batStats = this._initBatStats(m.battingTeam);
    m.bowlStats = this._initBowlStats(m.bowlingTeam);
    if (m.userIsBatting) {
      m.batStats[0].name = this.save.profile.name || m.batStats[0].name;
      m.batStats[0].hand = this.save.profile.hand || 'R';
    }
    m.commentary = `Innings 2 begins! ${m.battingTeam.short} need ${m.target} runs in ${m.overs} overs!`;
    this.prepareNextBall();
  }

  _executeBatSwing(aiOverride = null) {
    const arr = predictArrivalAtZ(this.ball, STRIKER_CREASE_Z);
    this.shotSwung = true;
    this.shotAnimTime = 0.48;

    const easyAssist = (this.save.settings.battingAssist || 'easy') === 'easy';
    const timingError = aiOverride ? aiOverride.timingError : arr ? -arr.timeLeft : 0.35;
    const shotType = aiOverride ? aiOverride.shotType : this.input.shotType;
    const loft = aiOverride ? aiOverride.loft : this.input.loft;
    const aimAngle = aiOverride ? aiOverride.aimAngle : this.input.aimAngle;
    this.shotAnimType = shotType;

    // Easy Assist: smooth automatic footwork step into the ball line so batting feels natural & fun!
    if (!aiOverride && easyAssist && arr && Math.abs(arr.predX - this.batsmanX) <= 2.15) {
      const targetStepX = Math.max(-1.05, Math.min(1.05, arr.predX - (this._currentStrikerHand() === 'L' ? -0.18 : 0.18)));
      this.batsmanX = this.batsmanX * 0.25 + targetStepX * 0.75;
      this.batsmanModel.root.position.x = this.batsmanX;
    }

    // Check lateral reach & timing window (generous in Easy Assist, crisp in Pro!)
    const lateralGap = arr ? Math.abs(arr.predX - this.batsmanX) : 99;
    const maxTimingMiss = easyAssist ? 0.36 : 0.26;
    const maxLateral = easyAssist ? 2.15 : 1.45;
    const timingMiss = Math.abs(timingError) > maxTimingMiss;

    // Start smooth multi-phase biomechanical batting animation (stride -> contact -> follow-through -> recover)!
    const effectiveShot = loft && shotType === 'straight' ? 'loft' : shotType;
    this.battingAnim.playShot(effectiveShot, 'perfect');

    if (!aiOverride && (timingMiss || lateralGap > maxLateral)) {
      this._showBanner(timingError < 0 ? 'POOR · TOO EARLY' : 'BEATEN!', 'info');
      this.sound.playUI('click');
      return;
    }

    const res = computeShotVelocity({
      shotType,
      aimAngle,
      loft,
      timingError,
      ball: this.ball,
      batsmanHand: this._currentStrikerHand(),
      powerBonus: this.match.freeHit ? 1.08 : 1.0,
      easyAssist: !aiOverride && easyAssist
    });

    // Snap contact cleanly to exact impact frame so willow blade physically strikes the ball!
    this.battingAnim.shotTime = this.battingAnim.shotDuration * 0.36;
    this.battingAnim.update(0.016, this.elapsed, this.batsmanModel, this.batsmanX, STRIKER_CREASE_Z - 0.1, this._currentStrikerHand());
    this.ball.z = Math.min(STRIKER_CREASE_Z - 0.25, Math.max(STRIKER_CREASE_Z - 0.85, this.ball.z));
    this.ball.x = this.batsmanX * 0.4 + this.ball.x * 0.6;
    this.ball.y = Math.max(0.32, Math.min(1.55, this.ball.y));
    this.ballMesh.position.set(this.ball.x, this.ball.y, this.ball.z);

    this.ball.vx = res.vx;
    this.ball.vy = res.vy;
    this.ball.vz = res.vz;
    this.ball.hitByBat = true;
    this.ball.bouncedAfterHit = false;
    this.ball.flightTime = 0;
    this.ball.trailColor = res.quality === 'perfect' ? (loft ? '#ff6b00' : '#ffb703') : loft ? '#38bdf8' : '#ffffff';

    this.isLoftHit = loft && res.vy > 7.5 && res.quality !== 'edge';
    this.aimArrow.visible = false;
    this.pitchMarker.group.visible = false;

    const power = res.quality === 'perfect' ? 1.0 : res.quality === 'good' ? 0.8 : 0.45;
    this.sound.playBatHit(power, res.quality);
    // Explosive real bat-ball impact burst right at sweet spot!
    this.stadium.spawnImpactBurst(new THREE.Vector3(this.ball.x, this.ball.y, this.ball.z), res.quality, this.isLoftHit);

    if (res.quality === 'perfect') {
      this.cameraCtrl.addShake(loft ? 0.36 : 0.16, 0.28);
      this.cameraCtrl.punchFOV(loft ? 40 : 43, loft ? 0.50 : 0.34);
      this.hitStopTimer = loft ? 0.055 : 0.028; // crisp sweet-spot hit-stop!
    } else if (res.quality === 'good' && loft) {
      this.cameraCtrl.punchFOV(44, 0.30);
    }

    const shotLabelMap = {
      straight: 'STRAIGHT DRIVE',
      cover: 'COVER DRIVE',
      pull: 'PULL SHOT',
      hook: 'HOOK SHOT',
      sweep: 'SWEEP SHOT',
      defensive: 'SOLID BLOCK',
      loft: 'LOFTED DRIVE'
    };
    const shotName = shotLabelMap[shotType] || 'SHOT';
    this._showBanner(`${shotName} · ${res.timingLabel}`, res.quality === 'perfect' ? 'gold' : res.quality === 'edge' ? 'warn' : 'info');
    this.state = 'BALL_IN_PLAY';
    this.cameraCtrl.setMode('follow');

    // Auto-run 1 safe run on ground drives so player gets smooth cricket flow immediately!
    if (!loft && shotType !== 'defensive' && res.quality !== 'edge') {
      this.running.active = true;
      this.running.direction = 1;
      this.running.progress = 0;
      this.running.requestedRuns = 1;
      this.running.safeInCrease = false;
    }

    // Track wagon angle for HUD
    this.match.wagonShots.push({ angle: aimAngle, dist: 0, runs: 0, quality: res.quality });
  }

  _showBanner(text, kind = 'info', duration = 1.6) {
    if (!this.match) return;
    this.match.bannerText = text;
    this.match.bannerKind = kind;
    this.match.bannerTimer = duration;
    this.ui.onBanner && this.ui.onBanner(text, kind);
  }

  _triggerUmpireSignal(signal) {
    this.lastUmpireSignal = signal;
    this.umpireSignalTimer = 2.4;
  }

  _recordBallResult(outcome) {
    // outcome: { runs, isWicket, wicketType, extraType ('wide'|'noball'|null), label, isBoundary, dist }
    const m = this.match;
    if (!m) return;

    const bat = m.batStats[m.strikerIdx];
    const bowl = m.bowlStats[m.bowlerIdx];
    const isExtraLegal = outcome.extraType === 'wide' || outcome.extraType === 'noball';

    // Update wagon wheel last shot
    if (m.wagonShots.length && this.ball.hitByBat) {
      const ws = m.wagonShots[m.wagonShots.length - 1];
      ws.runs = outcome.runs;
      ws.dist = Math.min(1, (this.ball.hitDistance || outcome.runs * 12) / m.venue.boundaryRadius);
    }

    if (outcome.extraType === 'wide') {
      m.runs += 1;
      m.extras += 1;
      bowl.runs += 1;
      m.thisOver.push('Wd');
      m.commentary = pickCommentary('wide');
      this._triggerUmpireSignal('WIDE');
      this._showBanner('WIDE BALL +1', 'warn', 1.8);
      this.sound.announce('Wide ball!');
    } else if (outcome.extraType === 'noball') {
      m.runs += 1 + outcome.runs;
      m.extras += 1;
      bowl.runs += 1 + outcome.runs;
      m.freeHit = true;
      m.thisOver.push('Nb');
      m.commentary = pickCommentary('noball');
      this._triggerUmpireSignal('NOBALL');
      this._showBanner('NO BALL · FREE HIT!', 'rage', 2.2);
      this.sound.playCheer('medium', 1.8);
      this.sound.announce('No ball! Free hit!');
    } else {
      // Legal delivery!
      const wasFreeHit = m.freeHit;
      m.freeHit = false;
      m.legalBalls += 1;
      bowl.balls += 1;
      bat.balls += 1;

      if (outcome.isWicket) {
        if (wasFreeHit && outcome.wicketType !== 'runout') {
          // Cannot be bowled/caught on a free hit!
          m.commentary = pickCommentary('freehit_saved');
          this._showBanner('SAVED · FREE HIT!', 'gold', 2.0);
          m.thisOver.push('0');
        } else {
          m.wickets += 1;
          bat.out = true;
          bat.dismissal = outcome.wicketType;
          if (outcome.wicketType !== 'runout') bowl.wickets += 1;
          m.thisOver.push('W');
          m.commentary = pickCommentary(outcome.wicketType === 'bowled' ? 'bowled' : outcome.wicketType === 'runout' ? 'runout' : 'caught');
          this._triggerUmpireSignal('OUT');
          this._showBanner(outcome.wicketType === 'bowled' ? 'CLEAN BOWLED!' : outcome.wicketType === 'runout' ? 'RUN OUT!' : 'CAUGHT OUT!', 'rage', 2.3);
          this.sound.playCheer('high', 2.6);
          this.stadium.triggerCrowdCheer(1.4);
          this.cameraCtrl.setMode('wicket');
          this.celebrationType = 'wicket';
          this.celebrationTimer = 2.4;
          this.sound.announce(outcome.wicketType === 'bowled' ? 'Bowled him! Out!' : outcome.wicketType === 'runout' ? 'Run out!' : 'Caught! Out!');

          // Bring next batsman!
          if (m.nextBatIdx < m.batStats.length) {
            m.strikerIdx = m.nextBatIdx;
            m.nextBatIdx += 1;
          }
        }
      } else {
        m.runs += outcome.runs;
        bat.runs += outcome.runs;
        bowl.runs += outcome.runs;
        if (outcome.runs === 6) {
          bat.sixes += 1;
          m.thisOver.push('6');
          m.commentary = pickCommentary('six');
          this._triggerUmpireSignal('SIX');
          this._showBanner(`SIX! · ${outcome.dist || 84}M`, 'gold', 2.3);
          this.sound.playCheer('huge', 3.2);
          this.stadium.triggerCrowdCheer(2.0);
          this.stadium.spawnFireworks(new THREE.Vector3(this.ball.x * 0.4, 15, this.ball.z * 0.4), 3);
          this.cameraCtrl.setMode('replay');
          this.isReplaying = true;
          this.celebrationType = 'six';
          this.celebrationTimer = 2.4;
          this.sound.announce('SIX! What a massive hit!');
        } else if (outcome.runs === 4) {
          bat.fours += 1;
          m.thisOver.push('4');
          m.commentary = pickCommentary('four');
          this._triggerUmpireSignal('FOUR');
          this._showBanner('FOUR!', 'gold', 2.0);
          this.sound.playCheer('high', 2.4);
          this.stadium.triggerCrowdCheer(1.3);
          this.cameraCtrl.setMode('replay');
          this.isReplaying = true;
          this.sound.announce('Four runs!');
        } else if (outcome.runs === 0) {
          m.thisOver.push('•');
          m.commentary = pickCommentary('dot');
        } else {
          m.thisOver.push(String(outcome.runs));
          m.commentary = outcome.runs >= 2 ? pickCommentary('double') : pickCommentary('single');
          // Odd runs rotate strike!
          if (outcome.runs % 2 === 1) {
            const tmp = m.strikerIdx;
            m.strikerIdx = m.nonStrikerIdx;
            m.nonStrikerIdx = tmp;
          }
        }
      }

      // Check end of over (every 6 legal balls!)
      if (!isExtraLegal && m.legalBalls > 0 && m.legalBalls % 6 === 0 && m.legalBalls < m.maxBalls) {
        // Rotate strike & switch bowler!
        const tmp = m.strikerIdx;
        m.strikerIdx = m.nonStrikerIdx;
        m.nonStrikerIdx = tmp;
        m.thisOver = [];
        m.bowlerIdx = 6 + ((Math.floor(m.legalBalls / 6)) % Math.min(5, m.bowlStats.length - 6));
      }
    }

    // Track user career stats on legal/scoring balls
    if (m.mode !== 'practice' && m.userIsBatting && !isExtraLegal) {
      this.save.profile.stats.ballsFaced += 1;
      this.save.profile.stats.runs += outcome.runs || 0;
      if (outcome.runs === 4) this.save.profile.stats.fours += 1;
      if (outcome.runs === 6) this.save.profile.stats.sixes += 1;
    } else if (m.mode !== 'practice' && !m.userIsBatting && !isExtraLegal) {
      this.save.profile.stats.ballsBowled += 1;
      if (outcome.isWicket && outcome.wicketType !== 'runout') this.save.profile.stats.wickets += 1;
    }

    // Check innings / match end conditions!
    if (m.mode !== 'practice') {
      const targetModeWon = m.rageChallenge?.isTargetMode && m.targetsHit >= m.rageChallenge.target;
      const wicketModeWon = m.rageChallenge?.isWicketMode && m.wickets >= m.rageChallenge.target;
      const chased = m.target !== null && m.runs >= m.target && !m.rageChallenge?.isTargetMode && !m.rageChallenge?.isWicketMode;
      const allOut = m.wickets >= m.maxWickets;
      const ballsDone = m.legalBalls >= m.maxBalls;

      if (targetModeWon || wicketModeWon || chased || allOut || ballsDone) {
        this.state = 'EVENT_PAUSE';
        this.stateTimer = 2.0;
        this._pendingEndCheck = true;
        this.updateJumbotron();
        this.ui.onStateChange && this.ui.onStateChange(this.getHUDState());
        return;
      }
    }

    this.isReplaying = !!(outcome.isWicket || outcome.runs === 6 || outcome.runs === 4);
    if (outcome.isWicket || outcome.runs === 4) {
      this.cameraCtrl.setMode('replay');
    }
    this._pendingEndCheck = false;
    this.state = 'EVENT_PAUSE';
    this.stateTimer = outcome.isWicket || outcome.runs === 6 ? 2.4 : outcome.runs === 4 ? 2.0 : 1.35;
    this.updateJumbotron();
    this.ui.onStateChange && this.ui.onStateChange(this.getHUDState());
  }

  _finishInningsOrMatch() {
    const m = this.match;
    if (!m) return;

    // 1st innings of full 2-innings match -> Innings Break!
    if (!m.isChasingOnly && m.inningsNum === 1) {
      this.state = 'INNINGS_BREAK';
      this.sound.playFanfare(true);
      this.ui.onInningsBreak && this.ui.onInningsBreak(this.getHUDState());
      return;
    }

    // Match Complete!
    let userWon = false;
    let marginText = '';

    if (m.rageChallenge?.isTargetMode) {
      userWon = m.targetsHit >= m.rageChallenge.target;
      marginText = userWon ? `Hit ${m.targetsHit}/${m.rageChallenge.target} targets!` : `Only ${m.targetsHit}/${m.rageChallenge.target} targets hit.`;
    } else if (m.rageChallenge?.isWicketMode) {
      userWon = m.wickets >= m.rageChallenge.target;
      marginText = userWon ? `Took ${m.wickets} wickets!` : `Only ${m.wickets}/${m.rageChallenge.target} wickets.`;
    } else if (m.rageChallenge?.role === 'bowl') {
      userWon = m.runs < m.target;
      marginText = userWon ? `Defended by ${m.target - m.runs - 1} runs!` : `AI chased ${m.target} runs.`;
    } else if (m.isChasingOnly) {
      userWon = m.runs >= m.target;
      marginText = userWon
        ? `Won by ${Math.max(1, m.maxWickets - m.wickets)} wickets!`
        : `Fell short by ${m.target - m.runs} runs.`;
    } else {
      // Full 2-innings match
      const batScore = m.runs;
      const bowlScore = m.firstInningsScore;
      const batWon = batScore >= m.target;
      userWon = m.userIsBatting ? batWon : !batWon;
      if (batScore === bowlScore) {
        marginText = 'MATCH TIED! Thrilling finish!';
        userWon = true;
      } else if (batWon) {
        marginText = `${m.battingTeam.name} won by ${m.maxWickets - m.wickets} wickets!`;
      } else {
        marginText = `${m.bowlingTeam.name} won by ${bowlScore - batScore} runs!`;
      }
    }

    // Show Trophy on World Final or Tournament Final victory!
    const showTrophy = userWon && (m.careerLevel?.isFinal || m.tournamentRound === 'final');
    if (showTrophy) {
      this.trophyMesh.visible = true;
      this.stadium.spawnFireworks(new THREE.Vector3(0, 14, 0), 5);
      this.cameraCtrl.setMode('celebration');
    } else if (userWon) {
      this.stadium.spawnFireworks(new THREE.Vector3(0, 14, 0), 3);
      this.cameraCtrl.setMode('celebration');
    }

    // Find top scorer
    let topBat = m.batStats[0];
    m.batStats.forEach((b) => { if (b.runs > (topBat?.runs || 0)) topBat = b; });
    if (topBat && m.userIsBatting && topBat.runs > (this.save.profile.stats.highScore || 0)) {
      this.save.profile.stats.highScore = topBat.runs;
    }

    this.sound.playFanfare(userWon);
    this.state = 'MATCH_END';
    this.ui.onMatchEnd && this.ui.onMatchEnd({
      userWon,
      marginText,
      showTrophy,
      mode: m.mode,
      careerLevel: m.careerLevel,
      rageChallenge: m.rageChallenge,
      tournamentRound: m.tournamentRound,
      score: `${m.runs}/${m.wickets}`,
      overs: this._formatOvers(m.legalBalls),
      target: m.target,
      targetsHit: m.targetsHit,
      manOfMatch: `${topBat.name} (${topBat.runs} off ${topBat.balls})`,
      wagonShots: m.wagonShots,
      battingTeam: m.battingTeam,
      bowlingTeam: m.bowlingTeam,
      batStats: m.batStats,
      bowlStats: m.bowlStats,
      innings1Summary: m.innings1Summary
    });
  }

  _formatOvers(balls) {
    return `${Math.floor(balls / 6)}.${balls % 6}`;
  }

  updateJumbotron() {
    if (!this.match) {
      this.stadium.updateScoreboard({
        title: 'CRICKET RAGE 25',
        runs: 0,
        wickets: 0,
        overs: '0.0',
        banner: 'WORLD SERIES ARENA'
      });
      return;
    }
    const m = this.match;
    this.stadium.updateScoreboard({
      title: `${m.battingTeam.short} VS ${m.bowlingTeam.short}`,
      runs: m.runs,
      wickets: m.wickets,
      overs: this._formatOvers(m.legalBalls),
      banner: m.target ? `TARGET: ${m.target}` : m.freeHit ? 'FREE HIT!' : m.venue.name.toUpperCase()
    });
  }

  getHUDState() {
    if (!this.match) return null;
    const m = this.match;
    const ballsLeft = Math.max(0, m.maxBalls - m.legalBalls);
    const crr = m.legalBalls > 0 ? (m.runs / (m.legalBalls / 6)).toFixed(2) : '0.00';
    const rrr = m.target !== null && ballsLeft > 0 ? (Math.max(0, m.target - m.runs) / (ballsLeft / 6)).toFixed(2) : null;

    // Timing gauge normalized 0..1 with EXACT bat-meet-ball (timeLeft === 0) DEAD CENTER in GREEN sweet spot (0.74)!
    let timingGauge = null;
    let timingInSweetSpot = false;
    const easyAssist = (this.save.settings.battingAssist || 'easy') === 'easy';
    if (this.state === 'BALL_IN_FLIGHT' && m.userIsBatting && !this.shotSwung) {
      const arr = predictArrivalAtZ(this.ball, STRIKER_CREASE_Z);
      if (arr && arr.timeLeft < 1.1) {
        timingGauge = Math.max(0, Math.min(1, 0.74 - arr.timeLeft * 0.72));
        timingInSweetSpot = Math.abs(arr.timeLeft) <= (easyAssist ? 0.19 : 0.11);
      }
    }

    return {
      state: this.state,
      mode: m.mode,
      userIsBatting: m.userIsBatting,
      battingShort: m.battingTeam.short,
      bowlingShort: m.bowlingTeam.short,
      battingColor: m.battingTeam.primary,
      bowlingColor: m.bowlingTeam.primary,
      runs: m.runs,
      wickets: m.wickets,
      maxWickets: m.maxWickets,
      overs: this._formatOvers(m.legalBalls),
      maxOvers: m.overs,
      ballsLeft,
      crr,
      rrr,
      target: m.target,
      targetsHit: m.targetsHit,
      isTargetMode: !!m.rageChallenge?.isTargetMode,
      isWicketMode: !!m.rageChallenge?.isWicketMode,
      targetGoal: m.rageChallenge?.target || m.target,
      freeHit: m.freeHit,
      thisOver: [...m.thisOver],
      striker: m.batStats[m.strikerIdx],
      nonStriker: m.batStats[m.nonStrikerIdx],
      bowler: m.bowlStats[m.bowlerIdx],
      bowlerType: this.selectedBowlerType,
      selectedVariation: this.selectedVariation,
      variationList: BOWLING_VARIATIONS[this.selectedBowlerType] || BOWLING_VARIATIONS.medium,
      bowlMeterVal: this.bowlMeterVal,
      timingGauge,
      timingInSweetSpot,
      battingAssist: this.save.settings.battingAssist || 'easy',
      loft: this.input.loft,
      shotType: this.input.shotType,
      fieldPreset: m.fieldPreset,
      commentary: m.commentary,
      bannerText: m.bannerTimer > 0 ? m.bannerText : '',
      wagonShots: m.wagonShots,
      fielders: this.fielders.map((f) => ({ x: f.x / m.venue.boundaryRadius, z: f.z / m.venue.boundaryRadius })),
      ballPosNorm: { x: this.ball.x / m.venue.boundaryRadius, z: this.ball.z / m.venue.boundaryRadius },
      runningActive: this.running.active,
      runsCompleted: this.running.runsCompleted,
      lastUmpireSignal: this.umpireSignalTimer > 0 ? this.lastUmpireSignal : null,
      practiceRole: m.practiceRole,
      isReplaying: !!this.isReplaying,
      battingCamPreset: this.cameraCtrl.battingPreset,
      difficultyTag: m.difficulty >= 0.88 ? 'LEGEND' : m.difficulty >= 0.68 ? 'PRO' : m.difficulty >= 0.44 ? 'AMATEUR' : 'ROOKIE'
    };
  }

  update(rawDt) {
    const dt = Math.min(0.05, rawDt);
    this.elapsed += dt;

    if (this.state === 'PAUSED') return;

    // Brief hit-stop freeze for awesome batting impact juice
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      return;
    }

    // Banner & Umpire timers
    if (this.match && this.match.bannerTimer > 0) {
      this.match.bannerTimer -= dt;
    }
    if (this.umpireSignalTimer > 0) {
      this.umpireSignalTimer -= dt;
    }

    this.strikerStumps.update(this.isReplaying ? dt * 0.42 : dt);
    this.stadium.update(this.isReplaying ? dt * 0.55 : dt, this.elapsed);
    if (this.celebrationTimer > 0) this.celebrationTimer -= dt;

    if (this.trophyMesh.visible) {
      this.trophyMesh.rotation.y += dt * 1.1;
    }

    // Animate pitch marker pulsing
    if (this.pitchMarker.group.visible) {
      this.pitchMarker.pulse(this.elapsed);
    }

    // State machine tick
    if (this.state === 'MENU') {
      this.cameraCtrl.setMode('menu');
    } else if (this.state === 'READY') {
      this._updateCreaseMovement(dt);
      this._updateAimArrow();
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'BOWLER_RUNUP';
        this.runupProgress = 0;
        this.battingAnim.startBacklift();
      }
    } else if (this.state === 'BOWLING_AIM') {
      // Move pitch marker via arrows/WASD! (Bowling camera looks +Z, so screen right is -X)
      const moveSpeed = 6.5;
      this.pitchMarkerX = Math.max(-1.45, Math.min(1.45, this.pitchMarkerX - this.input.moveX * moveSpeed * dt));
      this.pitchMarkerZ = Math.max(-2.2, Math.min(8.4, this.pitchMarkerZ - this.input.moveZ * moveSpeed * 1.45 * dt));
      this.pitchMarker.group.position.set(this.pitchMarkerX, 0, this.pitchMarkerZ);
    } else if (this.state === 'BOWLING_METER') {
      // Oscillate speed/accuracy needle
      this.bowlMeterVal += this.bowlMeterDir * dt * 1.38;
      if (this.bowlMeterVal >= 1) {
        this.bowlMeterVal = 1;
        this.bowlMeterDir = -1;
      } else if (this.bowlMeterVal <= 0) {
        this.bowlMeterVal = 0;
        this.bowlMeterDir = 1;
      }
    } else if (this.state === 'BOWLER_RUNUP') {
      this._updateCreaseMovement(dt);
      this._updateAimArrow();
      this.runupProgress += dt * 1.45;
      const zPos = BOWLER_CREASE_Z - 6.0 + Math.min(1, this.runupProgress) * 5.9;
      this.bowlerModel.root.position.set(-0.45, 0, zPos);
      // Animated athletic run-up stride & distinct Fast vs Spin bowling action!
      const isSpin = this.selectedBowlerType === 'offspin' || this.selectedBowlerType === 'legspin';
      const p = this.runupProgress * (isSpin ? 9 : 14);
      this.bowlerModel.leftLeg.rotation.x = Math.sin(p) * (isSpin ? 0.45 : 0.72);
      this.bowlerModel.rightLeg.rotation.x = -Math.sin(p) * (isSpin ? 0.45 : 0.72);
      this.bowlerModel.leftKnee.rotation.x = Math.max(0, -Math.sin(p) * 0.55);
      this.bowlerModel.rightKnee.rotation.x = Math.max(0, Math.sin(p) * 0.55);
      if (this.runupProgress > 0.68) {
        const rel = (this.runupProgress - 0.68) / 0.32;
        this.bowlerModel.hips.rotation.y = (1 - rel) * 0.45;
        this.bowlerModel.rightArm.rotation.x = -rel * Math.PI * (isSpin ? 1.45 : 1.95);
        this.bowlerModel.rightElbow.rotation.x = isSpin ? -0.35 : -0.12;
        this.bowlerModel.leftArm.rotation.x = -0.8 + rel * 1.1;
      } else {
        this.bowlerModel.rightArm.rotation.x = -Math.sin(p) * 0.5;
        this.bowlerModel.leftArm.rotation.x = Math.sin(p) * 0.5;
      }
      this.ballMesh.position.set(-0.45, 1.5 + (this.runupProgress > 0.7 ? 0.55 : 0), zPos + 0.22);

      if (this.runupProgress >= 1.0) {
        // Release delivery!
        launchDelivery(this.ball, {
          targetX: this.pendingBowl.targetX,
          targetZ: this.pendingBowl.targetZ,
          bowlerType: this.selectedBowlerType,
          variation: this.pendingBowl.variation,
          speedKmh: this.pendingBowl.speedKmh,
          accuracy: this.pendingBowl.accuracy,
          isNoBall: this.pendingBowl.isNoBall,
          easyAssist: this.match.userIsBatting && (this.save.settings.battingAssist || 'easy') === 'easy'
        });
        this.state = 'BALL_IN_FLIGHT';
        this.aiDecidedShot = false;
        this._showBanner(`${this.pendingBowl.variationLabel.toUpperCase()} · ${this.ball.speedKmh} KMH`, 'info', 1.1);
      }
    } else if (this.state === 'BALL_IN_FLIGHT') {
      this._updateCreaseMovement(dt);
      this._updateAimArrow();

      // Sub-stepped physics for crisp collisions
      const subSteps = 2;
      for (let s = 0; s < subSteps; s++) {
        const evt = stepBall(this.ball, dt / subSteps, this.match.venue.boundaryRadius);
        if (evt) {
          if (evt.event === 'bounce') {
            this.sound.playBounce(evt.intensity);
            this.stadium.spawnTurfDust(this.ball, evt.intensity);
          } else if (evt.event === 'stumps_hit') {
            this.strikerStumps.triggerHit(this.ball);
            this.sound.playStumps();
            this.cameraCtrl.addShake(0.35, 0.35);
            this._recordBallResult({
              runs: 0,
              isWicket: true,
              wicketType: 'bowled',
              extraType: this.ball.isNoBall ? 'noball' : null
            });
            break;
          } else if (evt.event === 'keeper_take') {
            const isWide = Math.abs(this.ball.x) > 1.18 && !this.shotSwung;
            this.sound.playBounce(0.45);
            if (this.ball.isNoBall) {
              this._recordBallResult({ runs: 0, isWicket: false, extraType: 'noball' });
            } else if (isWide) {
              this._recordBallResult({ runs: 0, isWicket: false, extraType: 'wide' });
            } else {
              this._recordBallResult({ runs: 0, isWicket: false, extraType: null });
            }
            break;
          }
        }
      }

      // If AI is batting, let AI time & swing realistically!
      if (!this.match.userIsBatting && !this.shotSwung) {
        const arr = predictArrivalAtZ(this.ball, STRIKER_CREASE_Z);
        if (arr && arr.timeLeft <= 0.14 && !this.aiDecidedShot) {
          this.aiDecidedShot = true;
          const req = this.match.target ? ((this.match.target - this.match.runs) / Math.max(0.16, (this.match.maxBalls - this.match.legalBalls) / 6)) : 8;
          const decision = decideAIShot(this.ball, this.match.difficulty, req, this.match.freeHit);
          if (decision.shouldSwing) {
            this._executeBatSwing(decision);
          }
        }
      }

      // Update ball visual mesh & trail
      this.ballMesh.position.set(this.ball.x, this.ball.y, this.ball.z);
      this.ballMesh.rotation.x += dt * 18;
      this.stadium.updateBallTrail(this.ballMesh.position, true, this.ball.trailColor);
    } else if (this.state === 'BALL_IN_PLAY') {
      // Ball hit or thrown back by fielder
      const subSteps = 2;
      let resolved = false;

      for (let s = 0; s < subSteps; s++) {
        const evt = stepBall(this.ball, dt / subSteps, this.match.venue.boundaryRadius);
        if (evt) {
          if (evt.event === 'bounce') {
            this.sound.playBounce(evt.intensity);
            this.stadium.spawnTurfDust(this.ball, evt.intensity * 1.15);
            // Check Rage Target Zone HIT on first outfield landing!
            if (this.match.rageChallenge?.isTargetMode && this.targetZone.group.visible && !this.ball.targetHitThisBall) {
              const distT = Math.hypot(
                this.ball.x - this.targetZone.group.position.x,
                this.ball.z - this.targetZone.group.position.z
              );
              if (distT <= this.targetZone.radius + 1.2) {
                this.ball.targetHitThisBall = true;
                this.match.targetsHit += 1;
                this.sound.playTargetHit();
                this.stadium.spawnFireworks(new THREE.Vector3(this.ball.x, 4, this.ball.z), 2);
                this._showBanner(`BULLSEYE! (${this.match.targetsHit}/${this.match.rageChallenge.target})`, 'gold', 2.0);
                this._placeNewTargetZone();
              }
            }
          } else if (evt.event === 'boundary_six') {
            resolved = true;
            // Also check target hit vertically passing over zone!
            if (this.match.rageChallenge?.isTargetMode && this.targetZone.group.visible && !this.ball.targetHitThisBall) {
              const distT = Math.hypot(this.ball.x - this.targetZone.group.position.x, this.ball.z - this.targetZone.group.position.z);
              if (distT <= this.targetZone.radius + 4) {
                this.ball.targetHitThisBall = true;
                this.match.targetsHit += 1;
                this._placeNewTargetZone();
              }
            }
            this._recordBallResult({
              runs: 6,
              isWicket: false,
              extraType: this.ball.isNoBall ? 'noball' : null,
              dist: evt.distance
            });
            break;
          } else if (evt.event === 'boundary_four') {
            resolved = true;
            this._recordBallResult({
              runs: 4,
              isWicket: false,
              extraType: this.ball.isNoBall ? 'noball' : null,
              dist: evt.distance
            });
            break;
          } else if (evt.event === 'stopped') {
            if (!this.ball.thrownByFielder) {
              resolved = true;
              this._recordBallResult({
                runs: this.running.runsCompleted,
                isWicket: false,
                extraType: this.ball.isNoBall ? 'noball' : null
              });
              break;
            }
          }
        }
      }

      if (!resolved) {
        // Check throw reaching stumps -> run out check!
        if (this.ball.thrownByFielder) {
          const targetZ = this.ball.throwTargetEnd === 'striker' ? STRIKER_STUMPS_Z : BOWLER_STUMPS_Z;
          if ((this.ball.throwTargetEnd === 'striker' && this.ball.z >= targetZ - 0.3) ||
              (this.ball.throwTargetEnd === 'nonstriker' && this.ball.z <= targetZ + 0.3)) {
            const isOut = this.running.active && !this.running.safeInCrease && this.running.progress > 0.14 && this.running.progress < 0.86;
            if (isOut) {
              if (this.ball.throwTargetEnd === 'striker') this.strikerStumps.triggerHit(this.ball);
              else this.bowlerStumps.triggerHit(this.ball);
              this.sound.playStumps();
              this._recordBallResult({ runs: this.running.runsCompleted, isWicket: true, wicketType: 'runout', extraType: null });
            } else {
              this._recordBallResult({ runs: this.running.runsCompleted, isWicket: false, extraType: this.ball.isNoBall ? 'noball' : null });
            }
            resolved = true;
          }
        } else {
          // Update fielding AI chase / catch / stop!
          const fEvt = updateFieldersAI(this.fielders, this.ball, dt, this.match.venue.boundaryRadius);
          if (fEvt?.event === 'caught') {
            resolved = true;
            this.catchFielderIdx = fEvt.fielderIdx;
            this.celebrationType = 'wicket';
            this.celebrationTimer = 2.4;
            this._recordBallResult({
              runs: 0,
              isWicket: true,
              wicketType: 'caught',
              extraType: this.ball.isNoBall ? 'noball' : null
            });
          } else if (fEvt?.event === 'dropped') {
            this._showBanner('CATCH DROPPED!', 'warn', 1.4);
            this.sound.playCheer('gasp', 1.4);
          } else if (fEvt?.event === 'fielded') {
            // Throw ball back to stumps!
            const end = this.running.active ? (this.running.direction > 0 ? 'nonstriker' : 'striker') : 'striker';
            const thr = computeThrowToStumps(fEvt.pos.x, fEvt.pos.z, end);
            this.ball.thrownByFielder = true;
            this.ball.throwTargetEnd = end;
            this.ball.vx = thr.vx;
            this.ball.vy = thr.vy;
            this.ball.vz = thr.vz;
            this.ball.y = 1.35;
            this.ball.trailColor = '#ef4444';
          }
        }
      }

      // Running between wickets update!
      if (!resolved && this.running.active) {
        this._updateRunning(dt);
      }

      // Safety timeout so a ball can never hang forever
      if (!resolved && this.ball.flightTime > 8.5) {
        this._recordBallResult({ runs: this.running.runsCompleted, isWicket: false, extraType: this.ball.isNoBall ? 'noball' : null });
      }

      this.ballMesh.position.set(this.ball.x, this.ball.y, this.ball.z);
      this.stadium.updateBallTrail(this.ballMesh.position, true, this.ball.trailColor);
    } else if (this.state === 'EVENT_PAUSE') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        if (this._pendingEndCheck) {
          this._pendingEndCheck = false;
          this._finishInningsOrMatch();
        } else {
          this.prepareNextBall();
        }
      }
    }

    // Update character animations
    this._updateCharacterAnimations(dt);

    // Update dynamic broadcast camera
    this.cameraCtrl.update(dt, this.elapsed, {
      ball: this.ball,
      batsmanX: this.batsmanX,
      batsmanHand: this._currentStrikerHand(),
      pitchMarkerX: this.pitchMarkerX,
      pitchMarkerZ: this.pitchMarkerZ,
      boundaryRadius: this.match?.venue?.boundaryRadius || 64,
      isLoftHit: this.isLoftHit,
      runupProgress: this.runupProgress
    });
  }

  _updateCreaseMovement(dt) {
    if (!this.match?.userIsBatting) return;
    const speed = 3.2;
    this.batsmanX = Math.max(-1.05, Math.min(1.05, this.batsmanX + this.input.moveX * speed * dt));
    this.batsmanModel.root.position.x = this.batsmanX;
  }

  _updateAimArrow() {
    if (!this.match?.userIsBatting || !this.aimArrow.visible) return;
    this.aimArrow.position.set(this.batsmanX, 0, STRIKER_CREASE_Z);
    // aimAngle: 0 = -Z, + = right (+X), rotation.y negative rotates -Z toward +X!
    this.aimArrow.rotation.y = -this.input.aimAngle;
  }

  _updateRunning(dt) {
    const r = this.running;
    const runSpeed = r.diving ? 0.56 : 0.48; // ~1.9s full pitch sprint
    r.progress += runSpeed * dt * (r.direction >= 0 ? 1 : 1);
    r.safeInCrease = r.progress >= 0.88 || r.progress <= 0.12;

    const p = Math.min(1, r.progress);
    const sZ = r.direction > 0 ? STRIKER_CREASE_Z - p * 17.68 : BOWLER_CREASE_Z + p * 17.68;
    const nZ = r.direction > 0 ? BOWLER_CREASE_Z + p * 17.68 : STRIKER_CREASE_Z - p * 17.68;

    this.batsmanModel.root.position.set(-0.55, 0, sZ);
    this.batsmanModel.root.rotation.y = r.direction > 0 ? Math.PI : 0;
    this.nonStrikerModel.root.position.set(0.55, 0, nZ);
    this.nonStrikerModel.root.rotation.y = r.direction > 0 ? 0 : Math.PI;

    const cycle = this.elapsed * 14;
    this.batsmanModel.leftLeg.rotation.x = Math.sin(cycle) * 0.7;
    this.batsmanModel.rightLeg.rotation.x = -Math.sin(cycle) * 0.7;
    this.nonStrikerModel.leftLeg.rotation.x = Math.sin(cycle) * 0.7;
    this.nonStrikerModel.rightLeg.rotation.x = -Math.sin(cycle) * 0.7;

    if (r.progress >= 1.0) {
      r.runsCompleted += 1;
      if (r.runsCompleted < r.requestedRuns) {
        r.direction *= -1;
        r.progress = 0;
      } else {
        r.active = false;
        r.safeInCrease = true;
      }
    }
  }

  _updateCharacterAnimations(dt) {
    // Full-body blended biomechanical batting animation (idle / backlift / 7 unique shots / recovery)!
    if (!this.running.active) {
      this.battingAnim.update(dt, this.elapsed, this.batsmanModel, this.batsmanX, STRIKER_CREASE_Z - 0.1, this._currentStrikerHand());
    }

    // Fielder sprint / dive / overhead catch / wicket celebration animations
    this.fielders.forEach((f, idx) => {
      const isCatcher = this.celebrationType === 'wicket' && this.celebrationTimer > 0 && idx === this.catchFielderIdx;
      const isCelebrating = this.celebrationType === 'wicket' && this.celebrationTimer > 0;
      const hop = isCelebrating ? Math.abs(Math.sin(this.elapsed * 9 + idx)) * 0.28 : 0;
      f.model.root.position.set(f.x, f.diving > 0 ? -0.25 : hop, f.z);
      f.model.root.rotation.y = f.facing;
      if (f.diving > 0) {
        f.model.hips.rotation.x = 1.25;
        f.model.leftArm.rotation.x = -1.6;
        f.model.rightArm.rotation.x = -1.6;
      } else if (isCatcher) {
        // Overhead celebration arms raised high holding the catch!
        f.model.hips.rotation.x = -0.08;
        f.model.leftArm.rotation.set(-2.6, 0, 0.25);
        f.model.rightArm.rotation.set(-2.6, 0, -0.25);
      } else if (isCelebrating) {
        f.model.hips.rotation.x = 0;
        f.model.rightArm.rotation.set(-2.2 + Math.sin(this.elapsed * 11 + idx) * 0.35, 0, -0.2);
        f.model.leftArm.rotation.set(0.1, 0, 0.2);
      } else if (f.moving) {
        f.model.hips.rotation.x = 0.18;
        f.model.leftLeg.rotation.x = Math.sin(f.runPhase) * 0.72;
        f.model.rightLeg.rotation.x = -Math.sin(f.runPhase) * 0.72;
        f.model.leftKnee.rotation.x = Math.max(0.08, -Math.sin(f.runPhase) * 0.65);
        f.model.rightKnee.rotation.x = Math.max(0.08, Math.sin(f.runPhase) * 0.65);
        f.model.leftArm.rotation.x = -Math.sin(f.runPhase) * 0.62;
        f.model.rightArm.rotation.x = Math.sin(f.runPhase) * 0.62;
        f.model.leftElbow.rotation.x = -0.85;
        f.model.rightElbow.rotation.x = -0.85;
      } else {
        f.model.hips.rotation.x = 0;
        f.model.leftLeg.rotation.x = 0;
        f.model.rightLeg.rotation.x = 0;
        f.model.leftKnee.rotation.x = 0.06;
        f.model.rightKnee.rotation.x = 0.06;
        f.model.leftElbow.rotation.x = -0.18;
        f.model.rightElbow.rotation.x = -0.18;
      }
    });

    // Umpire animated signals!
    if (this.umpireSignalTimer > 0 && this.lastUmpireSignal) {
      const sig = this.lastUmpireSignal;
      if (sig === 'SIX') {
        this.umpireModel.leftArm.rotation.set(0, 0, Math.PI - 0.15);
        this.umpireModel.rightArm.rotation.set(0, 0, -Math.PI + 0.15);
      } else if (sig === 'FOUR') {
        this.umpireModel.rightArm.rotation.set(0, 0, -1.5 + Math.sin(this.elapsed * 12) * 0.45);
        this.umpireModel.leftArm.rotation.set(0, 0, 0.1);
      } else if (sig === 'OUT') {
        this.umpireModel.rightArm.rotation.set(0, 0, -Math.PI + 0.12);
        this.umpireModel.leftArm.rotation.set(0, 0, 0.1);
      } else if (sig === 'WIDE') {
        this.umpireModel.leftArm.rotation.set(0, 0, Math.PI / 2);
        this.umpireModel.rightArm.rotation.set(0, 0, -Math.PI / 2);
      } else if (sig === 'NOBALL') {
        this.umpireModel.rightArm.rotation.set(0, 0, -Math.PI / 2);
        this.umpireModel.leftArm.rotation.set(0, 0, 0.1);
      }
    } else {
      this.umpireModel.leftArm.rotation.set(0, 0, 0.08);
      this.umpireModel.rightArm.rotation.set(0, 0, -0.08);
    }

    // Keeper crouch sway & appeal arms raised on wicket!
    const keeperBaseX = this._currentStrikerHand() === 'L' ? -0.58 : 0.58;
    this.keeperModel.root.position.x = this.ball.active
      ? Math.max(-1.4, Math.min(1.4, keeperBaseX * 0.4 + this.ball.x * 0.65))
      : keeperBaseX;
    if (this.celebrationType === 'wicket' && this.celebrationTimer > 0) {
      this.keeperModel.hips.position.y = 0.90 + Math.abs(Math.sin(this.elapsed * 10)) * 0.2;
      this.keeperModel.leftArm.rotation.set(-2.5, 0, 0.25);
      this.keeperModel.rightArm.rotation.set(-2.5, 0, -0.25);
    } else if (this.celebrationType === 'six' && this.celebrationTimer > 0) {
      // Bowler & keeper look upward watching the six fly!
      this.bowlerModel.hips.rotation.x = -0.18;
      this.bowlerModel.headGroup.rotation.x = -0.35;
    }
  }
}
