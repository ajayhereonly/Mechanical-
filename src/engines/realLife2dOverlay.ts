import { LanguageMode, LiveSimTelemetry, PhysicsSimulation, ThemeMode } from '../types/physics';
import { getRealLifeScenario } from '../data/realLifeScenarios';
import { getBilingualPrimary } from '../utils/bilingual';

/**
 * Draws crisp Pure B&W 2D Plant / Machine Real-Life Example overlays
 * when SceneMode === 'reallife'.
 */
export function drawRealLife2DOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  sim: PhysicsSimulation,
  params: Record<string, number>,
  telemetry: LiveSimTelemetry | null,
  t: number,
  theme: ThemeMode,
  lang: LanguageMode
): boolean {
  const isDark = theme === 'dark';
  const fg = isDark ? '#FFFFFF' : '#000000';
  const bg = isDark ? '#000000' : '#FFFFFF';
  const muted = isDark ? '#A3A3A3' : '#525252';
  const scenario = getRealLifeScenario(sim);
  const titleText = getBilingualPrimary(scenario.title, lang);

  const drawScenarioHeader = () => {
    ctx.save();
    ctx.fillStyle = bg;
    ctx.strokeStyle = fg;
    ctx.lineWidth = 1.8;
    const padX = 12;
    ctx.font = '700 12px "IBM Plex Mono", monospace';
    const label = `PLANT / MACHINE · ${titleText}`;
    const tw = Math.min(w - 24, ctx.measureText(label).width + 22);
    ctx.fillRect(padX, 10, tw, 24);
    ctx.strokeRect(padX, 10, tw, 24);
    ctx.fillStyle = fg;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, padX + 10, 22, tw - 18);
    ctx.restore();
  };

  // Flagship Plant 2D Mode for Otto/Diesel: Automotive Tachometer + 4-Cylinder Firing Order
  if (sim.id === 'otto-diesel-cycle') {
    ctx.save();
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const r = params.r ?? 9;
    const rpm = params.rpm ?? 2400;
    const eta = (1 - 1 / Math.pow(r, (params.gamma ?? 1.4) - 1)) * 100;

    // 4-Cylinder inline engine block (Firing order 1-3-4-2)
    const bx = w * 0.08;
    const by = h * 0.24;
    const bw = w * 0.48;
    const bh = h * 0.56;
    ctx.strokeStyle = fg;
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, by, bw, bh);

    const phases = [0, Math.PI, Math.PI, 0];
    const firingOrder = ['CYL 1', 'CYL 2', 'CYL 3', 'CYL 4'];
    const cylStep = bw / 4;
    const ang = t * (rpm / 350);

    for (let i = 0; i < 4; i++) {
      const cx = bx + cylStep * (i + 0.5);
      const pY = by + 40 + (0.5 - 0.5 * Math.cos(ang + phases[i])) * (bh - 96);
      ctx.strokeStyle = muted;
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 20, by + 16, 40, bh - 32);

      // Piston crown
      ctx.fillStyle = fg;
      ctx.fillRect(cx - 17, pY, 34, 24);

      ctx.fillStyle = fg;
      ctx.font = '700 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(firingOrder[i], cx, by + bh + 18);
    }

    // Right: Analog Automotive RPM Tachometer Gauge
    const gx = w * 0.77;
    const gy = h * 0.54;
    const gr = Math.min(w * 0.17, h * 0.3);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, Math.PI * 0.75, Math.PI * 2.25);
    ctx.stroke();

    const frac = Math.min(1, rpm / 6000);
    const needleAng = Math.PI * 0.75 + frac * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + Math.cos(needleAng) * (gr - 12), gy + Math.sin(needleAng) * (gr - 12));
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.font = '700 18px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${rpm} RPM`, gx, gy + gr * 0.52);
    ctx.font = '700 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = muted;
    ctx.fillText(`r=${r}:1 · η=${eta.toFixed(1)}% · Firing 1-3-4-2`, gx, gy + gr * 0.78);

    drawScenarioHeader();
    ctx.restore();
    return true;
  }

  // For all other ME simulations, keep the crisp 2D blueprint running underneath + add Industrial Plant Context Strip
  drawScenarioHeader();
  if (telemetry?.readouts?.[0]) {
    const r0 = telemetry.readouts[0];
    ctx.save();
    ctx.font = '700 11px "IBM Plex Mono", monospace';
    const badge = `LIVE PLANT: ${r0.symbol} = ${r0.value} ${r0.unit}`;
    const bw = ctx.measureText(badge).width + 16;
    ctx.fillStyle = fg;
    ctx.fillRect(w - bw - 12, 10, bw, 24);
    ctx.fillStyle = bg;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(badge, w - bw - 4, 22);
    ctx.restore();
  }
  return false;
}
