import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Eye, Layers, Maximize, Minus, Plus, RotateCcw, Sparkles, Tag } from 'lucide-react';
import {
  CameraPreset,
  ChalkStroke,
  ChalkTone,
  DrawingTool,
  LanguageMode,
  LiveSimTelemetry,
  PhysicsSimulation,
  SceneMode,
  SimCallout3D,
  ThemeMode,
} from '../types/physics';
import { getBilingualPrimary, UI_TEXT } from '../utils/bilingual';
import { ChalkboardOverlay } from './ChalkboardOverlay';
import { stopPhysicsAudio, syncPhysicsAudioFrame } from '../utils/physicsAudio';
import { buildMechanical3DRig } from '../engines/rigs3d/mech3dRigs';

interface Simulation3DCanvasProps {
  simulation: PhysicsSimulation;
  params: Record<string, number>;
  isPlaying: boolean;
  simSpeed: number;
  showVectors: boolean;
  showGrid: boolean;
  theme: ThemeMode;
  language: LanguageMode;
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

interface ProjectedCallout {
  label: string;
  x: number;
  y: number;
}

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
      else mesh.material.dispose();
    }
  });
}

function createContactShadowTexture(isDark: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  if (isDark) {
    grad.addColorStop(0, 'rgba(255,255,255,0.16)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
  } else {
    grad.addColorStop(0, 'rgba(0,0,0,0.22)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function Simulation3DCanvas({
  simulation,
  params,
  isPlaying,
  simSpeed,
  showVectors,
  showGrid,
  theme,
  language,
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
}: Simulation3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const simTimeRef = useRef(0);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const defaultPoseRef = useRef<{ pos: [number, number, number]; target: [number, number, number] }>({
    pos: [6, 3.2, 7.4],
    target: [0, 0.3, 0],
  });
  const camLerpGoalRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);

  const [hudOpen, setHudOpen] = useState(false);
  const [activePreset, setActivePreset] = useState<CameraPreset>('iso');
  const [cutawayXray, setCutawayXray] = useState(false);
  const [explodedView, setExplodedView] = useState(false);
  const [strobeEnabled, setStrobeEnabled] = useState(false);
  const [calloutsEnabled, setCalloutsEnabled] = useState(true);
  const [zoomPct, setZoomPct] = useState(100);
  const [screenCallouts, setScreenCallouts] = useState<ProjectedCallout[]>([]);
  const [contextLost, setContextLost] = useState(false);

  const latestProps = useRef({
    params,
    isPlaying,
    simSpeed,
    showVectors,
    showGrid,
    cutawayXray,
    explodedView,
    strobeEnabled,
    calloutsEnabled,
    onTelemetry,
  });
  latestProps.current = {
    params,
    isPlaying,
    simSpeed,
    showVectors,
    showGrid,
    cutawayXray,
    explodedView,
    strobeEnabled,
    calloutsEnabled,
    onTelemetry,
  };

  useEffect(() => {
    simTimeRef.current = 0;
  }, [resetToken, simulation.id]);

  useEffect(() => {
    if (stepToken > 0) simTimeRef.current += 0.15;
  }, [stepToken]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const isDark = theme === 'dark';
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isDark ? 0x000000 : 0xffffff);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(host.clientWidth || 640, host.clientHeight || 400);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isDark ? 1.15 : 1.04;
    host.appendChild(renderer.domElement);

    const gl = renderer.getContext();
    const dbgInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbgInfo ? String(gl.getParameter(dbgInfo.UNMASKED_RENDERER_WEBGL) || '') : '';
    const isSoftwareGl = /swiftshader|llvmpipe|software|mesa/i.test(rendererStr);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(7, 11, 8);
    const fillLight = new THREE.DirectionalLight(0xffffff, 0.9);
    fillLight.position.set(-7, 4, -5);
    scene.add(new THREE.AmbientLight(0xffffff, 0.65), keyLight, fillLight);

    const gridHelper = new THREE.GridHelper(
      14,
      14,
      isDark ? 0x525252 : 0x999999,
      isDark ? 0x262626 : 0xe5e5e5
    );
    gridHelper.position.y = -2.4;
    scene.add(gridHelper);

    const contactTex = createContactShadowTexture(isDark);
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 7.2),
      new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -2.38;
    scene.add(shadowPlane);

    const rig = buildMechanical3DRig(simulation.id, theme);
    scene.add(rig.group);

    // Record base child positions for Exploded View toggle
    const basePositions = new Map<THREE.Object3D, THREE.Vector3>();
    rig.group.children.forEach((child) => {
      basePositions.set(child, child.position.clone());
    });

    const camera = new THREE.PerspectiveCamera(
      42,
      (host.clientWidth || 640) / Math.max(1, host.clientHeight || 400),
      0.1,
      100
    );
    camera.position.set(...rig.defaultCamPos);
    cameraRef.current = camera;
    defaultPoseRef.current = { pos: rig.defaultCamPos, target: rig.defaultTarget };

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(...rig.defaultTarget);
    controls.minDistance = 2.6;
    controls.maxDistance = 24;
    controlsRef.current = controls;

    const baseDist = new THREE.Vector3(...rig.defaultCamPos).distanceTo(
      new THREE.Vector3(...rig.defaultTarget)
    );

    const onControlStart = () => {
      camLerpGoalRef.current = null;
    };
    const onControlChange = () => {
      const dist = camera.position.distanceTo(controls.target);
      setZoomPct(Math.round((baseDist / Math.max(0.5, dist)) * 100));
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    // Strobe ghost spheres
    const STROBE_COUNT = 16;
    const strobeMeshes: THREE.Mesh[] = [];
    const strobeGeo = new THREE.SphereGeometry(0.085, 8, 8);
    const strobeMat = new THREE.MeshBasicMaterial({
      color: isDark ? 0xffffff : 0x000000,
      transparent: true,
      opacity: 0.45,
    });
    for (let i = 0; i < STROBE_COUNT; i++) {
      const m = new THREE.Mesh(strobeGeo, strobeMat);
      m.visible = false;
      scene.add(m);
      strobeMeshes.push(m);
    }

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver(() => {
      const cw = host.clientWidth;
      const ch = host.clientHeight;
      if (cw > 0 && ch > 0) {
        camera.aspect = cw / ch;
        camera.updateProjectionMatrix();
        renderer.setSize(cw, ch);
      }
    });
    resizeObserver.observe(host);

    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let lastTime = performance.now();
    let lastTelemetryEmit = 0;
    let lastCalloutEmit = 0;
    let strobeCursor = 0;
    let lastStrobeEmit = 0;
    let lastXray = false;
    const projVec = new THREE.Vector3();

    const tick = (now: number) => {
      if (disposed) return;
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const p = latestProps.current;
      const dt = p.isPlaying ? rawDt * p.simSpeed : 0;
      simTimeRef.current += dt;
      gridHelper.visible = p.showGrid;

      const telemetry = rig.update(dt, simTimeRef.current, p.params, p.showVectors);

      // X-Ray Cutaway Toggle
      if (p.cutawayXray !== lastXray) {
        lastXray = p.cutawayXray;
        rig.group.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh && mesh.material && !Array.isArray(mesh.material)) {
            const mat = mesh.material as THREE.MeshStandardMaterial;
            if ('wireframe' in mat) {
              mat.wireframe = p.cutawayXray;
            }
          }
        });
      }

      // Exploded View subtle separation
      if (p.explodedView) {
        rig.group.children.forEach((child, idx) => {
          const base = basePositions.get(child);
          if (base && !(child instanceof THREE.ArrowHelper)) {
            const dir = idx % 2 === 0 ? 1 : -1;
            child.position.z = THREE.MathUtils.lerp(child.position.z, base.z + dir * 0.75, 0.12);
          }
        });
      } else {
        rig.group.children.forEach((child) => {
          const base = basePositions.get(child);
          if (base && !(child instanceof THREE.ArrowHelper)) {
            child.position.z = THREE.MathUtils.lerp(child.position.z, base.z, 0.14);
          }
        });
      }

      // Strobe trails
      if (p.strobeEnabled && p.isPlaying && now - lastStrobeEmit > 90) {
        lastStrobeEmit = now;
        const pos = rig.getStrobePos?.();
        if (pos) {
          const g = strobeMeshes[strobeCursor];
          g.position.copy(pos);
          g.visible = true;
          strobeCursor = (strobeCursor + 1) % STROBE_COUNT;
        }
      } else if (!p.strobeEnabled) {
        strobeMeshes.forEach((m) => (m.visible = false));
      }

      if (camLerpGoalRef.current) {
        const alpha = 1 - Math.exp(-7.5 * rawDt);
        camera.position.lerp(camLerpGoalRef.current.pos, alpha);
        controls.target.lerp(camLerpGoalRef.current.target, alpha);
        if (camera.position.distanceTo(camLerpGoalRef.current.pos) < 0.04) {
          camera.position.copy(camLerpGoalRef.current.pos);
          controls.target.copy(camLerpGoalRef.current.target);
          camLerpGoalRef.current = null;
        }
      }

      syncPhysicsAudioFrame(simulation.id, simTimeRef.current, dt, p.params, p.isPlaying, p.simSpeed);
      controls.update();
      renderer.render(scene, camera);

      if (now - lastTelemetryEmit >= 75) {
        lastTelemetryEmit = now;
        p.onTelemetry(telemetry);
      }

      if (now - lastCalloutEmit >= 95) {
        lastCalloutEmit = now;
        if (!p.calloutsEnabled) {
          setScreenCallouts((prev) => (prev.length ? [] : prev));
        } else {
          const rawCallouts: SimCallout3D[] = rig.getCallouts
            ? rig.getCallouts(p.params, telemetry)
            : telemetry.readouts.slice(0, 2).map((r, idx) => ({
                label: `${r.symbol} = ${r.value} ${r.unit}`.trim(),
                pos: idx === 0 ? [0, 2.2, 0] : [2.2, -1.2, 0],
              }));
          const cw = host.clientWidth;
          const ch = host.clientHeight;
          const projected: ProjectedCallout[] = [];
          for (const c of rawCallouts) {
            projVec.set(c.pos[0], c.pos[1], c.pos[2]).project(camera);
            if (projVec.z <= 1) {
              const sx = (projVec.x * 0.5 + 0.5) * cw;
              const sy = (-projVec.y * 0.5 + 0.5) * ch;
              if (sx > 24 && sx < cw - 24 && sy > 48 && sy < ch - 44) {
                projected.push({ label: c.label, x: sx, y: sy });
              }
            }
          }
          setScreenCallouts(projected);
        }
      }

      if (isSoftwareGl && typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext) {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          gl.flush();
          const pollSync = () => {
            if (disposed) { gl.deleteSync(sync); return; }
            const status = gl.clientWaitSync(sync, 0, 0);
            if (status === gl.WAIT_FAILED || status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) {
              gl.deleteSync(sync);
              rafId = requestAnimationFrame(tick);
            } else {
              timerId = window.setTimeout(pollSync, 16);
            }
          };
          timerId = window.setTimeout(pollSync, 16);
        } else {
          timerId = window.setTimeout(() => { rafId = requestAnimationFrame(tick); }, 32);
        }
      } else if (isSoftwareGl) {
        timerId = window.setTimeout(() => { rafId = requestAnimationFrame(tick); }, 32);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      stopPhysicsAudio();
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      disposeObject3D(scene);
      contactTex.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [simulation.id, theme, sceneMode]);

  const applyCameraPreset = (preset: CameraPreset) => {
    setActivePreset(preset);
    const def = defaultPoseRef.current;
    const target = new THREE.Vector3(...def.target);
    const baseDist = Math.max(7.2, new THREE.Vector3(...def.pos).distanceTo(target));

    let nextPos: THREE.Vector3;
    if (preset === 'front') nextPos = new THREE.Vector3(target.x, target.y + 0.6, target.z + baseDist);
    else if (preset === 'top') nextPos = new THREE.Vector3(target.x, target.y + baseDist * 1.05, target.z + 0.15);
    else if (preset === 'side') nextPos = new THREE.Vector3(target.x + baseDist, target.y + 0.8, target.z);
    else nextPos = new THREE.Vector3(...def.pos);
    camLerpGoalRef.current = { pos: nextPos, target };
  };

  const handleResetCamera = () => {
    applyCameraPreset('iso');
    setZoomPct(100);
  };

  const handleDollyZoom = (factor: number) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const target = ctrl.target.clone();
    const offset = cam.position.clone().sub(target);
    const nextDist = Math.max(2.6, Math.min(24, offset.length() * factor));
    offset.setLength(nextDist);
    camLerpGoalRef.current = { pos: target.clone().add(offset), target };
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden border-2 border-black dark:border-white bg-white dark:bg-black touch-none ${
        fillHeight
          ? 'h-full rounded-none border-0'
          : tall
            ? 'rounded-xl h-[58vh] min-h-[420px] max-h-[680px]'
            : 'rounded-xl h-[360px] sm:h-[420px] lg:h-[470px]'
      }`}
    >
      <div ref={hostRef} className="w-full h-full" />

      <div className="absolute bottom-2 left-2 z-20 flex flex-col items-start gap-1.5 max-w-[calc(100%-148px)] no-print">
        {hudOpen && (
          <div className="flex flex-wrap items-center gap-1 p-1.5 rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black">
            <div className="inline-flex rounded border border-black dark:border-white overflow-hidden">
              {(['iso', 'front', 'top', 'side'] as CameraPreset[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => applyCameraPreset(preset)}
                  className={`px-1.5 py-1 font-mono text-[10px] font-bold uppercase cursor-pointer ${
                    activePreset === preset
                      ? 'bg-black text-white dark:bg-white dark:text-black'
                      : 'text-black dark:text-white hover:bg-neutral-200 dark:hover:bg-neutral-800'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleResetCamera}
              title={getBilingualPrimary(UI_TEXT.resetCamera, language)}
              className="p-1 rounded border border-black dark:border-white bg-white dark:bg-black text-black dark:text-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => setCutawayXray((v) => !v)}
              aria-pressed={cutawayXray}
              className={`inline-flex items-center gap-1 px-1.5 py-1 rounded border font-mono text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                cutawayXray
                  ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                  : 'border-black dark:border-white bg-white dark:bg-black text-black dark:text-white'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>X-Ray</span>
            </button>
            <button
              type="button"
              onClick={() => setExplodedView((v) => !v)}
              aria-pressed={explodedView}
              className={`inline-flex items-center gap-1 px-1.5 py-1 rounded border font-mono text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                explodedView
                  ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                  : 'border-black dark:border-white bg-white dark:bg-black text-black dark:text-white'
              }`}
            >
              <Layers className="w-3 h-3" />
              <span>Explode</span>
            </button>
            <button
              type="button"
              onClick={() => setStrobeEnabled((v) => !v)}
              aria-pressed={strobeEnabled}
              className={`inline-flex items-center gap-1 px-1.5 py-1 rounded border font-mono text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                strobeEnabled
                  ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                  : 'border-black dark:border-white bg-white dark:bg-black text-black dark:text-white'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>Strobe</span>
            </button>
            <button
              type="button"
              onClick={() => setCalloutsEnabled((v) => !v)}
              aria-pressed={calloutsEnabled}
              className={`inline-flex items-center gap-1 px-1.5 py-1 rounded border font-mono text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                calloutsEnabled
                  ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                  : 'border-black dark:border-white bg-white dark:bg-black text-black dark:text-white'
              }`}
            >
              <Tag className="w-3 h-3" />
              <span>Labels</span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setHudOpen((v) => !v)}
          aria-expanded={hudOpen}
          className="min-h-[34px] px-2.5 rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white font-mono text-[11px] font-extrabold inline-flex items-center gap-1 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black cursor-pointer"
        >
          {hudOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          <span>{hudOpen ? (language === 'hi' ? 'छिपाएँ' : 'Hide 3D') : (language === 'hi' ? '3D नियंत्रण' : '3D Controls')}</span>
        </button>
      </div>

      <div className="absolute bottom-2 right-2 z-20 inline-flex items-center rounded-lg border-2 border-black dark:border-white bg-white dark:bg-black overflow-hidden no-print">
        <button
          type="button"
          onClick={() => handleDollyZoom(1.24)}
          aria-label="Zoom out 3D camera"
          className="min-w-[34px] min-h-[34px] flex items-center justify-center text-black dark:text-white hover:bg-neutral-200 dark:hover:bg-neutral-800 cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={handleResetCamera}
          className="px-2 min-h-[34px] font-mono text-[11px] font-extrabold tabular-nums text-black dark:text-white border-x border-black/25 dark:border-white/25 hover:bg-neutral-200 dark:hover:bg-neutral-800 cursor-pointer"
        >
          {zoomPct}%
        </button>
        <button
          type="button"
          onClick={() => handleDollyZoom(0.8)}
          aria-label="Zoom in 3D camera"
          className="min-w-[34px] min-h-[34px] flex items-center justify-center text-black dark:text-white hover:bg-neutral-200 dark:hover:bg-neutral-800 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        {Math.abs(zoomPct - 100) > 8 && (
          <button
            type="button"
            onClick={handleResetCamera}
            aria-label="Fit 3D view"
            className="min-w-[34px] min-h-[34px] px-1.5 flex items-center justify-center border-l border-black/25 dark:border-white/25 bg-black text-white dark:bg-white dark:text-black cursor-pointer"
          >
            <Maximize className="w-3 h-3" />
          </button>
        )}
      </div>

      {calloutsEnabled &&
        screenCallouts.map((c, idx) => (
          <div
            key={`${idx}-${c.label}`}
            style={{ transform: `translate(${Math.round(c.x)}px, ${Math.round(c.y)}px) translate(-50%, -100%)` }}
            className="absolute top-0 left-0 z-10 pointer-events-none px-1.5 py-0.5 rounded border border-black dark:border-white bg-white dark:bg-black text-black dark:text-white font-mono text-[10px] font-bold tabular-nums whitespace-nowrap"
          >
            {c.label}
          </div>
        ))}

      {contextLost && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-white dark:bg-black text-black dark:text-white font-mono text-sm font-bold p-4 text-center">
          3D WebGL context interrupted — switch to 2D Blueprint or reload.
        </div>
      )}

      <ChalkboardOverlay
        active={isDrawing}
        tool={drawTool}
        tone={drawTone}
        theme={theme}
        strokes={strokes}
        onAddStroke={onAddStroke}
      />
    </div>
  );
}
