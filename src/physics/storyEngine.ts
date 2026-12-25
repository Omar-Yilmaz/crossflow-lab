import type {
  CompositeIprResult,
  OperatingPointResult,
  ReservoirLayer,
} from './commingled';
import type { Locale } from '../i18n/translations';

export type SpotlightTarget = 'none' | 'wellbore' | 'ipr' | 'watercut' | 'regression';

export interface StoryChapter {
  id: string;
  index: number;
  titleEn: string;
  titleAr: string;
  whatEn: string;
  whatAr: string;
  whyEn: string;
  whyAr: string;
  watchForEn: string;
  watchForAr: string;
  targetPwf: number;
  targetToolDepthFt: number;
  targetTab: 'diagnostics' | 'regression';
  spotlight: SpotlightTarget;
  durationMs: number;
}

export interface LiveNarrative {
  headline: string;
  whatHappens: string;
  whyItHappens: string;
  takeaway: string;
  severity: 'normal' | 'warning' | 'crimson' | 'info';
}

/**
 * Generates a 5-chapter dynamic Auto-Play walkthrough adapted to ANY 2-or-3-layer well
 * (handles both upper-oil > lower-water AND CW7 lower-water > upper-oil automatically).
 */
export function buildStoryChapters(
  layers: ReservoirLayer[],
  ipr: CompositeIprResult
): StoryChapter[] {
  const { equilibrium } = ipr;
  const sortedByDepth = [...layers].sort((a, b) => a.topDepthFt - b.topDepthFt);
  const sortedByPs = [...layers].sort((a, b) => b.ps - a.ps);
  const strongest = sortedByPs[0];
  const weakest = sortedByPs[sortedByPs.length - 1];

  const aboveTopDepth = Math.max(0, sortedByDepth[0].topDepthFt - 60);
  const interZoneDepth =
    sortedByDepth.length >= 2
      ? Math.round((sortedByDepth[0].bottomDepthFt + sortedByDepth[1].topDepthFt) / 2)
      : Math.round((sortedByDepth[0].topDepthFt + sortedByDepth[0].bottomDepthFt) / 2);

  const normalPwf = Math.max(100, Math.round(equilibrium.minPs * 0.42));
  const pivotPwf = Math.round(equilibrium.minPs);
  const crossflowMidPwf = Math.round((equilibrium.minPs + equilibrium.pEq) / 2);
  const shutInPwf = Math.round(equilibrium.pEq * 10) / 10;

  const isWaterStronger = strongest.phase === 'water' && weakest.phase === 'oil';
  const flowDirEn =
    strongest.topDepthFt > weakest.topDepthFt ? 'UPWARD' : 'DOWNWARD';
  const flowDirAr =
    strongest.topDepthFt > weakest.topDepthFt ? 'صعوداً' : 'هبوطاً';

  return [
    {
      id: 'normal-production',
      index: 0,
      titleEn: '1. Normal Production (Wide-Open Choke)',
      titleAr: '1. الإنتاج الطبيعي (فتح الصمام السطحي)',
      whatEn: `Wellbore pressure drops to ${normalPwf} psia — LOWER than every reservoir layer.`,
      whatAr: `ينخفض ضغط البئر إلى ${normalPwf} psia — وهو أقل من ضغط جميع الطبقات المكمنية.`,
      whyEn: `Fluid always flows from HIGH pressure to LOW pressure. Since every layer has p_s > P_wf, all ${layers.length} zones push fluid INTO the pipe and UP to surface.`,
      whyAr: `المائع يتحرك دائماً من الضغط العالي إلى الضغط المنخفض. وبما أن ضغط كل طبقة أعلى من ضغط البئر، تدفع جميع الطبقات المائع داخل البئر صعوداً نحو السطح.`,
      watchForEn: `Watch the Wellbore: all arrows point INWARD (PRODUCING) and the PLT spinner spins positive (+UP) above the perforations.`,
      watchForAr: `راقب مقطع البئر: جميع الطبقات في حالة إنتاج، ومروحة مجس PLT تدور باتجاه صاعد موجب (+UP).`,
      targetPwf: normalPwf,
      targetToolDepthFt: aboveTopDepth,
      targetTab: 'diagnostics',
      spotlight: 'wellbore',
      durationMs: 7500,
    },
    {
      id: 'pivot-point',
      index: 1,
      titleEn: `2. The Pivot Pressure (P_wf = ${pivotPwf} psia)`,
      titleAr: `2. نقطة التحول الحرجة (P_wf = ${pivotPwf} psia)`,
      whatEn: `Choking the well raises P_wf right onto the weakest layer's static pressure (${weakest.nameEn}, p_s = ${weakest.ps} psia).`,
      whatAr: `تضييق الخانق يرفع ضغط البئر ليطابق الضغط الساكن لأضعف طبقة (${weakest.nameAr} عند ${weakest.ps} psia).`,
      whyEn: isWaterStronger
        ? `At this exact pressure, the Oil zone's drawdown hits zero (q_o = 0), so Water Cut spikes to 100%! Lowering P_wf below this is the ONLY way oil enters the well.`
        : `At this exact pressure, the Water zone stops producing (q_w = 0, WC = 0%) AND no oil is lost into it yet! On the IPR chart, the dashed No-Crossflow line forms a sharp kink here.`,
      whyAr: isWaterStronger
        ? `عند هذا الضغط تحديداً يتوقف تدفق النفط تماماً (q_o = 0) وتصل نسبة الماء إلى 100%! خفض ضغط البئر دون هذه القيمة هو السبيل الوحيد لإنتاج النفط.`
        : `عند هذا الضغط يتوقف إنتاج الماء تماماً (نسبة الماء 0%) ودون أي فقدان للنفط! لاحظ الانكسار الحاد على المنحنى المعزول في مخطط IPR.`,
      watchForEn: `Look at the Water Cut & IPR charts: the operating dot sits directly on the open-circle kink at p_s = ${pivotPwf} psia.`,
      watchForAr: `انظر إلى مخططي IPR ونسبة الماء: نقطة التشغيل تقف مباشرة على دائرة الانكسار عند ${pivotPwf} psia.`,
      targetPwf: pivotPwf,
      targetToolDepthFt: aboveTopDepth,
      targetTab: 'diagnostics',
      spotlight: 'watercut',
      durationMs: 8000,
    },
    {
      id: 'active-crossflow',
      index: 2,
      titleEn: '3. Crossflow Starts (Thief Zone Steals Fluid)',
      titleAr: '3. بداية التدفق المتقاطع (الطبقة السارقة)',
      whatEn: `P_wf (${crossflowMidPwf} psia) is now BETWEEN the layer pressures: lower than ${strongest.nameEn} (${strongest.ps}), but HIGHER than ${weakest.nameEn} (${weakest.ps}).`,
      whatAr: `ضغط البئر (${crossflowMidPwf} psia) الآن محصور بين ضغطي الطبقتين: أقل من ${strongest.nameAr} (${strongest.ps}) ولكنه أعلى من ${weakest.nameAr} (${weakest.ps}).`,
      whyEn: `Because the pipe pressure exceeds ${weakest.nameEn}'s pressure, fluid pushed out by ${strongest.nameEn} splits — part of it is forced BACKWARD into ${weakest.nameEn} ("thief zone")!`,
      whyAr: `لأن ضغط الأنبوب أصبح أعلى من ضغط ${weakest.nameAr}، ينقسم المائع القادم من الطبقة القوية ويُحقن جزء منه عكسياً داخل الطبقة الضعيفة (الطبقة السارقة)!`,
      watchForEn: `See the Crimson hatched wedge on the IPR chart — that exact width is the barrels/day lost downhole before ever reaching the wellhead.`,
      watchForAr: `لاحظ المنطقة القرمزية المخططة في مخطط IPR — عرضها يمثل بالضبط عدد البراميل الضائعة في باطن البئر قبل وصولها للسطح.`,
      targetPwf: crossflowMidPwf,
      targetToolDepthFt: interZoneDepth,
      targetTab: 'diagnostics',
      spotlight: 'ipr',
      durationMs: 8500,
    },
    {
      id: 'shut-in-equilibrium',
      index: 3,
      titleEn: `4. The Shut-In Illusion (P_eq = ${shutInPwf} psia)`,
      titleAr: `4. وهم الغلق السطحي (ضغط التوازن P_eq = ${shutInPwf} psia)`,
      whatEn: `Close the surface valve completely! Surface Q_total = 0 STB/d — yet ${equilibrium.qCrossflowAtEq.toFixed(1)} STB/d keeps flowing ${flowDirEn} inside the casing.`,
      whatAr: `أغلق صمام السطح تماماً! العداد السطحي يقرأ صفراً (Q_total = 0)، لكن ${equilibrium.qCrossflowAtEq.toFixed(1)} برميل/يوم يستمر بالتدفق ${flowDirAr} داخل البطانة.`,
      whyEn: `With the wellhead shut in, wellbore pressure settles at the PI-weighted balance P_eq = Σ(J·p_s)/ΣJ. Every barrel leaving ${strongest.nameEn} injects straight into ${weakest.nameEn} (${flowDirEn}).`,
      whyAr: `عند غلق رأس البئر يستقر الضغط عند المتوسط الموزون بدليل الإنتاجية P_eq. كل برميل يخرج من ${strongest.nameAr} يُحقن مباشرة داخل ${weakest.nameAr}.`,
      watchForEn: `Notice the PLT tool moved BETWEEN the two perforations: above the top zone Q = 0, but between the zones the PLT spinner rotates! That is how PLT catches hidden crossflow.`,
      watchForAr: `لاحظ موقع أداة PLT بين التثقيبين: فوق الطبقة العليا التدفق = 0، لكن بين الطبقتين تدور مروحة PLT بقوة! هكذا يكشف مهندس الإنتاج التدفق المتقاطع المخفي.`,
      targetPwf: shutInPwf,
      targetToolDepthFt: interZoneDepth,
      targetTab: 'diagnostics',
      spotlight: 'wellbore',
      durationMs: 9000,
    },
    {
      id: 'regression-method',
      index: 4,
      titleEn: '5. How Engineers Solve It (Multi-Rate Well Test)',
      titleAr: '5. كيف يحسبها المهندس؟ (اختبار المعدلات المتعددة)',
      whatEn: `Before running an expensive PLT, engineers run 3–5 surface choke tests (P_wf, Q_total, WC%) and separate them into q_o and q_w.`,
      whatAr: `قبل إنزال مجس PLT المكلف، يُجري المهندس 3–5 اختبارات سطحية (P_wf, Q_total, WC%) ويفصلها إلى معدل نفط q_o ومعدل ماء q_w.`,
      whyEn: `Fitting a straight line to each phase reveals hidden layer secrets: Slope = −J (productivity) and P-intercept = p_s (static pressure). From those 4 numbers, P_eq and shut-in crossflow follow directly!`,
      whyAr: `رسم خط الانحدار لكل طور يكشف أسرار الطبقتين: الميل = −J (دليل الإنتاجية) والتقاطع = p_s (الضغط الساكن)، ومنها نشتق ضغط التوازن والتدفق المتقاطع مباشرة.`,
      watchForEn: `Review the live table, scatter fit, and KaTeX step-by-step equations below — or edit any test row to solve your own classwork problem.`,
      watchForAr: `تصفح الجدول الحي ومخطط الانحدار والمعادلات خطوة بخطوة أدناه — ويمكنك تعديل أي صف لحل واجبك الدراسي فوراً.`,
      targetPwf: shutInPwf,
      targetToolDepthFt: interZoneDepth,
      targetTab: 'regression',
      spotlight: 'regression',
      durationMs: 9000,
    },
  ];
}

