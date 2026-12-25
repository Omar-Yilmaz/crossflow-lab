export type FluidPhase = 'oil' | 'water';

export interface ReservoirLayer {
  id: string;
  nameEn: string;
  nameAr: string;
  phase: FluidPhase;
  /** Static reservoir pressure p_si (psia) */
  ps: number;
  /** Productivity / injectivity index J_i (STB/d/psi) */
  J: number;
  /** Top perforation depth (ft MD) */
  topDepthFt: number;
  /** Bottom perforation depth (ft MD) */
  bottomDepthFt: number;
  /** In-situ fluid density (g/cc) */
  densityGcc: number;
}

export type LayerFlowDirection = 'producing' | 'injecting' | 'static';

export interface LayerOperatingResult {
  layerId: string;
  nameEn: string;
  nameAr: string;
  phase: FluidPhase;
  ps: number;
  J: number;
  /** Signed rate q_i = J_i * (p_si - P_wf), STB/d. Positive = into wellbore, negative = into formation */
  rate: number;
  /** No-crossflow (check-valve) rate max(0, q_i), STB/d */
  noCrossflowRate: number;
  direction: LayerFlowDirection;
  drawdownPsi: number;
}

export type WellOperatingStatus =
  | 'NORMAL_PRODUCTION'
  | 'CROSSFLOW_ACTIVE'
  | 'SHUT_IN_EQUILIBRIUM'
  | 'SURFACE_INJECTION';

export interface OperatingPointResult {
  pwf: number;
  layers: LayerOperatingResult[];
  /** Total algebraic surface rate Q_total = sum(q_i), STB/d */
  qTotal: number;
  /** No-crossflow composite rate Q_noCF = sum(max(0, q_i)), STB/d */
  qNoCrossflow: number;
  /** Crossflow loss penalty Q_noCF - Q_total = sum(|q_i| for q_i < 0), STB/d */
  crossflowLoss: number;
  /** True internal inter-layer crossflow rate min(sumPos, sumNeg), STB/d */
  internalCrossflowRate: number;
  /** Signed oil phase sum (STB/d) */
  qOilSigned: number;
  /** Signed water phase sum (STB/d) */
  qWaterSigned: number;
  /** Positive oil inflow sum (STB/d) */
  qOilProduced: number;
  /** Positive water inflow sum (STB/d) */
  qWaterProduced: number;
  /** Surface Water Cut (%) = max(0, q_w) / (max(0, q_o) + max(0, q_w)) * 100 */
  waterCutPct: number;
  status: WellOperatingStatus;
}

export interface EquilibriumResult {
  /** Shut-in equilibrium bottomhole pressure p_eq = sum(J_i * p_si) / sum(J_i) */
  pEq: number;
  /** Total productivity index sum(J_i) */
  jTotal: number;
  /** Exact internal crossflow rate at shut-in (Q_total = 0), STB/d */
  qCrossflowAtEq: number;
  /** Exact layer rates at p_eq (sum equals 0) */
  layerRatesAtEq: LayerOperatingResult[];
  minPs: number;
  maxPs: number;
}

export interface IprCurvePoint {
  pwf: number;
  qTotal: number;
  qNoCrossflow: number;
  crossflowLoss: number;
  internalCrossflowRate: number;
  qOilSigned: number;
  qWaterSigned: number;
  waterCutPct: number;
  layerRates: Record<string, number>;
}

export interface IprKinkPoint {
  layerId: string;
  nameEn: string;
  nameAr: string;
  phase: FluidPhase;
  pwf: number;
  qNoCrossflow: number;
  qTotal: number;
  crossflowLoss: number;
}

export interface DrawdownWindowInsight {
  /** Highest P_wf where zero inter-layer crossflow occurs (min(p_si)) */
  zeroCrossflowMaxPwf: number;
  /** Pivot P_wf where water rate crosses zero (if water layers exist), null otherwise */
  waterZeroPivotPwf: number | null;
  /** Oil rate at water-zero pivot (zero water cut & zero thief loss if p_so > p_sw) */
  oilRateAtWaterPivot: number | null;
  /** Recommended optimal drawdown window [minPwf, maxPwf] balancing oil yield & water cut */
  recommendedPwfRange: [number, number];
}

