// International Broadcast 3D Cricket Stadium Builder
// PBR grass & cracked pitch, PMREM IBL environment, tiered seating, glass hospitality suites,
// volumetric floodlights, LED perimeter boards, animated crowd, fireworks & ball trail

import * as THREE from 'three';
import {
  createOutfieldTextures,
  createPitchTextures,
  createStadiumSeatingTexture,
  createAdBoardTexture,
  createScoreboardScreen,
  createSkyTexture,
  createEnvironmentMap
} from './textures.js';
import { VENUES } from '../data/constants.js';

export class StadiumBuilder {
  constructor(scene, renderer = null) {
    this.scene = scene;
    this.renderer = renderer;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.lightsGroup = new THREE.Group();
    this.scene.add(this.lightsGroup);

    this.crowdMesh = null;
    this.crowdHeads = null;
    this.crowdArms = null;
    this.crowdBase = [];
    this.crowdExcitement = 0;

    this.scoreboard = createScoreboardScreen();
    this.currentVenue = null;
    this.currentTime = 'night';

    // Fireworks / impact / turf dust particle system
    this.particles = [];
    this.particleGeo = new THREE.SphereGeometry(0.28, 6, 6);
    this.sparkGeo = new THREE.SphereGeometry(0.065, 5, 5);
    this.shockRings = [];
    this.particleGroup = new THREE.Group();
    this.scene.add(this.particleGroup);

    // Ball trail points
    this.trailPositions = new Float32Array(28 * 3);
    this.trailGeo = new THREE.BufferGeometry();
    this.trailGeo.setAttribute('position', new THREE.BufferAttribute(this.trailPositions, 3));
    this.trailMat = new THREE.PointsMaterial({
      color: '#ffb703',
      size: 0.32,
      transparent: true,
      opacity: 0.85,
      depthWrite: false
    });
    this.trailPoints = new THREE.Points(this.trailGeo, this.trailMat);
    this.trailHistory = [];
    this.scene.add(this.trailPoints);
  }

  build(venueId = 'world', timeOfDay = 'night', graphics = 'high') {
    const venue = VENUES[venueId] || VENUES.world;
    this.currentVenue = venue;
    this.currentTime = timeOfDay;

    while (this.group.children.length) this.group.remove(this.group.children[0]);
    while (this.lightsGroup.children.length) this.lightsGroup.remove(this.lightsGroup.children[0]);
    this.crowdMesh = null;
    this.crowdHeads = null;
    this.crowdArms = null;
    this.crowdBase = [];

    const R = venue.boundaryRadius;

    // Sky dome + real PMREM IBL environment reflections!
    const skyTex = createSkyTexture(timeOfDay);
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(260, 28, 18),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    this.group.add(skyDome);

    if (this.renderer && graphics !== 'low') {
      const envTex = createEnvironmentMap(this.renderer, timeOfDay);
      if (envTex) this.scene.environment = envTex;
    } else {
      this.scene.environment = null;
    }

    this._setupLighting(timeOfDay, R, graphics);

    // Outer ground apron
    const outerGround = new THREE.Mesh(
      new THREE.CircleGeometry(220, 64),
      new THREE.MeshStandardMaterial({
        color: timeOfDay === 'night' ? '#0b2213' : '#2a5624',
        roughness: 0.96,
        metalness: 0.0
      })
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.05;
    outerGround.receiveShadow = true;
    this.group.add(outerGround);

    // High-res PBR mown outfield grass with bump micro-relief (matte, zero plastic shine!)
    const outfieldTex = createOutfieldTextures(venue.grassColor1, venue.grassColor2);
    const outfield = new THREE.Mesh(
      new THREE.CircleGeometry(R + 4.4, 72),
      new THREE.MeshStandardMaterial({
        map: outfieldTex.map,
        bumpMap: outfieldTex.bumpMap,
        bumpScale: 0.05,
        roughness: 0.92,
        metalness: 0.0
      })
    );
    outfield.rotation.x = -Math.PI / 2;
    outfield.receiveShadow = true;
    this.group.add(outfield);

    // 30-yard inner fielding circle (crisp painted white dashes)
    const innerCircleR = Math.min(27.4, R * 0.5);
    const dotCount = 36;
    const dotMat = new THREE.MeshBasicMaterial({ color: '#f8fafc', transparent: true, opacity: 0.78 });
    const dotGeo = new THREE.PlaneGeometry(0.28, 1.35);
    for (let i = 0; i < dotCount; i++) {
      const a = (i / dotCount) * Math.PI * 2;
      const d = new THREE.Mesh(dotGeo, dotMat);
      d.rotation.x = -Math.PI / 2;
      d.rotation.z = -a;
      d.position.set(Math.sin(a) * innerCircleR, 0.025, Math.cos(a) * innerCircleR);
      this.group.add(d);
    }

    // Center pitch square with 3 authentic strips (main pitch + 2 adjacent worn strips)
    const pitchTex = createPitchTextures();
    const mainPitchMat = new THREE.MeshStandardMaterial({
      map: pitchTex.map,
      bumpMap: pitchTex.bumpMap,
      bumpScale: 0.065,
      roughness: 0.95,
      metalness: 0.0
    });
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 22.8), mainPitchMat);
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.y = 0.016;
    pitch.receiveShadow = true;
    this.group.add(pitch);

