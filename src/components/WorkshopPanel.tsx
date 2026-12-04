import { useState } from 'react';
import { ArrowUpRight, BookOpen, Hammer, Layers, Lock, PackageOpen, Sparkles, X } from 'lucide-react';
import {
  BIOME_ORDER,
  BIOMES,
  CODEX_ARTIFACTS,
  computePlayerBonuses,
  CRATE_ORDER,
  CRATES,
  DIORAMA_TIERS,
  getRelicBonusPct,
  getRelicKey,
  getUpgradeCost,
  RELIC_FAMILY_ORDER,
  RELIC_TIERS,
  UPGRADE_ORDER,
  UPGRADES,
} from '../game/data';
import { formatNumber } from '../game/format';
import { getTranslations } from '../game/i18n';
import { CrateId, RelicFamily, RelicTier, SaveState, UpgradeId } from '../game/types';

type WorkshopTab = 'upgrades' | 'forge' | 'codex';

interface WorkshopPanelProps {
  save: SaveState;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onBuyUpgrade: (id: UpgradeId) => void;
  onSelectBiome: (id: SaveState['selectedBiome']) => void;
  onOpenCrate: (crateId: CrateId, buyWithShards: boolean) => { family: RelicFamily; tier: RelicTier } | null;
  onMergeRelic: (family: RelicFamily, tier: RelicTier) => boolean;
  onMergeAll: () => number;
  onPrestige: () => void;
}

