import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Gauge,
  Languages,
  Layers,
  MonitorPlay,
  Moon,
  Printer,
  SlidersHorizontal,
  Sun,
  TrendingUp,
} from 'lucide-react';
import {
  computePltProfile,
  evaluateOperatingPoint,
  generateCompositeIprCurve,
  type ReservoirLayer,
  type WellTestRowInput,
} from './physics/commingled';
import { buildStoryChapters, type SpotlightTarget } from './physics/storyEngine';
import { FIELD_CASE_PRESETS } from './data/presets';
import { TRANSLATIONS, type Locale } from './i18n/translations';
import { VernierPwfSlider } from './components/VernierPwfSlider';
import { WellborePltStage } from './components/WellborePltStage';
import { CommingledIprChart } from './components/CommingledIprChart';
import { WaterCutOptimizerChart } from './components/WaterCutOptimizerChart';
import { RegressionLab } from './components/RegressionLab';
import { LayerEditorDrawer } from './components/LayerEditorDrawer';
import { PrintReportSheet } from './components/PrintReportSheet';
import { LivePhysicsExplainer } from './components/LivePhysicsExplainer';
import { GuidedAutoPlayBar } from './components/GuidedAutoPlayBar';
import { exportStudioCsv } from './utils/exportCsv';

type RightDeckTab = 'diagnostics' | 'regression';

