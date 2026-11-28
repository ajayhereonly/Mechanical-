import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, PhoneCall, PhoneOff, Send, Volume2, X } from 'lucide-react';
import { LanguageMode, LiveSimTelemetry, PhysicsSimulation } from '../types/physics';
import {
  LiveTranscriptEntry,
  LiveTutorClient,
  LiveTutorStatus,
} from '../utils/liveTutorClient';
import { narratorEngine } from '../utils/narratorEngine';
import { stopPhysicsAudio } from '../utils/physicsAudio';
import { getBilingualPrimary } from '../utils/bilingual';

interface LiveTutorDrawerProps {
  open: boolean;
  onClose: () => void;
  simulation: PhysicsSimulation;
  params: Record<string, number>;
  telemetry: LiveSimTelemetry | null;
  language: LanguageMode;
}

export const LiveTutorDrawer: React.FC<LiveTutorDrawerProps> = ({
  open,
  onClose,
  simulation,
  params,
  telemetry,
  language,
}) => {
  const [status, setStatus] = useState<LiveTutorStatus>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [tutorSpeaking, setTutorSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [entries, setEntries] = useState<LiveTranscriptEntry[]>([]);
  const [textInput, setTextInput] = useState('');

  const clientRef = useRef<LiveTutorClient | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries]);

  // Tear down cleanly on unmount or drawer close
  useEffect(() => {
    if (!open && clientRef.current) {
      clientRef.current.disconnect();
      clientRef.current = null;
      setStatus('idle');
      setTutorSpeaking(false);
    }
  }, [open]);

  useEffect(() => {
    return () => {
      clientRef.current?.disconnect(false);
      clientRef.current = null;
    };
  }, []);

  if (!open) return null;

  const buildParamsSummary = () => {
    const vars = simulation.variables
      .map((v) => `${v.label.en} (${v.symbol}) = ${params[v.key] ?? v.defaultValue} ${v.unit}`)
      .join(', ');
    const calc = telemetry?.substitutedFormula ? ` | Live calc: ${telemetry.substitutedFormula}` : '';
    return `${vars}${calc}`;
  };

  const handleStartSession = async () => {
    // Pause Narrator and ambient physics tone so mic hears the student cleanly
    narratorEngine.stopSpeaking();
    stopPhysicsAudio();
    setErrorMsg(null);
    setMuted(false);

    const client = new LiveTutorClient({
      onStatus: (nextStatus, err) => {
        setStatus(nextStatus);
        if (err) setErrorMsg(err);
      },
      onSpeaking: (sp) => setTutorSpeaking(sp),
      onTranscript: (role, delta) => {
        setEntries((prev) => {
          const last = prev[prev.length - 1];
          if (last && last.role === role) {
            const copy = [...prev];
            copy[copy.length - 1] = {
              ...last,
              text: `${last.text}${last.text.endsWith(' ') || delta.startsWith(' ') ? '' : ' '}${delta}`.trim(),
            };
            return copy;
          }
          return [
            ...prev.slice(-18),
            { id: `${Date.now()}_${Math.random()}`, role, text: delta.trim() },
          ];
        });
      },
      onTurnComplete: () => {
        // Insert a fresh role boundary cleanly on next message by keeping history intact
      },
    });

    clientRef.current = client;
    await client.connect({
      simTitle: `${simulation.title.en} (${simulation.title.hi})`,
      formula: simulation.formulaDisplay,
      paramsSummary: buildParamsSummary(),
      language,
      voiceName: 'Zephyr',
    });
  };

  const handleEndSession = () => {
    clientRef.current?.disconnect();
    clientRef.current = null;
    setStatus('idle');
    setTutorSpeaking(false);
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    clientRef.current?.setMuted(next);
  };

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    clientRef.current?.sendTextQuestion(textInput);
    setTextInput('');
  };

  const quickPrompts =
    language === 'hi'
      ? [
          'इस सिमुलेशन में अभी क्या हो रहा है? आसान भाषा में समझाओ।',
          'अगर मैं पहला स्लाइडर दोगुना करूँ तो क्या बदलेगा?',
          'इसका एक रोज़मर्रा की ज़िंदगी का उदाहरण दो।',
        ]
      : [
          'Explain what is happening right now in simple words.',
          'What changes if I double the main slider value?',
          'Give me a real-life example of this formula.',
        ];

  return (
    <div
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-label="Live AI Physics Tutor"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-2xl border-2 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white shadow-2xl overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 py-3.5 border-b-2 border-black dark:border-white">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-extrabold truncate">
              {language === 'hi' ? 'लाइव AI भौतिकी शिक्षक (आवाज़ बातचीत)' : 'Live AI Physics Tutor'}
            </h2>
            <p className="text-[11px] font-mono text-neutral-600 dark:text-neutral-400 truncate">
              {getBilingualPrimary(simulation.title, language)} · {simulation.formulaDisplay}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              handleEndSession();
              onClose();
            }}
            aria-label="Close Live AI Physics Tutor"
            className="min-w-[40px] min-h-[40px] rounded-xl border-2 border-black dark:border-white flex items-center justify-center hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Voice Status & Call Action Bar */}
        <div className="shrink-0 px-4 py-3 border-b border-neutral-300 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2 bg-neutral-50 dark:bg-neutral-950">
          <div className="text-xs font-mono font-extrabold">
            {status === 'idle' && (language === 'hi' ? 'तैयार — शुरू करने के लिए टैप करें' : 'Ready — Tap Start to speak')}
            {status === 'connecting' && (language === 'hi' ? 'शिक्षक से जुड़ रहा है...' : 'Connecting live voice...')}
            {status === 'live' &&
              (tutorSpeaking
                ? language === 'hi'
                  ? 'शिक्षक बोल रहे हैं (बीच में बोलकर रोक सकते हैं)'
                  : 'Tutor speaking (interrupt anytime)'
                : muted
                  ? language === 'hi'
                    ? 'माइक म्यूट है'
                    : 'Microphone muted'
                  : language === 'hi'
                    ? 'सुन रहा है — अंग्रेज़ी या हिंदी में पूछें'
                    : 'Listening — ask in English or Hindi')}
            {status === 'error' && (language === 'hi' ? 'कनेक्शन त्रुटि' : 'Connection error')}
          </div>

          <div className="flex items-center gap-1.5">
            {status === 'live' ? (
              <>
                <button
                  type="button"
                  onClick={handleToggleMute}
                  className={`min-h-[38px] px-3 rounded-lg border-2 border-black dark:border-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
                    muted
                      ? 'bg-black text-white dark:bg-white dark:text-black'
                      : 'bg-white dark:bg-black text-black dark:text-white'
                  }`}
                >
                  {muted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  <span>{muted ? 'Unmute' : 'Mute'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleEndSession}
                  className="min-h-[38px] px-3 rounded-lg border-2 border-black dark:border-white bg-black text-white dark:bg-white dark:text-black text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <PhoneOff className="w-3.5 h-3.5" />
                  <span>{language === 'hi' ? 'समाप्त' : 'End'}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={status === 'connecting'}
                onClick={() => void handleStartSession()}
                className="min-h-[40px] px-4 rounded-lg border-2 border-black dark:border-white bg-black text-white dark:bg-white dark:text-black text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>
                  {status === 'connecting'
                    ? language === 'hi'
                      ? 'जुड़ रहा है...'
                      : 'Connecting...'
                    : language === 'hi'
                      ? 'लाइव बातचीत शुरू करें'
                      : 'Start Live Voice'}
                </span>
              </button>
            )}
          </div>
        </div>

        {errorMsg && (
          <div className="shrink-0 px-4 py-2 border-b border-black dark:border-white bg-neutral-100 dark:bg-neutral-900 text-xs font-bold">
            {errorMsg}
          </div>
        )}

        {/* Transcript Stream */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto lab-scroll p-4 space-y-2.5 min-h-[200px]">
          {entries.length === 0 ? (
            <div className="space-y-3 py-2">
              <p className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed">
                {language === 'hi'
                  ? 'अंग्रेज़ी, हिंदी या हिंग्लिश में सीधे बोलकर अपने शंका पूछें। AI शिक्षक आपके वर्तमान सिमुलेशन और स्लाइडर मानों को देखकर तुरंत उत्तर देंगे।'
                  : 'Speak naturally in English, Hindi, or Hinglish. The Live AI Tutor sees your active simulation and live slider values and answers by voice immediately.'}
              </p>
              {status === 'live' && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-mono font-extrabold uppercase text-neutral-600 dark:text-neutral-400">
                    {language === 'hi' ? 'तुरंत पूछें:' : 'Quick questions:'}
                  </div>
                  {quickPrompts.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => clientRef.current?.sendTextQuestion(q)}
                      className="w-full text-left px-3 py-2 rounded-lg border border-black/40 dark:border-white/40 hover:border-black dark:hover:border-white text-xs font-bold cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            entries.map((entry) => (
              <div
                key={entry.id}
                className={`p-3 rounded-xl border-2 text-xs leading-relaxed ${
                  entry.role === 'user'
                    ? 'ml-8 border-black/40 dark:border-white/40 bg-neutral-50 dark:bg-neutral-950'
                    : 'mr-8 border-black dark:border-white bg-white dark:bg-black'
                }`}
              >
                <div className="flex items-center gap-1 font-mono text-[10px] font-extrabold uppercase text-neutral-600 dark:text-neutral-400 mb-1">
                  {entry.role === 'tutor' && <Volume2 className="w-3 h-3" />}
                  <span>{entry.role === 'user' ? (language === 'hi' ? 'आप' : 'You') : 'MechaniLive Tutor'}</span>
                </div>
                <p className="font-semibold">{entry.text}</p>
              </div>
            ))
          )}
        </div>

        {/* Optional Type-a-Question Bar while Live */}
        {status === 'live' && (
          <form
            onSubmit={handleSendText}
            className="shrink-0 p-3 border-t-2 border-black dark:border-white flex items-center gap-2 bg-white dark:bg-black"
          >
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={
                language === 'hi' ? 'या यहाँ प्रश्न लिखें...' : 'Or type a question while live...'
              }
              className="flex-1 min-h-[40px] px-3 rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black text-xs font-semibold focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Send question to Live Tutor"
              className="min-w-[40px] min-h-[40px] rounded-lg border-2 border-black dark:border-white bg-black text-white dark:bg-white dark:text-black flex items-center justify-center cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
