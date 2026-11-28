import { LiveSimTelemetry, ThemeMode } from '../types/physics';
import { drawGrid, getCanvasPalette } from '../utils/canvasHelpers';
import { stepAndRenderThermalFluid } from './mechThermalFluidEngines';
import { stepAndRenderDesignMech } from './mechDesignMechEngines';
import { stepAndRenderMachinesProd } from './mechMachinesProdEngines';

export interface SimRenderContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  simId: string;
  params: Record<string, number>;
  dt: number;
  isPlaying: boolean;
  showVectors: boolean;
  showGrid: boolean;
  theme: ThemeMode;
  state: Record<string, any>;
}

export function resetBuiltinState(state: Record<string, any>) {
  Object.keys(state).forEach((k) => delete state[k]);
}

export function stepAndRenderBuiltinSim(rc: SimRenderContext): LiveSimTelemetry {
  const { ctx, width, height, showGrid, theme } = rc;
  const palette = getCanvasPalette(theme);

  ctx.save();
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, width, height);

  if (showGrid) {
    drawGrid(ctx, width, height, palette, 44);
  }

  const telemetry =
    stepAndRenderMachinesProd(rc, palette) ??
    stepAndRenderDesignMech(rc, palette) ??
    stepAndRenderThermalFluid(rc, palette) ??
    stepAndRenderMachinesProd({ ...rc, simId: 'otto-diesel-cycle' }, palette)!;

  ctx.restore();
  return telemetry;
}
