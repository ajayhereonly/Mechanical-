import { evaluateExpression, formatPhysicsNumber } from './mathParser';

/**
 * Safe algebraic LHS = RHS physics equation solver (no eval / no Function),
 * bidirectional SI Physics Unit Converter, and Class 11-12 Physical Constants Deck.
 */

const RESERVED_IDENTIFIERS = new Set([
  'pi',
  'PI',
  'e',
  'g',
  'G',
  'c',
  'k_e',
  'R_gas',
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'sqrt',
  'abs',
  'log',
  'ln',
  'exp',
  'pow',
  'min',
  'max',
]);

export function extractEquationVariables(equation: string): string[] {
  const cleaned = equation.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  const matches = cleaned.match(/[a-zA-Z_][a-zA-Z0-9_]*/g) ?? [];
  const seen = new Set<string>();
  const vars: string[] = [];
  for (const token of matches) {
    if (RESERVED_IDENTIFIERS.has(token) || RESERVED_IDENTIFIERS.has(token.toLowerCase())) {
      continue;
    }
    if (!seen.has(token)) {
      seen.add(token);
      vars.push(token);
    }
  }
  return vars;
}

export interface CustomEquationResult {
  roots: number[];
  lhsExpr: string;
  rhsExpr: string;
  substitutedEquation: string;
  residual: number;
  error?: string;
}

/**
 * Solves `LHS = RHS` numerically for `unknownVar` given known values using
 * bracketed bisection + secant refinement across a wide logarithmic & linear grid.
 */
export function solveCustomEquation(
  rawEquation: string,
  unknownVar: string,
  knownValues: Record<string, number>
): CustomEquationResult {
  const parts = rawEquation.split('=');
  if (parts.length !== 2 || !parts[0].trim() || !parts[1].trim()) {
    return {
      roots: [],
      lhsExpr: rawEquation,
      rhsExpr: '',
      substitutedEquation: '',
      residual: NaN,
      error: 'Enter an equation with exactly one "=" sign (e.g. v^2 = u^2 + 2*a*s).',
    };
  }

  const lhsExpr = parts[0].trim();
  const rhsExpr = parts[1].trim();

  const evalDiff = (x: number): number => {
    const vars = { ...knownValues, [unknownVar]: x };
    const l = evaluateExpression(lhsExpr, vars);
    const r = evaluateExpression(rhsExpr, vars);
    if (l.value === null || r.value === null || !Number.isFinite(l.value) || !Number.isFinite(r.value)) {
      return NaN;
    }
    return l.value - r.value;
  };

  // Sample grid spanning [-1e6, 1e6] densely around 0 and common classroom scales
  const sampleSet = new Set<number>([0]);
  const posGrid: number[] = [];
  for (let exp = -6; exp <= 6; exp++) {
    const base = Math.pow(10, exp);
    for (const mult of [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8.5, 9.5]) {
      posGrid.push(base * mult);
    }
  }
  for (let x = -50; x <= 50; x += 0.5) sampleSet.add(Number(x.toFixed(4)));
  for (const v of posGrid) {
    sampleSet.add(v);
    sampleSet.add(-v);
  }
  const samples = Array.from(sampleSet).sort((a, b) => a - b);

  const rawRoots: number[] = [];

  const bisect = (a: number, b: number, fa: number): number | null => {
    let lo = a;
    let hi = b;
    let flo = fa;
    for (let iter = 0; iter < 68; iter++) {
      const mid = (lo + hi) * 0.5;
      const fmid = evalDiff(mid);
      if (!Number.isFinite(fmid)) return null;
      if (Math.abs(fmid) < 1e-11 || Math.abs(hi - lo) < 1e-11 * Math.max(1, Math.abs(mid))) {
        return mid;
      }
      if ((flo > 0 && fmid > 0) || (flo < 0 && fmid < 0)) {
        lo = mid;
        flo = fmid;
      } else {
        hi = mid;
      }
    }
    return (lo + hi) * 0.5;
  };

  let prevX: number | null = null;
  let prevF: number | null = null;

  for (const x of samples) {
    const fx = evalDiff(x);
    if (!Number.isFinite(fx)) {
      prevX = null;
      prevF = null;
      continue;
    }
    if (Math.abs(fx) < 1e-9) {
      rawRoots.push(x);
    } else if (prevX !== null && prevF !== null && ((prevF > 0 && fx < 0) || (prevF < 0 && fx > 0))) {
      // Avoid vertical asymptote false crossings where |f| explodes on both sides
      const midVal = evalDiff((prevX + x) * 0.5);
      if (Number.isFinite(midVal) && Math.abs(midVal) < Math.max(Math.abs(prevF), Math.abs(fx)) * 20 + 1e4) {
        const root = bisect(prevX, x, prevF);
        if (root !== null) {
          const check = evalDiff(root);
          if (Number.isFinite(check) && Math.abs(check) < 1e-4 * Math.max(1, Math.abs(prevF))) {
            rawRoots.push(root);
          }
        }
      }
    }
    prevX = x;
    prevF = fx;
  }

  // Deduplicate close roots & prefer positive real physics roots first
  const uniqueRoots: number[] = [];
  for (const r of rawRoots) {
    const snapped = Math.abs(r) < 1e-9 ? 0 : r;
    if (!uniqueRoots.some((u) => Math.abs(u - snapped) <= 1e-4 * Math.max(1, Math.abs(u)))) {
      uniqueRoots.push(snapped);
    }
  }
  uniqueRoots.sort((a, b) => {
    if (a >= 0 && b < 0) return -1;
    if (a < 0 && b >= 0) return 1;
    return Math.abs(a) - Math.abs(b);
  });

  if (uniqueRoots.length === 0) {
    return {
      roots: [],
      lhsExpr,
      rhsExpr,
      substitutedEquation: '',
      residual: NaN,
      error: `No real solution found for "${unknownVar}" in range [-10⁶, 10⁶]. Check signs or units.`,
    };
  }

  const primary = uniqueRoots[0];
  const residual = Math.abs(evalDiff(primary));

  // Build readable substituted equation
  const allVars: Record<string, number> = { ...knownValues, [unknownVar]: primary };
  const subst = rawEquation.replace(/[a-zA-Z_][a-zA-Z0-9_]*/g, (tok) => {
    if (tok === unknownVar) return `[${unknownVar}=${formatPhysicsNumber(primary, 4)}]`;
    if (Object.prototype.hasOwnProperty.call(allVars, tok)) {
      return formatPhysicsNumber(allVars[tok], 3);
    }
    return tok;
  });

  return {
    roots: uniqueRoots.slice(0, 4),
    lhsExpr,
    rhsExpr,
    substitutedEquation: subst,
    residual,
  };
}

