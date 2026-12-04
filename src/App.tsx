import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowDown, ArrowUpFromLine, Zap } from 'lucide-react';
import { RunModal } from './components/RunModal';
import { SettingsModal } from './components/SettingsModal';
import { TopHud } from './components/TopHud';
import { TouchControls } from './components/TouchControls';
import { TutorialModal } from './components/TutorialModal';
import { WorkshopPanel } from './components/WorkshopPanel';
import { crazyGamesSdk } from './game/crazygamesSdk';
import {
  BIOME_ORDER,
  BIOMES,
  computePlayerBonuses,
  CRATES,
  getRelicKey,
  getUpgradeCost,
  RELIC_FAMILY_ORDER,
  UPGRADES,
} from './game/data';
import { QuarryEngine } from './game/engine';
import { formatNumber, formatTime } from './game/format';
import { getTranslations } from './game/i18n';
import { soundEngine } from './game/soundEngine';
import { clearSaveState, loadSaveState, persistSaveState } from './game/storage';
import {
  BiomeId,
  CrateId,
  PlayerSettings,
  RelicFamily,
  RelicTier,
  RunStats,
  SaveState,
  UpgradeId,
} from './game/types';
import { useInputDetector } from './hooks/useInputDetector';

function rollCrateReward(crateId: CrateId): { family: RelicFamily; tier: RelicTier } {
  const odds = CRATES[crateId].odds;
  const r = Math.random() * 100;
  let cumulative = 0;
  let tier: RelicTier = 1;
  for (const t of [1, 2, 3, 4, 5] as RelicTier[]) {
    cumulative += odds[t];
    if (r <= cumulative) {
      tier = t;
      break;
    }
  }
  const family = RELIC_FAMILY_ORDER[Math.floor(Math.random() * RELIC_FAMILY_ORDER.length)];
  return { family, tier };
}