/**
 * Generates plain-language, real-time "What is happening & Why" explanation
 * for ANY manual P_wf position the student drags to.
 */
export function explainCurrentState(
  layers: ReservoirLayer[],
  operating: OperatingPointResult,
  pEq: number,
  locale: Locale
): LiveNarrative {
  const producing = operating.layers.filter((l) => l.direction === 'producing');
  const injecting = operating.layers.filter((l) => l.direction === 'injecting');
  const pwfStr = `${operating.pwf.toFixed(1)} psia`;
  const qTotStr = `${Math.abs(operating.qTotal) < 0.5 ? '0' : operating.qTotal.toFixed(0)} STB/d`;
  const cfStr = `${operating.internalCrossflowRate.toFixed(1)} STB/d`;

  if (operating.status === 'SHUT_IN_EQUILIBRIUM') {
    const src = producing.map((l) => (locale === 'ar' ? l.nameAr : l.nameEn)).join(' + ');
    const dst = injecting.map((l) => (locale === 'ar' ? l.nameAr : l.nameEn)).join(' + ');
    return locale === 'ar'
      ? {
          headline: `البئر مغلق سطحياً (Q = 0) — لكن يوجد تدفق متقاطع داخلي بقيمة ${cfStr}!`,
          whatHappens: `ضغط قاع البئر يساوي ضغط التوازن (${pwfStr})، لذا لا يصل أي سائل إلى السطح.`,
          whyItHappens: `لأن ضغط ${src} أعلى من ${pwfStr} بينما ضغط ${dst} أقل منه، يخرج السائل من الطبقة القوية ويُحقن بالكامل داخل الطبقة الضعيفة عبر البطانة.`,
          takeaway: `فوق أعلى تثقيب يقرأ مجس PLT صفراً، لكن بين الطبقتين تدور مروحة PLT كاشفةً التبادل الداخلي.`,
          severity: 'crimson',
        }
      : {
          headline: `Surface Shut-In Illusion (Q = 0) — ${cfStr} Crossflowing Silently Downhole!`,
          whatHappens: `Wellbore pressure sits at exact equilibrium (${pwfStr}), so zero fluid exits the wellhead.`,
          whyItHappens: `${src} has pressure ABOVE ${pwfStr} while ${dst} sits BELOW ${pwfStr}. Every barrel produced by the strong zone is swallowed straight into the weak zone inside the casing.`,
          takeaway: `Drag the PLT tool between the perforations to watch the spinner catch this hidden underground river.`,
          severity: 'crimson',
        };
  }

  if (operating.status === 'CROSSFLOW_ACTIVE') {
    const src = producing.map((l) => (locale === 'ar' ? l.nameAr : l.nameEn)).join(' + ');
    const dst = injecting.map((l) => (locale === 'ar' ? l.nameAr : l.nameEn)).join(' + ');
    return locale === 'ar'
      ? {
          headline: `تدفق متقاطع نشط — الطبقة الضعيفة تسرق ${cfStr} داخل البئر`,
          whatHappens: `الإنتاج السطحي الصافي هو ${qTotStr} فقط، لأن ${cfStr} يُفقد داخلياً نحو ${dst}.`,
          whyItHappens: `ضغط البئر (${pwfStr}) أقل من ${src} (فتنتج)، لكنه أعلى من ${dst} (فتتحول إلى طبقة سارقة تمتص المائع عكسياً).`,
          takeaway: `لإيقاف هذا الفقدان تماماً، اخفض P_wf إلى ما دون أدنى ضغط ساكن (${Math.min(...layers.map((l) => l.ps)).toFixed(0)} psia).`,
          severity: 'crimson',
        }
      : {
          headline: `Active Crossflow — Thief Zone Stealing ${cfStr} Inside the Wellbore`,
          whatHappens: `Net surface output is ${qTotStr}, while ${cfStr} diverts backward into ${dst} before reaching surface.`,
          whyItHappens: `Current P_wf (${pwfStr}) sits BELOW ${src} (so it produces), yet ABOVE ${dst} (forcing fluid in reverse into the lower-pressure rock).`,
          takeaway: `Lower P_wf below the weakest static pressure (${Math.min(...layers.map((l) => l.ps)).toFixed(0)} psia) to stop crossflow — or raise it to P_eq (${pEq.toFixed(0)} psia) to see shut-in crossflow.`,
          severity: 'crimson',
        };
  }

  if (operating.status === 'SURFACE_INJECTION') {
    return locale === 'ar'
      ? {
          headline: `حالة حقن سطحي — ضغط البئر أعلى من جميع الطبقات`,
          whatHappens: `يُحقن ${Math.abs(operating.qTotal).toFixed(0)} برميل/يوم من السطح نحو جميع الطبقات المكمنية.`,
          whyItHappens: `لأن P_wf (${pwfStr}) يتجاوز أعلى ضغط ساكن (${Math.max(...layers.map((l) => l.ps)).toFixed(0)} psia)، ينعكس الجريان إلى داخل الصخر في كل الطبقات.`,
          takeaway: `اخفض P_wf تحت أعلى ضغط ساكن لرؤية التدفق المتقاطع أو الإنتاج الطبيعي.`,
          severity: 'info',
        }
      : {
          headline: `Surface Bullhead Injection — Wellbore Pressure Exceeds All Zones`,
          whatHappens: `${Math.abs(operating.qTotal).toFixed(0)} STB/d is being pushed downward from surface into every reservoir layer.`,
          whyItHappens: `Because P_wf (${pwfStr}) is higher than the strongest zone (${Math.max(...layers.map((l) => l.ps)).toFixed(0)} psia), fluid cannot enter the pipe from any layer.`,
          takeaway: `Slide P_wf below ${Math.max(...layers.map((l) => l.ps)).toFixed(0)} psia to enter the crossflow window or normal production.`,
          severity: 'info',
        };
  }

  // NORMAL_PRODUCTION
  return locale === 'ar'
    ? {
        headline: `إنتاج طبيعي سليم — جميع الطبقات تدفع المائع نحو السطح (${qTotStr})`,
        whatHappens: `تنتج الطبقات المشتركة معاً دون أي تدفق متقاطع داخلي، بنسبة ماء سطحية ${operating.waterCutPct.toFixed(1)}%.`,
        whyItHappens: `لأن ضغط قاع البئر (${pwfStr}) أقل من الضغط الساكن لكل طبقة، يكون فرق الضغط موجباً (p_s > P_wf) في جميع النطاقات.`,
        takeaway: `جرّب رفع P_wf تدريجياً لتجاوز أدنى ضغط ساكن (${Math.min(...layers.map((l) => l.ps)).toFixed(0)} psia) وشاهد لحظة بدء التدفق المتقاطع!`,
        severity: 'normal',
      }
    : {
        headline: `Normal Commingled Production — All Zones Flowing to Surface (${qTotStr})`,
        whatHappens: `Every perforated layer is producing cleanly into the wellbore with zero internal crossflow (Surface Water Cut: ${operating.waterCutPct.toFixed(1)}%).`,
        whyItHappens: `Because P_wf (${pwfStr}) is lower than every layer's static pressure (p_s > P_wf everywhere), pressure pushes fluid inward from all zones.`,
        takeaway: `Slide P_wf above ${Math.min(...layers.map((l) => l.ps)).toFixed(0)} psia (or press Auto-Play) to watch the weaker layer flip into a thief zone.`,
        severity: 'normal',
      };
}
