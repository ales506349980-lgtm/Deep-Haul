import {
  BiomeDef,
  BiomeId,
  CodexArtifactDef,
  CrateDef,
  CrateId,
  RelicFamily,
  RelicFamilyDef,
  RelicTier,
  SaveState,
  UpgradeDef,
  UpgradeId,
} from './types';

export const SAVE_STORAGE_KEY = 'quarry_rush_relic_forge_v1';

export const BIOMES: Record<BiomeId, BiomeDef> = {
  sandstone: {
    id: 'sandstone',
    name: 'Sunlit Sandstone',
    subtitle: 'Warm limestone terraces & amber pockets',
    unlockDepth: 0,
    startDepthMeters: 0,
    valueMultiplier: 1.0,
    hardnessMultiplier: 1.0,
    skyTop: '#F3D7A5',
    skyBottom: '#D69F64',
    wallDark: '#473222',
    wallLight: '#6F4E33',
    rockPrimary: '#C68B59',
    rockSecondary: '#AD7143',
    rockHard: '#7D5438',
    veinAccent: '#F59E0B',
    ambientDust: 'rgba(255, 224, 168, 0.45)',
  },
  verdant: {
    id: 'verdant',
    name: 'Verdant Root Cavern',
    subtitle: 'Moss-bound slate & malachite seams',
    unlockDepth: 65,
    startDepthMeters: 65,
    valueMultiplier: 2.3,
    hardnessMultiplier: 1.85,
    skyTop: '#BBD1B4',
    skyBottom: '#6D8D6E',
    wallDark: '#263529',
    wallLight: '#3F5643',
    rockPrimary: '#5D7A5E',
    rockSecondary: '#47624A',
    rockHard: '#38463B',
    veinAccent: '#34D399',
    ambientDust: 'rgba(187, 247, 208, 0.35)',
  },
  mosaic: {
    id: 'mosaic',
    name: 'Sunken Mosaic Vault',
    subtitle: 'Terracotta masonry & lapis shrines',
    unlockDepth: 145,
    startDepthMeters: 145,
    valueMultiplier: 5.2,
    hardnessMultiplier: 3.3,
    skyTop: '#D7B99D',
    skyBottom: '#8C624A',
    wallDark: '#2E2634',
    wallLight: '#4C3D52',
    rockPrimary: '#9B5F4B',
    rockSecondary: '#7B4A3C',
    rockHard: '#494258',
    veinAccent: '#60A5FA',
    ambientDust: 'rgba(253, 224, 171, 0.35)',
  },
  basalt: {
    id: 'basalt',
    name: 'Deep Basalt Core',
    subtitle: 'Volcanic columns & glowing citrine veins',
    unlockDepth: 235,
    startDepthMeters: 235,
    valueMultiplier: 12.0,
    hardnessMultiplier: 6.0,
    skyTop: '#8C5B4D',
    skyBottom: '#3D2724',
    wallDark: '#1F1A1C',
    wallLight: '#382D2E',
    rockPrimary: '#4A3F42',
    rockSecondary: '#372E31',
    rockHard: '#262023',
    veinAccent: '#FB7185',
    ambientDust: 'rgba(251, 146, 60, 0.38)',
  },
};

export const BIOME_ORDER: BiomeId[] = ['sandstone', 'verdant', 'mosaic', 'basalt'];

export const UPGRADES: Record<UpgradeId, UpgradeDef> = {
  reach: {
    id: 'reach',
    name: 'Tether Reach',
    shortStat: 'Max Depth',
    description: 'Extends braided brass cable length to reach richer strata.',
    baseCost: 75,
    costScale: 1.64,
    maxLevel: 35,
  },
  weight: {
    id: 'weight',
    name: 'Core Weight',
    shortStat: 'Impact Damage',
    description: 'Boosts hammer smash power and shockwave rock shatter.',
    baseCost: 65,
    costScale: 1.60,
    maxLevel: 40,
  },
  magnet: {
    id: 'magnet',
    name: 'Magnet Radius',
    shortStat: 'Pull Range',
    description: 'Draws loose gold nuggets and relic shards from farther away.',
    baseCost: 85,
    costScale: 1.62,
    maxLevel: 30,
  },
  stability: {
    id: 'stability',
    name: 'Stability Rig',
    shortStat: 'Timer & Calm',
    description: 'Adds expedition seconds and dampens seismic instability.',
    baseCost: 95,
    costScale: 1.66,
    maxLevel: 30,
  },
};

