import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Pause,
  Play,
  Printer,
  RotateCcw,
  Search,
} from 'lucide-react';
import { LanguageMode } from '../../types/physics';
import {
  CURATED_BOARD_DERIVATIONS,
  CuratedBoardDerivation,
  DerivationDiagramKind,
} from '../../data/curatedDerivations';
import { getBilingualPrimary, getBilingualSecondary } from '../../utils/bilingual';

interface DerivationReplayerWorkspaceProps {
  language: LanguageMode;
  initialSimId?: string | null;
  onLaunchSimulation: (simId: string) => void;
}

/**
 * Pure Black & White geometric SVG schematic diagrams for classroom board derivations.
 */
function DerivationSchematicSvg({ kind }: { kind: DerivationDiagramKind }) {
  const strokeCls = 'stroke-black dark:stroke-white';
  const fillCls = 'fill-black dark:fill-white';
  return (
    <svg
      viewBox="0 0 360 175"
      className="w-full h-44 rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black"
      role="img"
      aria-label={`Mechanical engineering derivation schematic for ${kind}`}
    >
      {(kind === 'carnot' || kind === 'rankine' || kind === 'otto-diesel') && (
        <g>
          <line x1="48" y1="148" x2="318" y2="148" className={strokeCls} strokeWidth="2.5" />
          <line x1="48" y1="148" x2="48" y2="18" className={strokeCls} strokeWidth="2.5" />
          {kind === 'carnot' && (
            <>
              <path d="M 95 45 Q 155 58 210 68 Q 240 100 268 122 Q 192 115 142 104 Q 112 75 95 45 Z" fill="none" className={strokeCls} strokeWidth="3" />
              <text x="128" y="40" className={`${fillCls} font-mono text-xs font-bold`}>Isotherm T_H (Q_H in)</text>
              <text x="142" y="136" className={`${fillCls} font-mono text-xs font-bold`}>Isotherm T_L (Q_L out)</text>
            </>
          )}
          {kind === 'rankine' && (
            <>
              <path d="M 80 142 Q 175 18 285 142" fill="none" className={strokeCls} strokeWidth="1.6" strokeDasharray="5 4" />
              <polyline points="118,124 122,92 175,62 248,42 248,124 118,124" fill="none" className={strokeCls} strokeWidth="3" />
              <text x="165" y="40" className={`${fillCls} font-mono text-xs font-bold`}>Superheat (1) → Turbine</text>
              <text x="145" y="138" className={`${fillCls} font-mono text-xs font-bold`}>Condenser (2→3)</text>
            </>
          )}
          {kind === 'otto-diesel' && (
            <>
              <path d="M 105 95 L 105 32 Q 180 65 268 106 L 268 134 Q 175 126 105 95 Z" fill="none" className={strokeCls} strokeWidth="3" />
              <text x="122" y="44" className={`${fillCls} font-mono text-xs font-bold`}>2→3 Heat Add (V or P const)</text>
              <text x="155" y="142" className={`${fillCls} font-mono text-xs font-bold`}>r = V₁/V₂</text>
            </>
          )}
          <text x="26" y="32" className={`${fillCls} font-mono text-xs font-bold`}>{kind === 'rankine' ? 'T' : 'P'}</text>
          <text x="305" y="164" className={`${fillCls} font-mono text-xs font-bold`}>{kind === 'rankine' ? 's' : 'V'}</text>
        </g>
      )}
      {(kind === 'bernoulli' || kind === 'darcy' || kind === 'pelton') && (
        <g>
          <path d="M 30 58 L 125 58 L 165 80 L 210 80 L 325 58" fill="none" className={strokeCls} strokeWidth="3" />
          <path d="M 30 132 L 125 132 L 165 110 L 210 110 L 325 132" fill="none" className={strokeCls} strokeWidth="3" />
          <line x1="72" y1="95" x2="290" y2="95" className={strokeCls} strokeWidth="2" strokeDasharray="6 4" />
          <text x="48" y="48" className={`${fillCls} font-mono text-xs font-bold`}>Section 1 (P₁, V₁)</text>
          <text x="152" y="72" className={`${fillCls} font-mono text-xs font-bold`}>Throat / Jet</text>
          <text x="108" y="156" className={`${fillCls} font-mono text-xs font-bold`}>
            {kind === 'darcy' ? 'h_f = f·L·V²/(2gD)' : kind === 'pelton' ? 'u_opt = V₁/2 | φ = 15°' : 'Q = Cd·A₁A₂√(2gh)/√(A₁²−A₂²)'}
          </text>
        </g>
      )}
      {(kind === 'conduction' || kind === 'lmtd') && (
        <g>
          <rect x="75" y="34" width="90" height="106" fill="none" className={strokeCls} strokeWidth="3" />
          <rect x="165" y="34" width="110" height="106" fill="none" className={strokeCls} strokeWidth="3" strokeDasharray="6 3" />
          <polyline points="75,46 165,68 275,126" fill="none" className={strokeCls} strokeWidth="3.2" />
          <text x="45" y="50" className={`${fillCls} font-mono text-xs font-bold`}>T₁</text>
          <text x="282" y="130" className={`${fillCls} font-mono text-xs font-bold`}>T₂</text>
          <text x="96" y="158" className={`${fillCls} font-mono text-xs font-bold`}>
            {kind === 'lmtd' ? 'ΔT_lm = (θ₁−θ₂)/ln(θ₁/θ₂)' : 'R_th = L/(kA) | r_c = k/h'}
          </text>
        </g>
      )}
      {(kind === 'beam-flexure' || kind === 'euler-buckling') && (
        <g>
          <line x1="45" y1="88" x2="315" y2="88" className={strokeCls} strokeWidth="4.5" />
          <polygon points="45,91 34,112 56,112" fill="none" className={strokeCls} strokeWidth="2.5" />
          <polygon points="315,91 304,112 326,112" fill="none" className={strokeCls} strokeWidth="2.5" />
          <line x1="180" y1="30" x2="180" y2="84" className={strokeCls} strokeWidth="3" />
          <polygon points="180,86 173,74 187,74" className={fillCls} />
          <path d="M 45 88 Q 180 128 315 88" fill="none" className={strokeCls} strokeWidth="2" strokeDasharray="5 4" />
          <text x="190" y="48" className={`${fillCls} font-mono text-xs font-bold`}>{kind === 'euler-buckling' ? 'P_cr = π²EI/L_e²' : 'P (M_max = PL/4)'}</text>
          <text x="112" y="155" className={`${fillCls} font-mono text-xs font-bold`}>M / I = σ / y = E / R</text>
        </g>
      )}
      {(kind === 'mohr-circle' || kind === 'torsion' || kind === 'pressure-vessel' || kind === 'flywheel' || kind === 'belt-friction') && (
        <g>
          <line x1="40" y1="92" x2="320" y2="92" className={strokeCls} strokeWidth="2" />
          <line x1="100" y1="22" x2="100" y2="156" className={strokeCls} strokeWidth="2" />
          <circle cx="205" cy="92" r="52" fill="none" className={strokeCls} strokeWidth="3.2" />
          <line x1="205" y1="92" x2="242" y2="55" className={strokeCls} strokeWidth="2.5" />
          <circle cx="205" cy="92" r="4" className={fillCls} />
          <text x="262" y="88" className={`${fillCls} font-mono text-xs font-bold`}>σ₁</text>
          <text x="132" y="88" className={`${fillCls} font-mono text-xs font-bold`}>σ₂</text>
          <text x="214" y="54" className={`${fillCls} font-mono text-xs font-bold`}>R = τ_max</text>
          <text x="128" y="164" className={`${fillCls} font-mono text-xs font-bold`}>
            {kind === 'torsion' ? 'T/J = τ/r = Gθ/L' : kind === 'pressure-vessel' ? 'σ_h = pd/2t | σ_l = pd/4t' : kind === 'belt-friction' ? 'T₁/T₂ = e^(μθ)' : 'σ₁,₂ = C ± R'}
          </text>
        </g>
      )}
      {(kind === 'vibration' || kind === 'helical-spring' || kind === 'merchant') && (
        <g>
          <line x1="40" y1="26" x2="320" y2="26" className={strokeCls} strokeWidth="3.5" />
          <polyline points="120,26 120,44 106,54 134,64 106,74 134,84 120,94 120,108" fill="none" className={strokeCls} strokeWidth="2.8" />
          <rect x="92" y="108" width="150" height="36" fill="none" className={strokeCls} strokeWidth="3" />
          <line x1="212" y1="26" x2="212" y2="70" className={strokeCls} strokeWidth="2.5" />
          <rect x="198" y="62" width="28" height="28" fill="none" className={strokeCls} strokeWidth="2.5" />
          <line x1="212" y1="90" x2="212" y2="108" className={strokeCls} strokeWidth="2.5" />
          <text x="150" y="131" className={`${fillCls} font-mono text-xs font-bold`}>
            {kind === 'merchant' ? '2φ + β − α = 90°' : kind === 'helical-spring' ? 'k = Gd⁴/(8D³n)' : 'm·ẍ + c·ẋ + k·x = F₀sinωt'}
          </text>
        </g>
      )}
    </svg>
  );
}

