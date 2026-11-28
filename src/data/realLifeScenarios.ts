import { BilingualText, LiveSimTelemetry, PhysicsSimulation, SceneMode, SimplicityLevel } from '../types/physics';

export type RealLifeArchetype =
  | 'ic-engine-bay'
  | 'thermal-power-plant'
  | 'hydro-pelton-dam'
  | 'steel-bridge-girder'
  | 'cnc-lathe-shop'
  | 'hvac-chiller-plant'
  | 'pipeline-pumping-station'
  | 'gearbox-transmission'
  | 'boiler-pressure-drum'
  | 'rolling-steel-mill';

export interface RealLifeScenarioSpec {
  title: BilingualText;
  archetype: RealLifeArchetype;
  levels: {
    1: BilingualText;
    2: BilingualText;
    3: BilingualText;
  };
  realLifeStory: BilingualText;
}

const ARCHETYPE_BY_SIM: Record<string, RealLifeArchetype> = {
  'otto-diesel-cycle': 'ic-engine-bay',
  'four-bar-slider': 'ic-engine-bay',
  'flywheel-energy': 'ic-engine-bay',
  'polytropic-pv': 'thermal-power-plant',
  'carnot-cycle': 'thermal-power-plant',
  'rankine-cycle': 'thermal-power-plant',
  'composite-conduction': 'thermal-power-plant',
  'heat-exchanger-lmtd': 'thermal-power-plant',
  'radiation-stefan': 'thermal-power-plant',
  'pelton-turbine': 'hydro-pelton-dam',
  'francis-reaction': 'hydro-pelton-dam',
  'venturi-bernoulli': 'pipeline-pumping-station',
  'pipe-darcy-friction': 'pipeline-pumping-station',
  'reynolds-boundary': 'pipeline-pumping-station',
  'centrifugal-pump': 'pipeline-pumping-station',
  'beam-sfd-bmd': 'steel-bridge-girder',
  'truss-equilibrium': 'steel-bridge-girder',
  'euler-buckling': 'steel-bridge-girder',
  'mohrs-circle': 'steel-bridge-girder',
  'shaft-torsion': 'gearbox-transmission',
  'spur-gear-train': 'gearbox-transmission',
  'belt-drive-friction': 'gearbox-transmission',
  'damped-vibration': 'gearbox-transmission',
  'journal-bearing': 'gearbox-transmission',
  'pressure-vessel': 'boiler-pressure-drum',
  'helical-spring': 'boiler-pressure-drum',
  'vcr-refrigeration': 'hvac-chiller-plant',
  'psychrometry-ac': 'hvac-chiller-plant',
  'merchant-cutting': 'cnc-lathe-shop',
  'rolling-sheetmetal': 'rolling-steel-mill',
  'casting-welding': 'rolling-steel-mill',
};

