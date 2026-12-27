// TrendPulse AI Advisor Engine (100% Client-Side Real Data Analysis)
// Automatically inspects ANY uploaded CSV/Excel/Manual dataset to report:
//   1. "What is happening & Where" (Diagnostic Findings)
//   2. "What is needed & Where" (Prioritized Needs & Action Matrix)
//   3. Interactive Bilingual (Hindi / Hinglish / English) Q&A Copilot answering
//      live questions directly from the dataset's real computed metrics.

import { formatCompact, formatFull, formatFullDate, formatPct, prettyLabel } from './format.js';

export function buildAIReport({ dataset, analysis, pnl, currency = '' }) {
  if (!analysis || !pnl) return null;

  const fileName = dataset?.name || 'Your Dataset';
  const metricLabel = prettyLabel(analysis.metricCol);
  const k = pnl.kpis;
  const ak = analysis.kpis;
  const bestM = k.bestMonth;
  const worstM = k.worstMonth;
  const topWinCat = pnl.profitCategories?.[0] || pnl.categories?.[0] || null;
  const weakCat =
    pnl.lossCategories?.[0] ||
    (pnl.categories?.length ? pnl.categories[pnl.categories.length - 1] : null);
  const fastestSeg = [...(analysis.segmentStats || [])].sort((a, b) => b.growthPct - a.growthPct)[0] || null;
  const slowestSeg = [...(analysis.segmentStats || [])].sort((a, b) => a.growthPct - b.growthPct)[0] || null;
  const topCorr = analysis.correlations?.[0] || null;

  // 1. "कहाँ क्या हो रहा है" — Diagnostic Findings (live from data!)
  const happenings = [];

  // Finding A: Profit Engine
  happenings.push({
    id: 'profit-engine',
    tone: 'positive',
    where: bestM.label + (bestM.topWinner ? ` • ${bestM.topWinner.name}` : ''),
    tagHi: 'सबसे तेज़ ग्रोथ / Profit',
    tagEn: 'Top Growth / Profit',
    titleHi: `${bestM.label} में +${formatCompact(bestM.net, currency)} का सबसे बड़ा Profit दर्ज हुआ`,
    titleEn: `${bestM.label} delivered the strongest profit at +${formatCompact(bestM.net, currency)}`,
    detailHi: `${bestM.topWinner ? `मुख्य योगदान ${bestM.topWinner.name} से आया। ` : ''}कुल ${k.totalMonths} महीनों में से ${k.profitMonthsCount} महीने फायदे में रहे (Margin ${formatPct(k.overallMarginPct)})।`,
    detailEn: `${bestM.topWinner ? `Driven primarily by ${bestM.topWinner.name}. ` : ''}${k.profitMonthsCount} of ${k.totalMonths} months finished profitable (${formatPct(k.overallMarginPct)} margin).`,
    value: `+${formatCompact(bestM.net, currency)}`,
  });

  // Finding B: Loss / Dip Hotspot
  if (worstM.net < 0) {
    happenings.push({
      id: 'loss-hotspot',
      tone: 'critical',
      where: worstM.label + (worstM.topLoser ? ` • ${worstM.topLoser.name}` : ''),
      tagHi: 'नुकसान का मुख्य केंद्र',
      tagEn: 'Loss Hotspot',
      titleHi: `${worstM.label} में ${formatCompact(worstM.net, currency)} का भारी नुकसान हुआ`,
      titleEn: `${worstM.label} suffered the heaviest loss at ${formatCompact(worstM.net, currency)}`,
      detailHi: `${worstM.topLoser ? `${worstM.topLoser.name} इस गिरावट का सबसे बड़ा कारण रहा (${formatCompact(worstM.topLoser.profit, currency)})। ` : ''}कुल ${k.lossMonthsCount} महीने Loss में रहे, जिससे ${formatCompact(k.totalLossSum, currency)} का मुनाफा कम हुआ।`,
      detailEn: `${worstM.topLoser ? `${worstM.topLoser.name} caused the biggest drag (${formatCompact(worstM.topLoser.profit, currency)}). ` : ''}${k.lossMonthsCount} loss month(s) erased ${formatCompact(k.totalLossSum, currency)}.`,
      value: formatCompact(worstM.net, currency),
    });
  } else {
    happenings.push({
      id: 'soft-month',
      tone: 'warning',
      where: worstM.label,
      tagHi: 'धीमी रफ़्तार वाला महीना',
      tagEn: 'Softest Month',
      titleHi: `सभी महीने Profit में रहे, पर ${worstM.label} सबसे धीमा रहा (${formatCompact(worstM.net, currency)})`,
      titleEn: `All months stayed profitable, with ${worstM.label} as the softest (${formatCompact(worstM.net, currency)})`,
      detailHi: `अपने बेस्ट महीने (${bestM.shortLabel}) के मुकाबले यहाँ गति कम रही — यही सबसे आसान सुधार का मौका है।`,
      detailEn: `Trailed behind peak month ${bestM.shortLabel} — prime candidate for optimization.`,
      value: formatCompact(worstM.net, currency),
    });
  }

  // Finding C: Fastest Rising Segment
  if (fastestSeg) {
    happenings.push({
      id: 'rising-segment',
      tone: fastestSeg.growthPct >= 0 ? 'positive' : 'warning',
      where: fastestSeg.name,
      tagHi: 'तेज़ी से बढ़ता सेगमेंट',
      tagEn: 'Fastest Rising Segment',
      titleHi: `${fastestSeg.name} सबसे तेज़ी से बढ़ रहा है (${formatPct(fastestSeg.growthPct)})`,
      titleEn: `${fastestSeg.name} is accelerating fastest at ${formatPct(fastestSeg.growthPct)}`,
      detailHi: `यह अकेला कुल वॉल्यूम का ${fastestSeg.sharePct}% हिस्सा संभाल रहा है।`,
      detailEn: `Contributes ${fastestSeg.sharePct}% of total volume across the dataset.`,
      value: formatPct(fastestSeg.growthPct),
    });
  }

  // Finding D: Risk / Volatility / Correlation
  if (topCorr) {
    happenings.push({
      id: 'correlation-signal',
      tone: 'info',
      where: `${topCorr.label} ↔ ${metricLabel}`,
      tagHi: 'AI पैटर्न खोज',
      tagEn: 'AI Pattern Link',
      titleHi: `${topCorr.label} का ${metricLabel} पर ${topCorr.strength} असर दिख रहा है (r = ${topCorr.r})`,
      titleEn: `${topCorr.label} shows a ${topCorr.strength.toLowerCase()} ${topCorr.direction} link with ${metricLabel} (r = ${topCorr.r})`,
      detailHi:
        topCorr.r >= 0
          ? `जब ${topCorr.label} बढ़ता है, तो ${metricLabel} भी उसी दिशा में तेज़ी से बढ़ता है।`
          : `जब ${topCorr.label} बढ़ता है, तो ${metricLabel} नीचे गिरने लगता है — इस पर कंट्रोल ज़रूरी है।`,
      detailEn:
        topCorr.r >= 0
          ? `Increases in ${topCorr.label} move closely alongside rises in ${metricLabel}.`
          : `Rising ${topCorr.label} pushes ${metricLabel} downward — watch this lever closely.`,
      value: `r = ${topCorr.r}`,
    });
  }

  // Finding E: Volatility Check
  happenings.push({
    id: 'stability-check',
    tone: ak.volatilityPct > 28 ? 'warning' : 'info',
    where: `${analysis.series.length} Periods`,
    tagHi: 'स्थिरता / रिस्क जांच',
    tagEn: 'Stability Check',
    titleHi:
      ak.volatilityPct > 28
        ? `बिज़नेस में उतार-चढ़ाव ज़्यादा है (Volatility ${ak.volatilityPct.toFixed(1)}%)`
        : `डेटा का ट्रेंड काफ़ी संतुलित है (Volatility ${ak.volatilityPct.toFixed(1)}%)`,
    titleEn:
      ak.volatilityPct > 28
        ? `High performance swings detected (${ak.volatilityPct.toFixed(1)}% volatility)`
        : `Healthy operational stability (${ak.volatilityPct.toFixed(1)}% volatility)`,
    detailHi: `कुल ${ak.peakCount} बड़े Peak और ${ak.dipCount} Dip मिले हैं। अगली अवधि का अनुमान ${formatCompact(ak.nextForecast, currency)} है।`,
    detailEn: `Found ${ak.peakCount} major peaks and ${ak.dipCount} dips. Next-period trend forecasts ${formatCompact(ak.nextForecast, currency)}.`,
    value: `${ak.volatilityPct.toFixed(1)}%`,
  });

  // 2. "कहाँ क्या ज़रूरत है" — Prioritized Needs & Action Matrix
  const needs = [];

  if (worstM.net < 0 || k.lossMonthsCount > 0) {
    needs.push({
      id: 'need-stop-loss',
      priority: 'URGENT',
      priorityHi: 'तुरंत ज़रूरी',
      area: `${worstM.label}${worstM.topLoser ? ` — ${worstM.topLoser.name}` : ''}`,
      categoryHi: 'लॉस रोकथाम (Loss Control)',
      categoryEn: 'Stop Revenue / Cost Leak',
      needHi: `खर्च, रिटर्न और स्टॉकआउट को तुरंत ठीक करने की ज़रूरत है`,
      needEn: `Immediate cost, returns, and stockout audit required`,
      whyHi: `${worstM.label} में ${formatCompact(Math.abs(worstM.net), currency)} का नुकसान हुआ। ${worstM.topLoser ? `सबसे पहले ${worstM.topLoser.name} की जाँच करें।` : ''}`,
      whyEn: `${worstM.label} erased ${formatCompact(Math.abs(worstM.net), currency)}. Start by auditing ${worstM.topLoser?.name || 'the weakest line'}.`,
      actionHi: `अगले 7 दिनों में ${worstM.topLoser?.name || 'नुकसान वाले हिस्से'} पर अनावश्यक विज्ञापन/खर्च 20-30% घटाएं और रिफंड/सप्लाई देरी की जड़ बंद करें।`,
      actionEn: `Trim underperforming spend by 20–30% inside ${worstM.topLoser?.name || 'loss segments'} and resolve supply/return friction within 7 days.`,
      impact: `+${formatCompact(Math.abs(worstM.net) * 0.7, currency)}`,
    });
  }

  if (topWinCat) {
    needs.push({
      id: 'need-scale-winner',
      priority: 'GROWTH',
      priorityHi: 'बढ़ाने का मौका',
      area: `${topWinCat.name} • ${bestM.shortLabel} Playbook`,
      categoryHi: 'स्केलिंग (Scale Winner)',
      categoryEn: 'Scale Profit Engine',
      needHi: `बजट और इन्वेंटरी को ज़्यादा मुनाफे वाली कैटेगरी में बढ़ाने की ज़रूरत है`,
      needEn: `Shift more budget & inventory toward your winning segment`,
      whyHi: `${topWinCat.name} ने अकेले ${formatCompact(topWinCat.profit, currency)} का Profit दिया (Margin ${formatPct(topWinCat.marginPct)})।`,
      whyEn: `${topWinCat.name} delivered ${formatCompact(topWinCat.profit, currency)} net profit at ${formatPct(topWinCat.marginPct)} margin.`,
      actionHi: `${bestM.label} के सफल ऑफ़र/कैंपेन को दोहराएं और ${topWinCat.name} का स्टॉक पहले से रिस्टॉक रखें ताकि पीक के समय बिक्री न छूटे।`,
      actionEn: `Replicate the ${bestM.label} campaign playbook and pre-stock ${topWinCat.name} ahead of upcoming peak cycles.`,
      impact: `+${formatCompact(Math.max(bestM.net * 0.18, k.totalProfitSum * 0.08), currency)}`,
    });
  }

  if (weakCat && (!topWinCat || weakCat.name !== topWinCat.name)) {
    needs.push({
      id: 'need-fix-margin',
      priority: weakCat.profit < 0 ? 'URGENT' : 'HIGH',
      priorityHi: weakCat.profit < 0 ? 'तुरंत ज़रूरी' : 'उच्च प्राथमिकता',
      area: `${weakCat.name}`,
      categoryHi: 'मार्जिन सुधार (Margin Fix)',
      categoryEn: 'Fix Weak Segment Margin',
      needHi: `${weakCat.name} में प्राइसिंग या लागत सुधारने की ज़रूरत है`,
      needEn: `Reprice or streamline operating cost inside ${weakCat.name}`,
      whyHi: `${weakCat.name} का कुल Margin केवल ${formatPct(weakCat.marginPct)} है (${weakCat.lossMonths} Loss महीने)।`,
      whyEn: `${weakCat.name} trails at ${formatPct(weakCat.marginPct)} margin with ${weakCat.lossMonths} loss month(s).`,
      actionHi: `सप्लायर रेट दोबारा तय करें, लो-मार्जिन आइटम्स पर डिस्काउंट रोकें और हाई-वैल्यू बंडल्स लॉन्च करें।`,
      actionEn: `Renegotiate supplier costs, cut heavy discounting on low-margin SKUs, and introduce profitable bundles.`,
      impact: `+${formatCompact(Math.max(Math.abs(weakCat.profit) * 0.45, k.totalRevenue * 0.03), currency)}`,
    });
  }

  if (analysis.schema.health.qualityScore < 95 || analysis.schema.health.missingCells > 0) {
    needs.push({
      id: 'need-data-hygiene',
      priority: 'MEDIUM',
      priorityHi: 'डेटा सुधार',
      area: 'Data Quality & Tracking',
      categoryHi: 'डेटा गुणवत्ता (Data Hygiene)',
      categoryEn: 'Upgrade Data Completeness',
      needHi: `खाली सेल (${analysis.schema.health.missingCells}) और डुप्लीकेट (${analysis.schema.health.duplicates}) साफ करने की ज़रूरत है`,
      needEn: `Clean ${analysis.schema.health.missingCells} missing cells & ${analysis.schema.health.duplicates} duplicate rows`,
      whyHi: `अभी डेटा क्वालिटी स्कोर ${analysis.schema.health.qualityScore}/100 है — साफ़ डेटा से AI अनुमान और सटीक होंगे।`,
      whyEn: `Current quality score is ${analysis.schema.health.qualityScore}/100 — cleaner logs sharpen forecasts.`,
      actionHi: `हर महीने एक तय फॉर्मेट (Date, Category, Revenue, Cost, Profit) में एंट्री करें और खाली वैल्यू भरें।`,
      actionEn: `Standardize monthly exports with Date, Category, Revenue, Cost, and Profit columns.`,
      impact: 'Higher Accuracy',
    });
  } else {
    needs.push({
      id: 'need-alerting',
      priority: 'MEDIUM',
      priorityHi: 'सुरक्षा उपाय',
      area: 'Early-Warning Monitoring',
      categoryHi: 'ऑटो अलर्ट (Risk Shield)',
      categoryEn: 'Prevent Future Dips',
      needHi: `हर हफ्ते -10% से बड़ी गिरावट पर पहले से अलर्ट सेट करने की ज़रूरत है`,
      needEn: `Establish a weekly -10% deviation checkpoint`,
      whyHi: `बिज़नेस में ${ak.dipCount} अचानक गिरावटें (Dips) देखी गईं — जल्दी पकड़ने से नुकसान आधा हो सकता है।`,
      whyEn: `${ak.dipCount} sudden dips occurred — catching drops in week 1 cuts losses dramatically.`,
      actionHi: `TrendPulse पर हर सप्ताह डेटा अपलोड करके Sensitivity को "Balanced" रखें और Heavy Loss कार्ड चेक करें।`,
      actionEn: `Upload weekly snapshots in TrendPulse and review the Heavy Loss detector & Pulse Radar before month-end.`,
      impact: 'Prevent Future Loss',
    });
  }

  // Slowest segment warning if distinct
  if (slowestSeg && slowestSeg.growthPct < 0 && slowestSeg.name !== weakCat?.name) {
    needs.push({
      id: 'need-revive-slow',
      priority: 'HIGH',
      priorityHi: 'उच्च प्राथमिकता',
      area: slowestSeg.name,
      categoryHi: 'ग्रोथ रिकवरी (Revival)',
      categoryEn: 'Revive Declining Segment',
      needHi: `${slowestSeg.name} में गिरावट रोकने और ग्राहकों को वापस लाने की ज़रूरत है`,
      needEn: `Stop downward momentum inside ${slowestSeg.name}`,
      whyHi: `शुरुआती अवधि की तुलना में इसमें ${formatPct(slowestSeg.growthPct)} की गिरावट आई है।`,
      whyEn: `Down ${formatPct(slowestSeg.growthPct)} from the early half of this dataset.`,
      actionHi: `पुराने ग्राहकों के लिए Win-back ऑफर चलाएं और चेक करें कि प्रतिस्पर्धा या कीमत में कहाँ फर्क आया है।`,
      actionEn: `Launch a targeted customer win-back offer and benchmark pricing against competitors.`,
      impact: `Stop ${formatPct(slowestSeg.growthPct)} slide`,
    });
  }

  const urgentCount = needs.filter((n) => n.priority === 'URGENT').length;
  const highCount = needs.filter((n) => n.priority === 'HIGH').length;
  const readinessScore = Math.max(32, Math.min(96, Math.round(ak.pulseScore - urgentCount * 6 + (k.overallMarginPct > 10 ? 6 : 0))));
  const estimatedUpside = Math.max(
    k.totalLossSum * 0.65 + bestM.net * 0.15,
    k.totalRevenue * 0.06
  );

  // Executive AI Summary Paragraph (Hindi & English)
  const executiveSummary = {
    hi: `AI विश्लेषण (${fileName}): कुल ${dataset.rows.length} रिकॉर्ड्स और ${k.totalMonths} महीनों की जांच के बाद, आपका बिज़नेस ${k.netProfit >= 0 ? 'नेट प्रॉफिट' : 'नेट लॉस'} (${k.netProfit >= 0 ? '+' : ''}${formatCompact(k.netProfit, currency)}) में है। सबसे अच्छा काम ${bestM.label} (${bestM.topWinner?.name || 'ओवरऑल'}) में हो रहा है, जबकि ${worstM.net < 0 ? `सबसे ज़्यादा सुधार की ज़रूरत ${worstM.label} (${worstM.topLoser?.name || 'लागत/रिटर्न'}) में है जहाँ ${formatCompact(worstM.net, currency)} का नुकसान हुआ।` : `सबसे धीमे महीने ${worstM.label} को बेहतर करने की ज़रूरत है।`} नीचे दिए ${needs.length} AI कदमों से अनुमानित +${formatCompact(estimatedUpside, currency)} तक की रिकवरी/बढ़त संभव है।`,
    en: `AI Analysis (${fileName}): After scanning ${dataset.rows.length} rows across ${k.totalMonths} months, your business sits at ${k.netProfit >= 0 ? '+' : ''}${formatCompact(k.netProfit, currency)} net P&L. Momentum is strongest in ${bestM.label}${bestM.topWinner ? ` (${bestM.topWinner.name})` : ''}, while ${worstM.net < 0 ? `urgent intervention is needed in ${worstM.label}${worstM.topLoser ? ` (${worstM.topLoser.name})` : ''}, which lost ${formatCompact(worstM.net, currency)}.` : `the softest month ${worstM.label} holds the easiest upside.`} Acting on the ${needs.length} prioritized AI needs below can unlock an estimated +${formatCompact(estimatedUpside, currency)} lift.`,
  };

  return {
    fileName,
    readinessScore,
    urgentCount,
    highCount,
    estimatedUpside: Math.round(estimatedUpside),
    executiveSummary,
    happenings,
    needs,
    suggestedQuestions: {
      hi: [
        'कहाँ सबसे ज़्यादा Loss हुआ?',
        'कहाँ क्या सुधार की ज़रूरत है?',
        'सबसे ज़्यादा Profit कहाँ से आया?',
        'आगे का Forecast क्या है?',
        'कौन सी Category रिस्क में है?',
        'पूरे डेटा का सारांश बताओ',
      ],
      en: [
        'Where did the heaviest loss happen?',
        'What actions are needed most?',
        'Where is the highest profit coming from?',
        'What is the next-period forecast?',
        'Which category is most at risk?',
        'Give me a full executive summary',
      ],
    },
  };
}

