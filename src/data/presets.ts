import type { ReservoirLayer, WellTestRowInput } from '../physics/commingled';

export type PresetSourceKind = 'verified_cw7' | 'sample' | 'custom';

export interface FieldCasePreset {
  id: string;
  labelEn: string;
  labelAr: string;
  sourceKind: PresetSourceKind;
  isSample: boolean;
  descriptionEn: string;
  descriptionAr: string;
  defaultPwf: number;
  casingIdIn: number;
  layers: ReservoirLayer[];
  regressionRows: WellTestRowInput[];
}

export const FIELD_CASE_PRESETS: FieldCasePreset[] = [
  {
    id: 'pe17-cw7-verified',
    labelEn: 'PE17 Classwork No. 7 — High-P Water into Oil Sand (Verified)',
    labelAr: 'واجب PE17 رقم 7 — تدفق ماء عالي الضغط نحو الطبقة النفطية (موثّق)',
    sourceKind: 'verified_cw7',
    isSample: false,
    descriptionEn:
      'Verified from PE17.pdf (pp. 5–9, Production Engineering 4th Year): underlying high-pressure water zone (p_sw ≈ 2,528 psig) crossflows upward into the upper oil sand (p_so ≈ 1,373 psig) at ~27.2 bbl/d during shut-in (P_eq ≈ 1,695 psig).',
    descriptionAr:
      'بيانات موثّقة من محاضرة PE17 (صفحة 5–9): طبقة مائية سفلى عالية الضغط (2,528 psig) تتدفق صعوداً نحو الطبقة النفطية العليا (1,373 psig) بمعدل 27.2 برميل/يوم عند الغلق (P_eq ≈ 1,695 psig).',
    defaultPwf: 1695,
    casingIdIn: 2.441,
    layers: [
      {
        id: 'cw7-oil-upper',
        nameEn: 'Upper Oil Sand (CW7)',
        nameAr: 'الطبقة النفطية العليا (CW7)',
        phase: 'oil',
        ps: 1373,
        J: 0.0845,
        topDepthFt: 7150,
        bottomDepthFt: 7300,
        densityGcc: 0.83,
      },
      {
        id: 'cw7-water-lower',
        nameEn: 'Underlying Water Zone (CW7)',
        nameAr: 'الطبقة المائية السفلى (CW7)',
        phase: 'water',
        ps: 2528,
        J: 0.0326,
        topDepthFt: 7550,
        bottomDepthFt: 7700,
        densityGcc: 1.04,
      },
    ],
    regressionRows: [
      { id: 'cw7-t1', pwf: 1300, qo: 7, qw: 40, qTotal: 47, wcPct: 85 },
      { id: 'cw7-t2', pwf: 920, qo: 36, qw: 54, qTotal: 90, wcPct: 60 },
      { id: 'cw7-t3', pwf: 630, qo: 65, qw: 60, qTotal: 125, wcPct: 48 },
      { id: 'cw7-t4', pwf: 310, qo: 89, qw: 73, qTotal: 162, wcPct: 45 },
    ],
  },
  {
    id: 'kirkuk-dual-sample',
    labelEn: 'Kirkuk Dual-Zone Oil/Water (Sample Field Case)',
    labelAr: 'كركوك طبقتان نفط/ماء (حالة حقلية نموذجية)',
    sourceKind: 'sample',
    isSample: true,
    descriptionEn:
      'Upper oil carbonate interval commingled with a lower depleted aquifer thief zone. Illustrates oil loss into the lower water zone whenever P_wf exceeds 2,400 psia.',
    descriptionAr:
      'طبقة نفطية كربوناتية عليا مشتركة مع طبقة مائية سفلى مستنزفة. توضح فقدان النفط نحو الطبقة المائية السارقة عندما يتجاوز ضغط قاع البئر 2,400 psia.',
    defaultPwf: 2550,
    casingIdIn: 6.184,
    layers: [
      {
        id: 'zone-oil-1',
        nameEn: 'Upper Oil Zone (Layer 1)',
        nameAr: 'الطبقة النفطية العليا (1)',
        phase: 'oil',
        ps: 3200,
        J: 1.5,
        topDepthFt: 7200,
        bottomDepthFt: 7350,
        densityGcc: 0.82,
      },
      {
        id: 'zone-water-2',
        nameEn: 'Lower Water / Thief Zone (Layer 2)',
        nameAr: 'الطبقة المائية السفلى السارقة (2)',
        phase: 'water',
        ps: 2400,
        J: 2.5,
        topDepthFt: 7600,
        bottomDepthFt: 7750,
        densityGcc: 1.04,
      },
    ],
    regressionRows: [
      { id: 'r1', pwf: 1600, qo: 2405, qw: 1990, qTotal: 4395, wcPct: 45.28 },
      { id: 'r2', pwf: 1850, qo: 2020, qw: 1380, qTotal: 3400, wcPct: 40.59 },
      { id: 'r3', pwf: 2100, qo: 1655, qw: 745, qTotal: 2400, wcPct: 31.04 },
      { id: 'r4', pwf: 2300, qo: 1345, qw: 255, qTotal: 1600, wcPct: 15.94 },
      { id: 'r5', pwf: 2550, qo: 975, qw: 0, qTotal: 975, wcPct: 0 },
    ],
  },
  {
    id: 'high-diff-crossflow-sample',
    labelEn: 'High-Differential Crossflow Case (Sample Field Case)',
    labelAr: 'حالة فرق ضغط عالٍ وتدفق متقاطع حاد (حالة نموذجية)',
    sourceKind: 'sample',
    isSample: true,
    descriptionEn:
      'Severe 1,350 psi inter-layer pressure differential causing >1,500 STB/d internal oil-to-aquifer crossflow at shut-in equilibrium.',
    descriptionAr:
      'فرق ضغط حاد بمقدار 1,350 psi بين الطبقتين يسبب تدفقاً متقاطعاً داخلياً يتجاوز 1,500 برميل/يوم عند غلق البئر.',
    defaultPwf: 2825,
    casingIdIn: 6.184,
    layers: [
      {
        id: 'hd-oil-1',
        nameEn: 'Overpressured Upper Oil',
        nameAr: 'طبقة نفط عليا عالية الضغط',
        phase: 'oil',
        ps: 3650,
        J: 2.1,
        topDepthFt: 8100,
        bottomDepthFt: 8260,
        densityGcc: 0.79,
      },
      {
        id: 'hd-water-2',
        nameEn: 'Depleted Lower Thief Zone',
        nameAr: 'طبقة سارقة سفلى مستنزفة',
        phase: 'water',
        ps: 2300,
        J: 3.3,
        topDepthFt: 8520,
        bottomDepthFt: 8680,
        densityGcc: 1.06,
      },
    ],
    regressionRows: [
      { id: 'h1', pwf: 1500, qo: 4510, qw: 2645, qTotal: 7155, wcPct: 36.97 },
      { id: 'h2', pwf: 1800, qo: 3890, qw: 1645, qTotal: 5535, wcPct: 29.72 },
      { id: 'h3', pwf: 2100, qo: 3250, qw: 665, qTotal: 3915, wcPct: 16.99 },
      { id: 'h4', pwf: 2600, qo: 2205, qw: 0, qTotal: 2205, wcPct: 0 },
    ],
  },
  {
    id: 'three-layer-commingled-sample',
    labelEn: '3-Layer Stratified Formation (PE17 Concept · Sample)',
    labelAr: 'تكوين طبقي من 3 طبقات (مفهوم PE17 · حالة نموذجية)',
    sourceKind: 'sample',
    isSample: true,
    descriptionEn:
      'Three stacked intervals with differential depletion (inspired by PE17 pp. 1–3) producing two distinct No-Crossflow IPR kinks and stepped PLT spinner transitions.',
    descriptionAr:
      'ثلاث طبقات متراكبة باستنزاف تفاضلي (مستوحاة من محاضرة PE17 ص1–3) تُظهر انكسارات متدرجة في منحنى الأداء وتدرجاً واضحاً في سرعة مجس الإنتاجية.',
    defaultPwf: 2620,
    casingIdIn: 6.184,
    layers: [
      {
        id: 'z1-oil',
        nameEn: 'Zone A — Upper Oil',
        nameAr: 'النطاق A — نفط علوي',
        phase: 'oil',
        ps: 3450,
        J: 1.3,
        topDepthFt: 7000,
        bottomDepthFt: 7120,
        densityGcc: 0.81,
      },
      {
        id: 'z2-oil',
        nameEn: 'Zone B — Middle Oil',
        nameAr: 'النطاق B — نفط أوسط',
        phase: 'oil',
        ps: 2850,
        J: 1.9,
        topDepthFt: 7300,
        bottomDepthFt: 7420,
        densityGcc: 0.85,
      },
      {
        id: 'z3-water',
        nameEn: 'Zone C — Lower Aquifer',
        nameAr: 'النطاق C — ماء سفلي',
        phase: 'water',
        ps: 2200,
        J: 3.1,
        topDepthFt: 7620,
        bottomDepthFt: 7750,
        densityGcc: 1.05,
      },
    ],
    regressionRows: [
      { id: 'm1', pwf: 1500, qo: 5100, qw: 2170, qTotal: 7270, wcPct: 29.85 },
      { id: 'm2', pwf: 1750, qo: 4300, qw: 1395, qTotal: 5695, wcPct: 24.5 },
      { id: 'm3', pwf: 2050, qo: 3340, qw: 465, qTotal: 3805, wcPct: 12.22 },
      { id: 'm4', pwf: 2450, qo: 2060, qw: 0, qTotal: 2060, wcPct: 0 },
    ],
  },
  {
    id: 'custom-cw7-slot',
    labelEn: 'Custom / Editable Homework Slot',
    labelAr: 'إدخال مخصص / تمرين قابل للتعديل',
    sourceKind: 'custom',
    isSample: false,
    descriptionEn:
      'Editable workspace for live classroom problems. Enter reservoir pressures and PIs in the Layer Parameters drawer or solve them from test data in Regression Lab.',
    descriptionAr:
      'مساحة عمل قابلة للتعديل لإدخال بيانات المحاضرة أو التمارين مباشرة من درج معاملات الطبقات أو من مختبر الانحدار.',
    defaultPwf: 2400,
    casingIdIn: 6.184,
    layers: [
      {
        id: 'cw-layer-1',
        nameEn: 'Oil Layer (Custom)',
        nameAr: 'الطبقة النفطية (مخصص)',
        phase: 'oil',
        ps: 3000,
        J: 1.2,
        topDepthFt: 7100,
        bottomDepthFt: 7240,
        densityGcc: 0.83,
      },
      {
        id: 'cw-layer-2',
        nameEn: 'Water Layer (Custom)',
        nameAr: 'الطبقة المائية (مخصص)',
        phase: 'water',
        ps: 2350,
        J: 2.0,
        topDepthFt: 7480,
        bottomDepthFt: 7620,
        densityGcc: 1.03,
      },
    ],
    regressionRows: [
      { id: 'c1', pwf: 1700, qo: 1560, qw: 1300, qTotal: 2860, wcPct: 45.45 },
      { id: 'c2', pwf: 1950, qo: 1260, qw: 800, qTotal: 2060, wcPct: 38.83 },
      { id: 'c3', pwf: 2200, qo: 960, qw: 300, qTotal: 1260, wcPct: 23.81 },
    ],
  },
];
