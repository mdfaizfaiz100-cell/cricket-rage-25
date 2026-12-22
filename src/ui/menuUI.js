// Main Menu & All Mode Selection Screens (Play Now, Career, Tournament, Practice, Rage, Settings, Profile)

import { TEAMS, VENUES, CAREER_LEVELS, RAGE_CHALLENGES, DIFFICULTY_LEVELS } from '../data/constants.js';
import { persistSave, resetSave, getAllTeams, getRankings, ACHIEVEMENTS } from '../data/storage.js';

export class MenuUI {
  constructor(rootEl, app) {
    this.root = rootEl;
    this.app = app;
    this.activeModal = null;
  }

  hide() {
    this.root.classList.add('hidden');
  }

  showHome() {
    this.activeModal = null;
    this.root.classList.remove('hidden');
    const save = this.app.save;
    const initials = (save.profile.name || 'CS').slice(0, 2).toUpperCase();
    const totalStars = Object.values(save.career.stars || {}).reduce((a, b) => a + b, 0);
    const rageDone = Object.values(save.rage.completed || {}).filter(Boolean).length;

    this.root.innerHTML = `
      <div class="menu-backdrop">
        <div class="menu-topbar">
          <button class="profile-pill" id="btn-profile">
            <div class="avatar-circle">${initials}</div>
            <div class="profile-meta">
              <strong>${escapeHtml(save.profile.name)}</strong>
              <span>LVL ${save.profile.level} · ${save.profile.hand === 'L' ? 'LHB' : 'RHB'} · ★ ${totalStars}/15</span>
            </div>
          </button>
          <div class="top-actions">
            <div class="currency-badge">🪙 ${save.profile.coins}</div>
            <button class="icon-btn" id="btn-squad">👕 Squad</button>
            <button class="icon-btn" id="btn-settings">⚙ Settings</button>
          </div>
        </div>

        <div class="menu-hero">
          <div class="brand-eyebrow">⚡ WORLD SERIES 3D EDITION</div>
          <h1 class="brand-title">CRICKET<br/><span>RAGE 25</span></h1>
          <p class="brand-sub">Classic mobile arcade cricket reborn in 3D. Time every drive, unleash monster sixes, bowl lethal yorkers, and conquer all 5 Career Arenas.</p>

          <div class="menu-grid">
            <button class="mode-btn primary" id="btn-play-now">
              <strong>Play Now</strong>
              <span>Quick Match · 2, 5 or 10 Overs · Day / Dusk / Night</span>
            </button>
            <button class="mode-btn" id="btn-career">
              <strong>Career Mode</strong>
              <span>5 Arenas · Level ${save.career.unlockedLevel}/5 Unlocked</span>
            </button>
            <button class="mode-btn" id="btn-tournament">
              <strong>Tournament</strong>
              <span>4-Team Knockout Cup · 🏆 ${save.tournament.trophiesWon || 0}</span>
            </button>
            <button class="mode-btn" id="btn-practice">
              <strong>Practice Nets</strong>
              <span>Free Batting & Bowling Drills</span>
            </button>
            <button class="mode-btn rage" id="btn-rage">
              <strong>Rage Challenge</strong>
              <span>7 Brutal Scenarios · ${rageDone}/7 Cleared</span>
            </button>
          </div>
        </div>

        <div class="menu-footer">
          <div>
            PC: <span class="key-chip">←/→</span> Move · <span class="key-chip">Mouse</span> Aim · <span class="key-chip">SPACE</span> Swing / Bowl · <span class="key-chip">SHIFT</span> Loft · <span class="key-chip">R</span> Run
          </div>
          <div>Original 3D Engine · Mobile Touch Ready</div>
        </div>
      </div>
    `;

    this._bind('#btn-play-now', () => this.showQuickMatch());
    this._bind('#btn-career', () => this.showCareer());
    this._bind('#btn-tournament', () => this.showTournament());
    this._bind('#btn-practice', () => this.showPractice());
    this._bind('#btn-rage', () => this.showRage());
    this._bind('#btn-squad', () => this.showSquad('team'));
    this._bind('#btn-settings', () => this.showSettings());
    this._bind('#btn-profile', () => this.showProfile());
  }

