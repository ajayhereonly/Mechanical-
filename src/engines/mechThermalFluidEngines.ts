import { LiveSimTelemetry } from '../types/physics';
import {
  CanvasPalette,
  drawHatchRect,
  drawLegendPill,
  drawVectorArrow,
} from '../utils/canvasHelpers';
import { formatPhysicsNumber } from '../utils/mathParser';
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

export function stepAndRenderThermalFluid(
  rc: SimRenderContext,
  p: CanvasPalette
): LiveSimTelemetry | null {
  switch (rc.simId) {
    case 'polytropic-pv':
      return renderPolytropicPV(rc, p);
    case 'carnot-cycle':
      return renderCarnotCycle(rc, p);
    case 'rankine-cycle':
      return renderRankineCycle(rc, p);
    case 'venturi-bernoulli':
      return renderVenturiBernoulli(rc, p);
    case 'pipe-darcy-friction':
      return renderPipeDarcy(rc, p);
    case 'reynolds-boundary':
      return renderReynoldsBoundary(rc, p);
    case 'pelton-turbine':
      return renderPeltonTurbine(rc, p);
    case 'centrifugal-pump':
      return renderCentrifugalPump(rc, p);
    case 'francis-reaction':
      return renderFrancisReaction(rc, p);
    case 'composite-conduction':
      return renderCompositeConduction(rc, p);
    case 'heat-exchanger-lmtd':
      return renderHeatExchangerLMTD(rc, p);
    case 'radiation-stefan':
      return renderRadiationStefan(rc, p);
    default:
      return null;
  }
}

