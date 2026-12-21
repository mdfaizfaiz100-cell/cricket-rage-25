// Live Broadcast Gameplay HUD: Scoreboard, Timing Meter, Bowling Controls, Shot Wheel, Radar & Touch Controls

import { SHOT_TYPES } from '../data/constants.js';
import { persistSave } from '../data/storage.js';

export class HudUI {
  constructor(rootEl, bannerEl, app) {
    this.root = rootEl;
    this.bannerEl = bannerEl;
    this.app = app;
    this.visible = false;
    this.bannerTimeout = null;
    this.radarCtx = null;
    this.lastRenderKey = '';
    this.lastSbKey = '';
    this.lastCommentary = '';
  }

  show() {
    this.visible = true;
    this.root.classList.remove('hidden');
    this.lastRenderKey = '';
    this.lastSbKey = '';
    this.lastCommentary = '';
    this._buildShell();
  }

  hide() {
    this.visible = false;
    this.root.classList.add('hidden');
    this.bannerEl.classList.add('hidden');
  }

  showBanner(text, kind = 'info') {
    if (!text) return;
    this.bannerEl.textContent = text;
    this.bannerEl.className = `impact-banner ${kind === 'rage' ? 'rage' : kind === 'warn' ? 'warn' : ''}`;
    clearTimeout(this.bannerTimeout);
    this.bannerTimeout = setTimeout(() => {
      this.bannerEl.classList.add('hidden');
    }, 1800);
  }

  _buildShell() {
    this.root.innerHTML = `
      <div class="hud-top">
        <div class="scoreboard" id="hud-sb"></div>
        <div class="hud-top-right">
          <div class="hud-mini-btns">
            <span class="replay-bug hidden" id="hud-replay-bug">● REPLAY</span>
            <button class="icon-btn" id="hud-cam" title="Switch Batting Camera">🎥 CAM</button>
            <button class="icon-btn" id="hud-pause">⏸</button>
          </div>
          <div class="radar-wrap">
            <canvas id="radar-canvas" width="120" height="120"></canvas>
          </div>
        </div>
      </div>

      <div class="timing-widget hidden" id="hud-timing-wrap">
        <div class="timing-label" id="hud-timing-label">TIMING</div>
        <div class="timing-track">
          <div class="timing-needle" id="hud-timing-needle" style="bottom:0%"></div>
        </div>
      </div>

      <div class="hud-bottom">
        <div class="commentary-bar" id="hud-commentary">Welcome to Cricket Rage 25!</div>
        <div class="controls-strip" id="hud-controls"></div>
      </div>

      <div class="modal-overlay hidden" id="hud-pause-modal">
        <div class="panel-card narrow" style="text-align:center">
          <div class="panel-header">
            <h2>Match Paused</h2>
            <button class="close-btn" id="pause-resume-x">✕</button>
          </div>
          <div style="display:flex; flex-direction:column; gap:10px">
            <button class="btn-primary" id="pause-resume">Resume Match</button>
            <button class="btn-secondary" id="pause-menu">Quit to Main Menu</button>
          </div>
        </div>
      </div>
    `;

    this.radarCtx = this.root.querySelector('#radar-canvas').getContext('2d');
    this.root.querySelector('#hud-pause').onclick = () => this.app.engine.togglePause();
    this.root.querySelector('#hud-cam').onclick = () => {
      const preset = this.app.cameraCtrl.toggleBattingView();
      this.showBanner(preset === 'closeup' ? 'CLOSE-UP CAMERA' : 'BROADCAST CAMERA', 'info');
    };
    this.root.querySelector('#pause-resume').onclick = () => this.app.engine.togglePause();
    this.root.querySelector('#pause-resume-x').onclick = () => this.app.engine.togglePause();
    this.root.querySelector('#pause-menu').onclick = () => this.app.returnToMenu();
  }

