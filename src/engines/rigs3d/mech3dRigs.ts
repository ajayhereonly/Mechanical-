import * as THREE from 'three';
import { LiveSimTelemetry, ThemeMode } from '../../types/physics';
import { addCrispEdges, makePalette3D, SceneRig } from './rigHelpers';
import { stepAndRenderBuiltinSim } from '../builtinEngines';

// Offscreen 1x1 dummy canvas context so 3D rigs share exact telemetry formulas with 2D engines with zero drift
let dummyCtx: CanvasRenderingContext2D | null = null;
function computeSharedTelemetry(
  simId: string,
  params: Record<string, number>,
  t: number,
  theme: ThemeMode
): LiveSimTelemetry {
  if (!dummyCtx && typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = 400;
    c.height = 300;
    dummyCtx = c.getContext('2d');
  }
  if (!dummyCtx) {
    return { substitutedFormula: simId, readouts: [], graphPoints: [] };
  }
  return stepAndRenderBuiltinSim({
    ctx: dummyCtx,
    width: 400,
    height: 300,
    simId,
    params,
    dt: 0,
    isPlaying: false,
    showVectors: false,
    showGrid: false,
    theme,
    state: { t, ang: t * 2, ang1: t * 2, phase: t * 0.4, crank: t * 4, theta: t * 3, flow: t },
  });
}

// 1. PISTON-CRANKSHAFT 3D ASSEMBLY (Otto/Diesel, Slider-Crank, Polytropic P-V)
function buildPistonCrank3D(simId: string, theme: ThemeMode): SceneRig {
  const pal = makePalette3D(theme);
  const group = new THREE.Group();
  const solid = pal.solidMat();
  const contrast = pal.contrastMat();
  const glass = pal.glassMat(0.28);
  const edge = pal.edgeMat();

  // Glass Cylinder Sleeve
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 3.2, 28, 1, true), glass);
  cyl.position.set(0, 1.5, 0);
  addCrispEdges(cyl, edge, 35);
  group.add(cyl);

  // Cylinder Head Cap + Spark Plug / Injector
  const head = new THREE.Mesh(new THREE.CylinderGeometry(1.24, 1.24, 0.28, 28), solid);
  head.position.set(0, 3.2, 0);
  addCrispEdges(head, edge);
  group.add(head);

  const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.7, 14), contrast);
  plug.position.set(0, 3.62, 0);
  addCrispEdges(plug, edge);
  group.add(plug);

  // Reciprocating Piston Group
  const pistonGroup = new THREE.Group();
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 0.85, 24), solid);
  addCrispEdges(crown, edge);
  pistonGroup.add(crown);
  for (const ry of [0.22, 0.08, -0.06]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.07, 0.035, 8, 24), contrast);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    pistonGroup.add(ring);
  }
  group.add(pistonGroup);

  // Connecting Rod
  const conRod = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.35, 0.26), contrast);
  addCrispEdges(conRod, edge);
  group.add(conRod);

  // Rotating Crankshaft + Flywheel Disc
  const crankGroup = new THREE.Group();
  crankGroup.position.set(0, -1.25, 0);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.6, 18), solid);
  shaft.rotation.x = Math.PI / 2;
  addCrispEdges(shaft, edge);
  crankGroup.add(shaft);

  const web = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.2, 0.26), contrast);
  web.position.set(0, 0.35, 0);
  addCrispEdges(web, edge);
  crankGroup.add(web);

  const crankPin = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.55, 16), solid);
  crankPin.rotation.x = Math.PI / 2;
  crankPin.position.set(0, 0.85, 0);
  crankGroup.add(crankPin);

  const flywheel = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.26, 28), solid);
  flywheel.rotation.x = Math.PI / 2;
  flywheel.position.set(0, 0, -1.05);
  addCrispEdges(flywheel, edge);
  crankGroup.add(flywheel);
  group.add(crankGroup);

  // Force arrow
  const forceArrow = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 2.9, 0), 1.2, pal.primaryHex, 0.32, 0.22);
  group.add(forceArrow);

  const strobeVec = new THREE.Vector3();

  return {
    group,
    defaultCamPos: [6.4, 3.2, 7.2],
    defaultTarget: [0, 0.7, 0],
    update: (_dt, t, params, showVectors) => {
      const rpm = params.rpm ?? 2400;
      const speed = simId === 'polytropic-pv' ? 1.8 : Math.min(9, rpm / 420);
      const ang = t * speed;
      crankGroup.rotation.z = -ang;

      const r = 0.85;
      const L = 2.35;
      const pinX = Math.sin(ang) * r;
      const pinY = -1.25 + Math.cos(ang) * r;
      const pistY = pinY + Math.sqrt(Math.max(0.2, L * L - pinX * pinX));

      pistonGroup.position.set(0, pistY, 0);
      conRod.position.set(pinX * 0.5, (pinY + pistY) * 0.5, 0);
      conRod.rotation.z = Math.atan2(pinX, pistY - pinY);

      forceArrow.visible = showVectors;
      forceArrow.position.set(0, pistY + 1.4, 0);
      strobeVec.set(pinX, pinY, 0);

      return computeSharedTelemetry(simId, params, t, theme);
    },
    getCallouts: (_params, tel) => {
      const r0 = tel.readouts[0];
      const r1 = tel.readouts[1];
      return [
        ...(r0 ? [{ label: `${r0.symbol} = ${r0.value} ${r0.unit}`, pos: [1.7, 2.7, 0] as [number, number, number] }] : []),
        ...(r1 ? [{ label: `${r1.symbol} = ${r1.value} ${r1.unit}`, pos: [-1.8, -0.6, 0] as [number, number, number] }] : []),
      ];
    },
    getStrobePos: () => strobeVec.clone(),
  };
}

