import { useMemo, useRef, useState } from 'react';
import type { CompositeIprResult, OperatingPointResult } from '../physics/commingled';
import type { Translations } from '../i18n/translations';

interface WaterCutOptimizerChartProps {
  ipr: CompositeIprResult;
  operating: OperatingPointResult;
  onChangePwf: (nextPwf: number) => void;
  t: Translations;
  dataShow: boolean;
}

const W = 580;
const H = 232;
const PAD_L = 56;
const PAD_R = 52;
const PAD_T = 16;
const PAD_B = 38;
const PLOT_W = W - PAD_L - PAD_R;
const PLOT_H = H - PAD_T - PAD_B;

export function WaterCutOptimizerChart({
  ipr,
  operating,
  onChangePwf,
  t,
  dataShow,
}: WaterCutOptimizerChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const { maxPwfPlot, drawdownInsight, equilibrium } = ipr;

  const { maxOilRate, oilTicks, pTicks, oilPath, wcPath } = useMemo(() => {
    const rawMaxOil = Math.max(...ipr.points.map((p) => Math.max(0, p.qOilSigned)), 50);
    const stepO =
      rawMaxOil > 5000
        ? 1500
        : rawMaxOil > 2500
          ? 1000
          : rawMaxOil > 1000
            ? 500
            : rawMaxOil > 300
              ? 100
              : rawMaxOil > 120
                ? 50
                : 25;
    const maxO = Math.ceil(rawMaxOil / stepO) * stepO;

    const ot: number[] = [];
    for (let v = 0; v <= maxO; v += stepO) ot.push(v);

    const stepP = maxPwfPlot > 4000 ? 1000 : maxPwfPlot > 2200 ? 500 : 250;
    const pt: number[] = [];
    for (let p = 0; p <= maxPwfPlot; p += stepP) pt.push(p);

    const xP = (p: number) => PAD_L + (p / Math.max(1, maxPwfPlot)) * PLOT_W;
    const yO = (q: number) => PAD_T + PLOT_H - (Math.max(0, q) / Math.max(1, maxO)) * PLOT_H;
    const yW = (wc: number) => PAD_T + PLOT_H - (Math.max(0, Math.min(100, wc)) / 100) * PLOT_H;

    const oStr = ipr.points.map((pt) => `${xP(pt.pwf).toFixed(1)},${yO(pt.qOilSigned).toFixed(1)}`).join(' L ');
    const wStr = ipr.points.map((pt) => `${xP(pt.pwf).toFixed(1)},${yW(pt.waterCutPct).toFixed(1)}`).join(' L ');

    return {
      maxOilRate: maxO,
      oilTicks: ot,
      pTicks: pt,
      oilPath: `M ${oStr}`,
      wcPath: `M ${wStr}`,
    };
  }, [ipr.points, maxPwfPlot]);

  const xOfP = (p: number) => PAD_L + (p / Math.max(1, maxPwfPlot)) * PLOT_W;
  const yOfOil = (q: number) => PAD_T + PLOT_H - (Math.max(0, q) / Math.max(1, maxOilRate)) * PLOT_H;
  const yOfWc = (wc: number) => PAD_T + PLOT_H - (Math.max(0, Math.min(100, wc)) / 100) * PLOT_H;

  const updatePwfFromPointer = (clientX: number) => {
    const el = svgRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * W;
    const frac = (relX - PAD_L) / PLOT_W;
    const next = Math.max(0, Math.min(maxPwfPlot, Math.round(frac * maxPwfPlot)));
    onChangePwf(next);
  };

  const [optLow, optHigh] = drawdownInsight.recommendedPwfRange;
  const opX = xOfP(operating.pwf);

  return (
    <article className="instrument-frame p-3.5 flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[var(--ink-primary)] m-0">
            {t.chartWcTitle}
          </h2>
          <p className="text-xs text-[var(--ink-secondary)] m-0 mt-0.5">
            {drawdownInsight.waterZeroPivotPwf !== null && drawdownInsight.oilRateAtWaterPivot !== null
              ? t.waterPivotCallout(
                  `${drawdownInsight.waterZeroPivotPwf.toFixed(0)} psia`,
                  `${drawdownInsight.oilRateAtWaterPivot.toFixed(0)} STB/d`
                )
              : t.zeroCrossflowCallout(`${drawdownInsight.zeroCrossflowMaxPwf.toFixed(0)} psia`)}
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono-tabular text-xs">
          <span className="font-semibold text-[var(--phase-oil-ink)]">
            <bdi dir="ltr">q_o {Math.max(0, operating.qOilSigned).toFixed(0)} STB/d</bdi>
          </span>
          <span className="text-[var(--ink-tertiary)]">·</span>
          <span className="font-semibold text-[var(--phase-water-ink)]">
            <bdi dir="ltr">WC {operating.waterCutPct.toFixed(1)}%</bdi>
          </span>
        </div>
      </div>

      <div className="w-full overflow-hidden">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          style={{ direction: 'ltr' }}
          className="w-full h-auto block cursor-ew-resize select-none touch-none"
          role="img"
          aria-label={t.chartWcTitle}
          onPointerDown={(e) => {
            setDragging(true);
            e.currentTarget.setPointerCapture(e.pointerId);
            updatePwfFromPointer(e.clientX);
          }}
          onPointerMove={(e) => {
            if (dragging) updatePwfFromPointer(e.clientX);
          }}
          onPointerUp={(e) => {
            if (dragging) {
              setDragging(false);
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          }}
        >
          <rect
            x={PAD_L}
            y={PAD_T}
            width={PLOT_W}
            height={PLOT_H}
            fill="var(--surface-panel)"
            stroke="var(--border-frame)"
            strokeWidth="1"
          />

          {/* Optimal Drawdown Window Shading */}
          <rect
            x={xOfP(optLow)}
            y={PAD_T}
            width={Math.max(0, xOfP(optHigh) - xOfP(optLow))}
            height={PLOT_H}
            fill="var(--phase-oil)"
            fillOpacity="0.10"
          />
          <text
            x={(xOfP(optLow) + xOfP(optHigh)) / 2}
            y={PAD_T + 11}
            textAnchor="middle"
            fontSize="8"
            fontWeight="600"
            fontFamily="var(--font-mono)"
            fill="var(--phase-oil-ink)"
          >
            OPTIMAL WINDOW
          </text>

          {/* Crossflow Danger Band */}
          <rect
            x={xOfP(equilibrium.minPs)}
            y={PAD_T}
            width={Math.max(0, xOfP(equilibrium.maxPs) - xOfP(equilibrium.minPs))}
            height={PLOT_H}
            fill="var(--signal-crimson)"
            fillOpacity="0.08"
          />
          <text
            x={(xOfP(equilibrium.minPs) + xOfP(equilibrium.maxPs)) / 2}
            y={PAD_T + 11}
            textAnchor="middle"
            fontSize="8"
            fontWeight="600"
            fontFamily="var(--font-mono)"
            fill="var(--signal-crimson-ink)"
          >
            CROSSFLOW
          </text>

          {/* Gridlines */}
          {pTicks.map((p) => (
            <g key={`wp-${p}`}>
              <line
                x1={xOfP(p)}
                y1={PAD_T}
                x2={xOfP(p)}
                y2={PAD_T + PLOT_H}
                stroke="var(--border-subtle)"
                strokeWidth="0.7"
              />
              <text
                x={xOfP(p)}
                y={PAD_T + PLOT_H + 13}
                textAnchor="middle"
                fontSize={dataShow ? '9.5' : '8.5'}
                fontFamily="var(--font-mono)"
                fill="var(--ink-secondary)"
              >
                {p}
              </text>
            </g>
          ))}

          {oilTicks.map((o) => (
            <g key={`wo-${o}`}>
              <line
                x1={PAD_L}
                y1={yOfOil(o)}
                x2={PAD_L + PLOT_W}
                y2={yOfOil(o)}
                stroke="var(--border-subtle)"
                strokeWidth="0.7"
              />
              <text
                x={PAD_L - 6}
                y={yOfOil(o)}
                textAnchor="end"
                dominantBaseline="middle"
                fontSize={dataShow ? '9.5' : '8.5'}
                fontFamily="var(--font-mono)"
                fill="var(--phase-oil-ink)"
              >
                {o}
              </text>
            </g>
          ))}

          {/* Right Axis: Water Cut % Ticks */}
          {[0, 25, 50, 75, 100].map((wc) => (
            <text
              key={`wc-${wc}`}
              x={PAD_L + PLOT_W + 6}
              y={yOfWc(wc)}
              textAnchor="start"
              dominantBaseline="middle"
              fontSize={dataShow ? '9.5' : '8.5'}
              fontFamily="var(--font-mono)"
              fill="var(--phase-water-ink)"
            >
              {wc}%
            </text>
          ))}

          {/* Water-Zero Pivot Vertical Hairline */}
          {drawdownInsight.waterZeroPivotPwf !== null && (
            <line
              x1={xOfP(drawdownInsight.waterZeroPivotPwf)}
              y1={PAD_T}
              x2={xOfP(drawdownInsight.waterZeroPivotPwf)}
              y2={PAD_T + PLOT_H}
              stroke="var(--phase-water-ink)"
              strokeWidth="1.2"
              strokeDasharray="3 2.5"
            />
          )}

          {/* Curves */}
          <path
            d={oilPath}
            fill="none"
            stroke="var(--phase-oil)"
            strokeWidth={dataShow ? '2.6' : '2.2'}
          />
          <path
            d={wcPath}
            fill="none"
            stroke="var(--phase-water)"
            strokeWidth={dataShow ? '2.4' : '2.0'}
            strokeDasharray="5 2.5"
          />

          {/* Live P_wf Cursor */}
          <line
            x1={opX}
            y1={PAD_T}
            x2={opX}
            y2={PAD_T + PLOT_H}
            stroke="var(--ink-primary)"
            strokeWidth="1.2"
            strokeDasharray="2.5 2"
          />
          <circle
            cx={opX}
            cy={yOfOil(operating.qOilSigned)}
            r="4.5"
            fill="var(--phase-oil)"
            stroke="var(--surface-panel)"
            strokeWidth="1.6"
          />
          <circle
            cx={opX}
            cy={yOfWc(operating.waterCutPct)}
            r="4.5"
            fill="var(--phase-water)"
            stroke="var(--surface-panel)"
            strokeWidth="1.6"
          />

          {/* Axis Labels */}
          <text
            x={PAD_L + PLOT_W / 2}
            y={H - 7}
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="600"
            fontFamily="var(--font-mono)"
            fill="var(--ink-primary)"
          >
            Bottomhole Flowing Pressure, P_wf (psia)
          </text>
          <text
            x={14}
            y={PAD_T + PLOT_H / 2}
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="600"
            fontFamily="var(--font-mono)"
            fill="var(--phase-oil-ink)"
            transform={`rotate(-90, 14, ${PAD_T + PLOT_H / 2})`}
          >
            q_o (STB/d)
          </text>
          <text
            x={W - 12}
            y={PAD_T + PLOT_H / 2}
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="600"
            fontFamily="var(--font-mono)"
            fill="var(--phase-water-ink)"
            transform={`rotate(90, ${W - 12}, ${PAD_T + PLOT_H / 2})`}
          >
            WC (%)
          </text>
        </svg>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[var(--ink-secondary)] pt-1 border-t border-[var(--border-subtle)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-0.5 bg-[var(--phase-oil)] inline-block" />
          {t.legendOilRate}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-0 border-t-2 border-dashed border-[var(--phase-water)] inline-block" />
          {t.legendWaterCut}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-2.5 inline-block bg-[var(--phase-oil-tint)] border border-[var(--phase-oil)]" />
          {t.legendOptimalWindow}
        </span>
      </div>
    </article>
  );
}
