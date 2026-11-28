import { LanguageMode, LiveSimTelemetry, PhysicsSimulation, ThemeMode } from '../types/physics';
import { getBilingualPrimary } from './bilingual';

export interface SnapshotOptions {
  stageElement: HTMLElement | null;
  simulation: PhysicsSimulation;
  params: Record<string, number>;
  telemetry: LiveSimTelemetry | null;
  theme: ThemeMode;
  language: LanguageMode;
}

/**
 * 100% offline monochrome high-DPI PNG Lab Snapshot compositor.
 * Composites the live 2D/3D stage canvas + any Chalkboard strokes with a
 * study-note header (title + formula) and footer (live parameters & readouts).
 */
export async function captureAndSaveLabSnapshot(opts: SnapshotOptions): Promise<{
  ok: boolean;
  shared: boolean;
  filename: string;
}> {
  const { stageElement, simulation, params, telemetry, theme, language } = opts;
  const filename = `MechaniLive-${simulation.id}-${Date.now()}.png`;
  if (!stageElement) {
    return { ok: false, shared: false, filename };
  }

  const canvases = Array.from(stageElement.querySelectorAll('canvas'));
  if (canvases.length === 0) {
    return { ok: false, shared: false, filename };
  }

  const primaryCanvas = canvases[0];
  const rect = primaryCanvas.getBoundingClientRect();
  const stageW = Math.max(640, Math.round(rect.width * 2));
  const stageH = Math.max(360, Math.round(rect.height * 2));

  const headerH = 112;
  const footerH = 128;
  const pad = 28;
  const totalW = stageW + pad * 2;
  const totalH = headerH + stageH + footerH + pad * 2;

  const out = document.createElement('canvas');
  out.width = totalW;
  out.height = totalH;
  const ctx = out.getContext('2d');
  if (!ctx) return { ok: false, shared: false, filename };

  const isDark = theme === 'dark';
  const bg = isDark ? '#000000' : '#ffffff';
  const fg = isDark ? '#ffffff' : '#000000';
  const muted = isDark ? '#a3a3a3' : '#525252';

  // Background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, totalW, totalH);

  // Outer crisp frame
  ctx.strokeStyle = fg;
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, totalW - 24, totalH - 24);

  // Header: Brand + Simulation Title + Formula
  ctx.fillStyle = fg;
  ctx.font = '800 28px "Plus Jakarta Sans", system-ui, sans-serif';
  const titleText = getBilingualPrimary(simulation.title, language);
  ctx.fillText(titleText, pad, 56, totalW - pad * 2 - 210);

  ctx.font = '700 20px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillStyle = muted;
  ctx.textAlign = 'right';
  ctx.fillText('MechaniLive · Offline Note', totalW - pad, 52);
  ctx.textAlign = 'left';

  ctx.fillStyle = fg;
  ctx.font = '700 22px "IBM Plex Mono", ui-monospace, monospace';
  const formulaLine = telemetry?.substitutedFormula || simulation.formulaDisplay;
  ctx.fillText(formulaLine, pad, 94, totalW - pad * 2);

  // Divider below header
  ctx.beginPath();
  ctx.moveTo(pad, headerH);
  ctx.lineTo(totalW - pad, headerH);
  ctx.lineWidth = 2;
  ctx.strokeStyle = fg;
  ctx.stroke();

  // Stage box
  const stageY = headerH + pad * 0.5;
  ctx.fillStyle = bg;
  ctx.fillRect(pad, stageY, stageW, stageH);

  // Composite primary 2D/3D canvas + chalkboard overlay canvases in DOM order
  for (const c of canvases) {
    try {
      if (c.width > 0 && c.height > 0) {
        ctx.drawImage(c, pad, stageY, stageW, stageH);
      }
    } catch {
      // Ignore tainted/unready canvas layers
    }
  }

  ctx.strokeStyle = fg;
  ctx.lineWidth = 3;
  ctx.strokeRect(pad, stageY, stageW, stageH);

  // Footer: Parameters & Live Readouts
  const footTop = stageY + stageH + 34;
  const paramSummary = simulation.variables
    .map((v) => `${v.symbol}=${params[v.key] ?? v.defaultValue}${v.unit ? ` ${v.unit}` : ''}`)
    .join('   ·   ');

  ctx.fillStyle = muted;
  ctx.font = '600 18px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(`PARAMS: ${paramSummary}`, pad, footTop, totalW - pad * 2);

  const readoutSummary = (telemetry?.readouts ?? [])
    .slice(0, 4)
    .map((r) => `${r.symbol} = ${r.value}${r.unit ? ` ${r.unit}` : ''}`)
    .join('   |   ');

  ctx.fillStyle = fg;
  ctx.font = '700 20px "IBM Plex Mono", ui-monospace, monospace';
  if (readoutSummary) {
    ctx.fillText(`LIVE: ${readoutSummary}`, pad, footTop + 36, totalW - pad * 2);
  }

  ctx.fillStyle = muted;
  ctx.font = '500 16px "IBM Plex Mono", ui-monospace, monospace';
  const stamp = new Date().toLocaleString();
  ctx.fillText(`Saved offline · ${stamp}`, pad, footTop + 72);

  const blob: Blob | null = await new Promise((resolve) => out.toBlob(resolve, 'image/png'));
  if (!blob) return { ok: false, shared: false, filename };

  // Prefer native Android/iOS Share Sheet if supported with File sharing
  try {
    const file = new File([blob], filename, { type: 'image/png' });
    const nav = navigator as Navigator & {
      canShare?: (data: { files?: File[] }) => boolean;
    };
    if (typeof nav.share === 'function' && typeof nav.canShare === 'function' && nav.canShare({ files: [file] })) {
      await nav.share({
        title: `${titleText} — MechaniLive Note`,
        text: `${titleText} (${simulation.formulaDisplay})`,
        files: [file],
      });
      return { ok: true, shared: true, filename };
    }
  } catch (err) {
    // If user cancelled share sheet, treat gracefully without error download
    if (err instanceof Error && err.name === 'AbortError') {
      return { ok: false, shared: false, filename };
    }
  }

  // Direct offline PNG download fallback
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return { ok: true, shared: false, filename };
}
