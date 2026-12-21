// Core data, teams, venues, career levels, rage challenges, field presets, and commentary

export const PITCH_HALF_LEN = 10.06; // 22 yards = 20.12m
export const CREASE_OFFSET = 1.22;   // popping crease distance from stumps
export const STRIKER_STUMPS_Z = PITCH_HALF_LEN;
export const BOWLER_STUMPS_Z = -PITCH_HALF_LEN;
export const STRIKER_CREASE_Z = PITCH_HALF_LEN - CREASE_OFFSET; // +8.84
export const BOWLER_CREASE_Z = -PITCH_HALF_LEN + CREASE_OFFSET; // -8.84
export const STUMP_HEIGHT = 0.711;
export const STUMP_HALF_WIDTH = 0.114;
export const BALL_RADIUS = 0.055; // slightly enlarged for crisp mobile/desktop readability

export const TEAMS = [
  {
    id: 'mumbai',
    name: 'Mumbai Strikers',
    short: 'MUM',
    primary: '#0077ff',
    secondary: '#ffb703',
    accent: '#ffffff',
    rating: 92,
    players: [
      { name: 'R. Sharma', hand: 'R', role: 'bat', skill: 94 },
      { name: 'I. Kishan', hand: 'L', role: 'wk', skill: 89 },
      { name: 'S. Yadav', hand: 'R', role: 'bat', skill: 93 },
      { name: 'T. Varma', hand: 'L', role: 'bat', skill: 87 },
      { name: 'H. Pandya', hand: 'R', role: 'all', skill: 91, bowlType: 'medium' },
      { name: 'K. Pollard', hand: 'R', role: 'all', skill: 88, bowlType: 'medium' },
      { name: 'J. Bumrah', hand: 'R', role: 'bowl', skill: 96, bowlType: 'fast' },
      { name: 'T. Boult', hand: 'R', role: 'bowl', skill: 92, bowlType: 'fast' },
      { name: 'P. Chawla', hand: 'L', role: 'bowl', skill: 85, bowlType: 'legspin' },
      { name: 'A. Madhwal', hand: 'R', role: 'bowl', skill: 83, bowlType: 'fast' },
      { name: 'S. Gopal', hand: 'R', role: 'bowl', skill: 82, bowlType: 'offspin' }
    ]
  },
  {
    id: 'chennai',
    name: 'Chennai Kingsmen',
    short: 'CHE',
    primary: '#f5b700',
    secondary: '#1d4ed8',
    accent: '#111827',
    rating: 91,
    players: [
      { name: 'R. Gaikwad', hand: 'R', role: 'bat', skill: 90 },
      { name: 'D. Conway', hand: 'L', role: 'bat', skill: 91 },
      { name: 'S. Raina', hand: 'L', role: 'bat', skill: 88 },
      { name: 'S. Dube', hand: 'L', role: 'all', skill: 87, bowlType: 'medium' },
      { name: 'M.S. Dev', hand: 'R', role: 'wk', skill: 95 },
      { name: 'R. Jadeja', hand: 'L', role: 'all', skill: 92, bowlType: 'offspin' },
      { name: 'D. Bravo', hand: 'R', role: 'all', skill: 88, bowlType: 'medium' },
      { name: 'M. Ali', hand: 'L', role: 'all', skill: 85, bowlType: 'offspin' },
      { name: 'D. Chahar', hand: 'R', role: 'bowl', skill: 87, bowlType: 'medium' },
      { name: 'M. Pathirana', hand: 'R', role: 'bowl', skill: 90, bowlType: 'fast' },
      { name: 'M. Theekshana', hand: 'R', role: 'bowl', skill: 86, bowlType: 'offspin' }
    ]
  },
  {
    id: 'royal',
    name: 'Royal Titans',
    short: 'RTB',
    primary: '#d90429',
    secondary: '#111827',
    accent: '#f4d35e',
    rating: 90,
    players: [
      { name: 'V. Kohli', hand: 'R', role: 'bat', skill: 96 },
      { name: 'F. Du Plessis', hand: 'R', role: 'bat', skill: 90 },
      { name: 'G. Maxwell', hand: 'R', role: 'all', skill: 91, bowlType: 'offspin' },
      { name: 'R. Patidar', hand: 'R', role: 'bat', skill: 86 },
      { name: 'D. Karthik', hand: 'R', role: 'wk', skill: 87 },
      { name: 'C. Green', hand: 'R', role: 'all', skill: 86, bowlType: 'medium' },
      { name: 'W. Hasaranga', hand: 'R', role: 'bowl', skill: 88, bowlType: 'legspin' },
      { name: 'M. Siraj', hand: 'R', role: 'bowl', skill: 90, bowlType: 'fast' },
      { name: 'J. Hazlewood', hand: 'L', role: 'bowl', skill: 91, bowlType: 'fast' },
      { name: 'H. Patel', hand: 'R', role: 'bowl', skill: 86, bowlType: 'medium' },
      { name: 'Y. Dayal', hand: 'R', role: 'bowl', skill: 82, bowlType: 'medium' }
    ]
  },
  {
    id: 'delhi',
    name: 'Delhi Thunder',
    short: 'DEL',
    primary: '#2563eb',
    secondary: '#ef4444',
    accent: '#e0f2fe',
    rating: 86,
    players: [
      { name: 'D. Warner', hand: 'L', role: 'bat', skill: 92 },
      { name: 'P. Shaw', hand: 'R', role: 'bat', skill: 85 },
      { name: 'R. Pant', hand: 'L', role: 'wk', skill: 91 },
      { name: 'M. Marsh', hand: 'R', role: 'all', skill: 88, bowlType: 'medium' },
      { name: 'T. Stubbs', hand: 'R', role: 'bat', skill: 85 },
      { name: 'A. Patel', hand: 'L', role: 'all', skill: 87, bowlType: 'offspin' },
      { name: 'K. Yadav', hand: 'L', role: 'bowl', skill: 90, bowlType: 'legspin' },
      { name: 'K. Rabada', hand: 'L', role: 'bowl', skill: 91, bowlType: 'fast' },
      { name: 'A. Nortje', hand: 'R', role: 'bowl', skill: 90, bowlType: 'fast' },
      { name: 'I. Sharma', hand: 'R', role: 'bowl', skill: 84, bowlType: 'fast' },
      { name: 'K. Ahmed', hand: 'R', role: 'bowl', skill: 83, bowlType: 'medium' }
    ]
  },
  {
    id: 'sydney',
    name: 'Sydney Wave',
    short: 'SYD',
    primary: '#059669',
    secondary: '#fbbf24',
    accent: '#fef3c7',
    rating: 93,
    players: [
      { name: 'T. Head', hand: 'L', role: 'bat', skill: 93 },
      { name: 'M. Wade', hand: 'L', role: 'wk', skill: 86 },
      { name: 'S. Smith', hand: 'R', role: 'bat', skill: 92 },
      { name: 'M. Labuschagne', hand: 'R', role: 'bat', skill: 88 },
      { name: 'M. Stoinis', hand: 'R', role: 'all', skill: 88, bowlType: 'medium' },
      { name: 'T. David', hand: 'R', role: 'bat', skill: 89 },
      { name: 'P. Cummins', hand: 'R', role: 'bowl', skill: 94, bowlType: 'fast' },
      { name: 'M. Starc', hand: 'L', role: 'bowl', skill: 95, bowlType: 'fast' },
      { name: 'A. Zampa', hand: 'R', role: 'bowl', skill: 90, bowlType: 'legspin' },
      { name: 'N. Ellis', hand: 'R', role: 'bowl', skill: 86, bowlType: 'medium' },
      { name: 'S. Abbott', hand: 'R', role: 'bowl', skill: 84, bowlType: 'fast' }
    ]
  },
  {
    id: 'london',
    name: 'London Lions',
    short: 'LON',
    primary: '#e11d48',
    secondary: '#1e3a8a',
    accent: '#ffffff',
    rating: 91,
    players: [
      { name: 'J. Buttler', hand: 'R', role: 'wk', skill: 94 },
      { name: 'P. Salt', hand: 'R', role: 'bat', skill: 88 },
      { name: 'H. Brook', hand: 'R', role: 'bat', skill: 89 },
      { name: 'B. Stokes', hand: 'L', role: 'all', skill: 93, bowlType: 'medium' },
      { name: 'L. Livingstone', hand: 'R', role: 'all', skill: 87, bowlType: 'legspin' },
      { name: 'S. Curran', hand: 'L', role: 'all', skill: 88, bowlType: 'medium' },
      { name: 'J. Archer', hand: 'R', role: 'bowl', skill: 93, bowlType: 'fast' },
      { name: 'M. Wood', hand: 'R', role: 'bowl', skill: 92, bowlType: 'fast' },
      { name: 'A. Rashid', hand: 'R', role: 'bowl', skill: 90, bowlType: 'legspin' },
      { name: 'C. Woakes', hand: 'R', role: 'bowl', skill: 87, bowlType: 'medium' },
      { name: 'R. Topley', hand: 'R', role: 'bowl', skill: 85, bowlType: 'fast' }
    ]
  },
  {
    id: 'cape',
    name: 'Cape Hawks',
    short: 'CAP',
    primary: '#16a34a',
    secondary: '#171717',
    accent: '#facc15',
    rating: 89,
    players: [
      { name: 'Q. de Kock', hand: 'L', role: 'wk', skill: 92 },
      { name: 'R. Hendricks', hand: 'R', role: 'bat', skill: 86 },
      { name: 'A. Markram', hand: 'R', role: 'all', skill: 89, bowlType: 'offspin' },
      { name: 'H. Klaasen', hand: 'R', role: 'bat', skill: 94 },
      { name: 'D. Miller', hand: 'L', role: 'bat', skill: 91 },
      { name: 'M. Jansen', hand: 'L', role: 'all', skill: 87, bowlType: 'fast' },
      { name: 'K. Maharaj', hand: 'R', role: 'bowl', skill: 88, bowlType: 'offspin' },
      { name: 'L. Ngidi', hand: 'R', role: 'bowl', skill: 87, bowlType: 'fast' },
      { name: 'G. Coetzee', hand: 'R', role: 'bowl', skill: 88, bowlType: 'fast' },
      { name: 'T. Shamsi', hand: 'R', role: 'bowl', skill: 86, bowlType: 'legspin' },
      { name: 'D. Pretorius', hand: 'R', role: 'bowl', skill: 83, bowlType: 'medium' }
    ]
  },
  {
    id: 'auckland',
    name: 'Auckland Storms',
    short: 'AUC',
    primary: '#0f172a',
    secondary: '#38bdf8',
    accent: '#f8fafc',
    rating: 88,
    players: [
      { name: 'F. Allen', hand: 'R', role: 'bat', skill: 86 },
      { name: 'K. Williamson', hand: 'R', role: 'bat', skill: 94 },
      { name: 'R. Ravindra', hand: 'L', role: 'all', skill: 89, bowlType: 'offspin' },
      { name: 'D. Mitchell', hand: 'R', role: 'all', skill: 88, bowlType: 'medium' },
      { name: 'G. Phillips', hand: 'R', role: 'wk', skill: 87 },
      { name: 'J. Neesham', hand: 'L', role: 'all', skill: 84, bowlType: 'medium' },
      { name: 'M. Santner', hand: 'L', role: 'bowl', skill: 88, bowlType: 'offspin' },
      { name: 'L. Ferguson', hand: 'R', role: 'bowl', skill: 90, bowlType: 'fast' },
      { name: 'M. Henry', hand: 'R', role: 'bowl', skill: 88, bowlType: 'fast' },
      { name: 'T. Southee', hand: 'R', role: 'bowl', skill: 87, bowlType: 'medium' },
      { name: 'I. Sodhi', hand: 'R', role: 'bowl', skill: 85, bowlType: 'legspin' }
    ]
  }
];

