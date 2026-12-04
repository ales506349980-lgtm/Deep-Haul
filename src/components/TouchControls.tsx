import React, { useRef, useState } from 'react';
import { ArrowDown, ArrowUpFromLine, Zap } from 'lucide-react';
import { getTranslations } from '../game/i18n';
import { LanguageCode, RunStats } from '../game/types';

interface TouchControlsProps {
  run: RunStats;
  language: LanguageCode;
  onSteer: (axisX: number) => void;
  onLaunch: () => void;
  onSlam: () => void;
  onExtract: () => void;
}

export function TouchControls({
  run,
  language,
  onSteer,
  onLaunch,
  onSlam,
  onExtract,
}: TouchControlsProps) {
  const t = getTranslations(language);
  const padRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState(0);
  const activePointerId = useRef<number | null>(null);

  const updateSteerFromClientX = (clientX: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const center = rect.left + rect.width / 2;
    const maxRadius = rect.width * 0.38;
    const raw = (clientX - center) / maxRadius;
    const clamped = Math.max(-1, Math.min(1, raw));
    setKnobOffset(clamped * 32);
    onSteer(clamped);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    activePointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateSteerFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    updateSteerFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    activePointerId.current = null;
    setKnobOffset(0);
    onSteer(0);
  };

  const isReady = run.phase === 'READY';
  const isDiving = run.phase === 'DIVING';
  const slamReady = run.slamCooldown <= 0.01;
  const canExtract = isDiving && run.runLootCount >= 1;

  if (!isReady && !isDiving) return null;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between p-4 sm:p-6">
      {/* Left Thumb Pad: Drag to Aim / Steer */}
      <div
        ref={padRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="pointer-events-auto relative w-28 h-28 rounded-full bg-[#231B14]/85 border-2 border-[#B47B38]/80 shadow-lg flex items-center justify-center touch-none"
        aria-label={t.controls.steerPad}
      >
        <div className="w-16 h-1 rounded-full bg-[#5B442E]/70" />
        <div
          className="absolute w-11 h-11 rounded-full bg-[#D97706] border-2 border-[#FDE68A] shadow-md transition-transform duration-75"
          style={{ transform: `translateX(${knobOffset}px)` }}
        />
        <span className="absolute bottom-2 text-[10px] font-semibold tracking-wide text-[#C7B299]">
          {t.controls.steerPad}
        </span>
      </div>

      {/* Right Thumb Buttons: Launch / Slam / Extract */}
      <div className="pointer-events-auto flex items-center gap-3">
        {canExtract && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onExtract();
            }}
            className="w-16 h-16 rounded-full bg-[#059669] active:scale-95 border-2 border-[#6EE7B7] text-[#052E16] font-bold text-xs flex flex-col items-center justify-center gap-0.5 shadow-lg transition-transform"
          >
            <ArrowUpFromLine className="w-5 h-5" />
            <span>{t.controls.extractShort}</span>
          </button>
        )}

        {isReady ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onLaunch();
            }}
            className="w-20 h-20 rounded-full bg-[#D97706] active:scale-95 border-2 border-[#FDE68A] text-[#1C1611] font-bold text-xs flex flex-col items-center justify-center gap-1 shadow-lg transition-transform"
          >
            <ArrowDown className="w-6 h-6" />
            <span>{t.controls.launchShort}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSlam();
            }}
            disabled={!slamReady}
            className={`w-20 h-20 rounded-full border-2 font-bold text-xs flex flex-col items-center justify-center gap-1 shadow-lg transition-transform ${
              slamReady
                ? 'bg-[#D97706] active:scale-95 border-[#FDE68A] text-[#1C1611]'
                : 'bg-[#34281E]/90 border-[#6E553C] text-[#A8937B]'
            }`}
          >
            <Zap className="w-5 h-5" />
            <span>{slamReady ? t.controls.slamShort : t.controls.charging}</span>
          </button>
        )}
      </div>
    </div>
  );
}
