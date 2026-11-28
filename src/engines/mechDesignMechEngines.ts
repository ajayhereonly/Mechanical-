import { LiveSimTelemetry } from '../types/physics';
import {
  CanvasPalette,
  drawHatchRect,
  drawSpring,
  drawVectorArrow,
} from '../utils/canvasHelpers';
import type { SimRenderContext } from './builtinEngines';

function drawBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  p: CanvasPalette,
  inverted = false
) {
  ctx.save();
  ctx.font = '700 12px "IBM Plex Mono", monospace';
  const tw = ctx.measureText(text).width;
  const bw = tw + 14;
  const bh = 22;
  ctx.fillStyle = inverted ? p.ink : p.bg;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(x, y, bw, bh, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = inverted ? p.inkInvert : p.ink;
  ctx.fillText(text, x + 7, y + 15);
  ctx.restore();
}

export function stepAndRenderDesignMech(
  rc: SimRenderContext,
  p: CanvasPalette
): LiveSimTelemetry | null {
  switch (rc.simId) {
    case 'belt-drive-friction':
      return renderBeltDrive(rc, p);
    case 'truss-equilibrium':
      return renderTrussEquilibrium(rc, p);
    case 'flywheel-energy':
      return renderFlywheelEnergy(rc, p);
    case 'beam-sfd-bmd':
      return renderBeamSfdBmd(rc, p);
    case 'mohrs-circle':
      return renderMohrsCircle(rc, p);
    case 'shaft-torsion':
      return renderShaftTorsion(rc, p);
    case 'euler-buckling':
      return renderEulerBuckling(rc, p);
    case 'pressure-vessel':
      return renderPressureVessel(rc, p);
    case 'helical-spring':
      return renderHelicalSpring(rc, p);
    case 'journal-bearing':
      return renderJournalBearing(rc, p);
    default:
      return null;
  }
}

// 1. FLAT BELT DRIVE FRICTION & POWER
function renderBeltDrive(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, showVectors, state } = rc;
  const T2 = params.T2 ?? 300;
  const mu = params.mu ?? 0.3;
  const thetaDeg = params.theta ?? 180;
  const v = params.v ?? 16;

  const thetaRad = (thetaDeg * Math.PI) / 180;
  const ratio = Math.exp(mu * thetaRad);
  const T1 = T2 * ratio;
  const mBelt = 0.45; // kg/m
  const Tc = mBelt * v * v;
  const effT1 = Math.max(T2, T1 - Tc * 0.25);
  const powerKw = ((effT1 - T2) * v) / 1000;

  state.ang = (state.ang ?? 0) + (isPlaying ? dt * v * 0.35 : 0);

  const cx1 = w * 0.28;
  const cx2 = w * 0.72;
  const cy = h * 0.5;
  const r1 = Math.min(w, h) * 0.16;
  const r2 = Math.min(w, h) * 0.21;

  // Belt strands
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(cx1, cy - r1);
  ctx.lineTo(cx2, cy - r2);
  ctx.moveTo(cx1, cy + r1);
  ctx.lineTo(cx2, cy + r2);
  ctx.stroke();

  // Animated belt cleats
  for (let i = 0; i < 6; i++) {
    const u = ((state.ang * 0.15 + i / 6) % 1);
    const tx = cx1 + (cx2 - cx1) * u;
    const ty = cy - r1 - (r2 - r1) * u;
    ctx.fillStyle = p.ink;
    ctx.beginPath();
    ctx.arc(tx, ty, 4, 0, Math.PI * 2);
    ctx.fill();

    const bx = cx2 - (cx2 - cx1) * u;
    const by = cy + r2 - (r2 - r1) * u;
    ctx.beginPath();
    ctx.arc(bx, by, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Two Pulleys with rotating spokes
  const drawPulley = (cx: number, r: number, speedMult: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(state.ang * speedMult);
    ctx.fillStyle = p.bg;
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r, 0);
      ctx.stroke();
    }
    ctx.restore();
  };
  drawPulley(cx1, r1, 1.3);
  drawPulley(cx2, r2, 1.0);

  if (showVectors) {
    drawVectorArrow(ctx, w * 0.42, cy + r1 + 14, w * 0.58, cy + r1 + 14, p, `T₁=${T1.toFixed(0)} N (Tight)`, 'solid');
    drawVectorArrow(ctx, w * 0.58, cy - r2 - 14, w * 0.42, cy - r2 - 14, p, `T₂=${T2} N (Slack)`, 'dashed');
  }

  drawBadge(ctx, w * 0.06, 18, `T₁/T₂ = e^(μθ) = ${ratio.toFixed(2)}  |  T_c = ${Tc.toFixed(0)} N`, p, true);

  const graphPoints: { x: number; y: number }[] = [];
  for (let vv = 5; vv <= 35; vv += 1.5) {
    const tcV = mBelt * vv * vv;
    const pV = (Math.max(0, T1 - tcV * 0.35 - T2) * vv) / 1000;
    graphPoints.push({ x: vv, y: pV });
  }

  return {
    substitutedFormula: `T₁ = ${T2}×e^(${mu}×${thetaRad.toFixed(2)}) = ${T1.toFixed(0)} N  |  P = ${powerKw.toFixed(2)} kW`,
    readouts: [
      { symbol: 'T₁', label: { en: 'Tight Side Tension', hi: 'कसी भुजा तनाव' }, value: T1.toFixed(0), unit: 'N', accent: 'force' },
      { symbol: 'P', label: { en: 'Power Transmitted', hi: 'संचरित शक्ति' }, value: powerKw.toFixed(2), unit: 'kW', accent: 'energy' },
      { symbol: 'T₁/T₂', label: { en: 'Tension Ratio', hi: 'तनाव अनुपात' }, value: ratio.toFixed(2), unit: '', accent: 'momentum' },
      { symbol: 'T_c', label: { en: 'Centrifugal Tension', hi: 'अपकेंद्री तनाव' }, value: Tc.toFixed(0), unit: 'N', accent: 'velocity' },
    ],
    graphPoints,
    graphCurrentPoint: { x: v, y: powerKw },
  };
}