  update(h) {
    if (!this.visible || !h) return;

    // Pause modal visibility
    const pm = this.root.querySelector('#hud-pause-modal');
    if (pm) pm.classList.toggle('hidden', h.state !== 'PAUSED');

    // Replay TV bug badge
    const rb = this.root.querySelector('#hud-replay-bug');
    if (rb) rb.classList.toggle('hidden', !h.isReplaying);

    // Scoreboard HTML (only rebuild when values actually change — zero DOM thrash!)
    const sb = this.root.querySelector('#hud-sb');
    const sbKey = `${h.runs}|${h.wickets}|${h.overs}|${h.freeHit}|${h.thisOver.join(',')}|${h.striker?.name}|${h.striker?.runs}|${h.striker?.balls}|${h.nonStriker?.name}|${h.nonStriker?.runs}|${h.bowler?.name}|${h.bowler?.wickets}|${h.bowler?.runs}|${h.targetsHit}|${h.target}|${h.difficultyTag}`;
    if (sb && sbKey !== this.lastSbKey) {
      this.lastSbKey = sbKey;
      const targetStr = h.isTargetMode
        ? `TARGETS: ${h.targetsHit}/${h.targetGoal}`
        : h.isWicketMode
        ? `WKTS: ${h.wickets}/${h.targetGoal}`
        : h.target !== null
        ? `NEED ${Math.max(0, h.target - h.runs)} OFF ${h.ballsLeft}`
        : `CRR: ${h.crr}`;

      sb.innerHTML = `
        <div class="sb-team-bar" style="background:${h.battingColor}"></div>
        <div class="sb-main">
          <div class="sb-score-line">
            <span class="sb-team">${h.battingShort} <small style="color:var(--muted);font-size:12px">vs ${h.bowlingShort} · ${h.difficultyTag || 'AMATEUR'}</small></span>
            <span class="sb-score">${h.runs}/${h.wickets}</span>
            <span class="sb-overs">(${h.overs})</span>
          </div>
          <div class="this-over">
            ${h.thisOver.map((b) => {
              const cls = b === '6' ? 'six' : b === '4' ? 'four' : b === 'W' ? 'wicket' : (b === 'Wd' || b === 'Nb') ? 'extra' : '';
              return `<span class="ball-dot ${cls}">${b}</span>`;
            }).join('')}
          </div>
        </div>
        <div class="sb-details">
          ${h.freeHit ? `<span class="sb-freehit">FREE HIT!</span>` : ''}
          <strong>${h.striker?.name || 'Bat'}* ${h.striker?.runs ?? 0} (${h.striker?.balls ?? 0}) · ${h.nonStriker?.name || ''} ${h.nonStriker?.runs ?? 0} (${h.nonStriker?.balls ?? 0})</strong>
          <span class="sb-sub">${targetStr}${h.rrr ? ` · RRR ${h.rrr}` : ''}</span>
          <span style="color:var(--muted)">🎯 ${h.bowler?.name || 'Bowl'} ${h.bowler?.wickets ?? 0}-${h.bowler?.runs ?? 0}</span>
        </div>
      `;
    }

    // Commentary
    if (h.commentary !== this.lastCommentary) {
      this.lastCommentary = h.commentary;
      const cm = this.root.querySelector('#hud-commentary');
      if (cm) cm.textContent = h.commentary || '';
    }

    // Timing / Bowling Gauge
    const tw = this.root.querySelector('#hud-timing-wrap');
    const tn = this.root.querySelector('#hud-timing-needle');
    const tl = this.root.querySelector('#hud-timing-label');
    if (tw && tn && tl) {
      if (h.state === 'BOWLING_METER') {
        tw.classList.remove('hidden');
        tl.textContent = 'POWER';
        tn.style.bottom = `${Math.round(h.bowlMeterVal * 95)}%`;
      } else if (h.timingGauge !== null) {
        tw.classList.remove('hidden');
        tw.classList.toggle('sweet-spot', !!h.timingInSweetSpot);
        tl.textContent = h.timingInSweetSpot ? 'HIT!' : 'TIMING';
        tn.style.bottom = `${Math.round(h.timingGauge * 95)}%`;
      } else {
        tw.classList.remove('sweet-spot');
        tw.classList.add('hidden');
      }
    }

    // Bottom Controls (rebuild only when role/state/shot/variation changes to keep buttons clickable!)
    const key = `${h.state}|${h.userIsBatting}|${h.shotType}|${h.loft}|${h.selectedVariation}|${h.bowlerType}|${h.fieldPreset}|${h.mode}|${h.runningActive}|${h.battingAssist}`;
    if (key !== this.lastRenderKey) {
      this.lastRenderKey = key;
      this._renderControls(h);
    }

    // Draw live Field Radar + Wagon Wheel
    this._drawRadar(h);
  }

