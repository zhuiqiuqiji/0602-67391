export type GameState = 'idle' | 'running' | 'jumping' | 'landed' | 'fouled'

export type AirAction = 'none' | 'hang' | 'tuck' | 'stride'

export type GameMode =
  | 'menu'
  | 'solo'
  | 'training'
  | 'versus'
  | 'championship'
  | 'online'

export type TrainingDrill = 'rhythm' | 'power' | 'landing'

export type AIDifficulty = 'easy' | 'normal' | 'hard' | 'pro'

export type ChampionshipStage = 'qualifying' | 'final' | 'finished'

export interface ATHLETE {
  id: string
  name: string
  country: string
  countryCode: string
  flag: string
  pb: number
  sb: number
  jersey: string
  color: string
}

export interface MatchResult {
  athleteId: string
  distances: (number | null)[]
  foulFlags: boolean[]
  windReadings: number[]
  best: number | null
  validBest: number | null
}

export const PHYSICS = {
  GRAVITY: 0.6,
  MAX_RUN_SPEED: 14,
  RUN_ACCELERATION: 0.15,
  JUMP_ANGLE_MIN: 32,
  JUMP_ANGLE_MAX: 58,
  JUMP_ANGLE_OPTIMAL: 43,
  PIXELS_PER_METER: 50,
  AIR_ACTION_MULTIPLIER_HANG: 1.06,
  AIR_ACTION_MULTIPLIER_TUCK: 1.10,
  AIR_ACTION_MULTIPLIER_STRIDE: 1.16,
  TARGET_FPS: 60,
  WIND_INFLUENCE: 0.08,
  LANDING_BODY_FORWARD_BONUS: 0.98,
  TAKE_OFF_TIMING_BONUS: 1.02,
  WORLD_RECORD_MEN: 8.95,
  WIND_AID_LEGAL_LIMIT: 2.0,
}

export const SCENE = {
  GROUND_HEIGHT: 120,
  TRACK_WIDTH: 800,
  TAKE_OFF_BOARD_WIDTH: 20,
  SAND_PIT_WIDTH: 500,
  START_OFFSET: 80,
  TAKE_OFF_BOARD_POSITION: 600,
}

export const ANIMATION = {
  RUN_FRAME_COUNT: 4,
  FRAME_INTERVAL: 6,
}

export const COLORS = {
  SKY_TOP: '#4FC3F7',
  SKY_BOTTOM: '#FFB74D',
  TRACK: '#E53935',
  TRACK_LINE: '#FFFFFF',
  SAND_PIT: '#FDD835',
  SAND_PIT_DARK: '#F9A825',
  GRASS: '#66BB6A',
  GRASS_DARK: '#43A047',
  TAKE_OFF_BOARD: '#FFFFFF',
  TAKE_OFF_LINE: '#E53935',
  ATHLETE_SKIN: '#FFCC80',
  ATHLETE_CLOTHES: '#E53935',
  ATHLETE_SHOES: '#333333',
  ATHLETE_HAIR: '#3E2723',
  ACCENT: '#667eea',
  GOLD: '#FFD700',
  SILVER: '#C0C0C0',
  BRONZE: '#CD7F32',
}

export const WIND = {
  MIN: -3.5,
  MAX: 3.5,
  LEGAL_LIMIT: 2.0,
}

export const AI = {
  easy: { runFactor: 0.78, angleVariance: 8, foulRate: 0.18, actionRate: 0.5 },
  normal: { runFactor: 0.88, angleVariance: 5, foulRate: 0.10, actionRate: 0.7 },
  hard: { runFactor: 0.95, angleVariance: 3, foulRate: 0.05, actionRate: 0.85 },
  pro: { runFactor: 1.00, angleVariance: 2, foulRate: 0.03, actionRate: 0.95 },
}

export const AIR_ACTION_INFO: Record<Exclude<AirAction, 'none'>, { label: string; hotkey: string; desc: string }> = {
  hang: {
    label: '蹲踞式',
    hotkey: '↑ / W',
    desc: '适合初学者，稳定',
  },
  tuck: {
    label: '挺身式',
    hotkey: '↓ / S',
    desc: '平衡型，适度加成',
  },
  stride: {
    label: '走步式',
    hotkey: '→ / D',
    desc: '职业选手用，最大加成',
  },
}

