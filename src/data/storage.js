// LocalStorage persistence for Player Profile, Career Mode, Tournament, Rage Challenges, and Settings

const STORAGE_KEY = 'cricket_rage_25_save_v1';

export const DEFAULT_SAVE = {
  profile: {
    name: 'Captain Striker',
    hand: 'R', // 'R' or 'L'
    favoriteTeam: 'mumbai',
    xp: 0,
    coins: 500,
    level: 1,
    stats: {
      matchesPlayed: 0,
      matchesWon: 0,
      runs: 0,
      ballsFaced: 0,
      fours: 0,
      sixes: 0,
      wickets: 0,
      ballsBowled: 0,
      highScore: 0
    }
  },
  career: {
    unlockedLevel: 1, // 1..5
    stars: {} // { 1: 3, 2: 2, ... }
  },
  rage: {
    completed: {} // { last_ball_six: true, ... }
  },
  tournament: {
    active: null, // bracket object when active
    trophiesWon: 0
  },
  customTeam: {
    id: 'custom',
    name: 'Rage XI Custom',
    short: 'RGX',
    primary: '#7c3aed',
    secondary: '#ffb703',
    accent: '#ffffff',
    rating: 90,
    players: [
      { name: 'Captain Striker', hand: 'R', role: 'bat', skill: 93 },
      { name: 'A. Blaze', hand: 'L', role: 'bat', skill: 90 },
      { name: 'V. Storm', hand: 'R', role: 'bat', skill: 89 },
      { name: 'K. Nova', hand: 'L', role: 'wk', skill: 88 },
      { name: 'R. Titan', hand: 'R', role: 'all', skill: 90, bowlType: 'medium' },
      { name: 'M. Viper', hand: 'R', role: 'all', skill: 87, bowlType: 'offspin' },
      { name: 'J. Lightning', hand: 'R', role: 'bowl', skill: 92, bowlType: 'fast' },
      { name: 'S. Cyclone', hand: 'L', role: 'bowl', skill: 90, bowlType: 'fast' },
      { name: 'D. Spinner', hand: 'R', role: 'bowl', skill: 88, bowlType: 'legspin' },
      { name: 'T. Ace', hand: 'R', role: 'bowl', skill: 86, bowlType: 'medium' },
      { name: 'P. Hawk', hand: 'R', role: 'bowl', skill: 85, bowlType: 'offspin' }
    ]
  },
  achievements: {},
  settings: {
    sfxVolume: 0.8,
    crowdVolume: 0.55,
    voiceCommentary: true,
    graphics: 'high', // 'high' | 'medium' | 'low'
    touchControls: 'auto', // 'auto' | 'on' | 'off'
    timeOfDay: 'night', // default for quick matches
    battingAssist: 'easy' // 'easy' | 'pro'
  }
};

function mergeDeep(target, source) {
  const out = { ...target };
  if (!source || typeof source !== 'object') return out;
  for (const k of Object.keys(source)) {
    if (source[k] && typeof source[k] === 'object' && !Array.isArray(source[k])) {
      out[k] = mergeDeep(target[k] || {}, source[k]);
    } else if (source[k] !== undefined) {
      out[k] = source[k];
    }
  }
  return out;
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw);
    return mergeDeep(structuredClone(DEFAULT_SAVE), parsed);
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function persistSave(save) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // ignore quota errors
  }
}

export function resetSave() {
  const fresh = structuredClone(DEFAULT_SAVE);
  persistSave(fresh);
  return fresh;
}

export function addXPAndCoins(save, xp, coins = 0) {
  save.profile.xp += Math.max(0, Math.round(xp));
  save.profile.coins += Math.max(0, Math.round(coins));
  save.profile.level = 1 + Math.floor(save.profile.xp / 400);
  persistSave(save);
}

export const ACHIEVEMENTS = [
  { id: 'first_match', title: 'Debut Cap', desc: 'Complete your first match', icon: '🧢', check: (s) => s.profile.stats.matchesPlayed >= 1, prog: (s) => `${Math.min(1, s.profile.stats.matchesPlayed)}/1` },
  { id: 'first_win', title: 'Match Winner', desc: 'Win a match in any mode', icon: '🏅', check: (s) => s.profile.stats.matchesWon >= 1, prog: (s) => `${Math.min(1, s.profile.stats.matchesWon)}/1` },
  { id: 'first_six', title: 'Into the Stands', desc: 'Launch your first SIX', icon: '🚀', check: (s) => s.profile.stats.sixes >= 1, prog: (s) => `${Math.min(1, s.profile.stats.sixes)}/1` },
  { id: 'six_machine', title: 'Six Machine', desc: 'Hit 10 career sixes', icon: '💥', check: (s) => s.profile.stats.sixes >= 10, prog: (s) => `${Math.min(10, s.profile.stats.sixes)}/10` },
  { id: 'run_hunter', title: 'Run Hunter', desc: 'Score 100 career runs', icon: '🏏', check: (s) => s.profile.stats.runs >= 100, prog: (s) => `${Math.min(100, s.profile.stats.runs)}/100` },
  { id: 'first_wicket', title: 'Stump Shatterer', desc: 'Claim your first wicket', icon: '🎯', check: (s) => s.profile.stats.wickets >= 1, prog: (s) => `${Math.min(1, s.profile.stats.wickets)}/1` },
  { id: 'career_champ', title: 'World Champion', desc: 'Clear Career Level 5', icon: '👑', check: (s) => (s.career.stars?.[5] || 0) >= 1, prog: (s) => `${(s.career.stars?.[5] || 0) >= 1 ? 1 : 0}/1` },
  { id: 'rage_survivor', title: 'Rage Master', desc: 'Beat 3 Rage Challenges', icon: '🔥', check: (s) => Object.values(s.rage.completed || {}).filter(Boolean).length >= 3, prog: (s) => `${Math.min(3, Object.values(s.rage.completed || {}).filter(Boolean).length)}/3` }
];

export function evaluateAchievements(save) {
  if (!save.achievements) save.achievements = {};
  const newlyUnlocked = [];
  for (const a of ACHIEVEMENTS) {
    if (!save.achievements[a.id] && a.check(save)) {
      save.achievements[a.id] = true;
      newlyUnlocked.push(a);
    }
  }
  if (newlyUnlocked.length) persistSave(save);
  return newlyUnlocked;
}

export function getAllTeams(save, baseTeams) {
  if (save?.customTeam) {
    return [save.customTeam, ...baseTeams];
  }
  return baseTeams;
}

export function getRankings(allTeams) {
  const bats = [];
  const bowls = [];
  for (const t of allTeams) {
    for (const p of t.players) {
      if (p.role === 'bat' || p.role === 'wk' || p.role === 'all') {
        bats.push({ name: p.name, team: t.short, hand: p.hand, rating: p.skill * 10 });
      }
      if (p.role === 'bowl' || p.role === 'all') {
        bowls.push({ name: p.name, team: t.short, type: (p.bowlType || 'medium').toUpperCase(), rating: p.skill * 9 + (p.role === 'bowl' ? 95 : 20) });
      }
    }
  }
  bats.sort((a, b) => b.rating - a.rating);
  bowls.sort((a, b) => b.rating - a.rating);
  return { bats: bats.slice(0, 10), bowls: bowls.slice(0, 10) };
}