export interface CompositeIprResult {
  points: IprCurvePoint[];
  kinks: IprKinkPoint[];
  equilibrium: EquilibriumResult;
  maxPwfPlot: number;
  maxRatePlot: number;
  minRatePlot: number;
  drawdownInsight: DrawdownWindowInsight;
}

export type RegressionInputMode = 'rates' | 'total_wc';

export interface WellTestRowInput {
  id: string;
  pwf: number;
  /** Used in 'rates' mode (STB/d) */
  qo: number;
  /** Used in 'rates' mode (STB/d; negative allowed for downhole PLT crossflow rates) */
  qw: number;
  /** Used in 'total_wc' mode (STB/d) */
  qTotal: number;
  /** Used in 'total_wc' mode (0..100%) */
  wcPct: number;
  /** Manual override: if undefined, auto-excludes suspected zero-clamped surface water rows */
  includeWaterOverride?: boolean;
}

export interface ResolvedWellTestRow {
  id: string;
  pwf: number;
  qo: number;
  qw: number;
  qTotal: number;
  wcPct: number;
  isZeroWaterSuspected: boolean;
  usedForWaterFit: boolean;
}

export interface LinearFitMetrics {
  /** Number of points used in OLS regression */
  n: number;
  /** Slope b = dq / dP_wf (negative for standard linear IPR) */
  slope: number;
  /** Intercept a = q(P_wf = 0) = J * p_s */
  intercept: number;
  /** Productivity Index J = -slope (STB/d/psi) */
  J: number;
  /** Static Reservoir Pressure p_s = intercept / J (psia) */
  ps: number;
  /** Coefficient of determination R^2 */
  rSquared: number;
  /** Intermediate arithmetic sums for transparent KaTeX derivation */
  sumX: number;
  sumY: number;
  sumXX: number;
  sumXY: number;
  meanX: number;
  meanY: number;
  sxx: number;
  sxy: number;
  syy: number;
  ssRes: number;
  predicted: { pwf: number; observed: number; fitted: number; residual: number }[];
}

export interface MultiRateRegressionResult {
  rows: ResolvedWellTestRow[];
  oilFit: LinearFitMetrics;
  waterFit: LinearFitMetrics;
  /** Derived commingled shut-in equilibrium pressure from fitted J_o, p_so, J_w, p_sw */
  pEq: number;
  /** Derived shut-in internal crossflow rate J_o * (p_so - p_eq) */
  qCrossflowAtEq: number;
  suspectedZeroWaterCount: number;
  warnings: string[];
}

export interface PltSamplePoint {
  depthFt: number;
  /** Signed cumulative upward wellbore flow Q(z) in STB/d (negative = downward crossflow) */
  qCumulative: number;
  /** Signed fluid velocity (ft/min) inside casing */
  velocityFtMin: number;
  /** Signed spinner revolutions per second (RPS) */
  spinnerRps: number;
  /** Local mixture density (g/cc) measured by gradiomanometer */
  mixtureDensityGcc: number;
  /** Local water holdup fraction (0..1) */
  waterHoldup: number;
  /** Active zone id if depth lies inside a perforated interval */
  inZoneId: string | null;
}

export interface PltProfileResult {
  samples: PltSamplePoint[];
  minDepthFt: number;
  maxDepthFt: number;
  casingIdIn: number;
  maxAbsFlow: number;
  maxAbsRps: number;
}

const EPS = 1e-6;
const BBL_TO_FT3 = 5.6145833333;
const MIN_PER_DAY = 1440;
const SPINNER_THRESHOLD_FT_MIN = 0.8;
const SPINNER_SLOPE_RPS_PER_FT_MIN = 0.085;

/**
 * Validates reservoir layers fail-fast before any calculation.
 */
