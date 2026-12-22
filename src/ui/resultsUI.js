// Coin Toss, Innings Break Summary, and Match Result / Trophy Celebration Screens

import { TEAMS } from '../data/constants.js';
import { addXPAndCoins, persistSave, getAllTeams, evaluateAchievements } from '../data/storage.js';

export class ResultsUI {
  constructor(rootEl, app) {
    this.root = rootEl;
    this.app = app;
  }

  hide() {
    this.root.classList.add('hidden');
  }

  showCoinToss(matchConfig) {
    this.root.classList.remove('hidden');
    const allTeams = getAllTeams(this.app.save, TEAMS);
    const userTeam = allTeams.find((t) => t.id === matchConfig.userTeamId) || allTeams[0];
    const oppTeam = allTeams.find((t) => t.id === matchConfig.oppTeamId) || allTeams[1];

    this.root.innerHTML = `
      <div class="modal-overlay">
        <div class="panel-card narrow" style="text-align:center">
          <div class="panel-header">
            <h2>Coin Toss</h2>
            <button class="close-btn" id="toss-cancel">✕</button>
          </div>
          <div style="font-weight:800; color:#cbd5e1">${userTeam.name} vs ${oppTeam.name}</div>
          <div class="coin" id="toss-coin">CR</div>
          <div id="toss-msg" style="min-height:28px; font-weight:700; color:var(--gold)">Call Heads or Tails!</div>
          <div class="pill-row" style="justify-content:center" id="toss-btns">
            <button class="btn-primary" id="call-heads">Heads</button>
            <button class="btn-primary" id="call-tails">Tails</button>
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('#toss-cancel').onclick = () => {
      this.hide();
      this.app.menu.showHome();
    };

    const doFlip = (call) => {
      const coin = this.root.querySelector('#toss-coin');
      const msg = this.root.querySelector('#toss-msg');
      const btns = this.root.querySelector('#toss-btns');
      btns.innerHTML = '';
      coin.classList.add('spin');
      this.app.sound.playCoinFlip();

      setTimeout(() => {
        const result = Math.random() < 0.5 ? 'Heads' : 'Tails';
        coin.textContent = result === 'Heads' ? 'H' : 'T';
        const userWon = call === result;

        if (userWon) {
          msg.textContent = `${result}! You WON the toss! Choose to Bat or Bowl.`;
          btns.innerHTML = `
            <button class="btn-primary" id="choose-bat">🏏 Bat First</button>
            <button class="btn-secondary" id="choose-bowl">🎯 Bowl First</button>
          `;
          this.root.querySelector('#choose-bat').onclick = () => start(true);
          this.root.querySelector('#choose-bowl').onclick = () => start(false);
        } else {
          const oppBats = Math.random() < 0.55;
          msg.textContent = `${result}! ${oppTeam.short} won the toss and chose to ${oppBats ? 'BAT' : 'BOWL'} first.`;
          btns.innerHTML = `<button class="btn-primary" id="toss-start">Start Match</button>`;
          this.root.querySelector('#toss-start').onclick = () => start(!oppBats);
        }
      }, 820);
    };

    const start = (userBatsFirst) => {
      this.hide();
      this.app.menu.hide();
      this.app.engine.startMatch({ ...matchConfig, userBatsFirst });
      this.app.hud.show();
    };

    this.root.querySelector('#call-heads').onclick = () => doFlip('Heads');
    this.root.querySelector('#call-tails').onclick = () => doFlip('Tails');
  }

  showInningsBreak(h) {
    this.root.classList.remove('hidden');
    this.root.innerHTML = `
      <div class="modal-overlay">
        <div class="panel-card narrow" style="text-align:center">
          <div class="panel-header">
            <h2>Innings Break</h2>
            <span style="color:var(--gold); font-weight:800">1ST INNINGS</span>
          </div>
          <div style="font-family:var(--font-display); font-size:52px; color:var(--gold)">
            ${h.battingShort} ${h.runs}/${h.wickets}
          </div>
          <div style="color:#cbd5e1; font-size:15px">
            Overs: ${h.overs} · CRR: ${h.crr}<br/>
            <strong>Target for ${h.bowlingShort}: ${h.runs + 1} runs</strong>
          </div>
          <button class="btn-primary" id="btn-2nd-inn">Start 2nd Innings</button>
        </div>
      </div>
    `;
    this.root.querySelector('#btn-2nd-inn').onclick = () => {
      this.hide();
      this.app.engine.startSecondInnings();
    };
  }

  showMatchEnd(res) {
    const save = this.app.save;
    save.profile.stats.matchesPlayed += 1;
    let rewardText = '';

    if (res.userWon) {
      save.profile.stats.matchesWon += 1;
      let xp = 120;
      let coins = 150;

      if (res.mode === 'career' && res.careerLevel) {
        const lvl = res.careerLevel.level;
        const stars = res.overs.startsWith('0') || res.overs.startsWith('1') ? 3 : 2;
        save.career.stars[lvl] = Math.max(save.career.stars[lvl] || 0, stars);
        if (lvl < 5 && save.career.unlockedLevel <= lvl) {
          save.career.unlockedLevel = lvl + 1;
        }
        xp = res.careerLevel.rewardXP;
        coins = res.careerLevel.rewardCoins;
      } else if (res.mode === 'rage' && res.rageChallenge) {
        save.rage.completed[res.rageChallenge.id] = true;
        xp = res.rageChallenge.rewardXP;
        coins = 260;
      } else if (res.mode === 'tournament' && save.tournament.active) {
        const tour = save.tournament.active;
        if (res.tournamentRound === 'semi') {
          tour.semi2Winner = tour.semi2[Math.random() < 0.5 ? 0 : 1];
          tour.finalists = [tour.userTeamId, tour.semi2Winner];
          tour.round = 'final';
          xp = 250; coins = 300;
        } else if (res.tournamentRound === 'final') {
          tour.round = 'won';
          save.tournament.trophiesWon = (save.tournament.trophiesWon || 0) + 1;
          xp = 900; coins = 1500;
        }
      }
      addXPAndCoins(save, xp, coins);
      rewardText = `+${xp} XP · +${coins} 🪙`;
    } else {
      addXPAndCoins(save, 40, 50);
      rewardText = '+40 XP · +50 🪙';
      if (res.mode === 'tournament' && save.tournament.active) {
        save.tournament.active.round = 'lost';
      }
    }
    persistSave(save);
    const newBadges = evaluateAchievements(save);
    const badgeLine = newBadges.length
      ? `<div style="color:var(--gold); font-weight:800; font-size:13px">🏅 Unlocked: ${newBadges.map((b) => `${b.icon} ${b.title}`).join(', ')}</div>`
      : '';

    const topBats = (res.batStats || []).filter((b) => b.balls > 0).slice(0, 4);

    this.root.classList.remove('hidden');
    this.root.innerHTML = `
      <div class="modal-overlay">
        <div class="panel-card narrow" style="text-align:center">
          <div style="font-size:42px">${res.showTrophy ? '🏆' : res.userWon ? '🎉' : '💔'}</div>
          <h2 style="font-family:var(--font-display); font-size:38px; color:${res.userWon ? 'var(--gold)' : 'var(--rage)'}; letter-spacing:0.04em">
            ${res.showTrophy ? 'CHAMPION!' : res.userWon ? 'VICTORY!' : 'DEFEAT'}
          </h2>
          <div style="font-weight:700; color:#e2e8f0; font-size:15px">${res.marginText}</div>
          <div style="color:var(--emerald); font-weight:800; font-size:14px">${rewardText}</div>
          ${badgeLine}

          <div class="stats-grid" style="margin-top:4px">
            <div class="stat-tile"><strong>${res.score}</strong><span>Score</span></div>
            <div class="stat-tile"><strong>${res.overs}</strong><span>Overs</span></div>
            <div class="stat-tile"><strong>${res.target ?? '—'}</strong><span>Target</span></div>
          </div>

          <div style="font-size:12px; color:#cbd5e1"><strong>Player of the Match:</strong> ${res.manOfMatch}</div>

          ${topBats.length ? `
            <table class="score-table">
              <thead><tr><th>Batter</th><th>R</th><th>B</th><th>4s</th><th>6s</th></tr></thead>
              <tbody>
                ${topBats.map((b) => `<tr><td>${b.name}${b.out ? '' : '*'}</td><td><strong>${b.runs}</strong></td><td>${b.balls}</td><td>${b.fours}</td><td>${b.sixes}</td></tr>`).join('')}
              </tbody>
            </table>
          ` : ''}

          <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap; margin-top:6px">
            ${res.mode === 'tournament' && res.userWon && res.tournamentRound === 'semi'
              ? `<button class="btn-primary" id="res-tour">Go to Grand Final</button>`
              : ''}
            ${res.mode === 'career' && res.userWon && res.careerLevel?.level < 5
              ? `<button class="btn-primary" id="res-next">Next Career Level</button>`
              : ''}
            <button class="btn-secondary" id="res-rematch">Play Again</button>
            <button class="btn-secondary" id="res-menu">Main Menu</button>
          </div>
        </div>
      </div>
    `;

    const bind = (id, fn) => {
      const el = this.root.querySelector(id);
      if (el) el.onclick = fn;
    };
    bind('#res-menu', () => { this.hide(); this.app.returnToMenu(); });
    bind('#res-rematch', () => {
      this.hide();
      if (res.mode === 'career') this.app.menu.showCareer();
      else if (res.mode === 'rage') this.app.menu.showRage();
      else if (res.mode === 'tournament') this.app.menu.showTournament();
      else this.app.menu.showQuickMatch();
    });
    bind('#res-next', () => { this.hide(); this.app.menu.showCareer(); });
    bind('#res-tour', () => { this.hide(); this.app.menu.showTournament(); });
  }
}