// 2. BENDING I-BEAM & TRUSS 3D RIG
function buildBeamTruss3D(simId: string, theme: ThemeMode): SceneRig {
  const pal = makePalette3D(theme);
  const group = new THREE.Group();
  const solid = pal.solidMat();
  const contrast = pal.contrastMat();
  const edge = pal.edgeMat();

  // Segmented I-Beam that bends visibly in 3D
  const SEGS = 14;
  const beamLen = 7.4;
  const segW = beamLen / SEGS;
  const segMeshes: THREE.Group[] = [];

  for (let i = 0; i < SEGS; i++) {
    const sg = new THREE.Group();
    const topFlange = new THREE.Mesh(new THREE.BoxGeometry(segW + 0.01, 0.14, 0.9), solid);
    topFlange.position.y = 0.42;
    const botFlange = new THREE.Mesh(new THREE.BoxGeometry(segW + 0.01, 0.14, 0.9), solid);
    botFlange.position.y = -0.42;
    const web = new THREE.Mesh(new THREE.BoxGeometry(segW + 0.01, 0.72, 0.16), contrast);
    addCrispEdges(topFlange, edge);
    addCrispEdges(botFlange, edge);
    sg.add(topFlange, botFlange, web);
    sg.position.x = -beamLen / 2 + (i + 0.5) * segW;
    group.add(sg);
    segMeshes.push(sg);
  }

  // Left Pin & Right Roller Supports
  for (const sx of [-beamLen / 2 + 0.2, beamLen / 2 - 0.2]) {
    const sup = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.85, 4), contrast);
    sup.position.set(sx, -0.92, 0);
    sup.rotation.y = Math.PI / 4;
    addCrispEdges(sup, edge);
    group.add(sup);
  }

  const loadArrow = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 2.5, 0), 1.9, pal.primaryHex, 0.42, 0.28);
  group.add(loadArrow);

  return {
    group,
    defaultCamPos: [6.2, 3.6, 7.6],
    defaultTarget: [0, 0, 0],
    update: (_dt, t, params, showVectors) => {
      const W = params.W ?? 40;
      const pos = params.pos ?? 0.5;
      const d = params.d ?? 240;
      const scaleDepth = Math.max(0.6, Math.min(1.5, d / 240));
      const maxSag = Math.min(0.68, (W / 50) * (0.35 / scaleDepth));

      const loadX = -beamLen / 2 + pos * beamLen;
      loadArrow.visible = showVectors;
      loadArrow.position.set(loadX, 2.4, 0);
      loadArrow.setLength(1.4 + (W / 100) * 0.9, 0.42, 0.28);

      for (let i = 0; i < SEGS; i++) {
        const u = (i + 0.5) / SEGS;
        const sag = -Math.sin(Math.PI * u) * maxSag * (1 + 0.08 * Math.sin(t * 4));
        segMeshes[i].position.y = sag;
        segMeshes[i].scale.y = scaleDepth;
        segMeshes[i].rotation.z = -Math.cos(Math.PI * u) * maxSag * 0.35;
      }

      return computeSharedTelemetry(simId, params, t, theme);
    },
    getCallouts: (_params, tel) =>
      tel.readouts.slice(0, 2).map((r, i) => ({
        label: `${r.symbol} = ${r.value} ${r.unit}`,
        pos: [i === 0 ? 0 : -2.6, i === 0 ? 2.6 : -1.5, 0],
      })),
  };
}