  _renderControls(h) {
    const el = this.root.querySelector('#hud-controls');
    if (!el) return;

    if (h.userIsBatting) {
      const practiceSwitcher = h.mode === 'practice'
        ? `<select id="prac-bowler" class="shot-btn" style="text-transform:uppercase">
            ${['fast', 'medium', 'offspin', 'legspin', 'random'].map((b) => `<option value="${b}" ${h.bowlerType === b ? 'selected' : ''}>${b}</option>`).join('')}
          </select>`
        : '';

      el.innerHTML = `
        <div class="control-group">
          <div class="move-pad">
            <button class="pad-btn" id="mv-left">◀</button>
            <button class="pad-btn" id="mv-right">▶</button>
          </div>
          ${practiceSwitcher}
          ${SHOT_TYPES.map((s) => `
            <button class="shot-btn ${h.shotType === s.id ? 'active' : ''}" data-shot="${s.id}">${s.label}</button>
          `).join('')}
          <button class="shot-btn ${h.loft ? 'loft-on' : ''}" id="btn-loft">🚀 ${h.loft ? 'LOFT ON' : 'GROUND'}</button>
          <button class="shot-btn ${h.battingAssist === 'easy' ? 'active' : ''}" id="btn-assist" title="Toggle Easy / Pro batting timing">${h.battingAssist === 'easy' ? 'EASY BAT' : 'PRO BAT'}</button>
        </div>
        <div class="control-group">
          ${h.state === 'BALL_IN_PLAY' ? `
            <button class="shot-btn" id="btn-run" style="background:var(--emerald);color:#04100a">RUN +1</button>
            <button class="shot-btn" id="btn-cancel" style="background:var(--rage)">BACK</button>
          ` : ''}
          <button class="action-circle" id="btn-big-action">${h.state === 'BALL_IN_PLAY' ? 'RUN' : 'SWING'}</button>
        </div>
      `;

      const left = el.querySelector('#mv-left');
      const right = el.querySelector('#mv-right');
      const bindHold = (btn, dir) => {
        if (!btn) return;
        const start = () => this.app.input.setVirtualMove(dir, 0);
        const end = () => this.app.input.setVirtualMove(0, 0);
        btn.onpointerdown = start;
        btn.onpointerup = end;
        btn.onpointerleave = end;
        btn.onpointercancel = end;
      };
      bindHold(left, -1);
      bindHold(right, 1);

      const pb = el.querySelector('#prac-bowler');
      if (pb) pb.onchange = (e) => this.app.engine.setPracticeOptions(e.target.value, 'auto');

      el.querySelectorAll('[data-shot]').forEach((b) => {
        b.onclick = () => this.app.engine.setShotPreset(b.dataset.shot);
      });
      el.querySelector('#btn-loft').onclick = () => {
        this.app.input.loft = !this.app.input.loft;
        this.lastRenderKey = '';
      };
      el.querySelector('#btn-assist').onclick = () => {
        const cur = this.app.save.settings.battingAssist || 'easy';
        this.app.save.settings.battingAssist = cur === 'easy' ? 'pro' : 'easy';
        this.showBanner(this.app.save.settings.battingAssist === 'easy' ? 'EASY BATTING ON' : 'PRO TIMING ON', 'info');
        persistSave(this.app.save);
        this.lastRenderKey = '';
      };
      const rb = el.querySelector('#btn-run');
      if (rb) rb.onclick = () => this.app.engine.requestRun('run');
      const cb = el.querySelector('#btn-cancel');
      if (cb) cb.onclick = () => this.app.engine.requestRun('cancel');
      el.querySelector('#btn-big-action').onclick = () => this.app.engine.triggerAction();
    } else {
      // Bowling Controls!
      el.innerHTML = `
        <div class="control-group">
          <div class="move-pad">
            <button class="pad-btn" id="bm-left">◀</button>
            <button class="pad-btn" id="bm-up">▲</button>
            <button class="pad-btn" id="bm-down">▼</button>
            <button class="pad-btn" id="bm-right">▶</button>
          </div>
          ${h.variationList.map((v) => `
            <button class="shot-btn ${h.selectedVariation === v.id ? 'active' : ''}" data-var="${v.id}">${v.label}</button>
          `).join('')}
          <select id="field-sel" class="shot-btn">
            ${['balanced', 'attacking', 'defensive', 'trap_off', 'trap_leg'].map((f) =>
              `<option value="${f}" ${h.fieldPreset === f ? 'selected' : ''}>Field: ${f.toUpperCase()}</option>`
            ).join('')}
          </select>
        </div>
        <div class="control-group">
          <button class="action-circle" id="btn-big-action">${h.state === 'BOWLING_METER' ? 'RELEASE' : 'BOWL'}</button>
        </div>
      `;

      const bindMove = (id, mx, mz) => {
        const b = el.querySelector(id);
        if (!b) return;
        b.onpointerdown = () => this.app.input.setVirtualMove(mx, mz);
        b.onpointerup = () => this.app.input.setVirtualMove(0, 0);
        b.onpointerleave = () => this.app.input.setVirtualMove(0, 0);
      };
      bindMove('#bm-left', -1, 0);
      bindMove('#bm-right', 1, 0);
      bindMove('#bm-up', 0, -1);
      bindMove('#bm-down', 0, 1);

      el.querySelectorAll('[data-var]').forEach((b) => {
        b.onclick = () => this.app.engine.setBowlingVariation(b.dataset.var);
      });
      el.querySelector('#field-sel').onchange = (e) => this.app.engine.setFieldPreset(e.target.value);
      el.querySelector('#btn-big-action').onclick = () => this.app.engine.triggerAction();
    }
  }