export function validateLayers(layers: ReservoirLayer[]): void {
  if (!Array.isArray(layers) || layers.length < 2 || layers.length > 3) {
    throw new Error(`Expected 2 or 3 commingled layers; received ${layers?.length ?? 0}.`);
  }
  for (const layer of layers) {
    if (!Number.isFinite(layer.ps) || layer.ps <= 0) {
      throw new Error(`Layer "${layer.id}" static pressure p_s must be finite and > 0 (got ${layer.ps}).`);
    }
    if (!Number.isFinite(layer.J) || layer.J <= 0) {
      throw new Error(`Layer "${layer.id}" productivity index J must be finite and > 0 (got ${layer.J}).`);
    }
    if (
      !Number.isFinite(layer.topDepthFt) ||
      !Number.isFinite(layer.bottomDepthFt) ||
      layer.bottomDepthFt <= layer.topDepthFt
    ) {
      throw new Error(
        `Layer "${layer.id}" perforation interval must satisfy bottomDepthFt > topDepthFt.`
      );
    }
    if (!Number.isFinite(layer.densityGcc) || layer.densityGcc <= 0) {
      throw new Error(`Layer "${layer.id}" density must be finite and > 0.`);
    }
  }
}

/**
 * Evaluates signed layer rates, total surface rate, no-crossflow composite rate,
 * water cut, and crossflow status at a specific bottomhole flowing pressure P_wf.
 */
export function evaluateOperatingPoint(
  layers: ReservoirLayer[],
  pwf: number
): OperatingPointResult {
  validateLayers(layers);
  if (!Number.isFinite(pwf) || pwf < 0) {
    throw new Error(`Bottomhole flowing pressure P_wf must be finite and >= 0 (got ${pwf}).`);
  }

  let qTotal = 0;
  let qNoCrossflow = 0;
  let sumPos = 0;
  let sumNeg = 0;
  let qOilSigned = 0;
  let qWaterSigned = 0;
  let qOilProduced = 0;
  let qWaterProduced = 0;

  const layerResults: LayerOperatingResult[] = layers.map((layer) => {
    const drawdownPsi = layer.ps - pwf;
    const rate = layer.J * drawdownPsi;
    const noCrossflowRate = Math.max(0, rate);

    let direction: LayerFlowDirection = 'static';
    if (rate > EPS) direction = 'producing';
    else if (rate < -EPS) direction = 'injecting';

    qTotal += rate;
    qNoCrossflow += noCrossflowRate;
    if (rate > 0) sumPos += rate;
    else sumNeg += -rate;

    if (layer.phase === 'oil') {
      qOilSigned += rate;
      if (rate > 0) qOilProduced += rate;
    } else {
      qWaterSigned += rate;
      if (rate > 0) qWaterProduced += rate;
    }

    return {
      layerId: layer.id,
      nameEn: layer.nameEn,
      nameAr: layer.nameAr,
      phase: layer.phase,
      ps: layer.ps,
      J: layer.J,
      rate,
      noCrossflowRate,
      direction,
      drawdownPsi,
    };
  });

  const crossflowLoss = qNoCrossflow - qTotal;
  const internalCrossflowRate = Math.min(sumPos, sumNeg);

  const posOil = Math.max(0, qOilSigned);
  const posWater = Math.max(0, qWaterSigned);
  const wcDenom = posOil + posWater;
  const waterCutPct = wcDenom > EPS ? (posWater / wcDenom) * 100 : 0;

  let status: WellOperatingStatus = 'NORMAL_PRODUCTION';
  if (Math.abs(qTotal) <= 1e-2 && internalCrossflowRate > 1e-2) {
    status = 'SHUT_IN_EQUILIBRIUM';
  } else if (internalCrossflowRate > 1e-2) {
    status = 'CROSSFLOW_ACTIVE';
  } else if (qTotal < -1e-2) {
    status = 'SURFACE_INJECTION';
  }

  return {
    pwf,
    layers: layerResults,
    qTotal,
    qNoCrossflow,
    crossflowLoss,
    internalCrossflowRate,
    qOilSigned,
    qWaterSigned,
    qOilProduced,
    qWaterProduced,
    waterCutPct,
    status,
  };
}

