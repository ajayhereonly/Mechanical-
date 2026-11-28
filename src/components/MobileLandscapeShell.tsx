import React, { useEffect, useState } from 'react';
import {
  Activity,
  Atom,
  BookOpen,
  Box,
  Calculator,
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  Contrast,
  Grid,
  HardDriveDownload,
  HelpCircle,
  MessageSquare,
  Mic,
  Minus,
  MoreHorizontal,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AppView,
  ChalkStroke,
  ChalkTone,
  DrawingTool,
  LanguageMode,
  LiveSimTelemetry,
  PhysicsSimulation,
  SceneMode,
  ThemeMode,
  WhatIfPrompt,
} from '../types/physics';
import { getBilingualPrimary } from '../utils/bilingual';
import { SimulationCanvas } from './SimulationCanvas';
import { Simulation3DCanvas } from './Simulation3DCanvas';
import { LiveGraph } from './LiveGraph';
import { toggleAudio, usePhysicsAudio } from '../utils/physicsAudio';
import { narratorEngine, useNarrator } from '../utils/narratorEngine';

interface MobileLandscapeShellProps {
  view: AppView;
  language: LanguageMode;
  theme: ThemeMode;
  activeSimulation: PhysicsSimulation;
  params: Record<string, number>;
  telemetry: LiveSimTelemetry | null;
  use3D: boolean;
  sceneMode: SceneMode;
  isPlaying: boolean;
  simSpeed: number;
  showVectors: boolean;
  showGrid: boolean;
  strobeEnabled: boolean;
  resetToken: number;
  stepToken: number;
  isDrawing: boolean;
  drawTool: DrawingTool;
  drawTone: ChalkTone;
  strokes: ChalkStroke[];
  stageContainerRef: React.RefObject<HTMLDivElement | null>;
  onSelectView: (view: AppView) => void;
  onStepSimulation: (offset: 1 | -1) => void;
  onToggleTheme: () => void;
  onOpenMore: () => void;
  onOpenInstallCenter: () => void;
  onOpenLiveTutor: () => void;
  onTogglePlay: () => void;
  onResetSim: () => void;
  onToggle3D: () => void;
  onSpeedChange: (spd: number) => void;
  onToggleVectors: () => void;
  onToggleGrid: () => void;
  onToggleStrobe: () => void;
  onParamChange: (key: string, value: number) => void;
  onResetDefaults: () => void;
  onRunProof: (prompt: WhatIfPrompt) => void;
  onAddStroke: (stroke: ChalkStroke) => void;
  onTelemetry: (t: LiveSimTelemetry) => void;
  onSaveSnapshot: () => void;
  onHapticTap: () => void;
  children?: React.ReactNode;
}