// 2. 2D PIN-JOINTED TRUSS EQUILIBRIUM
function renderTrussEquilibrium(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, showVectors } = rc;
  const W = params.W ?? 40;
  const thetaDeg = params.theta ?? 45;
  const L = params.L ?? 8;
  const theta = (thetaDeg * Math.PI) / 180;

  const Ra = W / 2;
  const Fc = W / (2 * Math.sin(theta)); // Compression in inclined rafters
  const Ft = W / (2 * Math.tan(theta)); // Tension in bottom tie

  const ax = w * 0.16;
  const bx = w * 0.84;
  const baseY = h * 0.74;
  const halfSpanPx = (bx - ax) / 2;
  const apexY = Math.max(h * 0.16, baseY - Math.tan(theta) * halfSpanPx * 0.72);
  const cx = w * 0.5;

  // Inclined members (thick double-feel compression bars)
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(ax, baseY);
  ctx.lineTo(cx, apexY);
  ctx.lineTo(bx, baseY);
  ctx.stroke();

  // Bottom tie member (dashed/thinner tension rod)
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ax, baseY);
  ctx.lineTo(bx, baseY);
  ctx.stroke();

  // Pin joints
  for (const [jx, jy, lbl] of [[ax, baseY, 'A (Pin)'], [bx, baseY, 'B (Roller)'], [cx, apexY, 'C']] as const) {
    ctx.fillStyle = p.bg;
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(jx, jy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawBadge(ctx, jx - 24, jy + 14, lbl, p);
  }

  if (showVectors) {
    drawVectorArrow(ctx, cx, Math.max(12, apexY - 68), cx, apexY - 10, p, `W=${W} kN`, 'solid');
    drawVectorArrow(ctx, ax, baseY + 58, ax, baseY + 12, p, `R_A=${Ra} kN`, 'double');
    drawVectorArrow(ctx, bx, baseY + 58, bx, baseY + 12, p, `R_B=${Ra} kN`, 'double');
  }

  drawBadge(ctx, w * 0.24, (apexY + baseY) / 2 - 14, `Comp ${Fc.toFixed(1)} kN`, p, true);
  drawBadge(ctx, cx - 58, baseY - 28, `Tension ${Ft.toFixed(1)} kN`, p);

  const graphPoints: { x: number; y: number }[] = [];
  for (let th = 20; th <= 70; th += 2) {
    graphPoints.push({ x: th, y: W / (2 * Math.sin((th * Math.PI) / 180)) });
  }

  return {
    substitutedFormula: `F_AC = ${W}/(2·sin${thetaDeg}°) = ${Fc.toFixed(1)} kN (C)  |  F_AB = ${Ft.toFixed(1)} kN (T)`,
    readouts: [
      { symbol: 'F_C', label: { en: 'Rafter Compression', hi: 'राफ्टर संपीड़न' }, value: Fc.toFixed(1), unit: 'kN', accent: 'force' },
      { symbol: 'F_T', label: { en: 'Bottom Tie Tension', hi: 'निचला टाई तनाव' }, value: Ft.toFixed(1), unit: 'kN', accent: 'velocity' },
      { symbol: 'R_A', label: { en: 'Support Reaction', hi: 'आलंब प्रतिक्रिया' }, value: Ra.toFixed(1), unit: 'kN', accent: 'momentum' },
    ],
    graphPoints,
    graphCurrentPoint: { x: thetaDeg, y: Fc },
  };
}