/**
 * Computes exact shut-in equilibrium pressure p_eq (where Q_total = 0)
 * and exact internal crossflow rate at shut-in.
 */
export function computeEquilibrium(layers: ReservoirLayer[]): EquilibriumResult {
  validateLayers(layers);

  const jTotal = layers.reduce((acc, l) => acc + l.J, 0);
  const weightedPs = layers.reduce((acc, l) => acc + l.J * l.ps, 0);
  const pEq = weightedPs / jTotal;

  const atEq = evaluateOperatingPoint(layers, pEq);
  const minPs = Math.min(...layers.map((l) => l.ps));
  const maxPs = Math.max(...layers.map((l) => l.ps));

  return {
    pEq,
    jTotal,
    qCrossflowAtEq: atEq.internalCrossflowRate,
    layerRatesAtEq: atEq.layers,
    minPs,
    maxPs,
  };
}

/**
 * Generates synchronized Composite Commingled IPR curves (True Crossflow Linear +
 * No-Crossflow Piecewise Kinked) with exact knots at every layer p_si and p_eq.
 */
export function generateCompositeIprCurve(
  layers: ReservoirLayer[],
  gridSamples = 80
): CompositeIprResult {
  validateLayers(layers);

  const equilibrium = computeEquilibrium(layers);
  const maxPwfPlot = Math.ceil((equilibrium.maxPs * 1.08) / 100) * 100;

  const pwfSet = new Set<number>();
  pwfSet.add(0);
  pwfSet.add(equilibrium.pEq);
  pwfSet.add(maxPwfPlot);
  for (const layer of layers) {
    pwfSet.add(layer.ps);
  }
  for (let i = 0; i <= gridSamples; i++) {
    pwfSet.add((maxPwfPlot * i) / gridSamples);
  }

  const sortedPwf = Array.from(pwfSet).sort((a, b) => a - b);

  const points: IprCurvePoint[] = sortedPwf.map((pwf) => {
    const evalPt = evaluateOperatingPoint(layers, pwf);
    const layerRates: Record<string, number> = {};
    for (const lr of evalPt.layers) {
      layerRates[lr.layerId] = lr.rate;
    }
    return {
      pwf,
      qTotal: evalPt.qTotal,
      qNoCrossflow: evalPt.qNoCrossflow,
      crossflowLoss: evalPt.crossflowLoss,
      internalCrossflowRate: evalPt.internalCrossflowRate,
      qOilSigned: evalPt.qOilSigned,
      qWaterSigned: evalPt.qWaterSigned,
      waterCutPct: evalPt.waterCutPct,
      layerRates,
    };
  });

  const kinks: IprKinkPoint[] = [...layers]
    .sort((a, b) => b.ps - a.ps)
    .map((layer) => {
      const ev = evaluateOperatingPoint(layers, layer.ps);
      return {
        layerId: layer.id,
        nameEn: layer.nameEn,
        nameAr: layer.nameAr,
        phase: layer.phase,
        pwf: layer.ps,
        qNoCrossflow: ev.qNoCrossflow,
        qTotal: ev.qTotal,
        crossflowLoss: ev.crossflowLoss,
      };
    });

  const waterLayers = layers.filter((l) => l.phase === 'water');
  let waterZeroPivotPwf: number | null = null;
  let oilRateAtWaterPivot: number | null = null;
  if (waterLayers.length > 0) {
    const jW = waterLayers.reduce((s, l) => s + l.J, 0);
    const jWPs = waterLayers.reduce((s, l) => s + l.J * l.ps, 0);
    waterZeroPivotPwf = jWPs / jW;
    const evPivot = evaluateOperatingPoint(layers, waterZeroPivotPwf);
    oilRateAtWaterPivot = Math.max(0, evPivot.qOilSigned);
  }

  const zeroCrossflowMaxPwf = equilibrium.minPs;
  // Recommended drawdown window: just below minPs (prevents crossflow while keeping WC controlled)
  const recHigh = zeroCrossflowMaxPwf;
  const recLow = Math.max(0, Math.round(zeroCrossflowMaxPwf * 0.65));

  const allRates = points.flatMap((p) => [
    p.qTotal,
    p.qNoCrossflow,
    ...Object.values(p.layerRates),
  ]);
  const maxRatePlot = Math.max(...allRates, 100);
  const minRatePlot = Math.min(...allRates, 0);

  return {
    points,
    kinks,
    equilibrium,
    maxPwfPlot,
    maxRatePlot,
    minRatePlot,
    drawdownInsight: {
      zeroCrossflowMaxPwf,
      waterZeroPivotPwf,
      oilRateAtWaterPivot,
      recommendedPwfRange: [recLow, recHigh],
    },
  };
}