// 1. POLYTROPIC P-V PISTON PROCESS
function renderPolytropicPV(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, showVectors, state } = rc;
  const P1 = params.P1 ?? 8; // bar
  const V1 = params.V1 ?? 0.1; // m³
  const r = params.r ?? 3.5;
  const n = params.n ?? 1.3;
  const V2 = V1 * r;
  const P2 = P1 * Math.pow(V1 / V2, n);
  const gamma = 1.4;

  // Work in kJ (1 bar * 1 m³ = 100 kJ)
  const W =
    Math.abs(n - 1) < 0.02
      ? P1 * 100 * V1 * Math.log(r)
      : (P1 * 100 * V1 - P2 * 100 * V2) / (n - 1);
  const Q = W * ((gamma - n) / (gamma - 1));
  const dU = Q - W;

  state.phase = (state.phase ?? 0) + (isPlaying ? dt * 0.45 : 0);
  const uCycle = 0.5 - 0.5 * Math.cos(state.phase * Math.PI * 2);
  const curV = V1 + (V2 - V1) * uCycle;
  const curP = P1 * Math.pow(V1 / curV, n);

  // Left: Piston-Cylinder Assembly
  const cylX = w * 0.08;
  const cylY = h * 0.22;
  const cylW = w * 0.34;
  const cylH = h * 0.56;

  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cylX, cylY);
  ctx.lineTo(cylX + cylW, cylY);
  ctx.moveTo(cylX, cylY);
  ctx.lineTo(cylX, cylY + cylH);
  ctx.lineTo(cylX + cylW, cylY + cylH);
  ctx.stroke();

  const pistonX = cylX + cylW * (0.22 + 0.65 * uCycle);
  // Gas chamber shading + molecular dots
  ctx.fillStyle = p.fillSoft;
  ctx.fillRect(cylX + 3, cylY + 3, pistonX - cylX - 6, cylH - 6);

  // Molecules bouncing inside gas chamber
  const gasW = Math.max(20, pistonX - cylX - 18);
  for (let i = 0; i < 18; i++) {
    const px = cylX + 10 + ((Math.sin(state.phase * 14 + i * 3.1) * 0.5 + 0.5) * gasW);
    const py = cylY + 14 + ((Math.cos(state.phase * 11 + i * 2.3) * 0.5 + 0.5) * (cylH - 28));
    ctx.fillStyle = p.ink;
    ctx.beginPath();
    ctx.arc(px, py, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Piston head + rod
  drawHatchRect(ctx, pistonX, cylY + 3, 20, cylH - 6, 'diagonal', p, 2);
  ctx.fillStyle = p.ink;
  ctx.fillRect(pistonX + 20, cylY + cylH / 2 - 5, cylX + cylW - pistonX + 24, 10);

  if (showVectors) {
    const fLen = Math.min(85, Math.max(26, curP * 5));
    drawVectorArrow(ctx, pistonX + 10, cylY + cylH / 2, pistonX + 10 + fLen, cylY + cylH / 2, p, `P=${curP.toFixed(1)} bar`, 'solid');
  }
  drawBadge(ctx, cylX, cylY - 30, `V = ${curV.toFixed(3)} m³`, p);
  drawBadge(ctx, cylX, cylY + cylH + 10, n < 0.05 ? 'ISOBARIC (n=0)' : Math.abs(n - 1) < 0.05 ? 'ISOTHERMAL (n=1)' : Math.abs(n - 1.4) < 0.05 ? 'ADIABATIC (n=1.4)' : `POLYTROPIC n=${n.toFixed(2)}`, p, true);

  // Right: Live P-V Diagram
  const gx = w * 0.54;
  const gy = h * 0.16;
  const gw = w * 0.39;
  const gh = h * 0.68;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(gx, gy);
  ctx.lineTo(gx, gy + gh);
  ctx.lineTo(gx + gw, gy + gh);
  ctx.stroke();

  const maxP = Math.max(P1 * 1.15, 10);
  const maxV = V2 * 1.15;
  const mapX = (v: number) => gx + (v / maxV) * gw;
  const mapY = (pr: number) => gy + gh - (pr / maxP) * gh;

  // Shaded boundary work area under curve
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(mapX(V1), gy + gh);
  for (let i = 0; i <= 40; i++) {
    const vv = V1 + ((V2 - V1) * i) / 40;
    const pp = P1 * Math.pow(V1 / vv, n);
    ctx.lineTo(mapX(vv), mapY(pp));
  }
  ctx.lineTo(mapX(V2), gy + gh);
  ctx.closePath();
  ctx.fillStyle = p.fillSoft;
  ctx.fill();
  ctx.restore();

  // Curve stroke
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  const graphPoints: { x: number; y: number }[] = [];
  for (let i = 0; i <= 40; i++) {
    const vv = V1 + ((V2 - V1) * i) / 40;
    const pp = P1 * Math.pow(V1 / vv, n);
    graphPoints.push({ x: vv, y: pp });
    if (i === 0) ctx.moveTo(mapX(vv), mapY(pp));
    else ctx.lineTo(mapX(vv), mapY(pp));
  }
  ctx.stroke();

  // Current point marker
  ctx.fillStyle = p.ink;
  ctx.beginPath();
  ctx.arc(mapX(curV), mapY(curP), 6.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = p.ink;
  ctx.font = '700 12px "IBM Plex Mono", monospace';
  ctx.fillText('P (bar)', gx + 8, gy + 14);
  ctx.fillText('V (m³)', gx + gw - 48, gy + gh + 18);
  ctx.fillText(`Work Area = ${W.toFixed(1)} kJ`, gx + gw * 0.28, gy + gh - 14);

  return {
    substitutedFormula: `W = ${W.toFixed(1)} kJ  |  P₂ = ${P2.toFixed(2)} bar  |  Q = ${Q.toFixed(1)} kJ`,
    readouts: [
      { symbol: 'W', label: { en: 'Expansion Work', hi: 'प्रसार कार्य' }, value: formatPhysicsNumber(W), unit: 'kJ', accent: 'energy' },
      { symbol: 'P₂', label: { en: 'Final Pressure', hi: 'अंतिम दाब' }, value: P2.toFixed(2), unit: 'bar', accent: 'force' },
      { symbol: 'Q', label: { en: 'Heat Transfer', hi: 'ऊष्मा अंतरण' }, value: formatPhysicsNumber(Q), unit: 'kJ', accent: 'velocity' },
      { symbol: 'ΔU', label: { en: 'Internal Energy', hi: 'आंतरिक ऊर्जा' }, value: formatPhysicsNumber(dU), unit: 'kJ', accent: 'momentum' },
    ],
    graphPoints,
    graphCurrentPoint: { x: curV, y: curP },
  };
}

// 2. CARNOT HEAT ENGINE & T-s RECTANGLE
function renderCarnotCycle(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, showVectors, state } = rc;
  const Th = params.Th ?? 900;
  const Tl = Math.min(Th - 50, params.Tl ?? 300);
  const Qh = params.Qh ?? 600;
  const eta = (1 - Tl / Th) * 100;
  const Wnet = Qh * (1 - Tl / Th);
  const Ql = Qh - Wnet;
  const copR = Tl / Math.max(1, Th - Tl);
  const dS = Qh / Th;

  state.t = (state.t ?? 0) + (isPlaying ? dt : 0);

  // Left: Reservoir schematic (Source -> Engine -> Sink + Work out)
  const ex = w * 0.24;
  const ey = h * 0.5;
  drawHatchRect(ctx, ex - 76, h * 0.1, 152, 46, 'solid', p, 6);
  ctx.fillStyle = p.inkInvert;
  ctx.font = '700 13px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`HOT SOURCE ${Th} K`, ex, h * 0.1 + 28);

  drawHatchRect(ctx, ex - 76, h * 0.8, 152, 46, 'diagonal', p, 6);
  ctx.fillStyle = p.ink;
  ctx.fillText(`COLD SINK ${Tl} K`, ex, h * 0.8 + 28);

  // Engine circle with rotating rotor
  ctx.beginPath();
  ctx.arc(ex, ey, 44, 0, Math.PI * 2);
  ctx.fillStyle = p.bg;
  ctx.fill();
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = p.ink;
  ctx.stroke();

  const ang = state.t * (1.2 + (eta / 100) * 3.5);
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(ang);
  ctx.lineWidth = 2.6;
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(28, 0);
    ctx.stroke();
  }
  ctx.restore();
  ctx.textAlign = 'left';

  if (showVectors) {
    drawVectorArrow(ctx, ex, h * 0.1 + 48, ex, ey - 48, p, `Q_H=${Qh} kJ`, 'solid');
    drawVectorArrow(ctx, ex, ey + 48, ex, h * 0.8 - 4, p, `Q_L=${Ql.toFixed(0)} kJ`, 'dashed');
    drawVectorArrow(ctx, ex + 46, ey, ex + 135, ey, p, `W=${Wnet.toFixed(0)} kJ`, 'double');
  }

  // Right: T-s Carnot Rectangle
  const gx = w * 0.56;
  const gy = h * 0.15;
  const gw = w * 0.36;
  const gh = h * 0.68;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(gx, gy);
  ctx.lineTo(gx, gy + gh);
  ctx.lineTo(gx + gw, gy + gh);
  ctx.stroke();

  const yH = gy + gh - (Th / 1500) * gh;
  const yL = gy + gh - (Tl / 1500) * gh;
  const x1 = gx + gw * 0.2;
  const x2 = gx + gw * Math.min(0.88, 0.2 + dS * 0.45);

  drawHatchRect(ctx, x1, yH, x2 - x1, yL - yH, 'diagonal', p, 0);
  // Moving cycle bead around rectangle
  const cyclePos = (state.t * 0.6) % 4;
  let bx = x1;
  let by = yH;
  if (cyclePos < 1) { bx = x1 + (x2 - x1) * cyclePos; by = yH; }
  else if (cyclePos < 2) { bx = x2; by = yH + (yL - yH) * (cyclePos - 1); }
  else if (cyclePos < 3) { bx = x2 - (x2 - x1) * (cyclePos - 2); by = yL; }
  else { bx = x1; by = yL - (yL - yH) * (cyclePos - 3); }

  ctx.fillStyle = p.ink;
  ctx.beginPath();
  ctx.arc(bx, by, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '700 12px "IBM Plex Mono", monospace';
  ctx.fillText('T (K)', gx + 8, gy + 14);
  ctx.fillText('Entropy s', gx + gw - 70, gy + gh + 18);
  drawBadge(ctx, x1 + 6, (yH + yL) / 2 - 11, `η = ${eta.toFixed(1)}%`, p, true);

  const graphPoints: { x: number; y: number }[] = [];
  for (let T = Math.max(Tl + 50, 450); T <= 1400; T += 30) {
    graphPoints.push({ x: T, y: (1 - Tl / T) * 100 });
  }

  return {
    substitutedFormula: `η = 1 − (${Tl} / ${Th}) = ${eta.toFixed(1)}%  |  W_net = ${Wnet.toFixed(1)} kJ`,
    readouts: [
      { symbol: 'η', label: { en: 'Carnot Efficiency', hi: 'कार्नोट दक्षता' }, value: eta.toFixed(1), unit: '%', accent: 'energy' },
      { symbol: 'W_net', label: { en: 'Net Work Output', hi: 'शुद्ध कार्य' }, value: Wnet.toFixed(1), unit: 'kJ', accent: 'force' },
      { symbol: 'Q_L', label: { en: 'Heat Rejected', hi: 'अस्वीकृत ऊष्मा' }, value: Ql.toFixed(1), unit: 'kJ', accent: 'velocity' },
      { symbol: 'COP_R', label: { en: 'Reverse Fridge COP', hi: 'फ्रिज COP' }, value: copR.toFixed(2), unit: '', accent: 'momentum' },
    ],
    graphPoints,
    graphCurrentPoint: { x: Th, y: eta },
  };
}

// 3. RANKINE STEAM POWER PLANT CYCLE
function renderRankineCycle(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, state } = rc;
  const Pb = params.Pb ?? 60; // bar
  const Tmax = params.Tmax ?? 500; // °C
  const Pc = params.Pc ?? 0.1; // bar

  // Realistic empirical Rankine cycle thermodynamics
  const TsatC = 45.8 + Math.log(Pc / 0.1) * 26;
  const TmeanAdd = 200 + Math.log(Pb) * 32 + (Tmax - 350) * 0.35;
  const etaR = Math.min(48, Math.max(18, (1 - (TsatC + 273) / (TmeanAdd + 273)) * 88));
  const Wt = 920 + (Tmax - 350) * 1.35 + Math.log(Pb / Pc) * 48;
  const Wp = 0.00101 * (Pb - Pc) * 100; // kJ/kg
  const Wnet = Wt - Wp;
  const Qin = Wnet / (etaR / 100);
  const ssc = 3600 / Math.max(100, Wnet);
  const x4 = Math.min(0.99, Math.max(0.76, 0.84 + (Tmax - 420) * 0.0007 - (Pb - 60) * 0.0008));

  state.t = (state.t ?? 0) + (isPlaying ? dt : 0);

  // Draw 4-component steam loop schematic on left
  const lx = w * 0.07;
  const ly = h * 0.18;
  const lw = w * 0.42;
  const lh = h * 0.62;

  // Piping loop
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2.8;
  ctx.strokeRect(lx + 40, ly + 25, lw - 80, lh - 50);

  // Moving steam/water particles along loop
  const perim = 2 * (lw - 80 + lh - 50);
  for (let i = 0; i < 12; i++) {
    const d = ((state.t * 85 + (i * perim) / 12) % perim);
    let px = lx + 40;
    let py = ly + 25;
    const topL = lw - 80;
    const sideL = lh - 50;
    if (d < topL) { px += d; }
    else if (d < topL + sideL) { px += topL; py += d - topL; }
    else if (d < 2 * topL + sideL) { px += topL - (d - topL - sideL); py += sideL; }
    else { py += sideL - (d - 2 * topL - sideL); }
    ctx.fillStyle = p.ink;
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Boiler (Left)
  drawHatchRect(ctx, lx + 8, ly + lh * 0.28, 66, lh * 0.44, 'diagonal', p, 6);
  drawBadge(ctx, lx + 4, ly + lh * 0.44, 'BOILER', p, true);

  // Turbine (Right trapezoid)
  const tx = lx + lw - 70;
  const ty = ly + lh * 0.25;
  ctx.fillStyle = p.ink;
  ctx.beginPath();
  ctx.moveTo(tx, ty + 14);
  ctx.lineTo(tx + 58, ty);
  ctx.lineTo(tx + 58, ty + lh * 0.5);
  ctx.lineTo(tx, ty + lh * 0.5 - 14);
  ctx.closePath();
  ctx.fill();
  drawBadge(ctx, tx - 6, ty + lh * 0.21, 'TURB', p);

  // Condenser (Bottom)
  drawHatchRect(ctx, lx + lw * 0.34, ly + lh - 46, lw * 0.32, 36, 'hollow', p, 6);
  drawBadge(ctx, lx + lw * 0.36, ly + lh - 38, 'CONDENSER', p);

  // Pump (Bottom-left)
  ctx.fillStyle = p.bg;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(lx + 40, ly + lh - 25, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = p.ink;
  ctx.font = '700 11px "IBM Plex Mono", monospace';
  ctx.fillText('P', lx + 36, ly + lh - 21);

  // Right: Vapor Dome + Rankine T-s Loop
  const gx = w * 0.56;
  const gy = h * 0.16;
  const gw = w * 0.38;
  const gh = h * 0.68;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(gx, gy);
  ctx.lineTo(gx, gy + gh);
  ctx.lineTo(gx + gw, gy + gh);
  ctx.stroke();

  // Saturation Vapor Dome
  ctx.strokeStyle = p.inkMuted;
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(gx + gw * 0.12, gy + gh * 0.92);
  ctx.quadraticCurveTo(gx + gw * 0.45, gy + gh * 0.12, gx + gw * 0.85, gy + gh * 0.92);
  ctx.stroke();
  ctx.setLineDash([]);

  // Rankine 1-2-3-4 T-s trace
  const yC = gy + gh * (0.86 - Pc * 0.18);
  const yB = gy + gh * (0.58 - (Pb / 120) * 0.24);
  const y3 = gy + gh * (0.38 - ((Tmax - 350) / 250) * 0.25);
  const s1 = gx + gw * 0.2;
  const s3 = gx + gw * (0.62 + (Tmax - 350) / 1400);

  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(s1, yC); // 1 -> 2 pump
  ctx.lineTo(s1 + 4, yC - 6);
  ctx.lineTo(gx + gw * 0.32, yB); // saturated liquid
  ctx.lineTo(gx + gw * 0.56, yB); // evaporation
  ctx.lineTo(s3, y3); // 3 superheat
  ctx.lineTo(s3, yC); // 4 expansion
  ctx.closePath();
  ctx.stroke();

  drawBadge(ctx, gx + gw * 0.36, yC - 26, `x₄ = ${x4.toFixed(2)}`, p, true);
  ctx.fillStyle = p.ink;
  ctx.font = '700 12px "IBM Plex Mono", monospace';
  ctx.fillText('T-s Dome', gx + 10, gy + 14);
  ctx.fillText('Entropy s', gx + gw - 68, gy + gh + 18);

  const graphPoints: { x: number; y: number }[] = [];
  for (let pb = 10; pb <= 120; pb += 5) {
    const tm = 200 + Math.log(pb) * 32 + (Tmax - 350) * 0.35;
    const eVal = Math.min(48, Math.max(18, (1 - (TsatC + 273) / (tm + 273)) * 88));
    graphPoints.push({ x: pb, y: eVal });
  }

  return {
    substitutedFormula: `η_R = ${etaR.toFixed(1)}%  |  W_T = ${Wt.toFixed(0)} kJ/kg  |  W_P = ${Wp.toFixed(1)} kJ/kg`,
    readouts: [
      { symbol: 'η_R', label: { en: 'Rankine Efficiency', hi: 'रैंकिन दक्षता' }, value: etaR.toFixed(1), unit: '%', accent: 'energy' },
      { symbol: 'W_net', label: { en: 'Net Specific Work', hi: 'शुद्ध कार्य' }, value: Wnet.toFixed(0), unit: 'kJ/kg', accent: 'force' },
      { symbol: 'W_P', label: { en: 'Feed Pump Work', hi: 'पंप कार्य' }, value: Wp.toFixed(1), unit: 'kJ/kg', accent: 'velocity' },
      { symbol: 'SSC', label: { en: 'Steam Consumption', hi: 'विशिष्ट भाप खपत' }, value: ssc.toFixed(2), unit: 'kg/kWh', accent: 'momentum' },
    ],
    graphPoints,
    graphCurrentPoint: { x: Pb, y: etaR },
  };
}

// 4. VENTURI METER & BERNOULLI EQUATION
function renderVenturiBernoulli(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, showVectors, state } = rc;
  const d1 = (params.d1 ?? 20) / 100; // m
  const d2 = Math.min(d1 - 0.02, (params.d2 ?? 10) / 100);
  const v1 = params.v1 ?? 1.8;
  const Cd = params.Cd ?? 0.98;

  const A1 = (Math.PI * d1 * d1) / 4;
  const A2 = (Math.PI * d2 * d2) / 4;
  const v2 = v1 * (A1 / A2);
  const Q = A1 * v1 * Cd * 1000; // L/s
  const dP = 0.5 * 1000 * (v2 * v2 - v1 * v1) / 1000; // kPa
  const hHead = (v2 * v2 - v1 * v1) / (2 * 9.81); // m of water

  state.flow = (state.flow ?? 0) + (isPlaying ? dt : 0);

  const cy = h * 0.44;
  const x0 = w * 0.06;
  const xEnd = w * 0.94;
  const xConvStart = w * 0.24;
  const xThroatL = w * 0.43;
  const xThroatR = w * 0.53;
  const xDiffEnd = w * 0.80;

  const r1Px = Math.min(h * 0.2, 22 + d1 * 210);
  const r2Px = Math.max(16, r1Px * (d2 / d1));

  // Pipe contour (top & bottom walls)
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(x0, cy - r1Px);
  ctx.lineTo(xConvStart, cy - r1Px);
  ctx.lineTo(xThroatL, cy - r2Px);
  ctx.lineTo(xThroatR, cy - r2Px);
  ctx.lineTo(xDiffEnd, cy - r1Px);
  ctx.lineTo(xEnd, cy - r1Px);

  ctx.moveTo(x0, cy + r1Px);
  ctx.lineTo(xConvStart, cy + r1Px);
  ctx.lineTo(xThroatL, cy + r2Px);
  ctx.lineTo(xThroatR, cy + r2Px);
  ctx.lineTo(xDiffEnd, cy + r1Px);
  ctx.lineTo(xEnd, cy + r1Px);
  ctx.stroke();

  const halfHeightAt = (x: number) => {
    if (x < xConvStart) return r1Px;
    if (x < xThroatL) return r1Px + ((r2Px - r1Px) * (x - xConvStart)) / (xThroatL - xConvStart);
    if (x <= xThroatR) return r2Px;
    if (x < xDiffEnd) return r2Px + ((r1Px - r2Px) * (x - xThroatR)) / (xDiffEnd - xThroatR);
    return r1Px;
  };

  // Streamlines & animated tracer particles accelerating through throat
  const rows = [-0.62, -0.22, 0.22, 0.62];
  ctx.strokeStyle = p.inkMuted;
  ctx.lineWidth = 1.4;
  for (const frac of rows) {
    ctx.beginPath();
    for (let x = x0; x <= xEnd; x += 12) {
      const y = cy + frac * halfHeightAt(x);
      if (x === x0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Particles
    for (let k = 0; k < 6; k++) {
      const u = ((state.flow * v1 * 0.22 + k / 6) % 1);
      // Faster passage near throat
      const x = x0 + u * (xEnd - x0);
      const y = cy + frac * halfHeightAt(x);
      const localScale = r1Px / halfHeightAt(x);
      ctx.fillStyle = p.ink;
      ctx.fillRect(x - 4 * localScale, y - 2.5, 8 * localScale, 5);
    }
  }

  // Piezometer / Manometer columns showing static pressure drop at throat
  const drawPiezo = (px: number, headPx: number, label: string) => {
    const wallTop = cy - halfHeightAt(px);
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(px - 7, wallTop - 86, 14, 86);
    const fillH = Math.max(8, Math.min(82, headPx));
    drawHatchRect(ctx, px - 6, wallTop - fillH, 12, fillH, 'solid', p, 0);
    drawBadge(ctx, px - 28, wallTop - 112, label, p);
  };
  const h1Px = 74;
  const h2Px = Math.max(10, 74 - Math.min(62, dP * 1.4));
  drawPiezo(xConvStart - 28, h1Px, `P₁`);
  drawPiezo((xThroatL + xThroatR) / 2, h2Px, `P₂ (−${dP.toFixed(1)}kPa)`);

  if (showVectors) {
    drawVectorArrow(ctx, x0 + 25, cy, x0 + 25 + Math.min(60, v1 * 18), cy, p, `V₁=${v1.toFixed(1)}`, 'dashed');
    drawVectorArrow(ctx, xThroatL, cy, xThroatL + Math.min(110, v2 * 14), cy, p, `V₂=${v2.toFixed(1)} m/s`, 'solid');
  }

  drawBadge(ctx, x0, h - 38, `d₁=${(d1 * 100).toFixed(0)}cm  →  d₂=${(d2 * 100).toFixed(0)}cm  |  Δh = ${hHead.toFixed(2)} m`, p, true);

  const graphPoints: { x: number; y: number }[] = [];
  for (let td = 4; td <= Math.min(14, params.d1 - 2); td += 0.5) {
    const a2t = (Math.PI * (td / 100) ** 2) / 4;
    const v2t = v1 * (A1 / a2t);
    const dpt = 0.5 * (v2t * v2t - v1 * v1);
    graphPoints.push({ x: td, y: Math.min(250, dpt) });
  }

  return {
    substitutedFormula: `V₂ = ${v2.toFixed(2)} m/s  |  ΔP = ${dP.toFixed(1)} kPa  |  Q = ${Q.toFixed(1)} L/s`,
    readouts: [
      { symbol: 'V₂', label: { en: 'Throat Velocity', hi: 'कंठ वेग' }, value: v2.toFixed(2), unit: 'm/s', accent: 'velocity' },
      { symbol: 'ΔP', label: { en: 'Pressure Drop', hi: 'दाब गिरावट' }, value: dP.toFixed(1), unit: 'kPa', accent: 'force' },
      { symbol: 'Q', label: { en: 'Actual Discharge', hi: 'वास्तविक विसर्जन' }, value: Q.toFixed(1), unit: 'L/s', accent: 'energy' },
      { symbol: 'h', label: { en: 'Piezometric Head', hi: 'दाब शीर्ष अंतर' }, value: hHead.toFixed(2), unit: 'm', accent: 'momentum' },
    ],
    graphPoints,
    graphCurrentPoint: { x: params.d2 ?? 10, y: Math.min(250, dP) },
  };
}

// 5. DARCY-WEISBACH PIPE FRICTION & HGL/TEL
function renderPipeDarcy(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, showVectors, state } = rc;
  const f = params.f ?? 0.024;
  const L = params.L ?? 150;
  const D = params.D ?? 0.15;
  const V = params.V ?? 2.5;
  const g = 9.81;

  const hf = (f * L * V * V) / (2 * g * D);
  const Q = (Math.PI * D * D * 0.25) * V;
  const Ploss = (1000 * g * Q * hf) / 1000; // kW
  const tauW = (f / 8) * 1000 * V * V; // Pa

  state.t = (state.t ?? 0) + (isPlaying ? dt : 0);

  const px0 = w * 0.1;
  const px1 = w * 0.9;
  const py = h * 0.66;
  const pipeHalf = Math.max(16, Math.min(40, D * 90));

  // Pipe walls
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(px0, py - pipeHalf);
  ctx.lineTo(px1, py - pipeHalf);
  ctx.moveTo(px0, py + pipeHalf);
  ctx.lineTo(px1, py + pipeHalf);
  ctx.stroke();

  // Animated flow dashes inside pipe
  for (let i = 0; i < 14; i++) {
    const x = px0 + ((state.t * V * 45 + i * 55) % (px1 - px0 - 20));
    const yOff = ((i % 3) - 1) * (pipeHalf * 0.55);
    ctx.fillStyle = p.ink;
    ctx.fillRect(x, py + yOff - 2, 16, 4);
  }

  // HGL and TEL sloping lines above pipe
  const hglTopY = h * 0.2;
  const dropPx = Math.min(h * 0.34, hf * 5.2);
  const telShift = Math.min(24, (V * V) / (2 * g) * 10);

  // TEL (dashed above HGL)
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2.2;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.moveTo(px0, hglTopY - telShift);
  ctx.lineTo(px1, hglTopY - telShift + dropPx);
  ctx.stroke();
  ctx.setLineDash([]);

  // HGL (solid thick)
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(px0, hglTopY);
  ctx.lineTo(px1, hglTopY + dropPx);
  ctx.stroke();

  // Vertical head loss arrow at exit
  if (showVectors) {
    drawVectorArrow(ctx, px1 - 16, hglTopY, px1 - 16, hglTopY + Math.max(18, dropPx), p, `h_f=${hf.toFixed(2)}m`, 'solid');
  }
  drawLegendPill(ctx, px0, 14, 'TEL (Total Energy Line)', 'dashed', p);
  drawLegendPill(ctx, px0 + 220, 14, 'HGL (Hydraulic Grade Line)', 'solid', p);

  const graphPoints: { x: number; y: number }[] = [];
  for (let vv = 0.5; vv <= 6; vv += 0.25) {
    graphPoints.push({ x: vv, y: (f * L * vv * vv) / (2 * g * D) });
  }

  return {
    substitutedFormula: `h_f = (${f}×${L}×${V}²) / (2×9.81×${D}) = ${hf.toFixed(2)} m`,
    readouts: [
      { symbol: 'h_f', label: { en: 'Friction Head Loss', hi: 'घर्षण शीर्ष हानि' }, value: hf.toFixed(2), unit: 'm', accent: 'force' },
      { symbol: 'P_loss', label: { en: 'Pumping Power Lost', hi: 'पंप शक्ति हानि' }, value: Ploss.toFixed(2), unit: 'kW', accent: 'energy' },
      { symbol: 'τ_w', label: { en: 'Wall Shear Stress', hi: 'दीवार कर्तन प्रतिबल' }, value: tauW.toFixed(1), unit: 'Pa', accent: 'momentum' },
      { symbol: 'Q', label: { en: 'Flow Rate', hi: 'प्रवाह दर' }, value: (Q * 1000).toFixed(1), unit: 'L/s', accent: 'velocity' },
    ],
    graphPoints,
    graphCurrentPoint: { x: V, y: hf },
  };
}

// 6. REYNOLDS NUMBER & BOUNDARY LAYER VELOCITY PROFILE
function renderReynoldsBoundary(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, state } = rc;
  const V = params.V ?? 0.4;
  const D = (params.D ?? 5) / 100;
  const nu = (params.nu ?? 15) * 1e-6;

  const Re = (V * D) / nu;
  const regime = Re < 2000 ? 'LAMINAR' : Re <= 4000 ? 'TRANSITION' : 'TURBULENT';
  const fDarcy = Re < 2000 ? 64 / Math.max(10, Re) : 0.316 / Math.pow(Re, 0.25);
  const uMax = Re < 2000 ? 2 * V : 1.22 * V;

  state.t = (state.t ?? 0) + (isPlaying ? dt : 0);

  const px0 = w * 0.08;
  const px1 = w * 0.92;
  const cy = h * 0.52;
  const R = h * 0.28;

  // Pipe walls
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(px0, cy - R);
  ctx.lineTo(px1, cy - R);
  ctx.moveTo(px0, cy + R);
  ctx.lineTo(px1, cy + R);
  ctx.stroke();

  // Velocity profile curve at x = w*0.32
  const profX = w * 0.28;
  const maxProfileW = w * 0.24;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let i = -20; i <= 20; i++) {
    const rNorm = i / 20; // -1 to 1
    const y = cy + rNorm * R;
    const uFrac =
      Re < 2000
        ? 1 - rNorm * rNorm // Parabolic Hagen-Poiseuille
        : Math.pow(Math.max(0, 1 - Math.abs(rNorm)), 1 / 7); // 1/7th power turbulent
    const x = profX + uFrac * maxProfileW;
    if (i === -20) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Horizontal velocity arrows inside profile
  for (let i = -3; i <= 3; i++) {
    const rNorm = i / 4;
    const y = cy + rNorm * R;
    const uFrac =
      Re < 2000 ? 1 - rNorm * rNorm : Math.pow(Math.max(0, 1 - Math.abs(rNorm)), 1 / 7);
    drawVectorArrow(ctx, profX, y, profX + uFrac * maxProfileW, y, p, undefined, Re < 2000 ? 'solid' : 'dashed', 2);
  }

  // Right half: Dye streak (straight for laminar, wavy/chaotic eddies for turbulent)
  const dyeX0 = w * 0.56;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = dyeX0; x <= px1 - 12; x += 5) {
    const prog = (x - dyeX0) / (px1 - dyeX0);
    let dy = 0;
    if (Re >= 2000 && Re <= 4000) {
      dy = Math.sin(x * 0.08 - state.t * 9) * 14 * prog;
    } else if (Re > 4000) {
      dy =
        (Math.sin(x * 0.14 - state.t * 14) * 20 +
          Math.cos(x * 0.29 + state.t * 21) * 14) *
        prog;
    }
    if (x === dyeX0) ctx.moveTo(x, cy + dy);
    else ctx.lineTo(x, cy + dy);
  }
  ctx.stroke();

  drawBadge(ctx, px0, 18, `REGIME: ${regime} (Re = ${Math.round(Re)})`, p, true);
  drawBadge(ctx, px0, h - 38, Re < 2000 ? 'Parabolic Profile: u_max = 2·V_avg' : 'Flat Core Profile: 1/7th Power Law', p);

  const graphPoints: { x: number; y: number }[] = [];
  for (let vv = 0.05; vv <= 3.0; vv += 0.15) {
    graphPoints.push({ x: vv, y: (vv * D) / nu });
  }

  return {
    substitutedFormula: `Re = (${V} × ${D.toFixed(2)}) / ${(nu * 1e6).toFixed(0)}×10⁻⁶ = ${Math.round(Re)} (${regime})`,
    readouts: [
      { symbol: 'Re', label: { en: 'Reynolds Number', hi: 'रेनॉल्ड्स संख्या' }, value: Math.round(Re).toString(), unit: '', accent: 'force' },
      { symbol: 'u_max', label: { en: 'Centerline Velocity', hi: 'केंद्र अधिकतम वेग' }, value: uMax.toFixed(2), unit: 'm/s', accent: 'velocity' },
      { symbol: 'f', label: { en: 'Friction Factor', hi: 'घर्षण गुणांक' }, value: fDarcy.toFixed(4), unit: '', accent: 'energy' },
    ],
    graphPoints,
    graphCurrentPoint: { x: V, y: Re },
  };
}

