import { describe, it, expect } from 'vitest';
import {
  computeEquilibrium,
  computePltProfile,
  evaluateOperatingPoint,
  generateCompositeIprCurve,
  samplePltAtDepth,
  solveMultiRateRegression,
  type ReservoirLayer,
  type WellTestRowInput,
} from './commingled';
import { buildStoryChapters, explainCurrentState } from './storyEngine';

const TWO_LAYER_LAYERS: ReservoirLayer[] = [
  {
    id: 'oil-upper',
    nameEn: 'Upper Oil Zone',
    nameAr: 'الطبقة النفطية العليا',
    phase: 'oil',
    ps: 3200,
    J: 1.5,
    topDepthFt: 7200,
    bottomDepthFt: 7350,
    densityGcc: 0.82,
  },
  {
    id: 'water-lower',
    nameEn: 'Lower Water / Thief Zone',
    nameAr: 'طبقة الماء السفلى',
    phase: 'water',
    ps: 2400,
    J: 2.5,
    topDepthFt: 7600,
    bottomDepthFt: 7750,
    densityGcc: 1.04,
  },
];

const THREE_LAYER_LAYERS: ReservoirLayer[] = [
  {
    id: 'z1-oil',
    nameEn: 'Zone A — Upper Oil',
    nameAr: 'النطاق A — نفط علوي',
    phase: 'oil',
    ps: 3400,
    J: 1.2,
    topDepthFt: 7000,
    bottomDepthFt: 7120,
    densityGcc: 0.81,
  },
  {
    id: 'z2-oil',
    nameEn: 'Zone B — Middle Oil',
    nameAr: 'النطاق B — نفط أوسط',
    phase: 'oil',
    ps: 2800,
    J: 1.8,
    topDepthFt: 7300,
    bottomDepthFt: 7420,
    densityGcc: 0.84,
  },
  {
    id: 'z3-water',
    nameEn: 'Zone C — Lower Aquifer',
    nameAr: 'النطاق C — ماء سفلي',
    phase: 'water',
    ps: 2200,
    J: 3.0,
    topDepthFt: 7620,
    bottomDepthFt: 7740,
    densityGcc: 1.05,
  },
];