// 3. PELTON / FRANCIS TURBINE, CENTRIFUGAL PUMP & FLYWHEEL ROTOR 3D
function buildTurbineRotor3D(simId: string, theme: ThemeMode): SceneRig {
  const pal = makePalette3D(theme);
  const group = new THREE.Group();
  const solid = pal.solidMat();
  const contrast = pal.contrastMat();
  const edge = pal.edgeMat();

  const rotor = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.85, 0.32, 32), contrast);
  disc.rotation.x = Math.PI / 2;
  addCrispEdges(disc, edge);
  rotor.add(disc);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.8, 20), solid);
  hub.rotation.x = Math.PI / 2;
  addCrispEdges(hub, edge);
  rotor.add(hub);

  const N_BLADES = 14;
  for (let i = 0; i < N_BLADES; i++) {
    const a = (i / N_BLADES) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.46), solid);
    blade.position.set(Math.cos(a) * 2.05, Math.sin(a) * 2.05, 0);
    blade.rotation.z = a + (simId === 'centrifugal-pump' ? 0.5 : 0);
    addCrispEdges(blade, edge);
    rotor.add(blade);
  }
  group.add(rotor);

  // Nozzle + Water Jet Spheres (for Pelton / Francis / Pump)
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, 2.2, 16), solid);
  nozzle.rotation.z = Math.PI / 2;
  nozzle.position.set(-3.2, -2.05, 0);
  addCrispEdges(nozzle, edge);
  group.add(nozzle);

  const droplets: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), solid);
    group.add(drop);
    droplets.push(drop);
  }

  return {
    group,
    defaultCamPos: [5.2, 2.8, 7.6],
    defaultTarget: [0, 0, 0],
    update: (_dt, t, params) => {
      const speed =
        simId === 'pelton-turbine'
          ? 1.5 + (params.ratio ?? 0.5) * 6.5
          : ((params.N ?? 600) / 280);
      rotor.rotation.z = t * speed;

      const isFluid = simId !== 'flywheel-energy';
      nozzle.visible = isFluid;
      droplets.forEach((d, idx) => {
        d.visible = isFluid;
        const u = (t * 2.8 + idx / droplets.length) % 1;
        d.position.set(-2.1 + u * 3.1, -2.05 + (u > 0.72 ? (u - 0.72) * 2.6 : 0), 0);
      });

      return computeSharedTelemetry(simId, params, t, theme);
    },
    getCallouts: (_params, tel) =>
      tel.readouts.slice(0, 2).map((r, i) => ({
        label: `${r.symbol} = ${r.value} ${r.unit}`,
        pos: [i === 0 ? 0 : -2.6, i === 0 ? 2.6 : -2.5, 0],
      })),
  };
}