/**
 * Exact Ordinary Least Squares fit for q(P_wf) = a + b * P_wf = J * (p_s - P_wf).
 */
export function fitLinearIpr(
  points: { pwf: number; rate: number }[],
  label = 'Layer'
): LinearFitMetrics {
  if (points.length < 2) {
    throw new Error(`${label} regression requires at least 2 valid test rows (received ${points.length}).`);
  }

  const n = points.length;
  let sumX = 0;
  let sumY = 0;
  let sumXX = 0;
  let sumXY = 0;

  for (const pt of points) {
    if (!Number.isFinite(pt.pwf) || !Number.isFinite(pt.rate)) {
      throw new Error(`${label} regression received non-finite test values.`);
    }
    sumX += pt.pwf;
    sumY += pt.rate;
    sumXX += pt.pwf * pt.pwf;
    sumXY += pt.pwf * pt.rate;
  }

  const meanX = sumX / n;
  const meanY = sumY / n;

  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (const pt of points) {
    const dx = pt.pwf - meanX;
    const dy = pt.rate - meanY;
    sxx += dx * dx;
    sxy += dx * dy;
    syy += dy * dy;
  }

  if (sxx <= 1e-12) {
    throw new Error(`${label} regression failed: all P_wf values are identical (zero pressure variance).`);
  }

  const slope = sxy / sxx;
  const intercept = meanY - slope * meanX;
  const J = -slope;

  if (J <= 1e-9) {
    throw new Error(
      `${label} regression produced non-positive Productivity Index (J = ${J.toFixed(4)}). Check that flow rate increases as P_wf decreases.`
    );
  }

  const ps = intercept / J;

  let ssRes = 0;
  const predicted = points.map((pt) => {
    const fitted = intercept + slope * pt.pwf;
    const residual = pt.rate - fitted;
    ssRes += residual * residual;
    return {
      pwf: pt.pwf,
      observed: pt.rate,
      fitted,
      residual,
    };
  });

  const rSquared = syy <= 1e-12 ? (ssRes <= 1e-12 ? 1 : 0) : Math.max(0, 1 - ssRes / syy);

  return {
    n,
    slope,
    intercept,
    J,
    ps,
    rSquared,
    sumX,
    sumY,
    sumXX,
    sumXY,
    meanX,
    meanY,
    sxx,
    sxy,
    syy,
    ssRes,
    predicted,
  };
}

/**
 * Multi-Rate Well Test Linear Regression Solver supporting (P_wf, q_o, q_w) and (P_wf, Q_total, WC%).
 * Automatically flags zero-clamped surface water rows (q_w = 0 at high P_wf during crossflow).
 */