describe('Commingled Multi-Layer Physics Engine', () => {
  it('computes exact normal production rates and water cut when P_wf < min(p_si)', () => {
    const res = evaluateOperatingPoint(TWO_LAYER_LAYERS, 1800);
    // q_o = 1.5 * (3200 - 1800) = 2100
    // q_w = 2.5 * (2400 - 1800) = 1500
    expect(res.qOilSigned).toBeCloseTo(2100, 6);
    expect(res.qWaterSigned).toBeCloseTo(1500, 6);
    expect(res.qTotal).toBeCloseTo(3600, 6);
    expect(res.qNoCrossflow).toBeCloseTo(3600, 6);
    expect(res.crossflowLoss).toBeCloseTo(0, 6);
    expect(res.internalCrossflowRate).toBeCloseTo(0, 6);
    expect(res.waterCutPct).toBeCloseTo((1500 / 3600) * 100, 6);
    expect(res.status).toBe('NORMAL_PRODUCTION');
  });

  it('computes exact shut-in equilibrium P_eq with Q_total = 0 and exact internal crossflow', () => {
    const eq = computeEquilibrium(TWO_LAYER_LAYERS);
    // p_eq = (1.5*3200 + 2.5*2400) / (1.5 + 2.5) = (4800 + 6000) / 4 = 2700 psi
    // q_cf = 1.5 * (3200 - 2700) = 750 STB/d
    expect(eq.pEq).toBeCloseTo(2700, 8);
    expect(eq.qCrossflowAtEq).toBeCloseTo(750, 8);

    const atEq = evaluateOperatingPoint(TWO_LAYER_LAYERS, eq.pEq);
    expect(atEq.qTotal).toBeCloseTo(0, 8);
    expect(atEq.qOilSigned).toBeCloseTo(750, 8);
    expect(atEq.qWaterSigned).toBeCloseTo(-750, 8);
    expect(atEq.internalCrossflowRate).toBeCloseTo(750, 8);
    expect(atEq.waterCutPct).toBeCloseTo(0, 8);
    expect(atEq.status).toBe('SHUT_IN_EQUILIBRIUM');
  });

  it('enforces reverse-flow sign convention in crossflow window (p_sw < P_wf < p_so)', () => {
    // At P_wf = 2600 psi: q_o = 1.5*(3200-2600) = +900, q_w = 2.5*(2400-2600) = -500
    const res = evaluateOperatingPoint(TWO_LAYER_LAYERS, 2600);
    expect(res.layers[0].rate).toBeCloseTo(900, 6);
    expect(res.layers[0].direction).toBe('producing');
    expect(res.layers[1].rate).toBeCloseTo(-500, 6);
    expect(res.layers[1].direction).toBe('injecting');
    expect(res.qTotal).toBeCloseTo(400, 6);
    expect(res.qNoCrossflow).toBeCloseTo(900, 6);
    expect(res.crossflowLoss).toBeCloseTo(500, 6);
    expect(res.internalCrossflowRate).toBeCloseTo(500, 6);
    expect(res.waterCutPct).toBeCloseTo(0, 6);
    expect(res.status).toBe('CROSSFLOW_ACTIVE');
  });

  it('produces exact 3-layer equilibrium and piecewise kink coordinates at every p_si', () => {
    const ipr = generateCompositeIprCurve(THREE_LAYER_LAYERS, 60);
    // p_eq = (1.2*3400 + 1.8*2800 + 3.0*2200) / (1.2 + 1.8 + 3.0) = (4080 + 5040 + 6600) / 6 = 2620
    expect(ipr.equilibrium.pEq).toBeCloseTo(2620, 8);
    expect(ipr.kinks).toHaveLength(3);
    expect(ipr.kinks.map((k) => k.pwf)).toEqual([3400, 2800, 2200]);

    // At P_wf = 2800: Zone A produces 1.2*(3400-2800)=720, Zone B = 0, Zone C injects 3.0*(2200-2800)=-1800
    const midKink = ipr.kinks[1];
    expect(midKink.qNoCrossflow).toBeCloseTo(720, 6);
    expect(midKink.qTotal).toBeCloseTo(-1080, 6);
    expect(midKink.crossflowLoss).toBeCloseTo(1800, 6);
  });

  it('computes exact Virtual PLT cumulative flow and downward reverse spinner RPS during shut-in crossflow', () => {
    const plt = computePltProfile(TWO_LAYER_LAYERS, 2700, 6.184, 120);
    // Above upper perf (7100 ft): Q_total = 0 -> spinner = 0
    const aboveUpper = samplePltAtDepth(plt, 7100);
    expect(aboveUpper.qCumulative).toBeCloseTo(0, 4);
    expect(aboveUpper.spinnerRps).toBeCloseTo(0, 4);

    // Between upper and lower perfs (7475 ft): full downward crossflow Q = -750 STB/d!
    const betweenPerfs = samplePltAtDepth(plt, 7475);
    expect(betweenPerfs.qCumulative).toBeCloseTo(-750, 4);
    expect(betweenPerfs.velocityFtMin).toBeLessThan(0);
    expect(betweenPerfs.spinnerRps).toBeLessThan(0);
    // Oil flows downward into water zone -> density drops to oil density (0.82 g/cc)
    expect(betweenPerfs.mixtureDensityGcc).toBeCloseTo(0.82, 2);
    expect(betweenPerfs.waterHoldup).toBeCloseTo(0, 2);

    // Below lower perf (7800 ft): stagnant sump Q = 0
    const sump = samplePltAtDepth(plt, 7800);
    expect(sump.qCumulative).toBeCloseTo(0, 4);
    expect(sump.spinnerRps).toBeCloseTo(0, 4);
  });

  it('recovers exact J_o, J_w, p_so, p_sw, and R^2=1.0 from synthetic multi-rate well test (rates & total_wc modes)', () => {
    // True parameters: J_o = 1.5, p_so = 3200; J_w = 2.5, p_sw = 2400
    const rows: WellTestRowInput[] = [
      { id: 't1', pwf: 1600, qo: 2400, qw: 2000, qTotal: 4400, wcPct: (2000 / 4400) * 100 },
      { id: 't2', pwf: 1900, qo: 1950, qw: 1250, qTotal: 3200, wcPct: (1250 / 3200) * 100 },
      { id: 't3', pwf: 2200, qo: 1500, qw: 500, qTotal: 2000, wcPct: (500 / 2000) * 100 },
      // High P_wf inside crossflow window where surface separator reports qw = 0 (clamped!)
      { id: 't4', pwf: 2550, qo: 975, qw: 0, qTotal: 975, wcPct: 0 },
    ];

    const resRates = solveMultiRateRegression(rows, 'rates');
    expect(resRates.suspectedZeroWaterCount).toBe(1);
    expect(resRates.rows[3].isZeroWaterSuspected).toBe(true);
    expect(resRates.rows[3].usedForWaterFit).toBe(false);
    expect(resRates.oilFit.J).toBeCloseTo(1.5, 6);
    expect(resRates.oilFit.ps).toBeCloseTo(3200, 6);
    expect(resRates.oilFit.rSquared).toBeCloseTo(1.0, 8);
    expect(resRates.waterFit.J).toBeCloseTo(2.5, 6);
    expect(resRates.waterFit.ps).toBeCloseTo(2400, 6);
    expect(resRates.waterFit.rSquared).toBeCloseTo(1.0, 8);
    expect(resRates.pEq).toBeCloseTo(2700, 6);
    expect(resRates.qCrossflowAtEq).toBeCloseTo(750, 6);

    const resTotalWc = solveMultiRateRegression(rows, 'total_wc');
    expect(resTotalWc.oilFit.J).toBeCloseTo(1.5, 5);
    expect(resTotalWc.waterFit.J).toBeCloseTo(2.5, 5);
    expect(resTotalWc.pEq).toBeCloseTo(2700, 5);
  });

  it('matches verified PE17.pdf Classwork No. 7 exact regression and shut-in water-into-oil crossflow', () => {
    // Verified Table 1 & Table 2 from D:\Workspace\Coding\.NET\references\PE17.pdf (pp. 5-9)
    const cw7Rows: WellTestRowInput[] = [
      { id: 'cw7-1', pwf: 1300, qo: 7, qw: 40, qTotal: 47, wcPct: 85 },
      { id: 'cw7-2', pwf: 920, qo: 36, qw: 54, qTotal: 90, wcPct: 60 },
      { id: 'cw7-3', pwf: 630, qo: 65, qw: 60, qTotal: 125, wcPct: 48 },
      { id: 'cw7-4', pwf: 310, qo: 89, qw: 73, qTotal: 162, wcPct: 45 },
    ];
    const res = solveMultiRateRegression(cw7Rows, 'total_wc');
    expect(Math.abs(res.oilFit.J - 0.0845)).toBeLessThan(0.002);
    expect(Math.abs(res.oilFit.ps - 1373)).toBeLessThan(4);
    expect(Math.abs(res.waterFit.J - 0.0326)).toBeLessThan(0.002);
    expect(Math.abs(res.waterFit.ps - 2528)).toBeLessThan(20);
    expect(Math.abs(res.pEq - 1695)).toBeLessThan(5);
    expect(Math.abs(res.qCrossflowAtEq - 27.2)).toBeLessThan(0.6);
  });

  it('generates 5 valid Auto-Play chapters and accurate EN/AR live explanations for any well regime', () => {
    const ipr = generateCompositeIprCurve(TWO_LAYER_LAYERS, 60);
    const chapters = buildStoryChapters(TWO_LAYER_LAYERS, ipr);
    expect(chapters).toHaveLength(5);
    expect(chapters[0].targetPwf).toBeLessThan(ipr.equilibrium.minPs);
    expect(chapters[1].targetPwf).toBe(ipr.equilibrium.minPs);
    expect(chapters[3].targetPwf).toBeCloseTo(ipr.equilibrium.pEq, 1);
    expect(chapters[4].targetTab).toBe('regression');

    const shutInOp = evaluateOperatingPoint(TWO_LAYER_LAYERS, ipr.equilibrium.pEq);
    const enExpl = explainCurrentState(TWO_LAYER_LAYERS, shutInOp, ipr.equilibrium.pEq, 'en');
    const arExpl = explainCurrentState(TWO_LAYER_LAYERS, shutInOp, ipr.equilibrium.pEq, 'ar');
    expect(enExpl.severity).toBe('crimson');
    expect(enExpl.headline).toContain('750.0');
    expect(arExpl.severity).toBe('crimson');
    expect(arExpl.headline).toContain('750.0');
  });

  it('fails fast on invalid physics inputs (negative J, negative P_wf, identical P_wf regression)', () => {
    expect(() =>
      evaluateOperatingPoint([{ ...TWO_LAYER_LAYERS[0], J: -1 }, TWO_LAYER_LAYERS[1]], 2000)
    ).toThrow();
    expect(() => evaluateOperatingPoint(TWO_LAYER_LAYERS, -50)).toThrow();
    expect(() =>
      solveMultiRateRegression(
        [
          { id: 'a', pwf: 2000, qo: 1000, qw: 500, qTotal: 1500, wcPct: 33.3 },
          { id: 'b', pwf: 2000, qo: 900, qw: 400, qTotal: 1300, wcPct: 30.8 },
        ],
        'rates'
      )
    ).toThrow(/identical/i);
  });
});