export const VENUES = {
  street: {
    id: 'street',
    name: 'Old Lane Gully Ground',
    boundaryRadius: 46,
    grassColor1: '#4c9436',
    grassColor2: '#42842e',
    crowdDensity: 0.25,
    tierCount: 0,
    style: 'street',
    defaultTime: 'day'
  },
  club: {
    id: 'club',
    name: 'Oakridge Club Park',
    boundaryRadius: 56,
    grassColor1: '#2f8c3e',
    grassColor2: '#277a35',
    crowdDensity: 0.4,
    tierCount: 1,
    style: 'club',
    defaultTime: 'day'
  },
  state: {
    id: 'state',
    name: 'Metro State Stadium',
    boundaryRadius: 62,
    grassColor1: '#228b3b',
    grassColor2: '#1b7a32',
    crowdDensity: 0.65,
    tierCount: 2,
    style: 'stadium',
    defaultTime: 'dusk'
  },
  national: {
    id: 'national',
    name: 'Apex National Arena',
    boundaryRadius: 66,
    grassColor1: '#1d8338',
    grassColor2: '#166f2e',
    crowdDensity: 0.85,
    tierCount: 2,
    style: 'stadium',
    defaultTime: 'night'
  },
  world: {
    id: 'world',
    name: 'Grand Sovereign Bowl',
    boundaryRadius: 70,
    grassColor1: '#19873d',
    grassColor2: '#147232',
    crowdDensity: 1.0,
    tierCount: 3,
    style: 'world',
    defaultTime: 'night'
  }
};

