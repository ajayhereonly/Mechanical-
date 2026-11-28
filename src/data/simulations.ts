import { BilingualText, ChapterInfo, PhysicsSimulation } from '../types/physics';
import { THERMAL_FLUID_SIMULATIONS } from './mechSimsThermalFluid';
import { DESIGN_MECH_SIMULATIONS } from './mechSimsDesignMech';
import { MACHINES_PROD_SIMULATIONS } from './mechSimsMachinesProd';

export const CHAPTERS: ChapterInfo[] = [
  {
    id: 'thermodynamics',
    number: 'ME-01',
    classLevel: 'Thermal & Fluid',
    name: { en: 'Thermodynamics', hi: 'ऊष्मागतिकी (Thermodynamics)' },
    summary: {
      en: 'First & Second Laws, Polytropic processes, Entropy, Carnot & Rankine power plant cycles.',
      hi: 'प्रथम व द्वितीय नियम, पॉलिट्रोपिक प्रक्रम, एन्ट्रॉपी, कार्नोट व रैंकिन शक्ति चक्र।',
    },
  },
  {
    id: 'fluid-mechanics',
    number: 'ME-02',
    classLevel: 'Thermal & Fluid',
    name: { en: 'Fluid Mechanics', hi: 'तरल यांत्रिकी (Fluid Mechanics)' },
    summary: {
      en: 'Bernoulli equation, Venturi meters, Darcy-Weisbach pipe friction, Reynolds regimes & boundary layer.',
      hi: 'बर्नौली समीकरण, वेंचुरी मीटर, डार्सी-वाइसबाख पाइप घर्षण, रेनॉल्ड्स प्रवाह व सीमा परत।',
    },
  },
  {
    id: 'fluid-machinery',
    number: 'ME-03',
    classLevel: 'Thermal & Fluid',
    name: { en: 'Fluid Machinery & Turbines', hi: 'द्रव मशीनरी एवं टर्बाइन' },
    summary: {
      en: 'Pelton impulse wheel, Francis reaction turbine, draft tube, centrifugal pump head, NPSH & specific speed.',
      hi: 'पेल्टन आवेग टर्बाइन, फ्रांसिस प्रतिक्रिया टर्बाइन, ड्राफ्ट ट्यूब व अपकेंद्री पंप।',
    },
  },
  {
    id: 'heat-transfer',
    number: 'ME-04',
    classLevel: 'Thermal & Fluid',
    name: { en: 'Heat & Mass Transfer', hi: 'ऊष्मा एवं द्रव्यमान अंतरण (HMT)' },
    summary: {
      en: 'Fourier conduction, composite walls, critical radius, LMTD/NTU heat exchangers, fins & radiation shields.',
      hi: 'फूरियर चालन, संयुक्त दीवार, क्रांतिक त्रिज्या, LMTD ऊष्मा विनिमयक, फिन्स व विकिरण।',
    },
  },
  {
    id: 'ic-engines-rac',
    number: 'ME-05',
    classLevel: 'Thermal & Fluid',
    name: { en: 'IC Engines & RAC', hi: 'IC इंजन एवं प्रशीतन (RAC)' },
    summary: {
      en: 'Otto, Diesel & Dual air-standard cycles, VCR refrigeration, COP, subcooling & psychrometric air-conditioning.',
      hi: 'ऑटो व डीजल चक्र, वाष्प संपीड़न प्रशीतन (VCR), COP व साइक्रोमेट्रिक एयर कंडीशनिंग।',
    },
  },
  {
    id: 'engg-mechanics',
    number: 'ME-06',
    classLevel: 'Design & Mechanics',
    name: { en: 'Engineering Mechanics', hi: 'अभियांत्रिकी यांत्रिकी (Mechanics)' },
    summary: {
      en: 'Equilibrium, Lami’s theorem, 2D pin-jointed trusses, flat/V-belt friction & flywheel energy fluctuation.',
      hi: 'संतुलन, लामी प्रमेय, 2D ट्रस, बेल्ट घर्षण एवं फ्लाईव्हील ऊर्जा उतार-चढ़ाव।',
    },
  },
  {
    id: 'som',
    number: 'ME-07',
    classLevel: 'Design & Mechanics',
    name: { en: 'Strength of Materials (SOM)', hi: 'पदार्थ सामर्थ्य (SOM)' },
    summary: {
      en: 'Beam SFD & BMD, pure bending, Mohr’s circle principal stresses, shaft torsion & Euler column buckling.',
      hi: 'बीम SFD/BMD, शुद्ध बंकन, मोहर वृत्त मुख्य प्रतिबल, शाफ्ट मरोड़ व यूलर बकलिंग।',
    },
  },
  {
    id: 'machine-design',
    number: 'ME-08',
    classLevel: 'Design & Mechanics',
    name: { en: 'Machine Design', hi: 'मशीन अभिकल्पन (Machine Design)' },
    summary: {
      en: 'Thin & thick Lamé pressure vessels, helical coil springs (Wahl factor), hydrodynamic bearings & fatigue.',
      hi: 'पतले व मोटे दाब पात्र, हेलिकल स्प्रिंग (वाह्ल गुणांक), जर्नल बेयरिंग व फटीग डिजाइन।',
    },
  },
  {
    id: 'tom-vibrations',
    number: 'ME-09',
    classLevel: 'Machines & Production',
    name: { en: 'Theory of Machines & Vibrations', hi: 'मशीन सिद्धांत एवं कंपन (TOM)' },
    summary: {
      en: 'Grashof 4-bar & slider-crank kinematics, involute spur gear trains, interference & damped forced vibrations.',
      hi: 'स्लाइडर-क्रैंक शुद्धगतिकी, इनवॉल्यूट स्पर गियर ट्रेन, व्यतिकरण एवं अवमंदित कंपन।',
    },
  },
  {
    id: 'manufacturing',
    number: 'ME-10',
    classLevel: 'Machines & Production',
    name: { en: 'Manufacturing & Production', hi: 'विनिर्माण एवं उत्पादन (Production)' },
    summary: {
      en: 'Merchant orthogonal cutting, Taylor tool life, flat rolling draft, sheet-metal blanking, casting & arc welding.',
      hi: 'मर्चेंट कटिंग, टेलर टूल लाइफ, फ्लैट रोलिंग, ब्लैंकिंग, च्वोरिनोव कास्टिंग व वेल्डिंग।',
    },
  },
];

