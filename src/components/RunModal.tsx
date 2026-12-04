import { useState } from 'react';
import { AlertTriangle, CheckCircle2, ShieldAlert, Sparkles } from 'lucide-react';
import { crazyGamesSdk } from '../game/crazygamesSdk';
import { CODEX_ARTIFACTS } from '../game/data';
import { formatNumber } from '../game/format';
import { getTranslations } from '../game/i18n';
import { LanguageCode, RunStats } from '../game/types';

interface RunModalProps {
  run: RunStats;
  language: LanguageCode;
  onNextDive: () => void;
  onSalvageCollapse: () => void;
  onRescueCollapse: () => void;
  onDoubleSummaryLoot: () => void;
}

export function RunModal({
  run,
  language,
  onNextDive,
  onSalvageCollapse,
  onRescueCollapse,
  onDoubleSummaryLoot,
}: RunModalProps) {
  const [sdkNotice, setSdkNotice] = useState<string | null>(null);
  const [doubled, setDoubled] = useState(false);

  if (run.phase !== 'COLLAPSE' && run.phase !== 'SUMMARY') {
    return null;
  }

  const t = getTranslations(language);

  const handleRescueClick = async () => {
    const res = await crazyGamesSdk.triggerRewardedSaveMock();
    if (res.granted) {
      onRescueCollapse();
    } else if (res.reason === 'PRE_APPROVAL_DISABLED') {
      setSdkNotice(t.modal.rescueInactiveNotice);
    } else {
      setSdkNotice(t.modal.rescueUnavailable);
    }
  };

  const handleDoubleClick = async () => {
    const res = await crazyGamesSdk.triggerRewardedDoubleMock();
    if (res.granted) {
      setDoubled(true);
      onDoubleSummaryLoot();
    } else if (res.reason === 'PRE_APPROVAL_DISABLED') {
      setSdkNotice(t.modal.doubleInactiveNotice);
    }
  };

  const codexItem = run.newCodexId ? CODEX_ARTIFACTS.find((c) => c.id === run.newCodexId) : null;
  const localizedCodex = codexItem ? t.codex[codexItem.id] : null;

  if (run.phase === 'COLLAPSE') {
    const rescueReady = crazyGamesSdk.ADS_ENABLED && crazyGamesSdk.canUseRescueHook();

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#140E0A]/75 p-4">
        <div className="w-full max-w-md rounded-xl bg-[#261D15] border border-[#9E2A2B] p-6 shadow-2xl space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-6 h-6 text-[#FCA5A5] shrink-0" />
              <div>
                <h2 className="font-display font-bold text-lg text-[#F7EDE2]">{t.modal.collapseTitle}</h2>
                <p className="text-xs text-[#C7B299] tabular-nums">
                  {t.modal.autoSalvageIn(run.collapseTimer.toFixed(1))}
                </p>
              </div>
            </div>
          </div>

          <p className="text-sm text-[#E7D8C5]">{t.modal.collapseDesc}</p>

          <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-[#1C150F] border border-[#4D3B2A] text-sm tabular-nums">
            <div>
              <div className="text-xs text-[#A8937B]">{t.modal.atRiskGold}</div>
              <div className="font-mono font-semibold text-[#FBBF24]">{formatNumber(run.runGold)}</div>
            </div>
            <div>
              <div className="text-xs text-[#A8937B]">{t.modal.salvage25}</div>
              <div className="font-mono font-semibold text-[#6EE7B7]">
                {formatNumber(Math.floor(run.runGold * 0.25))}
              </div>
            </div>
          </div>

          {sdkNotice && <p className="text-xs text-[#FDBA74]">{sdkNotice}</p>}

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={onSalvageCollapse}
              className="flex-1 py-2.5 px-4 rounded-lg bg-[#D97706] hover:bg-[#F59E0B] text-[#1C1611] font-semibold text-sm cursor-pointer"
            >
              {t.modal.takeSalvage}
            </button>

            <button
              type="button"
              onClick={handleRescueClick}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg text-sm font-semibold border cursor-pointer ${
                rescueReady
                  ? 'bg-[#059669] hover:bg-[#10B981] text-[#052E16] border-[#6EE7B7]'
                  : 'bg-[#1D1610] text-[#A8937B] border-[#5B442E]'
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              <span>{rescueReady ? t.modal.rescueAd : t.modal.rescueOff}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const title =
    run.lastOutcome === 'extracted'
      ? t.modal.outcomeExtracted
      : run.lastOutcome === 'rescued'
        ? t.modal.outcomeRescued
        : t.modal.outcomeSalvaged;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#140E0A]/65 p-4">
      <div className="w-full max-w-md rounded-xl bg-[#261D15] border border-[#8C6843] p-6 shadow-2xl space-y-4">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="w-6 h-6 text-[#6EE7B7] shrink-0" />
          <div>
            <h2 className="font-display font-bold text-lg text-[#F7EDE2]">{title}</h2>
            <p className="text-xs text-[#C7B299] tabular-nums">
              {t.modal.peakDepth} {run.maxRunDepthMeters}m · {run.blocksBroken} {t.modal.strataCleared}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 p-3 rounded-lg bg-[#1C150F] border border-[#4D3B2A] tabular-nums">
          <div>
            <div className="text-xs text-[#A8937B]">{t.hud.gold}</div>
            <div className="font-mono font-bold text-base text-[#FBBF24]">
              +{formatNumber(run.runGold)}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#A8937B]">{t.hud.shards}</div>
            <div className="font-mono font-bold text-base text-[#6EE7B7]">
              +{formatNumber(run.runShards)}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#A8937B]">{t.modal.crates}</div>
            <div className="font-mono font-bold text-base text-[#FDBA74]">+{run.runCrates}</div>
          </div>
        </div>

        {codexItem && localizedCodex && (
          <div className="p-3 rounded-lg bg-[#332617] border border-[#D97706] flex items-center justify-between gap-2">
            <div>
              <p className="text-xs text-[#FDE68A] font-semibold">{t.modal.codexFound}</p>
              <p className="text-sm font-bold text-[#F7EDE2]">{localizedCodex.name}</p>
            </div>
            <span className="font-mono text-xs text-[#6EE7B7]">{localizedCodex.bonusText}</span>
          </div>
        )}

        {sdkNotice && <p className="text-xs text-[#FDBA74]">{sdkNotice}</p>}

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              setSdkNotice(null);
              setDoubled(false);
              onNextDive();
            }}
            className="flex-1 py-2.5 px-4 rounded-lg bg-[#D97706] hover:bg-[#F59E0B] text-[#1C1611] font-bold text-sm cursor-pointer"
          >
            {t.modal.nextDive}
          </button>

          {run.lastOutcome === 'extracted' && run.runGold > 0 && !doubled && (
            <button
              type="button"
              onClick={handleDoubleClick}
              className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg text-xs font-semibold border cursor-pointer ${
                crazyGamesSdk.ADS_ENABLED
                  ? 'bg-[#059669] hover:bg-[#10B981] text-[#052E16] border-[#6EE7B7]'
                  : 'bg-[#1D1610] text-[#A8937B] border-[#5B442E]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{crazyGamesSdk.ADS_ENABLED ? t.modal.doubleAd : t.modal.doubleOff}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
