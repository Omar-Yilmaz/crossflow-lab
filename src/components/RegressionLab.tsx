import { useMemo, useState } from 'react';
import { AlertTriangle, Check, Plus, RotateCcw, Send, Trash2 } from 'lucide-react';
import {
  solveMultiRateRegression,
  type RegressionInputMode,
  type WellTestRowInput,
} from '../physics/commingled';
import type { Translations } from '../i18n/translations';
import { MathFormula } from './MathFormula';

interface RegressionLabProps {
  rows: WellTestRowInput[];
  onChangeRows: (rows: WellTestRowInput[]) => void;
  onResetRows: () => void;
  onApplyParameters: (params: { jo: number; pso: number; jw: number; psw: number }) => void;
  t: Translations;
}

const CHART_W = 540;
const CHART_H = 228;
const PAD_L = 56;
const PAD_R = 22;
const PAD_T = 16;
const PAD_B = 36;
const PLOT_W = CHART_W - PAD_L - PAD_R;
const PLOT_H = CHART_H - PAD_T - PAD_B;

export function RegressionLab({
  rows,
  onChangeRows,
  onResetRows,
  onApplyParameters,
  t,
}: RegressionLabProps) {
  const [inputMode, setInputMode] = useState<RegressionInputMode>('rates');
  const [appliedFlash, setAppliedFlash] = useState(false);

  const solved = useMemo(() => {
    try {
      return { data: solveMultiRateRegression(rows, inputMode), error: null as string | null };
    } catch (err) {
      return {
        data: null,
        error: err instanceof Error ? err.message : 'Unable to solve linear regression.',
      };
    }
  }, [rows, inputMode]);

  const updateRowField = (
    idx: number,
    field: 'pwf' | 'qo' | 'qw' | 'qTotal' | 'wcPct',
    rawVal: string
  ) => {
    const num = parseFloat(rawVal);
    if (!Number.isFinite(num)) return;
    const next = rows.map((r, i) => {
      if (i !== idx) return r;
      const updated = { ...r, [field]: num };
      if (field === 'qo' || field === 'qw') {
        const posO = Math.max(0, updated.qo);
        const posW = Math.max(0, updated.qw);
        updated.qTotal = Number((updated.qo + updated.qw).toFixed(1));
        updated.wcPct =
          posO + posW > 1e-6 ? Number(((posW / (posO + posW)) * 100).toFixed(2)) : 0;
      } else if (field === 'qTotal' || field === 'wcPct') {
        const clampedWc = Math.max(0, Math.min(100, updated.wcPct));
        updated.wcPct = clampedWc;
        updated.qw = Number((updated.qTotal * (clampedWc / 100)).toFixed(1));
        updated.qo = Number((updated.qTotal - updated.qw).toFixed(1));
      }
      return updated;
    });
    onChangeRows(next);
  };

  const toggleWaterInclude = (idx: number, currentUsed: boolean) => {
    const next = rows.map((r, i) =>
      i === idx ? { ...r, includeWaterOverride: !currentUsed } : r
    );
    onChangeRows(next);
  };

  const handleAddRow = () => {
    if (rows.length >= 6) return;
    const last = rows[rows.length - 1];
    const nextPwf = Math.max(200, (last?.pwf ?? 2000) + 150);
    onChangeRows([
      ...rows,
      {
        id: `row-${Date.now()}`,
        pwf: nextPwf,
        qo: Math.max(100, Math.round((last?.qo ?? 1200) * 0.8)),
        qw: Math.max(0, Math.round((last?.qw ?? 400) * 0.6)),
        qTotal: Math.max(100, Math.round((last?.qTotal ?? 1600) * 0.75)),
        wcPct: last?.wcPct ?? 20,
      },
    ]);
  };

  const handleRemoveRow = (idx: number) => {
    if (rows.length <= 2) return;
    onChangeRows(rows.filter((_, i) => i !== idx));
  };

  const handleApply = () => {
    if (!solved.data) return;
    onApplyParameters({
      jo: Number(solved.data.oilFit.J.toFixed(3)),
      pso: Number(solved.data.oilFit.ps.toFixed(1)),
      jw: Number(solved.data.waterFit.J.toFixed(3)),
      psw: Number(solved.data.waterFit.ps.toFixed(1)),
    });
    setAppliedFlash(true);
    setTimeout(() => setAppliedFlash(false), 1800);
  };

  // Precompute regression chart scales
  const chartGeom = useMemo(() => {
    if (!solved.data) return null;
    const res = solved.data;
    const maxP = Math.ceil(
      Math.max(
        res.oilFit.ps,
        res.waterFit.ps,
        ...res.rows.map((r) => r.pwf)
      ) * 1.06 / 100
    ) * 100;
    const maxQ = Math.ceil(
      Math.max(
        res.oilFit.intercept,
        res.waterFit.intercept,
        ...res.rows.map((r) => Math.max(r.qo, r.qw))
      ) * 1.08 / 200
    ) * 200;
    const minQ = Math.min(0, ...res.rows.map((r) => Math.min(r.qo, r.qw)));

    const xOfQ = (q: number) => PAD_L + ((q - minQ) / Math.max(1, maxQ - minQ)) * PLOT_W;
    const yOfP = (p: number) => PAD_T + PLOT_H - (p / Math.max(1, maxP)) * PLOT_H;

    return { maxP, maxQ, minQ, xOfQ, yOfP };
  }, [solved.data]);

  return (
    <div className="flex flex-col gap-3">
      {/* Input Table Panel */}
      <article className="instrument-frame p-3.5 flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[var(--ink-primary)] m-0">{t.regTitle}</h2>
            <p className="text-xs text-[var(--ink-secondary)] m-0 mt-0.5">{t.regSubtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onResetRows}
              className="tactile-btn inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-[var(--radius-tag)] border border-[var(--border-frame)] bg-[var(--surface-recess)] text-[var(--ink-primary)] hover:bg-[var(--surface-panel)] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              {t.regResetSample}
            </button>
            <button
              type="button"
              onClick={handleAddRow}
              disabled={rows.length >= 6}
              className="tactile-btn inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-[var(--radius-tag)] border border-[var(--border-frame)] bg-[var(--surface-panel)] text-[var(--ink-primary)] disabled:opacity-45 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              {t.regAddRow}
            </button>
          </div>
        </div>

        {/* Input Mode Segmented Switch */}
        <div className="inline-flex self-start p-0.5 rounded-[var(--radius-inner)] bg-[var(--surface-recess)] border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setInputMode('rates')}
            className={`px-3 py-1 text-xs font-medium rounded-[4px] transition-colors cursor-pointer ${
              inputMode === 'rates'
                ? 'bg-[var(--ink-primary)] text-[var(--surface-panel)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {t.regModeRates}
          </button>
          <button
            type="button"
            onClick={() => setInputMode('total_wc')}
            className={`px-3 py-1 text-xs font-medium rounded-[4px] transition-colors cursor-pointer ${
              inputMode === 'total_wc'
                ? 'bg-[var(--ink-primary)] text-[var(--surface-panel)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {t.regModeTotalWc}
          </button>
        </div>

        {/* Zero-water crossflow clamp warning */}
        {solved.data && solved.data.suspectedZeroWaterCount > 0 && (
          <div
            className="px-3 py-2 rounded-[var(--radius-inner)] border text-xs flex items-start gap-2"
            style={{
              backgroundColor: 'var(--phase-oil-tint)',
              borderColor: 'var(--phase-oil)',
              color: 'var(--phase-oil-ink)',
            }}
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{t.regZeroWaterWarning}</span>
          </div>
        )}

        {/* Editable Multi-Rate Table */}
        <div className="overflow-x-auto border border-[var(--border-subtle)] rounded-[var(--radius-inner)]">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[var(--surface-recess)] border-b border-[var(--border-subtle)] text-[var(--ink-secondary)]">
                <th className="py-2 px-2 text-start font-medium">{t.regColTest}</th>
                <th className="py-2 px-2 text-start font-mono-tabular font-medium">{t.regColPwf}</th>
                {inputMode === 'rates' ? (
                  <>
                    <th className="py-2 px-2 text-start font-mono-tabular font-medium text-[var(--phase-oil-ink)]">
                      {t.regColQo}
                    </th>
                    <th className="py-2 px-2 text-start font-mono-tabular font-medium text-[var(--phase-water-ink)]">
                      {t.regColQw}
                    </th>
                  </>
                ) : (
                  <>
                    <th className="py-2 px-2 text-start font-mono-tabular font-medium">
                      {t.regColQTotal}
                    </th>
                    <th className="py-2 px-2 text-start font-mono-tabular font-medium text-[var(--phase-water-ink)]">
                      {t.regColWc}
                    </th>
                  </>
                )}
                <th className="py-2 px-2 text-start font-medium">{t.regColWaterFit}</th>
                <th className="py-2 px-2 text-end font-medium" aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => {
                const resolved = solved.data?.rows[idx];
                const isSuspected = resolved?.isZeroWaterSuspected ?? false;
                const usedWater = resolved?.usedForWaterFit ?? true;

                return (
                  <tr
                    key={row.id}
                    className="border-b last:border-b-0 border-[var(--border-subtle)] bg-[var(--surface-panel)]"
                  >
                    <td className="py-1.5 px-2 font-mono-tabular font-semibold text-[var(--ink-secondary)]">
                      #{idx + 1}
                    </td>
                    <td className="py-1.5 px-2">
                      <input
                        type="number"
                        value={row.pwf}
                        step={10}
                        onChange={(e) => updateRowField(idx, 'pwf', e.target.value)}
                        className="w-24 px-2 py-1 rounded-[4px] border border-[var(--border-frame)] bg-[var(--surface-panel)] font-mono-tabular text-xs"
                        dir="ltr"
                      />
                    </td>
                    {inputMode === 'rates' ? (
                      <>
                        <td className="py-1.5 px-2">
                          <input
                            type="number"
                            value={row.qo}
                            step={10}
                            onChange={(e) => updateRowField(idx, 'qo', e.target.value)}
                            className="w-24 px-2 py-1 rounded-[4px] border border-[var(--border-frame)] bg-[var(--surface-panel)] font-mono-tabular text-xs"
                            dir="ltr"
                          />
                        </td>
                        <td className="py-1.5 px-2">
                          <input
                            type="number"
                            value={row.qw}
                            step={10}
                            onChange={(e) => updateRowField(idx, 'qw', e.target.value)}
                            className="w-24 px-2 py-1 rounded-[4px] border border-[var(--border-frame)] bg-[var(--surface-panel)] font-mono-tabular text-xs"
                            dir="ltr"
                          />
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="py-1.5 px-2">
                          <input
                            type="number"
                            value={row.qTotal}
                            step={10}
                            onChange={(e) => updateRowField(idx, 'qTotal', e.target.value)}
                            className="w-24 px-2 py-1 rounded-[4px] border border-[var(--border-frame)] bg-[var(--surface-panel)] font-mono-tabular text-xs"
                            dir="ltr"
                          />
                        </td>
                        <td className="py-1.5 px-2">
                          <input
                            type="number"
                            value={row.wcPct}
                            min={0}
                            max={100}
                            step={0.5}
                            onChange={(e) => updateRowField(idx, 'wcPct', e.target.value)}
                            className="w-20 px-2 py-1 rounded-[4px] border border-[var(--border-frame)] bg-[var(--surface-panel)] font-mono-tabular text-xs"
                            dir="ltr"
                          />
                        </td>
                      </>
                    )}
                    <td className="py-1.5 px-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleWaterInclude(idx, usedWater)}
                          className="tactile-btn px-2 py-0.5 text-[11px] font-medium rounded-[4px] border cursor-pointer"
                          style={{
                            backgroundColor: usedWater
                              ? 'var(--phase-water-tint)'
                              : 'var(--surface-recess)',
                            borderColor: usedWater ? 'var(--phase-water)' : 'var(--border-frame)',
                            color: usedWater ? 'var(--phase-water-ink)' : 'var(--ink-secondary)',
                          }}
                        >
                          {usedWater ? t.regInclude : t.regExcluded}
                        </button>
                        {isSuspected && (
                          <span className="text-[10px] font-mono-tabular font-semibold text-[var(--signal-crimson-ink)]">
                            {t.regZeroWaterFlag}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-1.5 px-2 text-end">
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(idx)}
                        disabled={rows.length <= 2}
                        aria-label={t.regRemoveRow}
                        className="p-1 rounded text-[var(--ink-secondary)] hover:text-[var(--signal-crimson-ink)] disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Fail-fast error message if regression constraints fail */}
        {solved.error && (
          <div
            role="alert"
            className="px-3 py-2 rounded-[var(--radius-inner)] border text-xs font-medium"
            style={{
              backgroundColor: 'var(--signal-crimson-tint)',
              borderColor: 'var(--signal-crimson)',
              color: 'var(--signal-crimson-ink)',
            }}
          >
            {t.regErrorPrefix} {solved.error}
          </div>
        )}
      </article>

      {/* Solved Results, Chart & Step-by-Step KaTeX Derivation */}
      {solved.data && chartGeom && (
        <>
          <article className="instrument-frame p-3.5 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[var(--ink-primary)] m-0">
                {t.regResultsTitle}
              </h3>
              <button
                type="button"
                onClick={handleApply}
                className="tactile-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[var(--radius-inner)] bg-[var(--ink-primary)] text-[var(--surface-panel)] hover:opacity-90 cursor-pointer"
              >
                {appliedFlash ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.regAppliedNotice}</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.regApplyToSim}</span>
                  </>
                )}
              </button>
            </div>

            {/* Key Fitted Parameters Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="instrument-cell p-2.5">
                <div className="text-[11px] font-medium text-[var(--phase-oil-ink)]">
                  {t.regOilZone}
                </div>
                <div className="font-mono-tabular text-sm font-bold text-[var(--ink-primary)] mt-0.5">
                  <bdi dir="ltr">J_o = {solved.data.oilFit.J.toFixed(3)}</bdi>
                </div>
                <div className="font-mono-tabular text-xs text-[var(--ink-secondary)]">
                  <bdi dir="ltr">
                    p_so = {solved.data.oilFit.ps.toFixed(1)} psia · R² = {solved.data.oilFit.rSquared.toFixed(4)}
                  </bdi>
                </div>
              </div>

              <div className="instrument-cell p-2.5">
                <div className="text-[11px] font-medium text-[var(--phase-water-ink)]">
                  {t.regWaterZone}
                </div>
                <div className="font-mono-tabular text-sm font-bold text-[var(--ink-primary)] mt-0.5">
                  <bdi dir="ltr">J_w = {solved.data.waterFit.J.toFixed(3)}</bdi>
                </div>
                <div className="font-mono-tabular text-xs text-[var(--ink-secondary)]">
                  <bdi dir="ltr">
                    p_sw = {solved.data.waterFit.ps.toFixed(1)} psia · R² = {solved.data.waterFit.rSquared.toFixed(4)}
                  </bdi>
                </div>
              </div>

              <div className="instrument-cell p-2.5">
                <div className="text-[11px] font-medium text-[var(--signal-crimson-ink)]">
                  {t.metricPeq}
                </div>
                <div className="font-mono-tabular text-sm font-bold text-[var(--signal-crimson-ink)] mt-0.5">
                  <bdi dir="ltr">{solved.data.pEq.toFixed(1)} psia</bdi>
                </div>
                <div className="font-mono-tabular text-xs text-[var(--ink-secondary)]">
                  <bdi dir="ltr">Q_total(P_eq) = 0</bdi>
                </div>
              </div>

              <div className="instrument-cell p-2.5">
                <div className="text-[11px] font-medium text-[var(--signal-crimson-ink)]">
                  {t.metricShutInCf}
                </div>
                <div className="font-mono-tabular text-sm font-bold text-[var(--signal-crimson-ink)] mt-0.5">
                  <bdi dir="ltr">{solved.data.qCrossflowAtEq.toFixed(1)} STB/d</bdi>
                </div>
                <div className="font-mono-tabular text-xs text-[var(--ink-secondary)]">
                  <bdi dir="ltr">J_o (p_so − P_eq)</bdi>
                </div>
              </div>
            </div>

            {/* OLS Scatter & Linear Fit SVG */}
            <svg
              viewBox={`0 0 ${CHART_W} ${CHART_H}`}
              style={{ direction: 'ltr' }}
              className="w-full h-auto block"
              role="img"
              aria-label={t.regChartTitle}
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
              {/* Oil fitted line */}
              <line
                x1={chartGeom.xOfQ(0)}
                y1={chartGeom.yOfP(solved.data.oilFit.ps)}
                x2={chartGeom.xOfQ(solved.data.oilFit.intercept)}
                y2={chartGeom.yOfP(0)}
                stroke="var(--phase-oil)"
                strokeWidth="2.2"
              />
              {/* Water fitted line */}
              <line
                x1={chartGeom.xOfQ(0)}
                y1={chartGeom.yOfP(solved.data.waterFit.ps)}
                x2={chartGeom.xOfQ(solved.data.waterFit.intercept)}
                y2={chartGeom.yOfP(0)}
                stroke="var(--phase-water)"
                strokeWidth="2.2"
              />
              {/* P_eq horizontal line */}
              <line
                x1={PAD_L}
                y1={chartGeom.yOfP(solved.data.pEq)}
                x2={PAD_L + PLOT_W}
                y2={chartGeom.yOfP(solved.data.pEq)}
                stroke="var(--signal-crimson)"
                strokeWidth="1.1"
                strokeDasharray="3 2.5"
              />
              <text
                x={PAD_L + PLOT_W - 6}
                y={chartGeom.yOfP(solved.data.pEq) - 5}
                textAnchor="end"
                fontSize="8.5"
                fontWeight="700"
                fontFamily="var(--font-mono)"
                fill="var(--signal-crimson-ink)"
              >
                P_eq = {solved.data.pEq.toFixed(1)} psia
              </text>

              {/* Observed data points */}
              {solved.data.rows.map((r) => (
                <g key={`pt-${r.id}`}>
                  <circle
                    cx={chartGeom.xOfQ(r.qo)}
                    cy={chartGeom.yOfP(r.pwf)}
                    r="4.5"
                    fill="var(--phase-oil)"
                    stroke="var(--surface-panel)"
                    strokeWidth="1.4"
                  />
                  {r.usedForWaterFit ? (
                    <rect
                      x={chartGeom.xOfQ(r.qw) - 4}
                      y={chartGeom.yOfP(r.pwf) - 4}
                      width="8"
                      height="8"
                      fill="var(--phase-water)"
                      stroke="var(--surface-panel)"
                      strokeWidth="1.3"
                    />
                  ) : (
                    <g>
                      <circle
                        cx={chartGeom.xOfQ(r.qw)}
                        cy={chartGeom.yOfP(r.pwf)}
                        r="4.5"
                        fill="var(--surface-panel)"
                        stroke="var(--signal-crimson)"
                        strokeWidth="1.5"
                      />
                      <line
                        x1={chartGeom.xOfQ(r.qw) - 3}
                        y1={chartGeom.yOfP(r.pwf) - 3}
                        x2={chartGeom.xOfQ(r.qw) + 3}
                        y2={chartGeom.yOfP(r.pwf) + 3}
                        stroke="var(--signal-crimson)"
                        strokeWidth="1.4"
                      />
                    </g>
                  )}
                </g>
              ))}

              {/* Axis captions */}
              <text
                x={PAD_L + PLOT_W / 2}
                y={CHART_H - 7}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="600"
                fontFamily="var(--font-mono)"
                fill="var(--ink-primary)"
              >
                Phase Flow Rate, q_o / q_w (STB/d)
              </text>
              <text
                x={14}
                y={PAD_T + PLOT_H / 2}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="600"
                fontFamily="var(--font-mono)"
                fill="var(--ink-primary)"
                transform={`rotate(-90, 14, ${PAD_T + PLOT_H / 2})`}
              >
                P_wf (psia)
              </text>
              {/* End ticks */}
              <text x={PAD_L - 6} y={PAD_T + 5} textAnchor="end" fontSize="8.5" fontFamily="var(--font-mono)" fill="var(--ink-secondary)">
                {chartGeom.maxP}
              </text>
              <text x={PAD_L - 6} y={PAD_T + PLOT_H} textAnchor="end" fontSize="8.5" fontFamily="var(--font-mono)" fill="var(--ink-secondary)">
                0
              </text>
              <text x={PAD_L} y={PAD_T + PLOT_H + 14} textAnchor="middle" fontSize="8.5" fontFamily="var(--font-mono)" fill="var(--ink-secondary)">
                {chartGeom.minQ}
              </text>
              <text x={PAD_L + PLOT_W} y={PAD_T + PLOT_H + 14} textAnchor="end" fontSize="8.5" fontFamily="var(--font-mono)" fill="var(--ink-secondary)">
                {chartGeom.maxQ}
              </text>
            </svg>
          </article>

          {/* Step-by-Step KaTeX Derivation Panel */}
          <article className="instrument-frame p-3.5 flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-[var(--ink-primary)] m-0">
              {t.regDerivationTitle}
            </h3>
            <div className="grid grid-cols-1 gap-2 text-xs">
              <div className="instrument-cell p-2.5">
                <MathFormula
                  displayMode
                  latex={`J_o = -\\frac{S_{xy,o}}{S_{xx,o}} = -\\frac{${solved.data.oilFit.sxy.toFixed(1)}}{${solved.data.oilFit.sxx.toFixed(1)}} = ${solved.data.oilFit.J.toFixed(4)}\\ \\text{STB/d/psi}, \\quad p_{so} = \\frac{a_o}{J_o} = \\frac{${solved.data.oilFit.intercept.toFixed(1)}}{${solved.data.oilFit.J.toFixed(4)}} = ${solved.data.oilFit.ps.toFixed(1)}\\ \\text{psia}\\ (R^2 = ${solved.data.oilFit.rSquared.toFixed(4)})`}
                />
              </div>
              <div className="instrument-cell p-2.5">
                <MathFormula
                  displayMode
                  latex={`J_w = -\\frac{S_{xy,w}}{S_{xx,w}} = -\\frac{${solved.data.waterFit.sxy.toFixed(1)}}{${solved.data.waterFit.sxx.toFixed(1)}} = ${solved.data.waterFit.J.toFixed(4)}\\ \\text{STB/d/psi}, \\quad p_{sw} = \\frac{a_w}{J_w} = \\frac{${solved.data.waterFit.intercept.toFixed(1)}}{${solved.data.waterFit.J.toFixed(4)}} = ${solved.data.waterFit.ps.toFixed(1)}\\ \\text{psia}\\ (R^2 = ${solved.data.waterFit.rSquared.toFixed(4)})`}
                />
              </div>
              <div className="instrument-cell p-2.5">
                <MathFormula
                  displayMode
                  latex={`p_{eq} = \\frac{J_o p_{so} + J_w p_{sw}}{J_o + J_w} = \\frac{(${solved.data.oilFit.J.toFixed(3)})(${solved.data.oilFit.ps.toFixed(1)}) + (${solved.data.waterFit.J.toFixed(3)})(${solved.data.waterFit.ps.toFixed(1)})}{${solved.data.oilFit.J.toFixed(3)} + ${solved.data.waterFit.J.toFixed(3)}} = ${solved.data.pEq.toFixed(1)}\\ \\text{psia}`}
                />
                <MathFormula
                  displayMode
                  latex={`q_{\\text{crossflow}} = J_o (p_{so} - p_{eq}) = ${solved.data.oilFit.J.toFixed(3)} \\times (${solved.data.oilFit.ps.toFixed(1)} - ${solved.data.pEq.toFixed(1)}) = ${solved.data.qCrossflowAtEq.toFixed(1)}\\ \\text{STB/d}`}
                />
              </div>
            </div>
          </article>
        </>
      )}
    </div>
  );
}
