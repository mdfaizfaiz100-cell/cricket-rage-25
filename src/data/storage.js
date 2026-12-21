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