const REAL_LIFE_TITLES: Record<string, BilingualText> = {
  'otto-diesel-cycle': { en: '4-Cylinder Car Engine & Diesel Generator', hi: '4-सिलेंडर कार इंजन व डीजल जनरेटर' },
  'beam-sfd-bmd': { en: 'EOT Factory Crane Girder & Steel Bridge', hi: 'फैक्ट्री ओवरहेड क्रेन गर्डर व स्टील पुल' },
  'venturi-bernoulli': { en: 'Water Works Main Pipeline Flow Meter', hi: 'जल आपूर्ति मुख्य पाइपलाइन वेंचुरी मीटर' },
  'pelton-turbine': { en: 'Himalayan High-Head Hydroelectric Dam', hi: 'हिमालयी उच्च-शीर्ष जलविद्युत बांध' },
  'rankine-cycle': { en: 'RVUNL Super Thermal Coal Power Station', hi: 'RVUNL सुपर थर्मल कोयला बिजली घर' },
  'carnot-cycle': { en: 'Theoretical Ceiling of Any Thermal Plant', hi: 'किसी भी थर्मल प्लांट की अधिकतम दक्षता सीमा' },
  'mohrs-circle': { en: 'Combined Bending-Torsion Crankshaft Check', hi: 'क्रैंकशाफ्ट का संयुक्त बंकन-मरोड़ विश्लेषण' },
  'shaft-torsion': { en: 'Truck Hollow Propeller Drive Shaft', hi: 'ट्रक का खोखला प्रोपेलर ड्राइव शाफ्ट' },
  'euler-buckling': { en: 'IC Engine Connecting Rod & Hydraulic Strut', hi: 'IC इंजन कनेक्टिंग रॉड व हाइड्रोलिक स्ट्रट' },
  'pressure-vessel': { en: 'High-Pressure Boiler Steam Drum & CNG Tank', hi: 'उच्च-दाब बॉयलर स्टीम ड्रम व CNG टैंक' },
  'helical-spring': { en: 'Railway Bogie & Motorcycle Shock Absorber', hi: 'रेलवे बोगी व मोटरसाइकिल शॉक एब्जॉर्बर' },
  'journal-bearing': { en: 'Steam Turbine Main Oil-Wedge Bearing', hi: 'स्टीम टर्बाइन मुख्य ऑयल-वेज बेयरिंग' },
  'spur-gear-train': { en: 'Automobile Manual Gearbox & Lathe Headstock', hi: 'कार गियरबॉक्स व लेथ मशीन हेडस्टॉक' },
  'four-bar-slider': { en: 'Reciprocating Engine Crank & Shaper Return', hi: 'रेसिप्रोकेटिंग इंजन क्रैंक व शेपर तंत्र' },
  'damped-vibration': { en: 'Diesel DG Set Anti-Vibration Rubber Mount', hi: 'डीजल जनरेटर का कंपन-रोधी रबर माउंट' },
  'vcr-refrigeration': { en: '1.5 Ton Split AC & Cold Storage Chiller', hi: '1.5 टन स्प्लिट AC व कोल्ड स्टोरेज चिलर' },
  'psychrometry-ac': { en: 'Desert Air Cooler vs Coastal HVAC Plant', hi: 'राजस्थान डेजर्ट कूलर बनाम तटीय HVAC प्लांट' },
  'composite-conduction': { en: 'Steel-Plant Refractory Furnace Wall', hi: 'स्टील प्लांट की रिफ्रैक्टरी भट्टी दीवार' },
  'heat-exchanger-lmtd': { en: 'Power Plant Economizer & Engine Oil Cooler', hi: 'पावर प्लांट इकोनॉमाइजर व ऑयल कूलर' },
  'radiation-stefan': { en: 'Cryogenic Liquid Oxygen Multi-Shield Tank', hi: 'क्रायोजेनिक लिक्विड ऑक्सीजन शील्ड टैंक' },
  'pipe-darcy-friction': { en: 'Cross-Country Crude Oil Pumping Pipeline', hi: 'लंबी दूरी की तेल पंपिंग पाइपलाइन' },
  'reynolds-boundary': { en: 'Hydraulic Oil Line vs Condenser Cooling Tube', hi: 'हाइड्रोलिक ऑयल लाइन बनाम कंडेनसर ट्यूब' },
  'centrifugal-pump': { en: 'Thermal Plant Boiler Feedwater Pump', hi: 'थर्मल प्लांट बॉयलर फीड-वाटर पंप' },
  'francis-reaction': { en: 'Bhakra & Rana Pratap Sagar Hydro Turbine', hi: 'भाखड़ा व राणा प्रताप सागर हाइड्रो टर्बाइन' },
  'belt-drive-friction': { en: 'Workshop Lathe Pulley & Flour Mill Drive', hi: 'वर्कशॉप लेथ पुली व आटा चक्की बेल्ट' },
  'truss-equilibrium': { en: 'Indian Railways Steel Truss Bridge', hi: 'भारतीय रेलवे का स्टील ट्रस पुल' },
  'flywheel-energy': { en: 'Sheet-Metal Punching Press & Tractor Engine', hi: 'शीट-मेटल पंचिंग प्रेस व ट्रैक्टर फ्लाईव्हील' },
  'merchant-cutting': { en: 'CNC Turning Center Carbide Tool Machining', hi: 'CNC लेथ मशीन पर कार्बाइड टूल कटिंग' },
  'rolling-sheetmetal': { en: 'Hot Strip Steel Rolling Mill & Stamping Press', hi: 'हॉट स्ट्रिप स्टील रोलिंग मिल व स्टैम्पिंग प्रेस' },
  'casting-welding': { en: 'Engine Block Sand Foundry & Boiler Welding', hi: 'इंजन ब्लॉक फाउंड्री व बॉयलर आर्क वेल्डिंग' },
  'polytropic-pv': { en: 'Industrial Air Compressor Piston Cylinder', hi: 'औद्योगिक एयर कंप्रेसर पिस्टन सिलेंडर' },
};