export interface CustomEquationPreset {
  id: string;
  label: string;
  category: 'Thermal & Fluid' | 'SOM & Design' | 'Machines & Prod';
  equation: string;
  defaultUnknown: string;
  defaults: Record<string, number>;
  units: Record<string, string>;
}

export const CUSTOM_EQUATION_PRESETS: CustomEquationPreset[] = [
  {
    id: 'carnot-eta',
    label: 'Carnot Efficiency (eta = 1 - TL / TH)',
    category: 'Thermal & Fluid',
    equation: 'eta = 1 - TL / TH',
    defaultUnknown: 'eta',
    defaults: { eta: 0.667, TL: 300, TH: 900 },
    units: { eta: '', TL: 'K', TH: 'K' },
  },
  {
    id: 'darcy-head',
    label: 'Darcy–Weisbach Head Loss (hf = f * L * V^2 / (2 * g * D))',
    category: 'Thermal & Fluid',
    equation: 'hf = f * L * V^2 / (2 * g * D)',
    defaultUnknown: 'hf',
    defaults: { hf: 5.73, f: 0.025, L: 100, V: 3, D: 0.2 },
    units: { hf: 'm', f: '', L: 'm', V: 'm/s', D: 'm' },
  },
  {
    id: 'reynolds-num',
    label: 'Reynolds Number (Re = rho * V * D / mu)',
    category: 'Thermal & Fluid',
    equation: 'Re = rho * V * D / mu',
    defaultUnknown: 'Re',
    defaults: { Re: 200000, rho: 1000, V: 2, D: 0.1, mu: 0.001 },
    units: { Re: '', rho: 'kg/m³', V: 'm/s', D: 'm', mu: 'Pa·s' },
  },
  {
    id: 'fourier-cond',
    label: 'Fourier Conduction (Q = k * A * dT / L)',
    category: 'Thermal & Fluid',
    equation: 'Q = k * A * dT / L',
    defaultUnknown: 'Q',
    defaults: { Q: 4500, k: 45, A: 1.0, dT: 10, L: 0.1 },
    units: { Q: 'W', k: 'W/mK', A: 'm²', dT: 'K', L: 'm' },
  },
  {
    id: 'otto-eta',
    label: 'Otto Cycle Efficiency (eta = 1 - 1 / r^0.4)',
    category: 'Machines & Prod',
    equation: 'eta = 1 - 1 / r^0.4',
    defaultUnknown: 'eta',
    defaults: { eta: 0.585, r: 9 },
    units: { eta: '', r: '' },
  },
  {
    id: 'hoop-stress',
    label: 'Thin Cylinder Hoop Stress (sh = p * d / (2 * t))',
    category: 'SOM & Design',
    equation: 'sh = p * d / (2 * t)',
    defaultUnknown: 'sh',
    defaults: { sh: 100, p: 3, d: 800, t: 12 },
    units: { sh: 'MPa', p: 'MPa', d: 'mm', t: 'mm' },
  },
  {
    id: 'shaft-torsion',
    label: 'Solid Shaft Shear Stress (tau = 16 * T / (pi * d^3))',
    category: 'SOM & Design',
    equation: 'tau = 16 * T / (pi * d^3)',
    defaultUnknown: 'tau',
    defaults: { tau: 48.9, T: 1200000, d: 50 },
    units: { tau: 'MPa', T: 'N·mm', d: 'mm' },
  },
  {
    id: 'euler-column',
    label: 'Euler Buckling Load (Pcr = pi^2 * E * I / Le^2)',
    category: 'SOM & Design',
    equation: 'Pcr = pi^2 * E * I / Le^2',
    defaultUnknown: 'Pcr',
    defaults: { Pcr: 548311, E: 200e9, I: 2.5e-6, Le: 3 },
    units: { Pcr: 'N', E: 'Pa', I: 'm⁴', Le: 'm' },
  },
  {
    id: 'helical-stiff',
    label: 'Helical Spring Stiffness (k = G * d^4 / (8 * D^3 * n))',
    category: 'SOM & Design',
    equation: 'k = G * d^4 / (8 * D^3 * n)',
    defaultUnknown: 'k',
    defaults: { k: 15.6, G: 80000, d: 8, D: 64, n: 10 },
    units: { k: 'N/mm', G: 'MPa', d: 'mm', D: 'mm', n: '' },
  },
  {
    id: 'flywheel-de',
    label: 'Flywheel Energy Fluctuation (dE = I * w^2 * Cs)',
    category: 'Machines & Prod',
    equation: 'dE = I * w^2 * Cs',
    defaultUnknown: 'I',
    defaults: { dE: 4000, I: 202.6, w: 31.42, Cs: 0.02 },
    units: { dE: 'J', I: 'kg·m²', w: 'rad/s', Cs: '' },
  },
  {
    id: 'sdof-freq',
    label: 'Natural Frequency (fn = sqrt(k / m) / (2 * pi))',
    category: 'Machines & Prod',
    equation: 'fn = sqrt(k / m) / (2 * pi)',
    defaultUnknown: 'fn',
    defaults: { fn: 3.18, k: 4000, m: 10 },
    units: { fn: 'Hz', k: 'N/m', m: 'kg' },
  },
  {
    id: 'rolling-draft',
    label: 'Max Rolling Draft (dh = mu^2 * R)',
    category: 'Machines & Prod',
    equation: 'dh = mu^2 * R',
    defaultUnknown: 'dh',
    defaults: { dh: 3.6, mu: 0.12, R: 250 },
    units: { dh: 'mm', mu: '', R: 'mm' },
  },
];

