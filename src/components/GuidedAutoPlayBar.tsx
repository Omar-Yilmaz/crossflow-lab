import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { StoryChapter } from '../physics/storyEngine';
import type { Locale } from '../i18n/translations';

interface GuidedAutoPlayBarProps {
  chapters: StoryChapter[];
  isPlaying: boolean;
  activeIndex: number | null;
  progressPct: number;
  speed: 1 | 1.5;
  onStartOrToggle: () => void;
  onStopAndReset: () => void;
  onJumpChapter: (index: number) => void;
  onToggleSpeed: () => void;
  locale: Locale;
}

export function GuidedAutoPlayBar({
  chapters,
  isPlaying,
  activeIndex,
  progressPct,
  speed,
  onStartOrToggle,
  onStopAndReset,
  onJumpChapter,
  onToggleSpeed,
  locale,
}: GuidedAutoPlayBarProps) {
  const isActive = activeIndex !== null;
  const currentIdx = activeIndex ?? 0;

  return (
    <section
      aria-label={locale === 'ar' ? 'جولة الشرح التلقائي' : 'Guided Auto-Play Walkthrough'}
      className="instrument-frame px-3.5 py-2.5 flex flex-col gap-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Play / Step Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onStartOrToggle}
            className="tactile-btn h-8 px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-[var(--radius-inner)] bg-[var(--ink-primary)] text-[var(--surface-panel)] hover:opacity-90 cursor-pointer"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{locale === 'ar' ? 'إيقاف مؤقت' : 'Pause Tour'}</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isActive
                    ? locale === 'ar'
                      ? 'متابعة الشرح'
                      : 'Resume Tour'
                    : locale === 'ar'
                      ? 'تشغيل الشرح التلقائي (شاهد كيف يعمل)'
                      : 'Auto-Play Walkthrough (Watch How It Works)'}
                </span>
              </>
            )}
          </button>

          {isActive && (
            <div className="flex items-center gap-1" dir="ltr">
              <button
                type="button"
                onClick={() => onJumpChapter(Math.max(0, currentIdx - 1))}
                disabled={currentIdx === 0}
                aria-label="Previous Chapter"
                className="tactile-btn h-8 w-8 inline-flex items-center justify-center rounded-[var(--radius-inner)] border border-[var(--border-frame)] bg-[var(--surface-recess)] text-[var(--ink-primary)] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onJumpChapter(Math.min(chapters.length - 1, currentIdx + 1))}
                disabled={currentIdx === chapters.length - 1}
                aria-label="Next Chapter"
                className="tactile-btn h-8 w-8 inline-flex items-center justify-center rounded-[var(--radius-inner)] border border-[var(--border-frame)] bg-[var(--surface-recess)] text-[var(--ink-primary)] disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onToggleSpeed}
                className="tactile-btn h-8 px-2 text-xs font-mono-tabular font-semibold rounded-[var(--radius-inner)] border border-[var(--border-frame)] bg-[var(--surface-recess)] text-[var(--ink-primary)] cursor-pointer"
                title="Playback Speed"
              >
                {speed}×
              </button>
              <button
                type="button"
                onClick={onStopAndReset}
                aria-label="Exit Walkthrough"
                title={locale === 'ar' ? 'إنهاء الجولة' : 'Exit Walkthrough'}
                className="tactile-btn h-8 w-8 inline-flex items-center justify-center rounded-[var(--radius-inner)] border border-[var(--border-frame)] bg-[var(--surface-recess)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {!isActive && (
            <span className="inline-flex items-center gap-1.5 text-xs text-[var(--ink-secondary)]">
              <Sparkles className="w-3.5 h-3.5 text-[var(--phase-oil-ink)]" aria-hidden="true" />
              <span>
                {locale === 'ar'
                  ? 'يحرّك الضغط P_wf ومجس PLT تلقائياً عبر 5 مراحل ليشرح التدفق المتقاطع خطوة بخطوة'
                  : 'Automatically animates P_wf, the PLT spinner, and Regression Lab across 5 narrated stages'}
              </span>
            </span>
          )}
        </div>

        {/* 5 Interactive Chapter Pills (always clickable directly!) */}
        <div className="flex flex-wrap items-center gap-1">
          {chapters.map((ch, idx) => {
            const selected = activeIndex === idx;
            const label = locale === 'ar' ? ch.titleAr : ch.titleEn;
            const shortLabel = label.split('(')[0].trim();
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onJumpChapter(idx)}
                className="tactile-btn px-2 py-1 text-[11px] font-medium rounded-[var(--radius-tag)] border cursor-pointer"
                style={{
                  backgroundColor: selected ? 'var(--phase-oil-tint)' : 'var(--surface-recess)',
                  borderColor: selected ? 'var(--phase-oil)' : 'var(--border-subtle)',
                  color: selected ? 'var(--phase-oil-ink)' : 'var(--ink-secondary)',
                }}
              >
                {shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Smooth Chapter Progress Rail when active */}
      {isActive && (
        <div className="h-1.5 w-full rounded-full bg-[var(--surface-recess)] overflow-hidden border border-[var(--border-subtle)]" style={{ direction: 'ltr' }}>
          <div
            className="h-full bg-[var(--phase-oil)] transition-all duration-100"
            style={{ width: `${Math.max(2, Math.min(100, progressPct))}%` }}
          />
        </div>
      )}
    </section>
  );
}