  showQuickMatch() {
    const save = this.app.save;
    const allTeams = getAllTeams(save, TEAMS);
    let userTeamId = save.profile.favoriteTeam || allTeams[0].id;
    let oppTeamId = allTeams.find((t) => t.id !== userTeamId)?.id || allTeams[1].id;
    let overs = 2;
    let timeOfDay = save.settings.timeOfDay || 'night';
    let venueId = 'world';
    let difficulty = DIFFICULTY_LEVELS[0].value; // start approachable on Rookie, switchable up to Legend!

    const render = () => {
      this.root.innerHTML = `
        <div class="modal-overlay">
          <div class="panel-card narrow">
            <div class="panel-header">
              <h2>Quick Match Setup</h2>
              <button class="close-btn" id="btn-close">✕</button>
            </div>
            <div class="form-grid">
              <div class="field-group">
                <label>Your Team</label>
                <select id="qm-user-team">
                  ${allTeams.map((t) => `<option value="${t.id}" ${t.id === userTeamId ? 'selected' : ''}>${escapeHtml(t.name)} (${t.rating})</option>`).join('')}
                </select>
              </div>
              <div class="field-group">
                <label>Opponent</label>
                <select id="qm-opp-team">
                  ${allTeams.map((t) => `<option value="${t.id}" ${t.id === oppTeamId ? 'selected' : ''}>${escapeHtml(t.name)} (${t.rating})</option>`).join('')}
                </select>
              </div>
              <div class="field-group">
                <label>Venue</label>
                <select id="qm-venue">
                  ${Object.values(VENUES).map((v) => `<option value="${v.id}" ${v.id === venueId ? 'selected' : ''}>${v.name}</option>`).join('')}
                </select>
              </div>
              <div class="field-group">
                <label>Time of Day</label>
                <select id="qm-time">
                  <option value="day" ${timeOfDay === 'day' ? 'selected' : ''}>Day (Sunlit)</option>
                  <option value="dusk" ${timeOfDay === 'dusk' ? 'selected' : ''}>Dusk (Sunset)</option>
                  <option value="night" ${timeOfDay === 'night' ? 'selected' : ''}>Night (Floodlights)</option>
                </select>
              </div>
            </div>
            <div class="field-group">
              <label>Match Length (Overs)</label>
              <div class="pill-row">
                ${[2, 5, 10].map((o) => `<button class="chip-btn ${o === overs ? 'active' : ''}" data-overs="${o}">${o} Overs</button>`).join('')}
              </div>
            </div>
            <div class="field-group">
              <label>Difficulty Level</label>
              <div class="pill-row">
                ${DIFFICULTY_LEVELS.map((d) => `<button class="chip-btn ${d.value === difficulty ? 'active' : ''}" data-diff="${d.value}" title="${d.desc}">${d.short}</button>`).join('')}
              </div>
            </div>
            <button class="btn-primary" id="qm-toss">Proceed to Coin Toss</button>
          </div>
        </div>
      `;

      this._bind('#btn-close', () => this.showHome());
      this.root.querySelector('#qm-user-team').onchange = (e) => {
        userTeamId = e.target.value;
        if (oppTeamId === userTeamId) oppTeamId = TEAMS.find((t) => t.id !== userTeamId).id;
        render();
      };
      this.root.querySelector('#qm-opp-team').onchange = (e) => { oppTeamId = e.target.value; };
      this.root.querySelector('#qm-venue').onchange = (e) => { venueId = e.target.value; };
      this.root.querySelector('#qm-time').onchange = (e) => { timeOfDay = e.target.value; };
      this.root.querySelectorAll('[data-overs]').forEach((b) => {
        b.onclick = () => { overs = Number(b.dataset.overs); render(); };
      });
      this.root.querySelectorAll('[data-diff]').forEach((b) => {
        b.onclick = () => { difficulty = Number(b.dataset.diff); render(); };
      });
      this._bind('#qm-toss', () => {
        this.app.sound.playUI('select');
        this.app.showCoinToss({
          mode: 'quick',
          userTeamId,
          oppTeamId,
          overs,
          venueId,
          timeOfDay,
          difficulty
        });
      });
    };

    render();
  }

