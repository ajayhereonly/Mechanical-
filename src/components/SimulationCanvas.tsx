import { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize, Minus, Plus } from 'lucide-react';
import {
  ChalkStroke,
  ChalkTone,
  DrawingTool,
  LanguageMode,
  LiveSimTelemetry,
  PhysicsSimulation,
  SceneMode,
  ThemeMode,
} from '../types/physics';
import { resetBuiltinState, stepAndRenderBuiltinSim } from '../engines/builtinEngines';
import { stepAndRenderCustomSim } from '../engines/customParametricEngine';
import { drawRealLife2DOverlay } from '../engines/realLife2dOverlay';
import { ChalkboardOverlay } from './ChalkboardOverlay';
import { stopPhysicsAudio, syncPhysicsAudioFrame } from '../utils/physicsAudio';

interface SimulationCanvasProps {
  simulation: PhysicsSimulation;
  params: Record<string, number>;
  isPlaying: boolean;
  simSpeed: number;
  showVectors: boolean;
  showGrid: boolean;
  strobeEnabled?: boolean;
  strobeInterval?: number;
  strobeClearToken?: number;
  theme: ThemeMode;
  language?: LanguageMode;
  sceneMode?: SceneMode;
  resetToken: number;
  stepToken: number;
  isDrawing: boolean;
  drawTool: DrawingTool;
  drawTone: ChalkTone;
  strokes: ChalkStroke[];
  onAddStroke: (stroke: ChalkStroke) => void;
  onTelemetry: (t: LiveSimTelemetry) => void;
  onSaveSnapshot?: () => void;
  tall?: boolean;
  fillHeight?: boolean;
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 4.0;
const MAX_STROBE_GHOSTS = 10;

function screenToStage(
  screenX: number,
  screenY: number,
  width: number,
  height: number,
  view: { scale: number; panX: number; panY: number }
) {
  const cx = width / 2;
  const cy = height / 2;
  return {
    x: (screenX - cx - view.panX) / view.scale + cx,
    y: (screenY - cy - view.panY) / view.scale + cy,
  };
}

export function SimulationCanvas({
  simulation,
  params,
  isPlaying,
  simSpeed,
  showVectors,
  showGrid,
  strobeEnabled = false,
  strobeInterval = 0.22,
  strobeClearToken = 0,
  theme,
  language = 'en',
  sceneMode = 'lab',
  resetToken,
  stepToken,
  isDrawing,
  drawTool,
  drawTone,
  strokes,
  onAddStroke,
  onTelemetry,
  tall = false,
  fillHeight = false,
}: SimulationCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<Record<string, any>>({});
  const simTimeRef = useRef(0);
  const sizeRef = useRef<{ width: number; height: number }>({ width: 720, height: 420 });

  // Native Canvas Zoom & Pan state (50% zoom-out to 400% vector-sharp zoom-in)
  const [zoomUi, setZoomUi] = useState(1);
  const viewRef = useRef<{ scale: number; panX: number; panY: number }>({
    scale: 1,
    panX: 0,
    panY: 0,
  });

  // 2D Slow-Motion Strobe Ghosts (controlled externally via collapsible Tools drawer)
  const strobeConfigRef = useRef({ active: false, interval: 0.22 });
  strobeConfigRef.current = { active: strobeEnabled, interval: strobeInterval };

  const strobeFramesRef = useRef<HTMLCanvasElement[]>([]);
  const strobeAccumRef = useRef(0);
  const rawBufferRef = useRef<HTMLCanvasElement | null>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number }>({ time: 0, x: 0, y: 0 });

  const gestureRef = useRef<{
    mode: 'none' | 'pan' | 'pinch';
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
    startDist: number;
    startScale: number;
    pinchStageX: number;
    pinchStageY: number;
  }>({
    mode: 'none',
    startX: 0,
    startY: 0,
    startPanX: 0,
    startPanY: 0,
    startDist: 0,
    startScale: 1,
    pinchStageX: 0,
    pinchStageY: 0,
  });