export const DIFFICULTY_LEVELS = [
  { id: 'rookie', label: 'Rookie (Easy)', short: 'ROOKIE', value: 0.28, color: '#10b981', desc: 'Slower pace · Huge sweet spot' },
  { id: 'amateur', label: 'Amateur (Medium)', short: 'AMATEUR', value: 0.52, color: '#38bdf8', desc: 'Balanced speed · Fair fielding' },
  { id: 'pro', label: 'Pro (Hard)', short: 'PRO', value: 0.76, color: '#f59e0b', desc: 'Fast swing & spin · Sharp catches' },
  { id: 'legend', label: 'Legend (Extreme)', short: 'LEGEND', value: 0.95, color: '#ff3b30', desc: '150 km/h · Elite yorkers & fielders' }
];

export const CAREER_LEVELS = [
  {
    level: 1,
    id: 'street',
    diffTag: 'ROOKIE · EASY',
    title: 'Street Cricket',
    subtitle: 'Small gully ground · Easy bowling · Learn timing',
    venue: 'street',
    timeOfDay: 'day',
    opponentId: 'delhi',
    overs: 2,
    target: 10,
    wickets: 5,
    difficulty: 0.25,
    fieldPreset: 'street',
    rewardXP: 150,
    rewardCoins: 200,
    tips: 'Aim straight or cover and press SPACE when the glowing meter enters the green zone!'
  },
  {
    level: 2,
    id: 'club',
    diffTag: 'AMATEUR · MEDIUM',
    title: 'Club Cricket',
    subtitle: 'Park ground · Medium pace AI · Rotating fields',
    venue: 'club',
    timeOfDay: 'day',
    opponentId: 'auckland',
    overs: 2,
    target: 16,
    wickets: 4,
    difficulty: 0.45,
    fieldPreset: 'balanced',
    rewardXP: 250,
    rewardCoins: 350,
    tips: 'Watch the pitch marker! Drive full balls and pull short deliveries.'
  },
  {
    level: 3,
    id: 'state',
    diffTag: 'SEMI-PRO · NORMAL',
    title: 'State Championship',
    subtitle: 'Regional stadium · Faster pace & spin turn',
    venue: 'state',
    timeOfDay: 'dusk',
    opponentId: 'cape',
    overs: 2,
    target: 22,
    wickets: 4,
    difficulty: 0.65,
    fieldPreset: 'defensive',
    rewardXP: 400,
    rewardCoins: 550,
    tips: 'Against spin, use the sweep or step forward to loft straight over mid-off.'
  },
  {
    level: 4,
    id: 'national',
    diffTag: 'PRO · HARD',
    title: 'National Challenge',
    subtitle: 'Floodlit arena · Yorkers, bouncers & swing',
    venue: 'national',
    timeOfDay: 'night',
    opponentId: 'london',
    overs: 2,
    target: 26,
    wickets: 3,
    difficulty: 0.82,
    fieldPreset: 'attacking',
    rewardXP: 600,
    rewardCoins: 850,
    tips: 'Protect your stumps against deadly yorkers! Time lofts carefully in the sweet spot.'
  },
  {
    level: 5,
    id: 'world',
    diffTag: 'LEGEND · EXTREME',
    title: 'World Cricket Final',
    subtitle: 'Packed giant bowl · Elite AI · Trophy awaits!',
    venue: 'world',
    timeOfDay: 'night',
    opponentId: 'sydney',
    overs: 2,
    target: 30,
    wickets: 3,
    difficulty: 0.96,
    fieldPreset: 'world_final',
    rewardXP: 1000,
    rewardCoins: 2000,
    isFinal: true,
    tips: 'This is for the Championship Trophy! Find gaps, hit clean sixes, and keep wickets in hand.'
  }
];