// 7. PELTON WHEEL IMPULSE TURBINE
function renderPeltonTurbine(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, showVectors, state } = rc;
  const H = params.H ?? 400;
  const phiDeg = params.phi ?? 15;
  const ratio = params.ratio ?? 0.48;
  const k = params.k ?? 0.92;
  const Cv = 0.98;

  const V1 = Cv * Math.sqrt(2 * 9.81 * H);
  const u = ratio * V1;
  const phiRad = (phiDeg * Math.PI) / 180;
  const etaH = Math.max(0, 2 * ratio * (1 - ratio) * (1 + k * Math.cos(phiRad)) * 100);
  const etaMax = ((1 + k * Math.cos(phiRad)) / 2) * 100;

  state.ang = (state.ang ?? 0) + (isPlaying ? dt * (1.2 + ratio * 6.5) : 0);

  const cx = w * 0.58;
  const cy = h * 0.45;
  const wheelR = Math.min(w, h) * 0.27;

  // Runner wheel + 16 double hemispherical buckets
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.ang);

  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, wheelR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, wheelR * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = p.ink;
  ctx.fill();

  const numBuckets = 16;
  for (let i = 0; i < numBuckets; i++) {
    const a = (i * Math.PI * 2) / numBuckets;
    ctx.save();
    ctx.rotate(a);
    // Spoke
    if (i % 2 === 0) {
      ctx.beginPath();
      ctx.moveTo(wheelR * 0.24, 0);
      ctx.lineTo(wheelR, 0);
      ctx.stroke();
    }
    // Bucket cup at outer rim
    ctx.fillStyle = p.bg;
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(wheelR + 12, 0, 12, Math.PI * 0.3, Math.PI * 1.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Penstock nozzle + high-speed water jet hitting bottom bucket tangentially
  const jetY = cy + wheelR + 12;
  const nozX = w * 0.08;
  const nozEnd = cx - wheelR * 0.55;
  ctx.fillStyle = p.fillSoft;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(nozX, jetY - 18);
  ctx.lineTo(nozEnd, jetY - 7);
  ctx.lineTo(nozEnd, jetY + 7);
  ctx.lineTo(nozX, jetY + 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Animated water jet pulses
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(nozEnd, jetY);
  ctx.lineTo(cx, jetY);
  ctx.stroke();

  // Deflected splash lines at exit angle phi
  const splashLen = 42;
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(cx, jetY);
  ctx.lineTo(cx - Math.cos(phiRad) * splashLen, jetY + Math.sin(phiRad) * splashLen + 14);
  ctx.stroke();
  ctx.setLineDash([]);

  if (showVectors) {
    drawVectorArrow(ctx, nozEnd + 10, jetY - 22, nozEnd + 95, jetY - 22, p, `V₁=${V1.toFixed(1)} m/s`, 'solid');
    drawVectorArrow(ctx, cx, jetY + 26, cx + Math.max(25, ratio * 95), jetY + 26, p, `u=${u.toFixed(1)} m/s`, 'dashed');
  }

  drawBadge(ctx, w * 0.06, 18, `Pelton Impulse Jet · Deflection ${180 - phiDeg}°`, p, true);
  drawBadge(ctx, w * 0.06, 48, `η_h = ${etaH.toFixed(1)}% (Peak ${etaMax.toFixed(1)}% @ u/V₁=0.5)`, p);

  const graphPoints: { x: number; y: number }[] = [];
  for (let rr = 0.05; rr <= 0.95; rr += 0.03) {
    graphPoints.push({ x: rr, y: Math.max(0, 2 * rr * (1 - rr) * (1 + k * Math.cos(phiRad)) * 100) });
  }

  return {
    substitutedFormula: `V₁ = ${V1.toFixed(1)} m/s  |  u = ${u.toFixed(1)} m/s  |  η_h = ${etaH.toFixed(1)}%`,
    readouts: [
      { symbol: 'η_h', label: { en: 'Hydraulic Efficiency', hi: 'द्रव दक्षता' }, value: etaH.toFixed(1), unit: '%', accent: 'energy' },
      { symbol: 'V₁', label: { en: 'Jet Velocity', hi: 'जेट वेग' }, value: V1.toFixed(1), unit: 'm/s', accent: 'velocity' },
      { symbol: 'u', label: { en: 'Bucket Speed', hi: 'बकेट गति' }, value: u.toFixed(1), unit: 'm/s', accent: 'force' },
      { symbol: 'η_max', label: { en: 'Theoretical Peak', hi: 'अधिकतम दक्षता' }, value: etaMax.toFixed(1), unit: '%', accent: 'momentum' },
    ],
    graphPoints,
    graphCurrentPoint: { x: ratio, y: etaH },
  };
}

// 8. CENTRIFUGAL PUMP
function renderCentrifugalPump(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, showVectors, state } = rc;
  const N = params.N ?? 1450;
  const D2 = (params.D2 ?? 24) / 100;
  const Q = (params.Q ?? 40) / 1000; // m³/s
  const beta2 = params.beta2 ?? 30;

  const u2 = (Math.PI * D2 * N) / 60;
  const vf2 = Math.min(8, Q / (Math.PI * D2 * 0.025));
  const Vw2 = Math.max(2, u2 - vf2 / Math.tan((beta2 * Math.PI) / 180));
  const Hm = Math.max(4, 0.82 * (Vw2 * u2) / 9.81);
  const Ns = (N * Math.sqrt(Q)) / Math.pow(Hm, 0.75);
  const Pshaft = (1000 * 9.81 * Q * Hm) / (0.78 * 1000);

  state.ang = (state.ang ?? 0) + (isPlaying ? dt * (N / 260) : 0);

  const cx = w * 0.42;
  const cy = h * 0.54;
  const R = Math.min(w, h) * 0.28;

  // Volute spiral casing + vertical delivery pipe
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const a = (i / 60) * Math.PI * 1.75;
    const rad = R * (1.06 + 0.32 * (i / 60));
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.lineTo(cx + R * 1.38, h * 0.12);
  ctx.stroke();

  // Rotating impeller + curved vanes
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-state.ang);
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.28, 0, Math.PI * 2);
  ctx.fillStyle = p.fillSoft;
  ctx.fill();
  ctx.stroke();

  const curveSign = beta2 < 85 ? 0.55 : 0;
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(R * 0.28, 0);
    ctx.quadraticCurveTo(R * 0.65, R * 0.22 * curveSign, R, R * 0.35 * curveSign);
    ctx.stroke();
  }
  ctx.restore();

  if (showVectors) {
    drawVectorArrow(ctx, cx + R * 1.25, cy - R * 0.5, cx + R * 1.25, h * 0.14, p, `H=${Hm.toFixed(1)} m`, 'solid');
  }

  drawBadge(ctx, w * 0.05, 16, `Impeller u₂=${u2.toFixed(1)} m/s · β₂=${beta2}°`, p, true);
  drawBadge(ctx, w * 0.05, h - 38, `Specific Speed N_s = ${Ns.toFixed(1)} · P = ${Pshaft.toFixed(1)} kW`, p);

  const graphPoints: { x: number; y: number }[] = [];
  for (let qL = 5; qL <= 120; qL += 5) {
    const qm = qL / 1000;
    const vf = Math.min(8, qm / (Math.PI * D2 * 0.025));
    const vw = Math.max(1, u2 - vf / Math.tan((beta2 * Math.PI) / 180));
    graphPoints.push({ x: qL, y: Math.max(2, (0.82 * vw * u2) / 9.81) });
  }

  return {
    substitutedFormula: `H_m = ${Hm.toFixed(1)} m  |  N_s = ${Ns.toFixed(1)}  |  P_shaft = ${Pshaft.toFixed(1)} kW`,
    readouts: [
      { symbol: 'H_m', label: { en: 'Manometric Head', hi: 'मैनोमेट्रिक शीर्ष' }, value: Hm.toFixed(1), unit: 'm', accent: 'force' },
      { symbol: 'P', label: { en: 'Shaft Power', hi: 'शाफ्ट शक्ति' }, value: Pshaft.toFixed(1), unit: 'kW', accent: 'energy' },
      { symbol: 'N_s', label: { en: 'Specific Speed', hi: 'विशिष्ट गति' }, value: Ns.toFixed(1), unit: '', accent: 'momentum' },
      { symbol: 'u₂', label: { en: 'Tip Velocity', hi: 'परिधि वेग' }, value: u2.toFixed(1), unit: 'm/s', accent: 'velocity' },
    ],
    graphPoints,
    graphCurrentPoint: { x: params.Q ?? 40, y: Hm },
  };
}

