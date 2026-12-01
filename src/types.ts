export type GameMode = 'match_race' | 'trick_attack' | 'freeride' | 'academy';

export type WeatherType = 'sunny' | 'sunset' | 'snowfall' | 'blizzard' | 'night';

export interface RiderStats {
  id: string;
  name: string;
  nickname: string;
  country: string;
  avatar: string;
  color: string;
  suitColor: string;
  topSpeed: number; // 1-10
  acceleration: number; // 1-10
  carving: number; // 1-10
  jumpPop: number; // 1-10
  spinRate: number; // 1-10
  specialAbility: string;
  specialAbilityDesc: string;
  description: string;
  unlocked?: boolean;
  price?: number;
}

export interface SnowboardStats {
  id: string;
  name: string;
  type: string;
  color: string;
  accentColor: string;
  speedBonus: number;
  carveBonus: number;
  popBonus: number;
  spinBonus: number;
  specialAbility?: string;
  specialAbilityDesc?: string;
  unlocked: boolean;
  price?: number;
}

export interface Trick {
  name: string;
  basePoints: number;
  type: 'grab' | 'spin' | 'flip' | 'grind' | 'special';
  description: string;
  commandHint?: string;
}

export interface PerformedTrick {
  name: string;
  points: number;
  multiplier: number;
  landingQuality: 'PERFECT' | 'CLEAN' | 'SKETCHY' | 'WIPEOUT';
}

export interface HighScoreRecord {
  id: string;
  playerName: string;
  riderName: string;
  mode: GameMode;
  score: number;
  timeMs: number;
  maxCombo: number;
  bestTrick: string;
  date: string;
}

export interface CourseConfig {
  id: string;
  name: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Expert' | 'Extreme';
  lengthMeters: number;
  slopeAngleDeg: number;
  hasHalfpipe: boolean;
  hasGates: boolean;
  description: string;
  bgGradient: string;
}

export interface AIRival {
  id: string;
  rider: RiderStats;
  distanceProgress: number; // 0 to course length
  lateralPos: number; // -15 to +15
  speed: number;
  rank: number;
}