export const RAGE_CHALLENGES = [
  {
    id: 'last_ball_six',
    title: 'Last-Ball Six',
    tag: 'EXTREME',
    desc: '6 needed off 1 ball! Face a brutal pace yorker. One swing for eternal glory.',
    role: 'bat',
    balls: 1,
    target: 6,
    wickets: 1,
    bowlerType: 'fast',
    forcedVariation: 'yorker',
    fieldPreset: 'defensive',
    difficulty: 0.82,
    venue: 'world',
    timeOfDay: 'night',
    rewardXP: 300
  },
  {
    id: 'defend_six',
    title: 'Defend 6 Runs',
    tag: 'BOWLING',
    desc: 'Final over! AI needs just 6 runs in 6 balls with 4 wickets left. Keep it tight!',
    role: 'bowl',
    balls: 6,
    target: 6,
    wickets: 4,
    fieldPreset: 'defensive',
    difficulty: 0.78,
    venue: 'national',
    timeOfDay: 'night',
    rewardXP: 350
  },
  {
    id: 'twenty_over',
    title: '20-Run Over',
    tag: 'RAGE',
    desc: 'Smash 20+ runs in 6 balls against mixed fast pace and sharp leg-spin!',
    role: 'bat',
    balls: 6,
    target: 20,
    wickets: 2,
    bowlerType: 'mixed',
    fieldPreset: 'defensive',
    difficulty: 0.74,
    venue: 'state',
    timeOfDay: 'dusk',
    rewardXP: 320
  },
  {
    id: 'target_zone',
    title: 'Bullseye Target Zone',
    tag: 'PRECISION',
    desc: 'Glowing target rings appear on the outfield! Hit 3 target zones inside 6 balls.',
    role: 'bat',
    balls: 6,
    target: 3, // targets hit
    isTargetMode: true,
    wickets: 3,
    bowlerType: 'medium',
    fieldPreset: 'balanced',
    difficulty: 0.6,
    venue: 'club',
    timeOfDay: 'day',
    rewardXP: 340
  },
  {
    id: 'field_trap',
    title: 'Unexpected Field Trap',
    tag: 'MIND GAME',
    desc: 'Fielders suddenly shift between deliveries! Score 14 runs in 6 balls with 2 wickets.',
    role: 'bat',
    balls: 6,
    target: 14,
    wickets: 2,
    bowlerType: 'mixed',
    dynamicFieldTrap: true,
    fieldPreset: 'trap_off',
    difficulty: 0.8,
    venue: 'national',
    timeOfDay: 'night',
    rewardXP: 360
  },
  {
    id: 'bouncer_barrage',
    title: 'Bouncer Barrage',
    tag: 'BRUTAL',
    desc: 'Face 6 blistering short-pitched bouncers! Pull & hook your way to 16 runs.',
    role: 'bat',
    balls: 6,
    target: 16,
    wickets: 2,
    bowlerType: 'fast',
    forcedVariation: 'bouncer',
    fieldPreset: 'hook_trap',
    difficulty: 0.84,
    venue: 'world',
    timeOfDay: 'dusk',
    rewardXP: 380
  },
  {
    id: 'hat_trick_hero',
    title: 'Wicket Frenzy',
    tag: 'BOWLING',
    desc: 'Take 2 wickets in 6 balls! Mix yorkers, swing, and spin to shatter their stumps.',
    role: 'bowl',
    balls: 6,
    target: 2, // wickets needed
    isWicketMode: true,
    wickets: 4,
    fieldPreset: 'attacking',
    difficulty: 0.72,
    venue: 'world',
    timeOfDay: 'night',
    rewardXP: 400
  }
];