// 4. MESHING SPUR GEARS & BELT PULLEYS 3D
function buildGearBelt3D(simId: string, theme: ThemeMode): SceneRig {
  const pal = makePalette3D(theme);
  const group = new THREE.Group();
  const solid = pal.solidMat();
  const contrast = pal.contrastMat();
  const edge = pal.edgeMat();

  const makeGearMesh = (radius: number, teeth: number, mat: THREE.MeshStandardMaterial) => {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.52, 28), mat);
    core.rotation.x = Math.PI / 2;
    addCrispEdges(core, edge);
    g.add(core);
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.3, 16), solid);
    axle.rotation.x = Math.PI / 2;
    g.add(axle);

    if (simId === 'spur-gear-train') {
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * Math.PI * 2;
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.48), solid);
        tooth.position.set(Math.cos(a) * (radius + 0.1), Math.sin(a) * (radius + 0.1), 0);
        tooth.rotation.z = a;
        g.add(tooth);
      }
    }
    return g;
  };

  const g1 = makeGearMesh(1.15, 16, contrast);
  const g2 = makeGearMesh(1.95, 28, solid);
  g1.position.set(simId === 'belt-drive-friction' ? -2.3 : -1.55, 0, 0);
  g2.position.set(simId === 'belt-drive-friction' ? 2.3 : 1.72, 0, 0);
  group.add(g1, g2);

  if (simId === 'belt-drive-friction') {
    const topBelt = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.12, 0.48), solid);
    topBelt.position.set(0, 1.56, 0);
    topBelt.rotation.z = 0.17;
    const botBelt = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.12, 0.48), solid);
    botBelt.position.set(0, -1.56, 0);
    botBelt.rotation.z = -0.17;
    group.add(topBelt, botBelt);
  }

  return {
    group,
    defaultCamPos: [4.2, 2.6, 7.8],
    defaultTarget: [0, 0, 0],
    update: (_dt, t, params) => {
      const T1 = params.T1 ?? 20;
      const T2 = params.T2 ?? 48;
      const spd = simId === 'belt-drive-friction' ? (params.v ?? 16) * 0.25 : (params.N1 ?? 600) / 220;
      g1.rotation.z = t * spd;
      g2.rotation.z = simId === 'belt-drive-friction' ? t * spd * 0.6 : -t * spd * (T1 / T2);
      return computeSharedTelemetry(simId, params, t, theme);
    },
    getCallouts: (_params, tel) =>
      tel.readouts.slice(0, 2).map((r, i) => ({
        label: `${r.symbol} = ${r.value} ${r.unit}`,
        pos: [i === 0 ? -1.6 : 1.8, 2.3, 0],
      })),
  };
}