export const UPGRADE_ORDER: UpgradeId[] = ['reach', 'weight', 'magnet', 'stability'];

export const RELIC_TIERS: Record<
  RelicTier,
  { name: string; badge: string; border: string; bg: string; text: string; multiplier: number }
> = {
  1: {
    name: 'Common',
    badge: 'Stone-Inlaid',
    border: '#8B7968',
    bg: '#2E261F',
    text: '#D6C7B8',
    multiplier: 1,
  },
  2: {
    name: 'Uncommon',
    badge: 'Copper-Bound',
    border: '#C87D4B',
    bg: '#34231A',
    text: '#F2B88D',
    multiplier: 3.3,
  },
  3: {
    name: 'Rare',
    badge: 'Brass-Gilded',
    border: '#D4A138',
    bg: '#332A16',
    text: '#FDE08D',
    multiplier: 11,
  },
  4: {
    name: 'Epic',
    badge: 'Amber-Crowned',
    border: '#D97706',
    bg: '#3D2212',
    text: '#FDBA74',
    multiplier: 36,
  },
  5: {
    name: 'Mythic',
    badge: 'Solar-Heart',
    border: '#E11D48',
    bg: '#3B1620',
    text: '#FDA4AF',
    multiplier: 120,
  },
};

export const RELIC_FAMILIES: Record<RelicFamily, RelicFamilyDef> = {
  chisel: {
    id: 'chisel',
    name: 'Mason Chisel',
    statLabel: 'Impact Damage',
    color: '#D97706',
    accent: '#FDE68A',
    bonusPerUnitTier1: 8,
  },
  lodestone: {
    id: 'lodestone',
    name: 'Lodestone Coil',
    statLabel: 'Magnet Radius',
    color: '#0D9488',
    accent: '#99F6E4',
    bonusPerUnitTier1: 6,
  },
  gyro: {
    id: 'gyro',
    name: 'Brass Gyro',
    statLabel: 'Stability Control',
    color: '#2563EB',
    accent: '#BFDBFE',
    bonusPerUnitTier1: 5,
  },
  idol: {
    id: 'idol',
    name: 'Sunstone Idol',
    statLabel: 'Gold & Shard Yield',
    color: '#CA8A04',
    accent: '#FEF08A',
    bonusPerUnitTier1: 10,
  },
};

export const RELIC_FAMILY_ORDER: RelicFamily[] = ['chisel', 'lodestone', 'gyro', 'idol'];

export const CRATES: Record<CrateId, CrateDef> = {
  wooden: {
    id: 'wooden',
    name: 'Timber Quarry Crate',
    shardCost: 20,
    description: 'Field-packed relics salvaged from upper sandstone strata.',
    odds: { 1: 64, 2: 25, 3: 8.5, 4: 2.2, 5: 0.3 },
  },
  brass: {
    id: 'brass',
    name: 'Brass Vault Crate',
    shardCost: 65,
    description: 'Riveted workshop chest with guaranteed Uncommon+ odds boost.',
    odds: { 1: 30, 2: 42, 3: 20, 4: 6.8, 5: 1.2 },
  },
  royal: {
    id: 'royal',
    name: 'Gilded Charter Crate',
    shardCost: 190,
    description: 'Master guild coffer tuned for Rare, Epic, and Mythic relics.',
    odds: { 1: 0, 2: 35, 3: 42, 4: 18, 5: 5.0 },
  },
};

export const CRATE_ORDER: CrateId[] = ['wooden', 'brass', 'royal'];