    // Adjacent side square strips for genuine international stadium look
    const sideStripMat = new THREE.MeshStandardMaterial({ color: '#b4a57c', roughness: 0.96, transparent: true, opacity: 0.58 });
    [-4.2, 4.2].forEach((sx) => {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 22.2), sideStripMat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(sx, 0.012, 0);
      strip.receiveShadow = true;
      this.group.add(strip);
    });

    // Boundary rope + crisp alternating sponsor cushion blocks
    const rope = new THREE.Mesh(
      new THREE.TorusGeometry(R, 0.22, 12, 96),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.65 })
    );
    rope.rotation.x = Math.PI / 2;
    rope.position.y = 0.21;
    this.group.add(rope);

    const cushionMatA = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.58 });
    const cushionMatB = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.58 });
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const c = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.44, 0.44), i % 2 === 0 ? cushionMatA : cushionMatB);
      c.position.set(Math.sin(a) * (R + 0.16), 0.22, Math.cos(a) * (R + 0.16));
      c.rotation.y = a;
      c.castShadow = true;
      this.group.add(c);
    }

    // Glowing LED perimeter ribbon boards
    const adTex = createAdBoardTexture();
    const adWall = new THREE.Mesh(
      new THREE.CylinderGeometry(R + 3.6, R + 3.6, 1.48, 84, 1, true),
      new THREE.MeshStandardMaterial({
        map: adTex,
        emissiveMap: adTex,
        emissive: '#ffffff',
        emissiveIntensity: timeOfDay === 'night' ? 0.36 : 0.08,
        side: THREE.BackSide,
        roughness: 0.48
      })
    );
    adWall.position.y = 0.74;
    this.group.add(adWall);

    // Tall international sight screens behind both ends
    const screenMat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      emissive: '#ffffff',
      emissiveIntensity: timeOfDay === 'night' ? 0.14 : 0.03,
      roughness: 0.6
    });
    const screenFrameMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5, metalness: 0.5 });
    [-1, 1].forEach((sign) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(12.8, 5.4, 0.55), screenFrameMat);
      frame.position.set(0, 2.7, sign * (R + 4.8));
      this.group.add(frame);

      const screen = new THREE.Mesh(new THREE.BoxGeometry(12.0, 4.7, 0.62), screenMat);
      screen.position.set(0, 2.7, sign * (R + 4.8));
      this.group.add(screen);
    });

    // Venue-specific architecture
    if (venue.style === 'street') {
      this._buildStreetGround(R);
    } else if (venue.style === 'club') {
      this._buildClubGround(R, graphics);
    } else {
      this._buildStadiumBowl(R, venue, timeOfDay, graphics);
    }

    // Broadcast Jumbotron scoreboard
    const jt = new THREE.Group();
    const jtAngle = 0.58;
    jt.position.set(Math.sin(jtAngle) * (R + 10), 16.5, -Math.cos(jtAngle) * (R + 10));
    jt.lookAt(0, 6, 10);

    const jtFrame = new THREE.Mesh(
      new THREE.BoxGeometry(19.6, 10.6, 1.4),
      new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.72, roughness: 0.35 })
    );
    jt.add(jtFrame);

    const jtScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(18.2, 9.2),
      new THREE.MeshBasicMaterial({ map: this.scoreboard.texture })
    );
    jtScreen.position.z = 0.74;
    jt.add(jtScreen);

    [-6, 6].forEach((px) => {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.6, 18, 10),
        new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.75, roughness: 0.35 })
      );
      pole.position.set(px, -11, -0.35);
      jt.add(pole);
    });
    this.group.add(jt);

    if (venue.style !== 'street') {
      this._buildFloodlights(R, timeOfDay, venue.style === 'world' ? 6 : 4, graphics);
    }
  }

  _setupLighting(timeOfDay, R, graphics) {
    let fogColor = '#c8dff4';
    let hemiSky = '#93c5fd';
    let hemiGround = '#144926';
    let hemiInt = 0.72;
    let dirColor = '#fff7e6';
    let dirInt = 1.95;
    let dirPos = [42, 68, 30];

    if (timeOfDay === 'dusk') {
      fogColor = '#733018';
      hemiSky = '#fb923c';
      hemiGround = '#1c1917';
      hemiInt = 0.60;
      dirColor = '#fed7aa';
      dirInt = 1.65;
      dirPos = [-54, 24, -30];
    } else if (timeOfDay === 'night') {
      fogColor = '#0b1426';
      hemiSky = '#38bdf8';
      hemiGround = '#072a16';
      hemiInt = 0.56;
      dirColor = '#e0f2fe';
      dirInt = 1.60;
      dirPos = [28, 66, 36];
    }

    this.scene.fog = new THREE.Fog(fogColor, R * 1.6, R * 4.8);
    this.scene.background = new THREE.Color(fogColor);

    const hemi = new THREE.HemisphereLight(hemiSky, hemiGround, hemiInt);
    this.lightsGroup.add(hemi);

    const dir = new THREE.DirectionalLight(dirColor, dirInt);
    dir.position.set(dirPos[0], dirPos[1], dirPos[2]);
    if (graphics !== 'low') {
      dir.castShadow = true;
      const mapSize = graphics === 'ultra' ? 2048 : graphics === 'high' ? 1024 : 512;
      dir.shadow.mapSize.set(mapSize, mapSize);
      dir.shadow.camera.near = 10;
      dir.shadow.camera.far = 190;
      const d = R * 0.74;
      dir.shadow.camera.left = -d;
      dir.shadow.camera.right = d;
      dir.shadow.camera.top = d;
      dir.shadow.camera.bottom = -d;
      dir.shadow.bias = -0.0004;
      dir.shadow.normalBias = 0.02;
    }
    this.lightsGroup.add(dir);

    // Subtle cool rim/fill directional light for realistic separation on player silhouettes!
    const fill = new THREE.DirectionalLight(timeOfDay === 'dusk' ? '#c4b5fd' : '#bae6fd', 0.55);
    fill.position.set(-42, 42, -38);
    this.lightsGroup.add(fill);
  }

  _buildStreetGround(R) {
    const houseColors = ['#cf795f', '#d9ba82', '#709e86', '#bd9064', '#94a3b8', '#d69054'];
    const roofMat = new THREE.MeshStandardMaterial({ color: '#6b1d1d', roughness: 0.85 });
    const count = 20;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      if (Math.abs(Math.sin(a)) < 0.16) continue;
      const dist = R + 12 + (i % 3) * 3;
      const w = 9 + (i % 4) * 2.5;
      const h = 7 + (i % 3) * 5;
      const d = 8;
      const mat = new THREE.MeshStandardMaterial({ color: houseColors[i % houseColors.length], roughness: 0.88 });
      const house = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      house.position.set(Math.sin(a) * dist, h / 2, Math.cos(a) * dist);
      house.rotation.y = a;
      house.castShadow = true;
      house.receiveShadow = true;
      this.group.add(house);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.5, d + 0.8), roofMat);
      roof.position.set(Math.sin(a) * dist, h + 0.25, Math.cos(a) * dist);
      roof.rotation.y = a;
      this.group.add(roof);
    }
    this._addTrees(R + 8, 14);
    this._buildCrowdInstanced(R + 5.2, 1, 240, 0.9);
  }

  _buildClubGround(R, graphics) {
    const pavilion = new THREE.Group();
    pavilion.position.set(-(R + 10), 0, -10);
    pavilion.lookAt(0, 0, 0);
    const body = new THREE.Mesh(new THREE.BoxGeometry(28, 8, 11), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.78 }));
    body.position.y = 4;
    pavilion.add(body);
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 3.2),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', metalness: 0.8, roughness: 0.15, opacity: 0.65, transparent: true })
    );
    glass.position.set(0, 5.2, 5.56);
    pavilion.add(glass);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(31, 1.2, 14), new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.55 }));
    roof.position.y = 8.6;
    pavilion.add(roof);
    this.group.add(pavilion);

    const seatingTex = createStadiumSeatingTexture();
    const bank = new THREE.Mesh(
      new THREE.CylinderGeometry(R + 15, R + 5.2, 4.8, 64, 1, true),
      new THREE.MeshStandardMaterial({ map: seatingTex, side: THREE.BackSide, roughness: 0.9 })
    );
    bank.position.y = 2.4;
    this.group.add(bank);

    this._addTrees(R + 16, 22);
    const mult = graphics === 'ultra' ? 1.2 : graphics === 'high' ? 1.0 : graphics === 'medium' ? 0.6 : 0.35;
    this._buildCrowdInstanced(R + 8.5, 2, Math.round(540 * mult), 1.2);
  }

  _buildStadiumBowl(R, venue, timeOfDay, graphics) {
    const tiers = venue.tierCount || 2;
    const seatingTex = createStadiumSeatingTexture();
    const seatMat = new THREE.MeshStandardMaterial({
      map: seatingTex,
      roughness: 0.84,
      side: THREE.BackSide
    });
    const concreteMat = new THREE.MeshStandardMaterial({ color: '#2b3648', roughness: 0.88, side: THREE.DoubleSide });
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      emissive: '#38bdf8',
      emissiveIntensity: timeOfDay === 'night' ? 0.28 : 0.04,
      metalness: 0.88,
      roughness: 0.14,
      side: THREE.BackSide
    });

    const fasciaColors = ['#2563eb', '#dc2626', '#f59e0b'];
    for (let t = 0; t < tiers; t++) {
      const innerR = R + 5.2 + t * 9.5;
      const outerR = innerR + 9.4;
      const baseY = 1.4 + t * 8.2;
      const height = 7.8;

      const tier = new THREE.Mesh(new THREE.CylinderGeometry(outerR, innerR, height, 72, 1, true), seatMat);
      tier.position.y = baseY + height / 2;
      this.group.add(tier);

      // Glowing LED fascia ribbon between tiers
      const fascia = new THREE.Mesh(
        new THREE.TorusGeometry(innerR - 0.08, 0.44, 6, 84),
        new THREE.MeshStandardMaterial({
          color: fasciaColors[t % fasciaColors.length],
          emissive: fasciaColors[t % fasciaColors.length],
          emissiveIntensity: timeOfDay === 'night' ? 0.55 : 0.12
        })
      );
      fascia.rotation.x = Math.PI / 2;
      fascia.position.y = baseY + 0.22;
      this.group.add(fascia);

      // Glass corporate hospitality boxes band on mid-tier!
      if (t === 1) {
        const suites = new THREE.Mesh(
          new THREE.CylinderGeometry(innerR + 0.6, innerR + 0.6, 2.2, 72, 1, true),
          glassMat
        );
        suites.position.y = baseY - 1.1;
        this.group.add(suites);
      }
    }

    // Cantilevered architectural stadium roof canopy
    const roofInner = R + 5.0 + tiers * 6.2;
    const roofOuter = roofInner + 16;
    const roofY = 4.4 + tiers * 8.6;
    const roof = new THREE.Mesh(
      new THREE.RingGeometry(roofInner, roofOuter, 72),
      new THREE.MeshStandardMaterial({
        color: '#e2e8f0',
        metalness: 0.42,
        roughness: 0.42,
        side: THREE.DoubleSide
      })
    );
    roof.rotation.x = Math.PI / 2;
    roof.position.y = roofY;
    this.group.add(roof);

    // Subtle interior roof flood strip ring
    const strip = new THREE.Mesh(
      new THREE.TorusGeometry(roofInner + 0.3, 0.26, 6, 72),
      new THREE.MeshBasicMaterial({ color: timeOfDay === 'night' ? '#fef9c3' : '#f8fafc' })
    );
    strip.rotation.x = Math.PI / 2;
    strip.position.y = roofY - 0.35;
    this.group.add(strip);

    // 24 Architectural Radial Roof Steel Support Trusses
    const trussMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.72, roughness: 0.38 });
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.7, roofOuter - roofInner + 0.8), trussMat);
      const midR = (roofInner + roofOuter) * 0.5;
      rib.position.set(Math.sin(a) * midR, roofY - 0.42, Math.cos(a) * midR);
      rib.rotation.y = a;
      this.group.add(rib);
    }

    // Two Shaded Pitch-Side Team Dugouts (home & away)
    [-1, 1].forEach((side) => {
      const dug = new THREE.Group();
      const ang = side * 1.18;
      dug.position.set(Math.sin(ang) * (R + 4.3), 0, Math.cos(ang) * (R + 4.3));
      dug.lookAt(0, 0, 0);
      const shell = new THREE.Mesh(new THREE.BoxGeometry(8.5, 2.6, 2.6), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.65 }));
      shell.position.y = 1.3;
      dug.add(shell);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.25, 3.3), glassMat);
      canopy.position.set(0, 2.7, 0.35);
      dug.add(canopy);
      const bench = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.5, 0.7), new THREE.MeshStandardMaterial({ color: side > 0 ? '#2563eb' : '#dc2626', roughness: 0.55 }));
      bench.position.set(0, 0.5, 0.75);
      dug.add(bench);
      this.group.add(dug);
    });

    // Subtle Boundary Pennant Flags around perimeter
    const flagMat = new THREE.MeshBasicMaterial({ color: '#ffb703', side: THREE.DoubleSide });
    const poleMatF = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.6 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.1;
      const fx = Math.sin(a) * (R + 3.85);
      const fz = Math.cos(a) * (R + 3.85);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), poleMatF);
      pole.position.set(fx, 1.3, fz);
      this.group.add(pole);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.52), flagMat);
      flag.position.set(fx + 0.45, 2.35, fz);
      flag.rotation.y = a;
      this.group.add(flag);
    }

    const backWall = new THREE.Mesh(
      new THREE.CylinderGeometry(roofOuter + 0.6, roofOuter + 0.6, roofY, 64, 1, true),
      concreteMat
    );
    backWall.position.y = roofY / 2;
    this.group.add(backWall);

    // Scaled dense crowd (LOD by graphics setting!)
    const mult = graphics === 'ultra' ? 1.35 : graphics === 'high' ? 1.0 : graphics === 'medium' ? 0.58 : 0.28;
    const count = Math.round((venue.style === 'world' ? 1700 : 1050) * venue.crowdDensity * mult);
    this._buildCrowdInstanced(R + 8.6, tiers * 3, count, 1.8);
  }

  _buildFloodlights(R, timeOfDay, count = 6, graphics = 'high') {
    const poleMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.72, roughness: 0.35 });
    const glow = timeOfDay === 'night' ? 3.8 : timeOfDay === 'dusk' ? 2.1 : 0.2;
    const lampMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#fef9c3',
      emissiveIntensity: glow
    });

    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.PI / count;
      const dist = R + 22;
      const pylon = new THREE.Group();
      pylon.position.set(Math.sin(a) * dist, 0, Math.cos(a) * dist);
      pylon.lookAt(0, 0, 0);

      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.25, 48, 10), poleMat);
      mast.position.y = 24;
      pylon.add(mast);

      const head = new THREE.Mesh(new THREE.BoxGeometry(10.5, 5.6, 1.4), poleMat);
      head.position.set(0, 48.2, 1.1);
      head.rotation.x = 0.28;
      pylon.add(head);

      const panel = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 4.7), lampMat);
      panel.position.set(0, 48.0, 1.86);
      panel.rotation.x = 0.28;
      pylon.add(panel);

      // Soft volumetric light cone beams in High / Ultra during Night / Dusk!
      if ((timeOfDay === 'night' || timeOfDay === 'dusk') && graphics !== 'low') {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(16, 48, 16, 1, true),
          new THREE.MeshBasicMaterial({
            color: timeOfDay === 'night' ? '#fef9c3' : '#fed7aa',
            transparent: true,
            opacity: timeOfDay === 'night' ? 0.045 : 0.028,
            side: THREE.DoubleSide,
            depthWrite: false
          })
        );
        cone.position.set(0, 32, 19);
        cone.rotation.x = -0.82;
        pylon.add(cone);
      }

      this.lightsGroup.add(pylon);
    }
  }

  _addTrees(dist, count) {
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.92 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#1b5e20', roughness: 0.88 });
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + 0.12;
      if (Math.abs(Math.sin(a)) < 0.15) continue;
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 4.5, 8), trunkMat);
      trunk.position.y = 2.25;
      g.add(trunk);
      const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2 + (i % 3) * 0.7, 1), leafMat);
      canopy.position.y = 6.2;
      g.add(canopy);
      g.position.set(Math.sin(a) * (dist + (i % 2) * 3), 0, Math.cos(a) * (dist + (i % 2) * 3));
      this.group.add(g);
    }
  }

  _buildCrowdInstanced(startR, rows, count, yStart) {
    if (count <= 0) return;
    // 3-part individual 3D spectators (jersey torso + skin head + cheering waving arm!) in only 3 GPU draw calls
    const torsoGeo = new THREE.CylinderGeometry(0.24, 0.30, 0.78, 6);
    const headGeo = new THREE.SphereGeometry(0.18, 6, 6);
    const armGeo = new THREE.BoxGeometry(0.14, 0.52, 0.14);

    const torsoMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
    const headMat = new THREE.MeshLambertMaterial({ color: '#d4a373' });
    const armMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });

    const torsos = new THREE.InstancedMesh(torsoGeo, torsoMat, count);
    const heads = new THREE.InstancedMesh(headGeo, headMat, count);
    const arms = new THREE.InstancedMesh(armGeo, armMat, count);

    const colors = [
      new THREE.Color('#ef4444'),
      new THREE.Color('#2563eb'),
      new THREE.Color('#f59e0b'),
      new THREE.Color('#10b981'),
      new THREE.Color('#e2e8f0'),
      new THREE.Color('#f97316'),
      new THREE.Color('#8b5cf6')
    ];
    const skins = [new THREE.Color('#d29a6c'), new THREE.Color('#b57c4f'), new THREE.Color('#e0b08a'), new THREE.Color('#8d5524')];

    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const row = i % rows;
      const angle = (i * 2.39996) % (Math.PI * 2);
      const rad = startR + row * 2.95 + (Math.random() - 0.5) * 0.8;
      const y = yStart + row * 2.6;
      const x = Math.sin(angle) * rad;
      const z = Math.cos(angle) * rad;
      dummy.position.set(x, y, z);
      dummy.lookAt(0, y, 0);
      dummy.rotation.x = 0; dummy.rotation.z = 0;
      const rotY = dummy.rotation.y;
      dummy.updateMatrix();
      torsos.setMatrixAt(i, dummy.matrix);
      torsos.setColorAt(i, colors[i % colors.length]);

      dummy.position.set(x, y + 0.58, z);
      dummy.updateMatrix();
      heads.setMatrixAt(i, dummy.matrix);
      heads.setColorAt(i, skins[i % skins.length]);

      dummy.position.set(x + Math.cos(rotY) * 0.28, y + 0.28, z - Math.sin(rotY) * 0.28);
      dummy.updateMatrix();
      arms.setMatrixAt(i, dummy.matrix);
      arms.setColorAt(i, colors[i % colors.length]);

      this.crowdBase.push({ x, y, z, rotY, phase: Math.random() * Math.PI * 2 });
    }
    [torsos, heads, arms].forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      this.group.add(m);
    });
    this.crowdMesh = torsos;
    this.crowdHeads = heads;
    this.crowdArms = arms;
  }

  triggerCrowdCheer(intensity = 1.0) {
    this.crowdExcitement = Math.min(2.2, Math.max(this.crowdExcitement, intensity));
  }

  spawnFireworks(center = new THREE.Vector3(0, 14, -18), bursts = 3) {
    const palette = ['#ffb703', '#ff3b30', '#38bdf8', '#10b981', '#f472b6', '#ffffff'];
    for (let b = 0; b < bursts; b++) {
      const origin = center.clone().add(
        new THREE.Vector3((Math.random() - 0.5) * 34, Math.random() * 10, (Math.random() - 0.5) * 28)
      );
      const col = palette[Math.floor(Math.random() * palette.length)];
      const mat = new THREE.MeshBasicMaterial({ color: col });
      for (let i = 0; i < 20; i++) {
        const mesh = new THREE.Mesh(this.particleGeo, mat);
        mesh.position.copy(origin);
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = 7 + Math.random() * 11;
        this.particleGroup.add(mesh);
        this.particles.push({
          mesh,
          vel: new THREE.Vector3(
            Math.sin(phi) * Math.cos(theta) * speed,
            Math.cos(phi) * speed + 4,
            Math.sin(phi) * Math.sin(theta) * speed
          ),
          life: 1.1 + Math.random() * 0.8
        });
      }
    }
  }

  spawnImpactBurst(center, quality = 'perfect', isLoft = false) {
    // Crisp bat-ball contact shock-ring + flying willow chalk / golden sparks!
    const col = quality === 'perfect' ? (isLoft ? '#ffb703' : '#fde047') : quality === 'good' ? '#38bdf8' : '#e2e8f0';
    const ringGeo = new THREE.RingGeometry(0.12, 0.24, 24);
    const ringMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.copy(center);
    ring.rotation.x = Math.PI * 0.15;
    this.particleGroup.add(ring);
    this.shockRings.push({ mesh: ring, life: 0.34, maxLife: 0.34 });

    const count = quality === 'perfect' ? (isLoft ? 20 : 14) : 8;
    const mat = new THREE.MeshBasicMaterial({ color: col });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.sparkGeo, mat);
      m.position.copy(center);
      const a = Math.random() * Math.PI * 2;
      const spd = (quality === 'perfect' ? 5.5 : 3.2) + Math.random() * 5.5;
      this.particleGroup.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(a) * spd, (Math.random() - 0.15) * 6.5, -Math.abs(Math.sin(a) * spd) - 2),
        life: 0.28 + Math.random() * 0.24
      });
    }
  }

  spawnTurfDust(pos, intensity = 0.7) {
    const mat = new THREE.MeshBasicMaterial({ color: '#cbb38a', transparent: true, opacity: 0.55 });
    const count = Math.max(3, Math.round(6 * intensity));
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.sparkGeo, mat);
      m.position.set(pos.x, 0.08, pos.z);
      const a = Math.random() * Math.PI * 2;
      const spd = 1.4 + Math.random() * 2.2 * intensity;
      this.particleGroup.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(a) * spd, 1.8 + Math.random() * 2.6 * intensity, Math.sin(a) * spd),
        life: 0.34 + Math.random() * 0.22
      });
    }
  }

  updateScoreboard(info) {
    this.scoreboard.update(info);
  }

  updateBallTrail(pos, active, colorHex = '#ffb703') {
    if (!active) {
      if (this.trailHistory.length > 0) {
        this.trailHistory = [];
        this.trailPoints.visible = false;
      }
      return;
    }
    this.trailPoints.visible = true;
    this.trailMat.color.set(colorHex);
    this.trailHistory.unshift(pos.clone());
    if (this.trailHistory.length > 28) this.trailHistory.pop();
    const arr = this.trailGeo.attributes.position.array;
    for (let i = 0; i < 28; i++) {
      const p = this.trailHistory[Math.min(i, this.trailHistory.length - 1)];
      arr[i * 3] = p.x;
      arr[i * 3 + 1] = p.y;
      arr[i * 3 + 2] = p.z;
    }
    this.trailGeo.attributes.position.needsUpdate = true;
  }

  update(dt, elapsed) {
    if (this.crowdMesh && this.crowdBase.length) {
      const excite = this.crowdExcitement;
      if (excite > 0.02 || Math.floor(elapsed * 20) % 2 === 0) {
        const amp = 0.05 + excite * 0.58;
        const speed = 3.4 + excite * 6.6;
        const dummy = new THREE.Object3D();
        dummy.rotation.order = 'YXZ';
        const step = excite > 0.1 ? 1 : 4;
        for (let i = 0; i < this.crowdBase.length; i += step) {
          const b = this.crowdBase[i];
          const bounce = Math.abs(Math.sin(elapsed * speed + b.phase)) * amp;
          dummy.position.set(b.x, b.y + bounce, b.z);
          dummy.rotation.set(0, b.rotY, 0);
          dummy.updateMatrix();
          this.crowdMesh.setMatrixAt(i, dummy.matrix);

          if (this.crowdHeads) {
            dummy.position.set(b.x, b.y + 0.58 + bounce, b.z);
            dummy.updateMatrix();
            this.crowdHeads.setMatrixAt(i, dummy.matrix);
          }
          if (this.crowdArms) {
            const wave = Math.sin(elapsed * (speed + 2.5) + b.phase) * (0.2 + excite * 0.65);
            dummy.position.set(
              b.x + Math.cos(b.rotY) * 0.28,
              b.y + 0.28 + bounce + Math.max(0, excite * 0.36),
              b.z - Math.sin(b.rotY) * 0.28
            );
            dummy.rotation.set(wave, b.rotY, 0);
            dummy.updateMatrix();
            this.crowdArms.setMatrixAt(i, dummy.matrix);
          }
        }
        this.crowdMesh.instanceMatrix.needsUpdate = true;
        if (this.crowdHeads) this.crowdHeads.instanceMatrix.needsUpdate = true;
        if (this.crowdArms) this.crowdArms.instanceMatrix.needsUpdate = true;
      }
      this.crowdExcitement = Math.max(0, this.crowdExcitement - dt * 0.50);
    }

    for (let i = this.shockRings.length - 1; i >= 0; i--) {
      const r = this.shockRings[i];
      r.life -= dt;
      const t = 1 - Math.max(0, r.life / r.maxLife);
      r.mesh.scale.setScalar(1 + t * 4.5);
      r.mesh.material.opacity = Math.max(0, (1 - t) * 0.9);
      if (r.life <= 0) {
        this.particleGroup.remove(r.mesh);
        r.mesh.geometry.dispose();
        r.mesh.material.dispose();
        this.shockRings.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vel.y -= 9.8 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const s = Math.max(0.01, p.life);
      p.mesh.scale.setScalar(s);
      if (p.life <= 0) {
        this.particleGroup.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }
  }
}