export function getRealLifeScenario(sim: PhysicsSimulation): RealLifeScenarioSpec {
  const archetype = ARCHETYPE_BY_SIM[sim.id] || 'ic-engine-bay';
  const title = REAL_LIFE_TITLES[sim.id] || {
    en: `Industrial Machine: ${sim.title.en}`,
    hi: `औद्योगिक मशीन: ${sim.title.hi}`,
  };

  return {
    title,
    archetype,
    levels: {
      1: {
        en: `${sim.title.en} obeys ${sim.formulaDisplay}. ${sim.explanation.en}`,
        hi: `${sim.title.hi} सूत्र ${sim.formulaDisplay} का पालन करता है। ${sim.explanation.hi}`,
      },
      2: {
        en: `Workshop view: ${sim.explanation.en} Adjust any slider to observe how the engineering readouts and diagram respond live.`,
        hi: `वर्कशॉप दृष्टिकोण: ${sim.explanation.hi} किसी भी स्लाइडर को बदलकर लाइव गणना और आरेख में तुरंत बदलाव देखें।`,
      },
      3: {
        en: `Real machine picture: ${sim.realLife.en} Drag the sliders to feel how engineers optimize this machine on the shop floor!`,
        hi: `असली मशीन उदाहरण: ${sim.realLife.hi} स्लाइडर हिलाकर देखें कि इंजीनियर प्लांट में इस मशीन को कैसे नियंत्रित करते हैं!`,
      },
    },
    realLifeStory: sim.realLife,
  };
}