  showCareer() {
    const save = this.app.save;
    const unlocked = save.career.unlockedLevel || 1;
    const starsMap = save.career.stars || {};

    this.root.innerHTML = `
      <div class="modal-overlay">
        <div class="panel-card">
          <div class="panel-header">
            <h2>Career Mode · Road to Glory</h2>
            <button class="close-btn" id="btn-close">✕</button>
          </div>
          <div class="cards-grid">
            ${CAREER_LEVELS.map((lvl) => {
              const isUnlocked = lvl.level <= unlocked;
              const stars = starsMap[lvl.level] || 0;
              const opp = TEAMS.find((t) => t.id === lvl.opponentId);
              return `
                <div class="level-card ${isUnlocked ? '' : 'locked'}">
                  <div class="level-badge ${lvl.isFinal ? 'rage' : stars > 0 ? 'done' : ''}">
                    LEVEL ${lvl.level} · ${lvl.diffTag || (lvl.isFinal ? 'FINAL' : '')}
                  </div>
                  <h3>${lvl.title}</h3>
                  <p>${lvl.subtitle}<br/><br/><strong>Target:</strong> ${lvl.target} in ${lvl.overs} ov vs ${opp?.short || 'OPP'}<br/><strong>Wickets:</strong> ${lvl.wickets}</p>
                  <div class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
                  <button class="btn-primary ${lvl.isFinal ? 'btn-rage' : ''}" data-career="${lvl.level}" ${isUnlocked ? '' : 'disabled'}>
                    ${isUnlocked ? (stars > 0 ? 'Replay' : 'Play Level') : 'Locked'}
                  </button>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    this._bind('#btn-close', () => this.showHome());
    this.root.querySelectorAll('[data-career]').forEach((btn) => {
      btn.onclick = () => {
        const lvl = CAREER_LEVELS.find((l) => l.level === Number(btn.dataset.career));
        if (!lvl) return;
        this.app.sound.playUI('select');
        this.hide();
        this.app.engine.startMatch({
          mode: 'career',
          userTeamId: save.profile.favoriteTeam || 'mumbai',
          oppTeamId: lvl.opponentId,
          overs: lvl.overs,
          venueId: lvl.venue,
          timeOfDay: lvl.timeOfDay,
          userBatsFirst: true,
          difficulty: lvl.difficulty,
          target: lvl.target,
          wickets: lvl.wickets,
          fieldPreset: lvl.fieldPreset,
          careerLevel: lvl
        });
        this.app.hud.show();
        this.app.hud.showBanner(`LEVEL ${lvl.level}: ${lvl.title.toUpperCase()} · TARGET ${lvl.target}`, 'gold');
      };
    });
  }

  showTournament() {
    const save = this.app.save;
    let tour = save.tournament.active;
    if (!tour) {
      const userTeam = save.profile.favoriteTeam || 'mumbai';
      const others = TEAMS.filter((t) => t.id !== userTeam).slice(0, 3).map((t) => t.id);
      tour = {
        round: 'semi', // 'semi' | 'final' | 'won' | 'lost'
        overs: 2,
        userTeamId: userTeam,
        semi1: [userTeam, others[0]],
        semi2: [others[1], others[2]],
        semi2Winner: null,
        finalists: null
      };
      save.tournament.active = tour;
      persistSave(save);
    }

    const tName = (id) => TEAMS.find((t) => t.id === id)?.name || id;
    const tShort = (id) => TEAMS.find((t) => t.id === id)?.short || id;

    this.root.innerHTML = `
      <div class="modal-overlay">
        <div class="panel-card">
          <div class="panel-header">
            <h2>Rage Cup Tournament (🏆 ${save.tournament.trophiesWon || 0})</h2>
            <button class="close-btn" id="btn-close">✕</button>
          </div>
          <div class="bracket">
            <div class="bracket-box">
              <strong style="color:var(--gold)">SEMI-FINALS</strong>
              <div class="bracket-match ${tour.round === 'semi' ? 'highlight' : ''}">
                <span>${tShort(tour.semi1[0])} vs ${tShort(tour.semi1[1])}</span>
                <span>${tour.round === 'semi' ? 'NEXT' : 'DONE'}</span>
              </div>
              <div class="bracket-match">
                <span>${tShort(tour.semi2[0])} vs ${tShort(tour.semi2[1])}</span>
                <span>${tour.semi2Winner ? tShort(tour.semi2Winner) + ' W' : 'AI SIM'}</span>
              </div>
            </div>
            <div class="bracket-box">
              <strong style="color:var(--rage)">GRAND FINAL</strong>
              <div class="bracket-match ${tour.round === 'final' ? 'highlight' : ''}">
                <span>${tour.finalists ? `${tShort(tour.finalists[0])} vs ${tShort(tour.finalists[1])}` : 'TBD vs TBD'}</span>
                <span>${tour.round === 'final' ? 'READY' : tour.round === 'won' ? '🏆 WON' : '—'}</span>
              </div>
              <div class="field-group" style="margin-top:8px">
                <label>Match Overs</label>
                <div class="pill-row">
                  ${[2, 5].map((o) => `<button class="chip-btn ${tour.overs === o ? 'active' : ''}" data-tovers="${o}">${o} Overs</button>`).join('')}
                </div>
              </div>
            </div>
          </div>
          <div style="display:flex; gap:10px; justify-content:flex-end">
            <button class="btn-secondary" id="btn-reset-tour">New Bracket</button>
            ${(tour.round === 'semi' || tour.round === 'final')
              ? `<button class="btn-primary ${tour.round === 'final' ? 'btn-rage' : ''}" id="btn-play-tour">
                  Play ${tour.round === 'semi' ? 'Semi-Final' : 'Grand Final'}
                </button>`
              : ''}
          </div>
        </div>
      </div>
    `;

    this._bind('#btn-close', () => this.showHome());
    this.root.querySelectorAll('[data-tovers]').forEach((b) => {
      b.onclick = () => {
        tour.overs = Number(b.dataset.tovers);
        persistSave(save);
        this.showTournament();
      };
    });
    this._bind('#btn-reset-tour', () => {
      save.tournament.active = null;
      persistSave(save);
      this.showTournament();
    });
    this._bind('#btn-play-tour', () => {
      const oppId = tour.round === 'semi' ? tour.semi1[1] : tour.finalists[1];
      this.app.sound.playUI('select');
      this.app.showCoinToss({
        mode: 'tournament',
        userTeamId: tour.userTeamId,
        oppTeamId: oppId,
        overs: tour.overs,
        venueId: tour.round === 'final' ? 'world' : 'national',
        timeOfDay: tour.round === 'final' ? 'night' : 'dusk',
        difficulty: tour.round === 'final' ? 0.85 : 0.68,
        tournamentRound: tour.round
      });
    });
  }