  const propsRef = useRef({
    simulation,
    params,
    isPlaying,
    simSpeed,
    showVectors,
    showGrid,
    theme,
    language,
    sceneMode,
    isDrawing,
    fillHeight,
    onTelemetry,
  });
  propsRef.current = {
    simulation,
    params,
    isPlaying,
    simSpeed,
    showVectors,
    showGrid,
    theme,
    language,
    sceneMode,
    isDrawing,
    fillHeight,
    onTelemetry,
  };

  const clearStrobeGhosts = useCallback(() => {
    strobeFramesRef.current = [];
    strobeAccumRef.current = 0;
  }, []);

  const clampView = useCallback((scale: number, panX: number, panY: number) => {
    const clampedScale = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, scale));
    if (Math.abs(clampedScale - 1) <= 0.015) {
      return { scale: 1, panX: 0, panY: 0 };
    }
    const { width, height } = sizeRef.current;
    const maxPanX =
      clampedScale > 1
        ? (width * (clampedScale - 1)) / 2 + width * 0.15
        : width * 0.28;
    const maxPanY =
      clampedScale > 1
        ? (height * (clampedScale - 1)) / 2 + height * 0.15
        : height * 0.28;
    return {
      scale: clampedScale,
      panX: Math.max(-maxPanX, Math.min(maxPanX, panX)),
      panY: Math.max(-maxPanY, Math.min(maxPanY, panY)),
    };
  }, []);

  const applyView = useCallback(
    (nextScale: number, nextPanX: number, nextPanY: number) => {
      const clamped = clampView(nextScale, nextPanX, nextPanY);
      viewRef.current = clamped;
      setZoomUi(Math.round(clamped.scale * 100) / 100);
    },
    [clampView]
  );

  const handleZoomStep = useCallback(
    (delta: number) => {
      const cur = viewRef.current;
      const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((cur.scale + delta).toFixed(2))));
      const ratio = cur.scale > 0.01 ? next / cur.scale : 1;
      applyView(next, cur.panX * ratio, cur.panY * ratio);
    },
    [applyView]
  );

  const handleResetZoom = useCallback(() => {
    applyView(1, 0, 0);
  }, [applyView]);

  // Reset zoom & strobe buffer when switching simulations
  useEffect(() => {
    applyView(1, 0, 0);
    clearStrobeGhosts();
  }, [simulation.id, applyView, clearStrobeGhosts]);

  // Clear strobe ghosts when theme/mode/clear token changes or strobe disabled
  useEffect(() => {
    if (!strobeEnabled) {
      clearStrobeGhosts();
    } else {
      strobeAccumRef.current = strobeInterval;
    }
  }, [strobeEnabled, strobeInterval, strobeClearToken, theme, sceneMode, clearStrobeGhosts]);

  useEffect(() => {
    resetBuiltinState(stateRef.current);
    simTimeRef.current = 0;
    clearStrobeGhosts();
    stopPhysicsAudio();
  }, [simulation.id, resetToken, clearStrobeGhosts]);

  // Non-passive touch pinch-to-zoom (50%–400%), drag pan, double-tap & wheel zoom
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const getTouchDist = (t1: Touch, t2: Touch) =>
      Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

    const getLocalPoint = (clientX: number, clientY: number) => {
      const rect = el.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    const onTouchStart = (e: TouchEvent) => {
      if (propsRef.current.isDrawing) return;
      if ((e.target as HTMLElement)?.closest('button')) return;

      if (e.touches.length === 2) {
        const d = getTouchDist(e.touches[0], e.touches[1]);
        const midClientX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const midClientY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        const midLocal = getLocalPoint(midClientX, midClientY);
        const { width, height } = sizeRef.current;
        const stageAnchor = screenToStage(midLocal.x, midLocal.y, width, height, viewRef.current);
        gestureRef.current = {
          mode: 'pinch',
          startX: midLocal.x,
          startY: midLocal.y,
          startPanX: viewRef.current.panX,
          startPanY: viewRef.current.panY,
          startDist: Math.max(10, d),
          startScale: viewRef.current.scale,
          pinchStageX: stageAnchor.x,
          pinchStageY: stageAnchor.y,
        };
        return;
      }

      if (e.touches.length === 1) {
        const local = getLocalPoint(e.touches[0].clientX, e.touches[0].clientY);
        const { width, height } = sizeRef.current;

        // Double-tap quick toggle (100% <-> 200% centered on tap)
        const now = performance.now();
        const prevTap = lastTapRef.current;
        if (
          now - prevTap.time < 300 &&
          Math.hypot(local.x - prevTap.x, local.y - prevTap.y) < 36
        ) {
          lastTapRef.current = { time: 0, x: 0, y: 0 };
          if (Math.abs(viewRef.current.scale - 1) > 0.05) {
            applyView(1, 0, 0);
          } else {
            const targetScale = 2;
            const cx = width / 2;
            const cy = height / 2;
            applyView(targetScale, (cx - local.x) * (targetScale - 1), (cy - local.y) * (targetScale - 1));
          }
          return;
        }
        lastTapRef.current = { time: now, x: local.x, y: local.y };

        // Pan when zoomed in or zoomed out
        if (Math.abs(viewRef.current.scale - 1) > 0.02) {
          gestureRef.current = {
            mode: 'pan',
            startX: e.touches[0].clientX,
            startY: e.touches[0].clientY,
            startPanX: viewRef.current.panX,
            startPanY: viewRef.current.panY,
            startDist: 0,
            startScale: viewRef.current.scale,
            pinchStageX: 0,
            pinchStageY: 0,
          };
        }
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (propsRef.current.isDrawing) return;
      const g = gestureRef.current;

      if (g.mode === 'pinch' && e.touches.length === 2) {
        e.preventDefault();
        const dist = getTouchDist(e.touches[0], e.touches[1]);
        const midClientX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const midClientY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        const midLocal = getLocalPoint(midClientX, midClientY);
        const { width, height } = sizeRef.current;
        const nextScale = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, g.startScale * (dist / g.startDist)));
        const cx = width / 2;
        const cy = height / 2;
        const nextPanX = midLocal.x - cx - (g.pinchStageX - cx) * nextScale;
        const nextPanY = midLocal.y - cy - (g.pinchStageY - cy) * nextScale;
        applyView(nextScale, nextPanX, nextPanY);
      } else if (g.mode === 'pan' && e.touches.length === 1 && Math.abs(viewRef.current.scale - 1) > 0.02) {
        e.preventDefault();
        const dx = e.touches[0].clientX - g.startX;
        const dy = e.touches[0].clientY - g.startY;
        applyView(viewRef.current.scale, g.startPanX + dx, g.startPanY + dy);
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 0) {
        gestureRef.current.mode = 'none';
      } else if (e.touches.length === 1 && Math.abs(viewRef.current.scale - 1) > 0.02 && gestureRef.current.mode === 'pinch') {
        gestureRef.current = {
          mode: 'pan',
          startX: e.touches[0].clientX,
          startY: e.touches[0].clientY,
          startPanX: viewRef.current.panX,
          startPanY: viewRef.current.panY,
          startDist: 0,
          startScale: viewRef.current.scale,
          pinchStageX: 0,
          pinchStageY: 0,
        };
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey && !propsRef.current.fillHeight) return;
      e.preventDefault();
      const local = getLocalPoint(e.clientX, e.clientY);
      const { width, height } = sizeRef.current;
      const cur = viewRef.current;
      const anchor = screenToStage(local.x, local.y, width, height, cur);
      const step = e.deltaY < 0 ? 0.18 : -0.18;
      const nextScale = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((cur.scale + step).toFixed(2))));
      const cx = width / 2;
      const cy = height / 2;
      const nextPanX = local.x - cx - (anchor.x - cx) * nextScale;
      const nextPanY = local.y - cy - (anchor.y - cy) * nextScale;
      applyView(nextScale, nextPanX, nextPanY);
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchEnd, { passive: true });
    el.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
      el.removeEventListener('wheel', onWheel);
    };
  }, [applyView]);

  // Desktop mouse drag panning when zoomed
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDrawing) return;
    if ((e.target as HTMLElement)?.closest('button')) return;
    if (Math.abs(viewRef.current.scale - 1) <= 0.02) return;
    gestureRef.current = {
      mode: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      startPanX: viewRef.current.panX,
      startPanY: viewRef.current.panY,
      startDist: 0,
      startScale: viewRef.current.scale,
      pinchStageX: 0,
      pinchStageY: 0,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDrawing || gestureRef.current.mode !== 'pan') return;
    const dx = e.clientX - gestureRef.current.startX;
    const dy = e.clientY - gestureRef.current.startY;
    applyView(viewRef.current.scale, gestureRef.current.startPanX + dx, gestureRef.current.startPanY + dy);
  };

  const handleMouseUp = () => {
    if (gestureRef.current.mode === 'pan') {
      gestureRef.current.mode = 'none';
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDrawing) return;
    if ((e.target as HTMLElement)?.closest('button')) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    const { width, height } = sizeRef.current;

    if (Math.abs(viewRef.current.scale - 1) > 0.05) {
      applyView(1, 0, 0);
    } else {
      const targetScale = 2;
      const cx = width / 2;
      const cy = height / 2;
      applyView(targetScale, (cx - localX) * (targetScale - 1), (cy - localY) * (targetScale - 1));
    }
  };

  const renderSimulationOntoContext = (
    targetCtx: CanvasRenderingContext2D,
    width: number,
    height: number,
    dt: number,
    forcePlaying?: boolean
  ) => {
    const p = propsRef.current;
    const playing = forcePlaying ?? p.isPlaying;
    const telemetry = p.simulation.isCustom
      ? stepAndRenderCustomSim({
          ctx: targetCtx,
          width,
          height,
          sim: p.simulation,
          params: p.params,
          dt,
          isPlaying: playing,
          showVectors: p.showVectors,
          showGrid: p.showGrid,
          theme: p.theme,
          state: stateRef.current,
        })
      : stepAndRenderBuiltinSim({
          ctx: targetCtx,
          width,
          height,
          simId: p.simulation.id,
          params: p.params,
          dt,
          isPlaying: playing,
          showVectors: p.showVectors,
          showGrid: p.showGrid,
          theme: p.theme,
          state: stateRef.current,
        });

    if (p.sceneMode === 'reallife') {
      drawRealLife2DOverlay(
        targetCtx,
        width,
        height,
        p.simulation,
        p.params,
        telemetry,
        simTimeRef.current,
        p.theme,
        p.language
      );
    }
    return telemetry;
  };

  const renderFrameWithTransform = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    dt: number,
    forcePlaying?: boolean
  ) => {
    const dpr = window.devicePixelRatio || 1;
    const p = propsRef.current;
    const { scale, panX, panY } = viewRef.current;
    const strobeCfg = strobeConfigRef.current;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = p.theme === 'dark' ? '#000000' : '#ffffff';
    ctx.fillRect(0, 0, width, height);

    if (scale < 0.985) {
      ctx.save();
      ctx.strokeStyle = p.theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < width; gx += 24) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      for (let gy = 0; gy < height; gy += 24) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }
      ctx.restore();
    }

    let telemetry: LiveSimTelemetry;

    ctx.save();
    if (Math.abs(scale - 1) > 0.001 || Math.abs(panX) > 0.5 || Math.abs(panY) > 0.5) {
      ctx.translate(width / 2 + panX, height / 2 + panY);
      ctx.scale(scale, scale);
      ctx.translate(-width / 2, -height / 2);
    }

    if (strobeCfg.active) {
      let rawBuf = rawBufferRef.current;
      const bw = Math.max(1, Math.round(width));
      const bh = Math.max(1, Math.round(height));
      if (!rawBuf) {
        rawBuf = document.createElement('canvas');
        rawBufferRef.current = rawBuf;
      }
      if (rawBuf.width !== bw || rawBuf.height !== bh) {
        rawBuf.width = bw;
        rawBuf.height = bh;
      }
      const rawCtx = rawBuf.getContext('2d');
      if (rawCtx) {
        rawCtx.setTransform(1, 0, 0, 1, 0, 0);
        rawCtx.fillStyle = p.theme === 'dark' ? '#000000' : '#ffffff';
        rawCtx.fillRect(0, 0, bw, bh);
        telemetry = renderSimulationOntoContext(rawCtx, bw, bh, dt, forcePlaying);

        if (dt > 0) {
          strobeAccumRef.current += dt;
          if (strobeAccumRef.current >= strobeCfg.interval) {
            strobeAccumRef.current = 0;
            const snap = document.createElement('canvas');
            snap.width = bw;
            snap.height = bh;
            const sCtx = snap.getContext('2d');
            if (sCtx) {
              sCtx.drawImage(rawBuf, 0, 0);
              const frames = strobeFramesRef.current;
              frames.push(snap);
              if (frames.length > MAX_STROBE_GHOSTS) {
                frames.shift();
              }
            }
          }
        }

        ctx.drawImage(rawBuf, 0, 0, width, height);

        const ghosts = strobeFramesRef.current;
        if (ghosts.length > 0) {
          ctx.save();
          ctx.globalCompositeOperation = p.theme === 'dark' ? 'screen' : 'multiply';
          for (let i = 0; i < ghosts.length; i++) {
            const frac = (i + 1) / ghosts.length;
            ctx.globalAlpha = 0.08 + frac * 0.28;
            ctx.drawImage(ghosts[i], 0, 0, width, height);
          }
          ctx.restore();
        }
      } else {
        telemetry = renderSimulationOntoContext(ctx, width, height, dt, forcePlaying);
      }
    } else {
      telemetry = renderSimulationOntoContext(ctx, width, height, dt, forcePlaying);
    }

    if (scale < 0.985) {
      ctx.strokeStyle = p.theme === 'dark' ? '#ffffff' : '#000000';
      ctx.lineWidth = 1.5 / scale;
      ctx.strokeRect(0, 0, width, height);
    }
    ctx.restore();

    ctx.restore();
    return telemetry;
  };

  // Stable ref so ResizeObserver can synchronously redraw without clearing to blank
  const renderFnRef = useRef(renderFrameWithTransform);
  renderFnRef.current = renderFrameWithTransform;

  useEffect(() => {
    if (stepToken === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = sizeRef.current;
    const p = propsRef.current;
    const telemetry = renderFnRef.current(ctx, width, height, (1 / 30) * p.simSpeed, true);
    p.onTelemetry(telemetry);
  }, [stepToken]);

  // FLICKER-FREE ResizeObserver: guard dimension changes > 1px AND redraw synchronously right after resize!
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      const dpr = window.devicePixelRatio || 1;
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);

      sizeRef.current = { width: rect.width, height: rect.height };

      if (Math.abs(canvas.width - targetW) <= 1 && Math.abs(canvas.height - targetH) <= 1) {
        return;
      }

      canvas.width = targetW;
      canvas.height = targetH;

      // Immediately repaint synchronously so changing canvas.width NEVER flashes a blank frame!
      const ctx = canvas.getContext('2d');
      if (ctx) {
        renderFnRef.current(ctx, rect.width, rect.height, 0, false);
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(container);
    return () => observer.disconnect();
  }, [tall, fillHeight]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let lastTelemetryEmit = 0;

    const loop = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const { width, height } = sizeRef.current;
          const p = propsRef.current;
          const dt = p.isPlaying ? rawDt * p.simSpeed : 0;
          simTimeRef.current += dt;

          const telemetry = renderFnRef.current(ctx, width, height, dt);

          syncPhysicsAudioFrame(
            p.simulation.id,
            simTimeRef.current,
            dt,
            p.params,
            p.isPlaying,
            p.simSpeed
          );

          if (now - lastTelemetryEmit >= 65) {
            lastTelemetryEmit = now;
            p.onTelemetry(telemetry);
          }
        }
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      stopPhysicsAudio();
      cancelAnimationFrame(rafId);
    };
  }, []);

  const zoomPct = Math.round(zoomUi * 100);
  const isZoomedOrScaled = Math.abs(zoomUi - 1) > 0.02;

  return (
    <div
      ref={containerRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onDoubleClick={handleDoubleClick}
      className={`relative w-full overflow-hidden border-2 border-black dark:border-white bg-white dark:bg-black select-none touch-none ${
        isZoomedOrScaled && !isDrawing ? 'cursor-grab active:cursor-grabbing' : ''
      } ${
        fillHeight
          ? 'h-full rounded-none border-0'
          : tall
            ? 'rounded-xl h-[58vh] min-h-[420px] max-h-[680px]'
            : 'rounded-xl h-[360px] sm:h-[420px] lg:h-[470px]'
      }`}
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
      <ChalkboardOverlay
        active={isDrawing}
        tool={drawTool}
        tone={drawTone}
        theme={theme}
        strokes={strokes}
        onAddStroke={onAddStroke}
      />

      {/* Minimal Bottom-Right Monochrome Zoom Pill (50%–400%) — Zero Top Clutter */}
      <div className="absolute bottom-2 right-2 z-20 inline-flex items-center rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black overflow-hidden no-print">
        <button
          type="button"
          onClick={() => handleZoomStep(-0.25)}
          disabled={zoomUi <= MIN_ZOOM + 0.01}
          aria-label="Zoom out 2D simulation"
          title={language === 'hi' ? 'ज़ूम आउट (50% तक)' : 'Zoom out (down to 50%)'}
          className="min-w-[34px] min-h-[34px] flex items-center justify-center text-black dark:text-white hover:bg-neutral-200 dark:hover:bg-neutral-800 disabled:opacity-35 cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={handleResetZoom}
          title={language === 'hi' ? 'ज़ूम रीसेट करें (100%)' : 'Reset zoom to 100%'}
          className="px-2 min-h-[34px] font-mono text-[11px] font-extrabold tabular-nums text-black dark:text-white border-x border-black/25 dark:border-white/25 hover:bg-neutral-200 dark:hover:bg-neutral-800 cursor-pointer"
        >
          {zoomPct}%
        </button>
        <button
          type="button"
          onClick={() => handleZoomStep(0.25)}
          disabled={zoomUi >= MAX_ZOOM - 0.01}
          aria-label="Zoom in 2D simulation"
          title={language === 'hi' ? 'ज़ूम इन (400% तक)' : 'Zoom in (up to 400%)'}
          className="min-w-[34px] min-h-[34px] flex items-center justify-center text-black dark:text-white hover:bg-neutral-200 dark:hover:bg-neutral-800 disabled:opacity-35 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        {isZoomedOrScaled && (
          <button
            type="button"
            onClick={handleResetZoom}
            aria-label="Fit 2D stage to 100%"
            title={language === 'hi' ? '100% फ़िट करें' : 'Fit to 100%'}
            className="min-w-[34px] min-h-[34px] px-2 flex items-center justify-center border-l border-black/25 dark:border-white/25 bg-black text-white dark:bg-white dark:text-black cursor-pointer"
          >
            <Maximize className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
}
