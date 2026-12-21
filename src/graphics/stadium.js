// Stadium builder supporting 5 distinct venues, Day/Dusk/Night lighting, animated crowd, jumbotron, and fireworks

import * as THREE from 'three';
import {
  createOutfieldTexture,
  createPitchTexture,
  createAdBoardTexture,
  createScoreboardScreen,
  createSkyTexture
} from './textures.js';
import { VENUES } from '../data/constants.js';

export class StadiumBuilder {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.lightsGroup = new THREE.Group();
    this.scene.add(this.lightsGroup);

    this.crowdMesh = null;
    this.crowdBase = [];
    this.crowdExcitement = 0;

    this.scoreboard = createScoreboardScreen();
    this.currentVenue = null;
    this.currentTime = 'night';

    // Fireworks particle system
    this.particles = [];
    this.particleGeo = new THREE.SphereGeometry(0.28, 6, 6);
    this.particleGroup = new THREE.Group();
    this.scene.add(this.particleGroup);

    // Ball trail points
    this.trailPositions = new Float32Array(26 * 3);
    this.trailGeo = new THREE.BufferGeometry();
    this.trailGeo.setAttribute('position', new THREE.BufferAttribute(this.trailPositions, 3));
    this.trailMat = new THREE.PointsMaterial({
      color: '#ffb703',
      size: 0.34,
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

    // Clear previous meshes
    while (this.group.children.length) {
      this.group.remove(this.group.children[0]);
    }
    while (this.lightsGroup.children.length) {
      this.lightsGroup.remove(this.lightsGroup.children[0]);
    }
    this.crowdMesh = null;
    this.crowdBase = [];

    const R = venue.boundaryRadius;

    // Sky dome
    const skyTex = createSkyTexture(timeOfDay);
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(240, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    this.group.add(skyDome);

    // Lighting setup
    this._setupLighting(timeOfDay, R, graphics);

    // Outer ground base
    const outerGround = new THREE.Mesh(
      new THREE.CircleGeometry(210, 48),
      new THREE.MeshStandardMaterial({
        color: timeOfDay === 'night' ? '#0c2614' : '#2e5d27',
        roughness: 0.95
      })
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.04;
    outerGround.receiveShadow = true;
    this.group.add(outerGround);

    // Mown cricket outfield
    const outfieldTex = createOutfieldTexture(venue.grassColor1, venue.grassColor2);
    const outfield = new THREE.Mesh(
      new THREE.CircleGeometry(R + 4.2, 64),
      new THREE.MeshStandardMaterial({
        map: outfieldTex,
        roughness: 0.88,
        metalness: 0.02
      })
    );
    outfield.rotation.x = -Math.PI / 2;
    outfield.receiveShadow = true;
    this.group.add(outfield);

    // 30-yard inner fielding circle (white dashed ring)
    const innerCircleR = Math.min(27.4, R * 0.5);
    const dotCount = 36;
    const dotMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.72 });
    const dotGeo = new THREE.PlaneGeometry(0.32, 1.35);
    for (let i = 0; i < dotCount; i++) {
      const a = (i / dotCount) * Math.PI * 2;
      const d = new THREE.Mesh(dotGeo, dotMat);
      d.rotation.x = -Math.PI / 2;
      d.rotation.z = -a;
      d.position.set(Math.sin(a) * innerCircleR, 0.025, Math.cos(a) * innerCircleR);
      this.group.add(d);
    }

    // Central 22-yard cricket pitch
    const pitchTex = createPitchTexture();
    const pitch = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 22.8),
      new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.92 })
    );
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.y = 0.015;
    pitch.receiveShadow = true;
    this.group.add(pitch);

    // Boundary rope (chunky padded Toblerone rope!)
    const rope = new THREE.Mesh(
      new THREE.TorusGeometry(R, 0.24, 10, 96),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 })
    );
    rope.rotation.x = Math.PI / 2;
    rope.position.y = 0.22;
    this.group.add(rope);

    // Alternating red/amber boundary cushions every 15 degrees
    const cushionMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.55 });
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const c = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.44, 0.42), cushionMat);
      c.position.set(Math.sin(a) * (R + 0.15), 0.22, Math.cos(a) * (R + 0.15));
      c.rotation.y = a;
      this.group.add(c);
    }

    // Advertising perimeter boards
    const adTex = createAdBoardTexture();
    const adWall = new THREE.Mesh(
      new THREE.CylinderGeometry(R + 3.6, R + 3.6, 1.45, 72, 1, true),
      new THREE.MeshStandardMaterial({ map: adTex, side: THREE.BackSide, roughness: 0.65 })
    );
    adWall.position.y = 0.72;
    this.group.add(adWall);

    // Sight screens behind both bowler & batsman ends
    const screenMat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      emissive: '#ffffff',
      emissiveIntensity: timeOfDay === 'night' ? 0.18 : 0.04,
      roughness: 0.5
    });
    [-1, 1].forEach((sign) => {
      const screen = new THREE.Mesh(new THREE.BoxGeometry(11.5, 4.8, 0.35), screenMat);
      screen.position.set(0, 2.4, sign * (R + 4.4));
      this.group.add(screen);
    });

    // Venue-specific architecture
    if (venue.style === 'street') {
      this._buildStreetGround(R);
    } else if (venue.style === 'club') {
      this._buildClubGround(R);
    } else {
      this._buildStadiumBowl(R, venue, timeOfDay, graphics);
    }

    // Big Jumbotron scoreboard
    const jumbotronGroup = new THREE.Group();
    const jtAngle = 0.58; // visible from batting camera looking -Z (front-right)
    jumbotronGroup.position.set(Math.sin(jtAngle) * (R + 9), 15, -Math.cos(jtAngle) * (R + 9));
    jumbotronGroup.lookAt(0, 6, 10);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(18, 9.6, 1.2),
      new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.6, roughness: 0.4 })
    );
    jumbotronGroup.add(frame);

    const screenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(16.8, 8.4),
      new THREE.MeshBasicMaterial({ map: this.scoreboard.texture })
    );
    screenMesh.position.z = 0.65;
    jumbotronGroup.add(screenMesh);

    const poleL = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.55, 16, 8),
      new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.7 })
    );
    poleL.position.set(-5.5, -10, -0.3);
    jumbotronGroup.add(poleL);
    const poleR = poleL.clone();
    poleR.position.x = 5.5;
    jumbotronGroup.add(poleR);

    this.group.add(jumbotronGroup);

    // Floodlight towers (club/state/national/world)
    if (venue.style !== 'street') {
      this._buildFloodlights(R, timeOfDay, venue.style === 'world' ? 6 : 4);
    }
  }

  _setupLighting(timeOfDay, R, graphics) {
    let fogColor = '#cbd5e1';
    let hemiSky = '#93c5fd';
    let hemiGround = '#14532d';
    let hemiInt = 0.75;
    let dirColor = '#fffbeb';
    let dirInt = 1.65;
    let dirPos = [38, 65, 28];

    if (timeOfDay === 'dusk') {
      fogColor = '#7c2d12';
      hemiSky = '#fb923c';
      hemiGround = '#1c1917';
      hemiInt = 0.62;
      dirColor = '#fed7aa';
      dirInt = 1.45;
      dirPos = [-52, 26, -32];
    } else if (timeOfDay === 'night') {
      fogColor = '#0b1324';
      hemiSky = '#38bdf8';
      hemiGround = '#052e16';
      hemiInt = 0.55;
      dirColor = '#e0f2fe';
      dirInt = 1.35;
      dirPos = [25, 62, 35];
    }

    this.scene.fog = new THREE.Fog(fogColor, R * 1.45, R * 4.4);
    this.scene.background = new THREE.Color(fogColor);

    const hemi = new THREE.HemisphereLight(hemiSky, hemiGround, hemiInt);
    this.lightsGroup.add(hemi);

    const dir = new THREE.DirectionalLight(dirColor, dirInt);
    dir.position.set(dirPos[0], dirPos[1], dirPos[2]);
    if (graphics !== 'low') {
      dir.castShadow = true;
      const mapSize = graphics === 'high' ? 1024 : 512;
      dir.shadow.mapSize.set(mapSize, mapSize);
      dir.shadow.camera.near = 10;
      dir.shadow.camera.far = 180;
      const d = R * 0.72;
      dir.shadow.camera.left = -d;
      dir.shadow.camera.right = d;
      dir.shadow.camera.top = d;
      dir.shadow.camera.bottom = -d;
      dir.shadow.bias = -0.0005;
    }
    this.lightsGroup.add(dir);

    if (timeOfDay === 'night' || timeOfDay === 'dusk') {
      const fill = new THREE.DirectionalLight('#bae6fd', 0.48);
      fill.position.set(-40, 45, -35);
      this.lightsGroup.add(fill);
    }
  }

  _buildStreetGround(R) {
    // Cozy gully neighborhood houses, walls, corrugated roofs, trees!
    const houseColors = ['#e07a5f', '#f2cc8f', '#81b29a', '#d4a373', '#cbd5e1', '#f4a261'];
    const roofMat = new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.8 });
    const count = 20;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      if (Math.abs(Math.sin(a)) < 0.16) continue; // sight screen gaps
      const dist = R + 12 + (i % 3) * 3;
      const w = 9 + (i % 4) * 2.5;
      const h = 7 + (i % 3) * 5;
      const d = 8;
      const mat = new THREE.MeshStandardMaterial({ color: houseColors[i % houseColors.length], roughness: 0.85 });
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

      // Warm lit windows
      const winMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
      for (let wi = -1; wi <= 1; wi += 2) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.5), winMat);
        win.position.set(
          Math.sin(a) * (dist - d / 2 - 0.12) + Math.cos(a) * wi * 2.2,
          h * 0.55,
          Math.cos(a) * (dist - d / 2 - 0.12) - Math.sin(a) * wi * 2.2
        );
        win.lookAt(0, h * 0.55, 0);
        this.group.add(win);
      }
    }

    // Lush trees around gully corners
    this._addTrees(R + 8, 12);
    // Small cheering neighborhood spectators standing near boundary
    this._buildCrowdInstanced(R + 5.2, 1, 220, 0.9);
  }

  _buildClubGround(R) {
    // Low single-tier wooden pavilion & grass embankments
    const standMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.7 });
    const roofMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.6 });
    const pavilion = new THREE.Group();
    pavilion.position.set(-(R + 10), 0, -10);
    pavilion.lookAt(0, 0, 0);
    const body = new THREE.Mesh(new THREE.BoxGeometry(26, 7.5, 10), standMat);
    body.position.y = 3.75;
    pavilion.add(body);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(29, 1.2, 13), roofMat);
    roof.position.y = 8.1;
    pavilion.add(roof);
    this.group.add(pavilion);

    // Grassy bank stand ring
    const bank = new THREE.Mesh(
      new THREE.CylinderGeometry(R + 14, R + 5.2, 4.5, 56, 1, true),
      new THREE.MeshStandardMaterial({ color: '#1f5e2c', side: THREE.BackSide, roughness: 0.95 })
    );
    bank.position.y = 2.2;
    this.group.add(bank);

    this._addTrees(R + 15, 22);
    this._buildCrowdInstanced(R + 8.5, 2, 450, 1.2);
  }

  _buildStadiumBowl(R, venue, timeOfDay, graphics) {
    const tiers = venue.tierCount || 2;
    const concreteMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.85, side: THREE.DoubleSide });
    const seatColors = ['#1d4ed8', '#dc2626', '#0ea5e9', '#f59e0b'];
    const seatMat = new THREE.MeshStandardMaterial({
      color: venue.style === 'world' ? '#0f172a' : '#1e293b',
      roughness: 0.75,
      side: THREE.BackSide
    });

    for (let t = 0; t < tiers; t++) {
      const innerR = R + 5.5 + t * 9.5;
      const outerR = innerR + 9.2;
      const baseY = 1.4 + t * 7.8;
      const height = 7.4;

      const tierGeo = new THREE.CylinderGeometry(outerR, innerR, height, 64, 1, true);
      const tier = new THREE.Mesh(tierGeo, seatMat);
      tier.position.y = baseY + height / 2;
      this.group.add(tier);

      // Colored fascia ribbon separating tiers
      const fascia = new THREE.Mesh(
        new THREE.TorusGeometry(innerR - 0.1, 0.45, 6, 72),
        new THREE.MeshStandardMaterial({
          color: seatColors[t % seatColors.length],
          emissive: seatColors[t % seatColors.length],
          emissiveIntensity: timeOfDay === 'night' ? 0.42 : 0.08
        })
      );
      fascia.rotation.x = Math.PI / 2;
      fascia.position.y = baseY + 0.2;
      this.group.add(fascia);
    }

    // Stadium roof canopy ring for National & World bowls
    const roofInner = R + 5.5 + tiers * 6.4;
    const roofOuter = roofInner + 14;
    const roofY = 4 + tiers * 8.2;
    const roofGeo = new THREE.RingGeometry(roofInner, roofOuter, 64);
    const roof = new THREE.Mesh(
      roofGeo,
      new THREE.MeshStandardMaterial({
        color: '#e2e8f0',
        metalness: 0.35,
        roughness: 0.5,
        side: THREE.DoubleSide
      })
    );
    roof.rotation.x = Math.PI / 2;
    roof.position.y = roofY;
    this.group.add(roof);

    // Outer backing facade wall
    const backWall = new THREE.Mesh(
      new THREE.CylinderGeometry(roofOuter + 0.5, roofOuter + 0.5, roofY, 64, 1, true),
      concreteMat
    );
    backWall.position.y = roofY / 2;
    this.group.add(backWall);

    // Animated InstancedMesh Crowd!
    const densityMult = graphics === 'low' ? 0.35 : graphics === 'medium' ? 0.65 : 1.0;
    const count = Math.round((venue.style === 'world' ? 1600 : 1000) * venue.crowdDensity * densityMult);
    this._buildCrowdInstanced(R + 8.5, tiers * 3, count, 1.8);
  }

  _buildFloodlights(R, timeOfDay, count = 4) {
    const poleMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.65, roughness: 0.4 });
    const glow = timeOfDay === 'night' ? 3.2 : timeOfDay === 'dusk' ? 1.8 : 0.2;
    const lampMat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      emissive: '#fef9c3',
      emissiveIntensity: glow
    });

    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.PI / count;
      const dist = R + 22;
      const pylon = new THREE.Group();
      pylon.position.set(Math.sin(a) * dist, 0, Math.cos(a) * dist);
      pylon.lookAt(0, 0, 0);

      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.15, 46, 8), poleMat);
      mast.position.y = 23;
      pylon.add(mast);

      const head = new THREE.Mesh(new THREE.BoxGeometry(9.5, 5.2, 1.2), poleMat);
      head.position.set(0, 46.5, 0.8);
      head.rotation.x = 0.28;
      pylon.add(head);

      const panel = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 4.3), lampMat);
      panel.position.set(0, 46.3, 1.5);
      panel.rotation.x = 0.28;
      pylon.add(panel);

      // Subtle glowing halo sprite when lit
      if (timeOfDay === 'night' || timeOfDay === 'dusk') {
        const halo = new THREE.Mesh(
          new THREE.CircleGeometry(7.2, 16),
          new THREE.MeshBasicMaterial({
            color: '#fef08a',
            transparent: true,
            opacity: timeOfDay === 'night' ? 0.16 : 0.08,
            depthWrite: false
          })
        );
        halo.position.set(0, 46.3, 1.8);
        pylon.add(halo);
      }

      this.lightsGroup.add(pylon);
    }
  }

  _addTrees(dist, count) {
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.85 });
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + 0.12;
      if (Math.abs(Math.sin(a)) < 0.15) continue;
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 4.5, 6), trunkMat);
      trunk.position.y = 2.25;
      g.add(trunk);
      const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2 + (i % 3) * 0.7, 0), leafMat);
      canopy.position.y = 6.2;
      g.add(canopy);
      g.position.set(Math.sin(a) * (dist + (i % 2) * 3), 0, Math.cos(a) * (dist + (i % 2) * 3));
      this.group.add(g);
    }
  }

  _buildCrowdInstanced(startR, rows, count, yStart) {
    if (count <= 0) return;
    const geo = new THREE.BoxGeometry(0.75, 1.35, 0.55);
    const mat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    const colors = [
      new THREE.Color('#ef4444'),
      new THREE.Color('#3b82f6'),
      new THREE.Color('#fbbf24'),
      new THREE.Color('#10b981'),
      new THREE.Color('#f8fafc'),
      new THREE.Color('#f97316'),
      new THREE.Color('#a855f7')
    ];

    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const row = i % rows;
      const angle = (i * 2.39996) % (Math.PI * 2); // golden-angle even distribution
      const rad = startR + row * 2.9 + (Math.random() - 0.5) * 0.8;
      const y = yStart + row * 2.5;
      dummy.position.set(Math.sin(angle) * rad, y, Math.cos(angle) * rad);
      dummy.lookAt(0, y, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      inst.setColorAt(i, colors[i % colors.length]);
      this.crowdBase.push({ x: dummy.position.x, y, z: dummy.position.z, rotY: dummy.rotation.y, phase: Math.random() * Math.PI * 2 });
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    this.group.add(inst);
    this.crowdMesh = inst;
  }

  triggerCrowdCheer(intensity = 1.0) {
    this.crowdExcitement = Math.min(2.0, Math.max(this.crowdExcitement, intensity));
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
    if (this.trailHistory.length > 26) this.trailHistory.pop();
    const arr = this.trailGeo.attributes.position.array;
    for (let i = 0; i < 26; i++) {
      const p = this.trailHistory[Math.min(i, this.trailHistory.length - 1)];
      arr[i * 3] = p.x;
      arr[i * 3 + 1] = p.y;
      arr[i * 3 + 2] = p.z;
    }
    this.trailGeo.attributes.position.needsUpdate = true;
  }

  update(dt, elapsed) {
    // Animate crowd bouncing on excitement!
    if (this.crowdMesh && this.crowdBase.length) {
      const excite = this.crowdExcitement;
      if (excite > 0.02 || Math.floor(elapsed * 20) % 2 === 0) {
        const amp = 0.06 + excite * 0.55;
        const speed = 3.2 + excite * 6.5;
        const dummy = new THREE.Object3D();
        const step = excite > 0.1 ? 1 : 4;
        for (let i = 0; i < this.crowdBase.length; i += step) {
          const b = this.crowdBase[i];
          const bounce = Math.abs(Math.sin(elapsed * speed + b.phase)) * amp;
          dummy.position.set(b.x, b.y + bounce, b.z);
          dummy.rotation.set(0, b.rotY, 0);
          dummy.updateMatrix();
          this.crowdMesh.setMatrixAt(i, dummy.matrix);
        }
        this.crowdMesh.instanceMatrix.needsUpdate = true;
      }
      this.crowdExcitement = Math.max(0, this.crowdExcitement - dt * 0.52);
    }

    // Fireworks update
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