export default function App() {
  const [save, setSave] = useState<SaveState>(() => loadSaveState());
  const [runStats, setRunStats] = useState<RunStats>(() => {
    const initial = loadSaveState();
    const bonuses = computePlayerBonuses(initial);
    return {
      phase: 'READY',
      runGold: 0,
      runShards: 0,
      runCrates: 0,
      runLootCount: 0,
      runDepthMeters: BIOMES[initial.selectedBiome].startDepthMeters,
      maxRunDepthMeters: BIOMES[initial.selectedBiome].startDepthMeters,
      timeRemaining: bonuses.runTimeSeconds,
      maxTime: bonuses.runTimeSeconds,
      instability: 0,
      slamCooldown: 0,
      collapseTimer: 5,
      blocksBroken: 0,
      newCodexId: null,
      lastOutcome: null,
    };
  });

  const [workshopMobileOpen, setWorkshopMobileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [lastBankedGold, setLastBankedGold] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<QuarryEngine | null>(null);
  const saveRef = useRef<SaveState>(save);

  const activeInput = useInputDetector(save.settings.inputMode);

  // Persist save changes
  useEffect(() => {
    saveRef.current = save;
    persistSaveState(save);
    engineRef.current?.syncSaveState(save);
  }, [save]);

  const handleBankLoot = useCallback(
    (payload: {
      gold: number;
      shards: number;
      crates: Record<CrateId, number>;
      maxDepth: number;
      newCodexId: string | null;
      outcome: 'extracted' | 'salvaged' | 'rescued';
    }) => {
      setLastBankedGold(payload.gold);
      setSave((prev) => {
        const nextMaxDepth = Math.max(prev.maxDepthReached, payload.maxDepth);
        const nextUnlocked = [...prev.unlockedBiomes];
        let unlockedNewBiome = false;

        for (const bId of BIOME_ORDER) {
          if (!nextUnlocked.includes(bId) && nextMaxDepth >= BIOMES[bId].unlockDepth) {
            nextUnlocked.push(bId);
            unlockedNewBiome = true;
          }
        }

        if (unlockedNewBiome) {
          crazyGamesSdk.onHappyMoment();
        }

        const nextCodex =
          payload.newCodexId && !prev.discoveredCodex.includes(payload.newCodexId)
            ? [...prev.discoveredCodex, payload.newCodexId]
            : prev.discoveredCodex;

        return {
          ...prev,
          gold: prev.gold + payload.gold,
          shards: prev.shards + payload.shards,
          totalGoldEarned: prev.totalGoldEarned + payload.gold,
          runsCompleted: prev.runsCompleted + 1,
          maxDepthReached: nextMaxDepth,
          unlockedBiomes: nextUnlocked,
          discoveredCodex: nextCodex,
          crates: {
            wooden: prev.crates.wooden + (payload.crates.wooden || 0),
            brass: prev.crates.brass + (payload.crates.brass || 0),
            royal: prev.crates.royal + (payload.crates.royal || 0),
          },
        };
      });
    },
    []
  );

  // Initialize Canvas Engine once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new QuarryEngine(canvas, saveRef.current, {
      onStatsChange: setRunStats,
      onBankLoot: handleBankLoot,
    });
    engineRef.current = engine;
    engine.start();

    const handleResize = () => engine.resize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      engine.destroy();
      engineRef.current = null;
    };
  }, [handleBankLoot]);

  // Keyboard Controls (respects OS/browser shortcuts, never binds Escape or Ctrl+W)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Escape') return;
      if (settingsOpen || tutorialOpen || workshopMobileOpen) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      engineRef.current?.setKey(e.code, true);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      engineRef.current?.setKey(e.code, false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [settingsOpen, tutorialOpen, workshopMobileOpen]);

  // Workshop Handlers
  const handleBuyUpgrade = (id: UpgradeId) => {
    soundEngine.unlock();
    setSave((prev) => {
      const def = UPGRADES[id];
      const lv = prev.upgrades[id];
      if (lv >= def.maxLevel) return prev;
      const cost = getUpgradeCost(id, lv);
      if (prev.gold < cost) return prev;
      soundEngine.playUpgrade();
      return {
        ...prev,
        gold: prev.gold - cost,
        upgrades: {
          ...prev.upgrades,
          [id]: lv + 1,
        },
      };
    });
  };

  const handleSelectBiome = (id: BiomeId) => {
    soundEngine.unlock();
    setSave((prev) => {
      if (!prev.unlockedBiomes.includes(id)) return prev;
      return { ...prev, selectedBiome: id };
    });
  };

  const handleOpenCrate = (
    crateId: CrateId,
    buyWithShards: boolean
  ): { family: RelicFamily; tier: RelicTier } | null => {
    soundEngine.unlock();
    const current = saveRef.current;
    const cost = CRATES[crateId].shardCost;
    if (buyWithShards) {
      if (current.shards < cost) return null;
    } else {
      if ((current.crates[crateId] || 0) <= 0) return null;
    }

    const reward = rollCrateReward(crateId);
    const key = getRelicKey(reward.family, reward.tier);

    soundEngine.playMergeAnvil();
    if (reward.tier >= 4) {
      crazyGamesSdk.onHappyMoment();
    }

    setSave((prev) => ({
      ...prev,
      shards: buyWithShards ? prev.shards - cost : prev.shards,
      crates: buyWithShards
        ? prev.crates
        : { ...prev.crates, [crateId]: Math.max(0, (prev.crates[crateId] || 0) - 1) },
      relics: {
        ...prev.relics,
        [key]: (prev.relics[key] || 0) + 1,
      },
    }));

    return reward;
  };

  const handleMergeRelic = (family: RelicFamily, tier: RelicTier): boolean => {
    if (tier >= 5) return false;
    soundEngine.unlock();
    const current = saveRef.current;
    const srcKey = getRelicKey(family, tier);
    const dstKey = getRelicKey(family, (tier + 1) as RelicTier);
    if ((current.relics[srcKey] || 0) < 3) return false;

    soundEngine.playMergeAnvil();
    if (tier + 1 >= 4) {
      crazyGamesSdk.onHappyMoment();
    }

    setSave((prev) => {
      const count = prev.relics[srcKey] || 0;
      if (count < 3) return prev;
      return {
        ...prev,
        relics: {
          ...prev.relics,
          [srcKey]: count - 3,
          [dstKey]: (prev.relics[dstKey] || 0) + 1,
        },
      };
    });
    return true;
  };

  const handleMergeAll = (): number => {
    soundEngine.unlock();
    let totalForged = 0;
    const nextRelics = { ...saveRef.current.relics };

    let changed = true;
    while (changed) {
      changed = false;
      for (const fam of RELIC_FAMILY_ORDER) {
        for (const tier of [1, 2, 3, 4] as RelicTier[]) {
          const srcKey = getRelicKey(fam, tier);
          const count = nextRelics[srcKey] || 0;
          if (count >= 3) {
            const batches = Math.floor(count / 3);
            const dstKey = getRelicKey(fam, (tier + 1) as RelicTier);
            nextRelics[srcKey] = count - batches * 3;
            nextRelics[dstKey] = (nextRelics[dstKey] || 0) + batches;
            totalForged += batches;
            changed = true;
          }
        }
      }
    }

    if (totalForged > 0) {
      soundEngine.playMergeAnvil();
      crazyGamesSdk.onHappyMoment();
      setSave((prev) => ({ ...prev, relics: nextRelics }));
    }
    return totalForged;
  };

  const handlePrestige = () => {
    soundEngine.unlock();
    soundEngine.playExtractSuccess();
    crazyGamesSdk.onHappyMoment();
    setSave((prev) => ({
      ...prev,
      gold: 0,
      selectedBiome: 'sandstone',
      unlockedBiomes: ['sandstone'],
      upgrades: { reach: 0, weight: 0, magnet: 0, stability: 0 },
      prestigeSeals: prev.prestigeSeals + 1,
    }));
    engineRef.current?.prepareNewRun();
  };

  const handleUpdateSettings = (partial: Partial<PlayerSettings>) => {
    soundEngine.unlock();
    setSave((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...partial,
      },
    }));
  };

  const handleResetSave = () => {
    const fresh = clearSaveState();
    setSave(fresh);
    engineRef.current?.syncSaveState(fresh);
    engineRef.current?.prepareNewRun();
  };

  const handleNextDive = () => {
    engineRef.current?.prepareNewRun();
    // Optional post-approval midgame ad hook (disabled pre-approval)
    crazyGamesSdk.requestMidgameAd(save.runsCompleted);
  };

  const handleDoubleSummaryLoot = () => {
    if (lastBankedGold <= 0) return;
    setSave((prev) => ({
      ...prev,
      gold: prev.gold + lastBankedGold,
      totalGoldEarned: prev.totalGoldEarned + lastBankedGold,
    }));
    setRunStats((prev) => ({ ...prev, runGold: prev.runGold * 2 }));
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'mouse') {
      engineRef.current?.handlePointerMove(e.clientX, e.clientY);
    }
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeInput === 'touch' && runStats.phase === 'DIVING') {
      // Touch users steer with the thumb pad and tap Slam button without accidental slams on shaft drag
      return;
    }
    engineRef.current?.handlePointerDown(e.clientX, e.clientY);
  };

  const isDiving = runStats.phase === 'DIVING';
  const isReady = runStats.phase === 'READY';
  const canExtract = isDiving && runStats.runLootCount >= 1;
  const slamReady = runStats.slamCooldown <= 0.01;
  const lang = save.settings.language || 'en';
  const t = getTranslations(lang);

  return (
    <div className="flex flex-col h-full w-full bg-[#1C1611] text-[#F5EFE6] overflow-hidden">
      <TopHud
        save={save}
        run={runStats}
        activeInput={activeInput}
        onToggleMute={() => handleUpdateSettings({ muted: !save.settings.muted })}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenWorkshopMobile={() => setWorkshopMobileOpen(true)}
        canQuickExtract={canExtract}
        onQuickExtract={() => engineRef.current?.triggerExtract()}
      />

      {/* Compact Mobile Telemetry Strip (only shown <md so total top sticky stays slim) */}
      <div className="md:hidden flex items-center justify-between px-3 py-1.5 bg-[#1B140E] border-b border-[#4D3B2A]/70 text-xs tabular-nums">
        <span className="text-[#E7D8C5]">
          {t.hud.depth} <strong className="font-mono text-[#F7EDE2]">{runStats.runDepthMeters}m</strong>
        </span>
        <span className="text-[#E7D8C5]">
          {t.hud.timer}{' '}
          <strong
            className={`font-mono ${
              runStats.timeRemaining <= 15 && isDiving ? 'text-[#FCA5A5]' : 'text-[#F7EDE2]'
            }`}
          >
            {formatTime(runStats.timeRemaining)}
          </strong>
        </span>
        <span className="text-[#E7D8C5]">
          {t.hud.instability}{' '}
          <strong
            className={`font-mono ${
              runStats.instability >= 72 ? 'text-[#FCA5A5]' : 'text-[#FBBF24]'
            }`}
          >
            {Math.round(runStats.instability)}%
          </strong>
        </span>
      </div>

      {/* Main Split: 2.5D Excavation Shaft + Desktop Surface Workshop */}
      <div className="relative flex-1 flex min-h-0 overflow-hidden">
        <main className="relative flex-1 min-w-0 h-full overflow-hidden">
          <canvas
            ref={canvasRef}
            onPointerMove={handleCanvasPointerMove}
            onPointerDown={handleCanvasPointerDown}
            onPointerLeave={() => engineRef.current?.handlePointerLeave()}
            className="game-canvas w-full h-full cursor-crosshair"
          />

          {/* Pre-Collapse Warning Banner */}
          {isDiving && (runStats.instability >= 72 || runStats.timeRemaining <= 9) && (
            <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex justify-center px-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md bg-[#7F1D1D]/90 border border-[#FCA5A5]/70 text-[#FEE2E2] text-xs font-bold shadow-lg animate-pulse">
                <AlertTriangle className="w-4 h-4 text-[#FCA5A5] shrink-0" />
                <span>{t.hud.collapseWarning}</span>
              </div>
            </div>
          )}

          {/* Desktop Action & Hint Bar (hidden in Touch mode so screen stays clean) */}
          {activeInput === 'desktop' && (isReady || isDiving) && (
            <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 flex justify-center px-4">
              <div className="pointer-events-auto flex items-center gap-3 px-4 py-2 rounded-lg bg-[#231B14]/90 border border-[#5B442E]/80 shadow-lg text-xs">
                {isReady ? (
                  <>
                    <span className="text-[#C7B299] hidden sm:inline">
                      {t.controls.aimHint}
                    </span>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.launchCore()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#D97706] hover:bg-[#F59E0B] text-[#1C1611] font-bold cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                      <span>{t.controls.launchCore}</span>
                    </button>
                  </>
                ) : (
                  <>
                    <span className="text-[#C7B299] hidden sm:inline">{t.controls.steerHint}</span>
                    <button
                      type="button"
                      disabled={!slamReady}
                      onClick={() => engineRef.current?.triggerSlam()}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-bold transition-colors ${
                        slamReady
                          ? 'bg-[#D97706] hover:bg-[#F59E0B] text-[#1C1611] cursor-pointer'
                          : 'bg-[#34281E] text-[#9E8A74]'
                      }`}
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>{slamReady ? t.controls.slamKey : `${t.controls.charging}...`}</span>
                    </button>

                    {canExtract && (
                      <button
                        type="button"
                        onClick={() => engineRef.current?.triggerExtract()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#059669] hover:bg-[#10B981] text-[#052E16] font-bold cursor-pointer"
                      >
                        <ArrowUpFromLine className="w-3.5 h-3.5" />
                        <span>{t.controls.extractKey}</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* Mobile Touch Overlay (only shown in Touch mode) */}
          {activeInput === 'touch' && (
            <TouchControls
              run={runStats}
              language={lang}
              onSteer={(axisX) => engineRef.current?.setTouchSteer(axisX)}
              onLaunch={() => engineRef.current?.launchCore()}
              onSlam={() => engineRef.current?.triggerSlam()}
              onExtract={() => engineRef.current?.triggerExtract()}
            />
          )}
        </main>

        <WorkshopPanel
          save={save}
          isOpenMobile={workshopMobileOpen}
          onCloseMobile={() => setWorkshopMobileOpen(false)}
          onBuyUpgrade={handleBuyUpgrade}
          onSelectBiome={handleSelectBiome}
          onOpenCrate={handleOpenCrate}
          onMergeRelic={handleMergeRelic}
          onMergeAll={handleMergeAll}
          onPrestige={handlePrestige}
        />
      </div>

      <RunModal
        run={runStats}
        language={lang}
        onNextDive={handleNextDive}
        onSalvageCollapse={() => engineRef.current?.resolveCollapseSalvage()}
        onRescueCollapse={() => engineRef.current?.resolveCollapseRescue()}
        onDoubleSummaryLoot={handleDoubleSummaryLoot}
      />

      <SettingsModal
        open={settingsOpen}
        settings={save.settings}
        activeInput={activeInput}
        onClose={() => setSettingsOpen(false)}
        onOpenTutorial={() => setTutorialOpen(true)}
        onUpdateSettings={handleUpdateSettings}
        onResetSave={handleResetSave}
      />

      <TutorialModal
        open={tutorialOpen}
        language={lang}
        onClose={() => setTutorialOpen(false)}
      />
    </div>
  );
}
