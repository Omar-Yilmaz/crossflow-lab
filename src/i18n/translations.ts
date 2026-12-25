export type Locale = 'en' | 'ar';

export interface Translations {
  appTitle: string;
  appSubtitle: string;
  institutionLine: string;
  lecturerCredit: string;
  courseMeta: string;
  sampleBadge: string;
  verifiedCw7Badge: string;
  customBadge: string;

  // Top bar actions
  presetLabel: string;
  languageToggle: string;
  nightModeOn: string;
  nightModeOff: string;
  dataShowOn: string;
  dataShowOff: string;
  exportPdf: string;
  exportCsv: string;
  editLayers: string;
  hideLayers: string;

  // Tabs
  tabDiagnostics: string;
  tabRegression: string;

  // Operating status
  statusNormal: string;
  statusCrossflow: string;
  statusShutIn: string;
  statusInjection: string;
  crossflowDetectedAlert: string;
  crossflowSummary: (rate: string) => string;
  shutInSummary: (peq: string, qcf: string) => string;

  // Key metrics
  metricPwf: string;
  metricQTotal: string;
  metricQNoCf: string;
  metricCrossflow: string;
  metricWaterCut: string;
  metricPeq: string;
  metricShutInCf: string;
  unitPsi: string;
  unitStbd: string;
  unitStbdPsi: string;
  unitFt: string;
  unitFtMin: string;
  unitRps: string;
  unitGcc: string;
  unitPct: string;

  // Vernier Slider
  vernierTitle: string;
  vernierSnapHint: string;
  snapPeq: string;
  snapMinPs: string;
  snapMaxPs: string;

  // Wellbore & PLT Stage
  wellboreStageTitle: string;
  wellheadGauge: string;
  pltLogTitle: string;
  pltTrackFlowSpinner: string;
  pltTrackDensityHoldup: string;
  pltAutoScan: string;
  pltStopScan: string;
  pltToolDepth: string;
  pltLocalFlow: string;
  pltSpinnerRps: string;
  pltFluidDensity: string;
  pltWaterHoldup: string;
  pltDirectionUp: string;
  pltDirectionDown: string;
  pltDirectionStatic: string;
  pltDragHint: string;
  phaseOil: string;
  phaseWater: string;
  producingTag: string;
  injectingTag: string;
  staticTag: string;
  casingLabel: string;
  cementLabel: string;

  // Charts
  chartIprTitle: string;
  chartIprSubtitle: string;
  legendTrueCrossflow: string;
  legendNoCrossflow: string;
  legendCrossflowLoss: string;
  legendOperatingPt: string;
  legendPeqMarker: string;
  chartWcTitle: string;
  chartWcSubtitle: string;
  legendOilRate: string;
  legendWaterCut: string;
  legendOptimalWindow: string;
  waterPivotCallout: (pwf: string, qo: string) => string;
  zeroCrossflowCallout: (pwf: string) => string;
  axisFlowRate: string;
  axisPressure: string;
  axisWaterCut: string;
  axisOilRate: string;

  // Layer editor
  layerEditorTitle: string;
  addThirdLayer: string;
  removeLayer: string;
  fieldLayerName: string;
  fieldPhase: string;
  fieldStaticPressure: string;
  fieldPi: string;
  fieldTopDepth: string;
  fieldBottomDepth: string;
  fieldDensity: string;

  // Regression Lab
  regTitle: string;
  regSubtitle: string;
  regModeRates: string;
  regModeTotalWc: string;
  regAddRow: string;
  regRemoveRow: string;
  regApplyToSim: string;
  regAppliedNotice: string;
  regColTest: string;
  regColPwf: string;
  regColQo: string;
  regColQw: string;
  regColQTotal: string;
  regColWc: string;
  regColWaterFit: string;
  regZeroWaterFlag: string;
  regZeroWaterWarning: string;
  regInclude: string;
  regExcluded: string;
  regResultsTitle: string;
  regDerivationTitle: string;
  regChartTitle: string;
  regOilZone: string;
  regWaterZone: string;
  regErrorPrefix: string;
  regResetSample: string;

