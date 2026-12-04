import { Hammer, Settings, Volume2, VolumeX, Wrench } from 'lucide-react';
import { formatNumber, formatTime } from '../game/format';
import { getTranslations } from '../game/i18n';
import { ActiveInputMode, RunStats, SaveState } from '../game/types';

interface TopHudProps {
  save: SaveState;
  run: RunStats;
  activeInput: ActiveInputMode;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onOpenWorkshopMobile: () => void;
  canQuickExtract: boolean;
  onQuickExtract: () => void;
}

export function TopHud({
  save,
  run,
  activeInput,
  onToggleMute,
  onOpenSettings,
  onOpenWorkshopMobile,
  canQuickExtract,
  onQuickExtract,
}: TopHudProps) {
  const t = getTranslations(save.settings.language);
  const isDiving = run.phase === 'DIVING' || run.phase === 'EXTRACTING';
  const instabilityHigh = run.instability >= 72;

  return (
    <header className="relative z-20 flex items-center justify-between gap-3 px-3 sm:px-5 py-2.5 bg-[#231B14]/95 border-b border-[#5B442E]/70">
      {/* Left: Brand & Banked Currencies */}
      <div className="flex items-center gap-4 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded-md bg-[#D97706] flex items-center justify-center text-[#1C1611] shadow-sm">
            <Hammer className="w-4 h-4" />
          </div>
          <span className="font-display font-bold tracking-tight text-sm sm:text-base text-[#F7EDE2] whitespace-nowrap">
            DEEP HAUL
          </span>
        </div>

        <div className="h-4 w-px bg-[#5B442E] hidden sm:block" />

        <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm tabular-nums">
          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-[#C7B299] font-medium">{t.hud.gold}</span>
            <span className="font-mono font-semibold text-[#FBBF24]">
              {formatNumber(save.gold + (isDiving ? run.runGold : 0))}
            </span>
            {isDiving && run.runGold > 0 && (
              <span className="font-mono text-xs text-[#FDE68A]">(+{formatNumber(run.runGold)})</span>
            )}
          </div>

          <span className="text-[#6E553C]" aria-hidden="true">·</span>

          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-[#C7B299] font-medium">{t.hud.shards}</span>
            <span className="font-mono font-semibold text-[#6EE7B7]">
              {formatNumber(save.shards + (isDiving ? run.runShards : 0))}
            </span>
          </div>
        </div>
      </div>

      {/* Center: Live Dive Telemetry */}
      <div className="hidden md:flex items-center gap-4 text-xs sm:text-sm tabular-nums">
        <div className="flex items-baseline gap-1.5 whitespace-nowrap">
          <span className="text-[#C7B299]">{t.hud.depth}</span>
          <span className="font-mono font-semibold text-[#F7EDE2]">{run.runDepthMeters}m</span>
        </div>

        <span className="text-[#6E553C]" aria-hidden="true">·</span>

        <div className="flex items-baseline gap-1.5 whitespace-nowrap">
          <span className="text-[#C7B299]">{t.hud.timer}</span>
          <span
            className={`font-mono font-semibold ${
              run.timeRemaining <= 15 && isDiving ? 'text-[#FCA5A5]' : 'text-[#F7EDE2]'
            }`}
          >
            {formatTime(run.timeRemaining)}
          </span>
        </div>

        <span className="text-[#6E553C]" aria-hidden="true">·</span>

        <div className="flex items-center gap-2 whitespace-nowrap">
          <span className="text-[#C7B299]">{t.hud.instability}</span>
          <div className="w-24 h-2 bg-[#16100B] rounded-sm overflow-hidden border border-[#5B442E]/70">
            <div
              className={`h-full transition-all duration-150 ${
                instabilityHigh ? 'bg-[#EF4444]' : 'bg-[#D97706]'
              }`}
              style={{ width: `${Math.min(100, Math.round(run.instability))}%` }}
            />
          </div>
          <span
            className={`font-mono text-xs font-semibold w-9 text-right ${
              instabilityHigh ? 'text-[#FCA5A5]' : 'text-[#E7D8C5]'
            }`}
          >
            {Math.round(run.instability)}%
          </span>
        </div>
      </div>

      {/* Right: Functional Controls */}
      <div className="flex items-center gap-2 shrink-0">
        {canQuickExtract && activeInput === 'desktop' && (
          <button
            type="button"
            onClick={onQuickExtract}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#059669] hover:bg-[#10B981] text-[#052E16] font-semibold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.hud.extract} ({formatNumber(run.runGold)})
          </button>
        )}

        <button
          type="button"
          onClick={onOpenWorkshopMobile}
          className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#34281E] hover:bg-[#463628] border border-[#6E553C] text-[#F5EFE6] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          aria-label={t.hud.forgeBtn}
        >
          <Wrench className="w-3.5 h-3.5 text-[#FBBF24]" />
          <span>{t.hud.forgeBtn}</span>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          className="p-2 rounded-md bg-[#34281E] hover:bg-[#463628] border border-[#6E553C]/70 text-[#E7D8C5] transition-colors cursor-pointer"
          aria-label={save.settings.muted ? t.hud.unmute : t.hud.mute}
          title={save.settings.muted ? t.hud.unmute : t.hud.mute}
        >
          {save.settings.muted ? <VolumeX className="w-4 h-4 text-[#FCA5A5]" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="p-2 rounded-md bg-[#34281E] hover:bg-[#463628] border border-[#6E553C]/70 text-[#E7D8C5] transition-colors cursor-pointer"
          aria-label={t.hud.settings}
          title={t.hud.settings}
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
