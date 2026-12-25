import {
  samplePltAtDepth,
  type CompositeIprResult,
  type OperatingPointResult,
  type PltProfileResult,
  type ReservoirLayer,
} from '../physics/commingled';
import type { Locale, Translations } from '../i18n/translations';
import { MathFormula } from './MathFormula';

interface PrintReportSheetProps {
  caseLabel: string;
  isSample: boolean;
  layers: ReservoirLayer[];
  operating: OperatingPointResult;
  ipr: CompositeIprResult;
  plt: PltProfileResult;
  t: Translations;
  locale: Locale;
}

export function PrintReportSheet({
  caseLabel,
  isSample,
  layers,
  operating,
  ipr,
  plt,
  t,
  locale,
}: PrintReportSheetProps) {
  // Compute meaningful PLT checkpoints (above top perf, mid each perf, between perfs, sump)
  const checkpoints: { label: string; depthFt: number }[] = [];
  const sorted = [...layers].sort((a, b) => a.topDepthFt - b.topDepthFt);
  checkpoints.push({
    label: locale === 'ar' ? 'أعلى الطبقة العليا (الجريان السطحي)' : 'Above Top Perforation (Surface Stream)',
    depthFt: Math.max(plt.minDepthFt, sorted[0].topDepthFt - 40),
  });
  sorted.forEach((layer, idx) => {
    checkpoints.push({
      label: `${locale === 'ar' ? layer.nameAr : layer.nameEn} (Mid-Perf)`,
      depthFt: (layer.topDepthFt + layer.bottomDepthFt) / 2,
    });
    if (idx < sorted.length - 1) {
      checkpoints.push({
        label:
          locale === 'ar'
            ? `المقطع الفاصل بين الطبقة ${idx + 1} و ${idx + 2}`
            : `Inter-Zone Interval (Between Z${idx + 1} & Z${idx + 2})`,
        depthFt: (layer.bottomDepthFt + sorted[idx + 1].topDepthFt) / 2,
      });
    }
  });
  checkpoints.push({
    label: locale === 'ar' ? 'قاع البئر (أسفل آخر تثقيب)' : 'Bottom Sump (Below Deepest Perf)',
    depthFt: Math.min(plt.maxDepthFt, sorted[sorted.length - 1].bottomDepthFt + 40),
  });

  return (
    <div className="print-only-report p-2 text-[10pt] leading-relaxed">
      {/* Formal University of Kirkuk Header */}
      <header className="border-b-2 border-black pb-3 mb-4 flex items-start justify-between gap-4">
        <div>
          <div className="text-[11pt] font-bold">{t.institutionLine}</div>
          <div className="text-[10pt] font-semibold mt-0.5">{t.lecturerCredit}</div>
          <div className="text-[9pt] text-gray-700">{t.courseMeta}</div>
        </div>
        <div className="text-end">
          <div className="text-[12pt] font-bold">{t.appTitle}</div>
          <div className="text-[9pt] text-gray-700">{t.reportTitle}</div>
          <div className="text-[8.5pt] font-mono-tabular text-gray-600 mt-0.5">
            {t.reportGenerated}: <bdi dir="ltr">{new Date().toLocaleDateString()}</bdi>
          </div>
        </div>
      </header>

      <div className="mb-4 p-2.5 border border-gray-400 rounded flex items-center justify-between">
        <div>
          <strong>{t.presetLabel}:</strong> {caseLabel}
        </div>
        <span className="font-mono-tabular text-[8.5pt] px-2 py-0.5 border border-gray-500 rounded">
          {isSample ? t.sampleBadge : t.customBadge}
        </span>
      </div>

      {/* Section 1: Operating & Equilibrium Summary */}
      <section className="mb-4">
        <h2 className="text-[11pt] font-bold border-b border-gray-400 pb-1 mb-2">
          {t.reportOperatingSummary}
        </h2>
        <div className="grid grid-cols-4 gap-2 font-mono-tabular text-[9pt]">
          <div className="p-2 border border-gray-300">
            <div className="text-[8pt] text-gray-600">{t.metricPwf}</div>
            <div className="font-bold"><bdi dir="ltr">{operating.pwf.toFixed(1)} psia</bdi></div>
          </div>
          <div className="p-2 border border-gray-300">
            <div className="text-[8pt] text-gray-600">{t.metricQTotal}</div>
            <div className="font-bold"><bdi dir="ltr">{operating.qTotal.toFixed(1)} STB/d</bdi></div>
          </div>
          <div className="p-2 border border-gray-300">
            <div className="text-[8pt] text-gray-600">{t.metricCrossflow}</div>
            <div className="font-bold"><bdi dir="ltr">{operating.internalCrossflowRate.toFixed(1)} STB/d</bdi></div>
          </div>
          <div className="p-2 border border-gray-300">
            <div className="text-[8pt] text-gray-600">{t.metricWaterCut}</div>
            <div className="font-bold"><bdi dir="ltr">{operating.waterCutPct.toFixed(2)}%</bdi></div>
          </div>
          <div className="p-2 border border-gray-300">
            <div className="text-[8pt] text-gray-600">{t.metricPeq}</div>
            <div className="font-bold"><bdi dir="ltr">{ipr.equilibrium.pEq.toFixed(2)} psia</bdi></div>
          </div>
          <div className="p-2 border border-gray-300">
            <div className="text-[8pt] text-gray-600">{t.metricShutInCf}</div>
            <div className="font-bold"><bdi dir="ltr">{ipr.equilibrium.qCrossflowAtEq.toFixed(1)} STB/d</bdi></div>
          </div>
          <div className="p-2 border border-gray-300 col-span-2">
            <div className="text-[8pt] text-gray-600">Status</div>
            <div className="font-bold">{operating.status}</div>
          </div>
        </div>
      </section>

      {/* Section 2: Layer Table */}
      <section className="mb-4">
        <h2 className="text-[11pt] font-bold border-b border-gray-400 pb-1 mb-2">
          {t.reportLayerTable}
        </h2>
        <table className="w-full border-collapse text-[9pt]">
          <thead>
            <tr className="bg-gray-100 border-b border-gray-400">
              <th className="p-1.5 text-start">{t.fieldLayerName}</th>
              <th className="p-1.5 text-start">{t.fieldPhase}</th>
              <th className="p-1.5 text-end font-mono-tabular">p_s (psia)</th>
              <th className="p-1.5 text-end font-mono-tabular">J (STB/d/psi)</th>
              <th className="p-1.5 text-end font-mono-tabular">Perf (ft)</th>
              <th className="p-1.5 text-end font-mono-tabular">q_i (STB/d)</th>
              <th className="p-1.5 text-start">State</th>
            </tr>
          </thead>
          <tbody>
            {layers.map((layer, idx) => {
              const lr = operating.layers[idx];
              return (
                <tr key={layer.id} className="border-b border-gray-300">
                  <td className="p-1.5">{locale === 'ar' ? layer.nameAr : layer.nameEn}</td>
                  <td className="p-1.5">{layer.phase === 'oil' ? t.phaseOil : t.phaseWater}</td>
                  <td className="p-1.5 text-end font-mono-tabular"><bdi dir="ltr">{layer.ps.toFixed(1)}</bdi></td>
                  <td className="p-1.5 text-end font-mono-tabular"><bdi dir="ltr">{layer.J.toFixed(3)}</bdi></td>
                  <td className="p-1.5 text-end font-mono-tabular"><bdi dir="ltr">{layer.topDepthFt}–{layer.bottomDepthFt}</bdi></td>
                  <td className="p-1.5 text-end font-mono-tabular font-semibold">
                    <bdi dir="ltr">{lr.rate >= 0 ? `+${lr.rate.toFixed(1)}` : lr.rate.toFixed(1)}</bdi>
                  </td>
                  <td className="p-1.5">{lr.direction}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Section 3: PLT Depth Checkpoints */}
      <section className="mb-4">
        <h2 className="text-[11pt] font-bold border-b border-gray-400 pb-1 mb-2">
          {t.reportPltSummary}
        </h2>
        <table className="w-full border-collapse text-[9pt]">
          <thead>
            <tr className="bg-gray-100 border-b border-gray-400">
              <th className="p-1.5 text-start">Checkpoint</th>
              <th className="p-1.5 text-end font-mono-tabular">Depth (ft)</th>
              <th className="p-1.5 text-end font-mono-tabular">Q(z) (STB/d)</th>
              <th className="p-1.5 text-end font-mono-tabular">Spinner (RPS)</th>
              <th className="p-1.5 text-end font-mono-tabular">Density (g/cc)</th>
              <th className="p-1.5 text-end font-mono-tabular">Y_w (%)</th>
            </tr>
          </thead>
          <tbody>
            {checkpoints.map((cp) => {
              const s = samplePltAtDepth(plt, cp.depthFt);
              return (
                <tr key={cp.label} className="border-b border-gray-300">
                  <td className="p-1.5">{cp.label}</td>
                  <td className="p-1.5 text-end font-mono-tabular"><bdi dir="ltr">{cp.depthFt.toFixed(0)}</bdi></td>
                  <td className="p-1.5 text-end font-mono-tabular font-semibold">
                    <bdi dir="ltr">{s.qCumulative >= 0 ? `+${s.qCumulative.toFixed(1)}` : s.qCumulative.toFixed(1)}</bdi>
                  </td>
                  <td className="p-1.5 text-end font-mono-tabular"><bdi dir="ltr">{s.spinnerRps.toFixed(2)}</bdi></td>
                  <td className="p-1.5 text-end font-mono-tabular"><bdi dir="ltr">{s.mixtureDensityGcc.toFixed(2)}</bdi></td>
                  <td className="p-1.5 text-end font-mono-tabular"><bdi dir="ltr">{(s.waterHoldup * 100).toFixed(0)}%</bdi></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Section 4: Governing Equations */}
      <section className="mb-4">
        <h2 className="text-[11pt] font-bold border-b border-gray-400 pb-1 mb-2">
          {t.reportEquations}
        </h2>
        <div className="p-2 border border-gray-300 rounded">
          <MathFormula
            displayMode
            latex={`q_i(P_{wf}) = J_i(p_{si} - P_{wf}), \\quad Q_{\\text{total}}(P_{wf}) = \\sum_i q_i(P_{wf}), \\quad p_{eq} = \\frac{\\sum_i J_i p_{si}}{\\sum_i J_i} = ${ipr.equilibrium.pEq.toFixed(2)}\\ \\text{psia}`}
          />
          <MathFormula
            displayMode
            latex={`WC(P_{wf}) = \\frac{\\max(0, q_w)}{\\max(0, q_o) + \\max(0, q_w)} \\times 100 = ${operating.waterCutPct.toFixed(2)}\\%`}
          />
        </div>
      </section>

      <footer className="text-[8.5pt] text-gray-600 border-t border-gray-300 pt-2">
        {t.reportNote}
      </footer>
    </div>
  );
}