export function DerivationReplayerWorkspace({
  language,
  initialSimId,
  onLaunchSimulation,
}: DerivationReplayerWorkspaceProps) {
  const [classFilter, setClassFilter] = useState<'all' | 'Thermal & Fluid' | 'Design & Mechanics' | 'Machines & Production'>('all');
  const [marksFilter, setMarksFilter] = useState<'all' | 'JE Core' | 'GATE 2M'>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(() => {
    if (initialSimId) {
      const found = CURATED_BOARD_DERIVATIONS.find((d) => d.simId === initialSimId);
      if (found) return found.id;
    }
    return CURATED_BOARD_DERIVATIONS[0].id;
  });
  const [revealedCount, setRevealedCount] = useState(1);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);

  useEffect(() => {
    if (!initialSimId) return;
    const found = CURATED_BOARD_DERIVATIONS.find((d) => d.simId === initialSimId);
    if (found) {
      setSelectedId(found.id);
      setRevealedCount(1);
      setIsAutoPlaying(false);
    }
  }, [initialSimId]);

  const filteredList = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CURATED_BOARD_DERIVATIONS.filter((item) => {
      if (classFilter !== 'all' && item.classLevel !== classFilter) return false;
      if (marksFilter !== 'all' && item.marks !== marksFilter) return false;
      if (!q) return true;
      return (
        item.title.en.toLowerCase().includes(q) ||
        item.title.hi.includes(q) ||
        item.finalFormula.toLowerCase().includes(q)
      );
    });
  }, [classFilter, marksFilter, query]);

  const activeDerivation: CuratedBoardDerivation = useMemo(
    () => CURATED_BOARD_DERIVATIONS.find((d) => d.id === selectedId) ?? CURATED_BOARD_DERIVATIONS[0],
    [selectedId]
  );

  const totalSteps = activeDerivation.steps.length;

  useEffect(() => {
    if (!isAutoPlaying) return;
    if (revealedCount >= totalSteps) {
      setIsAutoPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setRevealedCount((c) => Math.min(totalSteps, c + 1));
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [isAutoPlaying, revealedCount, totalSteps]);

  const handleSelectDerivation = (id: string) => {
    setSelectedId(id);
    setRevealedCount(1);
    setIsAutoPlaying(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Curated Syllabus Index */}
      <div className="lg:col-span-4 rounded-xl border-2 border-black dark:border-white bg-white dark:bg-black p-4 space-y-3 no-print">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-black dark:text-white pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={language === 'hi' ? 'व्युत्पत्ति खोजें (कार्नो, मोहर, ऑयलर, बर्नौली)...' : 'Search ME derivation (Carnot, Mohr, Euler, Darcy)...'}
            className="w-full pl-9 pr-3 py-2 text-sm font-medium rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['all', 'Thermal & Fluid', 'Design & Mechanics', 'Machines & Production'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setClassFilter(c)}
              className={`px-2.5 py-1 text-xs font-bold rounded-md border-2 cursor-pointer ${
                classFilter === c
                  ? 'border-black dark:border-white bg-black text-white dark:bg-white dark:text-black'
                  : 'border-neutral-400 dark:border-neutral-600 text-black dark:text-white'
              }`}
            >
              {c === 'all' ? 'All' : c === 'Thermal & Fluid' ? 'Thermal/Fluid' : c === 'Design & Mechanics' ? 'Design/SOM' : 'IC/TOM/Prod'}
            </button>
          ))}
          {(['all', 'JE Core', 'GATE 2M'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMarksFilter(m)}
              className={`px-2.5 py-1 text-xs font-mono font-bold rounded-md border-2 cursor-pointer ${
                marksFilter === m
                  ? 'border-black dark:border-white bg-black text-white dark:bg-white dark:text-black'
                  : 'border-neutral-400 dark:border-neutral-600 text-black dark:text-white'
              }`}
            >
              {m === 'all' ? 'All Tags' : m}
            </button>
          ))}
        </div>

        <div className="max-h-[560px] overflow-y-auto space-y-2 pr-1 lab-scroll">
          {filteredList.map((item) => {
            const active = item.id === activeDerivation.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectDerivation(item.id)}
                className={`w-full text-left p-3 rounded-lg border-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-black dark:border-white bg-black text-white dark:bg-white dark:text-black'
                    : 'border-neutral-300 dark:border-neutral-700 bg-white dark:bg-black text-black dark:text-white hover:border-black dark:hover:border-white'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono font-bold opacity-80">
                  <span>ME-{String(item.chapterNumber).padStart(2, '0')} · {item.classLevel}</span>
                  <span>{item.marks}</span>
                </div>
                <div className="text-sm font-bold mt-0.5 leading-snug">
                  {getBilingualPrimary(item.title, language)}
                </div>
                <div className="font-mono text-xs mt-1 truncate opacity-90">
                  {item.finalFormula}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Projector Chalkboard Derivation Replayer */}
      <div className="lg:col-span-8 rounded-xl border-2 border-black dark:border-white bg-white dark:bg-black p-6 space-y-5">
        {/* Header & Actions */}
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b-2 border-black dark:border-white">
          <div className="min-w-0">
            <div className="text-xs font-mono font-extrabold text-neutral-700 dark:text-neutral-300">
              ME-{String(activeDerivation.chapterNumber).padStart(2, '0')} · {activeDerivation.classLevel} · Focus: {activeDerivation.marks}
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-black dark:text-white mt-1">
              {getBilingualPrimary(activeDerivation.title, language)}
            </h2>
            {getBilingualSecondary(activeDerivation.title, language) && (
              <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-300 mt-0.5">
                {activeDerivation.title.hi}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              type="button"
              onClick={() => {
                setRevealedCount(totalSteps);
                window.setTimeout(() => window.print(), 120);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border-2 border-black dark:border-white text-black dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900 whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Sheet</span>
            </button>
            <button
              type="button"
              onClick={() => onLaunchSimulation(activeDerivation.simId)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg bg-black text-white dark:bg-white dark:text-black hover:opacity-85 whitespace-nowrap cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{language === 'hi' ? 'लाइव सिमुलेशन' : 'Prove in Lab'}</span>
            </button>
          </div>
        </div>

        {/* Schematic + Assumptions Split */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
          <div className="md:col-span-6">
            <DerivationSchematicSvg kind={activeDerivation.diagram} />
          </div>
          <div className="md:col-span-6 p-4 rounded-lg border-2 border-black dark:border-white bg-neutral-50 dark:bg-neutral-950 flex flex-col justify-between space-y-3">
            <div>
              <div className="text-xs font-mono font-extrabold uppercase text-neutral-700 dark:text-neutral-300 mb-1.5">
                {language === 'hi' ? 'मान्यताएँ व शर्तें' : 'Key Physical Assumptions'}
              </div>
              <ul className="space-y-1 text-xs sm:text-sm font-medium text-black dark:text-white list-disc pl-4">
                {activeDerivation.assumptions.map((a, i) => (
                  <li key={i}>{getBilingualPrimary(a, language)}</li>
                ))}
              </ul>
            </div>
            <div className="pt-2 border-t border-neutral-300 dark:border-neutral-700">
              <div className="text-xs font-mono font-bold text-neutral-700 dark:text-neutral-300">
                TARGET RESULT
              </div>
              <div className="font-mono text-sm sm:text-base font-extrabold text-black dark:text-white mt-0.5">
                {activeDerivation.finalFormula}
              </div>
            </div>
          </div>
        </div>

        {/* Chalkboard Replay Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-3 px-4 rounded-xl border-2 border-black dark:border-white bg-neutral-100 dark:bg-neutral-900 no-print">
          <div className="text-xs sm:text-sm font-mono font-extrabold text-black dark:text-white">
            STEP {revealedCount} / {totalSteps}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={revealedCount <= 1}
              onClick={() => {
                setIsAutoPlaying(false);
                setRevealedCount((c) => Math.max(1, c - 1));
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              disabled={revealedCount >= totalSteps}
              onClick={() => {
                setIsAutoPlaying(false);
                setRevealedCount((c) => Math.min(totalSteps, c + 1));
              }}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-extrabold rounded-lg bg-black text-white dark:bg-white dark:text-black disabled:opacity-40 cursor-pointer"
            >
              <span>{language === 'hi' ? 'अगला चरण' : 'Next Step'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (revealedCount >= totalSteps) setRevealedCount(1);
                setIsAutoPlaying((p) => !p);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white cursor-pointer"
            >
              {isAutoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isAutoPlaying ? 'Pause' : 'Auto-Play'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAutoPlaying(false);
                setRevealedCount(totalSteps);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Reveal All</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAutoPlaying(false);
                setRevealedCount(1);
              }}
              className="p-1.5 rounded-lg border-2 border-neutral-500 text-black dark:text-white hover:border-black dark:hover:border-white cursor-pointer"
              title="Reset steps"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Progressive Steps Board */}
        <ol className="space-y-3.5">
          {activeDerivation.steps.slice(0, revealedCount).map((st, idx) => {
            const isFinal = idx === totalSteps - 1;
            const secNote = getBilingualSecondary(st.note, language);
            return (
              <li
                key={idx}
                className={`p-4 rounded-xl border-2 space-y-2 ${
                  isFinal
                    ? 'border-black dark:border-white bg-black text-white dark:bg-white dark:text-black'
                    : 'border-black dark:border-white bg-white dark:bg-black text-black dark:text-white'
                }`}
              >
                <div className="text-xs font-mono font-extrabold uppercase opacity-80">
                  STEP 0{idx + 1} · {getBilingualPrimary(st.title, language)}
                </div>
                <div
                  className={`font-mono text-lg sm:text-xl font-extrabold px-3.5 py-2.5 rounded-lg overflow-x-auto ${
                    isFinal
                      ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-black border border-neutral-600 dark:border-neutral-400'
                      : 'bg-neutral-100 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700'
                  }`}
                >
                  {st.equation}
                </div>
                <p className="text-sm font-medium leading-relaxed opacity-95">
                  {getBilingualPrimary(st.note, language)}
                </p>
                {secNote && <p className="text-xs opacity-75 leading-relaxed">{secNote}</p>}
              </li>
            );
          })}
        </ol>

        {/* Board Exam Marking Scheme Breakdown */}
        <div className="p-4 rounded-xl border-2 border-dashed border-black dark:border-white space-y-2">
          <div className="text-xs font-mono font-extrabold uppercase text-black dark:text-white">
            {language === 'hi'
              ? `JE / GATE परीक्षा मुख्य चरण (${activeDerivation.marks})`
              : `RVUNL JE / GATE / SSC JE Step Breakdown (${activeDerivation.marks})`}
          </div>
          <ul className="space-y-1 text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200 list-disc pl-4">
            {activeDerivation.markingScheme.map((m, i) => (
              <li key={i}>{getBilingualPrimary(m, language)}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