// 5. VENTURI / PIPE / PRESSURE VESSEL / HEAT EXCHANGER 3D
function buildPipeVessel3D(simId: string, theme: ThemeMode): SceneRig {
  const pal = makePalette3D(theme);
  const group = new THREE.Group();
  const solid = pal.solidMat();
  const contrast = pal.contrastMat();
  const glass = pal.glassMat(0.3);
  const edge = pal.edgeMat();

  if (simId === 'venturi-bernoulli') {
    // 3-section convergent-throat-divergent glass Venturi tube
    const leftC = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 1.12, 2.2, 24, 1, true), glass);
    leftC.rotation.z = -Math.PI / 2;
    leftC.position.x = -1.7;
    const throat = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 1.2, 24, 1, true), glass);
    throat.rotation.z = Math.PI / 2;
    const diffC = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 0.52, 2.8, 24, 1, true), glass);
    diffC.rotation.z = -Math.PI / 2;
    diffC.position.x = 2.0;
    addCrispEdges(leftC, edge, 35);
    addCrispEdges(throat, edge, 35);
    addCrispEdges(diffC, edge, 35);
    group.add(leftC, throat, diffC);
  } else {
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 5.4, 28, 1, true), glass);
    outer.rotation.z = Math.PI / 2;
    addCrispEdges(outer, edge, 35);
    group.add(outer);

    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 5.8, 20), contrast);
    inner.rotation.z = Math.PI / 2;
    addCrispEdges(inner, edge, 35);
    group.add(inner);
  }

  // Animated flow tracers
  const tracers: THREE.Mesh[] = [];
  for (let i = 0; i < 16; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), solid);
    group.add(s);
    tracers.push(s);
  }

  return {
    group,
    defaultCamPos: [4.8, 2.8, 7.6],
    defaultTarget: [0, 0, 0],
    update: (_dt, t, params) => {
      const flowSpeed = (params.v1 ?? params.V ?? 2) * 0.45 + 0.5;
      tracers.forEach((tr, i) => {
        const u = (t * flowSpeed + i / tracers.length) % 1;
        const x = -2.8 + u * 5.6;
        const rRad = simId === 'venturi-bernoulli' ? (Math.abs(x) < 0.8 ? 0.26 : 0.65) : 0.85;
        const ang = i * 1.9 + t;
        tr.position.set(x, Math.cos(ang) * rRad, Math.sin(ang) * rRad);
      });
      return computeSharedTelemetry(simId, params, t, theme);
    },
    getCallouts: (_params, tel) =>
      tel.readouts.slice(0, 2).map((r, i) => ({
        label: `${r.symbol} = ${r.value} ${r.unit}`,
        pos: [i === 0 ? 0 : -2.2, 1.85, 0],
      })),
  };
}

// 6. HELICAL COIL SPRING & VIBRATION DAMPER 3D
function buildSpringVibration3D(simId: string, theme: ThemeMode): SceneRig {
  const pal = makePalette3D(theme);
  const group = new THREE.Group();
  const solid = pal.solidMat();
  const contrast = pal.contrastMat();
  const edge = pal.edgeMat();

  // Top anchor plate
  const topPlate = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 2.2), contrast);
  topPlate.position.y = 2.6;
  addCrispEdges(topPlate, edge);
  group.add(topPlate);

  // Genuine 3D Helical Curve TubeGeometry
  const pts: THREE.Vector3[] = [];
  const turns = 7;
  for (let i = 0; i <= 140; i++) {
    const u = i / 140;
    const a = u * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * 0.72, -u * 3.0, Math.sin(a) * 0.72));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const springMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, 0.11, 10, false), solid);
  springMesh.position.y = 2.48;
  group.add(springMesh);

  // Mass Block at bottom of spring
  const mass = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.05, 1.55), solid);
  addCrispEdges(mass, edge);
  group.add(mass);

  return {
    group,
    defaultCamPos: [5.4, 2.2, 7.2],
    defaultTarget: [0, 0.2, 0],
    update: (_dt, t, params) => {
      const rFreq = params.r ?? 1.0;
      const zeta = params.zeta ?? 0.2;
      const amp = simId === 'damped-vibration'
        ? Math.min(0.95, 0.24 / Math.max(0.18, Math.hypot(1 - rFreq * rFreq, 2 * zeta * rFreq)))
        : 0.36;
      const yOff = Math.sin(t * (2.5 + rFreq * 2.5)) * amp;
      const curLen = 3.0 + yOff;
      springMesh.scale.y = curLen / 3.0;
      mass.position.y = 2.48 - curLen - 0.52;
      return computeSharedTelemetry(simId, params, t, theme);
    },
    getCallouts: (_params, tel) =>
      tel.readouts.slice(0, 2).map((r, i) => ({
        label: `${r.symbol} = ${r.value} ${r.unit}`,
        pos: [1.6, i === 0 ? 1.2 : -1.2, 0],
      })),
  };
}