const RAW_ME_SIMULATIONS: PhysicsSimulation[] = [
  ...THERMAL_FLUID_SIMULATIONS,
  ...DESIGN_MECH_SIMULATIONS,
  ...MACHINES_PROD_SIMULATIONS,
];

const FLAGSHIP_ORDER = [
  'otto-diesel-cycle',
  'beam-sfd-bmd',
  'venturi-bernoulli',
  'pelton-turbine',
  'mohrs-circle',
];

// Ordered so flagship high-impact Mechanical Engineering simulations appear right up front with zero duplicates
export const BUILTIN_SIMULATIONS: PhysicsSimulation[] = (() => {
  const byId = new Map<string, PhysicsSimulation>();
  for (const s of RAW_ME_SIMULATIONS) {
    if (!byId.has(s.id)) byId.set(s.id, s);
  }
  const ordered: PhysicsSimulation[] = [];
  const placed = new Set<string>();
  for (const id of FLAGSHIP_ORDER) {
    const found = byId.get(id);
    if (found) {
      ordered.push(found);
      placed.add(id);
    }
  }
  for (const s of RAW_ME_SIMULATIONS) {
    if (!placed.has(s.id)) {
      ordered.push(s);
      placed.add(s.id);
    }
  }
  return ordered;
})();

export function getSimulationsByChapter(
  chapterId: string,
  allSims: PhysicsSimulation[] = BUILTIN_SIMULATIONS
): PhysicsSimulation[] {
  return allSims.filter((s) => s.chapterId === chapterId);
}

export function getChapterById(chapterId: string): ChapterInfo | undefined {
  return CHAPTERS.find((c) => c.id === chapterId);
}

export function getDefaultParams(sim: PhysicsSimulation): Record<string, number> {
  const out: Record<string, number> = {};
  for (const v of sim.variables) {
    out[v.key] = v.defaultValue;
  }
  return out;
}