export function solveMultiRateRegression(
  rawRows: WellTestRowInput[],
  inputMode: RegressionInputMode = 'rates'
): MultiRateRegressionResult {
  if (rawRows.length < 2 || rawRows.length > 6) {
    throw new Error(`Multi-rate well test accepts 2 to 6 rows (received ${rawRows.length}).`);
  }

  const normalized = rawRows.map((row) => {
    if (!Number.isFinite(row.pwf) || row.pwf < 0) {
      throw new Error(`Row "${row.id}" has invalid P_wf (${row.pwf}).`);
    }
    if (inputMode === 'total_wc') {
      if (!Number.isFinite(row.qTotal) || !Number.isFinite(row.wcPct)) {
        throw new Error(`Row "${row.id}" has non-finite Q_total or WC%.`);
      }
      if (row.wcPct < 0 || row.wcPct > 100) {
        throw new Error(`Row "${row.id}" WC% must be between 0 and 100.`);
      }
      const qw = row.qTotal * (row.wcPct / 100);
      const qo = row.qTotal - qw;
      return {
        id: row.id,
        pwf: row.pwf,
        qo,
        qw,
        qTotal: row.qTotal,
        wcPct: row.wcPct,
        includeWaterOverride: row.includeWaterOverride,
      };
    } else {
      if (!Number.isFinite(row.qo) || !Number.isFinite(row.qw)) {
        throw new Error(`Row "${row.id}" has non-finite q_o or q_w.`);
      }
      const posO = Math.max(0, row.qo);
      const posW = Math.max(0, row.qw);
      const qTotal = row.qo + row.qw;
      const wcPct = posO + posW > EPS ? (posW / (posO + posW)) * 100 : 0;
      return {
        id: row.id,
        pwf: row.pwf,
        qo: row.qo,
        qw: row.qw,
        qTotal,
        wcPct,
        includeWaterOverride: row.includeWaterOverride,
      };
    }
  });

  const nonZeroWaterRows = normalized.filter((r) => Math.abs(r.qw) > EPS);
  const highestNonZeroWaterPwf =
    nonZeroWaterRows.length > 0 ? Math.max(...nonZeroWaterRows.map((r) => r.pwf)) : -Infinity;

  const warnings: string[] = [];
  let suspectedZeroWaterCount = 0;

  const resolvedRows: ResolvedWellTestRow[] = normalized.map((r) => {
    // Suspected surface zero-clamp: qw === 0 while pwf >= highest positive water test pwf and >= 2 positive water points exist
    const isZeroWaterSuspected =
      Math.abs(r.qw) <= EPS &&
      nonZeroWaterRows.length >= 2 &&
      r.pwf >= highestNonZeroWaterPwf - EPS;

    if (isZeroWaterSuspected) {
      suspectedZeroWaterCount += 1;
    }

    const usedForWaterFit =
      r.includeWaterOverride !== undefined
        ? r.includeWaterOverride
        : !isZeroWaterSuspected;

    return {
      id: r.id,
      pwf: r.pwf,
      qo: r.qo,
      qw: r.qw,
      qTotal: r.qTotal,
      wcPct: r.wcPct,
      isZeroWaterSuspected,
      usedForWaterFit,
    };
  });

  if (suspectedZeroWaterCount > 0) {
    warnings.push(
      `Detected ${suspectedZeroWaterCount} surface test row(s) with q_w = 0 at high P_wf (likely clamped during crossflow). Auto-excluded from water-zone fit to protect J_w and p_sw accuracy.`
    );
  }

  const oilFit = fitLinearIpr(
    resolvedRows.map((r) => ({ pwf: r.pwf, rate: r.qo })),
    'Oil Zone'
  );

  const waterCandidates = resolvedRows.filter((r) => r.usedForWaterFit);
  if (waterCandidates.length < 2) {
    throw new Error(
      'Water Zone regression requires at least 2 included test rows with distinct P_wf values.'
    );
  }
  const waterFit = fitLinearIpr(
    waterCandidates.map((r) => ({ pwf: r.pwf, rate: r.qw })),
    'Water Zone'
  );

  const pEq = (oilFit.J * oilFit.ps + waterFit.J * waterFit.ps) / (oilFit.J + waterFit.J);
  const qCrossflowAtEq = Math.abs(oilFit.J * (oilFit.ps - pEq));

  return {
    rows: resolvedRows,
    oilFit,
    waterFit,
    pEq,
    qCrossflowAtEq,
    suspectedZeroWaterCount,
    warnings,
  };
}