// 7. TWISTED SHAFT / BUCKLING COLUMN / JOURNAL BEARING / MOHR'S CUBE 3D
function buildShaftColumn3D(simId: string, theme: ThemeMode): SceneRig {
  const pal = makePalette3D(theme);
  const group = new THREE.Group();
  const solid = pal.solidMat();
  const contrast = pal.contrastMat();
  const edge = pal.edgeMat();

  const rings: THREE.Mesh[] = [];
  const N = 12;
  for (let i = 0; i < N; i++) {
    const seg = new THREE.Mesh(
      simId === 'mohrs-circle'
        ? new THREE.BoxGeometry(2.2, 2.2, 2.2)
        : new THREE.CylinderGeometry(0.68, 0.68, 0.42, 16),
      i % 2 === 0 ? solid : contrast
    );
    addCrispEdges(seg, edge);
    if (simId === 'euler-buckling') {
      seg.position.set(0, -2.5 + i * 0.46, 0);
    } else if (simId === 'mohrs-circle') {
      seg.visible = i === 0;
    } else {
      seg.rotation.z = Math.PI / 2;
      seg.position.set(-2.6 + i * 0.48, 0, 0);
    }
    group.add(seg);
    rings.push(seg);
  }

  return {
    group,
    defaultCamPos: [5.4, 2.8, 7.0],
    defaultTarget: [0, 0, 0],
    update: (_dt, t, params) => {
      if (simId === 'mohrs-circle') {
        const th = ((params.theta ?? 30) * Math.PI) / 180;
        rings[0].rotation.z = -th;
        rings[0].rotation.y = t * 0.4;
      } else if (simId === 'euler-buckling') {
        const sway = Math.sin(t * 2.6) * 0.85;
        rings.forEach((r, i) => {
          const u = i / (N - 1);
          r.position.x = sway * Math.sin(Math.PI * u);
          r.rotation.z = -sway * Math.cos(Math.PI * u) * 0.35;
        });
      } else {
        const rpm = (params.N ?? 500) / 180;
        rings.forEach((r, i) => {
          r.rotation.x = t * rpm + (i / N) * 0.55;
        });
      }
      return computeSharedTelemetry(simId, params, t, theme);
    },
    getCallouts: (_params, tel) =>
      tel.readouts.slice(0, 2).map((r, i) => ({
        label: `${r.symbol} = ${r.value} ${r.unit}`,
        pos: [i === 0 ? 0 : 2.1, i === 0 ? 2.1 : -1.5, 0],
      })),
  };
}

// 8. MANUFACTURING (CNC LATHE CUTTING / ROLLING MILL / CASTING & WELDING) 3D
function buildManufacturing3D(simId: string, theme: ThemeMode): SceneRig {
  const pal = makePalette3D(theme);
  const group = new THREE.Group();
  const solid = pal.solidMat();
  const contrast = pal.contrastMat();
  const edge = pal.edgeMat();

  const rollerTop = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.6, 24), solid);
  rollerTop.rotation.x = Math.PI / 2;
  rollerTop.position.set(0, 1.32, 0);
  addCrispEdges(rollerTop, edge);

  const rollerBot = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.6, 24), contrast);
  rollerBot.rotation.x = Math.PI / 2;
  rollerBot.position.set(0, -1.32, 0);
  addCrispEdges(rollerBot, edge);

  const slab = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.36, 1.8), contrast);
  addCrispEdges(slab, edge);

  group.add(rollerTop, rollerBot, slab);

  return {
    group,
    defaultCamPos: [5.4, 2.8, 7.2],
    defaultTarget: [0, 0, 0],
    update: (_dt, t, params) => {
      const spd = (params.V ?? 80) / 35 + 1.2;
      rollerTop.rotation.z = -t * spd;
      rollerBot.rotation.z = t * spd;
      slab.position.x = ((t * 1.4) % 1.4) - 0.7;
      return computeSharedTelemetry(simId, params, t, theme);
    },
    getCallouts: (_params, tel) =>
      tel.readouts.slice(0, 2).map((r, i) => ({
        label: `${r.symbol} = ${r.value} ${r.unit}`,
        pos: [0, i === 0 ? 2.6 : -2.4, 0],
      })),
  };
}

