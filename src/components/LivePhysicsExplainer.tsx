import { useMemo, useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Compass, HelpCircle } from 'lucide-react';
import {
  explainCurrentState,
  type StoryChapter,
} from '../physics/storyEngine';
import type {
  OperatingPointResult,
  ReservoirLayer,
} from '../physics/commingled';
import type { Locale } from '../i18n/translations';

interface LivePhysicsExplainerProps {
  layers: ReservoirLayer[];
  operating: OperatingPointResult;
  pEq: number;
  maxPwfPlot: number;
  activeChapter: StoryChapter | null;
  locale: Locale;
}

interface ConceptItem {
  symbol: string;
  titleEn: string;
  titleAr: string;
  bodyEn: string;
  bodyAr: string;
}

const CONCEPTS: ConceptItem[] = [
  {
    symbol: 'P_wf',
    titleEn: 'Bottomhole Flowing Pressure',
    titleAr: 'ضغط قاع البئر الجرياني',
    bodyEn:
      'Pressure inside the wellbore pipe opposite the reservoir. You control it with the surface choke: lower P_wf = stronger pull on the rock.',
    bodyAr:
      'الضغط داخل أنبوب البئر أمام المكمن، وتتحكم به عبر الخانق السطحي: كلما انخفض زاد سحب السائل من الصخر.',
  },
  {
    symbol: 'p_s',
    titleEn: 'Static Reservoir Pressure',
    titleAr: 'الضغط المكمني الساكن',
    bodyEn:
      'Natural pressure locked inside each rock layer. If p_s > P_wf the layer produces; if p_s < P_wf the layer absorbs fluid backward (thief zone).',
    bodyAr:
      'الضغط الطبيعي داخل كل طبقة صخرية. إذا كان أعلى من P_wf تنتج الطبقة، وإذا كان أقل تمتص السائل عكسياً (طبقة سارقة).',
  },
  {
    symbol: 'J',
    titleEn: 'Productivity Index (PI)',
    titleAr: 'دليل الإنتاجية',
    bodyEn:
      'How easily fluid flows from a layer (barrels/day per 1 psi of pressure drop). Think of it as pipe diameter: larger J = faster flow response.',
    bodyAr:
      'مقياس سهولة جريان المائع من الطبقة (برميل/يوم لكل 1 psi فرق ضغط). كلما كبر J زاد استجابة الطبقة بسرعة أكبر.',
  },
  {
    symbol: 'P_eq',
    titleEn: 'Shut-In Equilibrium Pressure',
    titleAr: 'ضغط التوازن عند الغلق',
    bodyEn:
      'Pressure the wellbore settles at when the surface valve is closed (Q_total = 0). High-pressure layers still feed low-pressure layers downhole!',
    bodyAr:
      'الضغط الذي يستقر عنده البئر عند إغلاق السطح (Q = 0). رغم ذلك يستمر التدفق الخفي من الطبقة القوية نحو الضعيفة.',
  },
  {
    symbol: 'PLT',
    titleEn: 'Production Logging Tool',
    titleAr: 'مجس الإنتاجية الدوار',
    bodyEn:
      'Wireline impeller lowered downhole on a cable. Its spin speed & direction measure local flow Q(z) between perforations, catching hidden crossflow.',
    bodyAr:
      'أداة بمروحة دوارة تُنزل بسلك داخل البئر؛ سرعة واتجاه دورانها يكشفان الجريان الحقيقي بين الطبقات وحتى عند الغلق.',
  },
  {
    symbol: 'WC%',
    titleEn: 'Surface Water Cut',
    titleAr: 'نسبة الماء السطحية',
    bodyEn:
      'Percentage of water in surface produced liquid. In CW7, lowering P_wf actually REDUCES Water Cut because the oil zone has a much higher J than water!',
    bodyAr:
      'نسبة الماء في السائل المنتج على السطح. في واجب CW7 خفض P_wf يقلل نسبة الماء لأن دليل إنتاجية النفط أعلى بكثير من الماء!',
  },
];

