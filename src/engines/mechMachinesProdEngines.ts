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

export function stepAndRenderMachinesProd(
  rc: SimRenderContext,
  p: CanvasPalette
): LiveSimTelemetry | null {
  switch (rc.simId) {
    case 'otto-diesel-cycle':
      return renderOttoDieselCycle(rc, p);
    case 'vcr-refrigeration':
      return renderVcrRefrigeration(rc, p);
    case 'psychrometry-ac':
      return renderPsychrometry(rc, p);
    case 'four-bar-slider':
      return renderSliderCrank(rc, p);
    case 'spur-gear-train':
      return renderSpurGearTrain(rc, p);
    case 'damped-vibration':
      return renderDampedVibration(rc, p);
    case 'merchant-cutting':
      return renderMerchantCutting(rc, p);
    case 'rolling-sheetmetal':
      return renderRollingSheetmetal(rc, p);
    case 'casting-welding':
      return renderCastingWelding(rc, p);
    default:
      return null;
  }
}

// 1. OTTO & DIESEL AIR-STANDARD IC ENGINE CYCLES
function renderOttoDieselCycle(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, state } = rc;
  const r = params.r ?? 9;
  const rho = params.rho ?? 2.0;
  const gamma = params.gamma ?? 1.4;
  const rpm = params.rpm ?? 2400;

  const etaOtto = (1 - 1 / Math.pow(r, gamma - 1)) * 100;
  const dieselBracket = (Math.pow(rho, gamma) - 1) / (gamma * (rho - 1));
  const etaDiesel = (1 - dieselBracket / Math.pow(r, gamma - 1)) * 100;

  state.crank = (state.crank ?? 0) + (isPlaying ? dt * (rpm / 380) : 0);
  const theta = state.crank % (Math.PI * 4); // 4-stroke = 720 deg
  const strokeIdx = Math.floor(theta / Math.PI);
  const strokeNames = ['1. SUCTION', '2. COMPRESSION', '3. POWER (IGNITION)', '4. EXHAUST'];

  // Left: Animated 4-Stroke Piston-Cylinder + Crankshaft
  const cx = w * 0.24;
  const crankY = h * 0.73;
  const crankR = h * 0.11;
  const rodL = h * 0.24;
  const crankPinX = cx + Math.sin(theta) * crankR;
  const crankPinY = crankY - Math.cos(theta) * crankR;
  const pistonY = crankPinY - Math.sqrt(Math.max(10, rodL * rodL - Math.pow(crankPinX - cx, 2)));

  // Cylinder walls
  const cylW = 76;
  const cylTop = h * 0.14;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(cx - cylW / 2, cylTop + 125);
  ctx.lineTo(cx - cylW / 2, cylTop);
  ctx.lineTo(cx + cylW / 2, cylTop);
  ctx.lineTo(cx + cylW / 2, cylTop + 125);
  ctx.stroke();

  // Combustion chamber flash during power stroke
  if (strokeIdx === 2) {
    drawHatchRect(ctx, cx - cylW / 2 + 4, cylTop + 4, cylW - 8, Math.max(10, pistonY - cylTop - 6), 'cross', p, 0);
  } else {
    ctx.fillStyle = p.fillSoft;
    ctx.fillRect(cx - cylW / 2 + 3, cylTop + 3, cylW - 6, Math.max(8, pistonY - cylTop - 5));
  }

  // Piston crown
  drawHatchRect(ctx, cx - cylW / 2 + 4, pistonY, cylW - 8, 26, 'solid', p, 3);

  // Connecting rod & Crank circle
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, pistonY + 13);
  ctx.lineTo(crankPinX, crankPinY);
  ctx.lineTo(cx, crankY);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, crankY, crankR, 0, Math.PI * 2);
  ctx.stroke();

  drawBadge(ctx, w * 0.05, 16, strokeNames[strokeIdx], p, strokeIdx === 2);

  // Right: Otto P-V Loop overlay
  const gx = w * 0.52;
  const gy = h * 0.16;
  const gw = w * 0.4;
  const gh = h * 0.68;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(gx, gy);
  ctx.lineTo(gx, gy + gh);
  ctx.lineTo(gx + gw, gy + gh);
  ctx.stroke();

  // Draw Otto closed P-V loop
  const vMinX = gx + gw * 0.18;
  const vMaxX = gx + gw * 0.88;
  const mapV = (vNorm: number) => vMinX + ((vNorm - 1) / Math.max(1, r - 1)) * (vMaxX - vMinX);
  const pMax = Math.pow(r, gamma) * 2.4;
  const mapP = (pNorm: number) => gy + gh - Math.min(0.95, pNorm / pMax) * gh;

  ctx.lineWidth = 3;
  ctx.beginPath();
  // 1->2 compression
  for (let i = 0; i <= 20; i++) {
    const v = r - ((r - 1) * i) / 20;
    const pr = Math.pow(r / v, gamma);
    if (i === 0) ctx.moveTo(mapV(v), mapP(pr));
    else ctx.lineTo(mapV(v), mapP(pr));
  }
  // 2->3 const volume heat addition
  ctx.lineTo(mapV(1), mapP(pMax * 0.92));
  // 3->4 expansion
  for (let i = 0; i <= 20; i++) {
    const v = 1 + ((r - 1) * i) / 20;
    const pr = pMax * 0.92 * Math.pow(1 / v, gamma);
    ctx.lineTo(mapV(v), mapP(pr));
  }
  ctx.closePath();
  ctx.fillStyle = p.fillSoft;
  ctx.fill();
  ctx.stroke();

  drawBadge(ctx, gx + 12, gy + 10, `η_Otto = ${etaOtto.toFixed(1)}%  >  η_Diesel = ${etaDiesel.toFixed(1)}%`, p, true);
  ctx.fillStyle = p.ink;
  ctx.font = '700 12px "IBM Plex Mono", monospace';
  ctx.fillText('Volume V', gx + gw - 66, gy + gh + 18);

  const ottoPts: { x: number; y: number }[] = [];
  const dieselPts: { x: number; y: number }[] = [];
  for (let rr = 5; rr <= 22; rr += 1) {
    ottoPts.push({ x: rr, y: (1 - 1 / Math.pow(rr, gamma - 1)) * 100 });
    dieselPts.push({ x: rr, y: (1 - dieselBracket / Math.pow(rr, gamma - 1)) * 100 });
  }

  return {
    substitutedFormula: `η_Otto = 1 − 1/${r}^${(gamma - 1).toFixed(2)} = ${etaOtto.toFixed(1)}%  |  η_Diesel = ${etaDiesel.toFixed(1)}%`,
    readouts: [
      { symbol: 'η_Otto', label: { en: 'Otto Efficiency', hi: 'ऑटो दक्षता' }, value: etaOtto.toFixed(1), unit: '%', accent: 'energy' },
      { symbol: 'η_Die', label: { en: 'Diesel (Same r)', hi: 'डीजल (समान r)' }, value: etaDiesel.toFixed(1), unit: '%', accent: 'force' },
      { symbol: 'r', label: { en: 'Compression Ratio', hi: 'संपीड़न अनुपात' }, value: `${r}:1`, unit: '', accent: 'momentum' },
      { symbol: 'N', label: { en: 'Engine Speed', hi: 'इंजन RPM' }, value: rpm.toFixed(0), unit: 'RPM', accent: 'velocity' },
    ],
    graphPoints: ottoPts,
    graphSecondPoints: dieselPts,
    graphCurrentPoint: { x: r, y: etaOtto },
    graphLegend: { primary: 'Otto η (%)', secondary: 'Diesel η (%)' },
  };
}