  showPractice() {
    let role = 'bat';
    let bowlerType = 'fast';
    let timeOfDay = 'day';

    const render = () => {
      this.root.innerHTML = `
        <div class="modal-overlay">
          <div class="panel-card narrow">
            <div class="panel-header">
              <h2>Practice Nets & Drills</h2>
              <button class="close-btn" id="btn-close">✕</button>
            </div>
            <div class="field-group">
              <label>Practice Role</label>
              <div class="pill-row">
                <button class="chip-btn ${role === 'bat' ? 'active' : ''}" data-role="bat">🏏 Batting Practice</button>
                <button class="chip-btn ${role === 'bowl' ? 'active' : ''}" data-role="bowl">🎯 Bowling Practice</button>
              </div>
            </div>
            ${role === 'bat' ? `
              <div class="field-group">
                <label>Bowler Type</label>
                <div class="pill-row">
                  ${['fast', 'medium', 'offspin', 'legspin', 'random'].map((t) =>
                    `<button class="chip-btn ${bowlerType === t ? 'active' : ''}" data-bt="${t}">${t.toUpperCase()}</button>`
                  ).join('')}
                </div>
              </div>
            ` : ''}
            <div class="field-group">
              <label>Lighting</label>
              <div class="pill-row">
                ${['day', 'dusk', 'night'].map((t) =>
                  `<button class="chip-btn ${timeOfDay === t ? 'active' : ''}" data-tod="${t}">${t.toUpperCase()}</button>`
                ).join('')}
              </div>
            </div>
            <button class="btn-primary" id="btn-start-prac">Enter Stadium Practice</button>
          </div>
        </div>
      `;
      this._bind('#btn-close', () => this.showHome());
      this.root.querySelectorAll('[data-role]').forEach((b) => b.onclick = () => { role = b.dataset.role; render(); });
      this.root.querySelectorAll('[data-bt]').forEach((b) => b.onclick = () => { bowlerType = b.dataset.bt; render(); });
      this.root.querySelectorAll('[data-tod]').forEach((b) => b.onclick = () => { timeOfDay = b.dataset.tod; render(); });
      this._bind('#btn-start-prac', () => {
        this.app.sound.playUI('select');
        this.hide();
        this.app.engine.startMatch({
          mode: 'practice',
          practiceRole: role,
          userTeamId: this.app.save.profile.favoriteTeam || 'mumbai',
          oppTeamId: 'chennai',
          overs: 99,
          maxBalls: 999,
          venueId: 'club',
          timeOfDay,
          difficulty: 0.5
        });
        if (role === 'bat') this.app.engine.setPracticeOptions(bowlerType, 'auto');
        this.app.hud.show();
      });
    };

    render();
  }

