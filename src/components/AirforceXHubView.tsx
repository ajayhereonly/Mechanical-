import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  Clock,
  FileSpreadsheet,
  FileText,
  Layers,
  Moon,
  Printer,
  Radar,
  Sparkles,
  Sun,
  Zap,
} from 'lucide-react';
import {
  AirforceHubTab,
  AirforceMockRecord,
  AutoFixBannerData,
  LanguageMode,
  MechExamId,
  ThemeMode,
} from '../types/physics';
import { BUILTIN_SIMULATIONS, CHAPTERS } from '../data/simulations';
import {
  AIRFORCE_X_FLASHCARDS,
  AIRFORCE_X_PYQS,
  AIRFORCE_X_SHORTCUTS,
  FlashcardMasteryMap,
  getAirforcePyqsByChapter,
  getPyqsByExam,
  loadAirforceErrorBook,
  loadAirforceMockHistory,
  loadFlashcardMastery,
  MECH_EXAM_LIST,
  MECH_EXAM_PROFILES,
  saveAirforceErrorBook,
  saveAirforceMockHistory,
  saveFlashcardMastery,
} from '../data/airforceXBoosters';
import { formatBilingual } from '../utils/bilingual';
import { AirforceCbtMockWorkspace } from './airforce/AirforceCbtMockWorkspace';
import { AirforcePyqExplorerWorkspace } from './airforce/AirforcePyqExplorerWorkspace';
import {
  AirforceFlashcardsWorkspace,
  AirforceShortcutsWorkspace,
} from './airforce/AirforceShortcutsFlashcardsWorkspace';
import { AirforceWeightageErrorBookWorkspace } from './airforce/AirforceWeightageErrorBookWorkspace';
import { AirforcePrintMockWorkspace } from './airforce/AirforcePrintMockWorkspace';
import { useFirebaseSync } from '../contexts/FirebaseContext';
import { AudioControlStrip } from './AudioControlStrip';

interface AirforceXHubViewProps {
  language: LanguageMode;
  onLanguageChange: (lang: LanguageMode) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onLaunchSimulation: (simId: string) => void;
  onAutoFixConcept?: (data: AutoFixBannerData) => void;
  onOpenFormulaSheet: () => void;
}

const chapterById = new Map(CHAPTERS.map((c) => [c.id, c]));

const FLAGSHIP_EXAM_SIM_IDS = [
  'otto-diesel-cycle',
  'carnot-cycle',
  'rankine-cycle',
  'pipe-darcy-friction',
  'pelton-turbine',
  'centrifugal-pump',
  'heat-exchanger-lmtd',
  'mohrs-circle',
  'beam-sfd-bmd',
];

const EXTRA_HIGH_YIELD_ME_SIM_IDS = [
  'venturi-bernoulli',
  'composite-conduction',
  'vcr-refrigeration',
  'belt-drive-friction',
  'shaft-torsion',
  'euler-buckling',
  'damped-vibration',
  'merchant-cutting',
];