export function LivePhysicsExplainer({
  layers,
  operating,
  pEq,
  maxPwfPlot,
  activeChapter,
  locale,
}: LivePhysicsExplainerProps) {
  const [showGlossary, setShowGlossary] = useState(false);

  const narrative = useMemo(
    () => explainCurrentState(layers, operating, pEq, locale),
    [layers, operating, pEq, locale]
  );

  const pwfPct = Math.max(0, Math.min(100, (operating.pwf / Math.max(1, maxPwfPlot)) * 100));

  const accentBorder =
    narrative.severity === 'crimson'
      ? 'var(--signal-crimson)'
      : narrative.severity === 'normal'
        ? 'var(--signal-ok-ink)'
        : 'var(--phase-water)';

  const accentTint =
    narrative.severity === 'crimson'
      ? 'var(--signal-crimson-tint)'
      : narrative.severity === 'normal'
        ? 'var(--signal-ok-tint)'
        : 'var(--phase-water-tint)';

  const accentInk =
    narrative.severity === 'crimson'
      ? 'var(--signal-crimson-ink)'
      : narrative.severity === 'normal'
        ? 'var(--signal-ok-ink)'
        : 'var(--phase-water-ink)';

  return (
    <section
      aria-label={locale === 'ar' ? 'الشرح الفيزيائي المباشر' : 'Live Physics Explanation'}
      className="instrument-frame overflow-hidden"
    >
      {/* Top Row: Live Plain-Language What & Why + Pressure Tug-of-War Graphic */}
      <div className="p-3.5 grid grid-cols-1 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] gap-3.5 items-center">
        {/* Left: Plain-language What & Why */}
        <div className="flex flex-col gap-1.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-[var(--radius-tag)] border shrink-0"
                style={{
                  backgroundColor: accentTint,
                  borderColor: accentBorder,
                  color: accentInk,
                }}
              >
                <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                {activeChapter
                  ? locale === 'ar'
                    ? activeChapter.titleAr
                    : activeChapter.titleEn
                  : locale === 'ar'
                    ? 'ماذا يحدث الآن ولماذا؟'
                    : "What's Happening & Why"}
              </span>
              <h2 className="text-sm font-bold text-[var(--ink-primary)] m-0 leading-snug">
                {activeChapter
                  ? locale === 'ar'
                    ? activeChapter.whatAr
                    : activeChapter.whatEn
                  : narrative.headline}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setShowGlossary((v) => !v)}
              className="tactile-btn inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-[var(--radius-tag)] border border-[var(--border-frame)] bg-[var(--surface-recess)] text-[var(--ink-primary)] hover:bg-[var(--surface-panel)] cursor-pointer shrink-0"
            >
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{locale === 'ar' ? 'شرح الرموز' : 'Quick Concept Guide'}</span>
              {showGlossary ? (
                <ChevronUp className="w-3 h-3" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3 h-3" aria-hidden="true" />
              )}
            </button>
          </div>

          <p className="text-xs text-[var(--ink-primary)] m-0 leading-relaxed">
            <strong className="text-[var(--ink-secondary)]">
              {locale === 'ar' ? 'السبب الفيزيائي: ' : 'Why: '}
            </strong>
            {activeChapter
              ? locale === 'ar'
                ? activeChapter.whyAr
                : activeChapter.whyEn
              : narrative.whyItHappens}
          </p>

          <p className="text-xs text-[var(--ink-secondary)] m-0 leading-relaxed">
            <strong style={{ color: accentInk }}>
              {locale === 'ar' ? 'ماذا تراقب: ' : 'Look at: '}
            </strong>
            {activeChapter
              ? locale === 'ar'
                ? activeChapter.watchForAr
                : activeChapter.watchForEn
              : narrative.takeaway}
          </p>
        </div>

        {/* Right: Visual Pressure Tug-of-War Meter (makes p_s vs P_wf click in 2 seconds) */}
        <div
          className="instrument-cell p-2.5 flex flex-col gap-2"
          style={{ direction: 'ltr' }}
          aria-label="Pressure balance comparison between reservoir layers and wellbore P_wf"
        >
          <div className="flex items-center justify-between text-[11px] font-mono-tabular">
            <span className="font-semibold text-[var(--ink-primary)]">
              {locale === 'ar' ? 'ميزان الضغط (p_s مقابل P_wf)' : 'Pressure Tug-of-War (p_s vs P_wf)'}
            </span>
            <span className="font-bold text-[var(--ink-primary)]">
              P_wf = {operating.pwf.toFixed(0)} psia
            </span>
          </div>

          <div className="relative flex flex-col gap-2 py-0.5">
            {/* Vertical live P_wf marker line across all layer bars */}
            <div
              className="pointer-events-none absolute top-0 bottom-0 w-[2px] z-10 bg-[var(--ink-primary)]"
              style={{ insetInlineStart: `${pwfPct}%` }}
            />

            {layers.map((layer, idx) => {
              const lr = operating.layers[idx];
              const psPct = Math.max(0, Math.min(100, (layer.ps / Math.max(1, maxPwfPlot)) * 100));
              const isOil = layer.phase === 'oil';
              const isInjecting = lr.direction === 'injecting';
              const isProducing = lr.direction === 'producing';

              return (
                <div key={`tug-${layer.id}`} className="flex flex-col gap-0.5">
                  <div className="flex items-center justify-between text-[10.5px] font-mono-tabular">
                    <span
                      className="font-semibold"
                      style={{
                        color: isOil ? 'var(--phase-oil-ink)' : 'var(--phase-water-ink)',
                      }}
                    >
                      Z{idx + 1} {isOil ? 'Oil' : 'Water'} (p_s {layer.ps.toFixed(0)})
                    </span>
                    <span
                      className="font-bold"
                      style={{
                        color: isInjecting
                          ? 'var(--signal-crimson-ink)'
                          : isProducing
                            ? 'var(--signal-ok-ink)'
                            : 'var(--ink-secondary)',
                      }}
                    >
                      {isInjecting
                        ? `← THIEF (${lr.rate.toFixed(0)} STB/d)`
                        : isProducing
                          ? `PUSH → (+${lr.rate.toFixed(0)} STB/d)`
                          : '• BALANCED (0 STB/d)'}
                    </span>
                  </div>
                  <div className="relative h-2.5 rounded-[3px] bg-[var(--surface-panel)] border border-[var(--border-subtle)] overflow-hidden">
                    <div
                      className="h-full transition-all duration-150"
                      style={{
                        width: `${psPct}%`,
                        backgroundColor: isInjecting
                          ? 'var(--signal-crimson)'
                          : isOil
                            ? 'var(--phase-oil)'
                            : 'var(--phase-water)',
                        opacity: isInjecting ? 0.55 : 0.85,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Expandable Plain-Language Concept Glossary */}
      {showGlossary && (
        <div className="px-3.5 py-3 border-t border-[var(--border-subtle)] bg-[var(--surface-recess)]">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)] mb-2">
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {locale === 'ar'
                ? 'دليل سريع لمفاهيم الآبار متعددة الطبقات (بلغة مبسّطة)'
                : 'Plain-Language Concept Guide (6 Key Symbols)'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {CONCEPTS.map((c) => (
              <div
                key={c.symbol}
                className="p-2.5 rounded-[var(--radius-inner)] bg-[var(--surface-panel)] border border-[var(--border-subtle)] flex flex-col gap-1"
              >
                <div className="flex items-center gap-2">
                  <span className="px-1.5 py-0.5 text-[11px] font-mono-tabular font-bold rounded-[3px] bg-[var(--surface-recess)] border border-[var(--border-frame)] text-[var(--ink-primary)]">
                    <bdi dir="ltr">{c.symbol}</bdi>
                  </span>
                  <span className="text-xs font-semibold text-[var(--ink-primary)]">
                    {locale === 'ar' ? c.titleAr : c.titleEn}
                  </span>
                </div>
                <p className="text-[11.5px] text-[var(--ink-secondary)] m-0 leading-relaxed">
                  {locale === 'ar' ? c.bodyAr : c.bodyEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