// 2. VCR REFRIGERATION CYCLE
function renderVcrRefrigeration(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, state } = rc;
  const Te = params.Te ?? -5;
  const Tc = params.Tc ?? 40;
  const sub = params.sub ?? 5;
  const tons = params.tons ?? 1.5;

  const TeK = Te + 273;
  const TcK = Tc + 273;
  const copCarnot = TeK / Math.max(5, TcK - TeK);
  const copActual = copCarnot * (0.62 + sub * 0.008);
  const copHP = copActual + 1;
  const coolKw = tons * 3.517;
  const compKw = coolKw / Math.max(0.5, copActual);

  state.t = (state.t ?? 0) + (isPlaying ? dt : 0);

  // 4-component refrigeration loop
  const lx = w * 0.14;
  const ly = h * 0.18;
  const lw = w * 0.72;
  const lh = h * 0.62;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(lx + 45, ly + 24, lw - 90, lh - 48);

  // Flowing refrigerant beads
  const perim = 2 * (lw - 90 + lh - 48);
  for (let i = 0; i < 14; i++) {
    const d = ((state.t * 95 + (i * perim) / 14) % perim);
    const tL = lw - 90;
    const sL = lh - 48;
    let bx = lx + 45;
    let by = ly + 24;
    if (d < tL) bx += d;
    else if (d < tL + sL) { bx += tL; by += d - tL; }
    else if (d < 2 * tL + sL) { bx += tL - (d - tL - sL); by += sL; }
    else by += sL - (d - 2 * tL - sL);
    ctx.fillStyle = p.ink;
    ctx.beginPath();
    ctx.arc(bx, by, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  drawHatchRect(ctx, lx + lw * 0.34, ly + 4, lw * 0.32, 42, 'diagonal', p, 5);
  drawBadge(ctx, lx + lw * 0.37, ly + 14, `CONDENSER ${Tc}°C`, p, true);

  drawHatchRect(ctx, lx + lw * 0.34, ly + lh - 46, lw * 0.32, 42, 'hollow', p, 5);
  drawBadge(ctx, lx + lw * 0.36, ly + lh - 36, `EVAPORATOR ${Te}°C`, p);

  drawHatchRect(ctx, lx + 14, ly + lh * 0.36, 66, 52, 'solid', p, 6);
  ctx.fillStyle = p.inkInvert;
  ctx.font = '700 11px "IBM Plex Mono", monospace';
  ctx.fillText('COMP', lx + 30, ly + lh * 0.36 + 30);

  // Expansion valve bowtie on right
  const vx = lx + lw - 45;
  const vy = ly + lh * 0.5;
  ctx.fillStyle = p.bg;
  ctx.beginPath();
  ctx.moveTo(vx - 16, vy - 18);
  ctx.lineTo(vx + 16, vy - 18);
  ctx.lineTo(vx - 16, vy + 18);
  ctx.lineTo(vx + 16, vy + 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  drawBadge(ctx, vx - 46, vy + 24, 'h₃ = h₄', p);

  drawBadge(ctx, w * 0.05, 14, `1 TR = 3.517 kW  |  Cooling = ${coolKw.toFixed(1)} kW`, p, true);

  const graphPoints: { x: number; y: number }[] = [];
  for (let tcc = 25; tcc <= 60; tcc += 2.5) {
    const c = (TeK / Math.max(5, tcc + 273 - TeK)) * (0.62 + sub * 0.008);
    graphPoints.push({ x: tcc, y: c });
  }

  return {
    substitutedFormula: `COP_R = ${copActual.toFixed(2)}  |  Power = ${compKw.toFixed(2)} kW (${tons} TR)`,
    readouts: [
      { symbol: 'COP_R', label: { en: 'Actual Fridge COP', hi: 'वास्तविक COP' }, value: copActual.toFixed(2), unit: '', accent: 'energy' },
      { symbol: 'P_comp', label: { en: 'Compressor Power', hi: 'कंप्रेसर शक्ति' }, value: compKw.toFixed(2), unit: 'kW', accent: 'force' },
      { symbol: 'COP_HP', label: { en: 'Heat Pump COP', hi: 'हीट पंप COP' }, value: copHP.toFixed(2), unit: '', accent: 'velocity' },
      { symbol: 'Q_cool', label: { en: 'Cooling Load', hi: 'शीतलन क्षमता' }, value: coolKw.toFixed(1), unit: 'kW', accent: 'momentum' },
    ],
    graphPoints,
    graphCurrentPoint: { x: Tc, y: copActual },
  };
}

// 3. PSYCHROMETRY & AIR CONDITIONING
function renderPsychrometry(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params } = rc;
  const dbt = params.dbt ?? 34;
  const rh = params.rh ?? 50;
  const Qs = params.Qs ?? 18;
  const Ql = params.Ql ?? 6;

  // Magnus saturation vapor pressure (kPa)
  const pvs = 0.61078 * Math.exp((17.27 * dbt) / (dbt + 237.3));
  const pv = (rh / 100) * pvs;
  const omega = (0.622 * pv) / Math.max(1, 101.325 - pv) * 1000; // g/kg
  const wbt = dbt - (100 - rh) * 0.16;
  const shf = Qs / Math.max(0.1, Qs + Ql);

  // Psychrometric Chart Envelope
  const gx = w * 0.12;
  const gy = h * 0.14;
  const gw = w * 0.76;
  const gh = h * 0.7;

  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(gx, gy + gh);
  ctx.lineTo(gx + gw, gy + gh);
  ctx.lineTo(gx + gw, gy);
  ctx.stroke();

  const mapX = (t: number) => gx + ((t - 10) / 42) * gw;
  const mapY = (om: number) => gy + gh - Math.min(1, om / 45) * gh;

  // 100% RH Saturation curve + 50% RH curve
  const satPts: { x: number; y: number }[] = [];
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let t = 10; t <= 48; t += 2) {
    const ps = 0.61078 * Math.exp((17.27 * t) / (t + 237.3));
    const omSat = ((0.622 * ps) / (101.325 - ps)) * 1000;
    satPts.push({ x: t, y: Math.min(45, omSat) });
    if (t === 10) ctx.moveTo(mapX(t), mapY(omSat));
    else ctx.lineTo(mapX(t), mapY(omSat));
  }
  ctx.stroke();

  // 50% RH dashed curve
  ctx.setLineDash([6, 4]);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let t = 10; t <= 48; t += 2) {
    const ps = 0.61078 * Math.exp((17.27 * t) / (t + 237.3)) * 0.5;
    const om50 = ((0.622 * ps) / (101.325 - ps)) * 1000;
    if (t === 10) ctx.moveTo(mapX(t), mapY(om50));
    else ctx.lineTo(mapX(t), mapY(om50));
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // Current Air State dot + SHF cooling vector
  const px = mapX(dbt);
  const py = mapY(omega);
  ctx.fillStyle = p.ink;
  ctx.beginPath();
  ctx.arc(px, py, 7, 0, Math.PI * 2);
  ctx.fill();

  drawBadge(ctx, gx + 10, gy + 8, `Air State: DBT=${dbt}°C | WBT≈${wbt.toFixed(1)}°C | ω=${omega.toFixed(1)} g/kg`, p, true);
  drawBadge(ctx, gx + 10, gy + 38, `SHF = ${shf.toFixed(2)}  |  WBD = ${(dbt - wbt).toFixed(1)}°C`, p);

  return {
    substitutedFormula: `ω = ${omega.toFixed(1)} g/kg  |  WBT ≈ ${wbt.toFixed(1)}°C  |  SHF = ${shf.toFixed(2)}`,
    readouts: [
      { symbol: 'ω', label: { en: 'Specific Humidity', hi: 'विशिष्ट आर्द्रता' }, value: omega.toFixed(1), unit: 'g/kg', accent: 'velocity' },
      { symbol: 'WBT', label: { en: 'Wet Bulb Temp', hi: 'वेट बल्ब ताप' }, value: wbt.toFixed(1), unit: '°C', accent: 'force' },
      { symbol: 'SHF', label: { en: 'Sensible Heat Factor', hi: 'संवेदनशील ऊष्मा गुणांक' }, value: shf.toFixed(2), unit: '', accent: 'energy' },
      { symbol: 'WBD', label: { en: 'Wet Bulb Depression', hi: 'वेट बल्ब अवनमन' }, value: (dbt - wbt).toFixed(1), unit: '°C', accent: 'momentum' },
    ],
    graphPoints: satPts,
    graphCurrentPoint: { x: dbt, y: Math.min(45, omega) },
  };
}