export const TRAINING_DRILL_INFO: Record<TrainingDrill, { title: string; desc: string; goal: string }> = {
  rhythm: {
    title: '助跑节奏',
    desc: '在节奏点精确踩踏，培养步频稳定性',
    goal: '踩中 5 个节奏标记',
  },
  power: {
    title: '起跳力量',
    desc: '力量条达到绿色区间时起跳',
    goal: '在绿色精确区释放',
  },
  landing: {
    title: '落地技巧',
    desc: '落地瞬间前倾，最大化成绩修正',
    goal: '身体前倾完美落地',
  },
}

export const ATHLETES_POOL: ATHLETE[] = [
  { id: 'p1', name: 'M. POWELL', country: 'USA', countryCode: 'US', flag: '🇺🇸', pb: 8.95, sb: 8.64, jersey: 'MJP', color: '#1E3A8A' },
  { id: 'p2', name: 'M. LEWIS', country: 'USA', countryCode: 'US', flag: '🇺🇸', pb: 8.91, sb: 8.70, jersey: 'CAR', color: '#B91C1C' },
  { id: 'p3', name: 'R. WHO', country: 'CUB', countryCode: 'CU', flag: '🇨🇺', pb: 8.71, sb: 8.58, jersey: 'IVN', color: '#15803D' },
  { id: 'p4', name: 'I. PEDROSO', country: 'CUB', countryCode: 'CU', flag: '🇨🇺', pb: 8.74, sb: 8.52, jersey: 'IPE', color: '#7C2D12' },
  { id: 'p5', name: 'J. GALFORD', country: 'GBR', countryCode: 'GB', flag: '🇬🇧', pb: 8.51, sb: 8.30, jersey: 'JOG', color: '#166534' },
  { id: 'p6', name: 'L. BURRELL', country: 'USA', countryCode: 'US', flag: '🇺🇸', pb: 8.68, sb: 8.50, jersey: 'LAB', color: '#BE185D' },
  { id: 'p7', name: '王嘉男', country: 'CHN', countryCode: 'CN', flag: '🇨🇳', pb: 8.47, sb: 8.36, jersey: 'WJN', color: '#DC2626' },
  { id: 'p8', name: '石雨豪', country: 'CHN', countryCode: 'CN', flag: '🇨🇳', pb: 8.43, sb: 8.18, jersey: 'SYH', color: '#0369A1' },
  { id: 'p9', name: 'T. GAILE', country: 'AUS', countryCode: 'AU', flag: '🇦🇺', pb: 8.54, sb: 8.41, jersey: 'HTG', color: '#312E81' },
  { id: 'p10', name: 'K. SAITAMA', country: 'JPN', countryCode: 'JP', flag: '🇯🇵', pb: 8.42, sb: 8.15, jersey: 'KSK', color: '#14B8A6' },
  { id: 'p11', name: 'M. TESSAMA', country: 'RSA', countryCode: 'ZA', flag: '🇿🇦', pb: 8.65, sb: 8.51, jersey: 'LM', color: '#A21CAF' },
  { id: 'p12', name: 'J. BAKER', country: 'CAN', countryCode: 'CA', flag: '🇨🇦', pb: 8.59, sb: 8.34, jersey: 'DRB', color: '#0891B2' },
]

export const CHAMPIONSHIP = {
  QUALIFYING_ROUNDS: 3,
  QUALIFYING_TOP: 8,
  QUALIFYING_STANDARD: 8.15,
  FINAL_ROUNDS: 6,
  PARTICIPANTS: 12,
  HOST: '布达佩斯 2025 世界田径锦标赛',
}

export const STORAGE_KEY = 'long_jump_best_record'
export const STORAGE_KEY_PERSONAL_BEST = 'long_jump_personal_best'

export const PLAYER_ATHLETE: ATHLETE = {
  id: 'player',
  name: 'YOU',
  country: 'CHN',
  countryCode: 'CN',
  flag: '🇨🇳',
  pb: 0,
  sb: 0,
  jersey: 'YOU',
  color: '#E53935',
}