export function App() {
  const [locale, setLocale] = useState<Locale>('en');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('crossflowlab-theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [dataShow, setDataShow] = useState(false);
  const [activePresetId, setActivePresetId] = useState<string>(FIELD_CASE_PRESETS[0].id);
  const [layers, setLayers] = useState<ReservoirLayer[]>(() =>
    FIELD_CASE_PRESETS[0].layers.map((l) => ({ ...l }))
  );
  const [pwf, setPwf] = useState<number>(FIELD_CASE_PRESETS[0].defaultPwf);
  const [regressionRows, setRegressionRows] = useState<WellTestRowInput[]>(() =>
    FIELD_CASE_PRESETS[0].regressionRows.map((r) => ({ ...r }))
  );
  const [activeTab, setActiveTab] = useState<RightDeckTab>('diagnostics');
  const [showLayerEditor, setShowLayerEditor] = useState(false);

  // Guided 5-Chapter Auto-Play Walkthrough state
  const [storyChapterIndex, setStoryChapterIndex] = useState<number | null>(null);
  const [storyPlaying, setStoryPlaying] = useState(false);
  const [storyProgressPct, setStoryProgressPct] = useState(0);
  const [storySpeed, setStorySpeed] = useState<1 | 1.5>(1);

  const pwfRef = useRef(pwf);
  pwfRef.current = pwf;

  const t = TRANSLATIONS[locale];
  const activePreset =
    FIELD_CASE_PRESETS.find((p) => p.id === activePresetId) ?? FIELD_CASE_PRESETS[0];

  // Sync HTML dir, lang, Night Mode theme, and DataShow mode attribute
  useEffect(() => {
    const html = document.documentElement;
    html.lang = locale;
    html.dir = locale === 'ar' ? 'rtl' : 'ltr';
    html.setAttribute('data-theme', darkMode && !dataShow ? 'dark' : 'light');
    html.setAttribute('data-datashow', dataShow ? 'true' : 'false');
    try {
      localStorage.setItem('crossflowlab-theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors in restricted offline sandboxes
    }
  }, [locale, darkMode, dataShow]);

  // Physics computations (pure & deterministic)
  const ipr = useMemo(() => generateCompositeIprCurve(layers, 80), [layers]);
  const safePwf = Math.max(0, Math.min(ipr.maxPwfPlot, pwf));
  const operating = useMemo(
    () => evaluateOperatingPoint(layers, safePwf),
    [layers, safePwf]
  );
  const pltProfile = useMemo(
    () => computePltProfile(layers, safePwf, activePreset.casingIdIn, 120),
    [layers, safePwf, activePreset.casingIdIn]
  );

  // Default PLT depth positioned squarely in the inter-layer zone to reveal crossflow immediately
  const defaultToolDepth = useMemo(() => {
    const sorted = [...layers].sort((a, b) => a.topDepthFt - b.topDepthFt);
    if (sorted.length >= 2) {
      return Math.round((sorted[0].bottomDepthFt + sorted[1].topDepthFt) / 2);
    }
    return Math.round((pltProfile.minDepthFt + pltProfile.maxDepthFt) / 2);
  }, [layers, pltProfile.minDepthFt, pltProfile.maxDepthFt]);

  const [toolDepthFt, setToolDepthFt] = useState<number>(defaultToolDepth);
  const toolDepthRef = useRef(toolDepthFt);
  toolDepthRef.current = toolDepthFt;

  const storyChapters = useMemo(() => buildStoryChapters(layers, ipr), [layers, ipr]);
  const activeStoryChapter =
    storyChapterIndex !== null ? (storyChapters[storyChapterIndex] ?? null) : null;
  const activeSpotlight: SpotlightTarget = activeStoryChapter?.spotlight ?? 'none';

  // Smoothly animate P_wf and PLT tool depth toward active chapter target, and auto-advance if playing
  useEffect(() => {
    if (storyChapterIndex === null) {
      setStoryProgressPct(0);
      return;
    }
    const chapter = storyChapters[storyChapterIndex];
    if (!chapter) return;

    setActiveTab(chapter.targetTab);

    const startPwf = pwfRef.current;
    const startDepth = toolDepthRef.current;
    const targetPwf = chapter.targetPwf;
    const targetDepth = Math.max(
      pltProfile.minDepthFt,
      Math.min(pltProfile.maxDepthFt, chapter.targetToolDepthFt)
    );

    const tweenMs = 1400 / storySpeed;
    const holdMs = chapter.durationMs / storySpeed;
    const startTime = performance.now();
    let rafId = 0;
    let advanced = false;

    const easeOutCubic = (u: number) => 1 - Math.pow(1 - u, 3);

    const step = (now: number) => {
      const elapsed = now - startTime;
      const tTween = Math.min(1, elapsed / tweenMs);
      const eased = easeOutCubic(tTween);

      const curPwf = startPwf + (targetPwf - startPwf) * eased;
      const curDepth = startDepth + (targetDepth - startDepth) * eased;
      setPwf(Math.round(curPwf * 10) / 10);
      setToolDepthFt(Math.round(curDepth));

      if (storyPlaying) {
        const pct = Math.min(100, (elapsed / holdMs) * 100);
        setStoryProgressPct(pct);
        if (elapsed >= holdMs && !advanced) {
          advanced = true;
          if (storyChapterIndex < storyChapters.length - 1) {
            setStoryChapterIndex(storyChapterIndex + 1);
          } else {
            setStoryPlaying(false);
            setStoryProgressPct(100);
          }
          return;
        }
        rafId = requestAnimationFrame(step);
      } else if (tTween < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [storyChapterIndex, storyPlaying, storySpeed, storyChapters, pltProfile.minDepthFt, pltProfile.maxDepthFt]);

  const handleManualPwfChange = useCallback((nextPwf: number) => {
    setStoryPlaying(false);
    setPwf(nextPwf);
  }, []);

  const handleManualDepthChange = useCallback((nextDepth: number) => {
    setStoryPlaying(false);
    setToolDepthFt(nextDepth);
  }, []);

  const handleStartOrToggleStory = () => {
    if (storyChapterIndex === null) {
      setStoryChapterIndex(0);
      setStoryPlaying(true);
    } else if (storyPlaying) {
      setStoryPlaying(false);
    } else {
      if (storyChapterIndex === storyChapters.length - 1 && storyProgressPct >= 99) {
        setStoryChapterIndex(0);
      }
      setStoryPlaying(true);
    }
  };

  const handleStopStory = () => {
    setStoryPlaying(false);
    setStoryChapterIndex(null);
    setStoryProgressPct(0);
    setActiveTab('diagnostics');
  };

  const handleJumpChapter = (idx: number) => {
    setStoryChapterIndex(idx);
    setStoryProgressPct(0);
  };

  useEffect(() => {
    if (toolDepthFt < pltProfile.minDepthFt || toolDepthFt > pltProfile.maxDepthFt) {
      setToolDepthFt(defaultToolDepth);
    }
  }, [toolDepthFt, pltProfile.minDepthFt, pltProfile.maxDepthFt, defaultToolDepth]);

  const handleSelectPreset = (presetId: string) => {
    const preset = FIELD_CASE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setStoryPlaying(false);
    setStoryChapterIndex(null);
    setActivePresetId(preset.id);
    setLayers(preset.layers.map((l) => ({ ...l })));
    setPwf(preset.defaultPwf);
    setRegressionRows(preset.regressionRows.map((r) => ({ ...r })));
    const sorted = [...preset.layers].sort((a, b) => a.topDepthFt - b.topDepthFt);
    if (sorted.length >= 2) {
      setToolDepthFt(Math.round((sorted[0].bottomDepthFt + sorted[1].topDepthFt) / 2));
    }
  };

  const handleApplyRegressionParams = (params: {
    jo: number;
    pso: number;
    jw: number;
    psw: number;
  }) => {
    setActivePresetId('custom-cw7-slot');
    setLayers([
      {
        id: 'reg-oil-1',
        nameEn: 'Regressed Oil Zone (Layer 1)',
        nameAr: 'طبقة النفط المحسوبة بالانحدار (1)',
        phase: 'oil',
        ps: params.pso,
        J: params.jo,
        topDepthFt: 7200,
        bottomDepthFt: 7350,
        densityGcc: 0.82,
      },
      {
        id: 'reg-water-2',
        nameEn: 'Regressed Water Zone (Layer 2)',
        nameAr: 'طبقة الماء المحسوبة بالانحدار (2)',
        phase: 'water',
        ps: params.psw,
        J: params.jw,
        topDepthFt: 7600,
        bottomDepthFt: 7750,
        densityGcc: 1.04,
      },
    ]);
    const peq = (params.jo * params.pso + params.jw * params.psw) / (params.jo + params.jw);
    setPwf(Math.round(peq));
    setActiveTab('diagnostics');
  };

  const handleToggleDataShow = () => {
    setDataShow((prev) => {
      const next = !prev;
      if (next) setShowLayerEditor(false);
      return next;
    });
  };

  const caseLabel = locale === 'ar' ? activePreset.labelAr : activePreset.labelEn;
  const isCrossflowState =
    operating.status === 'CROSSFLOW_ACTIVE' || operating.status === 'SHUT_IN_EQUILIBRIUM';

  return (
    <>
      <div className="no-print min-h-screen flex flex-col">
        {/* Top Swiss Precision Instrument Header */}
        <header className="sticky top-0 z-30 border-b border-[var(--border-frame)] bg-[var(--surface-panel)]/95 backdrop-blur-sm">
          <div className="max-w-[1520px] mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            {/* Brand & Institutional Identity */}
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-9 h-9 shrink-0 rounded-[var(--radius-inner)] border border-[var(--border-frame)] bg-[var(--surface-recess)] flex items-center justify-center"
                aria-hidden="true"
              >
                <Gauge className="w-5 h-5 text-[var(--ink-primary)]" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-base sm:text-lg font-bold text-[var(--ink-primary)] m-0 leading-tight">
                    {t.appTitle}
                  </h1>
                  <span className="text-xs text-[var(--ink-secondary)] hidden md:inline">
                    — {t.appSubtitle}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--ink-secondary)] m-0 mt-0.5 truncate">
                  {t.lecturerCredit} · {t.courseMeta} · {t.institutionLine}
                </p>
              </div>
            </div>

            {/* Action Toolbar */}
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Preset Selector */}
              <div className="flex items-center gap-1.5">
                <select
                  value={activePresetId}
                  onChange={(e) => handleSelectPreset(e.target.value)}
                  aria-label={t.presetLabel}
                  className="h-8 px-2.5 text-xs font-medium rounded-[var(--radius-inner)] border border-[var(--border-frame)] bg-[var(--surface-panel)] text-[var(--ink-primary)] whitespace-nowrap max-w-[260px] sm:max-w-[300px]"
                >
                  {FIELD_CASE_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {locale === 'ar' ? p.labelAr : p.labelEn}
                    </option>
                  ))}
                </select>
                <span
                  className="hidden lg:inline-flex items-center px-2 py-1 text-[10px] font-mono-tabular font-semibold rounded-[var(--radius-tag)] border"
                  style={{
                    backgroundColor:
                      activePreset.sourceKind === 'verified_cw7'
                        ? 'var(--signal-ok-tint)'
                        : activePreset.isSample
                          ? 'var(--phase-oil-tint)'
                          : 'var(--phase-water-tint)',
                    borderColor:
                      activePreset.sourceKind === 'verified_cw7'
                        ? 'var(--signal-ok-ink)'
                        : activePreset.isSample
                          ? 'var(--phase-oil)'
                          : 'var(--phase-water)',
                    color:
                      activePreset.sourceKind === 'verified_cw7'
                        ? 'var(--signal-ok-ink)'
                        : activePreset.isSample
                          ? 'var(--phase-oil-ink)'
                          : 'var(--phase-water-ink)',
                  }}
                >
                  {activePreset.sourceKind === 'verified_cw7'
                    ? t.verifiedCw7Badge
                    : activePreset.isSample
                      ? t.sampleBadge
                      : t.customBadge}
                </span>
              </div>

              {!dataShow && (
                <button
                  type="button"
                  onClick={() => setShowLayerEditor((v) => !v)}
                  className="tactile-btn h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-[var(--radius-inner)] border border-[var(--border-frame)] bg-[var(--surface-recess)] text-[var(--ink-primary)] hover:bg-[var(--surface-panel)] cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">
                    {showLayerEditor ? t.hideLayers : t.editLayers}
                  </span>
                </button>
              )}

              {!dataShow && (
                <button
                  type="button"
                  onClick={() => setDarkMode((v) => !v)}
                  className="tactile-btn h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-[var(--radius-inner)] border border-[var(--border-frame)] bg-[var(--surface-recess)] text-[var(--ink-primary)] hover:bg-[var(--surface-panel)] cursor-pointer"
                  aria-label={darkMode ? t.nightModeOff : t.nightModeOn}
                  title={darkMode ? t.nightModeOff : t.nightModeOn}
                >
                  {darkMode ? (
                    <>
                      <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">{t.nightModeOff}</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">{t.nightModeOn}</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={handleToggleDataShow}
                className="tactile-btn h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-semibold rounded-[var(--radius-inner)] border cursor-pointer"
                style={{
                  backgroundColor: dataShow ? 'var(--ink-primary)' : 'var(--surface-recess)',
                  borderColor: 'var(--ink-primary)',
                  color: dataShow ? '#ffffff' : 'var(--ink-primary)',
                }}
              >
                <MonitorPlay className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{dataShow ? t.dataShowOff : t.dataShowOn}</span>
              </button>

              <button
                type="button"
                onClick={() => setLocale((l) => (l === 'en' ? 'ar' : 'en'))}
                className="tactile-btn h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-semibold rounded-[var(--radius-inner)] border border-[var(--border-frame)] bg-[var(--surface-panel)] text-[var(--ink-primary)] hover:bg-[var(--surface-recess)] cursor-pointer"
              >
                <Languages className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.languageToggle}</span>
              </button>

              {!dataShow && (
                <>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="tactile-btn h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-[var(--radius-inner)] border border-[var(--border-frame)] bg-[var(--surface-panel)] text-[var(--ink-primary)] hover:bg-[var(--surface-recess)] cursor-pointer"
                    title={t.exportPdf}
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden xl:inline">{t.exportPdf}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      exportStudioCsv({
                        caseLabel,
                        layers,
                        operating,
                        ipr,
                        plt: pltProfile,
                      })
                    }
                    className="tactile-btn h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-[var(--radius-inner)] border border-[var(--border-frame)] bg-[var(--surface-panel)] text-[var(--ink-primary)] hover:bg-[var(--surface-recess)] cursor-pointer"
                    title={t.exportCsv}
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden xl:inline">{t.exportCsv}</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Main Studio Bench */}
        <main className="flex-1 max-w-[1520px] w-full mx-auto px-4 py-3 flex flex-col gap-3">
          {/* Primary Hairline Telemetry Strip (5 synced indicators, flat blueprint table — zero nested cards) */}
          <section
            aria-label="Primary Telemetry"
            className="instrument-frame grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)] overflow-hidden"
          >
            <div className="px-3.5 py-2.5 flex flex-col">
              <span className="text-[11px] font-medium text-[var(--ink-secondary)]">
                {t.metricPwf}
              </span>
              <span className="font-mono-tabular text-base sm:text-lg font-bold text-[var(--ink-primary)]">
                <bdi dir="ltr">{operating.pwf.toFixed(1)} psia</bdi>
              </span>
            </div>

            <div className="px-3.5 py-2.5 flex flex-col">
              <span className="text-[11px] font-medium text-[var(--ink-secondary)]">
                {t.metricQTotal}
              </span>
              <span
                className="font-mono-tabular text-base sm:text-lg font-bold"
                style={{
                  color:
                    operating.qTotal < 0 ? 'var(--signal-crimson-ink)' : 'var(--ink-primary)',
                }}
              >
                <bdi dir="ltr">
                  {Math.abs(operating.qTotal) < 0.5
                    ? '0'
                    : operating.qTotal > 0
                      ? `+${operating.qTotal.toFixed(0)}`
                      : operating.qTotal.toFixed(0)}{' '}
                  STB/d
                </bdi>
              </span>
            </div>

            <div
              className="px-3.5 py-2.5 flex flex-col"
              style={{
                backgroundColor: isCrossflowState ? 'var(--signal-crimson-tint)' : undefined,
              }}
            >
              <span
                className="text-[11px] font-medium"
                style={{
                  color: isCrossflowState
                    ? 'var(--signal-crimson-ink)'
                    : 'var(--ink-secondary)',
                }}
              >
                {t.metricCrossflow}
              </span>
              <span
                className="font-mono-tabular text-base sm:text-lg font-bold"
                style={{
                  color: isCrossflowState
                    ? 'var(--signal-crimson-ink)'
                    : 'var(--ink-primary)',
                }}
              >
                <bdi dir="ltr">{operating.internalCrossflowRate.toFixed(0)} STB/d</bdi>
              </span>
            </div>

            <div className="px-3.5 py-2.5 flex flex-col">
              <span className="text-[11px] font-medium text-[var(--phase-water-ink)]">
                {t.metricWaterCut}
              </span>
              <span className="font-mono-tabular text-base sm:text-lg font-bold text-[var(--phase-water-ink)]">
                <bdi dir="ltr">{operating.waterCutPct.toFixed(1)}%</bdi>
              </span>
            </div>

            <div className="px-3.5 py-2.5 flex flex-col col-span-2 sm:col-span-1">
              <span className="text-[11px] font-medium text-[var(--signal-crimson-ink)]">
                {t.metricPeq}
              </span>
              <span className="font-mono-tabular text-base sm:text-lg font-bold text-[var(--signal-crimson-ink)]">
                <bdi dir="ltr">{ipr.equilibrium.pEq.toFixed(1)} psia</bdi>
              </span>
            </div>
          </section>

          {/* Guided 5-Chapter Auto-Play Walkthrough Bar */}
          <GuidedAutoPlayBar
            chapters={storyChapters}
            isPlaying={storyPlaying}
            activeIndex={storyChapterIndex}
            progressPct={storyProgressPct}
            speed={storySpeed}
            onStartOrToggle={handleStartOrToggleStory}
            onStopAndReset={handleStopStory}
            onJumpChapter={handleJumpChapter}
            onToggleSpeed={() => setStorySpeed((s) => (s === 1 ? 1.5 : 1))}
            locale={locale}
          />

          {/* Live Plain-Language "What's Happening & Why" + Pressure Tug-of-War + Quick Glossary */}
          <LivePhysicsExplainer
            layers={layers}
            operating={operating}
            pEq={ipr.equilibrium.pEq}
            maxPwfPlot={ipr.maxPwfPlot}
            activeChapter={activeStoryChapter}
            locale={locale}
          />

          {/* Tactile P_wf Vernier Slider */}
          <VernierPwfSlider
            pwf={safePwf}
            maxPwf={ipr.maxPwfPlot}
            layers={layers}
            equilibrium={ipr.equilibrium}
            onChangePwf={handleManualPwfChange}
            t={t}
            locale={locale}
          />

          {/* Collapsible Layer Parameters Drawer (auto-collapsed in DataShow mode) */}
          {showLayerEditor && !dataShow && (
            <LayerEditorDrawer
              layers={layers}
              onChangeLayers={(next) => {
                setLayers(next);
                setActivePresetId('custom-cw7-slot');
              }}
              t={t}
              locale={locale}
            />
          )}

          {/* Main Split Instrument Bench */}
          <div className="grid grid-cols-1 xl:grid-cols-[572px_minmax(0,1fr)] gap-3 items-start">
            {/* Left Stage: Wellbore Cutaway + 60fps Canvas + Synchronized PLT Log */}
            <div
              className={`rounded-[var(--radius-outer)] transition-shadow duration-200 ${
                activeSpotlight === 'wellbore'
                  ? 'ring-2 ring-[var(--phase-oil)] ring-offset-2 ring-offset-[var(--surface-canvas)]'
                  : ''
              }`}
            >
              <WellborePltStage
                layers={layers}
                operating={operating}
                pltProfile={pltProfile}
                toolDepthFt={toolDepthFt}
                onChangeToolDepth={handleManualDepthChange}
                t={t}
                locale={locale}
                dataShow={dataShow}
              />
            </div>

            {/* Right Stage: Synchronized Analytical Instrument Deck */}
            <div className="flex flex-col gap-3 min-w-0">
              {/* Deck Tab Switcher */}
              <nav
                aria-label="Instrument Views"
                className="flex items-center justify-between gap-2 flex-wrap"
              >
                <div className="inline-flex p-0.5 rounded-[var(--radius-outer)] bg-[var(--surface-recess)] border border-[var(--border-frame)]">
                  <button
                    type="button"
                    onClick={() => setActiveTab('diagnostics')}
                    className={`tactile-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-[6px] cursor-pointer ${
                      activeTab === 'diagnostics'
                        ? 'bg-[var(--ink-primary)] text-[var(--surface-panel)]'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.tabDiagnostics}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('regression')}
                    className={`tactile-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-[6px] cursor-pointer ${
                      activeTab === 'regression'
                        ? 'bg-[var(--ink-primary)] text-[var(--surface-panel)]'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.tabRegression}</span>
                  </button>
                </div>

                {!dataShow && (
                  <p className="text-xs text-[var(--ink-secondary)] m-0 leading-snug flex-1 min-w-[220px]">
                    {locale === 'ar' ? activePreset.descriptionAr : activePreset.descriptionEn}
                  </p>
                )}
              </nav>

              {activeTab === 'diagnostics' ? (
                <div className="flex flex-col gap-3">
                  <div
                    className={`rounded-[var(--radius-outer)] transition-shadow duration-200 ${
                      activeSpotlight === 'ipr'
                        ? 'ring-2 ring-[var(--signal-crimson)] ring-offset-2 ring-offset-[var(--surface-canvas)]'
                        : ''
                    }`}
                  >
                    <CommingledIprChart
                      layers={layers}
                      ipr={ipr}
                      operating={operating}
                      onChangePwf={handleManualPwfChange}
                      t={t}
                      dataShow={dataShow}
                    />
                  </div>
                  <div
                    className={`rounded-[var(--radius-outer)] transition-shadow duration-200 ${
                      activeSpotlight === 'watercut'
                        ? 'ring-2 ring-[var(--phase-oil)] ring-offset-2 ring-offset-[var(--surface-canvas)]'
                        : ''
                    }`}
                  >
                    <WaterCutOptimizerChart
                      ipr={ipr}
                      operating={operating}
                      onChangePwf={handleManualPwfChange}
                      t={t}
                      dataShow={dataShow}
                    />
                  </div>
                </div>
              ) : (
                <div
                  className={`rounded-[var(--radius-outer)] transition-shadow duration-200 ${
                    activeSpotlight === 'regression'
                      ? 'ring-2 ring-[var(--phase-water)] ring-offset-2 ring-offset-[var(--surface-canvas)]'
                      : ''
                  }`}
                >
                  <RegressionLab
                    rows={regressionRows}
                    onChangeRows={setRegressionRows}
                    onResetRows={() =>
                      setRegressionRows(activePreset.regressionRows.map((r) => ({ ...r })))
                    }
                    onApplyParameters={handleApplyRegressionParams}
                    t={t}
                  />
                </div>
              )}
            </div>
          </div>
        </main>

        {/* Quiet Technical Footer */}
        <footer className="border-t border-[var(--border-subtle)] bg-[var(--surface-panel)] py-2 px-4 text-[11px] text-[var(--ink-secondary)]">
          <div className="max-w-[1520px] mx-auto flex flex-wrap items-center justify-between gap-2">
            <span>
              {t.institutionLine} · {t.lecturerCredit}
            </span>
            <span className="font-mono-tabular">
              {t.appTitle} · Offline Ready · EN / AR RTL
            </span>
          </div>
        </footer>
      </div>

      {/* Formal Print-to-PDF A4 Engineering Report (visible only in @media print) */}
      <PrintReportSheet
        caseLabel={caseLabel}
        isSample={activePreset.isSample}
        layers={layers}
        operating={operating}
        ipr={ipr}
        plt={pltProfile}
        t={t}
        locale={locale}
      />
    </>
  );
}

export default App;
