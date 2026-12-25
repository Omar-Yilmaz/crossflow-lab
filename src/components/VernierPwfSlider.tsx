import { useMemo } from 'react';
import { Magnet, Minus, Plus } from 'lucide-react';
import type { EquilibriumResult, ReservoirLayer } from '../physics/commingled';
import type { Locale, Translations } from '../i18n/translations';

interface VernierPwfSliderProps {
  pwf: number;
  maxPwf: number;
  layers: ReservoirLayer[];
  equilibrium: EquilibriumResult;
  onChangePwf: (nextPwf: number) => void;
  t: Translations;
  locale: Locale;
}

interface Detent {
  id: string;
  value: number;
  label: string;
  kind: 'oil' | 'water' | 'peq';
}

export function VernierPwfSlider({
  pwf,
  maxPwf,
  layers,
  equilibrium,
  onChangePwf,
  t,
  locale,
}: VernierPwfSliderProps) {
  const detents = useMemo<Detent[]>(() => {
    const items: Detent[] = layers.map((l, idx) => ({
      id: l.id,
      value: l.ps,
      label: `p_s${idx + 1}`,
      kind: l.phase,
    }));
    items.push({
      id: 'peq',
      value: equilibrium.pEq,
      label: 'P_eq',
      kind: 'peq',
    });
    return items.sort((a, b) => a.value - b.value);
  }, [layers, equilibrium.pEq]);

  const snapTolerance = Math.max(25, maxPwf * 0.014);

  const activeDetent = useMemo(() => {
    return detents.find((d) => Math.abs(d.value - pwf) < 1.5) ?? null;
  }, [detents, pwf]);

  const handleSliderChange = (rawValue: number) => {
    for (const d of detents) {
      if (Math.abs(rawValue - d.value) <= snapTolerance) {
        onChangePwf(Math.round(d.value * 10) / 10);
        return;
      }
    }
    onChangePwf(Math.round(rawValue));
  };

  const clampPwf = (val: number) => Math.max(0, Math.min(maxPwf, Math.round(val * 10) / 10));

  const pct = (val: number) => Math.max(0, Math.min(100, (val / maxPwf) * 100));
  const minPsPct = pct(equilibrium.minPs);
  const maxPsPct = pct(equilibrium.maxPs);

  const majorTicks = useMemo(() => {
    const step = maxPwf > 4000 ? 1000 : 500;
    const ticks: number[] = [];
    for (let v = 0; v <= maxPwf; v += step) {
      ticks.push(v);
    }
    return ticks;
  }, [maxPwf]);

  return (
    <section
      aria-label={t.vernierTitle}
      className="instrument-frame px-4 py-3 flex flex-col gap-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-semibold text-[var(--ink-primary)]">{t.vernierTitle}</h2>
          {activeDetent && (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-mono-tabular font-medium rounded-[var(--radius-tag)] border"
              style={{
                backgroundColor:
                  activeDetent.kind === 'peq'
                    ? 'var(--signal-crimson-tint)'
                    : activeDetent.kind === 'oil'
                      ? 'var(--phase-oil-tint)'
                      : 'var(--phase-water-tint)',
                borderColor:
                  activeDetent.kind === 'peq'
                    ? 'var(--signal-crimson)'
                    : activeDetent.kind === 'oil'
                      ? 'var(--phase-oil)'
                      : 'var(--phase-water)',
                color:
                  activeDetent.kind === 'peq'
                    ? 'var(--signal-crimson-ink)'
                    : activeDetent.kind === 'oil'
                      ? 'var(--phase-oil-ink)'
                      : 'var(--phase-water-ink)',
              }}
            >
              <Magnet className="w-3 h-3" aria-hidden="true" />
              <bdi dir="ltr">{activeDetent.label}</bdi>
            </span>
          )}
        </div>

        {/* Direct numeric entry + tactile nudge controls */}
        <div className="flex items-center gap-1.5" dir="ltr">
          <button
            type="button"
            onClick={() => onChangePwf(clampPwf(pwf - 25))}
            className="tactile-btn h-8 w-8 inline-flex items-center justify-center rounded-[var(--radius-inner)] border border-[var(--border-frame)] bg-[var(--surface-recess)] text-[var(--ink-primary)] hover:bg-[var(--surface-panel)]"
            aria-label="Decrease P_wf by 25 psia"
            title="-25 psia"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <div className="relative flex items-center">
            <input
              type="number"
              min={0}
              max={maxPwf}
              step={10}
              value={Number(pwf.toFixed(1))}
              onChange={(e) => {
                const parsed = parseFloat(e.target.value);
                if (Number.isFinite(parsed)) onChangePwf(clampPwf(parsed));
              }}
              aria-label="P_wf psia"
              className="w-32 h-8 ps-2.5 pe-9 rounded-[var(--radius-inner)] border border-[var(--border-frame)] bg-[var(--surface-panel)] font-mono-tabular text-sm font-semibold text-[var(--ink-primary)] text-end"
            />
            <span className="pointer-events-none absolute inset-y-0 end-2 flex items-center text-[11px] font-mono-tabular text-[var(--ink-secondary)]">
              psi
            </span>
          </div>
          <button
            type="button"
            onClick={() => onChangePwf(clampPwf(pwf + 25))}
            className="tactile-btn h-8 w-8 inline-flex items-center justify-center rounded-[var(--radius-inner)] border border-[var(--border-frame)] bg-[var(--surface-recess)] text-[var(--ink-primary)] hover:bg-[var(--surface-panel)]"
            aria-label="Increase P_wf by 25 psia"
            title="+25 psia"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Machined LTR Vernier Rail */}
      <div className="relative pt-7 pb-5 select-none" style={{ direction: 'ltr' }}>
        {/* Base rail */}
        <div className="relative h-2 rounded-full bg-[var(--surface-recess)] border border-[var(--border-subtle)] overflow-hidden">
          {/* Normal production zone */}
          <div
            className="absolute inset-y-0 bg-[var(--signal-ok-tint)]"
            style={{ insetInlineStart: '0%', width: `${minPsPct}%` }}
          />
          {/* Crossflow window band */}
          <div
            className="absolute inset-y-0"
            style={{
              insetInlineStart: `${minPsPct}%`,
              width: `${Math.max(0, maxPsPct - minPsPct)}%`,
              backgroundColor: 'var(--vernier-cf-rail)',
            }}
          />
          {/* Filled active indicator up to P_wf */}
          <div
            className="absolute inset-y-0 bg-[var(--ink-primary)] opacity-20"
            style={{ insetInlineStart: '0%', width: `${pct(pwf)}%` }}
          />
        </div>

        {/* Detent pins above rail */}
        {detents.map((d) => {
          const leftPct = pct(d.value);
          const color =
            d.kind === 'peq'
              ? 'var(--signal-crimson-ink)'
              : d.kind === 'oil'
                ? 'var(--phase-oil-ink)'
                : 'var(--phase-water-ink)';
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => onChangePwf(Math.round(d.value * 10) / 10)}
              style={{ insetInlineStart: `${leftPct}%`, color }}
              className="absolute top-0 -translate-x-1/2 flex flex-col items-center group cursor-pointer"
              title={`${d.label} = ${d.value.toFixed(1)} psia`}
            >
              <span className="text-[10px] font-mono-tabular font-semibold leading-none whitespace-nowrap px-1 rounded bg-[var(--surface-panel)] border border-[var(--border-subtle)] group-hover:border-current">
                {d.label}
              </span>
              <span
                className="w-[1.5px] h-2.5 mt-0.5"
                style={{ backgroundColor: color }}
              />
            </button>
          );
        })}

        {/* Actual accessible slider overlaid cleanly */}
        <input
          type="range"
          min={0}
          max={maxPwf}
          step={1}
          value={pwf}
          onChange={(e) => handleSliderChange(parseFloat(e.target.value))}
          className="vernier-range absolute top-[26px] inset-x-0 z-10"
          aria-label={t.metricPwf}
        />

        {/* Vernier scale ticks underneath */}
        <div className="relative mt-2.5 h-3.5">
          {majorTicks.map((tick) => (
            <div
              key={tick}
              style={{ insetInlineStart: `${pct(tick)}%` }}
              className="absolute top-0 -translate-x-1/2 flex flex-col items-center"
            >
              <span className="w-[1px] h-1.5 bg-[var(--border-frame)]" />
              <span className="text-[10px] font-mono-tabular text-[var(--ink-secondary)] mt-0.5">
                {tick}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Magnetic Snap Buttons & Hint */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--border-subtle)]">
        <p className="text-xs text-[var(--ink-secondary)] m-0">{t.vernierSnapHint}</p>
        <div className="flex flex-wrap items-center gap-1.5">
          {detents.map((d) => {
            const isSelected = Math.abs(d.value - pwf) < 1.5;
            return (
              <button
                key={`btn-${d.id}`}
                type="button"
                onClick={() => onChangePwf(Math.round(d.value * 10) / 10)}
                className="tactile-btn px-2 py-1 text-xs font-mono-tabular rounded-[var(--radius-tag)] border cursor-pointer"
                style={{
                  backgroundColor: isSelected
                    ? d.kind === 'peq'
                      ? 'var(--signal-crimson)'
                      : d.kind === 'oil'
                        ? 'var(--phase-oil)'
                        : 'var(--phase-water)'
                    : 'var(--surface-recess)',
                  borderColor:
                    d.kind === 'peq'
                      ? 'var(--signal-crimson)'
                      : d.kind === 'oil'
                        ? 'var(--phase-oil)'
                        : 'var(--phase-water)',
                  color: isSelected
                    ? '#ffffff'
                    : d.kind === 'peq'
                      ? 'var(--signal-crimson-ink)'
                      : d.kind === 'oil'
                        ? 'var(--phase-oil-ink)'
                        : 'var(--phase-water-ink)',
                }}
              >
                <bdi dir="ltr">
                  {d.label} ({d.value.toFixed(0)} {locale === 'ar' ? 'psi' : 'psi'})
                </bdi>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
