import { useEffect, useRef, useState } from 'react';
import { LanguageMode, ThemeMode } from '../../types/physics';
import { drawGrid, getCanvasPalette } from '../../utils/canvasHelpers';

interface CircuitsLogicWorkspaceProps {
  language: LanguageMode;
  theme?: ThemeMode;
}

type CycleId = 'carnot' | 'otto' | 'diesel' | 'rankine';

export function CircuitsLogicWorkspace({
  language,
  theme = 'light',
}: CircuitsLogicWorkspaceProps) {
  const [cycle, setCycle] = useState<CycleId>('otto');
  const [diagram, setDiagram] = useState<'pv' | 'ts'>('pv');
  const [rComp, setRComp] = useState(9);
  const [rhoCut, setRhoCut] = useState(2.2);
  const [gamma, setGamma] = useState(1.4);
  const [tHot, setTHot] = useState(1200); // K
  const [tCold, setTCold] = useState(300); // K
  const [boilerP, setBoilerP] = useState(40); // bar

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Compute efficiencies & key thermo metrics
  const etaCarnot = Math.max(0, 1 - tCold / Math.max(tCold + 10, tHot));
  const etaOtto = 1 - 1 / Math.pow(rComp, gamma - 1);
  const etaDiesel =
    1 -
    (1 / Math.pow(rComp, gamma - 1)) *
      ((Math.pow(rhoCut, gamma) - 1) / (gamma * Math.max(0.05, rhoCut - 1)));
  // Approximate Rankine efficiency vs boiler pressure (condenser 0.08 bar)
  const etaRankine = Math.min(0.46, 0.24 + 0.045 * Math.log(Math.max(2, boilerP)));

  const activeEta =
    cycle === 'carnot'
      ? etaCarnot
      : cycle === 'otto'
        ? etaOtto
        : cycle === 'diesel'
          ? etaDiesel
          : etaRankine;

  const activeTitle =
    cycle === 'carnot'
      ? 'Carnot Reversible Cycle'
      : cycle === 'otto'
        ? 'Air-Standard Otto Cycle (Petrol SI)'
        : cycle === 'diesel'
          ? 'Air-Standard Diesel Cycle (CI)'
          : 'Ideal Rankine Steam Cycle';

  const activeFormula =
    cycle === 'carnot'
      ? 'η = 1 − T_L / T_H'
      : cycle === 'otto'
        ? 'η = 1 − 1 / r^(γ−1)'
        : cycle === 'diesel'
          ? 'η = 1 − [1 / r^(γ−1)] · [(ρ^γ − 1) / (γ(ρ − 1))]'
          : 'η = (h₁ − h₂ − w_p) / (h₁ − h₄)';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth || 720;
    const height = 390;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pal = getCanvasPalette(theme);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);
    drawGrid(ctx, width, height, pal, 32);

    const left = 72;
    const right = width - 48;
    const top = 46;
    const bottom = height - 56;
    const plotW = right - left;
    const plotH = bottom - top;

    // Axes
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(left, bottom);
    ctx.lineTo(right, bottom);
    ctx.stroke();

    ctx.fillStyle = pal.ink;
    ctx.font = '700 12px "IBM Plex Mono", monospace';
    ctx.fillText(diagram === 'pv' ? 'Pressure P' : 'Temperature T (K)', left - 50, top - 14);
    ctx.fillText(diagram === 'pv' ? 'Volume V →' : 'Entropy s →', right - 88, bottom + 30);

    const mapPt = (nx: number, ny: number): [number, number] => [
      left + nx * plotW,
      bottom - ny * plotH,
    ];

    // Draw closed cycle loop (normalized coordinates 0..1)
    const pts: Array<[number, number]> = [];
    const labels: Array<{ nx: number; ny: number; text: string }> = [];

    if (diagram === 'ts') {
      if (cycle === 'carnot') {
        const yLow = 0.2;
        const yHigh = Math.min(0.9, 0.2 + 0.7 * (1 - tCold / Math.max(tCold + 50, tHot)));
        pts.push(mapPt(0.25, yLow), mapPt(0.25, yHigh), mapPt(0.75, yHigh), mapPt(0.75, yLow));
        labels.push(
          { nx: 0.22, ny: yLow - 0.05, text: '4' },
          { nx: 0.22, ny: yHigh + 0.05, text: '1' },
          { nx: 0.77, ny: yHigh + 0.05, text: '2' },
          { nx: 0.77, ny: yLow - 0.05, text: '3' }
        );
      } else if (cycle === 'otto' || cycle === 'diesel') {
        const t2Ratio = Math.min(0.55, 0.16 + 0.025 * rComp);
        const sTop = cycle === 'diesel' ? 0.78 : 0.7;
        pts.push(mapPt(0.25, 0.16));
        pts.push(mapPt(0.25, t2Ratio));
        for (let i = 1; i <= 18; i++) {
          const u = i / 18;
          const nx = 0.25 + u * (sTop - 0.25);
          const ny = t2Ratio + (0.86 - t2Ratio) * Math.pow(u, cycle === 'diesel' ? 0.75 : 1.15);
          pts.push(mapPt(nx, ny));
        }
        pts.push(mapPt(sTop, 0.42));
        for (let i = 1; i <= 18; i++) {
          const u = i / 18;
          const nx = sTop - u * (sTop - 0.25);
          const ny = 0.42 - (0.42 - 0.16) * Math.pow(u, 0.85);
          pts.push(mapPt(nx, ny));
        }
        labels.push(
          { nx: 0.22, ny: 0.14, text: '1' },
          { nx: 0.22, ny: t2Ratio + 0.04, text: '2' },
          { nx: sTop + 0.02, ny: 0.88, text: '3' },
          { nx: sTop + 0.02, ny: 0.4, text: '4' }
        );
      } else {
        // Rankine T-s with vapor dome
        ctx.strokeStyle = pal.inkMuted;
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const u = i / 40;
          const nx = 0.15 + u * 0.72;
          const ny = 0.12 + 0.62 * Math.sin(u * Math.PI);
          const [px, py] = mapPt(nx, ny);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        const yBoil = Math.min(0.72, 0.45 + 0.05 * Math.log(boilerP));
        pts.push(
          mapPt(0.22, 0.16),
          mapPt(0.22, 0.2),
          mapPt(0.32, yBoil),
          mapPt(0.72, yBoil),
          mapPt(0.78, Math.min(0.88, yBoil + 0.14)),
          mapPt(0.78, 0.16)
        );
        labels.push(
          { nx: 0.18, ny: 0.15, text: '3-4' },
          { nx: 0.79, ny: Math.min(0.9, yBoil + 0.16), text: '1 (Turbine In)' },
          { nx: 0.79, ny: 0.15, text: '2' }
        );
      }
    } else {
      // P-V Diagram
      const vMin = Math.max(0.14, 0.52 / Math.sqrt(rComp));
      const vMax = 0.86;
      if (cycle === 'otto') {
        const p2 = Math.min(0.45, 0.12 + 0.025 * rComp);
        const p3 = 0.88;
        const p4 = 0.34;
        for (let i = 0; i <= 20; i++) {
          const u = i / 20;
          const v = vMax - u * (vMax - vMin);
          const p = 0.12 + (p2 - 0.12) * Math.pow(u, 2.2);
          pts.push(mapPt(v, p));
        }
        pts.push(mapPt(vMin, p3));
        for (let i = 1; i <= 20; i++) {
          const u = i / 20;
          const v = vMin + u * (vMax - vMin);
          const p = p4 + (p3 - p4) * Math.pow(1 - u, 2.2);
          pts.push(mapPt(v, p));
        }
        pts.push(mapPt(vMax, 0.12));
        labels.push(
          { nx: vMax + 0.01, ny: 0.12, text: '1' },
          { nx: vMin - 0.04, ny: p2, text: '2' },
          { nx: vMin - 0.04, ny: p3, text: '3 (v=C)' },
          { nx: vMax + 0.01, ny: p4, text: '4' }
        );
      } else if (cycle === 'diesel') {
        const v3 = Math.min(vMax - 0.12, vMin + (vMax - vMin) * ((rhoCut - 1) / Math.max(4, rComp - 1)) * 1.4);
        const pPeak = Math.min(0.84, 0.45 + 0.02 * rComp);
        for (let i = 0; i <= 20; i++) {
          const u = i / 20;
          const v = vMax - u * (vMax - vMin);
          const p = 0.12 + (pPeak - 0.12) * Math.pow(u, 2.3);
          pts.push(mapPt(v, p));
        }
        pts.push(mapPt(v3, pPeak));
        for (let i = 1; i <= 20; i++) {
          const u = i / 20;
          const v = v3 + u * (vMax - v3);
          const p = 0.32 + (pPeak - 0.32) * Math.pow(1 - u, 2.1);
          pts.push(mapPt(v, p));
        }
        pts.push(mapPt(vMax, 0.12));
        labels.push(
          { nx: vMax + 0.01, ny: 0.12, text: '1' },
          { nx: vMin - 0.04, ny: pPeak + 0.03, text: '2' },
          { nx: v3 + 0.01, ny: pPeak + 0.03, text: '3 (P=C)' },
          { nx: vMax + 0.01, ny: 0.32, text: '4' }
        );
      } else if (cycle === 'carnot') {
        for (let i = 0; i <= 16; i++) {
          const u = i / 16;
          pts.push(mapPt(0.18 + u * 0.28, 0.86 - 0.24 * Math.pow(u, 0.75)));
        }
        for (let i = 1; i <= 16; i++) {
          const u = i / 16;
          pts.push(mapPt(0.46 + u * 0.38, 0.62 - 0.46 * Math.pow(u, 0.7)));
        }
        for (let i = 1; i <= 16; i++) {
          const u = i / 16;
          pts.push(mapPt(0.84 - u * 0.32, 0.16 + 0.14 * Math.pow(u, 1.3)));
        }
        for (let i = 1; i <= 16; i++) {
          const u = i / 16;
          pts.push(mapPt(0.52 - u * 0.34, 0.3 + 0.56 * Math.pow(u, 1.5)));
        }
        labels.push(
          { nx: 0.15, ny: 0.88, text: '1' },
          { nx: 0.47, ny: 0.65, text: '2' },
          { nx: 0.85, ny: 0.17, text: '3' },
          { nx: 0.49, ny: 0.25, text: '4' }
        );
      } else {
        // Rankine P-v
        const pTop = Math.min(0.85, 0.35 + 0.12 * Math.log(boilerP));
        pts.push(mapPt(0.15, 0.14), mapPt(0.15, pTop), mapPt(0.48, pTop));
        for (let i = 1; i <= 20; i++) {
          const u = i / 20;
          pts.push(mapPt(0.48 + u * 0.36, 0.14 + (pTop - 0.14) * Math.pow(1 - u, 2.0)));
        }
        pts.push(mapPt(0.15, 0.14));
        labels.push(
          { nx: 0.11, ny: pTop, text: '4' },
          { nx: 0.49, ny: pTop + 0.04, text: '1 (Steam)' },
          { nx: 0.85, ny: 0.15, text: '2' },
          { nx: 0.11, ny: 0.14, text: '3' }
        );
      }
    }

    if (pts.length > 2) {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      ctx.fillStyle = theme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)';
      ctx.fill();
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 2.8;
      ctx.stroke();
    }

    for (const lbl of labels) {
      const [px, py] = mapPt(lbl.nx, lbl.ny);
      ctx.fillStyle = pal.ink;
      ctx.font = '700 12px "IBM Plex Mono", monospace';
      ctx.fillText(lbl.text, px, py);
    }

    ctx.fillStyle = pal.ink;
    ctx.font = '700 12px "IBM Plex Mono", monospace';
    ctx.fillText(`W_net = ∮ P dV = ∮ T ds   |   η = ${(activeEta * 100).toFixed(2)}%`, left + 14, top + 18);
  }, [theme, cycle, diagram, rComp, rhoCut, gamma, tHot, tCold, boilerP, activeEta]);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border-2 border-black dark:border-white bg-white dark:bg-black p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b-2 border-black dark:border-white">
          <div>
            <h2 className="text-xl font-extrabold text-black dark:text-white">
              {language === 'hi'
                ? 'ऊष्मागतिक चक्र प्लॉटर (Carnot · Otto · Diesel · Rankine)'
                : 'Thermodynamic Cycle Plotter (P–V & T–s Comparator)'}
            </h2>
            <p className="text-xs font-medium text-neutral-700 dark:text-neutral-300 mt-0.5">
              {language === 'hi'
                ? 'समान संपीडन अनुपात पर ऑटो, डीज़ल, कार्नोट व रैंकिन दक्षता की लाइव तुलना करें।'
                : 'Compare Carnot, Otto, Diesel, and Rankine P–V and T–s loops live for GATE & JE thermodynamics.'}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg border-2 border-black dark:border-white">
            <button
              type="button"
              onClick={() => setDiagram('pv')}
              className={`px-3 py-1.5 text-xs font-bold rounded-md cursor-pointer ${
                diagram === 'pv'
                  ? 'bg-black text-white dark:bg-white dark:text-black'
                  : 'text-black dark:text-white'
              }`}
            >
              P–V Diagram
            </button>
            <button
              type="button"
              onClick={() => setDiagram('ts')}
              className={`px-3 py-1.5 text-xs font-bold rounded-md cursor-pointer ${
                diagram === 'ts'
                  ? 'bg-black text-white dark:bg-white dark:text-black'
                  : 'text-black dark:text-white'
              }`}
            >
              T–s Diagram
            </button>
          </div>
        </div>

        {/* Cycle Selector */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'carnot', label: 'Carnot Cycle' },
              { id: 'otto', label: 'Otto Cycle (SI)' },
              { id: 'diesel', label: 'Diesel Cycle (CI)' },
              { id: 'rankine', label: 'Rankine Steam Cycle' },
            ] as const
          ).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCycle(c.id)}
              className={`px-3.5 py-2 text-xs font-bold rounded-lg border-2 cursor-pointer ${
                cycle === c.id
                  ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                  : 'border-neutral-400 dark:border-neutral-600 text-black dark:text-white hover:border-black dark:hover:border-white'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 space-y-3">
            <canvas
              ref={canvasRef}
              className="w-full h-[390px] rounded-xl border-2 border-black dark:border-white block"
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-3 rounded-lg border-2 border-black dark:border-white">
                <div className="text-[11px] font-mono text-neutral-600 dark:text-neutral-400">η Carnot</div>
                <div className="font-mono text-lg font-extrabold tabular-nums">{(etaCarnot * 100).toFixed(1)}%</div>
              </div>
              <div className="p-3 rounded-lg border-2 border-black dark:border-white">
                <div className="text-[11px] font-mono text-neutral-600 dark:text-neutral-400">η Otto (r={rComp})</div>
                <div className="font-mono text-lg font-extrabold tabular-nums">{(etaOtto * 100).toFixed(1)}%</div>
              </div>
              <div className="p-3 rounded-lg border-2 border-black dark:border-white">
                <div className="text-[11px] font-mono text-neutral-600 dark:text-neutral-400">η Diesel (ρ={rhoCut})</div>
                <div className="font-mono text-lg font-extrabold tabular-nums">{(etaDiesel * 100).toFixed(1)}%</div>
              </div>
              <div className="p-3 rounded-lg border-2 border-black dark:border-white">
                <div className="text-[11px] font-mono text-neutral-600 dark:text-neutral-400">η Rankine ({boilerP} bar)</div>
                <div className="font-mono text-lg font-extrabold tabular-nums">{(etaRankine * 100).toFixed(1)}%</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 rounded-xl border-2 border-black dark:border-white p-4 space-y-4">
            <div className="p-3 rounded-lg bg-black text-white dark:bg-white dark:text-black space-y-1">
              <div className="text-xs font-mono opacity-80">{activeTitle}</div>
              <div className="font-mono text-sm font-extrabold">{activeFormula}</div>
              <div className="font-mono text-2xl font-extrabold tabular-nums">
                η = {(activeEta * 100).toFixed(2)}%
              </div>
            </div>

            {(cycle === 'otto' || cycle === 'diesel') && (
              <>
                <label className="block space-y-1">
                  <div className="flex justify-between text-xs font-mono font-bold">
                    <span>Compression Ratio r</span>
                    <span>{rComp}</span>
                  </div>
                  <input type="range" min={5} max={22} step={0.5} value={rComp} onChange={(e) => setRComp(Number(e.target.value))} className="w-full" />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between text-xs font-mono font-bold">
                    <span>Specific Heat Ratio γ</span>
                    <span>{gamma.toFixed(2)}</span>
                  </div>
                  <input type="range" min={1.2} max={1.67} step={0.01} value={gamma} onChange={(e) => setGamma(Number(e.target.value))} className="w-full" />
                </label>
              </>
            )}

            {cycle === 'diesel' && (
              <label className="block space-y-1">
                <div className="flex justify-between text-xs font-mono font-bold">
                  <span>Cut-off Ratio ρ</span>
                  <span>{rhoCut.toFixed(1)}</span>
                </div>
                <input type="range" min={1.2} max={4.0} step={0.1} value={rhoCut} onChange={(e) => setRhoCut(Number(e.target.value))} className="w-full" />
              </label>
            )}

            {cycle === 'carnot' && (
              <>
                <label className="block space-y-1">
                  <div className="flex justify-between text-xs font-mono font-bold">
                    <span>Source Temp T_H</span>
                    <span>{tHot} K</span>
                  </div>
                  <input type="range" min={450} max={2000} step={25} value={tHot} onChange={(e) => setTHot(Number(e.target.value))} className="w-full" />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between text-xs font-mono font-bold">
                    <span>Sink Temp T_L</span>
                    <span>{tCold} K</span>
                  </div>
                  <input type="range" min={250} max={600} step={10} value={tCold} onChange={(e) => setTCold(Number(e.target.value))} className="w-full" />
                </label>
              </>
            )}

            {cycle === 'rankine' && (
              <label className="block space-y-1">
                <div className="flex justify-between text-xs font-mono font-bold">
                  <span>Boiler Pressure P₁</span>
                  <span>{boilerP} bar</span>
                </div>
                <input type="range" min={10} max={160} step={5} value={boilerP} onChange={(e) => setBoilerP(Number(e.target.value))} className="w-full" />
              </label>
            )}

            <div className="text-xs font-medium text-neutral-700 dark:text-neutral-300 border-t border-neutral-300 dark:border-neutral-700 pt-3 space-y-1">
              <div className="font-mono font-bold text-black dark:text-white">JE / GATE Rule:</div>
              <p>Same r &amp; Q_in ⇒ η_Otto &gt; η_Dual &gt; η_Diesel</p>
              <p>Same P_max &amp; T_max ⇒ η_Diesel &gt; η_Dual &gt; η_Otto</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