  showRage() {
    const doneMap = this.app.save.rage.completed || {};
    this.root.innerHTML = `
      <div class="modal-overlay">
        <div class="panel-card">
          <div class="panel-header">
            <h2>Rage Challenge Mode</h2>
            <button class="close-btn" id="btn-close">✕</button>
          </div>
          <div class="cards-grid">
            ${RAGE_CHALLENGES.map((ch) => {
              const cleared = !!doneMap[ch.id];
              return `
                <div class="level-card">
                  <div class="level-badge ${cleared ? 'done' : 'rage'}">${cleared ? 'CLEARED ✓' : ch.tag}</div>
                  <h3>${ch.title}</h3>
                  <p>${ch.desc}</p>
                  <button class="btn-primary ${cleared ? '' : 'btn-rage'}" data-rage="${ch.id}">
                    ${cleared ? 'Play Again' : 'Accept Rage'}
                  </button>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    this._bind('#btn-close', () => this.showHome());
    this.root.querySelectorAll('[data-rage]').forEach((b) => {
      b.onclick = () => {
        const ch = RAGE_CHALLENGES.find((c) => c.id === b.dataset.rage);
        if (!ch) return;
        this.app.sound.playUI('select');
        this.hide();
        this.app.engine.startMatch({
          mode: 'rage',
          rageChallenge: ch,
          userTeamId: this.app.save.profile.favoriteTeam || 'mumbai',
          oppTeamId: 'sydney',
          overs: 1,
          maxBalls: ch.balls,
          target: ch.isTargetMode || ch.isWicketMode ? null : ch.target,
          wickets: ch.wickets,
          venueId: ch.venue,
          timeOfDay: ch.timeOfDay,
          difficulty: ch.difficulty,
          fieldPreset: ch.fieldPreset
        });
        this.app.hud.show();
        this.app.hud.showBanner(`${ch.title.toUpperCase()}!`, 'rage');
      };
    });
  }