const SHORT_TAB_LABELS: Record<string, BilingualText> = {
  'otto-diesel-cycle': { en: 'Otto/Diesel IC', hi: 'ऑटो/डीजल' },
  'polytropic-pv': { en: 'Polytropic P-V', hi: 'पॉलिट्रोपिक P-V' },
  'carnot-cycle': { en: 'Carnot Cycle', hi: 'कार्नोट चक्र' },
  'rankine-cycle': { en: 'Rankine Plant', hi: 'रैंकिन प्लांट' },
  'venturi-bernoulli': { en: 'Venturi Flow', hi: 'वेंचुरी प्रवाह' },
  'pipe-darcy-friction': { en: 'Darcy Pipe', hi: 'डार्सी पाइप' },
  'reynolds-boundary': { en: 'Reynolds Flow', hi: 'रेनॉल्ड्स' },
  'pelton-turbine': { en: 'Pelton Wheel', hi: 'पेल्टन टर्बाइन' },
  'centrifugal-pump': { en: 'Centrifugal Pump', hi: 'अपकेंद्री पंप' },
  'francis-reaction': { en: 'Francis Turbine', hi: 'फ्रांसिस टर्बाइन' },
  'composite-conduction': { en: 'Composite Wall', hi: 'संयुक्त दीवार' },
  'heat-exchanger-lmtd': { en: 'LMTD Exchanger', hi: 'LMTD विनिमयक' },
  'radiation-stefan': { en: 'Radiation Shield', hi: 'विकिरण शील्ड' },
  'vcr-refrigeration': { en: 'VCR Cooling', hi: 'VCR प्रशीतन' },
  'psychrometry-ac': { en: 'Psychrometry', hi: 'साइक्रोमेट्री' },
  'belt-drive-friction': { en: 'Belt Friction', hi: 'बेल्ट घर्षण' },
  'truss-equilibrium': { en: '2D Truss', hi: '2D ट्रस' },
  'flywheel-energy': { en: 'Flywheel', hi: 'फ्लाईव्हील' },
  'beam-sfd-bmd': { en: 'Beam SFD/BMD', hi: 'बीम SFD/BMD' },
  'mohrs-circle': { en: "Mohr's Circle", hi: 'मोहर वृत्त' },
  'shaft-torsion': { en: 'Shaft Torsion', hi: 'शाफ्ट मरोड़' },
  'euler-buckling': { en: 'Euler Column', hi: 'यूलर स्तंभ' },
  'pressure-vessel': { en: 'Pressure Vessel', hi: 'दाब पात्र' },
  'helical-spring': { en: 'Helical Spring', hi: 'हेलिकल स्प्रिंग' },
  'journal-bearing': { en: 'Journal Bearing', hi: 'जर्नल बेयरिंग' },
  'four-bar-slider': { en: 'Slider-Crank', hi: 'स्लाइडर-क्रैंक' },
  'spur-gear-train': { en: 'Spur Gear', hi: 'स्पर गियर' },
  'damped-vibration': { en: 'Vibrations', hi: 'अवमंदित कंपन' },
  'merchant-cutting': { en: 'Metal Cutting', hi: 'धातु कर्तन' },
  'rolling-sheetmetal': { en: 'Rolling Mill', hi: 'रोलिंग मिल' },
  'casting-welding': { en: 'Casting/Weld', hi: 'कास्टिंग/वेल्ड' },
};

export function getSimShortTabLabel(sim: PhysicsSimulation): BilingualText {
  if (SHORT_TAB_LABELS[sim.id]) return SHORT_TAB_LABELS[sim.id];
  return {
    en: sim.title.en.length > 20 ? `${sim.title.en.slice(0, 19)}…` : sim.title.en,
    hi: sim.title.hi.length > 20 ? `${sim.title.hi.slice(0, 19)}…` : sim.title.hi,
  };
}

export function getComparePresetB(sim: PhysicsSimulation): {
  label: BilingualText;
  params: Record<string, number>;
} {
  const base = getDefaultParams(sim);
  const firstPrompt = sim.whatIfPrompts?.[0];
  if (firstPrompt?.targetParams && Object.keys(firstPrompt.targetParams).length > 0) {
    return {
      label: { en: 'Contrast Case (What-If)', hi: 'तुलनात्मक केस (What-If)' },
      params: { ...base, ...firstPrompt.targetParams },
    };
  }
  const v0 = sim.variables[0];
  if (v0) {
    const contrastVal = Number((v0.min + (v0.max - v0.min) * 0.78).toFixed(2));
    return {
      label: { en: `High ${v0.symbol} Case`, hi: `उच्च ${v0.symbol} केस` },
      params: { ...base, [v0.key]: contrastVal },
    };
  }
  return {
    label: { en: 'Contrast Preset', hi: 'तुलनात्मक प्रीसेट' },
    params: base,
  };
}