// 4. SLIDER-CRANK MECHANISM KINEMATICS
function renderSliderCrank(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, showVectors, state } = rc;
  const rMm = params.r ?? 60;
  const n = params.n ?? 4.0;
  const rpm = params.rpm ?? 600;

  const r = rMm / 1000;
  const omega = (2 * Math.PI * rpm) / 60;
  state.theta = (state.theta ?? 0) + (isPlaying ? dt * Math.min(8, omega * 0.08) : 0);
  const th = state.theta % (Math.PI * 2);
  const thDeg = (th * 180) / Math.PI;

  const vp = omega * r * (Math.sin(th) + Math.sin(2 * th) / (2 * n));
  const ap = omega * omega * r * (Math.cos(th) + Math.cos(2 * th) / n);
  const aTdc = omega * omega * r * (1 + 1 / n);

  const ox = w * 0.24;
  const oy = h * 0.54;
  const rPx = Math.min(w * 0.14, h * 0.22);
  const lPx = Math.min(w * 0.44, rPx * Math.min(4.2, n));

  const cx = ox + Math.cos(th) * rPx;
  const cy = oy - Math.sin(th) * rPx;
  const sx = cx + Math.sqrt(Math.max(10, lPx * lPx - Math.pow(cy - oy, 2)));

  // Crank circle
  ctx.strokeStyle = p.inkMuted;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.arc(ox, oy, rPx, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Slider track
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ox + lPx - rPx - 25, oy + 24);
  ctx.lineTo(ox + lPx + rPx + 45, oy + 24);
  ctx.stroke();

  // Links (Crank + Con-rod)
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  ctx.lineTo(cx, cy);
  ctx.lineTo(sx, oy);
  ctx.stroke();

  // Slider piston block
  drawHatchRect(ctx, sx - 24, oy - 22, 48, 44, 'solid', p, 4);

  // Pin joints
  for (const [jx, jy] of [[ox, oy], [cx, cy], [sx, oy]] as const) {
    ctx.fillStyle = p.bg;
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(jx, jy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (showVectors) {
    const vLen = Math.max(-75, Math.min(75, vp * 12));
    drawVectorArrow(ctx, sx, oy - 34, sx + vLen, oy - 34, p, `v_p=${vp.toFixed(1)} m/s`, 'dashed');
  }

  drawBadge(ctx, w * 0.05, 16, `Crank θ = ${thDeg.toFixed(0)}°  |  Stroke S = 2r = ${2 * rMm} mm  |  DOF = 1`, p, true);

  const graphPoints: { x: number; y: number }[] = [];
  for (let deg = 0; deg <= 360; deg += 10) {
    const rad = (deg * Math.PI) / 180;
    graphPoints.push({ x: deg, y: omega * r * (Math.sin(rad) + Math.sin(2 * rad) / (2 * n)) });
  }

  return {
    substitutedFormula: `v_p = ${vp.toFixed(2)} m/s  |  a_p = ${ap.toFixed(0)} m/s²  |  a_TDC = ${aTdc.toFixed(0)} m/s²`,
    readouts: [
      { symbol: 'v_p', label: { en: 'Piston Velocity', hi: 'पिस्टन वेग' }, value: vp.toFixed(2), unit: 'm/s', accent: 'velocity' },
      { symbol: 'a_p', label: { en: 'Piston Accel', hi: 'पिस्टन त्वरण' }, value: ap.toFixed(0), unit: 'm/s²', accent: 'force' },
      { symbol: 'a_TDC', label: { en: 'Max TDC Accel', hi: 'अधिकतम TDC त्वरण' }, value: aTdc.toFixed(0), unit: 'm/s²', accent: 'energy' },
      { symbol: 'S', label: { en: 'Total Stroke (2r)', hi: 'कुल स्ट्रोक' }, value: (2 * rMm).toString(), unit: 'mm', accent: 'momentum' },
    ],
    graphPoints,
    graphCurrentPoint: { x: thDeg, y: vp },
  };
}

// 5. INVOLUTE SPUR GEAR TRAIN
function renderSpurGearTrain(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, state } = rc;
  const T1 = Math.round(params.T1 ?? 20);
  const T2 = Math.round(params.T2 ?? 48);
  const m = params.m ?? 4;
  const N1 = params.N1 ?? 600;

  const G = T2 / T1;
  const N2 = N1 / G;
  const C = (m * (T1 + T2)) / 2; // mm
  const underCut = T1 < 18;

  state.ang1 = (state.ang1 ?? 0) + (isPlaying ? dt * (N1 / 220) : 0);
  const ang2 = -(state.ang1 * T1) / T2 + Math.PI / T2;

  const totalR = Math.min(w * 0.36, h * 0.36);
  const r1 = Math.max(28, (totalR * T1) / (T1 + T2) * 1.45);
  const r2 = Math.max(36, (totalR * T2) / (T1 + T2) * 1.45);
  const cx1 = w * 0.5 - r1 * 0.96;
  const cx2 = cx1 + r1 + r2;
  const cy = h * 0.54;

  const drawGear = (cx: number, r: number, teeth: number, angle: number, solidHub: boolean) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    const toothH = Math.min(11, Math.max(6, r * 0.14));
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2;
      const a1 = ((i + 0.25) / teeth) * Math.PI * 2;
      const a2 = ((i + 0.5) / teeth) * Math.PI * 2;
      const a3 = ((i + 0.75) / teeth) * Math.PI * 2;
      const ro = r + toothH * 0.55;
      const ri = r - toothH * 0.55;
      if (i === 0) ctx.moveTo(Math.cos(a0) * ri, Math.sin(a0) * ri);
      else ctx.lineTo(Math.cos(a0) * ri, Math.sin(a0) * ri);
      ctx.lineTo(Math.cos(a1) * ro, Math.sin(a1) * ro);
      ctx.lineTo(Math.cos(a2) * ro, Math.sin(a2) * ro);
      ctx.lineTo(Math.cos(a3) * ri, Math.sin(a3) * ri);
    }
    ctx.closePath();
    ctx.fillStyle = solidHub ? p.fillSoft : p.bg;
    ctx.fill();
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Pitch circle (dashed)
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Hub
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
    ctx.fillStyle = p.ink;
    ctx.fill();
    ctx.restore();
  };

  drawGear(cx1, r1, Math.min(28, T1), state.ang1, true);
  drawGear(cx2, r2, Math.min(44, T2), ang2, false);

  drawBadge(ctx, w * 0.05, 16, `Ratio G = ${G.toFixed(2)}:1  |  Center C = ${C.toFixed(0)} mm`, p, true);
  drawBadge(ctx, w * 0.05, 46, underCut ? 'WARNING: T₁ < 18 (Interference / Undercut Risk!)' : 'No Interference (T₁ ≥ 18 for 20° Full Depth)', p, underCut);

  const graphPoints: { x: number; y: number }[] = [];
  for (let tt = 20; tt <= 80; tt += 3) {
    graphPoints.push({ x: tt, y: (N1 * T1) / tt });
  }

  return {
    substitutedFormula: `N₂ = ${N1}×(${T1}/${T2}) = ${N2.toFixed(0)} RPM  |  C = ${C.toFixed(1)} mm`,
    readouts: [
      { symbol: 'N₂', label: { en: 'Output Speed', hi: 'आउटपुट चाल' }, value: N2.toFixed(0), unit: 'RPM', accent: 'velocity' },
      { symbol: 'G', label: { en: 'Velocity Ratio', hi: 'वेग अनुपात' }, value: G.toFixed(2), unit: ':1', accent: 'momentum' },
      { symbol: 'C', label: { en: 'Center Distance', hi: 'केंद्र दूरी' }, value: C.toFixed(1), unit: 'mm', accent: 'force' },
      { symbol: 'T_out', label: { en: 'Torque Gain', hi: 'टॉर्क लाभ' }, value: `${G.toFixed(2)}×`, unit: '', accent: 'energy' },
    ],
    graphPoints,
    graphCurrentPoint: { x: T2, y: N2 },
  };
}