// 9. THERMAL PLANT / VCR 4-UNIT LOOP 3D
function buildThermalPlant3D(simId: string, theme: ThemeMode): SceneRig {
  const pal = makePalette3D(theme);
  const group = new THREE.Group();
  const solid = pal.solidMat();
  const contrast = pal.contrastMat();
  const edge = pal.edgeMat();

  // Boiler / Evaporator tower
  const boiler = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.4, 1.5), contrast);
  boiler.position.set(-2.4, 0, 0);
  addCrispEdges(boiler, edge);

  // Turbine / Compressor cone
  const turb = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.0, 20), solid);
  turb.rotation.z = -Math.PI / 2;
  turb.position.set(2.2, 0.4, 0);
  addCrispEdges(turb, edge);

  // Condenser drum
  const cond = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 2.4, 20), contrast);
  cond.rotation.z = Math.PI / 2;
  cond.position.set(0, -1.7, 0);
  addCrispEdges(cond, edge);

  group.add(boiler, turb, cond);

  const beads: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), solid);
    group.add(b);
    beads.push(b);
  }

  return {
    group,
    defaultCamPos: [5.5, 3.2, 7.6],
    defaultTarget: [0, 0, 0],
    update: (_dt, t, params) => {
      turb.rotation.x = t * 4.5;
      beads.forEach((b, idx) => {
        const u = ((t * 0.45 + idx / beads.length) % 1) * 4;
        if (u < 1) b.position.set(-2.4 + u * 4.6, 1.3, 0);
        else if (u < 2) b.position.set(2.2, 1.3 - (u - 1) * 3.0, 0);
        else if (u < 3) b.position.set(2.2 - (u - 2) * 4.6, -1.7, 0);
        else b.position.set(-2.4, -1.7 + (u - 3) * 3.0, 0);
      });
      return computeSharedTelemetry(simId, params, t, theme);
    },
    getCallouts: (_params, tel) =>
      tel.readouts.slice(0, 2).map((r, i) => ({
        label: `${r.symbol} = ${r.value} ${r.unit}`,
        pos: [i === 0 ? -2.2 : 2.2, 2.1, 0],
      })),
  };
}

export function buildMechanical3DRig(simId: string, theme: ThemeMode): SceneRig {
  if (simId === 'otto-diesel-cycle' || simId === 'four-bar-slider' || simId === 'polytropic-pv') {
    return buildPistonCrank3D(simId, theme);
  }
  if (simId === 'beam-sfd-bmd' || simId === 'truss-equilibrium') {
    return buildBeamTruss3D(simId, theme);
  }
  if (
    simId === 'pelton-turbine' ||
    simId === 'francis-reaction' ||
    simId === 'centrifugal-pump' ||
    simId === 'flywheel-energy'
  ) {
    return buildTurbineRotor3D(simId, theme);
  }
  if (simId === 'spur-gear-train' || simId === 'belt-drive-friction') {
    return buildGearBelt3D(simId, theme);
  }
  if (
    simId === 'venturi-bernoulli' ||
    simId === 'pipe-darcy-friction' ||
    simId === 'reynolds-boundary' ||
    simId === 'pressure-vessel' ||
    simId === 'heat-exchanger-lmtd' ||
    simId === 'composite-conduction' ||
    simId === 'radiation-stefan'
  ) {
    return buildPipeVessel3D(simId, theme);
  }
  if (simId === 'helical-spring' || simId === 'damped-vibration') {
    return buildSpringVibration3D(simId, theme);
  }
  if (
    simId === 'shaft-torsion' ||
    simId === 'euler-buckling' ||
    simId === 'journal-bearing' ||
    simId === 'mohrs-circle'
  ) {
    return buildShaftColumn3D(simId, theme);
  }
  if (
    simId === 'merchant-cutting' ||
    simId === 'rolling-sheetmetal' ||
    simId === 'casting-welding'
  ) {
    return buildManufacturing3D(simId, theme);
  }
  return buildThermalPlant3D(simId, theme);
}