// 9. FRANCIS REACTION TURBINE & DRAFT TUBE
function renderFrancisReaction(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, state } = rc;
  const H = params.H ?? 100;
  const Q = params.Q ?? 12;
  const N = params.N ?? 375;
  const R = params.R ?? 0.5;

  const Pkw = (0.88 * 1000 * 9.81 * Q * H) / 1000;
  const Pmw = Pkw / 1000;
  const Ns = (N * Math.sqrt(Pkw)) / Math.pow(H, 1.25);

  state.ang = (state.ang ?? 0) + (isPlaying ? dt * (N / 110) : 0);

  const cx = w * 0.48;
  const cy = h * 0.36;
  const rad = Math.min(w, h) * 0.2;

  // Scroll casing + guide vanes + inward runner
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, rad * 1.38, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.ang);
  ctx.beginPath();
  ctx.arc(0, 0, rad, 0, Math.PI * 2);
  ctx.fillStyle = p.fillSoft;
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(rad * 0.32, 0);
    ctx.quadraticCurveTo(rad * 0.66, -rad * 0.25, rad, 0);
    ctx.stroke();
  }
  ctx.restore();

  // Diverging conical Draft Tube below runner into tailrace
  const dtTop = cy + rad * 1.45;
  const dtBot = h * 0.86;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 24, dtTop);
  ctx.lineTo(cx - 58, dtBot);
  ctx.moveTo(cx + 24, dtTop);
  ctx.lineTo(cx + 58, dtBot);
  ctx.stroke();

  // Tailrace water line
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(cx - 120, dtBot - 10);
  ctx.lineTo(cx + 120, dtBot - 10);
  ctx.stroke();
  ctx.setLineDash([]);

  drawBadge(ctx, w * 0.05, 18, `Francis Reaction · R = ${R.toFixed(2)}`, p, true);
  drawBadge(ctx, cx + 68, (dtTop + dtBot) / 2, 'DRAFT TUBE (Diffuser)', p);

  const graphPoints: { x: number; y: number }[] = [];
  for (let hh = 30; hh <= 250; hh += 10) {
    graphPoints.push({ x: hh, y: (0.88 * 9.81 * Q * hh) / 1000 });
  }

  return {
    substitutedFormula: `P = ${Pmw.toFixed(2)} MW  |  N_s = ${Ns.toFixed(0)} (Medium Head)`,
    readouts: [
      { symbol: 'P', label: { en: 'Electrical Output', hi: 'विद्युत शक्ति' }, value: Pmw.toFixed(2), unit: 'MW', accent: 'energy' },
      { symbol: 'N_s', label: { en: 'Specific Speed', hi: 'विशिष्ट गति' }, value: Ns.toFixed(0), unit: 'SI', accent: 'momentum' },
      { symbol: 'R', label: { en: 'Degree of Reaction', hi: 'प्रतिक्रिया कोटि' }, value: R.toFixed(2), unit: '', accent: 'force' },
    ],
    graphPoints,
    graphCurrentPoint: { x: H, y: Pmw },
  };
}

