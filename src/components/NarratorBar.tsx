import React from 'react';
import { AlertCircle, Loader2, Play, Square, Volume2 } from 'lucide-react';
import {
  GeminiVoiceName,
  LanguageMode,
  LiveSimTelemetry,
  NarratorLang,
  PhysicsSimulation,
  SceneMode,
} from '../types/physics';
import {
  AI_VOICE_OPTIONS,
  narratorEngine,
  useNarrator,
} from '../utils/narratorEngine';

interface NarratorBarProps {
  simulation: PhysicsSimulation;
  params: Record<string, number>;
  telemetry: LiveSimTelemetry | null;
  sceneMode: SceneMode;
  language: LanguageMode;
  lastChangedVarKey?: string | null;
  compact?: boolean;
}

export const NarratorBar: React.FC<NarratorBarProps> = ({
  simulation,
  params,
  telemetry,
  sceneMode,
  language,
  compact = false,
}) => {
  const nav = useNarrator();

  const hasCaption = Boolean(nav.captionEn || nav.captionHi);
  if (!nav.enabled && !hasCaption && !nav.voiceNotice && !nav.voiceLoading) {
    return null;
  }

  const showBoth = language === 'dual' && nav.captionHi && nav.captionHi !== nav.captionEn;
  const primaryCaption =
    language === 'hi' || nav.voiceLang === 'hi'
      ? nav.captionHi || nav.captionEn
      : nav.captionEn || nav.captionHi;

  return (
    <div className="rounded-xl border-2 border-black dark:border-white bg-white dark:bg-black p-3.5 space-y-2.5">
      {/* Streamlined Controls: Play/Stop, Gemini Voice Picker, Speed, and Language */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {nav.speaking || nav.voiceLoading ? (
            <button
              type="button"
              onClick={() => narratorEngine.stopSpeaking()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold rounded-lg border-2 border-black dark:border-white bg-black text-white dark:bg-white dark:text-black cursor-pointer whitespace-nowrap shrink-0"
            >
              {nav.voiceLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Square className="w-3.5 h-3.5" />
              )}
              <span>
                {nav.voiceLoading
                  ? language === 'hi'
                    ? 'तैयार हो रहा है...'
                    : 'Generating...'
                  : language === 'hi'
                    ? 'रोकें'
                    : 'Stop'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                narratorEngine.unlockOnUserGesture();
                narratorEngine.narrateCurrent(simulation, params, telemetry, sceneMode, language, true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold rounded-lg border-2 border-black dark:border-white bg-black text-white dark:bg-white dark:text-black hover:opacity-85 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{language === 'hi' ? 'सुनें' : 'Speak'}</span>
            </button>
          )}

          {/* Gemini Voice Picker */}
          <label className="inline-flex items-center gap-1.5 text-xs font-bold text-black dark:text-white shrink-0">
            <Volume2 className="w-3.5 h-3.5 shrink-0" />
            <select
              aria-label={language === 'hi' ? 'जेमिनी आवाज़ चुनें' : 'Select Gemini voice'}
              value={nav.aiVoiceName}
              onChange={(e) => narratorEngine.setAiVoiceName(e.target.value as GeminiVoiceName)}
              className="px-2.5 py-1.5 text-xs font-bold rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white cursor-pointer"
            >
              {AI_VOICE_OPTIONS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label} · {language === 'hi' ? v.hintHi : v.hintEn}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Speed Selector */}
          <div
            className="inline-flex rounded-lg border-2 border-black dark:border-white overflow-hidden shrink-0"
            role="group"
            aria-label="Narration speed"
          >
            {[0.85, 1, 1.25].map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => narratorEngine.setRate(spd)}
                className={`px-2 py-1.5 font-mono text-[11px] font-bold tabular-nums cursor-pointer whitespace-nowrap ${
                  Math.abs(nav.rate - spd) < 0.05
                    ? 'bg-black text-white dark:bg-white dark:text-black'
                    : 'bg-white dark:bg-black text-black dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900'
                }`}
              >
                {spd}×
              </button>
            ))}
          </div>

          {/* Language Selector */}
          <div
            className="inline-flex rounded-lg border-2 border-black dark:border-white overflow-hidden shrink-0"
            role="group"
            aria-label="Narration language"
          >
            {(['auto', 'en', 'hi'] as NarratorLang[]).map((vl) => (
              <button
                key={vl}
                type="button"
                onClick={() => narratorEngine.setVoiceLang(vl)}
                className={`px-2.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  nav.voiceLang === vl
                    ? 'bg-black text-white dark:bg-white dark:text-black'
                    : 'bg-white dark:bg-black text-black dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900'
                }`}
              >
                {vl === 'auto' ? 'Auto' : vl === 'en' ? 'EN' : 'हिंदी'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Caption Transcript */}
      {primaryCaption && (
        <div className="pt-2 border-t border-neutral-300 dark:border-neutral-800 space-y-1">
          {!compact && (
            <div className="text-[11px] font-mono text-neutral-600 dark:text-neutral-400">
              {nav.speaking
                ? nav.activeVoiceLabel || `Gemini ${nav.aiVoiceName}`
                : language === 'hi'
                  ? `जेमिनी आवाज़ · ${nav.aiVoiceName}`
                  : `Gemini Voice · ${nav.aiVoiceName}`}
            </div>
          )}
          <p className="text-xs sm:text-sm leading-relaxed text-black dark:text-white font-medium">
            {primaryCaption}
          </p>
          {showBoth && (
            <p className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed">
              {nav.captionHi}
            </p>
          )}
        </div>
      )}

      {/* Clear Actionable Error / Notice (Icon + Text, never hue-only) */}
      {nav.voiceNotice && (
        <div
          role="alert"
          className="pt-2 border-t border-neutral-300 dark:border-neutral-800 flex items-start gap-2 text-xs font-semibold text-black dark:text-white"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{nav.voiceNotice}</span>
        </div>
      )}
    </div>
  );
};