/**
 * Computes exact depth-resolved Virtual PLT Profile using conservation of mass:
 * Q(z) = sum_i q_i * clamp((bottom_i - z) / (bottom_i - top_i), 0, 1)
 * Positive Q(z) = upward flow toward surface; negative Q(z) = downward crossflow.
 */
export function computePltProfile(
  layers: ReservoirLayer[],
  pwf: number,
  casingIdIn = 6.184,
  sampleCount = 120
): PltProfileResult {
  validateLayers(layers);
  if (!Number.isFinite(casingIdIn) || casingIdIn <= 0) {
    throw new Error(`Casing ID must be positive (got ${casingIdIn}).`);
  }

  const op = evaluateOperatingPoint(layers, pwf);
  const rateById = new Map(op.layers.map((l) => [l.layerId, l.rate]));

  const minTop = Math.min(...layers.map((l) => l.topDepthFt));
  const maxBottom = Math.max(...layers.map((l) => l.bottomDepthFt));
  const span = Math.max(200, maxBottom - minTop);
  const minDepthFt = Math.max(0, Math.floor((minTop - span * 0.35) / 50) * 50);
  const maxDepthFt = Math.ceil((maxBottom + span * 0.25) / 50) * 50;

  const radiusFt = casingIdIn / 24;
  const areaFt2 = Math.PI * radiusFt * radiusFt;

  // Include exact perforation boundaries so the PLT profile has crisp transitions
  const depthSet = new Set<number>();
  depthSet.add(minDepthFt);
  depthSet.add(maxDepthFt);
  for (const layer of layers) {
    depthSet.add(layer.topDepthFt);
    depthSet.add(layer.bottomDepthFt);
  }
  for (let i = 0; i <= sampleCount; i++) {
    depthSet.add(minDepthFt + ((maxDepthFt - minDepthFt) * i) / sampleCount);
  }

  const depths = Array.from(depthSet).sort((a, b) => a - b);

  // Average phase densities from configured layers (fallback standard oil 0.82 / water 1.04)
  const oilLayers = layers.filter((l) => l.phase === 'oil');
  const waterLayers = layers.filter((l) => l.phase === 'water');
  const rhoOilDefault =
    oilLayers.length > 0
      ? oilLayers.reduce((s, l) => s + l.densityGcc, 0) / oilLayers.length
      : 0.82;
  const rhoWaterDefault =
    waterLayers.length > 0
      ? waterLayers.reduce((s, l) => s + l.densityGcc, 0) / waterLayers.length
      : 1.04;

  const samples: PltSamplePoint[] = depths.map((depthFt) => {
    let qCumulative = 0;
    let inZoneId: string | null = null;

    // Positive contributors below z (for upward stream) and above z (for downward stream)
    let upOil = 0;
    let upWater = 0;
    let upDensityWeighted = 0;
    let downOil = 0;
    let downWater = 0;
    let downDensityWeighted = 0;

    for (const layer of layers) {
      const q = rateById.get(layer.id) ?? 0;
      const thickness = layer.bottomDepthFt - layer.topDepthFt;
      const fracBelow = Math.min(1, Math.max(0, (layer.bottomDepthFt - depthFt) / thickness));
      const fracAbove = 1 - fracBelow;

      qCumulative += q * fracBelow;

      if (depthFt >= layer.topDepthFt && depthFt <= layer.bottomDepthFt) {
        inZoneId = layer.id;
      }

      if (q > 0) {
        const contribBelow = q * fracBelow;
        const contribAbove = q * fracAbove;
        if (layer.phase === 'oil') {
          upOil += contribBelow;
          downOil += contribAbove;
        } else {
          upWater += contribBelow;
          downWater += contribAbove;
        }
        upDensityWeighted += contribBelow * layer.densityGcc;
        downDensityWeighted += contribAbove * layer.densityGcc;
      }
    }

    const qCfm = (qCumulative * BBL_TO_FT3) / MIN_PER_DAY;
    const velocityFtMin = qCfm / areaFt2;
    const absVel = Math.abs(velocityFtMin);
    const spinnerRps =
      absVel > SPINNER_THRESHOLD_FT_MIN
        ? Math.sign(velocityFtMin) * (absVel - SPINNER_THRESHOLD_FT_MIN) * SPINNER_SLOPE_RPS_PER_FT_MIN
        : 0;

    let waterHoldup = 1.0;
    let mixtureDensityGcc = rhoWaterDefault;

    if (qCumulative > EPS) {
      const upTotal = upOil + upWater;
      if (upTotal > EPS) {
        waterHoldup = upWater / upTotal;
        mixtureDensityGcc = upDensityWeighted / upTotal;
      }
    } else if (qCumulative < -EPS) {
      const downTotal = downOil + downWater;
      if (downTotal > EPS) {
        waterHoldup = downWater / downTotal;
        mixtureDensityGcc = downDensityWeighted / downTotal;
      } else {
        // Pure surface injection of water or oil fallback
        waterHoldup = 0.5;
        mixtureDensityGcc = (rhoOilDefault + rhoWaterDefault) / 2;
      }
    } else {
      // Stagnant wellbore column: sump below deepest perf holds water; static column above oil holds lighter oil cap
      const deepestPerf = maxBottom;
      if (depthFt >= deepestPerf - EPS) {
        waterHoldup = 1.0;
        mixtureDensityGcc = rhoWaterDefault;
      } else {
        // Segregated static column: oil floats above water during shut-in
        const shallowestPerf = minTop;
        waterHoldup = depthFt < shallowestPerf ? 0.15 : 0.65;
        mixtureDensityGcc =
          rhoOilDefault * (1 - waterHoldup) + rhoWaterDefault * waterHoldup;
      }
    }

    return {
      depthFt,
      qCumulative,
      velocityFtMin,
      spinnerRps,
      mixtureDensityGcc,
      waterHoldup,
      inZoneId,
    };
  });

  const maxAbsFlow = Math.max(...samples.map((s) => Math.abs(s.qCumulative)), 100);
  const maxAbsRps = Math.max(...samples.map((s) => Math.abs(s.spinnerRps)), 2);

  return {
    samples,
    minDepthFt,
    maxDepthFt,
    casingIdIn,
    maxAbsFlow,
    maxAbsRps,
  };
}

