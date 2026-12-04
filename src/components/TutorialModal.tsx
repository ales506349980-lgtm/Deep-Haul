import { HelpCircle, X } from 'lucide-react';
import { getTranslations } from '../game/i18n';
import { LanguageCode } from '../game/types';

interface TutorialModalProps {
  open: boolean;
  language: LanguageCode;
  onClose: () => void;
}

export function TutorialModal({ open, language, onClose }: TutorialModalProps) {
  if (!open) return null;

  const t = getTranslations(language);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#140E0A]/80 p-4">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl bg-[#261D15] border border-[#8C6843] p-6 sm:p-7 shadow-2xl gap-5">
        <div className="flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-5 h-5 text-[#FBBF24] shrink-0" />
            <h2 className="font-display font-bold text-xl text-[#F7EDE2]">{t.tutorial.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-md bg-[#34281E] text-[#E7D8C5] hover:bg-[#463628] cursor-pointer"
            aria-label={t.tutorial.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto quarry-scroll pr-1 space-y-4">
          <p className="text-sm sm:text-base text-[#E7D8C5] leading-relaxed">{t.tutorial.intro}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {t.tutorial.steps.map((step, idx) => {
              const isLastFull = idx === t.tutorial.steps.length - 1 && t.tutorial.steps.length % 2 === 1;
              return (
                <div
                  key={step.title}
                  className={`p-4 rounded-lg bg-[#1E1711] border border-[#4D3B2A] space-y-1.5 ${
                    isLastFull ? 'sm:col-span-2 border-[#D97706]/50' : ''
                  }`}
                >
                  <h3 className="text-sm font-semibold text-[#FDE68A]">{step.title}</h3>
                  <p className="text-xs sm:text-sm text-[#C7B299] leading-relaxed">{step.body}</p>
                </div>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 px-4 rounded-lg bg-[#D97706] hover:bg-[#F59E0B] text-[#1C1611] font-bold text-sm shrink-0 cursor-pointer"
        >
          {t.tutorial.gotIt}
        </button>
      </div>
    </div>
  );
}
