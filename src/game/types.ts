export type InputModeSetting = 'auto' | 'desktop' | 'touch';
export type ActiveInputMode = 'desktop' | 'touch';
export type LanguageCode = 'en' | 'es';

export type BiomeId = 'sandstone' | 'verdant' | 'mosaic' | 'basalt';

export type UpgradeId = 'reach' | 'weight' | 'magnet' | 'stability';

export type RelicFamily = 'chisel' | 'lodestone' | 'gyro' | 'idol';

export type RelicTier = 1 | 2 | 3 | 4 | 5;

export type CrateId = 'wooden' | 'brass' | 'royal';

export type RunPhase =
  | 'READY'       // Core suspended on rig, aiming ready, zero-friction start
  | 'DIVING'      // Core launched / swinging / smashing through blocks
  | 'EXTRACTING'  // Reeling back up to surface to bank loot
  | 'COLLAPSE'    // 5-second decision state when Instability hits 100% or Timer hits 0
  | 'SUMMARY';    // Clean post-extraction haul breakdown

export interface UpgradeLevels {
  reach: number;
  weight: number;
  magnet: number;
  stability: number;
}

export type CrateInventory = Record<CrateId, number>;

export type RelicInventory = Record<string, number>; // key: `${RelicFamily}_${RelicTier}`

export interface PlayerSettings {
  muted: boolean;
  inputMode: InputModeSetting;
  screenShake: boolean;
  language: LanguageCode;
}

export interface SaveState {
  version: number;
  gold: number;
  shards: number;
  totalGoldEarned: number;
  runsCompleted: number;
  maxDepthReached: number;
  selectedBiome: BiomeId;
  unlockedBiomes: BiomeId[];
  upgrades: UpgradeLevels;
  relics: RelicInventory;
  crates: CrateInventory;
  discoveredCodex: string[];
  prestigeSeals: number;
  settings: PlayerSettings;
}

export interface BiomeDef {
  id: BiomeId;
  name: string;
  subtitle: string;
  unlockDepth: number;
  startDepthMeters: number;
  valueMultiplier: number;
  hardnessMultiplier: number;
  skyTop: string;
  skyBottom: string;
  wallDark: string;
  wallLight: string;
  rockPrimary: string;
  rockSecondary: string;
  rockHard: string;
  veinAccent: string;
  ambientDust: string;
}

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  shortStat: string;
  description: string;
  baseCost: number;
  costScale: number;
  maxLevel: number;
}

export interface RelicFamilyDef {
  id: RelicFamily;
  name: string;
  statLabel: string;
  color: string;
  accent: string;
  bonusPerUnitTier1: number; // percentage points
}

export interface CrateDef {
  id: CrateId;
  name: string;
  shardCost: number;
  description: string;
  odds: Record<RelicTier, number>; // sums to 100
}

export interface CodexArtifactDef {
  id: string;
  name: string;
  biome: BiomeId;
  bonusText: string;
  goldBonusPct: number;
  damageBonusPct: number;
  stabilityBonusPct: number;
  lore: string;
}

export interface RunStats {
  phase: RunPhase;
  runGold: number;
  runShards: number;
  runCrates: number;
  runLootCount: number;
  runDepthMeters: number;
  maxRunDepthMeters: number;
  timeRemaining: number;
  maxTime: number;
  instability: number; // 0 to 100
  slamCooldown: number; // 0 to 1 normalized (0 = ready)
  collapseTimer: number; // 5.0 down to 0
  blocksBroken: number;
  newCodexId: string | null;
  lastOutcome: 'extracted' | 'salvaged' | 'rescued' | null;
}
