import type {
  CompositeIprResult,
  OperatingPointResult,
  PltProfileResult,
  ReservoirLayer,
} from '../physics/commingled';

function csvEscape(val: string | number): string {
  const s = String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportStudioCsv(params: {
  caseLabel: string;
  layers: ReservoirLayer[];
  operating: OperatingPointResult;
  ipr: CompositeIprResult;
  plt: PltProfileResult;
}): void {
  const { caseLabel, layers, operating, ipr, plt } = params;
  const lines: string[] = [];

  lines.push('CrossFlow Lab — Commingled Multi-Layer Well & PLT Diagnostics Studio');
  lines.push('Institution,University of Kirkuk — College of Engineering — Petroleum Engineering Department');
  lines.push('Lecturer,Assist. Prof. Dr. Mohammed Jawad Zeinalabideen (Production Engineering 4th Year)');
  lines.push(`Field Case,${csvEscape(caseLabel)}`);
  lines.push(`Timestamp,${new Date().toISOString()}`);
  lines.push('');

  lines.push('OPERATING SUMMARY');
  lines.push('Metric,Value,Unit');
  lines.push(`Flowing BHP (P_wf),${operating.pwf.toFixed(2)},psia`);
  lines.push(`Surface Rate (Q_total),${operating.qTotal.toFixed(2)},STB/d`);
  lines.push(`No-Crossflow Composite (Q_noCF),${operating.qNoCrossflow.toFixed(2)},STB/d`);
  lines.push(`Internal Crossflow Rate,${operating.internalCrossflowRate.toFixed(2)},STB/d`);
  lines.push(`Surface Water Cut (WC),${operating.waterCutPct.toFixed(2)},%`);
  lines.push(`Shut-In Equilibrium Pressure (P_eq),${ipr.equilibrium.pEq.toFixed(2)},psia`);
  lines.push(`Shut-In Crossflow Rate,${ipr.equilibrium.qCrossflowAtEq.toFixed(2)},STB/d`);
  lines.push(`Operating Status,${operating.status},-`);
  lines.push('');

  lines.push('RESERVOIR LAYERS');
  lines.push('Layer,Phase,p_s (psia),J (STB/d/psi),Top Perf (ft),Bottom Perf (ft),Density (g/cc),Live Rate q_i (STB/d),Direction');
  layers.forEach((layer, idx) => {
    const lr = operating.layers[idx];
    lines.push(
      [
        csvEscape(layer.nameEn),
        layer.phase,
        layer.ps.toFixed(2),
        layer.J.toFixed(4),
        layer.topDepthFt.toFixed(1),
        layer.bottomDepthFt.toFixed(1),
        layer.densityGcc.toFixed(3),
        lr.rate.toFixed(2),
        lr.direction,
      ].join(',')
    );
  });
  lines.push('');

  lines.push('COMPOSITE IPR CURVE');
  lines.push('P_wf (psia),Q_total (STB/d),Q_noCF (STB/d),Crossflow_Loss (STB/d),q_oil (STB/d),q_water (STB/d),Water_Cut (%)');
  for (const pt of ipr.points) {
    lines.push(
      [
        pt.pwf.toFixed(2),
        pt.qTotal.toFixed(2),
        pt.qNoCrossflow.toFixed(2),
        pt.crossflowLoss.toFixed(2),
        pt.qOilSigned.toFixed(2),
        pt.qWaterSigned.toFixed(2),
        pt.waterCutPct.toFixed(2),
      ].join(',')
    );
  }
  lines.push('');

  lines.push('VIRTUAL PLT DEPTH PROFILE');
  lines.push('Depth (ft),Cumulative Flow Q(z) (STB/d),Velocity (ft/min),Spinner (RPS),Density (g/cc),Water Holdup (frac)');
  for (const s of plt.samples) {
    lines.push(
      [
        s.depthFt.toFixed(1),
        s.qCumulative.toFixed(2),
        s.velocityFtMin.toFixed(2),
        s.spinnerRps.toFixed(3),
        s.mixtureDensityGcc.toFixed(3),
        s.waterHoldup.toFixed(4),
      ].join(',')
    );
  }

  // UTF-8 BOM ensures Excel opens Arabic & technical symbols without mojibake
  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = caseLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  link.href = url;
  link.download = `CrossFlowLab_${safeName || 'report'}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
