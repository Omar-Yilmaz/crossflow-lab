import { useMemo, useRef, useState } from 'react';
import type {
  CompositeIprResult,
  OperatingPointResult,
  ReservoirLayer,
} from '../physics/commingled';
import type { Translations } from '../i18n/translations';

interface CommingledIprChartProps {
  layers: ReservoirLayer[];
  ipr: CompositeIprResult;
  operating: OperatingPointResult;
  onChangePwf: (nextPwf: number) => void;
  t: Translations;
  dataShow: boolean;
}

const W = 580;
const H = 315;
const PAD_L = 58;
const PAD_R = 24;
const PAD_T = 18;
const PAD_B = 42;
const PLOT_W = W - PAD_L - PAD_R;
const PLOT_H = H - PAD_T - PAD_B;

export function CommingledIprChart({
  layers,
  ipr,
  operating,
  onChangePwf,
  t,
  dataShow,
}: CommingledIprChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const { maxPwfPlot, equilibrium } = ipr;

  const { qMin, qMax, qTicks, pTicks } = useMemo(() => {
    const rawMin = Math.min(ipr.minRatePlot, -Math.max(40, ipr.maxRatePlot * 0.15));
    const rawMax = Math.max(ipr.maxRatePlot, 100);
    const span = rawMax - rawMin;
    const stepQ =
      span > 8000
        ? 2000
        : span > 4000
          ? 1000
          : span > 1500
            ? 500
            : span > 500
              ? 100
              : span > 220
                ? 50
                : 25;
    const minNice = Math.floor(rawMin / stepQ) * stepQ;
    const maxNice = Math.ceil(rawMax / stepQ) * stepQ;

    const qt: number[] = [];
    for (let q = minNice; q <= maxNice; q += stepQ) qt.push(q);

    const stepP = maxPwfPlot > 4000 ? 1000 : maxPwfPlot > 2200 ? 500 : 250;
    const pt: number[] = [];
    for (let p = 0; p <= maxPwfPlot; p += stepP) pt.push(p);

    return { qMin: minNice, qMax: maxNice, qTicks: qt, pTicks: pt };
  }, [ipr.minRatePlot, ipr.maxRatePlot, maxPwfPlot]);

  const xOfQ = (q: number) => PAD_L + ((q - qMin) / Math.max(1, qMax - qMin)) * PLOT_W;
  const yOfP = (p: number) => PAD_T + PLOT_H - (p / Math.max(1, maxPwfPlot)) * PLOT_H;
  const pOfY = (y: number) => {
    const frac = (PAD_T + PLOT_H - y) / PLOT_H;
    return Math.max(0, Math.min(maxPwfPlot, Math.round(frac * maxPwfPlot)));
  };

  const { truePath, noCfPath, lossGapPath, layerPaths } = useMemo(() => {
    const pts = ipr.points;
    const tStr = pts.map((pt) => `${xOfQ(pt.qTotal).toFixed(1)},${yOfP(pt.pwf).toFixed(1)}`).join(' L ');
    const nStr = pts.map((pt) => `${xOfQ(pt.qNoCrossflow).toFixed(1)},${yOfP(pt.pwf).toFixed(1)}`).join(' L ');

    // Crossflow loss polygon between Q_noCF and Q_total inside crossflow window (minPs..maxPs)
    const gapPts = pts.filter((pt) => pt.pwf >= equilibrium.minPs - 1e-3 && pt.pwf <= equilibrium.maxPs + 1e-3);
    let gapPath = '';
    if (gapPts.length >= 2) {
      const forward = gapPts
        .map((pt) => `${xOfQ(pt.qNoCrossflow).toFixed(1)},${yOfP(pt.pwf).toFixed(1)}`)
        .join(' L ');
      const backward = [...gapPts]
        .reverse()
        .map((pt) => `${xOfQ(pt.qTotal).toFixed(1)},${yOfP(pt.pwf).toFixed(1)}`)
        .join(' L ');
      gapPath = `M ${forward} L ${backward} Z`;
    }

    const lPaths = layers.map((layer) => {
      const p0 = `${xOfQ(layer.J * layer.ps).toFixed(1)},${yOfP(0).toFixed(1)}`;
      const pTop = `${xOfQ(layer.J * (layer.ps - maxPwfPlot)).toFixed(1)},${yOfP(maxPwfPlot).toFixed(1)}`;
      return {
        layer,
        d: `M ${p0} L ${pTop}`,
      };
    });

    return {
      truePath: `M ${tStr}`,
      noCfPath: `M ${nStr}`,
      lossGapPath: gapPath,
      layerPaths: lPaths,
    };
  }, [ipr.points, layers, equilibrium.minPs, equilibrium.maxPs, qMin, qMax, maxPwfPlot]);

  const updatePwfFromPointer = (clientY: number) => {
    const el = svgRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relY = ((clientY - rect.top) / rect.height) * H;
    onChangePwf(pOfY(relY));
  };

  const zeroX = xOfQ(0);
  const opX = xOfQ(operating.qTotal);
  const opY = yOfP(operating.pwf);
  const peqY = yOfP(equilibrium.pEq);
  const cfTopY = yOfP(equilibrium.maxPs);
  const cfBotY = yOfP(equilibrium.minPs);

  return (
    <article className="instrument-frame p-3.5 flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[var(--ink-primary)] m-0">
            {t.chartIprTitle}
          </h2>
          <p className="text-xs text-[var(--ink-secondary)] m-0 mt-0.5">
            {t.chartIprSubtitle}
          </p>
        </div>
        <span className="font-mono-tabular text-xs font-semibold text-[var(--signal-crimson-ink)] px-2 py-0.5 rounded-[var(--radius-tag)] bg-[var(--signal-crimson-tint)] border border-[var(--signal-crimson)]">
          <bdi dir="ltr">
            P_eq = {equilibrium.pEq.toFixed(1)} psia · q_cf = {equilibrium.qCrossflowAtEq.toFixed(0)} STB/d
          </bdi>
        </span>
      </div>

      <div className="w-full overflow-hidden">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          style={{ direction: 'ltr' }}
          className="w-full h-auto block cursor-ns-resize select-none touch-none"
          role="img"
          aria-label={t.chartIprTitle}
          onPointerDown={(e) => {
            setDragging(true);
            e.currentTarget.setPointerCapture(e.pointerId);
            updatePwfFromPointer(e.clientY);
          }}
          onPointerMove={(e) => {
            if (dragging) updatePwfFromPointer(e.clientY);
          }}
          onPointerUp={(e) => {
            if (dragging) {
              setDragging(false);
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          }}
        >
          <defs>
            <clipPath id="ipr-plot-clip">
              <rect x={PAD_L} y={PAD_T} width={PLOT_W} height={PLOT_H} />
            </clipPath>
            <pattern id="cf-loss-stripe" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="6" stroke="var(--signal-crimson)" strokeWidth="1.2" strokeOpacity="0.32" />
            </pattern>
          </defs>

          {/* Plot Background */}
          <rect
            x={PAD_L}
            y={PAD_T}
            width={PLOT_W}
            height={PLOT_H}
            fill="var(--surface-panel)"
            stroke="var(--border-frame)"
            strokeWidth="1"
          />

          {/* Gridlines */}
          {qTicks.map((q) => (
            <g key={`qx-${q}`}>
              <line
                x1={xOfQ(q)}
                y1={PAD_T}
                x2={xOfQ(q)}
                y2={PAD_T + PLOT_H}
                className={q === 0 ? 'grid-major' : 'grid-minor'}
                stroke={q === 0 ? 'var(--ink-secondary)' : 'var(--border-subtle)'}
                strokeWidth={q === 0 ? '1.2' : '0.75'}
                strokeDasharray={q === 0 ? '4 3' : undefined}
              />
              <text
                x={xOfQ(q)}
                y={PAD_T + PLOT_H + 14}
                textAnchor="middle"
                fontSize={dataShow ? '10' : '9'}
                fontFamily="var(--font-mono)"
                fill="var(--ink-secondary)"
              >
                {q}
              </text>
            </g>
          ))}

          {pTicks.map((p) => (
            <g key={`py-${p}`}>
              <line
                x1={PAD_L}
                y1={yOfP(p)}
                x2={PAD_L + PLOT_W}
                y2={yOfP(p)}
                className="grid-minor"
                stroke="var(--border-subtle)"
                strokeWidth="0.75"
              />
              <text
                x={PAD_L - 7}
                y={yOfP(p)}
                textAnchor="end"
                dominantBaseline="middle"
                fontSize={dataShow ? '10' : '9'}
                fontFamily="var(--font-mono)"
                fill="var(--ink-secondary)"
              >
                {p}
              </text>
            </g>
          ))}

          {/* Clipped Curves */}
          <g clipPath="url(#ipr-plot-clip)">
            {/* Crossflow Pressure Band (minPs..maxPs) */}
            <rect
              x={PAD_L}
              y={cfTopY}
              width={PLOT_W}
              height={Math.max(0, cfBotY - cfTopY)}
              fill="var(--signal-crimson)"
              fillOpacity="0.065"
            />

            {/* Crossflow Loss Gap between No-Crossflow & True Crossflow curves */}
            {lossGapPath && (
              <>
                <path d={lossGapPath} fill="var(--signal-crimson)" fillOpacity="0.11" />
                <path d={lossGapPath} fill="url(#cf-loss-stripe)" />
              </>
            )}

            {/* Individual Layer Lines */}
            {layerPaths.map(({ layer, d }, i) => (
              <path
                key={layer.id}
                d={d}
                fill="none"
                stroke={layer.phase === 'oil' ? 'var(--phase-oil)' : 'var(--phase-water)'}
                strokeWidth={dataShow ? '1.8' : '1.4'}
                strokeDasharray={i === 1 ? '5 3' : i === 2 ? '2 2.5' : '6 3'}
                opacity="0.88"
              />
            ))}

            {/* No-Crossflow Piecewise Kinked Composite */}
            <path
              d={noCfPath}
              fill="none"
              stroke="var(--ink-secondary)"
              strokeWidth={dataShow ? '2.2' : '1.8'}
              strokeDasharray="6 3.5"
            />

            {/* True Crossflow Composite IPR */}
            <path
              d={truePath}
              fill="none"
              className="curve-primary"
              stroke="var(--ink-primary)"
              strokeWidth={dataShow ? '3' : '2.5'}
            />

            {/* Kink Nodes at each Layer p_si on No-Crossflow curve */}
            {ipr.kinks.map((kink) => (
              <g key={`kink-${kink.layerId}`}>
                <circle
                  cx={xOfQ(kink.qNoCrossflow)}
                  cy={yOfP(kink.pwf)}
                  r="4"
                  fill="var(--surface-panel)"
                  stroke={kink.phase === 'oil' ? 'var(--phase-oil-ink)' : 'var(--phase-water-ink)'}
                  strokeWidth="1.8"
                />
              </g>
            ))}

            {/* Pinned P_eq Marker at (Q=0, P_eq) */}
            <line
              x1={PAD_L}
              y1={peqY}
              x2={zeroX}
              y2={peqY}
              stroke="var(--signal-crimson)"
              strokeWidth="1.1"
              strokeDasharray="3 2"
            />
            <polygon
              points={`${zeroX},${peqY - 5.5} ${zeroX + 5.5},${peqY} ${zeroX},${peqY + 5.5} ${zeroX - 5.5},${peqY}`}
              fill="var(--signal-crimson)"
              stroke="var(--surface-panel)"
              strokeWidth="1.2"
            />
            <text
              x={zeroX + 9}
              y={peqY - 6}
              fontSize="9"
              fontWeight="700"
              fontFamily="var(--font-mono)"
              fill="var(--signal-crimson-ink)"
            >
              P_eq ({equilibrium.pEq.toFixed(0)})
            </text>

            {/* Live Operating Point Crosshairs & Marker */}
            <line
              x1={PAD_L}
              y1={opY}
              x2={PAD_L + PLOT_W}
              y2={opY}
              stroke="var(--ink-primary)"
              strokeWidth="1"
              strokeDasharray="2.5 2.5"
              opacity="0.55"
            />
            <line
              x1={opX}
              y1={opY}
              x2={opX}
              y2={PAD_T + PLOT_H}
              stroke="var(--ink-primary)"
              strokeWidth="1"
              strokeDasharray="2.5 2.5"
              opacity="0.55"
            />
            <circle
              cx={opX}
              cy={opY}
              r="5.5"
              fill={
                operating.status === 'CROSSFLOW_ACTIVE' || operating.status === 'SHUT_IN_EQUILIBRIUM'
                  ? 'var(--signal-crimson)'
                  : 'var(--ink-primary)'
              }
              stroke="var(--surface-panel)"
              strokeWidth="2"
            />
          </g>

          {/* Axis Labels */}
          <text
            x={PAD_L + PLOT_W / 2}
            y={H - 8}
            textAnchor="middle"
            fontSize="10"
            fontWeight="600"
            fontFamily="var(--font-mono)"
            fill="var(--ink-primary)"
          >
            Flow Rate, q (STB/d)   [− Injection / + Production]
          </text>
          <text
            x={15}
            y={PAD_T + PLOT_H / 2}
            textAnchor="middle"
            fontSize="10"
            fontWeight="600"
            fontFamily="var(--font-mono)"
            fill="var(--ink-primary)"
            transform={`rotate(-90, 15, ${PAD_T + PLOT_H / 2})`}
          >
            P_wf (psia)
          </text>
        </svg>
      </div>

      {/* Concise Technical Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[var(--ink-secondary)] pt-1 border-t border-[var(--border-subtle)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-0.5 bg-[var(--ink-primary)] inline-block" />
          {t.legendTrueCrossflow}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-0 border-t-2 border-dashed border-[var(--ink-secondary)] inline-block" />
          {t.legendNoCrossflow}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-2.5 inline-block border border-[var(--signal-crimson)] bg-[var(--signal-crimson-tint)]" />
          {t.legendCrossflowLoss}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[var(--phase-oil)] inline-block" />
          {t.phaseOil}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[var(--phase-water)] inline-block" />
          {t.phaseWater}
        </span>
      </div>
    </article>
  );
}