export const AirforceXHubView: React.FC<AirforceXHubViewProps> = ({
  language,
  onLanguageChange,
  theme,
  onToggleTheme,
  onLaunchSimulation,
  onAutoFixConcept,
  onOpenFormulaSheet,
}) => {
  const [selectedExam, setSelectedExam] = useState<'all' | MechExamId>('all');
  const [activeTab, setActiveTab] = useState<AirforceHubTab>('cbt-mock');
  const [pyqChapterJump, setPyqChapterJump] = useState<string>('all');

  const [errorBookIds, setErrorBookIds] = useState<string[]>(() => loadAirforceErrorBook());
  const { recordQuizResult } = useFirebaseSync();
  const [mockHistory, setMockHistory] = useState<AirforceMockRecord[]>(() =>
    loadAirforceMockHistory()
  );
  const [flashcardMastery, setFlashcardMastery] = useState<FlashcardMasteryMap>(() =>
    loadFlashcardMastery()
  );

  const activeExamPyqCount = useMemo(
    () => getPyqsByExam(selectedExam).length,
    [selectedExam]
  );

  const activeProfile =
    selectedExam === 'all' ? null : MECH_EXAM_PROFILES[selectedExam];

  const handleAddErrors = (ids: string[]) => {
    setErrorBookIds((prev) => {
      const merged = Array.from(new Set([...ids, ...prev]));
      saveAirforceErrorBook(merged);
      return merged;
    });
  };

  const handleToggleErrorBook = (pyqId: string) => {
    setErrorBookIds((prev) => {
      const exists = prev.includes(pyqId);
      const next = exists ? prev.filter((id) => id !== pyqId) : [pyqId, ...prev];
      saveAirforceErrorBook(next);
      return next;
    });
  };

  const handleRemoveError = (pyqId: string) => {
    setErrorBookIds((prev) => {
      const next = prev.filter((id) => id !== pyqId);
      saveAirforceErrorBook(next);
      return next;
    });
  };

  const handleClearErrorBook = () => {
    saveAirforceErrorBook([]);
    setErrorBookIds([]);
  };

  const handleSaveMockRecord = (record: AirforceMockRecord) => {
    setMockHistory((prev) => {
      const next = [record, ...prev].slice(0, 25);
      saveAirforceMockHistory(next);
      return next;
    });
    // Preserve mode: 'airforce' for Firestore security rules compatibility
    void recordQuizResult({
      mode: 'airforce',
      chapterId: record.setLabel || 'mech-exam-cbt',
      score: Math.max(0, record.correct),
      total: Math.max(1, record.maxScore),
      accuracy: record.accuracyPct,
    });
  };

  const handleClearMockHistory = () => {
    saveAirforceMockHistory([]);
    setMockHistory([]);
  };

  const handleSetFlashcardMastery = (cardId: string, status: 'known' | 'revise') => {
    setFlashcardMastery((prev) => {
      const next = { ...prev, [cardId]: status };
      saveFlashcardMastery(next);
      return next;
    });
  };

  const handleResetFlashcardMastery = () => {
    saveFlashcardMastery({});
    setFlashcardMastery({});
  };

  const handleOpenChapterPyqs = (chapterId: string) => {
    setPyqChapterJump(chapterId);
    setActiveTab('topic-pyq');
  };

  const flagshipSims = useMemo(
    () =>
      FLAGSHIP_EXAM_SIM_IDS.map((id) =>
        BUILTIN_SIMULATIONS.find((s) => s.id === id)
      ).filter((s): s is NonNullable<typeof s> => !!s),
    []
  );

  const coreHighYieldSims = useMemo(
    () =>
      EXTRA_HIGH_YIELD_ME_SIM_IDS.map((id) =>
        BUILTIN_SIMULATIONS.find((s) => s.id === id)
      ).filter((s): s is NonNullable<typeof s> => !!s),
    []
  );

  const examTabs: Array<{ id: AirforceHubTab; label: string; icon: React.ReactNode }> = [
    {
      id: 'cbt-mock',
      label:
        activeProfile
          ? `${activeProfile.shortName} CBT (${activeProfile.durationMinutes}m)`
          : language === 'hi'
            ? '4-परीक्षा CBT मॉक'
            : '4-Exam CBT Mock',
      icon: <Clock className="w-3.5 h-3.5" />,
    },
    {
      id: 'topic-pyq',
      label:
        language === 'hi'
          ? `विषय PYQs (${activeExamPyqCount})`
          : `Topic-Wise PYQs (${activeExamPyqCount})`,
      icon: <BookOpenCheck className="w-3.5 h-3.5" />,
    },
    {
      id: 'concepts-labs',
      label: language === 'hi' ? 'हाई-यील्ड ME लैब्स' : 'High-Yield ME Labs',
      icon: <Zap className="w-3.5 h-3.5" />,
    },
  ];

  const boosterTabs: Array<{ id: AirforceHubTab; label: string; icon: React.ReactNode }> = [
    {
      id: 'shortcuts',
      label:
        language === 'hi'
          ? `20-सेकंड शॉर्टकट (${AIRFORCE_X_SHORTCUTS.length})`
          : `20-Sec Shortcuts (${AIRFORCE_X_SHORTCUTS.length})`,
      icon: <Sparkles className="w-3.5 h-3.5" />,
    },
    {
      id: 'flashcards',
      label:
        language === 'hi'
          ? `वन-लाइनर कार्ड (${AIRFORCE_X_FLASHCARDS.length})`
          : `One-Liner Cards (${AIRFORCE_X_FLASHCARDS.length})`,
      icon: <Layers className="w-3.5 h-3.5" />,
    },
    {
      id: 'weightage-errors',
      label:
        language === 'hi'
          ? `वेटेज व त्रुटियाँ (${errorBookIds.length})`
          : `Weightage & Error Book (${errorBookIds.length})`,
      icon: <Radar className="w-3.5 h-3.5" />,
    },
    {
      id: 'print-mock',
      label: language === 'hi' ? 'प्रिंट 25-Q + OMR' : 'Printable 25-Q + OMR',
      icon: <Printer className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Top Studio Header Bar (hidden in print) */}
      <div className="no-print flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-4 border-b-2 border-black dark:border-white">
        <div>
          <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-black/60 dark:text-white/60">
            MECHANILIVE UNIFIED EXAM HUB · RVUNL JE · GATE ME · SSC JE · RRB JE · {AIRFORCE_X_PYQS.length} PYQS
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
            {language === 'hi'
              ? 'मैकेनिकल JE और GATE परीक्षा हब'
              : 'Mechanical JE & GATE Unified Exam Hub'}
          </h1>
          <p className="text-xs sm:text-sm text-black/75 dark:text-white/75 mt-1">
            {language === 'hi'
              ? 'RVUNL JE (+2/−0.5), GATE ME (+2/−0.66), SSC JE (+1/−0.25) व RRB JE (+1/−0.33) — लाइव CBT मॉक, वर्ष-टैग्ड PYQs, 20-सेकंड शॉर्टकट, फ्लैशकार्ड्स व प्रिंटेबल OMR।'
              : 'Switch effortlessly across RVUNL JE (+2/−0.5), GATE ME (+2/−0.66), SSC JE (+1/−0.25), and RRB JE (+1/−0.33) with authentic marking, PYQs, shortcuts & printable OMR.'}
          </p>
        </div>

        {/* Studio Utility Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <AudioControlStrip language={language} compact />
          <button
            type="button"
            onClick={onOpenFormulaSheet}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-2 border-black dark:border-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            {language === 'hi' ? 'सूत्र पत्रक' : 'Formula Sheet'}
          </button>

          <div className="inline-flex border-2 border-black dark:border-white">
            {(['en', 'hi', 'dual'] as LanguageMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onLanguageChange(m)}
                className={`px-2.5 py-1.5 text-xs font-bold whitespace-nowrap ${
                  language === m
                    ? 'bg-black text-white dark:bg-white dark:text-black'
                    : 'bg-white text-black dark:bg-black dark:text-white'
                }`}
              >
                {m === 'en' ? 'EN' : m === 'hi' ? 'हिंदी' : 'EN+हिं'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-2 border-black dark:border-white whitespace-nowrap"
            title="Toggle Black/White Board"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {theme === 'dark' ? 'White Board' : 'Black Board'}
          </button>
        </div>
      </div>

      {/* UNIFIED 4-EXAM SWITCHER STRIP (RVUNL JE · GATE ME · SSC JE · RRB JE) */}
      <div className="no-print border-2 border-black dark:border-white p-3.5 bg-white dark:bg-black space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] font-mono font-extrabold uppercase tracking-widest text-black/70 dark:text-white/70">
            {language === 'hi' ? 'लक्ष्य परीक्षा चुनें (4-Exam Switcher)' : 'SELECT TARGET EXAM (4-EXAM SWITCHER)'}
          </div>
          {activeProfile && (
            <div className="text-[11px] font-mono font-bold text-black dark:text-white">
              {activeProfile.examBody} · {activeProfile.patternBadge}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <button
            type="button"
            onClick={() => setSelectedExam('all')}
            className={`p-2.5 border-2 text-left transition-colors cursor-pointer ${
              selectedExam === 'all'
                ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white'
                : 'border-black/35 dark:border-white/35 hover:border-black dark:hover:border-white'
            }`}
          >
            <div className="text-xs font-extrabold">
              {language === 'hi' ? 'सभी 4 परीक्षाएँ' : 'All 4 Exams'}
            </div>
            <div className="text-[10px] font-mono opacity-80 mt-0.5">
              {AIRFORCE_X_PYQS.length} PYQs · 10 Subjects
            </div>
          </button>

          {MECH_EXAM_LIST.map((profile) => {
            const active = selectedExam === profile.id;
            const count = getPyqsByExam(profile.id).length;
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => setSelectedExam(profile.id)}
                className={`p-2.5 border-2 text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white'
                    : 'border-black/35 dark:border-white/35 hover:border-black dark:hover:border-white'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold">{profile.shortName}</span>
                  <span className="text-[10px] font-mono font-bold">{count}Q</span>
                </div>
                <div className="text-[10px] font-mono opacity-80 mt-0.5 truncate">
                  +{profile.marksCorrect} / −{profile.marksWrong} · {profile.durationMinutes}m
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2-Group Sub-Navigation Strip (hidden in print) */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="border-2 border-black dark:border-white p-3 bg-white dark:bg-black space-y-2">
          <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-black/60 dark:text-white/60">
            {language === 'hi' ? '1. परीक्षा अभ्यास और कॉन्सेप्ट लैब्स' : '1. Exam Practice & Concept Labs'}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {examTabs.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-2 transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white'
                      : 'border-black/35 dark:border-white/35 hover:border-black dark:hover:border-white'
                  }`}
                >
                  {t.icon}
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-2 border-black dark:border-white p-3 bg-white dark:bg-black space-y-2">
          <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-black/60 dark:text-white/60">
            {language === 'hi' ? '2. स्कोर बूस्टर और प्रिंटेबल OMR' : '2. Score Boosters & Printable OMR'}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {boosterTabs.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-2 transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white'
                      : 'border-black/35 dark:border-white/35 hover:border-black dark:hover:border-white'
                  }`}
                >
                  {t.icon}
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Workspace Renderer */}
      {activeTab === 'cbt-mock' && (
        <AirforceCbtMockWorkspace
          language={language}
          selectedExam={selectedExam}
          onAddErrors={handleAddErrors}
          onSaveMockRecord={handleSaveMockRecord}
          onLaunchSimulation={onLaunchSimulation}
          onAutoFixConcept={onAutoFixConcept}
        />
      )}

      {activeTab === 'topic-pyq' && (
        <AirforcePyqExplorerWorkspace
          key={`${pyqChapterJump}-${selectedExam}`}
          language={language}
          selectedExam={selectedExam}
          initialChapterId={pyqChapterJump}
          errorBookIds={errorBookIds}
          onToggleErrorBook={handleToggleErrorBook}
          onAddErrors={handleAddErrors}
          onLaunchSimulation={onLaunchSimulation}
          onAutoFixConcept={onAutoFixConcept}
        />
      )}

      {activeTab === 'concepts-labs' && (
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-black/60 dark:text-white/60">
                  HIGH-WEIGHTAGE JE &amp; GATE MODULES ({flagshipSims.length} LIVE 2D/3D LABS)
                </div>
                <h2 className="text-lg font-extrabold">
                  {language === 'hi'
                    ? 'प्रमुख RVUNL JE / GATE / SSC JE / RRB JE कॉन्सेप्ट सिमुलेशंस'
                    : 'Flagship RVUNL JE · GATE · SSC JE · RRB JE Concept Simulations'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onOpenFormulaSheet}
                className="inline-flex items-center gap-1.5 text-xs font-bold underline underline-offset-4"
              >
                <FileText className="w-3.5 h-3.5" />
                {language === 'hi' ? 'सभी सूत्र देखें' : 'View All Formulas'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {flagshipSims.map((sim) => {
                const ch = chapterById.get(sim.chapterId);
                const pyqCount = getAirforcePyqsByChapter(sim.chapterId).length;
                return (
                  <div
                    key={sim.id}
                    className="border-2 border-black dark:border-white p-4 bg-white dark:bg-black flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="text-[11px] font-mono font-bold text-black/65 dark:text-white/65">
                        {ch ? `${ch.number} · ${ch.classLevel}` : sim.chapterId} · {pyqCount} PYQs
                      </div>
                      <h3 className="text-base font-extrabold leading-snug">
                        {formatBilingual(sim.title, language)}
                      </h3>
                      <div className="p-2.5 bg-black text-white dark:bg-white dark:text-black font-mono text-xs font-bold overflow-x-auto">
                        {sim.formulaDisplay}
                      </div>
                      <p className="text-xs text-black/75 dark:text-white/75 leading-relaxed">
                        {formatBilingual(sim.subtitle, language)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-black/15 dark:border-white/15">
                      <button
                        type="button"
                        onClick={() => onLaunchSimulation(sim.id)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-extrabold border-2 border-black bg-black text-white hover:bg-black/85 dark:border-white dark:bg-white dark:text-black dark:hover:bg-white/85 whitespace-nowrap cursor-pointer"
                      >
                        {language === 'hi' ? 'लैब खोलें' : 'Launch Lab'}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenChapterPyqs(sim.chapterId)}
                        className="px-3 py-2 text-xs font-bold border-2 border-black dark:border-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {pyqCount} PYQs
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div>
              <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-black/60 dark:text-white/60">
                ESSENTIAL CORE LABS ({coreHighYieldSims.length} MODULES)
              </div>
              <h2 className="text-lg font-extrabold">
                {language === 'hi'
                  ? 'अतिरिक्त उच्च-अंक मैकेनिकल लैब्स (वेंचुरी, VCR, मरोड़, बकलिंग, कंपन, मर्चेंट)'
                  : 'Additional High-Yield ME Labs (Venturi, VCR, Torsion, Buckling, Vibrations, Cutting)'}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {coreHighYieldSims.map((sim) => {
                const ch = chapterById.get(sim.chapterId);
                const pyqCount = getAirforcePyqsByChapter(sim.chapterId).length;
                return (
                  <div
                    key={sim.id}
                    className="border-2 border-black/80 dark:border-white/80 p-3.5 bg-white dark:bg-black flex flex-col justify-between gap-2.5"
                  >
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-mono font-bold text-black/65 dark:text-white/65">
                        {ch ? ch.number : sim.chapterId} · {pyqCount} PYQs
                      </div>
                      <div className="text-sm font-extrabold leading-snug">
                        {formatBilingual(sim.title, language)}
                      </div>
                      <div className="font-mono text-[11px] text-black/75 dark:text-white/75 truncate">
                        {sim.formulaDisplay}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => onLaunchSimulation(sim.id)}
                        className="flex-1 px-2.5 py-1.5 text-[11px] font-extrabold border border-black bg-black text-white dark:border-white dark:bg-white dark:text-black whitespace-nowrap cursor-pointer"
                      >
                        {language === 'hi' ? 'लैब खोलें' : 'Open Lab'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenChapterPyqs(sim.chapterId)}
                        className="px-2.5 py-1.5 text-[11px] font-bold border border-black dark:border-white whitespace-nowrap cursor-pointer"
                      >
                        PYQs
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'shortcuts' && (
        <AirforceShortcutsWorkspace
          language={language}
          onLaunchSimulation={onLaunchSimulation}
        />
      )}

      {activeTab === 'flashcards' && (
        <AirforceFlashcardsWorkspace
          language={language}
          masteryMap={flashcardMastery}
          onSetMastery={handleSetFlashcardMastery}
          onResetMastery={handleResetFlashcardMastery}
        />
      )}

      {activeTab === 'weightage-errors' && (
        <AirforceWeightageErrorBookWorkspace
          language={language}
          selectedExam={selectedExam}
          errorBookIds={errorBookIds}
          mockHistory={mockHistory}
          onRemoveError={handleRemoveError}
          onClearErrorBook={handleClearErrorBook}
          onClearMockHistory={handleClearMockHistory}
          onOpenChapterPyqs={handleOpenChapterPyqs}
          onLaunchSimulation={onLaunchSimulation}
          onAutoFixConcept={onAutoFixConcept}
        />
      )}

      {activeTab === 'print-mock' && (
        <AirforcePrintMockWorkspace language={language} selectedExam={selectedExam} />
      )}
    </div>
  );
};