export const BOWLING_VARIATIONS = {
  fast: [
    { id: 'normal', label: 'Express', speed: 144, color: '#ef4444' },
    { id: 'yorker', label: 'Yorker', speed: 148, color: '#f97316' },
    { id: 'bouncer', label: 'Bouncer', speed: 142, color: '#eab308' },
    { id: 'inswing', label: 'In-Swing', speed: 138, color: '#3b82f6' },
    { id: 'outswing', label: 'Out-Swing', speed: 138, color: '#06b6d4' },
    { id: 'slower', label: 'Slower', speed: 112, color: '#a855f7' }
  ],
  medium: [
    { id: 'normal', label: 'Seam Up', speed: 126, color: '#ef4444' },
    { id: 'yorker', label: 'Yorker', speed: 129, color: '#f97316' },
    { id: 'inswing', label: 'In-Swing', speed: 124, color: '#3b82f6' },
    { id: 'outswing', label: 'Out-Swing', speed: 124, color: '#06b6d4' },
    { id: 'slower', label: 'Cutter', speed: 102, color: '#a855f7' },
    { id: 'bouncer', label: 'Short', speed: 122, color: '#eab308' }
  ],
  offspin: [
    { id: 'normal', label: 'Off Break', speed: 88, color: '#10b981' },
    { id: 'armball', label: 'Arm Ball', speed: 94, color: '#3b82f6' },
    { id: 'flighted', label: 'Flighted', speed: 80, color: '#f59e0b' },
    { id: 'yorker', label: 'Flat Dart', speed: 96, color: '#f97316' },
    { id: 'doosra', label: 'Doosra', speed: 86, color: '#ec4899' }
  ],
  legspin: [
    { id: 'normal', label: 'Leg Break', speed: 84, color: '#10b981' },
    { id: 'googly', label: 'Googly', speed: 86, color: '#ec4899' },
    { id: 'flighted', label: 'Tossed Up', speed: 78, color: '#f59e0b' },
    { id: 'flipper', label: 'Flipper', speed: 93, color: '#3b82f6' },
    { id: 'yorker', label: 'Slider', speed: 92, color: '#f97316' }
  ]
};