// 3. FLYWHEEL FLUCTUATION OF ENERGY
function renderFlywheelEnergy(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, state } = rc;
  const m = params.m ?? 120;
  const R = params.R ?? 0.5;
  const N = params.N ?? 400;
  const CsPct = params.Cs ?? 2;
  const Cs = CsPct / 100;

  const I = m * R * R;
  const omega = (2 * Math.PI * N) / 60;
  const Emean = (0.5 * I * omega * omega) / 1000; // kJ
  const dE = (I * omega * omega * Cs) / 1000; // kJ
  const vRim = omega * R;
  const hoopMPa = (7200 * vRim * vRim) / 1e6;

  state.ang = (state.ang ?? 0) + (isPlaying ? dt * (omega * 0.08) : 0);

  const cx = w * 0.34;
  const cy = h * 0.52;
  const rad = Math.min(w, h) * 0.3;

  // Heavy rimmed flywheel
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.ang);
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(0, 0, rad, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 5;
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(rad - 9, 0);
    ctx.stroke();
  }
  ctx.fillStyle = p.ink;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Right: Turning Moment Diagram (T-θ)
  const gx = w * 0.58;
  const gy = h * 0.24;
  const gw = w * 0.36;
  const gh = h * 0.52;
  const midY = gy + gh * 0.5;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(gx, gy);
  ctx.lineTo(gx, gy + gh);
  ctx.lineTo(gx + gw, gy + gh);
  ctx.stroke();

  // Mean torque line (dashed)
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(gx, midY);
  ctx.lineTo(gx + gw, midY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Cyclic torque wave
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  for (let i = 0; i <= 48; i++) {
    const u = i / 48;
    const tx = gx + u * gw;
    const ty = midY - Math.sin(u * Math.PI * 4) * (gh * 0.36);
    if (i === 0) ctx.moveTo(tx, ty);
    else ctx.lineTo(tx, ty);
  }
  ctx.stroke();

  const curU = ((state.ang / (Math.PI * 2)) % 1 + 1) % 1;
  ctx.fillStyle = p.ink;
  ctx.beginPath();
  ctx.arc(gx + curU * gw, midY - Math.sin(curU * Math.PI * 4) * (gh * 0.36), 5.5, 0, Math.PI * 2);
  ctx.fill();

  drawBadge(ctx, gx, gy - 26, `Turning Moment T–θ · ΔE = ${dE.toFixed(2)} kJ`, p, true);
  drawBadge(ctx, w * 0.06, 18, `I = ${I.toFixed(1)} kg·m² · σ_rim = ${hoopMPa.toFixed(1)} MPa`, p);

  const graphPoints: { x: number; y: number }[] = [];
  for (let nn = 100; nn <= 1200; nn += 50) {
    const om = (2 * Math.PI * nn) / 60;
    graphPoints.push({ x: nn, y: (I * om * om * Cs) / 1000 });
  }

  return {
    substitutedFormula: `ΔE = ${I.toFixed(1)} × ${omega.toFixed(1)}² × ${Cs.toFixed(3)} = ${dE.toFixed(2)} kJ`,
    readouts: [
      { symbol: 'ΔE', label: { en: 'Energy Fluctuation', hi: 'ऊर्जा उतार-चढ़ाव' }, value: dE.toFixed(2), unit: 'kJ', accent: 'energy' },
      { symbol: 'I', label: { en: 'Moment of Inertia', hi: 'जड़त्व आघूर्ण' }, value: I.toFixed(1), unit: 'kg·m²', accent: 'momentum' },
      { symbol: 'E', label: { en: 'Mean Kinetic Energy', hi: 'औसत गतिज ऊर्जा' }, value: Emean.toFixed(1), unit: 'kJ', accent: 'velocity' },
      { symbol: 'σ_rim', label: { en: 'Rim Hoop Stress', hi: 'रिम प्रतिबल' }, value: hoopMPa.toFixed(1), unit: 'MPa', accent: 'force' },
    ],
    graphPoints,
    graphCurrentPoint: { x: N, y: dE },
  };
}