// 10. COMPOSITE FURNACE WALL CONDUCTION
function renderCompositeConduction(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, showVectors, state } = rc;
  const T1 = params.T1 ?? 600;
  const T3 = params.T3 ?? 40;
  const k1 = params.k1 ?? 1.4;
  const k2 = params.k2 ?? 0.12;
  const L1 = 0.2;
  const L2 = 0.1;

  const R1 = L1 / k1;
  const R2 = L2 / k2;
  const q = (T1 - T3) / (R1 + R2);
  const T2 = T1 - q * R1;

  state.t = (state.t ?? 0) + (isPlaying ? dt : 0);

  const wx = w * 0.2;
  const wy = h * 0.22;
  const w1 = w * 0.34;
  const w2 = w * 0.24;
  const wh = h * 0.56;

  drawHatchRect(ctx, wx, wy, w1, wh, 'cross', p, 0);
  drawHatchRect(ctx, wx + w1, wy, w2, wh, 'diagonal', p, 0);

  // Temperature gradient line superimposed over wall
  const mapT = (T: number) => wy + wh - ((T - 20) / Math.max(100, T1 - 20)) * (wh - 24) - 12;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(wx, mapT(T1));
  ctx.lineTo(wx + w1, mapT(T2));
  ctx.lineTo(wx + w1 + w2, mapT(T3));
  ctx.stroke();

  // Junction marker
  ctx.fillStyle = p.bg;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(wx + w1, mapT(T2), 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Animated heat flux pulses moving left to right
  if (showVectors) {
    const pulseX = wx + 20 + ((state.t * 90) % (w1 + w2 - 50));
    drawVectorArrow(ctx, pulseX, wy + wh + 26, pulseX + 75, wy + wh + 26, p, `q=${q.toFixed(0)} W/m²`, 'solid');
  }

  drawBadge(ctx, wx - 64, mapT(T1) - 11, `T₁=${T1}°C`, p, true);
  drawBadge(ctx, wx + w1 - 36, Math.max(14, mapT(T2) - 34), `T₂=${T2.toFixed(0)}°C`, p);
  drawBadge(ctx, wx + w1 + w2 + 8, mapT(T3) - 11, `T₃=${T3}°C`, p);
  drawBadge(ctx, wx + 12, wy - 28, `Layer 1 (k₁=${k1})`, p);
  drawBadge(ctx, wx + w1 + 10, wy - 28, `Insul (k₂=${k2})`, p);

  const graphPoints: { x: number; y: number }[] = [];
  for (let kk = 0.04; kk <= 2.0; kk += 0.08) {
    graphPoints.push({ x: kk, y: (T1 - T3) / (L1 / k1 + L2 / kk) });
  }

  return {
    substitutedFormula: `q = (${T1}−${T3}) / (${R1.toFixed(2)}+${R2.toFixed(2)}) = ${q.toFixed(0)} W/m²  |  T₂ = ${T2.toFixed(1)}°C`,
    readouts: [
      { symbol: 'q', label: { en: 'Heat Flux', hi: 'ऊष्मा फ्लक्स' }, value: q.toFixed(0), unit: 'W/m²', accent: 'energy' },
      { symbol: 'T₂', label: { en: 'Interface Temp', hi: 'संधि तापमान' }, value: T2.toFixed(1), unit: '°C', accent: 'force' },
      { symbol: 'R_tot', label: { en: 'Total Resistance', hi: 'कुल प्रतिरोध' }, value: (R1 + R2).toFixed(3), unit: 'm²K/W', accent: 'momentum' },
    ],
    graphPoints,
    graphCurrentPoint: { x: k2, y: q },
  };
}