// 6. DAMPED FORCED MECHANICAL VIBRATION
function renderDampedVibration(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, state } = rc;
  const m = params.m ?? 40;
  const k = (params.k ?? 40) * 1000; // N/m
  const zeta = params.zeta ?? 0.2;
  const r = params.r ?? 1.0;

  const wn = Math.sqrt(k / m);
  const fn = wn / (2 * Math.PI);
  const denom = Math.sqrt(Math.pow(1 - r * r, 2) + Math.pow(2 * zeta * r, 2));
  const M = Math.min(12, 1 / Math.max(0.05, denom));
  const TR = Math.min(12, Math.sqrt(1 + Math.pow(2 * zeta * r, 2)) / Math.max(0.05, denom));

  state.t = (state.t ?? 0) + (isPlaying ? dt : 0);
  const disp = Math.sin(state.t * (2.5 + r * 3.5)) * Math.min(34, 8 * M);

  // Left: Spring-Damper-Mass mount
  const cx = w * 0.24;
  const baseY = h * 0.82;
  const massY = h * 0.44 + disp;

  drawHatchRect(ctx, cx - 64, baseY, 128, 16, 'diagonal', p, 0);
  drawSpring(ctx, cx - 26, massY + 46, cx - 26, baseY, 7, 12, p);

  // Dashpot damper on right side of mass
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2.6;
  ctx.strokeRect(cx + 14, baseY - 56, 24, 56);
  ctx.beginPath();
  ctx.moveTo(cx + 26, massY + 46);
  ctx.lineTo(cx + 26, massY + 86);
  ctx.moveTo(cx + 18, massY + 86);
  ctx.lineTo(cx + 34, massY + 86);
  ctx.stroke();

  // Machine mass block
  drawHatchRect(ctx, cx - 48, massY, 96, 46, 'solid', p, 5);
  ctx.fillStyle = p.inkInvert;
  ctx.font = '700 13px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`m=${m}kg`, cx, massY + 28);
  ctx.textAlign = 'left';

  // Right: Magnification & Transmissibility curves
  const gx = w * 0.5;
  const gy = h * 0.18;
  const gw = w * 0.43;
  const gh = h * 0.64;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(gx, gy);
  ctx.lineTo(gx, gy + gh);
  ctx.lineTo(gx + gw, gy + gh);
  ctx.stroke();

  // r = √2 isolation vertical line
  const isoX = gx + (Math.SQRT2 / 3.0) * gw;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(isoX, gy);
  ctx.lineTo(isoX, gy + gh);
  ctx.stroke();
  ctx.setLineDash([]);

  const mapX = (rr: number) => gx + (rr / 3.0) * gw;
  const mapY = (val: number) => gy + gh - (Math.min(5, val) / 5) * gh;

  const magPts: { x: number; y: number }[] = [];
  const trPts: { x: number; y: number }[] = [];
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  for (let rr = 0.05; rr <= 3.0; rr += 0.06) {
    const den = Math.sqrt(Math.pow(1 - rr * rr, 2) + Math.pow(2 * zeta * rr, 2));
    const mv = Math.min(5, 1 / Math.max(0.1, den));
    const trv = Math.min(5, Math.sqrt(1 + Math.pow(2 * zeta * rr, 2)) / Math.max(0.1, den));
    magPts.push({ x: rr, y: mv });
    trPts.push({ x: rr, y: trv });
    if (rr === 0.05) ctx.moveTo(mapX(rr), mapY(trv));
    else ctx.lineTo(mapX(rr), mapY(trv));
  }
  ctx.stroke();

  ctx.fillStyle = p.ink;
  ctx.beginPath();
  ctx.arc(mapX(r), mapY(TR), 6, 0, Math.PI * 2);
  ctx.fill();

  drawBadge(ctx, gx + 10, gy - 26, r > Math.SQRT2 ? 'ISOLATION ZONE (r > √2 ⇒ TR < 1)' : Math.abs(r - 1) < 0.12 ? 'RESONANCE PEAK (r ≈ 1)!' : 'AMPLIFICATION ZONE', p, true);

  return {
    substitutedFormula: `ω_n = ${wn.toFixed(1)} rad/s (${fn.toFixed(1)} Hz)  |  M = ${M.toFixed(2)}  |  TR = ${TR.toFixed(2)}`,
    readouts: [
      { symbol: 'f_n', label: { en: 'Natural Frequency', hi: 'प्राकृतिक आवृत्ति' }, value: fn.toFixed(1), unit: 'Hz', accent: 'velocity' },
      { symbol: 'M', label: { en: 'Magnification', hi: 'आवर्धन गुणांक' }, value: M.toFixed(2), unit: '×', accent: 'force' },
      { symbol: 'TR', label: { en: 'Transmissibility', hi: 'संचरणशीलता' }, value: TR.toFixed(2), unit: '', accent: 'energy' },
    ],
    graphPoints: magPts,
    graphSecondPoints: trPts,
    graphCurrentPoint: { x: r, y: Math.min(5, M) },
    graphLegend: { primary: 'Magnification M', secondary: 'Transmissibility TR' },
  };
}