// 4. SIMPLY SUPPORTED BEAM SFD & BMD + BENDING STRESS
function renderBeamSfdBmd(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, showVectors } = rc;
  const W = params.W ?? 40; // kN
  const L = params.L ?? 6; // m
  const pos = params.pos ?? 0.5;
  const d = params.d ?? 240; // mm
  const b = 120; // mm rectangular web equivalent

  const a = pos * L;
  const bSpan = L - a;
  const Ra = (W * bSpan) / L;
  const Rb = (W * a) / L;
  const Mmax = (W * a * bSpan) / L; // kN·m
  const Z = (b * d * d) / 6; // mm³
  const sigmaMax = (Mmax * 1e6) / Z; // MPa
  const I = (b * Math.pow(d, 3)) / 12; // mm⁴
  const E = 200000; // MPa
  const deltaMax = ((W * 1e3) * Math.pow(L * 1000, 3)) / (48 * E * I); // mm approx mid

  const bx0 = w * 0.1;
  const bx1 = w * 0.9;
  const bw = bx1 - bx0;
  const beamY = h * 0.25;
  const loadX = bx0 + pos * bw;

  // Deflected beam curve (subtle exaggerated)
  const sagPx = Math.min(22, deltaMax * 1.6);
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(bx0, beamY);
  ctx.quadraticCurveTo(loadX, beamY + sagPx * 1.4, bx1, beamY);
  ctx.stroke();

  // Pin & Roller Supports
  for (const sx of [bx0, bx1]) {
    ctx.beginPath();
    ctx.moveTo(sx, beamY + 4);
    ctx.lineTo(sx - 12, beamY + 22);
    ctx.lineTo(sx + 12, beamY + 22);
    ctx.closePath();
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  if (showVectors) {
    drawVectorArrow(ctx, loadX, Math.max(12, beamY - 58), loadX, beamY - 4, p, `W=${W} kN`, 'solid');
    drawVectorArrow(ctx, bx0, beamY + 52, bx0, beamY + 24, p, `R_A=${Ra.toFixed(1)}`, 'double');
    drawVectorArrow(ctx, bx1, beamY + 52, bx1, beamY + 24, p, `R_B=${Rb.toFixed(1)}`, 'double');
  }

  // SFD (Middle strip)
  const sfdY = h * 0.56;
  const sfdScale = (h * 0.12) / Math.max(10, W);
  ctx.strokeStyle = p.inkMuted;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(bx0, sfdY);
  ctx.lineTo(bx1, sfdY);
  ctx.stroke();

  drawHatchRect(ctx, bx0, sfdY - Ra * sfdScale, loadX - bx0, Ra * sfdScale, 'diagonal', p, 0);
  drawHatchRect(ctx, loadX, sfdY, bx1 - loadX, Rb * sfdScale, 'cross', p, 0);
  drawBadge(ctx, bx0, sfdY - 42, `SFD (+${Ra.toFixed(1)} / −${Rb.toFixed(1)} kN)`, p);

  // BMD (Bottom triangular tent)
  const bmdBaseY = h * 0.88;
  const bmdH = Math.min(h * 0.18, Mmax * 1.3 + 22);
  ctx.fillStyle = p.fillSoft;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(bx0, bmdBaseY);
  ctx.lineTo(loadX, bmdBaseY - bmdH);
  ctx.lineTo(bx1, bmdBaseY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  drawBadge(ctx, loadX - 58, bmdBaseY - bmdH - 26, `M_max = ${Mmax.toFixed(1)} kN·m`, p, true);

  const bmdPts: { x: number; y: number }[] = [];
  const sfdPts: { x: number; y: number }[] = [];
  for (let i = 0; i <= 30; i++) {
    const x = (L * i) / 30;
    const m = x <= a ? Ra * x : Ra * x - W * (x - a);
    const v = x <= a ? Ra : -Rb;
    bmdPts.push({ x, y: m });
    sfdPts.push({ x, y: v });
  }

  return {
    substitutedFormula: `M_max = ${Mmax.toFixed(1)} kN·m  |  σ_max = M/Z = ${sigmaMax.toFixed(1)} MPa`,
    readouts: [
      { symbol: 'M_max', label: { en: 'Max Bending Moment', hi: 'अधिकतम बंकन आघूर्ण' }, value: Mmax.toFixed(1), unit: 'kN·m', accent: 'energy' },
      { symbol: 'σ_max', label: { en: 'Max Bending Stress', hi: 'अधिकतम बंकन प्रतिबल' }, value: sigmaMax.toFixed(1), unit: 'MPa', accent: 'force' },
      { symbol: 'R_A', label: { en: 'Left Reaction', hi: 'बायाँ प्रतिक्रिया बल' }, value: Ra.toFixed(1), unit: 'kN', accent: 'velocity' },
      { symbol: 'δ', label: { en: 'Est. Deflection', hi: 'अनुमानित विक्षेपण' }, value: deltaMax.toFixed(2), unit: 'mm', accent: 'momentum' },
    ],
    graphPoints: bmdPts,
    graphSecondPoints: sfdPts,
    graphCurrentPoint: { x: a, y: Mmax },
    graphLegend: { primary: 'BMD M(x) kN·m', secondary: 'SFD V(x) kN' },
  };
}

// 5. MOHR'S CIRCLE & PRINCIPAL STRESSES
function renderMohrsCircle(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params } = rc;
  const sx = params.sx ?? 100;
  const sy = params.sy ?? 20;
  const txy = params.txy ?? 40;
  const thetaDeg = params.theta ?? 30;

  const avg = (sx + sy) / 2;
  const R = Math.hypot((sx - sy) / 2, txy);
  const s1 = avg + R;
  const s2 = avg - R;
  const twoTheta = (2 * thetaDeg * Math.PI) / 180;
  const sN = avg + ((sx - sy) / 2) * Math.cos(twoTheta) + txy * Math.sin(twoTheta);
  const tauN = -((sx - sy) / 2) * Math.sin(twoTheta) + txy * Math.cos(twoTheta);
  const vonMises = Math.sqrt(s1 * s1 - s1 * s2 + s2 * s2);

  // Left: Rotated 2D Stress Element Cube
  const ex = w * 0.2;
  const ey = h * 0.5;
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate((-thetaDeg * Math.PI) / 180);
  drawHatchRect(ctx, -36, -36, 72, 72, 'diagonal', p, 2);
  ctx.restore();
  drawBadge(ctx, ex - 44, ey + 56, `Plane θ = ${thetaDeg}°`, p);

  // Right: Mohr's Circle Coordinate Plane
  const cx = w * 0.64;
  const cy = h * 0.52;
  const maxExt = Math.max(120, Math.abs(s1), Math.abs(s2), R) * 1.18;
  const scale = (Math.min(w * 0.3, h * 0.38)) / maxExt;

  // Axes
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - maxExt * scale, cy);
  ctx.lineTo(cx + maxExt * scale, cy);
  ctx.moveTo(cx, cy - maxExt * scale * 0.9);
  ctx.lineTo(cx, cy + maxExt * scale * 0.9);
  ctx.stroke();

  // Circle
  const centerX = cx + avg * scale;
  const radPx = Math.max(2, R * scale);
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(centerX, cy, radPx, 0, Math.PI * 2);
  ctx.stroke();

  // Diameter for rotated plane (σ_n, τ_n)
  const ptX = cx + sN * scale;
  const ptY = cy - tauN * scale;
  ctx.setLineDash([5, 4]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(centerX, cy);
  ctx.lineTo(ptX, ptY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Points σ1, σ2 and active plane
  for (const [px, py, inv] of [[cx + s1 * scale, cy, true], [cx + s2 * scale, cy, false], [ptX, ptY, true]] as const) {
    ctx.fillStyle = inv ? p.ink : p.bg;
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(px, py, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  drawBadge(ctx, w * 0.05, 16, `σ₁ = ${s1.toFixed(1)} MPa  |  σ₂ = ${s2.toFixed(1)} MPa`, p, true);
  drawBadge(ctx, w * 0.05, 46, `τ_max = R = ${R.toFixed(1)} MPa  |  σ_v = ${vonMises.toFixed(1)} MPa`, p);

  const graphPoints: { x: number; y: number }[] = [];
  for (let deg = 0; deg <= 360; deg += 10) {
    const a = (deg * Math.PI) / 180;
    graphPoints.push({ x: avg + R * Math.cos(a), y: R * Math.sin(a) });
  }

  return {
    substitutedFormula: `σ₁ = ${s1.toFixed(1)} MPa  |  σ₂ = ${s2.toFixed(1)} MPa  |  τ_max = ${R.toFixed(1)} MPa`,
    readouts: [
      { symbol: 'σ₁', label: { en: 'Major Principal', hi: 'अधिकतम मुख्य प्रतिबल' }, value: s1.toFixed(1), unit: 'MPa', accent: 'force' },
      { symbol: 'σ₂', label: { en: 'Minor Principal', hi: 'न्यूनतम मुख्य प्रतिबल' }, value: s2.toFixed(1), unit: 'MPa', accent: 'velocity' },
      { symbol: 'τ_max', label: { en: 'Max In-Plane Shear', hi: 'अधिकतम कर्तन' }, value: R.toFixed(1), unit: 'MPa', accent: 'energy' },
      { symbol: 'σ_n', label: { en: `Plane (${thetaDeg}°) Stress`, hi: `${thetaDeg}° तल प्रतिबल` }, value: sN.toFixed(1), unit: 'MPa', accent: 'momentum' },
    ],
    graphPoints,
    graphCurrentPoint: { x: sN, y: tauN },
  };
}

// 6. TORSION OF CIRCULAR SHAFTS
function renderShaftTorsion(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, state } = rc;
  const P = params.P ?? 80; // kW
  const N = params.N ?? 500;
  const D = params.D ?? 64; // mm
  const kRatio = params.kRatio ?? 0;

  const T = (P * 1000 * 60) / (2 * Math.PI * N); // N·m
  const J = (Math.PI / 32) * Math.pow(D, 4) * (1 - Math.pow(kRatio, 4)); // mm⁴
  const tauMax = ((T * 1000) * (D / 2)) / J; // MPa
  const G = 80000; // MPa steel
  const thetaDeg = (((T * 1000) * 1000) / (G * J)) * (180 / Math.PI); // deg per meter
  const weightSavedPct = kRatio * kRatio * 100;

  state.ang = (state.ang ?? 0) + (isPlaying ? dt * (N / 180) : 0);

  // Left: Shaft with helical twist lines
  const sx0 = w * 0.12;
  const sx1 = w * 0.62;
  const cy = h * 0.52;
  const rPx = Math.max(22, Math.min(62, D * 0.55));

  // Fixed wall at left
  drawHatchRect(ctx, sx0 - 18, cy - rPx - 24, 18, (rPx + 24) * 2, 'diagonal', p, 0);
  // Shaft body
  ctx.fillStyle = p.bg;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 3;
  ctx.fillRect(sx0, cy - rPx, sx1 - sx0, rPx * 2);
  ctx.strokeRect(sx0, cy - rPx, sx1 - sx0, rPx * 2);

  // Twisted longitudinal generator lines
  const twistOffset = Math.min(rPx * 0.85, thetaDeg * 14);
  for (let i = -2; i <= 2; i++) {
    const yStart = cy + (i / 2.5) * rPx;
    const yEnd = cy + Math.sin(((i / 2.5) * 1.2) + Math.min(0.8, twistOffset / rPx)) * rPx;
    ctx.strokeStyle = i === 0 ? p.ink : p.inkMuted;
    ctx.lineWidth = i === 0 ? 2.6 : 1.4;
    ctx.beginPath();
    ctx.moveTo(sx0, yStart);
    ctx.lineTo(sx1, yEnd);
    ctx.stroke();
  }

  // Right: Cross-section showing solid vs hollow bore + linear shear stress distribution
  const rx = w * 0.8;
  ctx.fillStyle = p.fillSoft;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(rx, cy, rPx, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (kRatio > 0.02) {
    ctx.fillStyle = p.bg;
    ctx.beginPath();
    ctx.arc(rx, cy, rPx * kRatio, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Rotating torque marker on cross section
  const mx = rx + Math.cos(state.ang) * (rPx * 0.82);
  const my = cy + Math.sin(state.ang) * (rPx * 0.82);
  ctx.fillStyle = p.ink;
  ctx.beginPath();
  ctx.arc(mx, my, 5, 0, Math.PI * 2);
  ctx.fill();

  drawBadge(ctx, sx0, 18, `Torque T = ${T.toFixed(0)} N·m  |  τ_max = ${tauMax.toFixed(1)} MPa`, p, true);
  drawBadge(ctx, sx0, h - 38, kRatio > 0 ? `Hollow Shaft (d/D=${kRatio.toFixed(2)}): ${weightSavedPct.toFixed(0)}% lighter!` : 'Solid Circular Shaft (d/D = 0)', p);

  const graphPoints: { x: number; y: number }[] = [];
  for (let dd = 30; dd <= 140; dd += 5) {
    const jj = (Math.PI / 32) * Math.pow(dd, 4) * (1 - Math.pow(kRatio, 4));
    graphPoints.push({ x: dd, y: Math.min(350, ((T * 1000) * (dd / 2)) / jj) });
  }

  return {
    substitutedFormula: `T = ${T.toFixed(0)} N·m  |  τ_max = ${tauMax.toFixed(1)} MPa  |  θ/m = ${thetaDeg.toFixed(2)}°`,
    readouts: [
      { symbol: 'τ_max', label: { en: 'Max Shear Stress', hi: 'अधिकतम कर्तन प्रतिबल' }, value: tauMax.toFixed(1), unit: 'MPa', accent: 'force' },
      { symbol: 'T', label: { en: 'Shaft Torque', hi: 'शाफ्ट टॉर्क' }, value: T.toFixed(0), unit: 'N·m', accent: 'energy' },
      { symbol: 'θ', label: { en: 'Twist per Meter', hi: 'मरोड़ कोण/मीटर' }, value: thetaDeg.toFixed(2), unit: '°/m', accent: 'velocity' },
      { symbol: 'Wt↓', label: { en: 'Weight Saved', hi: 'वजन बचत' }, value: weightSavedPct.toFixed(0), unit: '%', accent: 'momentum' },
    ],
    graphPoints,
    graphCurrentPoint: { x: D, y: Math.min(350, tauMax) },
  };
}

// 7. EULER COLUMN BUCKLING
function renderEulerBuckling(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, showVectors, state } = rc;
  const L = params.L ?? 3.0; // m
  const d = params.d ?? 50; // mm
  const endCode = Math.round(params.endCode ?? 1);
  const E = params.E ?? 200; // GPa

  const endMeta: Record<number, { factor: number; label: string }> = {
    1: { factor: 1.0, label: 'Both Ends Pinned (L_e = L)' },
    2: { factor: 0.5, label: 'Both Ends Fixed (L_e = L/2)' },
    3: { factor: 2.0, label: 'Fixed-Free Cantilever (L_e = 2L)' },
    4: { factor: 0.707, label: 'Fixed-Pinned (L_e = L/√2)' },
  };
  const em = endMeta[endCode] ?? endMeta[1];
  const Le = L * em.factor; // m
  const I = (Math.PI * Math.pow(d / 1000, 4)) / 64; // m⁴
  const A = (Math.PI * Math.pow(d / 1000, 2)) / 4;
  const kMin = Math.sqrt(I / A);
  const lambda = Le / kMin;
  const Pcr = (Math.PI * Math.PI * (E * 1e9) * I) / (Le * Le) / 1000; // kN
  const sigmaCr = (Pcr * 1000) / (A * 1e6); // MPa

  state.t = (state.t ?? 0) + (isPlaying ? dt : 0);
  const sway = Math.sin(state.t * 2.4) * 38;

  const cx = w * 0.45;
  const topY = h * 0.2;
  const botY = h * 0.84;

  // Ground base
  drawHatchRect(ctx, cx - 56, botY, 112, 16, 'diagonal', p, 0);

  // Buckled mode shape curve
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = Math.max(4, d * 0.14);
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const u = i / 40; // 0 bottom to 1 top
    const y = botY - u * (botY - topY);
    let dx = 0;
    if (endCode === 1) dx = sway * Math.sin(Math.PI * u);
    else if (endCode === 2) dx = sway * 0.5 * (1 - Math.cos(2 * Math.PI * u));
    else if (endCode === 3) dx = sway * 1.2 * (1 - Math.cos((Math.PI * u) / 2));
    else dx = sway * 0.75 * (Math.sin(Math.PI * u) - 0.35 * Math.sin(2 * Math.PI * u));
    if (i === 0) ctx.moveTo(cx + dx, y);
    else ctx.lineTo(cx + dx, y);
  }
  ctx.stroke();

  if (showVectors) {
    const topDx = endCode === 3 ? sway * 1.2 : 0;
    drawVectorArrow(ctx, cx + topDx, topY - 52, cx + topDx, topY - 4, p, `P_cr=${Pcr.toFixed(0)} kN`, 'solid');
  }

  drawBadge(ctx, w * 0.05, 16, em.label, p, true);
  drawBadge(ctx, w * 0.05, 46, `Slenderness λ = L_e/k = ${lambda.toFixed(0)} · σ_cr = ${sigmaCr.toFixed(1)} MPa`, p);

  const graphPoints: { x: number; y: number }[] = [];
  for (let lam = 60; lam <= 320; lam += 12) {
    graphPoints.push({ x: lam, y: Math.min(600, (Math.PI * Math.PI * E * 1000) / (lam * lam)) });
  }

  return {
    substitutedFormula: `P_cr = π²EI / (${Le.toFixed(2)})² = ${Pcr.toFixed(1)} kN  |  λ = ${lambda.toFixed(0)}`,
    readouts: [
      { symbol: 'P_cr', label: { en: 'Critical Buckling Load', hi: 'क्रांतिक बकलिंग भार' }, value: Pcr.toFixed(1), unit: 'kN', accent: 'force' },
      { symbol: 'σ_cr', label: { en: 'Critical Stress', hi: 'क्रांतिक प्रतिबल' }, value: sigmaCr.toFixed(1), unit: 'MPa', accent: 'energy' },
      { symbol: 'L_e', label: { en: 'Effective Length', hi: 'प्रभावी लंबाई' }, value: Le.toFixed(2), unit: 'm', accent: 'velocity' },
      { symbol: 'λ', label: { en: 'Slenderness Ratio', hi: 'तनुता अनुपात' }, value: lambda.toFixed(0), unit: '', accent: 'momentum' },
    ],
    graphPoints,
    graphCurrentPoint: { x: Math.min(320, Math.max(60, lambda)), y: Math.min(600, sigmaCr) },
  };
}

// 8. THIN & THICK PRESSURE VESSELS
function renderPressureVessel(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, showVectors } = rc;
  const pr = params.p ?? 3; // MPa
  const d = params.d ?? 800; // mm
  const t = params.t ?? 16; // mm
  const nu = params.nu ?? 0.3;

  const isThick = d / t < 20;
  const ri = d / 2;
  const ro = ri + t;
  const k = ro / ri;
  const sigmaH = isThick ? pr * ((k * k + 1) / (k * k - 1)) : (pr * d) / (2 * t);
  const sigmaL = (pr * d) / (4 * t);
  const volStrain = ((pr * d) / (4 * t * 200000)) * (5 - 4 * nu) * 1e6; // microstrain

  const cx = w * 0.36;
  const cy = h * 0.52;
  const outerR = Math.min(w, h) * 0.3;
  const wallPx = Math.max(8, Math.min(outerR * 0.42, outerR * (t / ro) * 2.2));
  const innerR = outerR - wallPx;

  // Shell cross-section
  ctx.fillStyle = p.fillSoft;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = p.bg;
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Internal radial pressure arrows
  if (showVectors) {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      drawVectorArrow(
        ctx,
        cx + Math.cos(a) * (innerR * 0.35),
        cy + Math.sin(a) * (innerR * 0.35),
        cx + Math.cos(a) * (innerR - 4),
        cy + Math.sin(a) * (innerR - 4),
        p,
        i === 0 ? `p=${pr}MPa` : undefined,
        'solid',
        2.4
      );
    }
  }

  // Right: Stress Comparison Bars (Hoop vs Longitudinal)
  const bx = w * 0.68;
  const baseY = h * 0.8;
  const maxBarH = h * 0.48;
  const hH = Math.min(maxBarH, (sigmaH / Math.max(100, sigmaH * 1.1)) * maxBarH);
  const lH = Math.min(maxBarH, (sigmaL / Math.max(100, sigmaH * 1.1)) * maxBarH);
  drawHatchRect(ctx, bx, baseY - hH, 48, hH, 'solid', p, 3);
  drawHatchRect(ctx, bx + 72, baseY - lH, 48, lH, 'diagonal', p, 3);
  drawBadge(ctx, bx - 6, baseY + 8, `σ_h ${sigmaH.toFixed(0)}`, p, true);
  drawBadge(ctx, bx + 66, baseY + 8, `σ_l ${sigmaL.toFixed(0)}`, p);

  drawBadge(ctx, w * 0.05, 16, `${isThick ? 'THICK (Lamé)' : 'THIN SHELL'} · d/t = ${(d / t).toFixed(1)}`, p, true);

  const graphPoints: { x: number; y: number }[] = [];
  for (let tt = 5; tt <= 60; tt += 2.5) {
    graphPoints.push({ x: tt, y: Math.min(400, (pr * d) / (2 * tt)) });
  }

  return {
    substitutedFormula: `σ_h = ${sigmaH.toFixed(1)} MPa  |  σ_l = ${sigmaL.toFixed(1)} MPa  (σ_h ≈ 2σ_l)`,
    readouts: [
      { symbol: 'σ_h', label: { en: 'Hoop Stress (Max)', hi: 'हूप प्रतिबल' }, value: sigmaH.toFixed(1), unit: 'MPa', accent: 'force' },
      { symbol: 'σ_l', label: { en: 'Longitudinal Stress', hi: 'अनुदैर्ध्य प्रतिबल' }, value: sigmaL.toFixed(1), unit: 'MPa', accent: 'velocity' },
      { symbol: 'd/t', label: { en: 'Diameter/Thickness', hi: 'व्यास/मोटाई अनुपात' }, value: (d / t).toFixed(1), unit: '', accent: 'momentum' },
      { symbol: 'ε_v', label: { en: 'Volumetric Strain', hi: 'आयतन विकृति' }, value: volStrain.toFixed(0), unit: 'με', accent: 'energy' },
    ],
    graphPoints,
    graphCurrentPoint: { x: t, y: Math.min(400, sigmaH) },
  };
}

// 9. HELICAL COIL SPRING & WAHL FACTOR
function renderHelicalSpring(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, showVectors, state } = rc;
  const W = params.W ?? 800; // N
  const D = params.D ?? 60; // mm
  const d = params.d ?? 10; // mm
  const n = params.n ?? 8;
  const G = 80000; // MPa

  const C = D / d;
  const K = (4 * C - 1) / Math.max(0.5, 4 * C - 4) + 0.615 / C;
  const tau = K * ((8 * W * D) / (Math.PI * Math.pow(d, 3))); // MPa
  const delta = (8 * W * Math.pow(D, 3) * n) / (G * Math.pow(d, 4)); // mm
  const kStiff = W / Math.max(0.01, delta); // N/mm

  state.t = (state.t ?? 0) + (isPlaying ? dt : 0);
  const osc = Math.sin(state.t * 4) * Math.min(18, delta * 0.25);

  const cx = w * 0.42;
  const topY = h * 0.14;
  drawHatchRect(ctx, cx - 54, topY - 12, 108, 14, 'diagonal', p, 0);

  const baseLen = h * 0.42 + Math.min(h * 0.2, delta * 1.1) + osc;
  const coilAmp = Math.max(18, Math.min(46, D * 0.42));
  drawSpring(ctx, cx, topY + 2, cx, topY + baseLen, Math.min(14, n), coilAmp, p);

  // Hanging load mass block
  drawHatchRect(ctx, cx - 34, topY + baseLen, 68, 44, 'solid', p, 5);
  ctx.fillStyle = p.inkInvert;
  ctx.font = '700 13px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${W} N`, cx, topY + baseLen + 27);
  ctx.textAlign = 'left';

  if (showVectors) {
    drawVectorArrow(ctx, cx + 62, topY + baseLen + 22, cx + 62, topY + baseLen + 72, p, `δ=${delta.toFixed(1)}mm`, 'solid');
  }

  drawBadge(ctx, w * 0.64, h * 0.24, `Spring Index C = ${C.toFixed(1)}`, p, true);
  drawBadge(ctx, w * 0.64, h * 0.36, `Wahl Factor K = ${K.toFixed(3)}`, p);
  drawBadge(ctx, w * 0.64, h * 0.48, `Stiffness k = ${kStiff.toFixed(1)} N/mm`, p);

  const graphPoints: { x: number; y: number }[] = [];
  for (let cc = 3; cc <= 14; cc += 0.5) {
    const kc = (4 * cc - 1) / (4 * cc - 4) + 0.615 / cc;
    const tc = kc * ((8 * W * (cc * d)) / (Math.PI * Math.pow(d, 3)));
    graphPoints.push({ x: cc, y: tc });
  }

  return {
    substitutedFormula: `τ = ${K.toFixed(2)}×(8×${W}×${D})/(π×${d}³) = ${tau.toFixed(1)} MPa  |  δ = ${delta.toFixed(1)} mm`,
    readouts: [
      { symbol: 'τ', label: { en: 'Wahl Shear Stress', hi: 'वाह्ल कर्तन प्रतिबल' }, value: tau.toFixed(1), unit: 'MPa', accent: 'force' },
      { symbol: 'δ', label: { en: 'Deflection', hi: 'विक्षेपण' }, value: delta.toFixed(1), unit: 'mm', accent: 'velocity' },
      { symbol: 'k', label: { en: 'Spring Stiffness', hi: 'स्प्रिंग कठोरता' }, value: kStiff.toFixed(1), unit: 'N/mm', accent: 'energy' },
      { symbol: 'K', label: { en: 'Wahl Factor', hi: 'वाह्ल गुणांक' }, value: K.toFixed(3), unit: '', accent: 'momentum' },
    ],
    graphPoints,
    graphCurrentPoint: { x: Math.min(14, Math.max(3, C)), y: tau },
  };
}