// 11. PARALLEL VS COUNTER-FLOW HEAT EXCHANGER (LMTD)
function renderHeatExchangerLMTD(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, state } = rc;
  const Thi = params.Thi ?? 140;
  const Tho = Math.min(Thi - 5, params.Tho ?? 85);
  const Tci = params.Tci ?? 25;
  const Tco = Math.max(Tci + 5, Math.min(Thi - 4, params.Tco ?? 75));

  // Counter-flow LMTD
  const dT1c = Math.max(1, Thi - Tco);
  const dT2c = Math.max(1, Tho - Tci);
  const lmtdCounter =
    Math.abs(dT1c - dT2c) < 0.5 ? dT1c : (dT1c - dT2c) / Math.log(dT1c / dT2c);

  // Parallel-flow LMTD (only valid when Tho > Tco)
  const parallelPossible = Tho > Tco + 1;
  const dT1p = Math.max(1, Thi - Tci);
  const dT2p = Math.max(1, Tho - Tco);
  const lmtdParallel = parallelPossible
    ? Math.abs(dT1p - dT2p) < 0.5
      ? dT1p
      : (dT1p - dT2p) / Math.log(dT1p / dT2p)
    : 0;

  state.t = (state.t ?? 0) + (isPlaying ? dt : 0);

  // Top: Concentric double-pipe counter-flow schematic
  const sx = w * 0.12;
  const sy = h * 0.12;
  const sw = w * 0.76;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2.6;
  ctx.strokeRect(sx, sy, sw, 56);
  ctx.strokeRect(sx, sy + 18, sw, 20);

  // Hot beads right ->, cold beads <- left
  for (let i = 0; i < 7; i++) {
    const hx = sx + ((state.t * 80 + (i * sw) / 7) % sw);
    ctx.fillStyle = p.ink;
    ctx.beginPath();
    ctx.arc(hx, sy + 28, 3.8, 0, Math.PI * 2);
    ctx.fill();

    const cxBead = sx + sw - ((state.t * 70 + (i * sw) / 7) % sw);
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cxBead, sy + 9, 3.8, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Bottom: Live Counter-flow Temperature Profile graph
  const gx = w * 0.14;
  const gy = h * 0.36;
  const gw = w * 0.72;
  const gh = h * 0.5;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(gx, gy);
  ctx.lineTo(gx, gy + gh);
  ctx.lineTo(gx + gw, gy + gh);
  ctx.stroke();

  const mapY = (T: number) => gy + gh - (T / 210) * gh;
  // Hot fluid curve (solid)
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  const hotPts: { x: number; y: number }[] = [];
  const coldPts: { x: number; y: number }[] = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    const tHot = Thi - (Thi - Tho) * Math.pow(u, 0.9);
    const tCold = Tco - (Tco - Tci) * Math.pow(u, 0.95);
    hotPts.push({ x: u, y: tHot });
    coldPts.push({ x: u, y: tCold });
    if (i === 0) ctx.moveTo(gx + u * gw, mapY(tHot));
    else ctx.lineTo(gx + u * gw, mapY(tHot));
  }
  ctx.stroke();

  // Cold fluid curve (dashed)
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const pt = coldPts[i];
    if (i === 0) ctx.moveTo(gx + pt.x * gw, mapY(pt.y));
    else ctx.lineTo(gx + pt.x * gw, mapY(pt.y));
  }
  ctx.stroke();
  ctx.setLineDash([]);

  drawBadge(ctx, gx + 10, gy + 8, `Counter LMTD = ${lmtdCounter.toFixed(1)}°C`, p, true);
  drawBadge(ctx, gx + 230, gy + 8, parallelPossible ? `Parallel LMTD = ${lmtdParallel.toFixed(1)}°C` : 'Parallel IMPOSSIBLE (T_co ≥ T_ho)', p);

  return {
    substitutedFormula: `ΔT_lm(Counter) = ${lmtdCounter.toFixed(1)}°C  |  ${parallelPossible ? `Parallel = ${lmtdParallel.toFixed(1)}°C` : 'Temp Cross (Counter-Flow Only)'}`,
    readouts: [
      { symbol: 'ΔT_c', label: { en: 'Counter-Flow LMTD', hi: 'प्रति-प्रवाह LMTD' }, value: lmtdCounter.toFixed(1), unit: '°C', accent: 'energy' },
      { symbol: 'ΔT_p', label: { en: 'Parallel LMTD', hi: 'समानांतर LMTD' }, value: parallelPossible ? lmtdParallel.toFixed(1) : 'N/A', unit: parallelPossible ? '°C' : '', accent: 'force' },
      { symbol: 'θ₁', label: { en: 'Hot End ΔT', hi: 'गर्म सिरा अंतर' }, value: dT1c.toFixed(0), unit: '°C', accent: 'velocity' },
      { symbol: 'θ₂', label: { en: 'Cold End ΔT', hi: 'ठंडा सिरा अंतर' }, value: dT2c.toFixed(0), unit: '°C', accent: 'momentum' },
    ],
    graphPoints: hotPts,
    graphSecondPoints: coldPts,
    graphLegend: { primary: 'Hot Fluid (°C)', secondary: 'Cold Fluid (°C)' },
  };
}