export function buildWhyDidThatHappen(
  sim: PhysicsSimulation,
  params: Record<string, number>,
  telemetry: LiveSimTelemetry | null,
  sceneMode: SceneMode,
  lastChangedVarKey?: string | null
): BilingualText {
  const primaryReadout = telemetry?.readouts?.[0];
  const secondaryReadout = telemetry?.readouts?.[1];
  const readoutEn = primaryReadout
    ? `${primaryReadout.label.en} (${primaryReadout.symbol}) is now ${primaryReadout.value} ${primaryReadout.unit}`.trim()
    : '';
  const readoutHi = primaryReadout
    ? `${primaryReadout.label.hi} (${primaryReadout.symbol}) अभी ${primaryReadout.value} ${primaryReadout.unit} है`.trim()
    : '';

  const changedVar = lastChangedVarKey
    ? sim.variables.find((v) => v.key === lastChangedVarKey)
    : sim.variables[0];
  const changedVal = changedVar ? params[changedVar.key] ?? changedVar.defaultValue : null;

  if (sim.id === 'otto-diesel-cycle') {
    const r = params.r ?? 9;
    return {
      en: `With compression ratio r = ${r}:1, squeezing the air-fuel charge tighter raises peak cycle temperature and pressure before ignition, driving thermal efficiency up (${readoutEn}). Notice that at the exact same r, Otto beats Diesel because constant-volume heat addition rejects less waste heat!`,
      hi: `संपीड़न अनुपात r = ${r}:1 पर हवा-ईंधन मिश्रण अधिक दबता है, जिससे तापीय दक्षता बढ़ती है (${readoutHi})। समान r पर ऑटो चक्र हमेशा डीजल चक्र से अधिक दक्ष होता है क्योंकि स्थिर आयतन पर ऊष्मा मिलने से कम ऊर्जा व्यर्थ होती है।`,
    };
  }

  if (sim.id === 'beam-sfd-bmd') {
    const d = params.d ?? 240;
    return {
      en: `Because beam section modulus Z = bd²/6 grows with the square of depth d (${d} mm), making a girder taller dramatically slashes peak bending stress (${readoutEn}) while shear force crosses zero right beneath the load!`,
      hi: `खंड मापांक Z = bd²/6 गहराई d (${d} mm) के वर्ग के साथ बढ़ता है, इसलिए बीम को थोड़ा गहरा करने पर ही बंकन प्रतिबल बहुत तेजी से घटता है (${readoutHi})।`,
    };
  }

  if (sim.id === 'pelton-turbine') {
    const ratio = params.ratio ?? 0.48;
    const nearOpt = Math.abs(ratio - 0.5) < 0.08;
    return {
      en: nearOpt
        ? `Your bucket speed ratio u/V₁ = ${ratio.toFixed(2)} sits right near the theoretical sweet spot 0.50, extracting maximum jet momentum (${readoutEn})!`
        : `At u/V₁ = ${ratio.toFixed(2)}, the buckets move ${ratio < 0.5 ? 'too slowly' : 'too close to jet speed'}, leaving unused kinetic energy in the water leaving the runner (${readoutEn}). Try sliding u/V₁ to 0.50!`,
      hi: nearOpt
        ? `बकेट गति अनुपात u/V₁ = ${ratio.toFixed(2)} आदर्श मान 0.50 के करीब है, जिससे जल जेट से अधिकतम ऊर्जा निकल रही है (${readoutHi})!`
        : `u/V₁ = ${ratio.toFixed(2)} पर बकेट ${ratio < 0.5 ? 'बहुत धीमी' : 'बहुत तेज'} चल रही है जिससे दक्षता कम है (${readoutHi})। अधिकतम दक्षता के लिए इसे 0.50 करें!`,
    };
  }

  const varPartEn =
    changedVar && changedVal !== null
      ? `Changing ${changedVar.label.en} (${changedVar.symbol} = ${changedVal} ${changedVar.unit}) directly updates ${sim.formulaDisplay}. `
      : `Following ${sim.formulaDisplay}, `;
  const varPartHi =
    changedVar && changedVal !== null
      ? `${changedVar.label.hi} (${changedVar.symbol} = ${changedVal} ${changedVar.unit}) बदलने पर सूत्र ${sim.formulaDisplay} तुरंत बदलता है। `
      : `सूत्र ${sim.formulaDisplay} के अनुसार, `;

  const secEn = secondaryReadout
    ? ` Meanwhile, ${secondaryReadout.label.en} is ${secondaryReadout.value} ${secondaryReadout.unit}.`
    : '';
  const secHi = secondaryReadout
    ? ` साथ ही, ${secondaryReadout.label.hi} का मान ${secondaryReadout.value} ${secondaryReadout.unit} है।`
    : '';

  const modeHintEn =
    sceneMode === 'reallife' ? ` Industrial context: ${sim.realLife.en}` : ` ${sim.explanation.en}`;
  const modeHintHi =
    sceneMode === 'reallife' ? ` औद्योगिक अनुप्रयोग: ${sim.realLife.hi}` : ` ${sim.explanation.hi}`;

  return {
    en: `${varPartEn}${readoutEn ? `As a result, ${readoutEn}.` : ''}${secEn}${modeHintEn}`.trim(),
    hi: `${varPartHi}${readoutHi ? `इसके परिणामस्वरूप ${readoutHi}।` : ''}${secHi}${modeHintHi}`.trim(),
  };
}