  showSettings() {
    const s = this.app.save.settings;
    this.root.innerHTML = `
      <div class="modal-overlay">
        <div class="panel-card narrow">
          <div class="panel-header">
            <h2>Settings</h2>
            <button class="close-btn" id="btn-close">✕</button>
          </div>
          <div class="field-group">
            <label>SFX Volume (${Math.round(s.sfxVolume * 100)}%)</label>
            <input type="range" id="set-sfx" min="0" max="1" step="0.05" value="${s.sfxVolume}" />
          </div>
          <div class="field-group">
            <label>Crowd Atmosphere (${Math.round(s.crowdVolume * 100)}%)</label>
            <input type="range" id="set-crowd" min="0" max="1" step="0.05" value="${s.crowdVolume}" />
          </div>
          <div class="field-group">
            <label>Batting Mode (Timing & Auto-Step)</label>
            <div class="pill-row">
              <button class="chip-btn ${(s.battingAssist || 'easy') === 'easy' ? 'active' : ''}" id="set-bat-easy">Easy (Wider Sweet Spot)</button>
              <button class="chip-btn ${s.battingAssist === 'pro' ? 'active' : ''}" id="set-bat-pro">Pro (Strict Realistic)</button>
            </div>
          </div>
          <div class="field-group">
            <label>Voice Commentary Announcer</label>
            <div class="pill-row">
              <button class="chip-btn ${s.voiceCommentary ? 'active' : ''}" id="set-voice-on">Enabled</button>
              <button class="chip-btn ${!s.voiceCommentary ? 'active' : ''}" id="set-voice-off">Muted</button>
            </div>
          </div>
          <div class="field-group">
            <label>Graphics Quality</label>
            <div class="pill-row">
              ${['low', 'medium', 'high', 'ultra'].map((q) => `<button class="chip-btn ${s.graphics === q ? 'active' : ''}" data-gfx="${q}">${q.toUpperCase()}</button>`).join('')}
            </div>
          </div>
          <div class="field-group">
            <label>Default Time of Day</label>
            <div class="pill-row">
              ${['day', 'dusk', 'night'].map((t) => `<button class="chip-btn ${s.timeOfDay === t ? 'active' : ''}" data-tod="${t}">${t.toUpperCase()}</button>`).join('')}
            </div>
          </div>
          <div class="field-group">
            <label>On-Screen Touch Controls</label>
            <div class="pill-row">
              ${['auto', 'on', 'off'].map((m) => `<button class="chip-btn ${(s.touchControls || 'auto') === m ? 'active' : ''}" data-touch="${m}">${m.toUpperCase()}</button>`).join('')}
            </div>
          </div>
          <div style="display:flex; justify-content:space-between; margin-top:8px">
            <button class="btn-secondary" id="set-reset" style="color:#ff8078">Reset All Progress</button>
            <button class="btn-primary" id="set-done">Save & Back</button>
          </div>
        </div>
      </div>
    `;

    const sync = () => {
      this.app.sound.updateSettings(s);
      persistSave(this.app.save);
    };
    this._bind('#btn-close', () => this.showHome());
    this._bind('#set-done', () => { sync(); this.showHome(); });
    this.root.querySelector('#set-sfx').oninput = (e) => { s.sfxVolume = Number(e.target.value); sync(); };
    this.root.querySelector('#set-crowd').oninput = (e) => { s.crowdVolume = Number(e.target.value); sync(); };
    this._bind('#set-voice-on', () => { s.voiceCommentary = true; sync(); this.showSettings(); });
    this._bind('#set-voice-off', () => { s.voiceCommentary = false; sync(); this.showSettings(); });
    this._bind('#set-bat-easy', () => { s.battingAssist = 'easy'; sync(); this.showSettings(); });
    this._bind('#set-bat-pro', () => { s.battingAssist = 'pro'; sync(); this.showSettings(); });
    this.root.querySelectorAll('[data-gfx]').forEach((b) => b.onclick = () => {
      s.graphics = b.dataset.gfx;
      sync();
      this.app.applyGraphicsQuality && this.app.applyGraphicsQuality(s.graphics);
      this.showSettings();
    });
    this.root.querySelectorAll('[data-tod]').forEach((b) => b.onclick = () => { s.timeOfDay = b.dataset.tod; sync(); this.showSettings(); });
    this.root.querySelectorAll('[data-touch]').forEach((b) => b.onclick = () => { s.touchControls = b.dataset.touch; sync(); this.showSettings(); });
    this._bind('#set-reset', () => {
      this.app.save = resetSave();
      this.app.engine.save = this.app.save;
      this.showHome();
    });
  }