// ================= SI ENGINEERING UNIT CONVERTER ENGINE =================

export interface UnitDefinition {
  id: string;
  symbol: string;
  name: string;
  toBase: (val: number) => number;
  fromBase: (val: number) => number;
  factorLabel: string;
}

export interface UnitCategory {
  id: string;
  nameEn: string;
  nameHi: string;
  baseSymbol: string;
  units: UnitDefinition[];
}

const lin = (factor: number) => ({
  toBase: (v: number) => v * factor,
  fromBase: (v: number) => v / factor,
});

export const UNIT_CATEGORIES: UnitCategory[] = [
  {
    id: 'pressure',
    nameEn: 'Pressure / Stress',
    nameHi: 'दाब / प्रतिबल',
    baseSymbol: 'Pa',
    units: [
      { id: 'Pa', symbol: 'Pa', name: 'Pascal (N/m²)', ...lin(1), factorLabel: '1 Pa = 1 N/m²' },
      { id: 'kPa', symbol: 'kPa', name: 'Kilopascal', ...lin(1e3), factorLabel: '1 kPa = 10³ Pa' },
      { id: 'bar', symbol: 'bar', name: 'Bar', ...lin(1e5), factorLabel: '1 bar = 10⁵ Pa = 100 kPa' },
      { id: 'MPa', symbol: 'MPa', name: 'Megapascal (N/mm²)', ...lin(1e6), factorLabel: '1 MPa = 1 N/mm² = 10 bar' },
      { id: 'GPa', symbol: 'GPa', name: 'Gigapascal (Modulus E)', ...lin(1e9), factorLabel: '1 GPa = 10³ MPa' },
      { id: 'atm', symbol: 'atm', name: 'Standard Atmosphere', ...lin(101325), factorLabel: '1 atm = 1.01325 bar' },
      { id: 'psi', symbol: 'psi', name: 'Pound per sq. inch', ...lin(6894.76), factorLabel: '1 bar = 14.504 psi' },
      { id: 'mmHg', symbol: 'mmHg', name: 'mm of Mercury', ...lin(133.322), factorLabel: '760 mmHg = 1 atm' },
    ],
  },
  {
    id: 'power',
    nameEn: 'Power / Refrigeration',
    nameHi: 'शक्ति / प्रशीतन (TR)',
    baseSymbol: 'W',
    units: [
      { id: 'W', symbol: 'W', name: 'Watt (J/s)', ...lin(1), factorLabel: '1 W = 1 N·m/s' },
      { id: 'kW', symbol: 'kW', name: 'Kilowatt', ...lin(1000), factorLabel: '1 kW = 10³ W' },
      { id: 'MW', symbol: 'MW', name: 'Megawatt (Power Plant)', ...lin(1e6), factorLabel: '1 MW = 10³ kW' },
      { id: 'HP_m', symbol: 'HP (Metric)', name: 'Metric Horsepower', ...lin(735.5), factorLabel: '1 Metric HP = 735.5 W' },
      { id: 'HP_i', symbol: 'HP (Mech)', name: 'Mechanical HP', ...lin(745.7), factorLabel: '1 Mech HP = 745.7 W' },
      { id: 'TR', symbol: 'TR', name: 'Ton of Refrigeration', ...lin(3516.85), factorLabel: '1 TR = 3.517 kW = 211 kJ/min' },
    ],
  },
  {
    id: 'energy',
    nameEn: 'Energy / Heat / Work',
    nameHi: 'ऊर्जा / ऊष्मा / कार्य',
    baseSymbol: 'J',
    units: [
      { id: 'J', symbol: 'J', name: 'Joule (N·m)', ...lin(1), factorLabel: '1 J = 1 N·m' },
      { id: 'kJ', symbol: 'kJ', name: 'Kilojoule', ...lin(1e3), factorLabel: '1 kJ = 10³ J' },
      { id: 'MJ', symbol: 'MJ', name: 'Megajoule', ...lin(1e6), factorLabel: '1 MJ = 10⁶ J' },
      { id: 'cal', symbol: 'cal', name: 'Calorie', ...lin(4.1868), factorLabel: '1 cal = 4.187 J' },
      { id: 'kcal', symbol: 'kcal', name: 'Kilocalorie', ...lin(4186.8), factorLabel: '1 kcal = 4.187 kJ' },
      { id: 'kWh', symbol: 'kWh', name: 'Kilowatt-Hour', ...lin(3.6e6), factorLabel: '1 kWh = 3600 kJ' },
      { id: 'BTU', symbol: 'BTU', name: 'British Thermal Unit', ...lin(1055.06), factorLabel: '1 BTU = 1.055 kJ' },
    ],
  },
  {
    id: 'rotation',
    nameEn: 'Rotational Speed',
    nameHi: 'घूर्णन चाल (RPM / ω)',
    baseSymbol: 'rad/s',
    units: [
      { id: 'rads', symbol: 'rad/s', name: 'Radians per second (ω)', ...lin(1), factorLabel: 'ω = 2πN/60' },
      { id: 'rpm', symbol: 'RPM', name: 'Revolutions per minute (N)', ...lin((2 * Math.PI) / 60), factorLabel: '60 RPM = 2π rad/s' },
      { id: 'rps', symbol: 'rev/s (Hz)', name: 'Revolutions per second', ...lin(2 * Math.PI), factorLabel: '1 rps = 2π rad/s' },
    ],
  },
  {
    id: 'viscosity',
    nameEn: 'Dynamic & Kinematic Viscosity',
    nameHi: 'श्यानता (Poise / Pa·s)',
    baseSymbol: 'Pa·s',
    units: [
      { id: 'Pas', symbol: 'Pa·s', name: 'Pascal-second (N·s/m²)', ...lin(1), factorLabel: '1 Pa·s = 10 Poise' },
      { id: 'P', symbol: 'Poise', name: 'Poise (dyne·s/cm²)', ...lin(0.1), factorLabel: '1 Poise = 0.1 Pa·s' },
      { id: 'cP', symbol: 'cP', name: 'Centipoise (Water ≈ 1 cP)', ...lin(1e-3), factorLabel: '1 cP = 10⁻³ Pa·s' },
    ],
  },
  {
    id: 'force',
    nameEn: 'Force / Load',
    nameHi: 'बल / भार',
    baseSymbol: 'N',
    units: [
      { id: 'N', symbol: 'N', name: 'Newton (SI)', ...lin(1), factorLabel: '1 N = 1 kg·m/s²' },
      { id: 'kN', symbol: 'kN', name: 'Kilonewton', ...lin(1000), factorLabel: '1 kN = 10³ N' },
      { id: 'MN', symbol: 'MN', name: 'Meganewton', ...lin(1e6), factorLabel: '1 MN = 10⁶ N' },
      { id: 'kgf', symbol: 'kgf', name: 'Kilogram-force', ...lin(9.81), factorLabel: '1 kgf = 9.81 N' },
    ],
  },
  {
    id: 'length',
    nameEn: 'Length / Metrology',
    nameHi: 'लंबाई / मापिकी',
    baseSymbol: 'm',
    units: [
      { id: 'm', symbol: 'm', name: 'Meter (SI)', ...lin(1), factorLabel: '1 m' },
      { id: 'cm', symbol: 'cm', name: 'Centimeter', ...lin(0.01), factorLabel: '1 cm = 10⁻² m' },
      { id: 'mm', symbol: 'mm', name: 'Millimeter', ...lin(1e-3), factorLabel: '1 mm = 10⁻³ m' },
      { id: 'um', symbol: 'μm (micron)', name: 'Micron (Tolerance)', ...lin(1e-6), factorLabel: '1 μm = 10⁻³ mm' },
      { id: 'in', symbol: 'inch', name: 'Inch', ...lin(0.0254), factorLabel: '1 in = 25.4 mm' },
    ],
  },
  {
    id: 'temperature',
    nameEn: 'Temperature',
    nameHi: 'तापमान',
    baseSymbol: 'K',
    units: [
      { id: 'K', symbol: 'K', name: 'Kelvin (SI Absolute)', toBase: (v) => v, fromBase: (v) => v, factorLabel: 'T(K) = T(°C) + 273.15' },
      { id: 'C', symbol: '°C', name: 'Celsius', toBase: (v) => v + 273.15, fromBase: (v) => v - 273.15, factorLabel: 'T(°C) = T(K) − 273.15' },
      {
        id: 'F',
        symbol: '°F',
        name: 'Fahrenheit',
        toBase: (v) => ((v - 32) * 5) / 9 + 273.15,
        fromBase: (v) => ((v - 273.15) * 9) / 5 + 32,
        factorLabel: 'F = (9/5)C + 32',
      },
    ],
  },
];