// 7. MERCHANT'S ORTHOGONAL METAL CUTTING & TAYLOR TOOL LIFE
function renderMerchantCutting(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, showVectors, state } = rc;
  const V = params.V ?? 80; // m/min
  const alphaDeg = params.alpha ?? 10;
  const rChip = params.rChip ?? 0.45;
  const nTaylor = params.nTaylor ?? 0.25;

  const alphaRad = (alphaDeg * Math.PI) / 180;
  const phiRad = Math.atan((rChip * Math.cos(alphaRad)) / (1 - rChip * Math.sin(alphaRad)));
  const phiDeg = (phiRad * 180) / Math.PI;
  const C = 260; // Taylor constant
  const toolLifeMin = Math.pow(C / V, 1 / nTaylor);
  const Fc = Math.max(250, 920 * (1 - alphaDeg * 0.012) / Math.max(0.3, Math.sin(phiRad)));
  const PcKw = (Fc * V) / 60000;

  state.t = (state.t ?? 0) + (isPlaying ? dt : 0);

  // Workpiece moving right into stationary single-point cutting tool
  const tipX = w * 0.56;
  const tipY = h * 0.56;
  drawHatchRect(ctx, w * 0.08, tipY, w * 0.65, h * 0.26, 'diagonal', p, 0);
  // Uncut chip layer approaching tool tip
  drawHatchRect(ctx, w * 0.08, tipY - 26, tipX - w * 0.08, 26, 'hollow', p, 0);

  // Shear plane line at angle phi
  const shearLen = 58;
  const sEndX = tipX - Math.cos(phiRad) * shearLen;
  const sEndY = tipY - Math.sin(phiRad) * shearLen;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 3;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(sEndX, sEndY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Cutting tool wedge with rake angle alpha
  const rakeX = tipX + Math.sin(alphaRad) * 95;
  const rakeY = tipY - Math.cos(alphaRad) * 95;
  ctx.fillStyle = p.ink;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(rakeX, rakeY);
  ctx.lineTo(tipX + 95, rakeY);
  ctx.lineTo(tipX + 95, tipY - 12);
  ctx.closePath();
  ctx.fill();

  // Flowing chip along rake face
  const chipOff = (state.t * V * 0.5) % 24;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(tipX - 8, tipY - 10);
  ctx.quadraticCurveTo(rakeX - 24, rakeY + 12, rakeX - 42 - chipOff * 0.4, rakeY - 24);
  ctx.stroke();

  if (showVectors) {
    drawVectorArrow(ctx, w * 0.14, tipY + 26, w * 0.34, tipY + 26, p, `V=${V} m/min`, 'solid');
  }

  drawBadge(ctx, w * 0.06, 16, `Shear Angle φ = ${phiDeg.toFixed(1)}°  |  Rake α = ${alphaDeg}°`, p, true);
  drawBadge(ctx, w * 0.06, 46, `Taylor Life T = ${Math.min(9999, toolLifeMin).toFixed(1)} min  |  Power = ${PcKw.toFixed(2)} kW`, p);

  const graphPoints: { x: number; y: number }[] = [];
  for (let vv = 25; vv <= 200; vv += 8) {
    graphPoints.push({ x: vv, y: Math.min(400, Math.pow(C / vv, 1 / nTaylor)) });
  }

  return {
    substitutedFormula: `φ = ${phiDeg.toFixed(1)}°  |  T = (${C}/${V})^(1/${nTaylor}) = ${Math.min(9999, toolLifeMin).toFixed(1)} min`,
    readouts: [
      { symbol: 'φ', label: { en: 'Shear Plane Angle', hi: 'कर्तन तल कोण' }, value: phiDeg.toFixed(1), unit: '°', accent: 'velocity' },
      { symbol: 'T', label: { en: 'Taylor Tool Life', hi: 'टेलर टूल लाइफ' }, value: Math.min(9999, toolLifeMin).toFixed(1), unit: 'min', accent: 'energy' },
      { symbol: 'F_c', label: { en: 'Cutting Force', hi: 'कटिंग बल' }, value: Fc.toFixed(0), unit: 'N', accent: 'force' },
      { symbol: 'P_c', label: { en: 'Cutting Power', hi: 'कटिंग शक्ति' }, value: PcKw.toFixed(2), unit: 'kW', accent: 'momentum' },
    ],
    graphPoints,
    graphCurrentPoint: { x: V, y: Math.min(400, toolLifeMin) },
  };
}