  // Print Report
  reportTitle: string;
  reportGenerated: string;
  reportLayerTable: string;
  reportOperatingSummary: string;
  reportPltSummary: string;
  reportEquations: string;
  reportNote: string;
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  en: {
    appTitle: 'CrossFlow Lab',
    appSubtitle: 'Commingled Multi-Layer Well & PLT Diagnostics Studio',
    institutionLine: 'University of Kirkuk — College of Engineering — Petroleum Engineering Department',
    lecturerCredit: 'Assist. Prof. Dr. Mohammed Jawad Zeinalabideen',
    courseMeta: 'Production Engineering · 4th Year',
    sampleBadge: 'Sample Field Case',
    verifiedCw7Badge: 'Verified PE17 · CW7',
    customBadge: 'Custom / CW7 Input',

    presetLabel: 'Field Case',
    languageToggle: 'العربية',
    nightModeOn: 'Night',
    nightModeOff: 'Day',
    dataShowOn: 'DataShow Mode',
    dataShowOff: 'Exit DataShow',
    exportPdf: 'Print A4 PDF',
    exportCsv: 'Export CSV',
    editLayers: 'Layer Parameters',
    hideLayers: 'Hide Layers',

    tabDiagnostics: 'IPR & Drawdown Diagnostics',
    tabRegression: 'Multi-Rate Regression Lab',

    statusNormal: 'NORMAL PRODUCTION',
    statusCrossflow: 'CROSSFLOW ACTIVE',
    statusShutIn: 'SHUT-IN EQUILIBRIUM',
    statusInjection: 'SURFACE INJECTION',
    crossflowDetectedAlert: 'CROSSFLOW DETECTED',
    crossflowSummary: (rate) => `Downhole thief-zone injection active: ${rate} lost internally before wellhead.`,
    shutInSummary: (peq, qcf) => `Surface rate = 0 STB/d at P_eq = ${peq}, while ${qcf} crossflows continuously downhole.`,

    metricPwf: 'Flowing BHP (P_wf)',
    metricQTotal: 'Surface Rate (Q_total)',
    metricQNoCf: 'Isolated IPR (Q_noCF)',
    metricCrossflow: 'Internal Crossflow',
    metricWaterCut: 'Surface Water Cut',
    metricPeq: 'Equilibrium (P_eq)',
    metricShutInCf: 'Shut-In Crossflow',
    unitPsi: 'psia',
    unitStbd: 'STB/d',
    unitStbdPsi: 'STB/d/psi',
    unitFt: 'ft',
    unitFtMin: 'ft/min',
    unitRps: 'RPS',
    unitGcc: 'g/cc',
    unitPct: '%',

    vernierTitle: 'Bottomhole Flowing Pressure Vernier Control (P_wf)',
    vernierSnapHint: 'Magnetic detents snap to layer static pressures (p_si) and shut-in equilibrium (P_eq)',
    snapPeq: 'Snap P_eq',
    snapMinPs: 'Snap min(p_s)',
    snapMaxPs: 'Snap max(p_s)',

    wellboreStageTitle: 'Wellbore Cutaway & Virtual PLT Wireline Log',
    wellheadGauge: 'Wellhead Telemetry',
    pltLogTitle: 'Virtual PLT Log',
    pltTrackFlowSpinner: 'Spinner (RPS) & Q(z)',
    pltTrackDensityHoldup: 'Density (g/cc) & Y_w',
    pltAutoScan: 'Auto-Scan PLT',
    pltStopScan: 'Pause Scan',
    pltToolDepth: 'Tool Depth',
    pltLocalFlow: 'Local Q(z)',
    pltSpinnerRps: 'Spinner',
    pltFluidDensity: 'Fluid Density',
    pltWaterHoldup: 'Water Holdup',
    pltDirectionUp: 'UPFLOW',
    pltDirectionDown: 'DOWNFLOW (CROSSFLOW)',
    pltDirectionStatic: 'STATIC',
    pltDragHint: 'Drag PLT tool vertically or run Auto-Scan',
    phaseOil: 'Oil',
    phaseWater: 'Water',
    producingTag: 'PRODUCING',
    injectingTag: 'THIEF INJECTION',
    staticTag: 'STATIC',
    casingLabel: '7" Casing',
    cementLabel: 'Cement',

    chartIprTitle: 'Composite Commingled IPR',
    chartIprSubtitle: 'True Crossflow linear sum vs. No-Crossflow piecewise kinked composite',
    legendTrueCrossflow: 'True Crossflow Composite (Q_total)',
    legendNoCrossflow: 'No-Crossflow Piecewise (kinks at p_si)',
    legendCrossflowLoss: 'Crossflow Loss Gap',
    legendOperatingPt: 'Live Operating Point',
    legendPeqMarker: 'Shut-In Equilibrium P_eq',
    chartWcTitle: 'Water Cut & Drawdown Optimizer',
    chartWcSubtitle: 'Oil rate (q_o) and surface Water Cut (WC%) across bottomhole pressure',
    legendOilRate: 'Oil Rate q_o (STB/d)',
    legendWaterCut: 'Water Cut WC (%)',
    legendOptimalWindow: 'Optimal Drawdown Window',
    waterPivotCallout: (pwf, qo) => `Water-zero pivot at P_wf = ${pwf}: WC = 0%, zero thief loss, q_o = ${qo}.`,
    zeroCrossflowCallout: (pwf) => `Crossflow stops at or below P_wf = ${pwf}.`,
    axisFlowRate: 'Flow Rate, q (STB/d)',
    axisPressure: 'Bottomhole Pressure, P_wf (psia)',
    axisWaterCut: 'Water Cut, WC (%)',
    axisOilRate: 'Oil Rate, q_o (STB/d)',

    layerEditorTitle: 'Commingled Reservoir Layers (2–3 Zones)',
    addThirdLayer: 'Add 3rd Layer',
    removeLayer: 'Remove',
    fieldLayerName: 'Zone Name',
    fieldPhase: 'Fluid Phase',
    fieldStaticPressure: 'Static Pressure p_s (psia)',
    fieldPi: 'PI J (STB/d/psi)',
    fieldTopDepth: 'Top Perf (ft)',
    fieldBottomDepth: 'Bottom Perf (ft)',
    fieldDensity: 'Density (g/cc)',

    regTitle: 'Multi-Rate Well Test Linear Regression Lab',
    regSubtitle: 'Enter 2–6 stabilized multi-rate well test points to solve exact J_o, J_w, p_so, p_sw, R², and shut-in crossflow',
    regModeRates: 'Separated (P_wf, q_o, q_w)',
    regModeTotalWc: 'Total & Cut (P_wf, Q_total, WC%)',
    regAddRow: 'Add Test Row',
    regRemoveRow: 'Delete',
    regApplyToSim: 'Apply Solved Parameters to Wellbore',
    regAppliedNotice: 'Applied to simulator',
    regColTest: 'Test',
    regColPwf: 'P_wf (psia)',
    regColQo: 'q_o (STB/d)',
    regColQw: 'q_w (STB/d)',
    regColQTotal: 'Q_total (STB/d)',
    regColWc: 'WC (%)',
    regColWaterFit: 'Water Fit',
    regZeroWaterFlag: 'Clamped q_w = 0',
    regZeroWaterWarning:
      'High-P_wf rows with surface q_w = 0 are auto-flagged because crossflow injects water downhole (surface separator clamps to zero). Toggle inclusion only if entering signed downhole PLT rates.',
    regInclude: 'Included',
    regExcluded: 'Excluded',
    regResultsTitle: 'Least-Squares Solution & Goodness of Fit',
    regDerivationTitle: 'Step-by-Step Mathematical Derivation',
    regChartTitle: 'Multi-Rate Test Data & OLS Linear IPR Fit',
    regOilZone: 'Oil Zone Fit',
    regWaterZone: 'Water Zone Fit',
    regErrorPrefix: 'Regression constraint error:',
    regResetSample: 'Load Sample Test Table',

    reportTitle: 'Commingled Multi-Layer Well & PLT Engineering Report',
    reportGenerated: 'Generated',
    reportLayerTable: 'Reservoir Layer Properties & Live Rates',
    reportOperatingSummary: 'Operating Point & Shut-In Equilibrium Summary',
    reportPltSummary: 'Virtual PLT Depth Profile Checkpoints',
    reportEquations: 'Governing Commingled Linear PI Equations',
    reportNote: 'Note: Synthetic presets are explicitly labeled Sample Field Case. Verify with field PLT/separator measurements before operational decisions.',
  },
  ar: {
    appTitle: 'مختبر التدفق المتقاطع',
    appSubtitle: 'استوديو تشخيص الآبار متعددة الطبقات المشتركة ومجس الإنتاجية (PLT)',
    institutionLine: 'جامعة كركوك — كلية الهندسة — قسم هندسة النفط',
    lecturerCredit: 'أ.م.د. محمد جواد زين العابدين',
    courseMeta: 'هندسة الإنتاج · المرحلة الرابعة',
    sampleBadge: 'حالة حقلية نموذجية',
    verifiedCw7Badge: 'محاضرة PE17 · CW7 موثّق',
    customBadge: 'إدخال مخصص / CW7',

    presetLabel: 'الحالة الحقلية',
    languageToggle: 'English',
    nightModeOn: 'ليلي',
    nightModeOff: 'نهاري',
    dataShowOn: 'وضع العرض (DataShow)',
    dataShowOff: 'إنهاء وضع العرض',
    exportPdf: 'طباعة تقرير A4',
    exportCsv: 'تصدير CSV',
    editLayers: 'معاملات الطبقات',
    hideLayers: 'إخفاء الطبقات',

    tabDiagnostics: 'تشخيص منحنى الأداء ونسبة الماء',
    tabRegression: 'مختبر الانحدار متعدد المعدلات',

    statusNormal: 'إنتاج طبيعي',
    statusCrossflow: 'تدفق متقاطع نشط',
    statusShutIn: 'توازن عند الغلق',
    statusInjection: 'حقن سطحي',
    crossflowDetectedAlert: 'تم رصد تدفق متقاطع',
    crossflowSummary: (rate) => `حقن داخلي نشط نحو الطبقة السارقة بمعدل ${rate} قبل الوصول إلى رأس البئر.`,
    shutInSummary: (peq, qcf) => `الإنتاج السطحي = 0 برميل/يوم عند ضغط التوازن ${peq}، بينما يستمر تدفق داخلي بمعدل ${qcf}.`,

    metricPwf: 'ضغط قاع البئر الجرياني',
    metricQTotal: 'المعدل السطحي الكلي',
    metricQNoCf: 'المنحنى المعزول',
    metricCrossflow: 'التدفق المتقاطع الداخلي',
    metricWaterCut: 'نسبة الماء السطحية',
    metricPeq: 'ضغط التوازن عند الغلق',
    metricShutInCf: 'التدفق المتقاطع عند الغلق',
    unitPsi: 'رطل/بوصة²',
    unitStbd: 'برميل/يوم',
    unitStbdPsi: 'برميل/يوم/psi',
    unitFt: 'قدم',
    unitFtMin: 'قدم/دقيقة',
    unitRps: 'دورة/ث',
    unitGcc: 'غم/سم³',
    unitPct: '%',

    vernierTitle: 'منزلق الورنية الدقيق لضغط قاع البئر الجرياني (P_wf)',
    vernierSnapHint: 'تثبيت مغناطيسي تلقائي عند الضغوط الساكنة للطبقات وضغط التوازن عند الغلق',
    snapPeq: 'تثبيت عند P_eq',
    snapMinPs: 'أدنى ضغط ساكن',
    snapMaxPs: 'أعلى ضغط ساكن',

    wellboreStageTitle: 'مقطع البئر ومجس الإنتاجية الافتراضي (PLT)',
    wellheadGauge: 'قياسات رأس البئر',
    pltLogTitle: 'سجل مجس الإنتاجية',
    pltTrackFlowSpinner: 'الدوران (RPS) والتدفق Q(z)',
    pltTrackDensityHoldup: 'الكثافة ونسبة الماء',
    pltAutoScan: 'مسح تلقائي للمجس',
    pltStopScan: 'إيقاف المسح',
    pltToolDepth: 'عمق الأداة',
    pltLocalFlow: 'التدفق الموضعي',
    pltSpinnerRps: 'سرعة المروحة',
    pltFluidDensity: 'كثافة المائع',
    pltWaterHoldup: 'نسبة الماء الموضعية',
    pltDirectionUp: 'جريان صاعد',
    pltDirectionDown: 'جريان هابط (متقاطع)',
    pltDirectionStatic: 'ساكن',
    pltDragHint: 'اسحب أداة PLT عمودياً أو شغّل المسح التلقائي',
    phaseOil: 'نفط',
    phaseWater: 'ماء',
    producingTag: 'منتجة',
    injectingTag: 'مستقبِلة (سارقة)',
    staticTag: 'ساكنة',
    casingLabel: 'بطانة 7 بوصة',
    cementLabel: 'إسمنت',

    chartIprTitle: 'منحنى الأداء المركب للطبقات المشتركة (IPR)',
    chartIprSubtitle: 'مقارنة المجموع الخطي للتدفق المتقاطع مع المنحنى المجزأ المعزول عند كل ضغط ساكن',
    legendTrueCrossflow: 'المنحنى الفعلي بالتدفق المتقاطع',
    legendNoCrossflow: 'المنحنى المعزول (انكسار عند كل p_si)',
    legendCrossflowLoss: 'فجوة فقدان التدفق المتقاطع',
    legendOperatingPt: 'نقطة التشغيل الحية',
    legendPeqMarker: 'ضغط التوازن عند الغلق P_eq',
    chartWcTitle: 'نسبة الماء ومحسّن هبوط الضغط',
    chartWcSubtitle: 'تغير معدل النفط ونسبة الماء السطحية عبر ضغط قاع البئر الجرياني',
    legendOilRate: 'معدل النفط (برميل/يوم)',
    legendWaterCut: 'نسبة الماء (%)',
    legendOptimalWindow: 'نافذة السحب المثلى',
    waterPivotCallout: (pwf, qo) => `نقطة صفر الماء عند ${pwf}: نسبة الماء 0% ودون فقدان للطبقة السارقة بمعدل نفط ${qo}.`,
    zeroCrossflowCallout: (pwf) => `يتوقف التدفق المتقاطع تماماً عند ضغط ${pwf} فأقل.`,
    axisFlowRate: 'معدل الجريان q (STB/d)',
    axisPressure: 'ضغط قاع البئر P_wf (psia)',
    axisWaterCut: 'نسبة الماء WC (%)',
    axisOilRate: 'معدل النفط q_o (STB/d)',

    layerEditorTitle: 'معاملات الطبقات المكمنية المشتركة (2–3 طبقات)',
    addThirdLayer: 'إضافة طبقة ثالثة',
    removeLayer: 'حذف',
    fieldLayerName: 'اسم الطبقة',
    fieldPhase: 'طور المائع',
    fieldStaticPressure: 'الضغط الساكن (psia)',
    fieldPi: 'دليل الإنتاجية J',
    fieldTopDepth: 'أعلى تثقيب (قدم)',
    fieldBottomDepth: 'أسفل تثقيب (قدم)',
    fieldDensity: 'الكثافة (غم/سم³)',

    regTitle: 'مختبر الانحدار الخطي لفحص البئر متعدد المعدلات',
    regSubtitle: 'أدخل من 2 إلى 6 نقاط فحص مستقرة لحساب دليل الإنتاجية والضغط الساكن ومعامل التحديد والتدفق المتقاطع',
    regModeRates: 'معدلات مفصولة (P_wf, q_o, q_w)',
    regModeTotalWc: 'كلي ونسبة ماء (P_wf, Q_total, WC%)',
    regAddRow: 'إضافة صف فحص',
    regRemoveRow: 'حذف',
    regApplyToSim: 'تطبيق النتائج على المحاكي',
    regAppliedNotice: 'تم التطبيق على المحاكي',
    regColTest: 'الفحص',
    regColPwf: 'P_wf (psia)',
    regColQo: 'q_o (STB/d)',
    regColQw: 'q_w (STB/d)',
    regColQTotal: 'Q_total (STB/d)',
    regColWc: 'WC (%)',
    regColWaterFit: 'احتساب الماء',
    regZeroWaterFlag: 'قراءة ماء صفرية مقصوصة',
    regZeroWaterWarning:
      'تم استبعاد صفوف q_w = 0 عند الضغوط العالية تلقائياً لأن الفاصل السطحي يقرأ صفراً أثناء حقن الماء داخلياً بالطبقة السارقة. أعد التفعيل فقط عند إدخال قياسات PLT جوفية سالبة.',
    regInclude: 'مشمول',
    regExcluded: 'مستبعد',
    regResultsTitle: 'نتائج الانحدار الخطي وجودة الملاءمة',
    regDerivationTitle: 'الاشتقاق الرياضي خطوة بخطوة',
    regChartTitle: 'بيانات الفحص متعدد المعدلات وخطوط الانحدار',
    regOilZone: 'طبقة النفط',
    regWaterZone: 'طبقة الماء',
    regErrorPrefix: 'خطأ في قيود الانحدار:',
    regResetSample: 'تحميل بيانات فحص نموذجية',

    reportTitle: 'تقرير هندسي — تشخيص الآبار متعددة الطبقات المشتركة ومجس PLT',
    reportGenerated: 'تاريخ التوليد',
    reportLayerTable: 'خصائص الطبقات المكمنية ومعدلات الجريان الحية',
    reportOperatingSummary: 'ملخص نقطة التشغيل وتوازن الغلق',
    reportPltSummary: 'نقاط فحص سجل مجس الإنتاجية (PLT)',
    reportEquations: 'المعادلات الحاكمة للنموذج الخطي للطبقات المشتركة',
    reportNote: 'ملاحظة: جميع الحالات المدمجة هي حالات حقلية نموذجية للتدريس والتحقق؛ يُرجى المطابقة مع قياسات PLT الحقلية قبل القرارات التشغيلية.',
  },
};
