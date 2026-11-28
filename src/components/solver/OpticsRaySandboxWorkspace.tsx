import { useEffect, useRef, useState } from 'react';
import { LanguageMode, ThemeMode } from '../../types/physics';
import { drawGrid, getCanvasPalette } from '../../utils/canvasHelpers';

interface OpticsRaySandboxWorkspaceProps {
  language: LanguageMode;
  theme: ThemeMode;
}

type SandboxMode = 'mohr' | 'beam';

export function OpticsRaySandboxWorkspace({
  language,
  theme,
}: OpticsRaySandboxWorkspaceProps) {
  const [mode, setMode] = useState<SandboxMode>('mohr');

  // Mohr's Circle state (MPa)
  const [sigmaX, setSigmaX] = useState(120);
  const [sigmaY, setSigmaY] = useState(40);
  const [tauXY, setTauXY] = useState(50);
  const [planeDeg, setPlaneDeg] = useState(30);

  // Beam Bending state
  const [beamType, setBeamType] = useState<'ssb-point' | 'ssb-udl' | 'cantilever-tip'>('ssb-point');
  const [spanL, setSpanL] = useState(6); // m
  const [loadW, setLoadW] = useState(20); // kN or kN/m
  const [secDepth, setSecDepth] = useState(250); // mm
  const [secWidth, setSecWidth] = useState(120); // mm

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Mohr's Circle analytical calculations
  const centerC = (sigmaX + sigmaY) / 2;
  const radiusR = Math.hypot((sigmaX - sigmaY) / 2, tauXY);
  const sigma1 = centerC + radiusR;
  const sigma2 = centerC - radiusR;
  const tauMax = radiusR;
  const thetaP1 = (0.5 * Math.atan2(2 * tauXY, sigmaX - sigmaY) * 180) / Math.PI;
  const rad2 = (2 * planeDeg * Math.PI) / 180;
  const sigmaN = centerC + ((sigmaX - sigmaY) / 2) * Math.cos(rad2) + tauXY * Math.sin(rad2);
  const tauN = -((sigmaX - sigmaY) / 2) * Math.sin(rad2) + tauXY * Math.cos(rad2);

  // Beam Bending analytical calculations
  const maxSF =
    beamType === 'ssb-point'
      ? loadW / 2
      : beamType === 'ssb-udl'
        ? (loadW * spanL) / 2
        : loadW;
  const maxBM =
    beamType === 'ssb-point'
      ? (loadW * spanL) / 4
      : beamType === 'ssb-udl'
        ? (loadW * spanL * spanL) / 8
        : loadW * spanL; // kN·m
  const sectionModZ = (secWidth * secDepth * secDepth) / 6; // mm^3
  const maxBendingStressMPa = (maxBM * 1e6) / Math.max(1, sectionModZ); // N·mm / mm^3 = MPa
  const maxShearStressMPa = (1.5 * maxSF * 1e3) / Math.max(1, secWidth * secDepth);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth || 720;
    const height = 400;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pal = getCanvasPalette(theme);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);
    drawGrid(ctx, width, height, pal, 32);

    if (mode === 'mohr') {
      // Draw Mohr's Circle
      const cx0 = width * 0.48;
      const cy0 = height * 0.52;
      const maxExtent = Math.max(Math.abs(sigma1), Math.abs(sigma2), tauMax, 60) * 1.25;
      const scale = Math.min(width * 0.36, height * 0.38) / maxExtent;

      // Axes
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(36, cy0);
      ctx.lineTo(width - 30, cy0);
      ctx.moveTo(cx0, 28);
      ctx.lineTo(cx0, height - 28);
      ctx.stroke();

      ctx.fillStyle = pal.ink;
      ctx.font = '700 12px "IBM Plex Mono", monospace';
      ctx.fillText('+σ (MPa)', width - 92, cy0 - 10);
      ctx.fillText('+τ (MPa)', cx0 + 10, 42);

      // Mohr's Circle
      const cPx = cx0 + centerC * scale;
      const rPx = Math.max(4, radiusR * scale);
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cPx, cy0, rPx, 0, Math.PI * 2);
      ctx.stroke();

      // Diameter connecting X(sigmaX, tauXY) and Y(sigmaY, -tauXY)
      const xPx = cx0 + sigmaX * scale;
      const xPy = cy0 - tauXY * scale;
      const yPx = cx0 + sigmaY * scale;
      const yPy = cy0 + tauXY * scale;

      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(xPx, xPy);
      ctx.lineTo(yPx, yPy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Rotated plane point P(sigmaN, tauN)
      const nPx = cx0 + sigmaN * scale;
      const nPy = cy0 - tauN * scale;
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cPx, cy0);
      ctx.lineTo(nPx, nPy);
      ctx.stroke();

      // Key points
      const drawDot = (x: number, y: number, label: string, filled = true, dy = -10) => {
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        if (filled) {
          ctx.fillStyle = pal.ink;
          ctx.fill();
        } else {
          ctx.fillStyle = pal.bg;
          ctx.fill();
          ctx.strokeStyle = pal.ink;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.fillStyle = pal.ink;
        ctx.font = '700 11px "IBM Plex Mono", monospace';
        ctx.fillText(label, x + 8, y + dy);
      };

      drawDot(cPx, cy0, `C(${centerC.toFixed(0)})`, false, 16);
      drawDot(cx0 + sigma1 * scale, cy0, `σ1=${sigma1.toFixed(1)}`, true, -12);
      drawDot(cx0 + sigma2 * scale, cy0, `σ2=${sigma2.toFixed(1)}`, true, 16);
      drawDot(cPx, cy0 - rPx, `τmax=${tauMax.toFixed(1)}`, false, -8);
      drawDot(xPx, xPy, `X(${sigmaX},${tauXY})`, true, -8);
      drawDot(nPx, nPy, `θ=${planeDeg}°`, true, 14);
    } else {
      // Draw Beam + SFD + BMD stacked schematic
      const left = 70;
      const right = width - 50;
      const spanPx = right - left;

      // 1) Beam Schematic
      const beamY = 82;
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(left, beamY);
      ctx.lineTo(right, beamY);
      ctx.stroke();

      // Supports
      ctx.lineWidth = 2;
      if (beamType === 'cantilever-tip') {
        ctx.fillStyle = pal.ink;
        ctx.fillRect(left - 10, beamY - 24, 10, 48);
        // Load arrow at tip
        ctx.beginPath();
        ctx.moveTo(right, beamY - 46);
        ctx.lineTo(right, beamY - 6);
        ctx.stroke();
        ctx.fillText(`P = ${loadW} kN`, right - 54, beamY - 50);
      } else {
        // Pinned left + Roller right
        ctx.beginPath();
        ctx.moveTo(left, beamY + 3);
        ctx.lineTo(left - 12, beamY + 22);
        ctx.lineTo(left + 12, beamY + 22);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(right, beamY + 13, 9, 0, Math.PI * 2);
        ctx.stroke();

        if (beamType === 'ssb-point') {
          const midX = (left + right) / 2;
          ctx.beginPath();
          ctx.moveTo(midX, beamY - 46);
          ctx.lineTo(midX, beamY - 6);
          ctx.stroke();
          ctx.fillStyle = pal.ink;
          ctx.font = '700 11px "IBM Plex Mono", monospace';
          ctx.fillText(`W = ${loadW} kN (Mid)`, midX - 52, beamY - 50);
        } else {
          // UDL arrows
          for (let i = 0; i <= 8; i++) {
            const x = left + (spanPx * i) / 8;
            ctx.beginPath();
            ctx.moveTo(x, beamY - 32);
            ctx.lineTo(x, beamY - 6);
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.moveTo(left, beamY - 32);
          ctx.lineTo(right, beamY - 32);
          ctx.stroke();
          ctx.fillStyle = pal.ink;
          ctx.font = '700 11px "IBM Plex Mono", monospace';
          ctx.fillText(`w = ${loadW} kN/m (UDL)`, left + spanPx * 0.36, beamY - 40);
        }
      }

      // 2) SFD (y = 200)
      const sfdY = 200;
      const sfH = 44;
      ctx.strokeStyle = pal.inkMuted;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(left, sfdY);
      ctx.lineTo(right, sfdY);
      ctx.stroke();

      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (beamType === 'ssb-point') {
        const mid = (left + right) / 2;
        ctx.moveTo(left, sfdY);
        ctx.lineTo(left, sfdY - sfH);
        ctx.lineTo(mid, sfdY - sfH);
        ctx.lineTo(mid, sfdY + sfH);
        ctx.lineTo(right, sfdY + sfH);
        ctx.lineTo(right, sfdY);
      } else if (beamType === 'ssb-udl') {
        ctx.moveTo(left, sfdY);
        ctx.lineTo(left, sfdY - sfH);
        ctx.lineTo(right, sfdY + sfH);
        ctx.lineTo(right, sfdY);
      } else {
        ctx.moveTo(left, sfdY);
        ctx.lineTo(left, sfdY - sfH);
        ctx.lineTo(right, sfdY - sfH);
        ctx.lineTo(right, sfdY);
      }
      ctx.stroke();
      ctx.fillStyle = pal.ink;
      ctx.font = '700 11px "IBM Plex Mono", monospace';
      ctx.fillText(`SFD  |Vmax| = ${maxSF.toFixed(1)} kN`, left, sfdY - sfH - 8);

      // 3) BMD (y = 335)
      const bmdY = 335;
      const bmH = 54;
      ctx.strokeStyle = pal.inkMuted;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(left, bmdY);
      ctx.lineTo(right, bmdY);
      ctx.stroke();

      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (beamType === 'ssb-point') {
        const mid = (left + right) / 2;
        ctx.moveTo(left, bmdY);
        ctx.lineTo(mid, bmdY - bmH);
        ctx.lineTo(right, bmdY);
      } else if (beamType === 'ssb-udl') {
        ctx.moveTo(left, bmdY);
        for (let i = 0; i <= 40; i++) {
          const u = i / 40;
          const x = left + u * spanPx;
          const y = bmdY - bmH * 4 * u * (1 - u);
          ctx.lineTo(x, y);
        }
      } else {
        ctx.moveTo(left, bmdY);
        ctx.lineTo(left, bmdY + bmH * 0.75);
        ctx.lineTo(right, bmdY);
      }
      ctx.stroke();
      ctx.fillStyle = pal.ink;
      ctx.fillText(`BMD  |Mmax| = ${maxBM.toFixed(1)} kN·m · σb = ${maxBendingStressMPa.toFixed(1)} MPa`, left, bmdY - bmH - 8);
    }
  }, [
    theme,
    mode,
    sigmaX,
    sigmaY,
    tauXY,
    planeDeg,
    centerC,
    radiusR,
    sigma1,
    sigma2,
    tauMax,
    sigmaN,
    tauN,
    beamType,
    spanL,
    loadW,
    maxSF,
    maxBM,
    maxBendingStressMPa,
  ]);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border-2 border-black dark:border-white bg-white dark:bg-black p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b-2 border-black dark:border-white">
          <div>
            <h2 className="text-xl font-extrabold text-black dark:text-white">
              {language === 'hi'
                ? 'मोहर वृत्त और बीम बंकन प्रतिबल सैंडबॉक्स (SOM)'
                : "Mohr's Circle & Beam Bending Stress Sandbox (SOM)"}
            </h2>
            <p className="text-xs font-medium text-neutral-700 dark:text-neutral-300 mt-0.5">
              {language === 'hi'
                ? 'मुख्य प्रतिबल (σ₁, σ₂), अधिकतम कर्तन प्रतिबल (τ_max), तथा SFD/BMD लाइव गणना करें।'
                : 'Interactively plot 2D plane stress Mohr circle or inspect SFD, BMD, and bending/shear stress across beam sections.'}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg border-2 border-black dark:border-white">
            <button
              type="button"
              onClick={() => setMode('mohr')}
              className={`px-3 py-1.5 text-xs font-bold rounded-md cursor-pointer ${
                mode === 'mohr'
                  ? 'bg-black text-white dark:bg-white dark:text-black'
                  : 'text-black dark:text-white'
              }`}
            >
              {language === 'hi' ? 'मोहर वृत्त (2D Stress)' : "Mohr's Circle (2D Stress)"}
            </button>
            <button
              type="button"
              onClick={() => setMode('beam')}
              className={`px-3 py-1.5 text-xs font-bold rounded-md cursor-pointer ${
                mode === 'beam'
                  ? 'bg-black text-white dark:bg-white dark:text-black'
                  : 'text-black dark:text-white'
              }`}
            >
              {language === 'hi' ? 'बीम SFD / BMD व प्रतिबल' : 'Beam SFD / BMD & Stress'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 space-y-3">
            <canvas
              ref={canvasRef}
              className="w-full h-[400px] rounded-xl border-2 border-black dark:border-white block"
            />
            {mode === 'mohr' ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-lg border-2 border-black dark:border-white">
                  <div className="text-[11px] font-mono text-neutral-600 dark:text-neutral-400">σ₁ (Major)</div>
                  <div className="font-mono text-lg font-extrabold tabular-nums">{sigma1.toFixed(2)} MPa</div>
                </div>
                <div className="p-3 rounded-lg border-2 border-black dark:border-white">
                  <div className="text-[11px] font-mono text-neutral-600 dark:text-neutral-400">σ₂ (Minor)</div>
                  <div className="font-mono text-lg font-extrabold tabular-nums">{sigma2.toFixed(2)} MPa</div>
                </div>
                <div className="p-3 rounded-lg border-2 border-black dark:border-white">
                  <div className="text-[11px] font-mono text-neutral-600 dark:text-neutral-400">τ_max (Radius)</div>
                  <div className="font-mono text-lg font-extrabold tabular-nums">{tauMax.toFixed(2)} MPa</div>
                </div>
                <div className="p-3 rounded-lg border-2 border-black dark:border-white">
                  <div className="text-[11px] font-mono text-neutral-600 dark:text-neutral-400">Principal θp</div>
                  <div className="font-mono text-lg font-extrabold tabular-nums">{thetaP1.toFixed(1)}°</div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-lg border-2 border-black dark:border-white">
                  <div className="text-[11px] font-mono text-neutral-600 dark:text-neutral-400">Max Shear V</div>
                  <div className="font-mono text-lg font-extrabold tabular-nums">{maxSF.toFixed(1)} kN</div>
                </div>
                <div className="p-3 rounded-lg border-2 border-black dark:border-white">
                  <div className="text-[11px] font-mono text-neutral-600 dark:text-neutral-400">Max BM M</div>
                  <div className="font-mono text-lg font-extrabold tabular-nums">{maxBM.toFixed(1)} kN·m</div>
                </div>
                <div className="p-3 rounded-lg border-2 border-black dark:border-white">
                  <div className="text-[11px] font-mono text-neutral-600 dark:text-neutral-400">Bending σ_b</div>
                  <div className="font-mono text-lg font-extrabold tabular-nums">{maxBendingStressMPa.toFixed(1)} MPa</div>
                </div>
                <div className="p-3 rounded-lg border-2 border-black dark:border-white">
                  <div className="text-[11px] font-mono text-neutral-600 dark:text-neutral-400">Shear τ_max</div>
                  <div className="font-mono text-lg font-extrabold tabular-nums">{maxShearStressMPa.toFixed(2)} MPa</div>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 rounded-xl border-2 border-black dark:border-white p-4 space-y-4">
            {mode === 'mohr' ? (
              <>
                <div className="text-xs font-mono font-extrabold uppercase">2D Plane Stress Controls</div>
                <label className="block space-y-1">
                  <div className="flex justify-between text-xs font-mono font-bold">
                    <span>σx (Normal X)</span>
                    <span>{sigmaX} MPa</span>
                  </div>
                  <input
                    type="range"
                    min={-150}
                    max={200}
                    step={5}
                    value={sigmaX}
                    onChange={(e) => setSigmaX(Number(e.target.value))}
                    className="w-full"
                  />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between text-xs font-mono font-bold">
                    <span>σy (Normal Y)</span>
                    <span>{sigmaY} MPa</span>
                  </div>
                  <input
                    type="range"
                    min={-150}
                    max={200}
                    step={5}
                    value={sigmaY}
                    onChange={(e) => setSigmaY(Number(e.target.value))}
                    className="w-full"
                  />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between text-xs font-mono font-bold">
                    <span>τxy (Shear Stress)</span>
                    <span>{tauXY} MPa</span>
                  </div>
                  <input
                    type="range"
                    min={-120}
                    max={120}
                    step={5}
                    value={tauXY}
                    onChange={(e) => setTauXY(Number(e.target.value))}
                    className="w-full"
                  />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between text-xs font-mono font-bold">
                    <span>Oblique Plane θ</span>
                    <span>{planeDeg}° (2θ = {planeDeg * 2}°)</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={180}
                    step={5}
                    value={planeDeg}
                    onChange={(e) => setPlaneDeg(Number(e.target.value))}
                    className="w-full"
                  />
                </label>

                <div className="p-3 rounded-lg bg-black text-white dark:bg-white dark:text-black font-mono text-xs space-y-1">
                  <div>Plane θ={planeDeg}°: σₙ = {sigmaN.toFixed(1)} MPa</div>
                  <div>Shear on plane: τₙ = {tauN.toFixed(1)} MPa</div>
                  <div>Pure Shear Check: σx = -σy ⇒ C = 0</div>
                </div>
              </>
            ) : (
              <>
                <div className="text-xs font-mono font-extrabold uppercase">Beam & Section Controls</div>
                <div className="grid grid-cols-1 gap-1.5">
                  {(
                    [
                      { id: 'ssb-point', label: 'SSB + Mid Point Load (WL/4)' },
                      { id: 'ssb-udl', label: 'SSB + Full UDL (wL²/8)' },
                      { id: 'cantilever-tip', label: 'Cantilever + Tip Load (PL)' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setBeamType(opt.id)}
                      className={`px-3 py-2 text-xs font-bold rounded-lg border-2 text-left cursor-pointer ${
                        beamType === opt.id
                          ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                          : 'border-neutral-400 dark:border-neutral-600 text-black dark:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <label className="block space-y-1">
                  <div className="flex justify-between text-xs font-mono font-bold">
                    <span>Span L</span>
                    <span>{spanL} m</span>
                  </div>
                  <input type="range" min={2} max={12} step={0.5} value={spanL} onChange={(e) => setSpanL(Number(e.target.value))} className="w-full" />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between text-xs font-mono font-bold">
                    <span>Load W / w</span>
                    <span>{loadW} {beamType === 'ssb-udl' ? 'kN/m' : 'kN'}</span>
                  </div>
                  <input type="range" min={5} max={80} step={5} value={loadW} onChange={(e) => setLoadW(Number(e.target.value))} className="w-full" />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between text-xs font-mono font-bold">
                    <span>Rect. Depth d</span>
                    <span>{secDepth} mm</span>
                  </div>
                  <input type="range" min={100} max={450} step={10} value={secDepth} onChange={(e) => setSecDepth(Number(e.target.value))} className="w-full" />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between text-xs font-mono font-bold">
                    <span>Rect. Width b</span>
                    <span>{secWidth} mm</span>
                  </div>
                  <input type="range" min={60} max={250} step={10} value={secWidth} onChange={(e) => setSecWidth(Number(e.target.value))} className="w-full" />
                </label>
                <div className="p-3 rounded-lg bg-black text-white dark:bg-white dark:text-black font-mono text-xs space-y-1">
                  <div>Z = bd²/6 = {(sectionModZ / 1e3).toFixed(0)} × 10³ mm³</div>
                  <div>σ_b = M / Z · τ_max = 1.5 × (V / bd)</div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