// Instant intelligent bilingual Q&A Copilot responder powered by live dataset calculations
export function answerAIQuestion({ question, dataset, analysis, pnl, aiReport, currency = '', lang = 'hi' }) {
  const q = String(question || '').toLowerCase();
  const k = pnl.kpis;
  const ak = analysis.kpis;
  const bestM = k.bestMonth;
  const worstM = k.worstMonth;
  const topCat = pnl.profitCategories?.[0] || pnl.categories?.[0];
  const weakCat = pnl.lossCategories?.[0] || (pnl.categories?.length ? pnl.categories[pnl.categories.length - 1] : null);
  const topCorr = analysis.correlations?.[0];

  const isHi =
    lang === 'hi' || /kaha|kahan|hua|hai|kya|batao|sabse|zyada|zarur|nuksan|faida|fayda|aage/.test(q);

  // Match Loss / Dip intent
  if (/loss|dip|nuksan|drop|gir|worst|bad|negative|घाटा|नुकसान|लॉस/.test(q)) {
    if (worstM.net < 0) {
      return isHi
        ? `🚨 **Loss रिपोर्ट (${dataset.name}):**\n• सबसे ज़्यादा नुकसान **${worstM.label}** में **${formatFull(worstM.net, currency)}** (Margin ${formatPct(worstM.marginPct)}) हुआ।\n• **मुख्य कारण:** ${worstM.topLoser?.name || 'ओवरऑल खर्च'} (${worstM.topLoser ? formatFull(worstM.topLoser.profit, currency) : ''})।\n• **कुल Loss महीने:** ${k.lossMonthsCount} (${pnl.monthly.filter((m) => m.net < 0).map((m) => m.shortLabel).join(', ')}) — कुल नुकसान ${formatCompact(k.totalLossSum, currency)}।\n• **तुरंत ज़रूरत:** ${worstM.topLoser?.name || 'कमज़ोर सेगमेंट'} के खर्च, रिटर्न और स्टॉकआउट की तुरंत जाँच करें।`
        : `🚨 **Loss Report (${dataset.name}):**\n• Heaviest loss struck in **${worstM.label}** at **${formatFull(worstM.net, currency)}** (${formatPct(worstM.marginPct)} margin).\n• **Main Driver:** ${worstM.topLoser?.name || 'Overall cost'}${worstM.topLoser ? ` (${formatFull(worstM.topLoser.profit, currency)})` : ''}.\n• **Total Loss Months:** ${k.lossMonthsCount} (${pnl.monthly.filter((m) => m.net < 0).map((m) => m.shortLabel).join(', ')}), erasing ${formatCompact(k.totalLossSum, currency)}.\n• **Action Needed:** Cut waste and fix supply/return issues in ${worstM.topLoser?.name || 'affected segments'} immediately.`;
    }
    return isHi
      ? `✅ अच्छी खबर! **${dataset.name}** में कोई भी महीना Negative Loss में नहीं गया। सबसे धीमा महीना **${worstM.label}** (${formatFull(worstM.net, currency)}) रहा।`
      : `✅ Great news! Zero net-loss months were detected in **${dataset.name}**. Your softest month was **${worstM.label}** (${formatFull(worstM.net, currency)}).`;
  }

  // Match Needs / Action / Fix intent
  if (/need|zarur|action|fix|improve|recommend|should|sudhar|kya kare|plan|ज़रूरत|सुधार|उपाय/.test(q)) {
    const topNeeds = aiReport.needs.slice(0, 3);
    const header = isHi
      ? `🛠️ **कहाँ क्या ज़रूरत है (Top ${topNeeds.length} AI Priorities):**\n`
      : `🛠️ **Top ${topNeeds.length} Priority Needs for ${dataset.name}:**\n`;
    const body = topNeeds
      .map((n, i) =>
        isHi
          ? `${i + 1}. **[${n.priorityHi}] ${n.area}** — ${n.needHi}। _उपाय:_ ${n.actionHi} (अनुमानित असर: **${n.impact}**)`
          : `${i + 1}. **[${n.priority}] ${n.area}** — ${n.needEn}. _Action:_ ${n.actionEn} (Est. Impact: **${n.impact}**)`
      )
      .join('\n');
    return header + body;
  }

  // Match Profit / Peak / Winner intent
  if (/profit|peak|win|best|top|high|growth|badh|fayda|faida|मुनाफा|प्रॉफिट|अच्छा/.test(q)) {
    return isHi
      ? `🚀 **Profit & Peak हाइलाइट्स (${dataset.name}):**\n• **सबसे ज़्यादा Profit महीना:** ${bestM.label} → **+${formatFull(bestM.net, currency)}** (Margin ${formatPct(bestM.marginPct)})।\n• **टॉप विनिंग कैटेगरी:** ${topCat?.name || 'Overall'} (${topCat ? `+${formatCompact(topCat.profit, currency)}` : ''})।\n• **कुल Profit महीने:** ${k.profitMonthsCount} / ${k.totalMonths} (कुल मुनाफा +${formatCompact(k.totalProfitSum, currency)})।\n• **सलाह:** ${bestM.label} की रणनीति और ${topCat?.name || 'टॉप सेगमेंट'} के स्टॉक को स्केल करें।`
      : `🚀 **Profit & Peak Highlights (${dataset.name}):**\n• **Best Profit Month:** ${bestM.label} → **+${formatFull(bestM.net, currency)}** (${formatPct(bestM.marginPct)} margin).\n• **Top Category:** ${topCat?.name || 'Overall'}${topCat ? ` (+${formatCompact(topCat.profit, currency)})` : ''}.\n• **Profitable Months:** ${k.profitMonthsCount} of ${k.totalMonths} (+${formatCompact(k.totalProfitSum, currency)} gross positive).\n• **Tip:** Scale the winning campaign mix and inventory in ${topCat?.name || 'your top segment'}.`;
  }

  // Match Forecast / Future intent
  if (/forecast|future|next|predict|aage|agla|bhavishya|भविष्य|अनुमान/.test(q)) {
    return isHi
      ? `🔮 **AI Forecast (${prettyLabel(analysis.metricCol)}):**\n• अगली अवधि का अनुमानित मान: **${formatCompact(ak.nextForecast, currency)}**\n• मौजूदा गति (Momentum): **${formatPct(ak.momentumPct)}** (Trend fit R² = ${(ak.r2 * 100).toFixed(0)}%)\n• **सलाह:** ${ak.momentumPct >= 0 ? 'तेज़ी जारी है — डिमांड के हिसाब से स्टॉक और सपोर्ट बढ़ाएं।' : 'गति धीमी है — नए ऑफ़र और कॉस्ट कंट्रोल पर फोकस करें।'}`
      : `🔮 **AI Forecast (${prettyLabel(analysis.metricCol)}):**\n• Next-period projection: **${formatCompact(ak.nextForecast, currency)}**\n• Current Momentum: **${formatPct(ak.momentumPct)}** (R² trend fit ${(ak.r2 * 100).toFixed(0)}%)\n• **Guidance:** ${ak.momentumPct >= 0 ? 'Momentum is positive — prepare supply & capacity ahead.' : 'Trend is softening — tighten costs and run targeted acquisition.'}`;
  }

  // Match Category / Risk / Segment intent
  if (/category|segment|risk|weak|region|plant|tier|कौन|कैटेगरी|रिस्क/.test(q)) {
    return isHi
      ? `📊 **Category रिस्क और परफॉर्मेंस:**\n• **सबसे मज़बूत:** ${topCat ? `${topCat.name} (+${formatCompact(topCat.profit, currency)}, Margin ${formatPct(topCat.marginPct)})` : 'उपलब्ध नहीं'}\n• **सबसे ज़्यादा रिस्क / कमज़ोर:** ${weakCat ? `${weakCat.name} (${weakCat.profit >= 0 ? '+' : ''}${formatCompact(weakCat.profit, currency)}, ${weakCat.lossMonths} Loss महीने)` : 'उपलब्ध नहीं'}\n${topCorr ? `• **बड़ा संबंध:** ${topCorr.label} और ${prettyLabel(analysis.metricCol)} में **r = ${topCorr.r}** का ${topCorr.strength} संबंध है।` : ''}`
      : `📊 **Segment Risk & Performance:**\n• **Strongest:** ${topCat ? `${topCat.name} (+${formatCompact(topCat.profit, currency)}, ${formatPct(topCat.marginPct)} margin)` : 'N/A'}\n• **Highest Risk / Weakest:** ${weakCat ? `${weakCat.name} (${weakCat.profit >= 0 ? '+' : ''}${formatCompact(weakCat.profit, currency)}, ${weakCat.lossMonths} loss mo)` : 'N/A'}\n${topCorr ? `• **Key Correlation:** ${topCorr.label} ↔ ${prettyLabel(analysis.metricCol)} (r = ${topCorr.r}, ${topCorr.strength}).` : ''}`;
  }

  // Default: Complete Executive Summary
  return isHi ? aiReport.executiveSummary.hi : aiReport.executiveSummary.en;
}