// Field positions defined in normalized radius (fraction of boundary) + angle relative to bowler direction
// Convention: (x, z) for a RIGHT-HANDED batsman (bowler at -Z, batsman at +Z).
// +X is Off-side (right on screen from batting view), -X is Leg-side (left on screen).
// Mirror X for left-handed batsman if desired (automatic in match engine!).
export const FIELD_PRESETS = {
  street: [
    { x: 0.25, z: -0.25, role: 'Point' },
    { x: 0.42, z: -0.45, role: 'Cover' },
    { x: 0.16, z: -0.58, role: 'Mid-off' },
    { x: -0.18, z: -0.56, role: 'Mid-on' },
    { x: -0.40, z: -0.22, role: 'Mid-wkt' },
    { x: -0.28, z: 0.20, role: 'Sq Leg' },
    { x: 0.16, z: 0.24, role: 'Slip' },
    { x: 0.48, z: 0.08, role: 'Gully' },
    { x: -0.12, z: 0.56, role: 'Fine Leg' }
  ],
  balanced: [
    { x: 0.14, z: 0.34, role: 'Slip' },
    { x: 0.38, z: 0.08, role: 'Point' },
    { x: 0.56, z: -0.34, role: 'Extra Cover' },
    { x: 0.22, z: -0.52, role: 'Mid-off' },
    { x: -0.24, z: -0.78, role: 'Long-on' },
    { x: -0.58, z: -0.30, role: 'Mid-wkt' },
    { x: -0.82, z: 0.06, role: 'Deep Sq Leg' },
    { x: -0.34, z: 0.58, role: 'Fine Leg' },
    { x: 0.72, z: -0.56, role: 'Deep Cover' }
  ],
  attacking: [
    { x: 0.12, z: 0.28, role: '1st Slip' },
    { x: 0.22, z: 0.24, role: '2nd Slip' },
    { x: 0.32, z: 0.12, role: 'Gully' },
    { x: 0.36, z: -0.18, role: 'Cover' },
    { x: 0.18, z: -0.38, role: 'Mid-off' },
    { x: -0.18, z: -0.38, role: 'Mid-on' },
    { x: -0.32, z: -0.12, role: 'Mid-wkt' },
    { x: -0.28, z: 0.14, role: 'Short Leg' },
    { x: -0.62, z: 0.52, role: 'Fine Leg' }
  ],
  defensive: [
    { x: 0.26, z: -0.88, role: 'Long-off' },
    { x: -0.26, z: -0.88, role: 'Long-on' },
    { x: 0.74, z: -0.52, role: 'Deep Cover' },
    { x: -0.74, z: -0.52, role: 'Deep Mid-wkt' },
    { x: 0.88, z: 0.04, role: 'Deep Point' },
    { x: -0.88, z: 0.06, role: 'Deep Sq Leg' },
    { x: 0.62, z: 0.64, role: 'Third Man' },
    { x: -0.62, z: 0.64, role: 'Deep Fine' },
    { x: 0.30, z: -0.32, role: 'Ring Cover' }
  ],
  world_final: [
    { x: 0.14, z: 0.30, role: 'Slip' },
    { x: 0.30, z: -0.88, role: 'Long-off' },
    { x: -0.26, z: -0.88, role: 'Long-on' },
    { x: 0.82, z: -0.36, role: 'Deep Cover' },
    { x: -0.80, z: -0.34, role: 'Deep Mid-wkt' },
    { x: 0.56, z: -0.12, role: 'Point' },
    { x: -0.84, z: 0.18, role: 'Deep Sq Leg' },
    { x: 0.64, z: 0.58, role: 'Third Man' },
    { x: -0.36, z: -0.36, role: 'Mid-on' }
  ],
  trap_off: [
    { x: 0.14, z: 0.26, role: '1st Slip' },
    { x: 0.32, z: -0.10, role: 'Point' },
    { x: 0.52, z: -0.32, role: 'Cover' },
    { x: 0.78, z: -0.44, role: 'Deep Cover' },
    { x: 0.84, z: -0.10, role: 'Deep Point' },
    { x: 0.28, z: -0.86, role: 'Long-off' },
    { x: 0.62, z: 0.58, role: 'Third Man' },
    { x: -0.22, z: -0.52, role: 'Mid-on' },
    { x: -0.58, z: -0.24, role: 'Mid-wkt' }
  ],
  trap_leg: [
    { x: -0.14, z: 0.26, role: 'Leg Slip' },
    { x: -0.32, z: 0.04, role: 'Short Leg' },
    { x: -0.54, z: -0.22, role: 'Mid-wkt' },
    { x: -0.82, z: -0.36, role: 'Deep Mid-wkt' },
    { x: -0.86, z: 0.08, role: 'Deep Sq Leg' },
    { x: -0.30, z: -0.86, role: 'Long-on' },
    { x: -0.60, z: 0.56, role: 'Fine Leg' },
    { x: 0.26, z: -0.48, role: 'Mid-off' },
    { x: 0.68, z: -0.32, role: 'Cover' }
  ],
  hook_trap: [
    { x: -0.86, z: 0.14, role: 'Deep Sq Leg' },
    { x: -0.68, z: 0.58, role: 'Deep Fine' },
    { x: -0.78, z: -0.34, role: 'Deep Mid-wkt' },
    { x: -0.30, z: 0.22, role: 'Short Leg' },
    { x: 0.16, z: 0.30, role: 'Slip' },
    { x: 0.68, z: 0.56, role: 'Third Man' },
    { x: 0.42, z: -0.26, role: 'Cover' },
    { x: 0.24, z: -0.82, role: 'Long-off' },
    { x: -0.22, z: -0.82, role: 'Long-on' }
  ]
};