// 12. STEFAN-BOLTZMANN RADIATION & SHIELDS
function renderRadiationStefan(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, state } = rc;
  const T1 = params.T1 ?? 800;
  const T2 = params.T2 ?? 300;
  const eps = params.eps ?? 0.85;
  const N = Math.round(params.shields ?? 0);
  const sigma = 5.67e-8;

  const qNoShield = (eps * sigma * (Math.pow(T1, 4) - Math.pow(T2, 4))) / 1000; // kW/m²
  const qNet = qNoShield / (N + 1);
  const reductionPct = (1 - 1 / (N + 1)) * 100;

  state.t = (state.t ?? 0) + (isPlaying ? dt : 0);

  const leftX = w * 0.16;
  const rightX = w * 0.84;
  const py = h * 0.18;
  const ph = h * 0.62;

  // Hot plate & Cold plate
  drawHatchRect(ctx, leftX - 18, py, 24, ph, 'solid', p, 3);
  drawHatchRect(ctx, rightX, py, 24, ph, 'diagonal', p, 3);

  // Radiation shields evenly spaced in between
  for (let i = 1; i <= N; i++) {
    const sx = leftX + ((rightX - leftX) * i) / (N + 1);
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(sx, py + 8);
    ctx.lineTo(sx, py + ph - 8);
    ctx.stroke();
  }

  // Animated wavy radiation rays
  const numRays = Math.max(2, Math.min(7, Math.round(7 / (N + 1)) + 1));
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2;
  for (let r = 0; r < numRays; r++) {
    const ry = py + ((r + 1) * ph) / (numRays + 1);
    ctx.beginPath();
    for (let x = leftX + 12; x < rightX - 6; x += 6) {
      const y = ry + Math.sin(x * 0.11 - state.t * 10 + r) * 5;
      if (x === leftX + 12) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  drawBadge(ctx, leftX - 30, py - 30, `HOT ${T1} K`, p, true);
  drawBadge(ctx, rightX - 30, py - 30, `COLD ${T2} K`, p);
  drawBadge(ctx, w * 0.34, py + ph + 12, `${N} Shields ⇒ q_net = ${qNet.toFixed(2)} kW/m² (−${reductionPct.toFixed(0)}%)`, p, true);

  const graphPoints: { x: number; y: number }[] = [];
  for (let T = 350; T <= 1400; T += 50) {
    const qv = (eps * sigma * Math.max(0, Math.pow(T, 4) - Math.pow(T2, 4))) / (1000 * (N + 1));
    graphPoints.push({ x: T, y: qv });
  }

  return {
    substitutedFormula: `q = ${eps}×5.67×10⁻⁸×(${T1}⁴−${T2}⁴) / ${N + 1} = ${qNet.toFixed(2)} kW/m²`,
    readouts: [
      { symbol: 'q_net', label: { en: 'Net Radiation Flux', hi: 'शुद्ध विकिरण फ्लक्स' }, value: qNet.toFixed(2), unit: 'kW/m²', accent: 'energy' },
      { symbol: 'q₀', label: { en: 'Unshielded Flux', hi: 'बिना शील्ड फ्लक्स' }, value: qNoShield.toFixed(2), unit: 'kW/m²', accent: 'force' },
      { symbol: 'Cut', label: { en: 'Shield Reduction', hi: 'शील्ड कमी' }, value: reductionPct.toFixed(0), unit: '%', accent: 'momentum' },
    ],
    graphPoints,
    graphCurrentPoint: { x: T1, y: qNet },
  };
}