  showSquad(tab = 'team') {
    const save = this.app.save;
    const ct = save.customTeam;
    const allTeams = getAllTeams(save, TEAMS);
    const { bats, bowls } = getRankings(allTeams);
    const xpInLvl = save.profile.xp % 400;
    const xpPct = Math.round((xpInLvl / 400) * 100);

    let bodyHtml = '';
    if (tab === 'team') {
      bodyHtml = `
        <div class="form-grid" style="align-items:center">
          <div style="display:flex; flex-direction:column; gap:10px">
            <div class="field-group">
              <label>Custom Team Name</label>
              <input type="text" id="ct-name" maxlength="20" value="${escapeHtml(ct.name)}" />
            </div>
            <div class="field-group">
              <label>Short Code (3 letters)</label>
              <input type="text" id="ct-short" maxlength="3" value="${escapeHtml(ct.short)}" style="text-transform:uppercase" />
            </div>
            <div class="form-grid">
              <div class="field-group">
                <label>Jersey Primary</label>
                <input type="color" id="ct-c1" value="${ct.primary}" style="height:40px; cursor:pointer" />
              </div>
              <div class="field-group">
                <label>Jersey Trim</label>
                <input type="color" id="ct-c2" value="${ct.secondary}" style="height:40px; cursor:pointer" />
              </div>
            </div>
          </div>
          <div class="jersey-preview-card">
            <div class="jersey-swatch" id="ct-swatch" style="background:linear-gradient(155deg, ${ct.primary} 65%, ${ct.secondary} 100%); border-color:${ct.secondary}">
              <span class="jersey-code" id="ct-code-lbl">${escapeHtml(ct.short)}</span>
              <strong id="ct-num-lbl">18</strong>
            </div>
            <div style="font-size:12px; color:#cbd5e1; margin-top:6px">Live Custom Kit Preview</div>
            <button class="chip-btn active" id="ct-use-fav" style="margin-top:6px">Set as My Active Team</button>
          </div>
        </div>
        <div class="field-group">
          <label>Starting XI (Click Hand to Toggle RHB / LHB)</label>
          <table class="score-table">
            <thead><tr><th>#</th><th>Player</th><th>Role</th><th>Hand</th><th>Rating</th></tr></thead>
            <tbody>
              ${ct.players.map((p, i) => `
                <tr>
                  <td>${i + 1}</td>
                  <td><input type="text" class="sq-name-in" data-idx="${i}" value="${escapeHtml(p.name)}" maxlength="18" style="padding:4px 8px; font-size:12px; width:145px" /></td>
                  <td style="text-transform:uppercase; color:var(--muted); font-size:11px">${p.role}${p.bowlType ? ` · ${p.bowlType}` : ''}</td>
                  <td><button class="chip-btn" data-hand="${i}" style="padding:3px 9px; font-size:11px">${p.hand}HB</button></td>
                  <td style="color:var(--gold); font-weight:800">${p.skill}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <button class="btn-primary" id="ct-save">Save Custom Team & Jersey</button>
      `;
    } else if (tab === 'rankings') {
      bodyHtml = `
        <div class="form-grid">
          <div>
            <h3 style="color:var(--gold); font-family:var(--font-display); font-size:20px; margin-bottom:6px">🏏 TOP 10 BATTERS</h3>
            <table class="score-table">
              <thead><tr><th>#</th><th>Player</th><th>Team</th><th>Pts</th></tr></thead>
              <tbody>
                ${bats.map((b, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(b.name)}</td><td style="color:var(--muted)">${b.team}</td><td style="color:var(--gold);font-weight:800">${b.rating}</td></tr>`).join('')}
              </tbody>
            </table>
          </div>
          <div>
            <h3 style="color:var(--sky); font-family:var(--font-display); font-size:20px; margin-bottom:6px">🎯 TOP 10 BOWLERS</h3>
            <table class="score-table">
              <thead><tr><th>#</th><th>Player</th><th>Team</th><th>Pts</th></tr></thead>
              <tbody>
                ${bowls.map((b, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(b.name)}</td><td style="color:var(--muted)">${b.team}</td><td style="color:var(--sky);font-weight:800">${b.rating}</td></tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else {
      const unlockedCount = Object.values(save.achievements || {}).filter(Boolean).length;
      bodyHtml = `
        <div class="level-card">
          <div style="display:flex; justify-content:space-between; font-size:13px; font-weight:800">
            <span>PLAYER LEVEL ${save.profile.level}</span>
            <span style="color:var(--gold)">${xpInLvl} / 400 XP</span>
          </div>
          <div class="xp-bar"><div class="xp-fill" style="width:${xpPct}%"></div></div>
          <div style="font-size:12px; color:#94a3b8">${unlockedCount}/${ACHIEVEMENTS.length} Achievements Unlocked</div>
        </div>
        <div class="cards-grid">
          ${ACHIEVEMENTS.map((a) => {
            const done = !!save.achievements?.[a.id] || a.check(save);
            return `
              <div class="level-card ${done ? '' : 'locked'}">
                <div class="level-badge ${done ? 'done' : ''}">${done ? 'UNLOCKED ✓' : a.prog(save)}</div>
                <h3>${a.icon} ${a.title}</h3>
                <p>${a.desc}</p>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    this.root.innerHTML = `
      <div class="modal-overlay">
        <div class="panel-card">
          <div class="panel-header">
            <h2>Squad & Team Management</h2>
            <button class="close-btn" id="btn-close">✕</button>
          </div>
          <div class="pill-row">
            <button class="chip-btn ${tab === 'team' ? 'active' : ''}" id="tab-team">👕 Custom Team & XI</button>
            <button class="chip-btn ${tab === 'rankings' ? 'active' : ''}" id="tab-rank">🏆 Rankings</button>
            <button class="chip-btn ${tab === 'ach' ? 'active' : ''}" id="tab-ach">🎖 Achievements</button>
          </div>
          ${bodyHtml}
        </div>
      </div>
    `;

    this._bind('#btn-close', () => this.showHome());
    this._bind('#tab-team', () => this.showSquad('team'));
    this._bind('#tab-rank', () => this.showSquad('rankings'));
    this._bind('#tab-ach', () => this.showSquad('ach'));

    if (tab === 'team') {
      const c1 = this.root.querySelector('#ct-c1');
      const c2 = this.root.querySelector('#ct-c2');
      const sh = this.root.querySelector('#ct-short');
      const sw = this.root.querySelector('#ct-swatch');
      const lbl = this.root.querySelector('#ct-code-lbl');
      const updatePreview = () => {
        sw.style.background = `linear-gradient(155deg, ${c1.value} 65%, ${c2.value} 100%)`;
        sw.style.borderColor = c2.value;
        lbl.textContent = (sh.value || 'RGX').toUpperCase().slice(0, 3);
      };
      c1.oninput = updatePreview;
      c2.oninput = updatePreview;
      sh.oninput = updatePreview;

      this.root.querySelectorAll('[data-hand]').forEach((b) => {
        b.onclick = () => {
          const idx = Number(b.dataset.hand);
          ct.players[idx].hand = ct.players[idx].hand === 'L' ? 'R' : 'L';
          persistSave(save);
          this.showSquad('team');
        };
      });
      this._bind('#ct-use-fav', () => {
        save.profile.favoriteTeam = 'custom';
        persistSave(save);
        this.app.sound.playUI('select');
        this.showSquad('team');
      });
      this._bind('#ct-save', () => {
        ct.name = this.root.querySelector('#ct-name').value.trim() || 'Rage XI Custom';
        ct.short = (sh.value.trim() || 'RGX').toUpperCase().slice(0, 3);
        ct.primary = c1.value;
        ct.secondary = c2.value;
        this.root.querySelectorAll('.sq-name-in').forEach((inp) => {
          const i = Number(inp.dataset.idx);
          if (inp.value.trim()) ct.players[i].name = inp.value.trim();
        });
        save.profile.favoriteTeam = 'custom';
        persistSave(save);
        this.app.sound.playUI('win');
        this.showHome();
      });
    }
  }

  showProfile() {
    const p = this.app.save.profile;
    const st = p.stats;
    const allTeams = getAllTeams(this.app.save, TEAMS);
    this.root.innerHTML = `
      <div class="modal-overlay">
        <div class="panel-card narrow">
          <div class="panel-header">
            <h2>Player Profile</h2>
            <button class="close-btn" id="btn-close">✕</button>
          </div>
          <div class="form-grid">
            <div class="field-group">
              <label>Player Name</label>
              <input type="text" id="prof-name" maxlength="18" value="${escapeHtml(p.name)}" />
            </div>
            <div class="field-group">
              <label>Favorite Team</label>
              <select id="prof-team">
                ${allTeams.map((t) => `<option value="${t.id}" ${t.id === p.favoriteTeam ? 'selected' : ''}>${escapeHtml(t.name)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="field-group">
            <label>Preferred Batting Hand</label>
            <div class="pill-row">
              <button class="chip-btn ${p.hand === 'R' ? 'active' : ''}" id="prof-rh">Right-Handed (RHB)</button>
              <button class="chip-btn ${p.hand === 'L' ? 'active' : ''}" id="prof-lh">Left-Handed (LHB)</button>
            </div>
          </div>
          <div class="stats-grid">
            <div class="stat-tile"><strong>${st.matchesPlayed}</strong><span>Matches</span></div>
            <div class="stat-tile"><strong>${st.matchesWon}</strong><span>Wins</span></div>
            <div class="stat-tile"><strong>${st.runs}</strong><span>Runs</span></div>
            <div class="stat-tile"><strong>${st.sixes}</strong><span>Sixes</span></div>
            <div class="stat-tile"><strong>${st.wickets}</strong><span>Wickets</span></div>
            <div class="stat-tile"><strong>${st.highScore}</strong><span>High Score</span></div>
          </div>
          <button class="btn-primary" id="prof-save">Save Profile</button>
        </div>
      </div>
    `;

    this._bind('#btn-close', () => this.showHome());
    this._bind('#prof-rh', () => { p.hand = 'R'; persistSave(this.app.save); this.showProfile(); });
    this._bind('#prof-lh', () => { p.hand = 'L'; persistSave(this.app.save); this.showProfile(); });
    this._bind('#prof-save', () => {
      p.name = this.root.querySelector('#prof-name').value.trim() || 'Captain Striker';
      p.favoriteTeam = this.root.querySelector('#prof-team').value;
      persistSave(this.app.save);
      this.showHome();
    });
  }

  _bind(sel, fn) {
    const el = this.root.querySelector(sel);
    if (el) el.onclick = fn;
  }
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