export const CODEX_ARTIFACTS: CodexArtifactDef[] = [
  {
    id: 'amber_compass',
    name: 'Amber Sun-Compass',
    biome: 'sandstone',
    bonusText: '+6% Gold Yield',
    goldBonusPct: 6,
    damageBonusPct: 0,
    stabilityBonusPct: 0,
    lore: 'Resin-sealed brass dial used by early mesa surveyors.',
  },
  {
    id: 'carved_scarab',
    name: 'Ochre Quarry Seal',
    biome: 'sandstone',
    bonusText: '+5% Impact Damage',
    goldBonusPct: 0,
    damageBonusPct: 5,
    stabilityBonusPct: 0,
    lore: 'Stamped clay medallion marking an ancient guild shaft.',
  },
  {
    id: 'sand_hourglass',
    name: 'Sandstone Timer',
    biome: 'sandstone',
    bonusText: '+4% Stability Control',
    goldBonusPct: 0,
    damageBonusPct: 0,
    stabilityBonusPct: 4,
    lore: 'Runs smoothly even during minor tremors.',
  },
  {
    id: 'malachite_horn',
    name: 'Malachite Signal Horn',
    biome: 'verdant',
    bonusText: '+8% Gold Yield',
    goldBonusPct: 8,
    damageBonusPct: 0,
    stabilityBonusPct: 0,
    lore: 'Carved greenstone horn carried by cavern timber crews.',
  },
  {
    id: 'root_pick',
    name: 'Ironwood Pickhead',
    biome: 'verdant',
    bonusText: '+7% Impact Damage',
    goldBonusPct: 0,
    damageBonusPct: 7,
    stabilityBonusPct: 0,
    lore: 'Petrified oak haft bound in tarnished copper.',
  },
  {
    id: 'moss_astrolabe',
    name: 'Cavern Astrolabe',
    biome: 'verdant',
    bonusText: '+6% Stability Control',
    goldBonusPct: 0,
    damageBonusPct: 0,
    stabilityBonusPct: 6,
    lore: 'Tracks subterranean air currents with quiet precision.',
  },
  {
    id: 'lapis_tile',
    name: 'Lapis Guild Keystone',
    biome: 'mosaic',
    bonusText: '+10% Gold Yield',
    goldBonusPct: 10,
    damageBonusPct: 0,
    stabilityBonusPct: 0,
    lore: 'Inlaid vault tile speckled with pyrite gold.',
  },
  {
    id: 'terracotta_maul',
    name: 'Gilded Vault Maul',
    biome: 'mosaic',
    bonusText: '+9% Impact Damage',
    goldBonusPct: 0,
    damageBonusPct: 9,
    stabilityBonusPct: 0,
    lore: 'Balanced ceremonial weight repurposed for deep masonry.',
  },
  {
    id: 'mosaic_plumb',
    name: 'Archivist Plumb Bob',
    biome: 'mosaic',
    bonusText: '+7% Stability Control',
    goldBonusPct: 0,
    damageBonusPct: 0,
    stabilityBonusPct: 7,
    lore: 'Keeps tether drops steady through tiled chambers.',
  },
  {
    id: 'citrine_core',
    name: 'Citrine Furnace Heart',
    biome: 'basalt',
    bonusText: '+14% Gold Yield',
    goldBonusPct: 14,
    damageBonusPct: 0,
    stabilityBonusPct: 0,
    lore: 'Warm crystal prism forged under volcanic pressure.',
  },
  {
    id: 'obsidian_anvil',
    name: 'Obsidian Forge Wedge',
    biome: 'basalt',
    bonusText: '+12% Impact Damage',
    goldBonusPct: 0,
    damageBonusPct: 12,
    stabilityBonusPct: 0,
    lore: 'Fractures basalt pillars on contact.',
  },
  {
    id: 'basalt_regulator',
    name: 'Thermal Brass Regulator',
    biome: 'basalt',
    bonusText: '+10% Stability Control',
    goldBonusPct: 0,
    damageBonusPct: 0,
    stabilityBonusPct: 10,
    lore: 'Vents deep-shaft heat away from the primary winch.',
  },
];

export const DIORAMA_TIERS = [
  { level: 0, name: 'Surveyor Tripod', reqScore: 0, detail: 'Basic canvas tarp and hand winch' },
  { level: 1, name: 'Timber Winch House', reqScore: 6, detail: 'Reinforced cedar frame & tool rack' },
  { level: 2, name: 'Brass Steam Crane', reqScore: 16, detail: 'Pressurized brass pulley & pressure gauge' },
  { level: 3, name: 'Lantern Camp & Rail', reqScore: 30, detail: 'Warm amber string lanterns & ore cart' },
  { level: 4, name: 'Relic Smelter Stack', reqScore: 48, detail: 'Active brick chimney & anvil forge' },
  { level: 5, name: 'Grand Charter Tower', reqScore: 72, detail: 'Guild banners & master observatory cupola' },
];

export function getUpgradeCost(id: UpgradeId, currentLevel: number): number {
  const def = UPGRADES[id];
  return Math.round(def.baseCost * Math.pow(def.costScale, currentLevel));
}