export function WorkshopPanel({
  save,
  isOpenMobile,
  onCloseMobile,
  onBuyUpgrade,
  onSelectBiome,
  onOpenCrate,
  onMergeRelic,
  onMergeAll,
  onPrestige,
}: WorkshopPanelProps) {
  const [tab, setTab] = useState<WorkshopTab>('upgrades');
  const [lastDrop, setLastDrop] = useState<{ family: RelicFamily; tier: RelicTier } | null>(null);
  const [mergeFeedback, setMergeFeedback] = useState<string | null>(null);

  const lang = save.settings.language || 'en';
  const t = getTranslations(lang);
  const bonuses = computePlayerBonuses(save);
  const currentDiorama = t.diorama[bonuses.dioramaLevel] || DIORAMA_TIERS[bonuses.dioramaLevel];
  const nextDioramaDef = DIORAMA_TIERS[bonuses.dioramaLevel + 1];
  const nextDioramaText = t.diorama[bonuses.dioramaLevel + 1];

  const canPrestige = save.maxDepthReached >= 235 || bonuses.totalUpgradeLevels >= 22;

  let mergeableCount = 0;
  for (const fam of RELIC_FAMILY_ORDER) {
    for (const tier of [1, 2, 3, 4] as RelicTier[]) {
      const qty = save.relics[getRelicKey(fam, tier)] || 0;
      if (qty >= 3) mergeableCount += Math.floor(qty / 3);
    }
  }

  const handleOpenCrate = (id: CrateId, buyWithShards: boolean) => {
    const res = onOpenCrate(id, buyWithShards);
    if (res) {
      setLastDrop(res);
    }
  };

  const handleMergeAll = () => {
    const count = onMergeAll();
    if (count > 0) {
      setMergeFeedback(t.workshop.forgedCount(count));
      setTimeout(() => setMergeFeedback(null), 2600);
    }
  };

  return (
    <aside
      className={`${
        isOpenMobile ? 'fixed inset-0 z-40 flex' : 'hidden lg:flex'
      } lg:relative lg:w-[370px] xl:w-[395px] shrink-0 flex-col bg-[#231B14] border-l border-[#5B442E]/80 text-[#F5EFE6] h-full`}
    >
      {/* Panel Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#5B442E]/70">
        <div>
          <h2 className="font-display font-bold text-base text-[#F7EDE2]">{t.workshop.title}</h2>
          <p className="text-xs text-[#C7B299] tabular-nums">
            {t.workshop.campTier} {bonuses.dioramaLevel + 1} · {currentDiorama.name}
          </p>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-2 rounded-md bg-[#34281E] text-[#E7D8C5] hover:bg-[#463628]"
          aria-label={t.workshop.closeWorkshop}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Segmented Tabs */}
      <div className="grid grid-cols-3 gap-1 p-2 bg-[#1A130E] border-b border-[#5B442E]/60">
        <button
          type="button"
          onClick={() => setTab('upgrades')}
          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'upgrades'
              ? 'bg-[#34281E] text-[#FBBF24] border border-[#6E553C]/80'
              : 'text-[#C7B299] hover:text-[#F5EFE6]'
          }`}
        >
          <Hammer className="w-3.5 h-3.5" />
          <span>{t.workshop.tabUpgrades}</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('forge')}
          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'forge'
              ? 'bg-[#34281E] text-[#FBBF24] border border-[#6E553C]/80'
              : 'text-[#C7B299] hover:text-[#F5EFE6]'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>
            {t.workshop.tabForge}
            {mergeableCount > 0 ? ` (${mergeableCount})` : ''}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setTab('codex')}
          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'codex'
              ? 'bg-[#34281E] text-[#FBBF24] border border-[#6E553C]/80'
              : 'text-[#C7B299] hover:text-[#F5EFE6]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>{t.workshop.tabCodex}</span>
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto quarry-scroll p-4 space-y-5">
        {tab === 'upgrades' && (
          <>
            {/* Quick Rig Summary */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 pb-3 border-b border-[#5B442E]/50 text-xs tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#C7B299]">{t.workshop.maxReach}</span>
                <span className="font-mono font-semibold text-[#F7EDE2]">{bonuses.maxDepthMeters}m</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#C7B299]">{t.workshop.impact}</span>
                <span className="font-mono font-semibold text-[#F7EDE2]">{Math.round(bonuses.impactDamage)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#C7B299]">{t.workshop.goldYield}</span>
                <span className="font-mono font-semibold text-[#FBBF24]">
                  {Math.round(bonuses.goldMultiplier * 100)}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#C7B299]">{t.workshop.maxDepth}</span>
                <span className="font-mono font-semibold text-[#F7EDE2]">{save.maxDepthReached}m</span>
              </div>
            </div>

            {/* Core Upgrades */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold text-[#C7B299]">{t.workshop.rigUpgrades}</h3>
              {UPGRADE_ORDER.map((id) => {
                const def = UPGRADES[id];
                const loc = t.upgrades[id];
                const lv = save.upgrades[id];
                const maxed = lv >= def.maxLevel;
                const cost = getUpgradeCost(id, lv);
                const canAfford = !maxed && save.gold >= cost;

                return (
                  <div
                    key={id}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#2C2219] border border-[#5B442E]/60"
                  >
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="font-semibold text-sm text-[#F7EDE2] truncate">{loc.name}</span>
                        <span className="font-mono text-xs text-[#C7B299] tabular-nums">
                          {t.workshop.lv} {lv}/{def.maxLevel}
                        </span>
                      </div>
                      <p className="text-xs text-[#B6A188] mt-0.5 leading-snug">{loc.description}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onBuyUpgrade(id)}
                      disabled={!canAfford}
                      className={`px-3 py-2 rounded-md font-mono text-xs font-semibold whitespace-nowrap shrink-0 transition-colors tabular-nums ${
                        maxed
                          ? 'bg-[#3A2E23] text-[#8E7B65]'
                          : canAfford
                            ? 'bg-[#D97706] hover:bg-[#F59E0B] text-[#1C1611] cursor-pointer'
                            : 'bg-[#1D1610] text-[#786552] border border-[#473524]'
                      }`}
                    >
                      {maxed ? t.workshop.maxed : `${formatNumber(cost)} G`}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Excavation Zones / Biome Elevator */}
            <div className="space-y-2.5 pt-2 border-t border-[#5B442E]/60">
              <div className="flex items-baseline justify-between">
                <h3 className="text-xs font-semibold text-[#C7B299]">{t.workshop.strataElevator}</h3>
                <span className="text-xs text-[#A8937B]">{t.workshop.selectDiveDepth}</span>
              </div>

              <div className="space-y-2">
                {BIOME_ORDER.map((bId) => {
                  const biome = BIOMES[bId];
                  const loc = t.biomes[bId];
                  const unlocked = save.unlockedBiomes.includes(bId);
                  const active = save.selectedBiome === bId;

                  return (
                    <button
                      key={bId}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onSelectBiome(bId)}
                      className={`w-full text-left p-2.5 rounded-lg border transition-colors flex items-center justify-between gap-3 ${
                        active
                          ? 'bg-[#3A2C1D] border-[#D97706] text-[#F7EDE2]'
                          : unlocked
                            ? 'bg-[#2C2219] border-[#5B442E]/60 hover:border-[#8C6843] text-[#E7D8C5] cursor-pointer'
                            : 'bg-[#1E1711] border-[#3B2C1F] text-[#7D6A56] opacity-80'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: biome.veinAccent }}
                          />
                          <span className="text-sm font-semibold truncate">{loc.name}</span>
                        </div>
                        <p className="text-xs text-[#B6A188] mt-0.5 tabular-nums">
                          {biome.startDepthMeters}m+ · {biome.valueMultiplier}x {t.workshop.valueMult}
                        </p>
                      </div>

                      {!unlocked ? (
                        <span className="inline-flex items-center gap-1 text-xs font-mono text-[#A8937B] shrink-0">
                          <Lock className="w-3 h-3" />
                          {biome.unlockDepth}m
                        </span>
                      ) : active ? (
                        <span className="text-xs font-semibold text-[#FBBF24] shrink-0">{t.workshop.active}</span>
                      ) : (
                        <span className="text-xs text-[#C7B299] shrink-0">{t.workshop.select}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {tab === 'forge' && (
          <>
            {/* Last Opened Drop Banner */}
            {lastDrop && (
              <div
                className="p-3 rounded-lg border flex items-center justify-between gap-3"
                style={{
                  backgroundColor: RELIC_TIERS[lastDrop.tier].bg,
                  borderColor: RELIC_TIERS[lastDrop.tier].border,
                }}
              >
                <div>
                  <p className="text-xs text-[#C7B299]">
                    {t.workshop.forgedFromCrate} · {t.relicTiers[lastDrop.tier].name}
                  </p>
                  <p className="text-sm font-bold" style={{ color: RELIC_TIERS[lastDrop.tier].text }}>
                    {t.relicTiers[lastDrop.tier].badge} · {t.relicFamilies[lastDrop.family].name}
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#FDE68A] tabular-nums">
                  +{getRelicBonusPct(lastDrop.family, lastDrop.tier)}%
                </span>
              </div>
            )}

            {/* Transparent RNG Crates */}
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between">
                <h3 className="text-xs font-semibold text-[#C7B299]">{t.workshop.relicCratesTitle}</h3>
                <span className="font-mono text-xs text-[#6EE7B7] tabular-nums">
                  {formatNumber(save.shards)} {t.hud.shards}
                </span>
              </div>

              {CRATE_ORDER.map((crateId) => {
                const crate = CRATES[crateId];
                const loc = t.crates[crateId];
                const owned = save.crates[crateId] || 0;
                const canBuy = save.shards >= crate.shardCost;

                return (
                  <div
                    key={crateId}
                    className="p-3 rounded-lg bg-[#2C2219] border border-[#5B442E]/60 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-semibold text-[#F7EDE2]">{loc.name}</span>
                          {owned > 0 && (
                            <span className="font-mono text-xs text-[#FBBF24] tabular-nums">
                              {owned} {t.workshop.owned}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#B6A188] mt-0.5">{loc.description}</p>
                      </div>
                    </div>

                    <p className="text-[11px] font-mono text-[#A8937B] tabular-nums">
                      C {crate.odds[1]}% · U {crate.odds[2]}% · R {crate.odds[3]}% · E {crate.odds[4]}% · M{' '}
                      {crate.odds[5]}%
                    </p>

                    <div className="flex items-center gap-2 pt-0.5">
                      {owned > 0 && (
                        <button
                          type="button"
                          onClick={() => handleOpenCrate(crateId, false)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-md bg-[#D97706] hover:bg-[#F59E0B] text-[#1C1611] text-xs font-semibold cursor-pointer"
                        >
                          <PackageOpen className="w-3.5 h-3.5" />
                          <span>
                            {t.workshop.openOwned} ({owned})
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => handleOpenCrate(crateId, true)}
                        className={`flex-1 py-1.5 px-3 rounded-md font-mono text-xs font-semibold tabular-nums ${
                          canBuy
                            ? 'bg-[#3B2E22] hover:bg-[#4D3C2C] border border-[#8C6843] text-[#6EE7B7] cursor-pointer'
                            : 'bg-[#1D1610] border border-[#473524] text-[#786552]'
                        }`}
                      >
                        {t.workshop.forgeCost} ({crate.shardCost} {t.hud.shards})
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 3-in-1 Merge Forge */}
            <div className="space-y-2.5 pt-3 border-t border-[#5B442E]/60">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[#C7B299]">{t.workshop.mergeForgeTitle}</h3>
                {mergeableCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMergeAll}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#059669] hover:bg-[#10B981] text-[#052E16] text-xs font-semibold cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>
                      {t.workshop.mergeAll} ({mergeableCount})
                    </span>
                  </button>
                )}
              </div>

              {mergeFeedback && (
                <p className="text-xs font-semibold text-[#6EE7B7]">{mergeFeedback}</p>
              )}

              <div className="space-y-2">
                {RELIC_FAMILY_ORDER.map((family) => {
                  const famLoc = t.relicFamilies[family];
                  const ownedTiers = ([1, 2, 3, 4, 5] as RelicTier[]).filter(
                    (tier) => (save.relics[getRelicKey(family, tier)] || 0) > 0
                  );

                  return (
                    <div
                      key={family}
                      className="p-2.5 rounded-lg bg-[#2C2219] border border-[#5B442E]/60 space-y-2"
                    >
                      <div className="flex items-baseline justify-between">
                        <span className="text-sm font-semibold text-[#F7EDE2]">{famLoc.name}</span>
                        <span className="text-xs text-[#C7B299]">{famLoc.statLabel}</span>
                      </div>

                      {ownedTiers.length === 0 ? (
                        <p className="text-xs text-[#8E7B65]">{t.workshop.openCratesHint}</p>
                      ) : (
                        <div className="space-y-1.5">
                          {ownedTiers.map((tier) => {
                            const qty = save.relics[getRelicKey(family, tier)] || 0;
                            const tierInfo = RELIC_TIERS[tier];
                            const tierLoc = t.relicTiers[tier];
                            const canMerge = tier < 5 && qty >= 3;
                            const unitBonus = getRelicBonusPct(family, tier);

                            return (
                              <div
                                key={tier}
                                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border text-xs tabular-nums"
                                style={{
                                  backgroundColor: tierInfo.bg,
                                  borderColor: tierInfo.border,
                                }}
                              >
                                <div className="min-w-0">
                                  <span className="font-semibold" style={{ color: tierInfo.text }}>
                                    {qty}x {tierLoc.name}
                                  </span>
                                  <span className="text-[#C7B299] ml-2 font-mono">
                                    +{unitBonus * qty}% {t.workshop.total}
                                  </span>
                                </div>

                                {tier < 5 && (
                                  <button
                                    type="button"
                                    disabled={!canMerge}
                                    onClick={() => onMergeRelic(family, tier)}
                                    className={`px-2 py-1 rounded font-semibold whitespace-nowrap shrink-0 ${
                                      canMerge
                                        ? 'bg-[#D97706] hover:bg-[#F59E0B] text-[#1C1611] cursor-pointer'
                                        : 'bg-[#1D1610] text-[#786552]'
                                    }`}
                                  >
                                    {t.workshop.merge3to1}
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {tab === 'codex' && (
          <>
            {/* Living Surface Diorama Progress */}
            <div className="p-3 rounded-lg bg-[#2C2219] border border-[#5B442E]/60 space-y-2">
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-semibold text-[#F7EDE2]">{t.workshop.dioramaTitle}</h3>
                <span className="font-mono text-xs text-[#FBBF24] tabular-nums">
                  {t.workshop.stage} {bonuses.dioramaLevel + 1}/6
                </span>
              </div>
              <p className="text-xs text-[#C7B299]">
                {currentDiorama.name} · {currentDiorama.detail}
              </p>
              {nextDioramaDef && nextDioramaText ? (
                <div className="space-y-1">
                  <div className="w-full h-2 bg-[#16100B] rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-[#D97706]"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round((bonuses.dioramaScore / nextDioramaDef.reqScore) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                  <p className="text-[11px] text-[#A8937B] tabular-nums">
                    {t.workshop.next}: {nextDioramaText.name} ({bonuses.dioramaScore}/{nextDioramaDef.reqScore}{' '}
                    {t.workshop.workshopScore})
                  </p>
                </div>
              ) : (
                <p className="text-xs text-[#6EE7B7]">{t.workshop.dioramaMaxed}</p>
              )}
            </div>

            {/* Relic Codex Grid */}
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between">
                <h3 className="text-xs font-semibold text-[#C7B299]">{t.workshop.codexTitle}</h3>
                <span className="font-mono text-xs text-[#E7D8C5] tabular-nums">
                  {save.discoveredCodex.length}/{CODEX_ARTIFACTS.length} {t.workshop.found}
                </span>
              </div>

              <div className="space-y-2">
                {CODEX_ARTIFACTS.map((art) => {
                  const found = save.discoveredCodex.includes(art.id);
                  const loc = t.codex[art.id];
                  const biomeName = t.biomes[art.biome].name;

                  return (
                    <div
                      key={art.id}
                      className={`p-2.5 rounded-lg border ${
                        found
                          ? 'bg-[#2C2219] border-[#8C6843]/80'
                          : 'bg-[#1D1610] border-[#3B2C1F] opacity-70'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-[#F7EDE2]">
                          {found ? loc.name : t.workshop.undiscovered}
                        </span>
                        <span
                          className="text-[11px] font-mono shrink-0"
                          style={{ color: found ? '#6EE7B7' : '#8E7B65' }}
                        >
                          {found ? loc.bonusText : biomeName}
                        </span>
                      </div>
                      <p className="text-xs text-[#A8937B] mt-0.5">
                        {found ? loc.lore : t.workshop.codexHint(biomeName)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Grand Charter Prestige Loop */}
            <div className="p-3 rounded-lg bg-[#2C2219] border border-[#D97706]/50 space-y-2">
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-semibold text-[#FDE68A]">{t.workshop.prestigeTitle}</h3>
                <span className="font-mono text-xs text-[#FBBF24] tabular-nums">
                  {save.prestigeSeals} {t.workshop.seals}
                </span>
              </div>
              <p className="text-xs text-[#C7B299]">{t.workshop.prestigeDesc}</p>
              <button
                type="button"
                disabled={!canPrestige}
                onClick={onPrestige}
                className={`w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-semibold transition-colors ${
                  canPrestige
                    ? 'bg-[#D97706] hover:bg-[#F59E0B] text-[#1C1611] cursor-pointer'
                    : 'bg-[#1D1610] border border-[#473524] text-[#786552]'
                }`}
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>
                  {canPrestige ? t.workshop.prestigeBtnReady : t.workshop.prestigeBtnLocked}
                </span>
              </button>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