// 10. HYDRODYNAMIC JOURNAL BEARING & STRIBECK CURVE
function renderJournalBearing(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, state } = rc;
  const N = params.N ?? 1200; // RPM
  const mu = (params.mu ?? 25) * 1e-3; // Pa·s
  const pMPa = params.p ?? 1.5; // MPa
  const rcRatio = params.rc ?? 1000;

  const Ns = N / 60;
  const pPa = pMPa * 1e6;
  const ZNp = (mu * Ns) / pPa; // dimensionless bearing char
  const S = rcRatio * rcRatio * ZNp;
  const fPetroff = 2 * Math.PI * Math.PI * ZNp * rcRatio;
  const regime = S < 0.04 ? 'BOUNDARY RISK' : S < 0.12 ? 'MIXED FILM' : 'HYDRODYNAMIC';

  state.ang = (state.ang ?? 0) + (isPlaying ? dt * (N / 220) : 0);

  const cx = w * 0.32;
  const cy = h * 0.54;
  const bushR = Math.min(w, h) * 0.28;
  const jourR = bushR * 0.78;
  const ecc = Math.max(3, Math.min(bushR - jourR - 3, (bushR - jourR) * Math.exp(-S * 5)));
  const jx = cx + ecc * 0.65;
  const jy = cy + ecc * 0.75;

  // Outer bearing bush
  ctx.fillStyle = p.fillSoft;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(cx, cy, bushR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner rotating journal shaft with eccentric oil wedge
  ctx.save();
  ctx.translate(jx, jy);
  ctx.rotate(state.ang);
  ctx.fillStyle = p.bg;
  ctx.beginPath();
  ctx.arc(0, 0, jourR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-jourR, 0);
  ctx.lineTo(jourR, 0);
  ctx.moveTo(0, -jourR);
  ctx.lineTo(0, jourR);
  ctx.stroke();
  ctx.restore();

  drawBadge(ctx, w * 0.05, 16, `Sommerfeld S = ${S.toFixed(3)} · ${regime}`, p, true);
  drawBadge(ctx, w * 0.6, h * 0.3, `Petroff f = ${fPetroff.toFixed(4)}`, p);
  drawBadge(ctx, w * 0.6, h * 0.44, `Oil Film Clearance r/c = ${rcRatio}`, p);

  const graphPoints: { x: number; y: number }[] = [];
  for (let s = 0.01; s <= 0.6; s += 0.025) {
    const stribeck = 0.0025 + 0.015 * s + 0.0012 / Math.pow(s, 1.2);
    graphPoints.push({ x: s, y: Math.min(0.12, stribeck) });
  }
  const curStribeck = Math.min(0.12, 0.0025 + 0.015 * S + 0.0012 / Math.pow(Math.max(0.01, S), 1.2));

  return {
    substitutedFormula: `S = ${S.toFixed(3)}  |  f_Petroff = ${fPetroff.toFixed(4)}  (${regime})`,
    readouts: [
      { symbol: 'S', label: { en: 'Sommerfeld Number', hi: 'सोमरफेल्ड संख्या' }, value: S.toFixed(3), unit: '', accent: 'energy' },
      { symbol: 'f', label: { en: 'Friction Coeff', hi: 'घर्षण गुणांक' }, value: fPetroff.toFixed(4), unit: '', accent: 'force' },
      { symbol: 'Reg', label: { en: 'Lubrication Mode', hi: 'स्नेहन अवस्था' }, value: regime.split(' ')[0], unit: '', accent: 'momentum' },
    ],
    graphPoints,
    graphCurrentPoint: { x: Math.min(0.6, S), y: curStribeck },
  };
}