  _drawRadar(h) {
    const ctx = this.radarCtx;
    if (!ctx) return;
    const W = 120;
    const cx = W / 2;
    const cy = W / 2;
    const R = 52;

    ctx.clearRect(0, 0, W, W);

    // Outfield circle
    ctx.fillStyle = '#14532d';
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();

    // Inner 30-yard circle
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Pitch strip
    ctx.fillStyle = '#d8be95';
    ctx.fillRect(cx - 2.5, cy - 10, 5, 20);

    // Wagon wheel shot lines
    (h.wagonShots || []).forEach((s) => {
      if (s.dist <= 0) return;
      ctx.strokeStyle = s.runs === 6 ? '#ffb703' : s.runs === 4 ? '#38bdf8' : 'rgba(255,255,255,0.45)';
      ctx.lineWidth = s.runs >= 4 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 7);
      ctx.lineTo(cx + Math.sin(s.angle) * s.dist * R, cy - Math.cos(s.angle) * s.dist * R);
      ctx.stroke();
    });

    // Fielder dots
    (h.fielders || []).forEach((f) => {
      ctx.fillStyle = h.bowlingColor || '#38bdf8';
      ctx.beginPath();
      ctx.arc(cx + f.x * R, cy + f.z * R, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    });

    // Live ball dot
    if (h.ballPosNorm) {
      ctx.fillStyle = '#ffb703';
      ctx.beginPath();
      ctx.arc(cx + h.ballPosNorm.x * R, cy + h.ballPosNorm.z * R, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