// 8. FLAT ROLLING BITE ANGLE & SHEET-METAL BLANKING
function renderRollingSheetmetal(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, state } = rc;
  const R = params.R ?? 250; // mm
  const mu = params.mu ?? 0.14;
  const dh = params.dh ?? 4; // mm
  const tSheet = params.tSheet ?? 3; // mm

  const dhMax = mu * mu * R;
  const canBite = dh <= dhMax;
  const contactL = Math.sqrt(R * dh);
  const biteDeg = (Math.acos(Math.max(-1, 1 - dh / (2 * R))) * 180) / Math.PI;
  const punchForceKN = (Math.PI * 50 * tSheet * 320) / 1000; // 50mm blank, τ_u=320 MPa

  state.ang = (state.ang ?? 0) + (isPlaying ? dt * 2.2 : 0);

  const cx = w * 0.5;
  const cy = h * 0.52;
  const rollPx = Math.min(w, h) * 0.22;
  const gapHalf = 10;

  // Metal slab entering left (thicker) and exiting right (thinner)
  const inHalf = gapHalf + Math.min(22, dh * 1.5);
  ctx.fillStyle = p.fillSoft;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(w * 0.08, cy - inHalf);
  ctx.lineTo(cx - rollPx * 0.45, cy - inHalf);
  ctx.lineTo(cx, cy - gapHalf);
  ctx.lineTo(w * 0.92, cy - gapHalf);
  ctx.lineTo(w * 0.92, cy + gapHalf);
  ctx.lineTo(cx, cy + gapHalf);
  ctx.lineTo(cx - rollPx * 0.45, cy + inHalf);
  ctx.lineTo(w * 0.08, cy + inHalf);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Top & Bottom rotating rollers
  for (const dir of [-1, 1] as const) {
    ctx.save();
    ctx.translate(cx, cy + dir * (rollPx + gapHalf));
    ctx.rotate(dir * state.ang);
    ctx.fillStyle = p.bg;
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, rollPx, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-rollPx, 0);
    ctx.lineTo(rollPx, 0);
    ctx.moveTo(0, -rollPx);
    ctx.lineTo(0, rollPx);
    ctx.stroke();
    ctx.restore();
  }

  drawBadge(ctx, w * 0.05, 16, canBite ? `BITE OK (Δh=${dh} ≤ Δh_max=${dhMax.toFixed(2)} mm)` : `SLIP! Δh=${dh} > Δh_max=${dhMax.toFixed(2)} mm`, p, !canBite);
  drawBadge(ctx, w * 0.05, h - 38, `Contact Arc L = ${contactL.toFixed(1)} mm  |  50mm Blanking Force = ${punchForceKN.toFixed(0)} kN`, p);

  const graphPoints: { x: number; y: number }[] = [];
  for (let m = 0.05; m <= 0.35; m += 0.015) {
    graphPoints.push({ x: m, y: m * m * R });
  }

  return {
    substitutedFormula: `Δh_max = ${mu}² × ${R} = ${dhMax.toFixed(2)} mm  |  L = √(RΔh) = ${contactL.toFixed(1)} mm`,
    readouts: [
      { symbol: 'Δh_max', label: { en: 'Max Unaided Draft', hi: 'अधिकतम ड्राफ्ट' }, value: dhMax.toFixed(2), unit: 'mm', accent: 'force' },
      { symbol: 'L', label: { en: 'Contact Arc Length', hi: 'संपर्क चाप लंबाई' }, value: contactL.toFixed(1), unit: 'mm', accent: 'velocity' },
      { symbol: 'α', label: { en: 'Bite Angle', hi: 'प्रवेश कोण' }, value: biteDeg.toFixed(1), unit: '°', accent: 'momentum' },
      { symbol: 'F_p', label: { en: 'Blanking Force', hi: 'ब्लैंकिंग बल' }, value: punchForceKN.toFixed(0), unit: 'kN', accent: 'energy' },
    ],
    graphPoints,
    graphCurrentPoint: { x: mu, y: dhMax },
  };
}

