import { Plus, Trash2 } from 'lucide-react';
import type { FluidPhase, ReservoirLayer } from '../physics/commingled';
import type { Locale, Translations } from '../i18n/translations';

interface LayerEditorDrawerProps {
  layers: ReservoirLayer[];
  onChangeLayers: (layers: ReservoirLayer[]) => void;
  t: Translations;
  locale: Locale;
}

export function LayerEditorDrawer({
  layers,
  onChangeLayers,
  t,
  locale,
}: LayerEditorDrawerProps) {
  const updateLayer = <K extends keyof ReservoirLayer>(
    idx: number,
    key: K,
    value: ReservoirLayer[K]
  ) => {
    const next = layers.map((layer, i) => {
      if (i !== idx) return layer;
      const updated = { ...layer, [key]: value };
      if (key === 'phase') {
        updated.densityGcc = value === 'oil' ? 0.82 : 1.04;
      }
      return updated;
    });
    onChangeLayers(next);
  };

  const handleAddThirdLayer = () => {
    if (layers.length >= 3) return;
    const deepest = layers[layers.length - 1];
    const newTop = deepest.bottomDepthFt + 180;
    onChangeLayers([
      ...layers,
      {
        id: `custom-z3-${Date.now()}`,
        nameEn: 'Zone 3 — Lower Layer',
        nameAr: 'النطاق 3 — طبقة سفلى',
        phase: 'water',
        ps: Math.max(800, Math.round(deepest.ps - 350)),
        J: 2.0,
        topDepthFt: newTop,
        bottomDepthFt: newTop + 140,
        densityGcc: 1.04,
      },
    ]);
  };

  const handleRemoveLayer = (idx: number) => {
    if (layers.length <= 2) return;
    onChangeLayers(layers.filter((_, i) => i !== idx));
  };

  return (
    <section className="instrument-frame p-3.5 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[var(--ink-primary)] m-0">
          {t.layerEditorTitle}
        </h2>
        {layers.length < 3 && (
          <button
            type="button"
            onClick={handleAddThirdLayer}
            className="tactile-btn inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-[var(--radius-tag)] border border-[var(--border-frame)] bg-[var(--surface-recess)] text-[var(--ink-primary)] hover:bg-[var(--surface-panel)] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            {t.addThirdLayer}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
        {layers.map((layer, idx) => {
          const isOil = layer.phase === 'oil';
          return (
            <div
              key={layer.id}
              className="instrument-cell p-2.5 flex flex-col gap-2"
              style={{
                borderColor: isOil ? 'var(--phase-oil)' : 'var(--phase-water)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={locale === 'ar' ? layer.nameAr : layer.nameEn}
                  onChange={(e) =>
                    updateLayer(idx, locale === 'ar' ? 'nameAr' : 'nameEn', e.target.value)
                  }
                  aria-label={t.fieldLayerName}
                  className="flex-1 min-w-0 px-2 py-1 text-xs font-semibold rounded-[4px] border border-[var(--border-subtle)] bg-[var(--surface-panel)] text-[var(--ink-primary)]"
                />
                <select
                  value={layer.phase}
                  onChange={(e) => updateLayer(idx, 'phase', e.target.value as FluidPhase)}
                  aria-label={t.fieldPhase}
                  className="px-2 py-1 text-xs font-semibold rounded-[4px] border border-[var(--border-frame)] bg-[var(--surface-panel)]"
                  style={{
                    color: isOil ? 'var(--phase-oil-ink)' : 'var(--phase-water-ink)',
                  }}
                >
                  <option value="oil">{t.phaseOil}</option>
                  <option value="water">{t.phaseWater}</option>
                </select>
                {layers.length > 2 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveLayer(idx)}
                    aria-label={t.removeLayer}
                    className="p-1 text-[var(--ink-secondary)] hover:text-[var(--signal-crimson-ink)] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="flex flex-col gap-0.5">
                  <span className="text-[11px] text-[var(--ink-secondary)]">
                    {t.fieldStaticPressure}
                  </span>
                  <input
                    type="number"
                    min={200}
                    max={10000}
                    step={25}
                    value={layer.ps}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (Number.isFinite(v) && v > 0) updateLayer(idx, 'ps', v);
                    }}
                    className="px-2 py-1 rounded-[4px] border border-[var(--border-frame)] bg-[var(--surface-panel)] font-mono-tabular"
                    dir="ltr"
                  />
                </label>

                <label className="flex flex-col gap-0.5">
                  <span className="text-[11px] text-[var(--ink-secondary)]">{t.fieldPi}</span>
                  <input
                    type="number"
                    min={0.05}
                    max={50}
                    step={0.1}
                    value={layer.J}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (Number.isFinite(v) && v > 0) updateLayer(idx, 'J', v);
                    }}
                    className="px-2 py-1 rounded-[4px] border border-[var(--border-frame)] bg-[var(--surface-panel)] font-mono-tabular"
                    dir="ltr"
                  />
                </label>

                <label className="flex flex-col gap-0.5">
                  <span className="text-[11px] text-[var(--ink-secondary)]">
                    {t.fieldTopDepth}
                  </span>
                  <input
                    type="number"
                    min={100}
                    max={20000}
                    step={10}
                    value={layer.topDepthFt}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (Number.isFinite(v) && v < layer.bottomDepthFt) {
                        updateLayer(idx, 'topDepthFt', v);
                      }
                    }}
                    className="px-2 py-1 rounded-[4px] border border-[var(--border-frame)] bg-[var(--surface-panel)] font-mono-tabular"
                    dir="ltr"
                  />
                </label>

                <label className="flex flex-col gap-0.5">
                  <span className="text-[11px] text-[var(--ink-secondary)]">
                    {t.fieldBottomDepth}
                  </span>
                  <input
                    type="number"
                    min={150}
                    max={20500}
                    step={10}
                    value={layer.bottomDepthFt}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (Number.isFinite(v) && v > layer.topDepthFt) {
                        updateLayer(idx, 'bottomDepthFt', v);
                      }
                    }}
                    className="px-2 py-1 rounded-[4px] border border-[var(--border-frame)] bg-[var(--surface-panel)] font-mono-tabular"
                    dir="ltr"
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