export interface InlineUnitOption {
  label: string;
  toSI: (val: number) => number;
}

export function getInlineUnitOptions(siUnit: string): InlineUnitOption[] {
  const u = siUnit.trim();
  if (u === 'm/s') {
    return [
      { label: 'm/s', toSI: (v) => v },
      { label: 'km/h', toSI: (v) => (v * 5) / 18 },
      { label: 'cm/s', toSI: (v) => v * 0.01 },
    ];
  }
  if (u === 'm') {
    return [
      { label: 'm', toSI: (v) => v },
      { label: 'cm', toSI: (v) => v * 0.01 },
      { label: 'mm', toSI: (v) => v * 0.001 },
    ];
  }
  if (u === 'Pa') {
    return [
      { label: 'Pa', toSI: (v) => v },
      { label: 'kPa', toSI: (v) => v * 1e3 },
      { label: 'bar', toSI: (v) => v * 1e5 },
      { label: 'MPa', toSI: (v) => v * 1e6 },
    ];
  }
  if (u === 'MPa') {
    return [
      { label: 'MPa', toSI: (v) => v },
      { label: 'bar', toSI: (v) => v * 0.1 },
      { label: 'GPa', toSI: (v) => v * 1000 },
    ];
  }
  if (u === 'K') {
    return [
      { label: 'K', toSI: (v) => v },
      { label: '°C', toSI: (v) => v + 273.15 },
    ];
  }
  if (u === 'N') {
    return [
      { label: 'N', toSI: (v) => v },
      { label: 'kN', toSI: (v) => v * 1000 },
      { label: 'kgf', toSI: (v) => v * 9.81 },
    ];
  }
  if (u === 'rad/s') {
    return [
      { label: 'rad/s', toSI: (v) => v },
      { label: 'RPM', toSI: (v) => (v * 2 * Math.PI) / 60 },
    ];
  }
  return [{ label: u || 'SI', toSI: (v) => v }];
}