export const MobileLandscapeShell: React.FC<MobileLandscapeShellProps> = ({
  view,
  language,
  theme,
  activeSimulation,
  params,
  telemetry,
  use3D,
  sceneMode,
  isPlaying,
  simSpeed,
  showVectors,
  showGrid,
  strobeEnabled,
  resetToken,
  stepToken,
  isDrawing,
  drawTool,
  drawTone,
  strokes,
  stageContainerRef,
  onSelectView,
  onStepSimulation,
  onToggleTheme,
  onOpenMore,
  onOpenInstallCenter,
  onOpenLiveTutor,
  onTogglePlay,
  onResetSim,
  onToggle3D,
  onSpeedChange,
  onToggleVectors,
  onToggleGrid,
  onToggleStrobe,
  onParamChange,
  onResetDefaults,
  onRunProof,
  onAddStroke,
  onTelemetry,
  onSaveSnapshot,
  onHapticTap,
  children,
}) => {
  const audio = usePhysicsAudio();
  const narrator = useNarrator();
  const [rightOpen, setRightOpen] = useState(true);
  const [rightTab, setRightTab] = useState<'sliders' | 'graph'>('sliders');
  const [pinnedVarKey, setPinnedVarKey] = useState<string>(
    () => activeSimulation.variables[0]?.key ?? ''
  );

  useEffect(() => {
    setPinnedVarKey(activeSimulation.variables[0]?.key ?? '');
  }, [activeSimulation.id, activeSimulation.variables]);

  const activeVar =
    activeSimulation.variables.find((v) => v.key === pinnedVarKey) ??
    activeSimulation.variables[0] ??
    null;

  const nudgeActiveVar = (direction: 1 | -1) => {
    if (!activeVar) return;
    const cur = params[activeVar.key] ?? activeVar.defaultValue;
    const next = Math.max(
      activeVar.min,
      Math.min(activeVar.max, Number((cur + direction * activeVar.step).toFixed(4)))
    );
    onHapticTap();
    onParamChange(activeVar.key, next);
  };

  const navItems: { id: AppView; icon: React.FC<{ className?: string }>; label: string }[] = [
    { id: 'simulation', icon: Atom, label: 'Lab' },
    { id: 'chapters', icon: BookOpen, label: 'Ch.' },
    { id: 'solver', icon: Calculator, label: 'Solve' },
    { id: 'practice', icon: HelpCircle, label: 'Quiz' },
  ];

  return (
    <div className="fixed inset-0 z-30 flex h-[100dvh] w-screen overflow-hidden bg-white text-black dark:bg-black dark:text-white pl-safe pr-safe">
      {/* SLIM 50px LEFT ICON RAIL */}
      <aside
        aria-label="Landscape Mobile Navigation Rail"
        className="w-[50px] shrink-0 h-full border-r-2 border-black dark:border-white bg-white dark:bg-black flex flex-col items-center justify-between py-1.5 no-print"
      >
        <div className="flex flex-col items-center gap-1 w-full px-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onHapticTap();
                  onSelectView(item.id);
                }}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                className={`w-10 h-10 rounded-lg flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-black text-white dark:bg-white dark:text-black'
                    : 'text-black dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-[9px] font-extrabold leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col items-center gap-1 w-full px-1">
          <button
            type="button"
            onClick={() => {
              onHapticTap();
              onOpenInstallCenter();
            }}
            aria-label="Offline and Install Center"
            title="Offline & Install"
            className="w-10 h-8 rounded-lg border border-black/30 dark:border-white/30 flex items-center justify-center hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black cursor-pointer"
          >
            <HardDriveDownload className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              onHapticTap();
              onToggleTheme();
            }}
            aria-label="Flip Black or White Board"
            title="Dark / Light"
            className="w-10 h-8 rounded-lg border border-black/30 dark:border-white/30 flex items-center justify-center hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black cursor-pointer"
          >
            <Contrast className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              onHapticTap();
              onOpenMore();
            }}
            aria-label="More Tools and Settings"
            title="More"
            className="w-10 h-8 rounded-lg border border-black/30 dark:border-white/30 flex items-center justify-center hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black cursor-pointer"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* MAIN LANDSCAPE CONTENT AREA */}
      {view === 'simulation' ? (
        <div className="flex-1 min-w-0 h-full flex overflow-hidden">
          {/* LEFT STAGE PANE (Expands to full width when right panel is collapsed) */}
          <div className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
            {/* Compact Single-Row Stage Top Strip (40px fixed height — zero layout shift) */}
            <div className="h-10 shrink-0 px-2 border-b-2 border-black dark:border-white flex items-center justify-between gap-1.5 bg-white dark:bg-black">
              <div className="flex items-center gap-1 min-w-0">
                <button
                  type="button"
                  onClick={() => onStepSimulation(-1)}
                  aria-label="Previous lab"
                  className="w-7 h-7 rounded border border-black dark:border-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <div className="min-w-0 px-1">
                  <div className="text-xs font-extrabold truncate leading-tight">
                    {getBilingualPrimary(activeSimulation.title, language)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onStepSimulation(1)}
                  aria-label="Next lab"
                  className="w-7 h-7 rounded border border-black dark:border-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onHapticTap();
                    onTogglePlay();
                  }}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="h-7 px-2 rounded border-2 border-black dark:border-white bg-black text-white dark:bg-white dark:text-black text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onHapticTap();
                    onResetSim();
                  }}
                  aria-label="Reset simulation"
                  className="w-7 h-7 rounded border border-black dark:border-white flex items-center justify-center cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
                {activeSimulation.supports3D && (
                  <button
                    type="button"
                    onClick={() => {
                      onHapticTap();
                      onToggle3D();
                    }}
                    className={`h-7 px-1.5 rounded border text-[10px] font-mono font-extrabold inline-flex items-center gap-0.5 cursor-pointer ${
                      use3D
                        ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                        : 'border-black dark:border-white'
                    }`}
                  >
                    <Box className="w-3 h-3" />
                    <span>{use3D ? '3D' : '2D'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onHapticTap();
                    narratorEngine.toggleEnabled(activeSimulation, params, telemetry, sceneMode, language);
                  }}
                  aria-label="Toggle Narrator voice"
                  title={language === 'hi' ? 'वाचक आवाज़ चालू/बंद' : 'Toggle Narrator Voice'}
                  className={`h-7 px-1.5 rounded border text-[10px] font-mono font-extrabold inline-flex items-center gap-0.5 cursor-pointer ${
                    narrator.enabled || narrator.speaking
                      ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                      : 'border-black dark:border-white'
                  }`}
                >
                  <MessageSquare className="w-3 h-3" />
                  <span className="hidden sm:inline">{language === 'hi' ? 'वाचक' : 'Voice'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onHapticTap();
                    onOpenLiveTutor();
                  }}
                  aria-label="Open Live AI Physics Tutor"
                  title="Live AI Physics Tutor"
                  className="h-7 px-1.5 rounded border border-black dark:border-white text-[10px] font-mono font-extrabold inline-flex items-center gap-0.5 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black cursor-pointer"
                >
                  <Mic className="w-3 h-3" />
                  <span className="hidden sm:inline">Tutor</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onHapticTap();
                    toggleAudio();
                  }}
                  aria-label="Toggle simulation audio"
                  className={`w-7 h-7 rounded border flex items-center justify-center cursor-pointer ${
                    audio.enabled
                      ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                      : 'border-black dark:border-white'
                  }`}
                >
                  {audio.enabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onHapticTap();
                    setRightOpen((v) => !v);
                  }}
                  aria-label={rightOpen ? 'Hide sliders panel' : 'Show sliders panel'}
                  title={rightOpen ? 'Expand Stage (Hide Sliders)' : 'Show Sliders'}
                  className={`h-7 px-1.5 rounded border flex items-center justify-center cursor-pointer ${
                    rightOpen
                      ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                      : 'border-black dark:border-white'
                  }`}
                >
                  {rightOpen ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Full-Height Fitted Simulation Stage (Zero top overlays, flicker-free) */}
            <div ref={stageContainerRef} className="relative flex-1 min-h-0 w-full overflow-hidden">
              {activeSimulation.supports3D && use3D ? (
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
                  onAddStroke={onAddStroke}
                  onTelemetry={onTelemetry}
                  fillHeight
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
                  onAddStroke={onAddStroke}
                  onTelemetry={onTelemetry}
                  fillHeight
                />
              )}
            </div>

            {/* THUMB-FRIENDLY MINI SLIDER BAR (Fixed height 62px — zero vertical wobble!) */}
            {activeVar && (
              <div className="h-[62px] shrink-0 border-t-2 border-black dark:border-white bg-white dark:bg-black px-2.5 py-1 flex flex-col justify-center gap-1 no-print">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 overflow-x-auto lab-scroll">
                    {activeSimulation.variables.map((v) => {
                      const selected = v.key === activeVar.key;
                      return (
                        <button
                          key={v.key}
                          type="button"
                          onClick={() => {
                            onHapticTap();
                            setPinnedVarKey(v.key);
                          }}
                          className={`px-2 py-0.5 rounded border text-[10px] font-mono font-extrabold whitespace-nowrap cursor-pointer ${
                            selected
                              ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                              : 'border-black/40 dark:border-white/40 text-black dark:text-white'
                          }`}
                        >
                          {v.symbol}
                        </button>
                      );
                    })}
                  </div>
                  <div className="font-mono text-xs font-extrabold tabular-nums whitespace-nowrap shrink-0">
                    {activeVar.symbol} = {params[activeVar.key] ?? activeVar.defaultValue}
                    {activeVar.unit ? ` ${activeVar.unit}` : ''}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => nudgeActiveVar(-1)}
                    aria-label={`Decrease ${activeVar.label.en}`}
                    className="w-7 h-7 rounded-lg border-2 border-black dark:border-white flex items-center justify-center shrink-0 active:scale-95 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="range"
                    min={activeVar.min}
                    max={activeVar.max}
                    step={activeVar.step}
                    value={params[activeVar.key] ?? activeVar.defaultValue}
                    onChange={(e) => onParamChange(activeVar.key, Number(e.target.value))}
                    aria-label={activeVar.label.en}
                    className="physics-slider flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => nudgeActiveVar(1)}
                    aria-label={`Increase ${activeVar.label.en}`}
                    className="w-7 h-7 rounded-lg border-2 border-black dark:border-white flex items-center justify-center shrink-0 active:scale-95 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* COLLAPSIBLE RIGHT COMPACT CONTROL DECK (Fixed telemetry cell height prevents reflow flicker) */}
          {rightOpen && (
            <aside className="w-[232px] sm:w-[264px] shrink-0 h-full border-l-2 border-black dark:border-white bg-white dark:bg-black flex flex-col overflow-hidden">
              <div className="h-10 shrink-0 border-b-2 border-black dark:border-white grid grid-cols-2">
                <button
                  type="button"
                  onClick={() => setRightTab('sliders')}
                  className={`flex items-center justify-center gap-1 text-[11px] font-extrabold cursor-pointer ${
                    rightTab === 'sliders'
                      ? 'bg-black text-white dark:bg-white dark:text-black'
                      : 'text-black dark:text-white'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{language === 'hi' ? 'स्लाइडर' : 'Sliders'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('graph')}
                  className={`flex items-center justify-center gap-1 text-[11px] font-extrabold border-l-2 border-black dark:border-white cursor-pointer ${
                    rightTab === 'graph'
                      ? 'bg-black text-white dark:bg-white dark:text-black'
                      : 'text-black dark:text-white'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>{language === 'hi' ? 'ग्राफ़' : 'Graph'}</span>
                </button>
              </div>

              <div className="flex-1 overflow-y-auto lab-scroll p-2.5 space-y-2.5">
                {/* Fixed-Height Telemetry Cells (h-[46px]) prevent any vertical shift while dragging sliders */}
                {telemetry && telemetry.readouts.length > 0 && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {telemetry.readouts.slice(0, 4).map((r) => (
                      <div
                        key={r.symbol}
                        className="h-[46px] px-2 rounded-lg border border-black dark:border-white flex flex-col justify-center overflow-hidden"
                      >
                        <div className="text-[10px] font-mono text-neutral-600 dark:text-neutral-400 truncate leading-tight">
                          {r.symbol}
                        </div>
                        <div className="text-xs font-mono font-extrabold tabular-nums truncate leading-tight">
                          {r.value} {r.unit}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {rightTab === 'sliders' ? (
                  <>
                    <div className="space-y-2">
                      {activeSimulation.variables.map((v) => {
                        const val = params[v.key] ?? v.defaultValue;
                        const isPinned = v.key === activeVar?.key;
                        return (
                          <div
                            key={v.key}
                            className={`p-2 rounded-lg border ${
                              isPinned
                                ? 'border-2 border-black dark:border-white'
                                : 'border-neutral-300 dark:border-neutral-700'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setPinnedVarKey(v.key)}
                              className="w-full flex items-center justify-between gap-1 text-left mb-1 cursor-pointer"
                            >
                              <span className="text-[11px] font-bold truncate">
                                {v.symbol} · {getBilingualPrimary(v.label, language)}
                              </span>
                              <span className="text-[11px] font-mono font-extrabold tabular-nums shrink-0">
                                {val} {v.unit}
                              </span>
                            </button>
                            <input
                              type="range"
                              min={v.min}
                              max={v.max}
                              step={v.step}
                              value={val}
                              onChange={(e) => {
                                setPinnedVarKey(v.key);
                                onParamChange(v.key, Number(e.target.value));
                              }}
                              className="physics-slider"
                            />
                          </div>
                        );
                      })}
                    </div>

                    {/* Compact Tools Row (Speed, Vectors, Grid, Strobe, Snapshot, Reset) */}
                    <div className="flex flex-wrap items-center gap-1 pt-1">
                      {[0.25, 0.5, 1, 2].map((spd) => (
                        <button
                          key={spd}
                          type="button"
                          onClick={() => onSpeedChange(spd)}
                          className={`px-2 py-1 rounded border text-[10px] font-mono font-extrabold cursor-pointer ${
                            simSpeed === spd
                              ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                              : 'border-black dark:border-white'
                          }`}
                        >
                          {spd}×
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={onToggleVectors}
                        className={`px-2 py-1 rounded border text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer ${
                          showVectors
                            ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                            : 'border-black dark:border-white'
                        }`}
                      >
                        <Compass className="w-3 h-3" />
                        <span>Vec</span>
                      </button>
                      <button
                        type="button"
                        onClick={onToggleGrid}
                        aria-label="Toggle Grid"
                        className={`px-2 py-1 rounded border text-[10px] font-bold inline-flex items-center cursor-pointer ${
                          showGrid
                            ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                            : 'border-black dark:border-white'
                        }`}
                      >
                        <Grid className="w-3 h-3" />
                      </button>
                      {!use3D && (
                        <button
                          type="button"
                          onClick={onToggleStrobe}
                          aria-label="Toggle Strobe Trail"
                          className={`px-2 py-1 rounded border text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer ${
                            strobeEnabled
                              ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                              : 'border-black dark:border-white'
                          }`}
                        >
                          <Sparkles className="w-3 h-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onHapticTap();
                          onSaveSnapshot();
                        }}
                        aria-label="Save Snapshot"
                        className="px-2 py-1 rounded border border-black dark:border-white text-[10px] font-bold inline-flex items-center cursor-pointer"
                      >
                        <Camera className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={onResetDefaults}
                        className="ml-auto px-2 py-1 rounded border border-black dark:border-white text-[10px] font-bold cursor-pointer"
                      >
                        Reset
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="space-y-2.5">
                    <LiveGraph
                      telemetry={telemetry}
                      title={getBilingualPrimary(activeSimulation.graphTitle, language)}
                      xLabel={activeSimulation.graphXLabel}
                      yLabel={activeSimulation.graphYLabel}
                      theme={theme}
                      compact
                    />

                    {activeSimulation.whatIfPrompts.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[10px] font-mono font-extrabold uppercase text-neutral-600 dark:text-neutral-400">
                          What-If Live Proofs
                        </div>
                        {activeSimulation.whatIfPrompts.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => onRunProof(p)}
                            className="w-full text-left p-2 rounded-lg border border-black dark:border-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black text-[11px] font-bold leading-snug cursor-pointer"
                          >
                            {getBilingualPrimary(p.question, language)}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </aside>
          )}
        </div>
      ) : (
        <div className="flex-1 min-w-0 h-full overflow-y-auto lab-scroll">{children}</div>
      )}
    </div>
  );
};