// 9. CHVORINOV CASTING SOLIDIFICATION & ARC WELDING
function renderCastingWelding(rc: SimRenderContext, p: CanvasPalette): LiveSimTelemetry {
  const { ctx, width: w, height: h, params, dt, isPlaying, state } = rc;
  const a = params.a ?? 10; // cm cube side
  const Varc = params.Varc ?? 24;
  const Iarc = params.Iarc ?? 200;
  const vWeld = params.vWeld ?? 5; // mm/s

  const modulus = a / 6; // cm (V/A = a³/6a²)
  const kMold = 2.4; // min/cm²
  const tSolid = kMold * modulus * modulus; // min
  const Hnet = (0.8 * Varc * Iarc) / vWeld; // J/mm

  state.t = (state.t ?? 0) + (isPlaying ? dt : 0);
  const freezeFrac = (Math.sin(state.t * 1.1) * 0.5 + 0.5);

  // Left: Sand Mold Cube Casting freezing from outside inward
  const mx = w * 0.14;
  const my = h * 0.24;
  const mSize = Math.min(w * 0.28, h * 0.52);
  drawHatchRect(ctx, mx - 18, my - 18, mSize + 36, mSize + 36, 'diagonal', p, 4);
  // Solidified shell
  drawHatchRect(ctx, mx, my, mSize, mSize, 'solid', p, 0);
  // Shrinking molten core
  const coreSize = Math.max(8, mSize * (1 - 0.72 * freezeFrac));
  ctx.fillStyle = p.bg;
  ctx.fillRect(mx + (mSize - coreSize) / 2, my + (mSize - coreSize) / 2, coreSize, coreSize);

  drawBadge(ctx, mx - 14, my + mSize + 26, `Chvorinov t_s = ${tSolid.toFixed(1)} min`, p, true);

  // Right: Arc Welding Torch travelling across plate
  const wx = w * 0.54;
  const wy = h * 0.64;
  const ww = w * 0.38;
  drawHatchRect(ctx, wx, wy, ww, 32, 'cross', p, 2);

  const torchX = wx + 24 + ((state.t * vWeld * 12) % (ww - 48));
  // Weld bead behind torch
  ctx.fillStyle = p.ink;
  ctx.fillRect(wx + 4, wy - 6, torchX - wx - 4, 8);
  // Electrode & Arc sparks
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(torchX + 26, wy - 76);
  ctx.lineTo(torchX, wy - 14);
  ctx.stroke();

  // Arc flare
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(torchX, wy - 12);
    ctx.lineTo(torchX + i * 7, wy - 1);
    ctx.stroke();
  }

  drawBadge(ctx, wx, 18, `Arc Heat Input H = ${Hnet.toFixed(0)} J/mm (η=0.8)`, p, true);
  drawBadge(ctx, wx, 48, `V=${Varc}V · I=${Iarc}A · v=${vWeld} mm/s`, p);

  const graphPoints: { x: number; y: number }[] = [];
  for (let aa = 4; aa <= 20; aa += 1) {
    graphPoints.push({ x: aa, y: kMold * Math.pow(aa / 6, 2) });
  }

  return {
    substitutedFormula: `t_s = k(a/6)² = ${tSolid.toFixed(2)} min  |  H_weld = ${Hnet.toFixed(0)} J/mm`,
    readouts: [
      { symbol: 't_s', label: { en: 'Solidification Time', hi: 'ठोसीकरण समय' }, value: tSolid.toFixed(2), unit: 'min', accent: 'energy' },
      { symbol: 'V/A', label: { en: 'Casting Modulus', hi: 'कास्टिंग मॉड्यूलस' }, value: modulus.toFixed(2), unit: 'cm', accent: 'momentum' },
      { symbol: 'H_net', label: { en: 'Weld Heat Input', hi: 'वेल्ड ऊष्मा इनपुट' }, value: Hnet.toFixed(0), unit: 'J/mm', accent: 'force' },
      { symbol: 'P_arc', label: { en: 'Arc Power', hi: 'आर्क शक्ति' }, value: ((Varc * Iarc) / 1000).toFixed(2), unit: 'kW', accent: 'velocity' },
    ],
    graphPoints,
    graphCurrentPoint: { x: a, y: tSolid },
  };
}