/**
 * Interpolates PLT sample values at an arbitrary depth z (for draggable PLT tool).
 */
export function samplePltAtDepth(profile: PltProfileResult, depthFt: number): PltSamplePoint {
  const { samples } = profile;
  if (samples.length === 0) {
    throw new Error('PLT profile contains no samples.');
  }
  if (depthFt <= samples[0].depthFt) return samples[0];
  if (depthFt >= samples[samples.length - 1].depthFt) return samples[samples.length - 1];

  let lo = 0;
  let hi = samples.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].depthFt <= depthFt) lo = mid;
    else hi = mid;
  }

  const a = samples[lo];
  const b = samples[hi];
  const span = b.depthFt - a.depthFt;
  const t = span > EPS ? (depthFt - a.depthFt) / span : 0;

  return {
    depthFt,
    qCumulative: a.qCumulative + (b.qCumulative - a.qCumulative) * t,
    velocityFtMin: a.velocityFtMin + (b.velocityFtMin - a.velocityFtMin) * t,
    spinnerRps: a.spinnerRps + (b.spinnerRps - a.spinnerRps) * t,
    mixtureDensityGcc: a.mixtureDensityGcc + (b.mixtureDensityGcc - a.mixtureDensityGcc) * t,
    waterHoldup: a.waterHoldup + (b.waterHoldup - a.waterHoldup) * t,
    inZoneId: t < 0.5 ? a.inZoneId : b.inZoneId,
  };
}
