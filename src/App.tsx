import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Box,
  Calculator,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Compass,
  Contrast,
  Grid,
  HelpCircle,
  Layers,
  LogIn,
  LogOut,
  Maximize2,
  Mic,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  SkipForward,
  Wrench,
  X,
} from 'lucide-react';
import {
  BUILTIN_SIMULATIONS,
  CHAPTERS,
  getDefaultParams,
  getSimShortTabLabel,
  getSimulationsByChapter,
} from './data/simulations';
import { ALL_PRACTICE_QUESTIONS } from './data/questionBank';
import { AIRFORCE_X_PYQS } from './data/airforceXBoosters';
import {
  AppView,
  AutoFixBannerData,
  ChalkStroke,
  ChalkTone,
  DrawingTool,
  LanguageMode,
  LiveSimTelemetry,
  PhysicsSimulation,
  SceneMode,
  SolverStudioTab,
  ThemeMode,
  WhatIfPrompt,
} from './types/physics';
import { getBilingualPrimary, getBilingualSecondary, UI_TEXT } from './utils/bilingual';
import { SimulationCanvas } from './components/SimulationCanvas';
import { Simulation3DCanvas } from './components/Simulation3DCanvas';
import { LiveGraph } from './components/LiveGraph';
import { ControlConceptDeck } from './components/ControlConceptDeck';
import { ChapterExplorer } from './components/ChapterExplorer';
import { PracticeBankView } from './components/PracticeBankView';
import { CustomFormulaLab } from './components/CustomFormulaLab';
import { FormulaSheetView } from './components/FormulaSheetView';
import { ChalkboardToolbar } from './components/ChalkboardToolbar';
import { CompareStage } from './components/CompareStage';
import { SolverStudioView } from './components/SolverStudioView';
import { AirforceXHubView } from './components/AirforceXHubView';
import { AudioControlStrip } from './components/AudioControlStrip';
import { NarratorBar } from './components/NarratorBar';
import { FullScreenExperimentModal } from './components/FullScreenExperimentModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import {
  OfflineInstallCenterModal,
  SmartMobileInstallBanner,
} from './components/OfflineInstallCenter';
import { AndroidBottomNav } from './components/AndroidBottomNav';
import { MobileLandscapeShell } from './components/MobileLandscapeShell';
import { LiveTutorDrawer } from './components/LiveTutorDrawer';
import { SpeakToAskBox } from './components/SpeakToAskBox';
import { useFirebaseSync } from './contexts/FirebaseContext';
import { playSliderStepCue, stopPhysicsAudio } from './utils/physicsAudio';
import { narratorEngine } from './utils/narratorEngine';
import { triggerHaptic, useWakeLock } from './utils/androidFeedback';
import { useMobileLandscape } from './utils/useMobileLandscape';
import { captureAndSaveLabSnapshot } from './utils/labSnapshot';

const STORAGE_CUSTOM_SIMS = 'mechanilive_custom_sims_v1';
const STORAGE_POLARITY = 'mechanilive_bw_polarity';
const STORAGE_LANG = 'mechanilive_lang';
const STORAGE_HAPTICS = 'mechanilive_haptics_v1';

function getInitialAppView(): AppView {
  if (typeof window === 'undefined') return 'simulation';
  const param = new URLSearchParams(window.location.search).get('view');
  if (
    param === 'simulation' ||
    param === 'solver' ||
    param === 'airforce' ||
    param === 'chapters' ||
    param === 'practice' ||
    param === 'custom' ||
    param === 'sheet'
  ) {
    return param;
  }
  return 'simulation';
}