export const SHOT_TYPES = [
  { id: 'defensive', label: 'Block', key: '1', angle: 0, loftDefault: false, power: 0.28 },
  { id: 'straight', label: 'Straight', key: '2', angle: 0, loftDefault: false, power: 1.0 },
  { id: 'cover', label: 'Cover', key: '3', angle: 0.65, loftDefault: false, power: 0.96 },
  { id: 'pull', label: 'Pull', key: '4', angle: -0.95, loftDefault: false, power: 1.02 },
  { id: 'hook', label: 'Hook', key: '5', angle: -1.42, loftDefault: true, power: 1.05 },
  { id: 'sweep', label: 'Sweep', key: '6', angle: -1.18, loftDefault: false, power: 0.88 },
  { id: 'loft', label: 'Loft Six', key: '7', angle: 0, loftDefault: true, power: 1.18 }
];

export const COMMENTARY = {
  six: [
    'MASSIVE! Launched deep into the stands for SIX!',
    'PURE TIMING! That ball has left the building — SIX runs!',
    'BOOM! Dispatched with absolute disdain over the rope!',
    'What a CRACKER! The crowd erupts as it sails for a huge SIX!',
    'Sent into orbit! Unbelievable power off the middle of the bat!'
  ],
  four: [
    'Pierces the gap like a tracer bullet! FOUR runs!',
    'Glorious stroke! Races away across the lush outfield to the fence.',
    'Textbook timing! One bounce and into the advertising boards — FOUR!',
    'Found the gap brilliantly! Effortless boundary.',
    'Crisp sound off the willow — four more to the total!'
  ],
  single: [
    'Nudged into the gap for a quick single.',
    'Good running between the wickets, rotates the strike.',
    'Tucked away softly for one run.',
    'Clever placement keeps the scoreboard ticking.'
  ],
  double: [
    'Excellent hustle! They push back comfortably for two!',
    'Driven deep into the pocket, easy couple of runs.',
    'Great fitness between the creases — two runs added.'
  ],
  dot: [
    'Solid defense, no run.',
    'Beaten! Good channel bowling keeps the pressure on.',
    'Straight to the fielder — dot ball.',
    'Tight line and length, batsman respects that delivery.'
  ],
  bowled: [
    'BOWLED HIM! Timber shattered, bails flying everywhere!',
    'CLEAN BOWLED! Right through the gate — absolute jaffa!',
    'CRASH! Off-stump uprooted! What a peach of a delivery!'
  ],
  caught: [
    'CAUGHT! Straight into safe hands — huge breakthrough!',
    'In the air... AND TAKEN! Brilliant grab in the deep!',
    'Mistimed loft! The fielder settles underneath and makes no mistake.'
  ],
  runout: [
    'RUN OUT! Direct throw catches the batsman short of the crease!',
    'Heartbreak! Brilliant fielding beats the dive!',
    'Mix-up in the middle and the bails are whipped off — OUT!'
  ],
  wide: [
    'Wide ball! Too far outside the tramline, extra run.',
    'Strays down the wrong line — umpire stretches both arms.'
  ],
  noball: [
    'NO BALL! Overstepped the popping crease — FREE HIT coming up!',
    'Umpire calls NO BALL! Huge bonus with a Free Hit next delivery!'
  ],
  freehit_saved: [
    'Saved by the FREE HIT! Cannot be dismissed that way!',
    'What a lucky escape on the Free Hit delivery!'
  ],
  dropped: [
    'OH! Tough chance put down! Batsman gets a lifeline!',
    'Just bursts through the diving fielder’s fingertips!'
  ],
  target_hit: [
    'BULLSEYE! Smashed straight through the target zone!',
    'WHAT PRECISION! Target ring obliterated!'
  ]
};

export function pickCommentary(category) {
  const arr = COMMENTARY[category] || COMMENTARY.dot;
  return arr[Math.floor(Math.random() * arr.length)];
}
