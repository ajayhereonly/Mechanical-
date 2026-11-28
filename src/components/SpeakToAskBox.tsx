import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Mic,
  Send,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { LanguageMode, LiveSimTelemetry, PhysicsSimulation } from '../types/physics';
import { narratorEngine } from '../utils/narratorEngine';
import { stopPhysicsAudio } from '../utils/physicsAudio';

interface SpeakToAskBoxProps {
  simulation: PhysicsSimulation;
  params: Record<string, number>;
  telemetry: LiveSimTelemetry | null;
  language: LanguageMode;
}

type DoubtStatus = 'idle' | 'recording' | 'transcribing' | 'asking';

interface DoubtAnswer {
  answerEn: string;
  answerHi: string;
}

const MAX_RECORD_SECONDS = 45;

function pickSupportedRecorderMime(): string {
  if (typeof MediaRecorder === 'undefined') return 'audio/webm';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    } catch {
      // Try next codec
    }
  }
  return '';
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const SpeakToAskBox: React.FC<SpeakToAskBoxProps> = ({
  simulation,
  params,
  telemetry,
  language,
}) => {
  const [status, setStatus] = useState<DoubtStatus>('idle');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [question, setQuestion] = useState('');
  const [wasTranscribed, setWasTranscribed] = useState(false);
  const [answer, setAnswer] = useState<DoubtAnswer | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const mimeRef = useRef<string>('audio/webm');
  const unmountedRef = useRef(false);

  const releaseMicResources = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      }
      streamRef.current = null;
    }
    recorderRef.current = null;
  };

  // Clear stale answer when switching simulations
  useEffect(() => {
    setAnswer(null);
    setErrorMsg(null);
    setWasTranscribed(false);
  }, [simulation.id]);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.onstop = null;
          recorderRef.current.stop();
        } catch {
          // Ignore stop errors
        }
      }
      releaseMicResources();
    };
  }, []);

  const transcribeBlob = async (blob: Blob, mimeType: string) => {
    if (unmountedRef.current) return;
    if (!blob || blob.size < 256) {
      setStatus('idle');
      setErrorMsg(
        language === 'hi'
          ? 'ऑडियो रिकॉर्ड नहीं हो सका। कृपया फिर से बोलें।'
          : 'No audio captured. Please speak clearly and try again.'
      );
      return;
    }

    setStatus('transcribing');
    setErrorMsg(null);

    try {
      const audioBase64 = await blobToBase64(blob);
      const res = await fetch('/api/transcribe-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType: mimeType || blob.type || 'audio/webm',
          language,
        }),
      });
      const data = (await res.json()) as { transcript?: string; error?: string };
      if (unmountedRef.current) return;

      if (!res.ok || !data?.transcript) {
        throw new Error(data?.error || 'Could not transcribe audio right now.');
      }

      setQuestion(data.transcript);
      setWasTranscribed(true);
      setStatus('idle');
    } catch (err: unknown) {
      if (unmountedRef.current) return;
      setStatus('idle');
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Audio transcription failed. Check your Gemini API key in Settings > Secrets.'
      );
    }
  };

  const handleStartRecording = async () => {
    if (status !== 'idle') return;
    setErrorMsg(null);
    setWasTranscribed(false);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setErrorMsg(
        language === 'hi'
          ? 'इस ब्राउज़र में माइक्रोफ़ोन रिकॉर्डिंग उपलब्ध नहीं है। आप नीचे अपना प्रश्न टाइप कर सकते हैं।'
          : 'Microphone recording is not supported in this browser. You can type your physics doubt below.'
      );
      return;
    }

    // Silence active playback before recording
    narratorEngine.stopSpeaking();
    stopPhysicsAudio();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (unmountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      const preferredMime = pickSupportedRecorderMime();
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      mimeRef.current = recorder.mimeType || preferredMime || 'audio/webm';
      streamRef.current = stream;
      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const collected = chunksRef.current;
        const mime = mimeRef.current;
        chunksRef.current = [];
        releaseMicResources();
        const blob = new Blob(collected, { type: mime || 'audio/webm' });
        void transcribeBlob(blob, mime);
      };

      recorder.onerror = () => {
        releaseMicResources();
        if (!unmountedRef.current) {
          setStatus('idle');
          setErrorMsg('Microphone recording failed. Please try again.');
        }
      };

      recorder.start(250);
      setElapsedSec(0);
      setStatus('recording');

      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => {
          const next = prev + 1;
          if (next >= MAX_RECORD_SECONDS && recorderRef.current?.state === 'recording') {
            try {
              recorderRef.current.stop();
            } catch {
              // Ignore
            }
          }
          return next;
        });
      }, 1000);
    } catch {
      releaseMicResources();
      setStatus('idle');
      setErrorMsg(
        language === 'hi'
          ? 'माइक्रोफ़ोन अनुमति अस्वीकार की गई। कृपया ब्राउज़र सेटिंग्स में माइक्रोफ़ोन अनुमति दें।'
          : 'Microphone access was denied. Allow microphone permission in your browser to speak your doubt.'
      );
    }
  };

  const handleStopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        releaseMicResources();
        setStatus('idle');
      }
    } else {
      releaseMicResources();
      setStatus('idle');
    }
  };

  const handleAskDoubt = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || status !== 'idle') return;

    setStatus('asking');
    setErrorMsg(null);

    const paramsSummary = simulation.variables
      .map((v) => `${v.label.en} (${v.symbol}) = ${params[v.key] ?? v.defaultValue} ${v.unit}`)
      .join(', ');

    try {
      const res = await fetch('/api/ask-doubt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          simTitle: `${simulation.title.en} (${simulation.title.hi})`,
          formula: simulation.formulaDisplay,
          paramsSummary,
          telemetryFormula: telemetry?.substitutedFormula || simulation.formulaDisplay,
          language,
        }),
      });
      const data = (await res.json()) as { answer?: DoubtAnswer; error?: string };
      if (unmountedRef.current) return;

      if (!res.ok || !data?.answer) {
        throw new Error(data?.error || 'Could not answer your physics doubt right now.');
      }

      setAnswer(data.answer);
      setStatus('idle');
    } catch (err: unknown) {
      if (unmountedRef.current) return;
      setStatus('idle');
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not get an answer. Check your Gemini API key in Settings > Secrets.'
      );
    }
  };

  const handleListenAnswer = () => {
    if (!answer) return;
    narratorEngine.unlockOnUserGesture();
    narratorEngine.speakBilingual(
      { en: answer.answerEn, hi: answer.answerHi || answer.answerEn },
      language,
      'ai',
      true
    );
  };

  const primaryAnswer = answer
    ? language === 'hi'
      ? answer.answerHi || answer.answerEn
      : answer.answerEn || answer.answerHi
    : '';
  const showSecondaryHindi =
    Boolean(answer) &&
    language === 'dual' &&
    Boolean(answer?.answerHi) &&
    answer?.answerHi !== answer?.answerEn;

  return (
    <section
      aria-label={language === 'hi' ? 'बोलकर प्रश्न पूछें' : 'Speak-to-Ask Physics Doubt Box'}
      className="rounded-xl border-2 border-black dark:border-white bg-white dark:bg-black p-3.5 space-y-2.5"
    >
      <form onSubmit={(e) => void handleAskDoubt(e)} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
        {status === 'recording' ? (
          <button
            type="button"
            onClick={handleStopRecording}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] text-xs font-extrabold rounded-lg border-2 border-black dark:border-white bg-black text-white dark:bg-white dark:text-black cursor-pointer whitespace-nowrap shrink-0"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            <span>{language === 'hi' ? 'रोकें व लिखें' : 'Stop'}</span>
            <span className="font-mono tabular-nums ml-0.5">{formatSeconds(elapsedSec)}</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={status === 'transcribing' || status === 'asking'}
            onClick={() => void handleStartRecording()}
            title={
              language === 'hi'
                ? 'माइक से अपना भौतिकी संदेह बोलें (Gemini ट्रांसक्राइब)'
                : 'Speak your physics doubt (Gemini 3.5 Transcribe)'
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] text-xs font-extrabold rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {status === 'transcribing' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Mic className="w-4 h-4" />
            )}
            <span>
              {status === 'transcribing'
                ? language === 'hi'
                  ? 'ट्रांसक्राइब हो रहा है...'
                  : 'Transcribing...'
                : language === 'hi'
                  ? 'बोलकर पूछें'
                  : 'Speak Doubt'}
            </span>
          </button>
        )}

        <input
          type="text"
          value={question}
          onChange={(e) => {
            setQuestion(e.target.value);
            if (wasTranscribed) setWasTranscribed(false);
          }}
          disabled={status === 'recording' || status === 'transcribing'}
          placeholder={
            status === 'recording'
              ? language === 'hi'
                ? 'सुन रहे हैं... अपना भौतिकी प्रश्न बोलें'
                : 'Listening... speak your physics question now'
              : language === 'hi'
                ? 'बोलें या इस सिमुलेशन के बारे में संदेह लिखें...'
                : 'Speak or type a physics doubt about this simulation...'
          }
          className="flex-1 min-w-[180px] min-h-[42px] px-3 py-2 text-xs sm:text-sm font-medium rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white placeholder:text-neutral-500 dark:placeholder:text-neutral-400 focus:outline-none"
        />

        <button
          type="submit"
          disabled={status !== 'idle' || !question.trim()}
          className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] text-xs font-extrabold rounded-lg border-2 border-black dark:border-white bg-black text-white dark:bg-white dark:text-black hover:opacity-85 disabled:opacity-45 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
        >
          {status === 'asking' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
          <span>{language === 'hi' ? 'पूछें' : 'Ask'}</span>
        </button>
      </form>

      {wasTranscribed && status === 'idle' && !answer && !errorMsg && (
        <div className="text-[11px] font-mono text-neutral-600 dark:text-neutral-400">
          {language === 'hi'
            ? 'माइक से ट्रांसक्राइब किया गया — ज़रूरत हो तो सुधारें या "पूछें" दबाएँ।'
            : 'Transcribed from microphone — edit if needed or tap Ask.'}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="pt-2 border-t border-neutral-300 dark:border-neutral-800 flex items-start gap-2 text-xs font-semibold text-black dark:text-white"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="flex-1">{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            aria-label="Dismiss error"
            className="p-0.5 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {answer && (
        <div className="pt-2.5 border-t border-neutral-300 dark:border-neutral-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-black dark:text-white">
              {language === 'hi' ? 'उत्तर' : 'Answer'}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleListenAnswer}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors cursor-pointer whitespace-nowrap"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{language === 'hi' ? 'सुनें' : 'Listen'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAnswer(null);
                  setQuestion('');
                  setWasTranscribed(false);
                }}
                aria-label="Clear answer"
                className="p-1 rounded-lg border-2 border-black dark:border-white hover:bg-neutral-100 dark:hover:bg-neutral-900 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <p className="text-xs sm:text-sm leading-relaxed font-medium text-black dark:text-white">
            {primaryAnswer}
          </p>
          {showSecondaryHindi && (
            <p className="text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
              {answer.answerHi}
            </p>
          )}
        </div>
      )}
    </section>
  );
};
