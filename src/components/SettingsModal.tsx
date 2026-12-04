import { useState } from 'react';
import { HelpCircle, RotateCcw, X } from 'lucide-react';
import { getTranslations } from '../game/i18n';
import { ActiveInputMode, InputModeSetting, LanguageCode, PlayerSettings } from '../game/types';

interface SettingsModalProps {
  open: boolean;
  settings: PlayerSettings;
  activeInput: ActiveInputMode;
  onClose: () => void;
  onOpenTutorial: () => void;
  onUpdateSettings: (partial: Partial<PlayerSettings>) => void;
  onResetSave: () => void;
}

export function SettingsModal({
  open,
  settings,
  activeInput,
  onClose,
  onOpenTutorial,
  onUpdateSettings,
  onResetSave,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  const lang = settings.language || 'en';
  const t = getTranslations(lang);

  const modes: { id: InputModeSetting; label: string }[] = [
    { id: 'auto', label: `${t.settings.auto} (${activeInput === 'touch' ? t.settings.touch : t.settings.desktop})` },
    { id: 'desktop', label: t.settings.desktop },
    { id: 'touch', label: t.settings.touch },
  ];

  const languages: { id: LanguageCode; label: string }[] = [
    { id: 'en', label: 'English' },
    { id: 'es', label: 'Español' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#140E0A]/75 p-4">
      <div className="w-full max-w-sm rounded-xl bg-[#261D15] border border-[#6E553C] p-5 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-lg text-[#F7EDE2]">{t.settings.title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md bg-[#34281E] text-[#E7D8C5] hover:bg-[#463628] cursor-pointer"
            aria-label={t.settings.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Language Selector */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#C7B299]">{t.settings.language}</label>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#1A130E] border border-[#4D3B2A]">
            {languages.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => onUpdateSettings({ language: l.id })}
                className={`py-1.5 px-2 rounded text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  lang === l.id
                    ? 'bg-[#D97706] text-[#1C1611] font-semibold'
                    : 'text-[#C7B299] hover:text-[#F5EFE6]'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        {/* Input Mode Selector */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#C7B299]">{t.settings.controlLayout}</label>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#1A130E] border border-[#4D3B2A]">
            {modes.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onUpdateSettings({ inputMode: m.id })}
                className={`py-1.5 px-2 rounded text-xs font-medium transition-colors whitespace-nowrap truncate cursor-pointer ${
                  settings.inputMode === m.id
                    ? 'bg-[#D97706] text-[#1C1611] font-semibold'
                    : 'text-[#C7B299] hover:text-[#F5EFE6]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Audio & Camera Shake */}
        <div className="space-y-2.5">
          <label className="flex items-center justify-between p-3 rounded-lg bg-[#1E1711] border border-[#4D3B2A] cursor-pointer">
            <span className="text-sm text-[#E7D8C5]">{t.settings.soundEffects}</span>
            <input
              type="checkbox"
              checked={!settings.muted}
              onChange={(e) => onUpdateSettings({ muted: !e.target.checked })}
              className="accent-[#D97706] w-4 h-4"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-lg bg-[#1E1711] border border-[#4D3B2A] cursor-pointer">
            <span className="text-sm text-[#E7D8C5]">{t.settings.screenShake}</span>
            <input
              type="checkbox"
              checked={settings.screenShake}
              onChange={(e) => onUpdateSettings({ screenShake: e.target.checked })}
              className="accent-[#D97706] w-4 h-4"
            />
          </label>
        </div>

        {/* Tutorial & Reset Progress */}
        <div className="pt-2 border-t border-[#4D3B2A] space-y-2.5">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenTutorial();
            }}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#34281E] hover:bg-[#463628] border border-[#8C6843] text-xs font-semibold text-[#FDE68A] cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
            <span>{t.settings.howToPlay}</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[#34281E] hover:bg-[#4A2525] border border-[#6E553C] text-xs font-semibold text-[#FCA5A5] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.settings.resetSave}</span>
            </button>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-[#FCA5A5]">{t.settings.resetConfirmText}</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 py-2 rounded-lg bg-[#34281E] text-xs font-semibold text-[#E7D8C5] cursor-pointer"
                >
                  {t.settings.cancel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetSave();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="flex-1 py-2 rounded-lg bg-[#DC2626] hover:bg-[#EF4444] text-xs font-semibold text-white cursor-pointer"
                >
                  {t.settings.confirmReset}
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="pt-2 border-t border-[#4D3B2A] text-center text-xs text-[#A8937B]">
          creado por: <span className="font-semibold text-[#E7D8C5]">StarByte Game Studios</span>
        </p>
      </div>
    </div>
  );
}