export function getRelicKey(family: RelicFamily, tier: RelicTier): string {
  return `${family}_${tier}`;
}

export function getRelicBonusPct(family: RelicFamily, tier: RelicTier): number {
  return Math.round(RELIC_FAMILIES[family].bonusPerUnitTier1 * RELIC_TIERS[tier].multiplier);
}

export interface ComputedBonuses {
  maxDepthMeters: number;
  impactDamage: number;
  magnetRadiusPx: number;
  runTimeSeconds: number;
  instabilityDampen: number; // multiplier < 1 reduces instability climb
  goldMultiplier: number;
  dioramaLevel: number;
  dioramaScore: number;
  totalUpgradeLevels: number;
}

export function computePlayerBonuses(save: SaveState): ComputedBonuses {
  let relicDamagePct = 0;
  let relicMagnetPct = 0;
  let relicStabilityPct = 0;
  let relicGoldPct = 0;

  for (const family of RELIC_FAMILY_ORDER) {
    for (const tier of [1, 2, 3, 4, 5] as RelicTier[]) {
      const count = save.relics[getRelicKey(family, tier)] || 0;
      if (count <= 0) continue;
      const pct = getRelicBonusPct(family, tier) * count;
      if (family === 'chisel') relicDamagePct += pct;
      if (family === 'lodestone') relicMagnetPct += pct;
      if (family === 'gyro') relicStabilityPct += pct;
      if (family === 'idol') relicGoldPct += pct;
    }
  }

  let codexGoldPct = 0;
  let codexDamagePct = 0;
  let codexStabilityPct = 0;
  for (const id of save.discoveredCodex) {
    const art = CODEX_ARTIFACTS.find((c) => c.id === id);
    if (art) {
      codexGoldPct += art.goldBonusPct;
      codexDamagePct += art.damageBonusPct;
      codexStabilityPct += art.stabilityBonusPct;
    }
  }

  const prestigeGoldMult = 1 + save.prestigeSeals * 0.25;
  const prestigeDmgMult = 1 + save.prestigeSeals * 0.15;

  const reachLv = save.upgrades.reach;
  const weightLv = save.upgrades.weight;
  const magnetLv = save.upgrades.magnet;
  const stabilityLv = save.upgrades.stability;

  const maxDepthMeters = Math.round(62 + reachLv * 11.5);
  const baseDamage = 18 + weightLv * 7.5;
  const impactDamage = baseDamage * (1 + (relicDamagePct + codexDamagePct) / 100) * prestigeDmgMult;
  const magnetRadiusPx = (68 + magnetLv * 11) * (1 + relicMagnetPct / 100);
  const runTimeSeconds = 36 + stabilityLv * 2.4;
  const instabilityDampen = 1 / (1 + stabilityLv * 0.055 + (relicStabilityPct + codexStabilityPct) / 100);
  const goldMultiplier = (1 + (relicGoldPct + codexGoldPct) / 100) * prestigeGoldMult;

  const totalUpgradeLevels = reachLv + weightLv + magnetLv + stabilityLv;
  const dioramaScore =
    totalUpgradeLevels + save.discoveredCodex.length * 3 + Math.floor(save.maxDepthReached / 18) + save.prestigeSeals * 12;

  let dioramaLevel = 0;
  for (const tier of DIORAMA_TIERS) {
    if (dioramaScore >= tier.reqScore) dioramaLevel = tier.level;
  }

  return {
    maxDepthMeters,
    impactDamage,
    magnetRadiusPx,
    runTimeSeconds,
    instabilityDampen,
    goldMultiplier,
    dioramaLevel,
    dioramaScore,
    totalUpgradeLevels,
  };
}

export function createInitialSaveState(): SaveState {
  return {
    version: 1,
    gold: 0,
    shards: 0,
    totalGoldEarned: 0,
    runsCompleted: 0,
    maxDepthReached: 0,
    selectedBiome: 'sandstone',
    unlockedBiomes: ['sandstone'],
    upgrades: {
      reach: 0,
      weight: 0,
      magnet: 0,
      stability: 0,
    },
    relics: {},
    crates: {
      wooden: 1, // 1 starter Timber Crate so players can immediately feel the Merge Forge once they explore
      brass: 0,
      royal: 0,
    },
    discoveredCodex: [],
    prestigeSeals: 0,
    settings: {
      muted: false,
      inputMode: 'auto',
      screenShake: true,
      language: 'en',
    },
  };
}