// ================= MECHANICAL ENGINEERING CONSTANTS DECK =================

export interface PhysicalConstantItem {
  id: string;
  symbol: string;
  nameEn: string;
  nameHi: string;
  displayValue: string;
  numericValue: number;
  unit: string;
  dimension: string;
  category: 'Thermodynamics' | 'Fluids & Heat' | 'SOM & Materials' | 'Machines & Energy';
}

export const PHYSICAL_CONSTANTS: PhysicalConstantItem[] = [
  { id: 'Ru', symbol: 'R_u', nameEn: 'Universal Gas Constant', nameHi: 'सार्वत्रिक गैस नियतांक', displayValue: '8.314', numericValue: 8.314, unit: 'kJ/(kmol·K)', dimension: '[M L² T⁻² K⁻¹]', category: 'Thermodynamics' },
  { id: 'Rair', symbol: 'R_air', nameEn: 'Characteristic Gas Constant (Air)', nameHi: 'वायु का गैस नियतांक', displayValue: '0.287', numericValue: 0.287, unit: 'kJ/(kg·K)', dimension: '[L² T⁻² K⁻¹]', category: 'Thermodynamics' },
  { id: 'cp_air', symbol: 'c_p (Air)', nameEn: 'Specific Heat of Air (Const P)', nameHi: 'वायु की विशिष्ट ऊष्मा (c_p)', displayValue: '1.005', numericValue: 1.005, unit: 'kJ/(kg·K)', dimension: '[L² T⁻² K⁻¹]', category: 'Thermodynamics' },
  { id: 'cv_air', symbol: 'c_v (Air)', nameEn: 'Specific Heat of Air (Const V)', nameHi: 'वायु की विशिष्ट ऊष्मा (c_v)', displayValue: '0.718', numericValue: 0.718, unit: 'kJ/(kg·K)', dimension: '[L² T⁻² K⁻¹]', category: 'Thermodynamics' },
  { id: 'gamma_air', symbol: 'γ (Air)', nameEn: 'Adiabatic Index of Air (c_p/c_v)', nameHi: 'वायु का रुद्धोष्म घातांक', displayValue: '1.40', numericValue: 1.4, unit: 'ratio', dimension: '[M⁰ L⁰ T⁰]', category: 'Thermodynamics' },
  { id: 'TR', symbol: '1 TR', nameEn: 'One Ton of Refrigeration', nameHi: 'एक टन प्रशीतन (1 TR)', displayValue: '3.517', numericValue: 3.517, unit: 'kW (211 kJ/min)', dimension: '[M L² T⁻³]', category: 'Thermodynamics' },
  { id: 'sigma', symbol: 'σ', nameEn: 'Stefan–Boltzmann Constant', nameHi: 'स्टीफन–बोल्ट्ज़मान नियतांक', displayValue: '5.67 × 10⁻⁸', numericValue: 5.67e-8, unit: 'W/(m²·K⁴)', dimension: '[M T⁻³ K⁻⁴]', category: 'Fluids & Heat' },
  { id: 'rho_w', symbol: 'ρ_water', nameEn: 'Density of Water (4°C)', nameHi: 'जल का घनत्व', displayValue: '1000', numericValue: 1000, unit: 'kg/m³', dimension: '[M L⁻³]', category: 'Fluids & Heat' },
  { id: 'cp_w', symbol: 'c_water', nameEn: 'Specific Heat of Water', nameHi: 'जल की विशिष्ट ऊष्मा', displayValue: '4.187', numericValue: 4.187, unit: 'kJ/(kg·K)', dimension: '[L² T⁻² K⁻¹]', category: 'Fluids & Heat' },
  { id: 'mu_w', symbol: 'μ_water', nameEn: 'Dynamic Viscosity of Water (20°C)', nameHi: 'जल की गतिक श्यानता', displayValue: '1.0 × 10⁻³', numericValue: 1e-3, unit: 'Pa·s (1 cP)', dimension: '[M L⁻¹ T⁻¹]', category: 'Fluids & Heat' },
  { id: 'patm', symbol: 'P_atm', nameEn: 'Standard Atmospheric Pressure', nameHi: 'मानक वायुमंडलीय दाब', displayValue: '101.325', numericValue: 101.325, unit: 'kPa (1.013 bar)', dimension: '[M L⁻¹ T⁻²]', category: 'Fluids & Heat' },
  { id: 'E_steel', symbol: 'E_steel', nameEn: 'Young’s Modulus of Mild Steel', nameHi: 'माइल्ड स्टील का यंग मापांक', displayValue: '200 – 210', numericValue: 205, unit: 'GPa', dimension: '[M L⁻¹ T⁻²]', category: 'SOM & Materials' },
  { id: 'G_steel', symbol: 'G_steel', nameEn: 'Shear Modulus of Mild Steel', nameHi: 'माइल्ड स्टील का अपरूपण मापांक', displayValue: '80', numericValue: 80, unit: 'GPa', dimension: '[M L⁻¹ T⁻²]', category: 'SOM & Materials' },
  { id: 'nu_steel', symbol: 'ν_steel', nameEn: 'Poisson’s Ratio of Steel', nameHi: 'स्टील का पॉइसन अनुपात', displayValue: '0.30', numericValue: 0.3, unit: 'ratio', dimension: '[M⁰ L⁰ T⁰]', category: 'SOM & Materials' },
  { id: 'rho_steel', symbol: 'ρ_steel', nameEn: 'Density of Structural Steel', nameHi: 'स्टील का घनत्व', displayValue: '7850', numericValue: 7850, unit: 'kg/m³', dimension: '[M L⁻³]', category: 'SOM & Materials' },
  { id: 'g', symbol: 'g', nameEn: 'Standard Gravity', nameHi: 'मानक गुरुत्वीय त्वरण', displayValue: '9.81', numericValue: 9.81, unit: 'm/s²', dimension: '[L T⁻²]', category: 'Machines & Energy' },
  { id: 'hp', symbol: '1 HP', nameEn: 'Metric Horsepower', nameHi: 'मीट्रिक अश्वशक्ति', displayValue: '735.5', numericValue: 735.5, unit: 'W', dimension: '[M L² T⁻³]', category: 'Machines & Energy' },
];