function loadSavedCustomSims(): PhysicsSimulation[] {
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOM_SIMS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  // Default to Pure White Board ('light') for bright classroom projectors; 1-click flip to Pure Black Board ('dark')
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      return localStorage.getItem(STORAGE_POLARITY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [language, setLanguage] = useState<LanguageMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LANG);
      if (saved === 'en' || saved === 'hi' || saved === 'dual') return saved;
    } catch {}
    return 'dual';
  });

  const [view, setView] = useState<AppView>(getInitialAppView);
  const [customSimulations, setCustomSimulations] = useState<PhysicsSimulation[]>(loadSavedCustomSims);
  const [activeSimId, setActiveSimId] = useState<string>('otto-diesel-cycle');

  const allSimulations = useMemo(
    () => [...BUILTIN_SIMULATIONS, ...customSimulations],
    [customSimulations]
  );

  const activeSimulation = useMemo(
    () => allSimulations.find((s) => s.id === activeSimId) ?? BUILTIN_SIMULATIONS[0],
    [allSimulations, activeSimId]
  );

  const [params, setParams] = useState<Record<string, number>>(() =>
    getDefaultParams(
      BUILTIN_SIMULATIONS.find((s) => s.id === 'otto-diesel-cycle') ?? BUILTIN_SIMULATIONS[0]
    )
  );
  const [use3D, setUse3D] = useState<boolean>(() => {
    const init = BUILTIN_SIMULATIONS.find((s) => s.id === 'otto-diesel-cycle') ?? BUILTIN_SIMULATIONS[0];
    return Boolean(init.default3D);
  });
  const [practiceChapterId, setPracticeChapterId] = useState<string>('ic-engines-rac');
  const [isPlaying, setIsPlaying] = useState(true);
  const [simSpeed, setSimSpeed] = useState<number>(1);
  const [showVectors, setShowVectors] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [resetToken, setResetToken] = useState(0);
  const [stepToken, setStepToken] = useState(0);
  const [telemetry, setTelemetry] = useState<LiveSimTelemetry | null>(null);
  const [activeProofId, setActiveProofId] = useState<string | null>(null);

  // Presenter, Compare Mode, Full-Screen Experiment, Real-Life Scene, Collapsible Drawers & Chalkboard state
  const [isPresenterMode, setIsPresenterMode] = useState(false);
  const [isCompareMode, setIsCompareMode] = useState(false);
  const [sceneMode, setSceneMode] = useState<SceneMode>('lab');
  const [isFullScreenExp, setIsFullScreenExp] = useState(false);
  const [toolsDrawerOpen, setToolsDrawerOpen] = useState(false);
  const [slidersOpen, setSlidersOpen] = useState(true);
  const [strobeEnabled, setStrobeEnabled] = useState(false);
  const [liveTutorOpen, setLiveTutorOpen] = useState(false);
  const [lastChangedVarKey, setLastChangedVarKey] = useState<string | null>(null);
  const [autoFixBanner, setAutoFixBanner] = useState<AutoFixBannerData | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawTool, setDrawTool] = useState<DrawingTool>('pen');
  const [drawTone, setDrawTone] = useState<ChalkTone>('primary');
  const [strokes, setStrokes] = useState<ChalkStroke[]>([]);

  // Firebase Auth & Cloud Firestore Sync
  const {
    user,
    signingIn,
    syncedPrefs,
    syncedCustomLabs,
    bookmarks,
    signInWithGoogle,
    signOutUser,
    savePreferences,
    saveCustomLab,
    deleteCustomLab,
    toggleBookmark,
    isBookmarked,
  } = useFirebaseSync();
  const appliedCloudPrefsUidRef = useRef<string | null>(null);

  // Solver Studio deep-link handoff state
  const [solverLaunch, setSolverLaunch] = useState<{
    tab: SolverStudioTab;
    simId?: string | null;
    params?: Record<string, number> | null;
    token: number;
  }>({ tab: 'equation', simId: null, params: null, token: 0 });

  // Mobile, Offline Install Center, Snapshot & Landscape Studio state
  const [installCenterOpen, setInstallCenterOpen] = useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_HAPTICS) !== 'false';
    } catch {
      return true;
    }
  });
  const [gestureHud, setGestureHud] = useState<'play' | 'pause' | null>(null);
  const wakeLock = useWakeLock();
  const landscape = useMobileLandscape();
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const lastStageTapRef = useRef<number>(0);
  const gestureHudTimerRef = useRef<number | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const proofAnimRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  const fireHaptic = useCallback(
    (pattern: 'tap' | 'confirm' | 'listen' | 'error') => {
      triggerHaptic(pattern, hapticsEnabled);
    },
    [hapticsEnabled]
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Sync Tailwind dark class AND Android system status bar theme-color meta tag
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#000000' : '#ffffff');
    }
    try {
      localStorage.setItem(STORAGE_POLARITY, theme);
    } catch {}
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LANG, language);
    } catch {}
  }, [language]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CUSTOM_SIMS, JSON.stringify(customSimulations));
    } catch {}
  }, [customSimulations]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HAPTICS, String(hapticsEnabled));
    } catch {}
  }, [hapticsEnabled]);

  // Merge cloud-synced custom labs into local list when signed in
  useEffect(() => {
    if (!user || syncedCustomLabs.length === 0) return;
    setCustomSimulations((prev) => {
      const byId = new Map<string, PhysicsSimulation>();
      for (const sim of syncedCustomLabs) byId.set(sim.id, sim);
      for (const sim of prev) {
        if (!byId.has(sim.id)) byId.set(sim.id, sim);
      }
      return Array.from(byId.values());
    });
  }, [user, syncedCustomLabs]);

  // Apply cloud preferences once per signed-in session
  useEffect(() => {
    if (!user) {
      appliedCloudPrefsUidRef.current = null;
      return;
    }
    if (!syncedPrefs || appliedCloudPrefsUidRef.current === user.uid) return;
    appliedCloudPrefsUidRef.current = user.uid;
    setTheme(syncedPrefs.theme);
    setLanguage(syncedPrefs.language);
    landscape.setPref(syncedPrefs.landscapeMode);
    narratorEngine.setEngineMode(syncedPrefs.narratorEngineMode);
    narratorEngine.setAiVoiceName(syncedPrefs.narratorVoice);
    narratorEngine.setVoiceLang(syncedPrefs.narratorLang);
    narratorEngine.setRate(syncedPrefs.narratorRate);
  }, [user, syncedPrefs, landscape]);

  // Persist user preferences to Firestore (debounced) when signed in
  useEffect(() => {
    if (!user || !user.emailVerified) return;
    const timer = window.setTimeout(() => {
      const nState = narratorEngine.getState();
      void savePreferences({
        theme,
        language,
        landscapeMode: landscape.pref,
        narratorEngineMode: nState.engineMode,
        narratorVoice: nState.aiVoiceName,
        narratorLang: nState.voiceLang,
        narratorRate: nState.rate,
      });
    }, 650);
    return () => window.clearTimeout(timer);
  }, [user, theme, language, landscape.pref, savePreferences]);

  // Silence continuous physics audio & TTS narrator immediately when leaving simulator view or entering compare mode
  useEffect(() => {
    if (view !== 'simulation' || isCompareMode) {
      stopPhysicsAudio();
      narratorEngine.stopSpeaking();
    }
  }, [view, isCompareMode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isPresenterMode) {
        setIsPresenterMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPresenterMode]);

  const stopProofAnimation = () => {
    if (proofAnimRef.current !== null) {
      cancelAnimationFrame(proofAnimRef.current);
      proofAnimRef.current = null;
    }
  };

  const selectSimulation = useCallback(
    (id: string) => {
      stopProofAnimation();
      narratorEngine.stopSpeaking();
      const target = allSimulations.find((s) => s.id === id);
      if (!target) return;
      setActiveSimId(target.id);
      setParams(getDefaultParams(target));
      setUse3D(Boolean(target.default3D));
      if (!target.isCustom) {
        setPracticeChapterId(target.chapterId);
      }
      setActiveProofId(null);
      setLastChangedVarKey(null);
      setAutoFixBanner(null);
      setStrokes([]);
      setIsPlaying(true);
      setResetToken((t) => t + 1);
      setView('simulation');
    },
    [allSimulations]
  );

  const handleAutoFixConcept = useCallback(
    (data: AutoFixBannerData) => {
      stopProofAnimation();
      const target =
        allSimulations.find((s) => s.id === data.simId) ?? BUILTIN_SIMULATIONS[0];
      const baseParams = getDefaultParams(target);
      const mergedParams = {
        ...baseParams,
        ...(data.appliedParams ?? target.presets?.[0]?.params ?? {}),
      };
      setActiveSimId(target.id);
      setParams(mergedParams);
      setUse3D(true);
      setSceneMode('lab');
      setIsCompareMode(false);
      setIsPresenterMode(false);
      setIsFullScreenExp(false);
      setIsDrawing(false);
      if (!target.isCustom) {
        setPracticeChapterId(target.chapterId);
      }
      setActiveProofId(null);
      setLastChangedVarKey(null);
      setStrokes([]);
      setAutoFixBanner(data);
      setIsPlaying(true);
      setResetToken((t) => t + 1);
      setView('simulation');
      narratorEngine.speakBilingual(
        { en: data.explanationEn, hi: data.explanationHi },
        language,
        'autofix'
      );
      showToast(
        language === 'hi'
          ? '3D लैब में अवधारणा ऑटो-फ़िक्स सक्रिय'
          : 'Concept Auto-Fix loaded live in 3D'
      );
    },
    [allSimulations, language, showToast]
  );

  const openPracticeForChapter = useCallback((chapterId: string) => {
    setIsPresenterMode(false);
    setPracticeChapterId(chapterId);
    setView('practice');
  }, []);

  const launchChapterSimulation = useCallback(
    (chapterId: string) => {
      const target = BUILTIN_SIMULATIONS.find((s) => s.chapterId === chapterId);
      if (target) {
        selectSimulation(target.id);
      }
    },
    [selectSimulation]
  );

  const openSolverForActiveSim = useCallback(() => {
    setIsPresenterMode(false);
    setSolverLaunch((prev) => ({
      tab: 'equation',
      simId: activeSimulation.isCustom ? null : activeSimulation.id,
      params: { ...params },
      token: prev.token + 1,
    }));
    setView('solver');
  }, [activeSimulation, params]);

  const openDerivationForActiveSim = useCallback(() => {
    setIsPresenterMode(false);
    setSolverLaunch((prev) => ({
      tab: 'derivations',
      simId: activeSimulation.isCustom ? null : activeSimulation.id,
      params: null,
      token: prev.token + 1,
    }));
    setView('solver');
  }, [activeSimulation]);

  const handleParamChange = useCallback(
    (key: string, value: number) => {
      stopProofAnimation();
      setActiveProofId(null);
      setLastChangedVarKey(key);
      const nextParams = { ...params, [key]: value };
      setParams(nextParams);

      const vDef = activeSimulation.variables.find((v) => v.key === key);
      if (vDef && vDef.max > vDef.min) {
        playSliderStepCue((value - vDef.min) / (vDef.max - vDef.min));
      }

      if (!isCompareMode) {
        narratorEngine.narrateSliderChange(
          activeSimulation,
          key,
          value,
          nextParams,
          telemetry,
          sceneMode,
          language
        );
      }
    },
    [params, isCompareMode, activeSimulation, telemetry, sceneMode, language]
  );

  const handleApplyParams = useCallback((nextParams: Record<string, number>) => {
    stopProofAnimation();
    setActiveProofId(null);
    setParams((prev) => ({ ...prev, ...nextParams }));
    setIsPlaying(true);
    setResetToken((t) => t + 1);
  }, []);

  const handleResetDefaults = useCallback(() => {
    stopProofAnimation();
    setActiveProofId(null);
    setParams(getDefaultParams(activeSimulation));
    setResetToken((t) => t + 1);
    setIsPlaying(true);
  }, [activeSimulation]);

  const handleRunProof = useCallback(
    (prompt: WhatIfPrompt) => {
      stopProofAnimation();
      setActiveProofId(prompt.id);
      setIsPlaying(true);

      const startParams = { ...params };
      const targetParams = { ...params, ...prompt.targetParams };
      const durationMs = 520;
      const startTime = performance.now();

      const stepAnim = (now: number) => {
        const progress = Math.min(1, (now - startTime) / durationMs);
        const eased = 1 - Math.pow(1 - progress, 3);
        const interpolated: Record<string, number> = {};
        for (const v of activeSimulation.variables) {
          const from = startParams[v.key] ?? v.defaultValue;
          const to = targetParams[v.key] ?? from;
          const raw = from + (to - from) * eased;
          const snapped = Math.round(raw / v.step) * v.step;
          interpolated[v.key] = Number(snapped.toFixed(4));
        }
        setParams(interpolated);
        if (progress < 1) {
          proofAnimRef.current = requestAnimationFrame(stepAnim);
        } else {
          setParams(targetParams);
          setResetToken((t) => t + 1);
          proofAnimRef.current = null;
        }
      };

      proofAnimRef.current = requestAnimationFrame(stepAnim);
      showToast(language === 'hi' ? 'लाइव प्रमाण सक्रिय किया गया' : 'Live What-If proof running on stage');
    },
    [params, activeSimulation, language, showToast]
  );

  const handleCustomCreated = useCallback(
    (newSim: PhysicsSimulation) => {
      setCustomSimulations((prev) => [newSim, ...prev]);
      void saveCustomLab(newSim);
      setActiveSimId(newSim.id);
      setParams(getDefaultParams(newSim));
      setUse3D(false);
      setActiveProofId(null);
      setStrokes([]);
      setIsPlaying(true);
      setResetToken((t) => t + 1);
      setView('simulation');
      showToast(
        language === 'hi'
          ? `नया सिमुलेशन सहेजा गया: ${newSim.title.hi}`
          : `Custom lab ready & saved: ${newSim.title.en}`
      );
    },
    [language, saveCustomLab, showToast]
  );

  const handleDeleteCustom = useCallback(
    (id: string) => {
      setCustomSimulations((prev) => prev.filter((s) => s.id !== id));
      void deleteCustomLab(id);
      if (activeSimId === id) {
        setActiveSimId(BUILTIN_SIMULATIONS[0].id);
        setParams(getDefaultParams(BUILTIN_SIMULATIONS[0]));
      }
      showToast(language === 'hi' ? 'कस्टम सिमुलेशन हटाया गया' : 'Custom lab deleted');
    },
    [activeSimId, deleteCustomLab, language, showToast]
  );

  const activeChapter = useMemo(
    () => CHAPTERS.find((c) => c.id === activeSimulation.chapterId),
    [activeSimulation.chapterId]
  );

  const activeChapterSims = useMemo(
    () =>
      activeSimulation.isCustom
        ? []
        : getSimulationsByChapter(activeSimulation.chapterId, BUILTIN_SIMULATIONS),
    [activeSimulation.isCustom, activeSimulation.chapterId]
  );

  const count3DRigs = useMemo(
    () => BUILTIN_SIMULATIONS.filter((s) => s.supports3D).length,
    []
  );

  const handleTogglePresenter = () => {
    setIsPresenterMode((prev) => {
      const next = !prev;
      if (next) {
        setView('simulation');
      } else {
        setIsDrawing(false);
      }
      return next;
    });
  };

  const stepSimulationByOffset = useCallback(
    (offset: 1 | -1) => {
      const idx = allSimulations.findIndex((s) => s.id === activeSimulation.id);
      if (idx === -1 || allSimulations.length === 0) return;
      const nextIdx = (idx + offset + allSimulations.length) % allSimulations.length;
      const target = allSimulations[nextIdx];
      if (!target) return;
      selectSimulation(target.id);
      fireHaptic('tap');
      showToast(
        language === 'hi'
          ? `${offset > 0 ? 'अगला' : 'पिछला'}: ${target.title.hi}`
          : `${offset > 0 ? 'Next' : 'Previous'}: ${target.title.en}`
      );
    },
    [allSimulations, activeSimulation.id, selectSimulation, fireHaptic, showToast, language]
  );

  const handleSaveSnapshot = useCallback(async () => {
    fireHaptic('confirm');
    const res = await captureAndSaveLabSnapshot({
      stageElement: stageContainerRef.current,
      simulation: activeSimulation,
      params,
      telemetry,
      theme,
      language,
    });
    if (res.ok) {
      showToast(
        res.shared
          ? language === 'hi'
            ? 'लैब स्नैपशॉट साझा किया गया'
            : 'Lab snapshot shared'
          : language === 'hi'
            ? 'ऑफ़लाइन रिवीज़न नोट PNG सहेजा गया'
            : 'Saved Lab Snapshot PNG for offline revision'
      );
    }
  }, [activeSimulation, params, telemetry, theme, language, fireHaptic, showToast]);

  const handleStageDoubleTap = useCallback(
    (e: React.TouchEvent) => {
      if (isDrawing || isCompareMode || isFullScreenExp) return;
      // Only trigger double-tap on single-finger touches (never interfere with 2-finger pinch zoom)
      if (e.touches.length > 0 || e.changedTouches.length !== 1) return;
      if ((e.target as HTMLElement)?.closest('button')) return;
      const now = Date.now();
      if (now - lastStageTapRef.current < 260) {
        lastStageTapRef.current = 0;
        setIsPlaying((prev) => {
          const next = !prev;
          setGestureHud(next ? 'play' : 'pause');
          if (gestureHudTimerRef.current) window.clearTimeout(gestureHudTimerRef.current);
          gestureHudTimerRef.current = window.setTimeout(() => setGestureHud(null), 540);
          return next;
        });
        fireHaptic('tap');
      } else {
        lastStageTapRef.current = now;
      }
    },
    [isDrawing, isCompareMode, isFullScreenExp, fireHaptic]
  );

  const renderNonSimulationView = () => {
    if (view === 'solver') {
      return (
        <SolverStudioView
          language={language}
          theme={theme}
          onLanguageChange={setLanguage}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          initialTab={solverLaunch.tab}
          initialSimId={solverLaunch.simId}
          initialStageParams={solverLaunch.params}
          launchToken={solverLaunch.token}
          onLaunchSimulation={selectSimulation}
          onOpenCustomGenerator={() => setView('custom')}
          onOpenFormulaSheet={() => setView('sheet')}
        />
      );
    }
    if (view === 'airforce') {
      return (
        <AirforceXHubView
          language={language}
          onLanguageChange={setLanguage}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onLaunchSimulation={selectSimulation}
          onAutoFixConcept={handleAutoFixConcept}
          onOpenFormulaSheet={() => setView('sheet')}
        />
      );
    }
    if (view === 'chapters') {
      return (
        <ChapterExplorer
          simulations={BUILTIN_SIMULATIONS}
          customSimulations={customSimulations}
          activeSimId={activeSimulation.id}
          language={language}
          onSelectSimulation={selectSimulation}
          onOpenPractice={openPracticeForChapter}
          onDeleteCustom={handleDeleteCustom}
          onOpenCustomGenerator={() => setView('custom')}
          onOpenFormulaSheet={() => setView('sheet')}
        />
      );
    }
    if (view === 'practice') {
      return (
        <PracticeBankView
          initialChapterId={practiceChapterId}
          language={language}
          onLaunchChapterSim={launchChapterSimulation}
          onAutoFixConcept={handleAutoFixConcept}
          onOpenAirforceHub={() => setView('airforce')}
        />
      );
    }
    if (view === 'custom') {
      return <CustomFormulaLab language={language} onSimulationCreated={handleCustomCreated} />;
    }
    if (view === 'sheet') {
      return (
        <FormulaSheetView
          allSimulations={allSimulations}
          language={language}
          onLaunchSimulation={selectSimulation}
        />
      );
    }
    return null;
  };

  const useLandscapeStudio = landscape.isMobileLandscape && !isPresenterMode && !isCompareMode && !isFullScreenExp;

  return (
    <div className="min-h-screen flex flex-col bg-white text-black dark:bg-black dark:text-white">
      {useLandscapeStudio ? (
        <MobileLandscapeShell
          view={view}
          language={language}
          theme={theme}
          activeSimulation={activeSimulation}
          params={params}
          telemetry={telemetry}
          use3D={use3D}
          sceneMode={sceneMode}
          isPlaying={isPlaying}
          simSpeed={simSpeed}
          showVectors={showVectors}
          showGrid={showGrid}
          strobeEnabled={strobeEnabled}
          resetToken={resetToken}
          stepToken={stepToken}
          isDrawing={isDrawing}
          drawTool={drawTool}
          drawTone={drawTone}
          strokes={strokes}
          stageContainerRef={stageContainerRef}
          onSelectView={(nextView) => {
            setIsPresenterMode(false);
            if (nextView === 'practice' && !activeSimulation.isCustom) {
              setPracticeChapterId(activeSimulation.chapterId);
            }
            setView(nextView);
          }}
          onStepSimulation={stepSimulationByOffset}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onOpenMore={() => setMoreSheetOpen(true)}
          onOpenInstallCenter={() => setInstallCenterOpen(true)}
          onOpenLiveTutor={() => setLiveTutorOpen(true)}
          onTogglePlay={() => setIsPlaying((p) => !p)}
          onResetSim={() => setResetToken((r) => r + 1)}
          onToggle3D={() => setUse3D((v) => !v)}
          onSpeedChange={setSimSpeed}
          onToggleVectors={() => setShowVectors((v) => !v)}
          onToggleGrid={() => setShowGrid((g) => !g)}
          onToggleStrobe={() => setStrobeEnabled((s) => !s)}
          onParamChange={handleParamChange}
          onResetDefaults={handleResetDefaults}
          onRunProof={handleRunProof}
          onAddStroke={(stroke) => setStrokes((prev) => [...prev, stroke])}
          onTelemetry={setTelemetry}
          onSaveSnapshot={() => void handleSaveSnapshot()}
          onHapticTap={() => fireHaptic('tap')}
        >
          {renderNonSimulationView()}
        </MobileLandscapeShell>
      ) : (
        <>
          {/* Strict 3-Zone Top Bar Contract (Compact 52px on Mobile to keep sticky chrome under 15%) */}
          <header className="sticky top-0 z-30 border-b-2 border-black dark:border-white bg-white dark:bg-black pt-safe no-print">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-13 md:h-15 flex items-center justify-between gap-4 md:gap-8">
              {/* Zone 1: Single-line Brand Wordmark */}
              <button
                type="button"
                onClick={() => {
                  fireHaptic('tap');
                  setIsPresenterMode(false);
                  setView('simulation');
                }}
                className="font-display text-lg md:text-xl font-extrabold tracking-tight text-black dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                MechaniLive
              </button>

              {/* Zone 2: 5 Clean Single-Line Nav Links (Desktop) */}
              <nav
                aria-label="Primary Navigation"
                className="hidden md:flex items-center gap-6 text-sm font-bold"
              >
                {(
                  [
                    { id: 'simulation', label: UI_TEXT.simulation },
                    { id: 'solver', label: UI_TEXT.solver },
                    { id: 'airforce', label: UI_TEXT.airforceX },
                    { id: 'chapters', label: UI_TEXT.chapters },
                    { id: 'practice', label: UI_TEXT.practice },
                  ] as const
                ).map((item) => {
                  const isActive = view === item.id && !isPresenterMode;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setIsPresenterMode(false);
                        if (item.id === 'practice' && !activeSimulation.isCustom) {
                          setPracticeChapterId(activeSimulation.chapterId);
                        }
                        setView(item.id);
                      }}
                      className={`py-1.5 border-b-[3px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'border-black dark:border-white text-black dark:text-white'
                          : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white'
                      }`}
                    >
                      {getBilingualPrimary(item.label, language)}
                    </button>
                  );
                })}
              </nav>

              {/* Zone 3: 1 Primary CTA Action */}
              <div className="flex items-center shrink-0">
                {isPresenterMode ? (
                  <button
                    type="button"
                    onClick={() => {
                      fireHaptic('tap');
                      handleTogglePresenter();
                    }}
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 min-h-[40px] text-xs font-bold rounded-lg border-2 border-black dark:border-white bg-white text-black dark:bg-black dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Minimize2 className="w-4 h-4" />
                    <span>{getBilingualPrimary(UI_TEXT.exitPresenter, language)}</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        fireHaptic('tap');
                        setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
                      }}
                      aria-label="Toggle Black or White Board polarity"
                      className="md:hidden inline-flex items-center gap-1.5 px-3 min-h-[40px] text-xs font-extrabold rounded-lg border-2 border-black dark:border-white bg-black text-white dark:bg-white dark:text-black whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Contrast className="w-4 h-4" />
                      <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleTogglePresenter}
                      className="hidden md:inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg border-2 border-black dark:border-white bg-black text-white dark:bg-white dark:text-black hover:opacity-85 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Maximize2 className="w-4 h-4" />
                      <span>{getBilingualPrimary(UI_TEXT.presenterMode, language)}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </header>

          {/* Smart Mobile Phone-App Install Strip & Offline Indicator */}
          <SmartMobileInstallBanner
            language={language}
            onOpenInstallCenter={() => setInstallCenterOpen(true)}
          />
          <OfflineIndicator
            language={language}
            onOpenCenter={() => setInstallCenterOpen(true)}
          />

          {/* Main Content */}
          <main className="flex-1 w-full pb-24 md:pb-0">
        {view === 'solver' && !isPresenterMode && (
          <SolverStudioView
            language={language}
            theme={theme}
            onLanguageChange={setLanguage}
            onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            initialTab={solverLaunch.tab}
            initialSimId={solverLaunch.simId}
            initialStageParams={solverLaunch.params}
            launchToken={solverLaunch.token}
            onLaunchSimulation={selectSimulation}
            onOpenCustomGenerator={() => setView('custom')}
            onOpenFormulaSheet={() => setView('sheet')}
          />
        )}

        {view === 'airforce' && !isPresenterMode && (
          <AirforceXHubView
            language={language}
            onLanguageChange={setLanguage}
            theme={theme}
            onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            onLaunchSimulation={selectSimulation}
            onAutoFixConcept={handleAutoFixConcept}
            onOpenFormulaSheet={() => setView('sheet')}
          />
        )}

        {view === 'chapters' && !isPresenterMode && (
          <ChapterExplorer
            simulations={BUILTIN_SIMULATIONS}
            customSimulations={customSimulations}
            activeSimId={activeSimulation.id}
            language={language}
            onSelectSimulation={selectSimulation}
            onOpenPractice={openPracticeForChapter}
            onDeleteCustom={handleDeleteCustom}
            onOpenCustomGenerator={() => setView('custom')}
            onOpenFormulaSheet={() => setView('sheet')}
          />
        )}

        {view === 'practice' && !isPresenterMode && (
          <PracticeBankView
            initialChapterId={practiceChapterId}
            language={language}
            onLaunchChapterSim={launchChapterSimulation}
            onAutoFixConcept={handleAutoFixConcept}
            onOpenAirforceHub={() => setView('airforce')}
          />
        )}

        {view === 'custom' && !isPresenterMode && (
          <CustomFormulaLab language={language} onSimulationCreated={handleCustomCreated} />
        )}

        {view === 'sheet' && !isPresenterMode && (
          <FormulaSheetView
            allSimulations={allSimulations}
            language={language}
            onLaunchSimulation={selectSimulation}
          />
        )}

        {(view === 'simulation' || isPresenterMode) && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-5">
            {/* Workspace Utility Toolbar (Swipe Horizontally on Mobile to Switch Labs) */}
            <div
              className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b-2 border-black dark:border-white"
              onTouchStart={(e) => {
                const t = e.touches[0];
                if (t) swipeStartRef.current = { x: t.clientX, y: t.clientY };
              }}
              onTouchEnd={(e) => {
                if (!swipeStartRef.current) return;
                const t = e.changedTouches[0];
                if (t) {
                  const dx = t.clientX - swipeStartRef.current.x;
                  const dy = t.clientY - swipeStartRef.current.y;
                  if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) {
                    stepSimulationByOffset(dx < 0 ? 1 : -1);
                  }
                }
                swipeStartRef.current = null;
              }}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-bold text-neutral-700 dark:text-neutral-300">
                  <span>
                    {activeSimulation.isCustom
                      ? activeSimulation.chapterName
                        ? getBilingualPrimary(activeSimulation.chapterName, language)
                        : 'Custom AI Lab'
                      : `Chapter ${activeChapter?.number ?? ''} · ${activeChapter?.classLevel ?? ''}`}
                  </span>
                  <span aria-hidden="true">/</span>
                  <span>
                    {activeSimulation.isCustom
                      ? 'Parametric Live Model'
                      : activeChapter
                        ? getBilingualPrimary(activeChapter.name, language)
                        : ''}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-black dark:text-white">
                    {getBilingualPrimary(activeSimulation.title, language)}
                  </h1>
                  <div className="flex items-center gap-1 shrink-0 sm:hidden">
                    <button
                      type="button"
                      onClick={() => stepSimulationByOffset(-1)}
                      aria-label="Previous simulation"
                      className="min-w-[40px] min-h-[40px] rounded-lg border-2 border-black dark:border-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepSimulationByOffset(1)}
                      aria-label="Next simulation"
                      className="min-w-[40px] min-h-[40px] rounded-lg border-2 border-black dark:border-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {getBilingualSecondary(activeSimulation.title, language) && (
                  <p className="text-base font-semibold text-neutral-700 dark:text-neutral-300 mt-0.5">
                    {activeSimulation.title.hi}
                  </p>
                )}
              </div>

              {/* Account Sync, Language, Polarity & Android App Install Controls */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {user ? (
                  <button
                    type="button"
                    onClick={() => {
                      void signOutUser().then(() =>
                        showToast(language === 'hi' ? 'साइन आउट हो गया' : 'Signed out of Google sync')
                      );
                    }}
                    title={user.email || user.displayName || 'Signed in'}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span className="max-w-[96px] truncate">
                      {user.displayName?.split(' ')[0] || 'Synced'}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={() => {
                      void signInWithGoogle().then((ok) => {
                        if (ok) {
                          showToast(
                            language === 'hi'
                              ? 'Google क्लाउड सिंक सक्रिय'
                              : 'Signed in · Labs, bookmarks & quizzes synced'
                          );
                        }
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border-2 border-black dark:border-white bg-black text-white dark:bg-white dark:text-black hover:opacity-85 transition-opacity whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>
                      {signingIn
                        ? '...'
                        : language === 'hi'
                          ? 'Google सिंक'
                          : 'Sign In'}
                    </span>
                  </button>
                )}

                <PWAInstallButton
                  language={language}
                  variant="compact"
                  onOpenCenter={() => setInstallCenterOpen(true)}
                />

                <div
                  className="flex items-center gap-1 p-1 rounded-lg border-2 border-black dark:border-white"
                  role="group"
                  aria-label="Language mode"
                >
                  {(
                    [
                      { id: 'en', label: 'EN' },
                      { id: 'hi', label: 'हिंदी' },
                      { id: 'dual', label: 'EN + हिंदी' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLanguage(opt.id)}
                      className={`px-3 py-1 text-xs font-bold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        language === opt.id
                          ? 'bg-black text-white dark:bg-white dark:text-black'
                          : 'text-black dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
                  className="hidden md:inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors whitespace-nowrap cursor-pointer"
                  aria-label="Switch between White Board and Black Board projector polarity"
                >
                  <Contrast className="w-4 h-4" />
                  <span>{theme === 'dark' ? 'White Board (B/W)' : 'Black Board (W/B)'}</span>
                </button>
              </div>
            </div>

            {/* 29-Chapter Quick-Switcher (+ Saved Custom AI Labs) */}
            {!isPresenterMode && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1.5 lab-scroll">
                {CHAPTERS.map((ch) => {
                  const chSims = getSimulationsByChapter(ch.id, BUILTIN_SIMULATIONS);
                  const isCurrentChapter = !activeSimulation.isCustom && activeSimulation.chapterId === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => chSims[0] && selectSimulation(chSims[0].id)}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg border-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isCurrentChapter
                          ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                          : 'border-neutral-400 dark:border-neutral-600 bg-white dark:bg-black text-black dark:text-white hover:border-black dark:hover:border-white'
                      }`}
                    >
                      <span className="font-mono mr-1 opacity-75">{ch.number}</span>
                      {getBilingualPrimary(ch.name, language).split('(')[0].trim()}
                      {chSims.length > 1 && (
                        <span className="ml-1 font-mono opacity-75">({chSims.length})</span>
                      )}
                    </button>
                  );
                })}
                {customSimulations.map((sim) => {
                  const active = sim.id === activeSimulation.id;
                  return (
                    <button
                      key={sim.id}
                      type="button"
                      onClick={() => selectSimulation(sim.id)}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg border-2 border-dashed transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                          : 'border-black dark:border-white bg-white dark:bg-black text-black dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900'
                      }`}
                    >
                      AI · {getBilingualPrimary(sim.title, language).split('(')[0].trim()}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Sub-Formula Switcher Tab Strip (Shown whenever active chapter has 2+ formulas!) */}
            {activeChapterSims.length > 1 && (
              <div
                className="flex flex-wrap items-center gap-2 p-2 rounded-xl border-2 border-black dark:border-white bg-neutral-100 dark:bg-neutral-900"
                role="tablist"
                aria-label="Chapter formula tabs"
              >
                <span className="px-2 text-xs font-mono font-extrabold text-neutral-700 dark:text-neutral-300 uppercase">
                  Ch {activeChapter?.number} {language === 'hi' ? 'सूत्र:' : 'Formulas:'}
                </span>
                {activeChapterSims.map((sim) => {
                  const isTabActive = sim.id === activeSimulation.id;
                  return (
                    <button
                      key={sim.id}
                      type="button"
                      role="tab"
                      aria-selected={isTabActive}
                      onClick={() => selectSimulation(sim.id)}
                      className={`px-3.5 py-1.5 text-xs sm:text-sm font-extrabold rounded-lg border-2 transition-colors whitespace-nowrap cursor-pointer ${
                        isTabActive
                          ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                          : 'border-transparent bg-white dark:bg-black text-black dark:text-white hover:border-black dark:hover:border-white'
                      }`}
                    >
                      {getBilingualPrimary(getSimShortTabLabel(sim), language)}
                      {sim.supports3D && (
                        <span className="ml-1.5 font-mono text-[11px] opacity-80">· 3D</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Two-Zone Sandbox Layout (Collapsible Sliders Panel expands Stage to Full Width) */}
            <div
              className={
                isCompareMode || !slidersOpen
                  ? 'space-y-4'
                  : isPresenterMode
                    ? 'grid grid-cols-1 xl:grid-cols-12 gap-5 items-start'
                    : 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'
              }
            >
              {/* LEFT / MAIN INTERACTIVE STAGE */}
              <div
                className={
                  isCompareMode || !slidersOpen
                    ? 'space-y-4'
                    : isPresenterMode
                      ? 'xl:col-span-9 space-y-4'
                      : 'lg:col-span-8 space-y-4'
                }
              >
                {/* Extra-Bold Live Substituted Formula Strip */}
                <div className="rounded-xl border-2 border-black dark:border-white bg-white dark:bg-black px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                      {getBilingualPrimary(UI_TEXT.liveFormula, language)}
                    </div>
                    <div className="font-mono text-xl sm:text-2xl font-bold text-black dark:text-white tracking-tight mt-0.5">
                      {activeSimulation.formulaDisplay}
                    </div>
                  </div>
                  <div className="font-mono text-sm sm:text-base font-bold tabular-nums bg-black text-white dark:bg-white dark:text-black rounded-lg px-4 py-2 overflow-x-auto max-w-full">
                    {isCompareMode
                      ? language === 'hi'
                        ? 'तुलना मोड सक्रिय: परिदृश्य A बनाम B'
                        : 'SIDE-BY-SIDE COMPARE ACTIVE (A vs B)'
                      : telemetry?.substitutedFormula ?? activeSimulation.formulaDisplay}
                  </div>
                </div>

                {/* Decluttered Primary Stage Bar + Collapsible Tools & Sliders Drawers */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {/* Core Playback + View Switch */}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsPlaying((p) => !p)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-black text-white dark:bg-white dark:text-black hover:opacity-85 transition-opacity whitespace-nowrap cursor-pointer"
                      >
                        {isPlaying ? (
                          <>
                            <Pause className="w-4 h-4" />
                            <span>{getBilingualPrimary(UI_TEXT.pause, language)}</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4 fill-current" />
                            <span>{getBilingualPrimary(UI_TEXT.play, language)}</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setResetToken((r) => r + 1)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{getBilingualPrimary(UI_TEXT.reset, language)}</span>
                      </button>

                      {activeSimulation.supports3D && !isCompareMode && (
                        <button
                          type="button"
                          onClick={() => setUse3D((v) => !v)}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border-2 transition-colors whitespace-nowrap cursor-pointer ${
                            use3D
                              ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                              : 'border-black dark:border-white bg-white dark:bg-black text-black dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900'
                          }`}
                        >
                          <Box className="w-3.5 h-3.5" />
                          <span>
                            {use3D
                              ? getBilingualPrimary(UI_TEXT.view3D, language)
                              : getBilingualPrimary(UI_TEXT.view2D, language)}
                          </span>
                        </button>
                      )}
                    </div>

                    {/* Voice, Live AI Tutor, Bookmark, Collapsible Tools & Collapsible Sliders */}
                    <div className="flex flex-wrap items-center gap-2">
                      <AudioControlStrip
                        language={language}
                        simId={isCompareMode ? undefined : activeSimulation.id}
                        showNarrator={!isCompareMode}
                        onToggleNarrator={() =>
                          narratorEngine.toggleEnabled(
                            activeSimulation,
                            params,
                            telemetry,
                            sceneMode,
                            language
                          )
                        }
                      />

                      {!isCompareMode && (
                        <button
                          type="button"
                          onClick={() => setLiveTutorOpen(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Mic className="w-3.5 h-3.5" />
                          <span>{language === 'hi' ? 'लाइव ट्यूटर' : 'Live Tutor'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          void toggleBookmark(activeSimulation).then((added) => {
                            showToast(
                              added
                                ? language === 'hi'
                                  ? 'लैब बुकमार्क में सहेजा गया'
                                  : 'Lab bookmarked'
                                : language === 'hi'
                                  ? 'बुकमार्क हटाया गया'
                                  : 'Bookmark removed'
                            );
                          });
                        }}
                        aria-label="Toggle bookmark"
                        aria-pressed={isBookmarked(activeSimulation.id)}
                        title={
                          bookmarks.length > 0
                            ? `${bookmarks.length} bookmarked labs`
                            : 'Bookmark this lab'
                        }
                        className={`inline-flex items-center justify-center px-2.5 py-2 rounded-lg border-2 border-black dark:border-white transition-colors cursor-pointer ${
                          isBookmarked(activeSimulation.id)
                            ? 'bg-black text-white dark:bg-white dark:text-black'
                            : 'bg-white dark:bg-black text-black dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900'
                        }`}
                      >
                        <Bookmark
                          className={`w-3.5 h-3.5 ${
                            isBookmarked(activeSimulation.id) ? 'fill-current' : ''
                          }`}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => setToolsDrawerOpen((v) => !v)}
                        aria-expanded={toolsDrawerOpen}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border-2 border-black dark:border-white transition-colors whitespace-nowrap cursor-pointer ${
                          toolsDrawerOpen
                            ? 'bg-black text-white dark:bg-white dark:text-black'
                            : 'bg-white dark:bg-black text-black dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900'
                        }`}
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        <span>{language === 'hi' ? 'टूल्स' : 'Tools'}</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform ${
                            toolsDrawerOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {!isCompareMode && (
                        <button
                          type="button"
                          onClick={() => setSlidersOpen((v) => !v)}
                          aria-expanded={slidersOpen}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border-2 border-black dark:border-white transition-colors whitespace-nowrap cursor-pointer ${
                            slidersOpen
                              ? 'bg-black text-white dark:bg-white dark:text-black'
                              : 'bg-white dark:bg-black text-black dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900'
                          }`}
                        >
                          {slidersOpen ? (
                            <PanelRightClose className="w-3.5 h-3.5" />
                          ) : (
                            <PanelRightOpen className="w-3.5 h-3.5" />
                          )}
                          <span>{language === 'hi' ? 'स्लाइडर्स' : 'Sliders'}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Collapsible Tools Drawer (keeps stage unobstructed when closed) */}
                  {toolsDrawerOpen && (
                    <div className="rounded-xl border-2 border-black dark:border-white bg-white dark:bg-black p-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          setStepToken((s) => s + 1);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <SkipForward className="w-3.5 h-3.5" />
                        <span>{getBilingualPrimary(UI_TEXT.step, language)}</span>
                      </button>

                      <div className="flex items-center gap-1 p-0.5 rounded-lg border-2 border-black dark:border-white">
                        {[0.25, 0.5, 1, 2].map((spd) => (
                          <button
                            key={spd}
                            type="button"
                            onClick={() => setSimSpeed(spd)}
                            className={`px-2 py-1 text-xs font-mono font-bold rounded transition-colors whitespace-nowrap cursor-pointer ${
                              simSpeed === spd
                                ? 'bg-black text-white dark:bg-white dark:text-black'
                                : 'text-black dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900'
                            }`}
                          >
                            {spd}×
                          </button>
                        ))}
                      </div>

                      {!isCompareMode && (
                        <div
                          className="inline-flex items-center p-0.5 rounded-lg border-2 border-black dark:border-white"
                          role="group"
                          aria-label="Lab vs Real-Life scene mode"
                        >
                          <button
                            type="button"
                            onClick={() => setSceneMode('lab')}
                            className={`px-2.5 py-1 text-xs font-bold rounded transition-colors whitespace-nowrap cursor-pointer ${
                              sceneMode === 'lab'
                                ? 'bg-black text-white dark:bg-white dark:text-black'
                                : 'text-black dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900'
                            }`}
                          >
                            {getBilingualPrimary(UI_TEXT.labView, language)}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSceneMode('reallife')}
                            className={`px-2.5 py-1 text-xs font-bold rounded transition-colors whitespace-nowrap cursor-pointer ${
                              sceneMode === 'reallife'
                                ? 'bg-black text-white dark:bg-white dark:text-black'
                                : 'text-black dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900'
                            }`}
                          >
                            {getBilingualPrimary(UI_TEXT.realLifeView, language)}
                          </button>
                        </div>
                      )}

                      {!use3D && !isCompareMode && (
                        <button
                          type="button"
                          onClick={() => setStrobeEnabled((s) => !s)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border-2 transition-colors whitespace-nowrap cursor-pointer ${
                            strobeEnabled
                              ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                              : 'border-neutral-400 dark:border-neutral-600 bg-white dark:bg-black text-black dark:text-white'
                          }`}
                        >
                          <Layers className="w-3.5 h-3.5" />
                          <span>{language === 'hi' ? 'स्ट्रोब ट्रेल' : 'Strobe'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setShowVectors((v) => !v)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border-2 transition-colors whitespace-nowrap cursor-pointer ${
                          showVectors
                            ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                            : 'border-neutral-400 dark:border-neutral-600 bg-white dark:bg-black text-black dark:text-white'
                        }`}
                      >
                        <Compass className="w-3.5 h-3.5" />
                        <span>{getBilingualPrimary(UI_TEXT.vectors, language)}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowGrid((g) => !g)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border-2 transition-colors whitespace-nowrap cursor-pointer ${
                          showGrid
                            ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                            : 'border-neutral-400 dark:border-neutral-600 bg-white dark:bg-black text-black dark:text-white'
                        }`}
                      >
                        <Grid className="w-3.5 h-3.5" />
                        <span>{getBilingualPrimary(UI_TEXT.grid, language)}</span>
                      </button>

                      {!isCompareMode && (
                        <button
                          type="button"
                          onClick={() => setIsDrawing((d) => !d)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border-2 transition-colors whitespace-nowrap cursor-pointer ${
                            isDrawing
                              ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black underline underline-offset-4'
                              : 'border-black dark:border-white bg-white dark:bg-black text-black dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900'
                          }`}
                        >
                          <PenTool className="w-3.5 h-3.5" />
                          <span>{getBilingualPrimary(UI_TEXT.draw, language)}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setIsCompareMode((prev) => {
                            const next = !prev;
                            if (next) {
                              setUse3D(false);
                              setIsDrawing(false);
                            }
                            return next;
                          });
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border-2 transition-colors whitespace-nowrap cursor-pointer ${
                          isCompareMode
                            ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                            : 'border-black dark:border-white bg-white dark:bg-black text-black dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900'
                        }`}
                      >
                        <Columns2 className="w-3.5 h-3.5" />
                        <span>
                          {isCompareMode
                            ? getBilingualPrimary(UI_TEXT.exitCompare, language)
                            : getBilingualPrimary(UI_TEXT.compareMode, language)}
                        </span>
                      </button>

                      {!isCompareMode && (
                        <button
                          type="button"
                          onClick={() =>
                            narratorEngine.narrateWhyDidThatHappen(
                              activeSimulation,
                              params,
                              telemetry,
                              sceneMode,
                              language,
                              lastChangedVarKey
                            )
                          }
                          title={getBilingualPrimary(UI_TEXT.whyHappened, language)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                          <span>{language === 'hi' ? 'ऐसा क्यों?' : 'Why?'}</span>
                        </button>
                      )}

                      {!isCompareMode && (
                        <button
                          type="button"
                          onClick={() => void handleSaveSnapshot()}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>{language === 'hi' ? 'स्नैपशॉट' : 'Snapshot'}</span>
                        </button>
                      )}

                      {!isCompareMode && (
                        <button
                          type="button"
                          onClick={() => setIsFullScreenExp(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border-2 border-black dark:border-white bg-black text-white dark:bg-white dark:text-black hover:opacity-85 transition-opacity whitespace-nowrap cursor-pointer"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                          <span>{getBilingualPrimary(UI_TEXT.fullScreen, language)}</span>
                        </button>
                      )}

                      {!isPresenterMode && (
                        <>
                          <button
                            type="button"
                            onClick={openSolverForActiveSim}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <Calculator className="w-3.5 h-3.5" />
                            <span>{getBilingualPrimary(UI_TEXT.openInSolver, language)}</span>
                          </button>
                          <button
                            type="button"
                            onClick={openDerivationForActiveSim}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>{getBilingualPrimary(UI_TEXT.fullDerivation, language)}</span>
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Monochrome Chalkboard Toolbar */}
                {isDrawing && !isCompareMode && (
                  <ChalkboardToolbar
                    tool={drawTool}
                    tone={drawTone}
                    canUndo={strokes.length > 0}
                    language={language}
                    onSelectTool={setDrawTool}
                    onSelectTone={setDrawTone}
                    onUndo={() => setStrokes((prev) => prev.slice(0, -1))}
                    onClear={() => setStrokes([])}
                    onClose={() => setIsDrawing(false)}
                  />
                )}

                {/* Bilingual Adaptive Narrator & Simplifier Bar */}
                {!isCompareMode && (
                  <NarratorBar
                    simulation={activeSimulation}
                    params={params}
                    telemetry={telemetry}
                    sceneMode={sceneMode}
                    language={language}
                    lastChangedVarKey={lastChangedVarKey}
                  />
                )}

                {/* Wrong-Answer Live Concept Auto-Fix Banner */}
                {autoFixBanner && !isCompareMode && (
                  <div className="rounded-xl border-2 border-black dark:border-white bg-white dark:bg-black p-4 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-mono font-extrabold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
                          {language === 'hi'
                            ? 'अवधारणा लाइव ऑटो-फ़िक्स (3D प्रमाण)'
                            : 'CONCEPT AUTO-FIX · LIVE 3D PROOF'}
                        </div>
                        <div className="text-sm font-extrabold text-black dark:text-white mt-0.5">
                          {autoFixBanner.questionSnippet}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAutoFixBanner(null)}
                        aria-label="Dismiss Concept Auto-Fix banner"
                        className="p-1.5 rounded-lg border-2 border-black dark:border-white text-black dark:text-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-black dark:text-white leading-relaxed">
                      {language === 'hi' ? autoFixBanner.explanationHi : autoFixBanner.explanationEn}
                    </p>
                    {language === 'dual' && autoFixBanner.explanationHi && (
                      <p className="text-xs font-medium text-neutral-700 dark:text-neutral-300 leading-relaxed">
                        {autoFixBanner.explanationHi}
                      </p>
                    )}
                  </div>
                )}

                {/* SIDE-BY-SIDE COMPARE STAGE OR SINGLE 2D/3D STAGE */}
                {isCompareMode ? (
                  <CompareStage
                    simulation={activeSimulation}
                    paramsA={params}
                    onParamAChange={handleParamChange}
                    isPlaying={isPlaying}
                    simSpeed={simSpeed}
                    showVectors={showVectors}
                    showGrid={showGrid}
                    theme={theme}
                    language={language}
                    resetToken={resetToken}
                    stepToken={stepToken}
                  />
                ) : (
                  <>
                    {/* 60fps Pure B&W Physics Canvas (2D or Interactive 3D Three.js Stage) + Pinch Zoom + Double-Tap Play/Pause */}
                    <div
                      ref={stageContainerRef}
                      className="relative"
                      onTouchEnd={handleStageDoubleTap}
                    >
                      {!isFullScreenExp ? (
                        activeSimulation.supports3D && use3D ? (
                          <Simulation3DCanvas
                            simulation={activeSimulation}
                            params={params}
                            isPlaying={isPlaying}
                            simSpeed={simSpeed}
                            showVectors={showVectors}
                            showGrid={showGrid}
                            theme={theme}
                            language={language}
                            sceneMode={sceneMode}
                            resetToken={resetToken}
                            stepToken={stepToken}
                            isDrawing={isDrawing}
                            drawTool={drawTool}
                            drawTone={drawTone}
                            strokes={strokes}
                            onAddStroke={(stroke) => setStrokes((prev) => [...prev, stroke])}
                            onTelemetry={setTelemetry}
                            onSaveSnapshot={() => void handleSaveSnapshot()}
                            tall={isPresenterMode}
                          />
                        ) : (
                          <SimulationCanvas
                            simulation={activeSimulation}
                            params={params}
                            isPlaying={isPlaying}
                            simSpeed={simSpeed}
                            showVectors={showVectors}
                            showGrid={showGrid}
                            strobeEnabled={strobeEnabled}
                            theme={theme}
                            language={language}
                            sceneMode={sceneMode}
                            resetToken={resetToken}
                            stepToken={stepToken}
                            isDrawing={isDrawing}
                            drawTool={drawTool}
                            drawTone={drawTone}
                            strokes={strokes}
                            onAddStroke={(stroke) => setStrokes((prev) => [...prev, stroke])}
                            onTelemetry={setTelemetry}
                            onSaveSnapshot={() => void handleSaveSnapshot()}
                            tall={isPresenterMode}
                          />
                        )
                      ) : (
                        <div className="h-[440px] rounded-xl border-2 border-dashed border-black dark:border-white flex items-center justify-center text-sm font-mono font-bold text-black dark:text-white">
                          {language === 'hi'
                            ? 'फ़ुल-स्क्रीन प्रयोग मोड सक्रिय है'
                            : 'Full-Screen Live Experiment Mode Active'}
                        </div>
                      )}

                      {gestureHud && (
                        <div
                          aria-hidden="true"
                          className="gesture-hud-flash pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
                        >
                          <div className="w-16 h-16 rounded-full border-2 border-white dark:border-black bg-black/90 dark:bg-white/90 text-white dark:text-black flex items-center justify-center shadow-2xl">
                            {gestureHud === 'play' ? (
                              <Play className="w-7 h-7 fill-current" />
                            ) : (
                              <Pause className="w-7 h-7" />
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Speak-to-Ask Microphone Transcription Doubt Box (gemini-3.5-transcribe) */}
                    <SpeakToAskBox
                      simulation={activeSimulation}
                      params={params}
                      telemetry={telemetry}
                      language={language}
                    />

                    {/* High-Contrast B&W Real-Time Graph */}
                    <LiveGraph
                      telemetry={telemetry}
                      title={getBilingualPrimary(activeSimulation.graphTitle, language)}
                      xLabel={activeSimulation.graphXLabel}
                      yLabel={activeSimulation.graphYLabel}
                      theme={theme}
                      compact={isPresenterMode}
                    />
                  </>
                )}
              </div>

              {/* RIGHT CONTROL & CONCEPT DECK (Collapsible for Unobstructed Stage) */}
              {!isCompareMode && slidersOpen && (
                <div className={isPresenterMode ? 'xl:col-span-3' : 'lg:col-span-4'}>
                  <ControlConceptDeck
                    simulation={activeSimulation}
                    params={params}
                    telemetry={telemetry}
                    language={language}
                    theme={theme}
                    activeProofId={activeProofId}
                    onParamChange={handleParamChange}
                    onApplyParams={handleApplyParams}
                    onResetDefaults={handleResetDefaults}
                    onRunProof={handleRunProof}
                    onOpenFullPractice={openPracticeForChapter}
                    onOpenInFullSolver={openSolverForActiveSim}
                    onOpenBoardDerivation={openDerivationForActiveSim}
                  />
                </div>
              )}
            </div>
          </div>
        )}
          </main>

          {/* Quiet Monochrome Footer */}
          {!isPresenterMode && (
            <footer className="border-t-2 border-black dark:border-white py-5 px-4 sm:px-6 mt-8 mb-16 md:mb-0 no-print">
              <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-bold text-neutral-700 dark:text-neutral-300">
                <span>
                  MechaniLive · Offline Phone &amp; Projector Edition (Mechanical Engineering)
                </span>
                <span>
                  {CHAPTERS.length} ME Subjects · {BUILTIN_SIMULATIONS.length} Live Labs · {ALL_PRACTICE_QUESTIONS.length} Practice Qs · {AIRFORCE_X_PYQS.length} JE &amp; GATE PYQs · {count3DRigs} 3D WebGL
                </span>
              </div>
            </footer>
          )}
        </>
      )}

      {/* Full-Screen Live Experiment Modal */}
      <FullScreenExperimentModal
        open={isFullScreenExp && !isCompareMode}
        onClose={() => setIsFullScreenExp(false)}
        simulation={activeSimulation}
        params={params}
        telemetry={telemetry}
        onParamChange={handleParamChange}
        onApplyPreset={handleApplyParams}
        onResetDefaults={handleResetDefaults}
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying((p) => !p)}
        onStep={() => {
          setIsPlaying(false);
          setStepToken((s) => s + 1);
        }}
        onResetSim={() => setResetToken((r) => r + 1)}
        simSpeed={simSpeed}
        onSpeedChange={setSimSpeed}
        is3DView={Boolean(activeSimulation.supports3D && use3D)}
        onToggle3D={setUse3D}
        sceneMode={sceneMode}
        onSceneModeChange={setSceneMode}
        showVectors={showVectors}
        onToggleVectors={() => setShowVectors((v) => !v)}
        showGrid={showGrid}
        onToggleGrid={() => setShowGrid((g) => !g)}
        isDrawing={isDrawing}
        onToggleDrawing={() => setIsDrawing((d) => !d)}
        drawTool={drawTool}
        onDrawToolChange={setDrawTool}
        drawTone={drawTone}
        onDrawToneChange={setDrawTone}
        strokes={strokes}
        onAddStroke={(stroke) => setStrokes((prev) => [...prev, stroke])}
        onUndoStroke={() => setStrokes((prev) => prev.slice(0, -1))}
        onClearStrokes={() => setStrokes([])}
        resetToken={resetToken}
        stepToken={stepToken}
        theme={theme}
        language={language}
        onTelemetry={setTelemetry}
        lastChangedVarKey={lastChangedVarKey}
      />

      {/* Android Mobile Bottom Navigation & More/Settings Bottom Sheet */}
      <AndroidBottomNav
        view={view}
        language={language}
        theme={theme}
        isPresenterMode={isPresenterMode}
        hideBottomBar={useLandscapeStudio}
        moreOpen={moreSheetOpen}
        hapticsEnabled={hapticsEnabled}
        wakeLockEnabled={wakeLock.enabled}
        wakeLockSupported={wakeLock.supported}
        landscapePref={landscape.pref}
        onSelectView={(nextView) => {
          setIsPresenterMode(false);
          if (nextView === 'practice' && !activeSimulation.isCustom) {
            setPracticeChapterId(activeSimulation.chapterId);
          }
          setView(nextView);
        }}
        onSetMoreOpen={setMoreSheetOpen}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onLanguageChange={setLanguage}
        onToggleHaptics={() => {
          setHapticsEnabled((prev) => {
            const next = !prev;
            if (next) triggerHaptic('tap', true);
            return next;
          });
        }}
        onToggleWakeLock={() => {
          void wakeLock.toggle().then((ok) => {
            showToast(
              ok
                ? language === 'hi'
                  ? 'स्क्रीन वेक-लॉक सक्रिय'
                  : 'Keep Screen Awake enabled'
                : language === 'hi'
                  ? 'स्क्रीन वेक-लॉक बंद'
                  : 'Keep Screen Awake disabled'
            );
          });
        }}
        onTogglePresenter={handleTogglePresenter}
        onLandscapePrefChange={(nextPref) => {
          landscape.setPref(nextPref);
          showToast(
            nextPref === 'force-landscape'
              ? language === 'hi'
                ? 'लैंडस्केप स्प्लिट स्टूडियो सक्रिय'
                : 'Landscape Split Studio active'
              : nextPref === 'force-portrait'
                ? language === 'hi'
                  ? 'मानक लेआउट सक्रिय'
                  : 'Standard layout active'
                : language === 'hi'
                  ? 'ऑटो लैंडस्केप मोड सक्रिय'
                  : 'Auto mobile landscape active'
          );
        }}
        onOpenInstallCenter={() => setInstallCenterOpen(true)}
        onHapticTap={() => fireHaptic('tap')}
      />

      {/* Phone App Install & Offline Readiness Center Modal */}
      <OfflineInstallCenterModal
        open={installCenterOpen}
        onClose={() => setInstallCenterOpen(false)}
        language={language}
        onToast={showToast}
      />

      {/* Real-Time Bidirectional Live AI Physics Tutor (gemini-3.8-live) */}
      <LiveTutorDrawer
        open={liveTutorOpen}
        onClose={() => setLiveTutorOpen(false)}
        simulation={activeSimulation}
        params={params}
        telemetry={telemetry}
        language={language}
      />

      {/* High-Contrast Inverted Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed left-4 right-4 md:left-6 md:right-auto md:max-w-md z-[60] px-4 py-3 rounded-xl border-2 border-black dark:border-white bg-black text-white dark:bg-white dark:text-black text-xs sm:text-sm font-bold shadow-lg ${
            useLandscapeStudio ? 'bottom-4 left-16' : 'bottom-[82px] md:bottom-6'
          }`}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
