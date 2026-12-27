// Generates a real, data-driven 6-scene YouTube-style Video Storyboard,
// Bilingual Narration Scripts (Hindi & English), SEO YouTube Metadata,
// and an optional real 1280x720 HD .webm video file via Canvas + MediaRecorder.

import { formatCompact, formatPct, prettyLabel } from './format.js';
import { buildFolderReport } from './monthlyFolderEngine.js';

export function buildVideoStoryboard({ dataset, analysis, pnl, currency = '', lang = 'hi', mode = 'story' }) {
  if (!analysis || !pnl) return null;

  const fileName = dataset?.name || 'Company Data';
  const metricLabel = prettyLabel(analysis.metricCol);
  const k = pnl.kpis;
  const best = k.bestMonth;
  const worst = k.worstMonth;
  const topCat = pnl.profitCategories?.[0] || pnl.categories?.[0];
  const badCat = pnl.lossCategories?.[0] || (pnl.categories?.length ? pnl.categories[pnl.categories.length - 1] : null);
  const isNetPos = k.netProfit >= 0;
  const netStr = `${isNetPos ? '+' : ''}${formatCompact(k.netProfit, currency)}`;
  const revStr = formatCompact(k.totalRevenue, currency);
  const costStr = formatCompact(k.totalExpense, currency);
  const bestStr = `+${formatCompact(best.net, currency)}`;
  const worstStr = formatCompact(worst.net, currency);

  // Month-by-Month rich folder data (with Price ↑↓ & exact monthly issues!)
  const folderReport = buildFolderReport(dataset, currency);
  const detailedMonths = folderReport?.months || pnl.monthly;

  // Build Month-by-Month Deep Walkthrough scenes
  if (mode === 'monthly') {
    let runningSec = 0;
    const fmtChap = (sec) =>
      `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

    const monthScenes = [
      {
        id: 'intro',
        durationSec: 6,
        chapterTime: '00:00',
        badge: lang === 'hi' ? 'MONTH-BY-MONTH वीडियो' : 'MONTH-BY-MONTH VIDEO',
        title: lang === 'hi' ? `${fileName}: हर महीने की पूरी कहानी` : `${fileName}: Every Month Explained`,
        subtitle:
          lang === 'hi'
            ? `कुल ${detailedMonths.length} महीनों का प्रॉफिट, लॉस, प्राइस बदलाव और दिक्कतें`
            : `Step-by-step Profit, Loss, Price movement & issues across ${detailedMonths.length} months`,
        accent: 'sky',
        narration:
          lang === 'hi'
            ? `नमस्ते! आज हम "${fileName}" का महीने-दर-महीने पूरा वीडियो देखेंगे। हर एक महीने में कहाँ फायदा हुआ, कहाँ नुकसान हुआ, और प्राइस बढ़ा या घटा — सब आसान भाषा में समझेंगे।`
            : `Welcome! Let's walk through "${fileName}" one month at a time — uncovering exact profit, loss, price movements, and issues in every single month.`,
      },
    ];
    runningSec += 6;

    detailedMonths.forEach((m, idx) => {
      const isProfit = m.net >= 0;
      const isHeavy = m.isHeavyLoss;
      const pDir = m.priceDirection || 'stable';
      const pDelta = m.priceDeltaPct ?? 0;
      const pWordHi = pDir === 'up' ? `बढ़ा (+${pDelta}%)` : pDir === 'down' ? `घटा (${pDelta}%)` : 'स्थिर रहा';
      const pWordEn = pDir === 'up' ? `rose (+${pDelta}%)` : pDir === 'down' ? `fell (${pDelta}%)` : 'stayed flat';
      const issueLineHi = m.issuesHi?.[0] || `प्रदर्शन सामान्य रहा`;
      const issueLineEn = m.issuesEn?.[0] || `Stable month`;
      const valStr = `${isProfit ? '+' : ''}${formatCompact(m.net, currency)}`;

      monthScenes.push({
        id: `month-${m.key}`,
        isMonthScene: true,
        monthKey: m.key,
        monthData: m,
        durationSec: 7,
        chapterTime: fmtChap(runningSec),
        badge: isHeavy
          ? lang === 'hi' ? `महीना ${idx + 1} • भारी LOSS अलर्ट` : `MONTH ${idx + 1} • HEAVY LOSS ALERT`
          : !isProfit
          ? lang === 'hi' ? `महीना ${idx + 1} • LOSS महीना` : `MONTH ${idx + 1} • LOSS MONTH`
          : lang === 'hi' ? `महीना ${idx + 1} • PROFIT महीना` : `MONTH ${idx + 1} • PROFIT MONTH`,
        title: `${m.label}: ${valStr}`,
        subtitle:
          lang === 'hi'
            ? `Price ${pWordHi} • ${issueLineHi}`
            : `Price ${pWordEn} • ${issueLineEn}`,
        accent: isHeavy || !isProfit ? 'rose' : m.severity === 'watch' ? 'amber' : 'emerald',
        narration:
          lang === 'hi'
            ? `${m.label} की बात करें तो नेट ${isProfit ? 'प्रॉफिट' : 'लॉस'} ${valStr} रहा, मार्जिन ${formatPct(m.marginPct)}। इस महीने प्राइस ${pWordHi}। ${issueLineHi}।${m.topWinner && isProfit ? ` टॉप विनर ${m.topWinner.name} रहा।` : ''}${m.topLoser && !isProfit ? ` मुख्य नुकसान ${m.topLoser.name} से हुआ।` : ''}`
            : `In ${m.label}, net ${isProfit ? 'profit' : 'loss'} hit ${valStr} with a ${formatPct(m.marginPct)} margin. Average price ${pWordEn}. ${issueLineEn}.${m.topWinner && isProfit ? ` Top winner: ${m.topWinner.name}.` : ''}${m.topLoser && !isProfit ? ` Biggest drag: ${m.topLoser.name}.` : ''}`,
      });
      runningSec += 7;
    });

    monthScenes.push({
      id: 'action',
      durationSec: 7,
      chapterTime: fmtChap(runningSec),
      badge: lang === 'hi' ? 'निष्कर्ष और अगला कदम' : 'FINAL TAKEAWAY',
      title: lang === 'hi' ? `कुल नतीजा: ${netStr}` : `Final Summary: ${netStr}`,
      subtitle:
        lang === 'hi'
          ? `Best: ${best.label} (${bestStr}) • Worst: ${worst.label} (${worstStr})`
          : `Best: ${best.label} (${bestStr}) • Worst: ${worst.label} (${worstStr})`,
      accent: isNetPos ? 'emerald' : 'rose',
      narration:
        lang === 'hi'
          ? `पूरे ${detailedMonths.length} महीनों का निचोड़: कुल नेट ${isNetPos ? 'प्रॉफिट' : 'लॉस'} ${netStr} रहा। ${best.label} की रणनीति दोहराएं और ${worst.label} जैसी दिक्कत रोकें। TrendPulse के साथ हर महीने डेटा चेक करते रहें!`
          : `Across all ${detailedMonths.length} months, total net ${isNetPos ? 'profit' : 'loss'} came to ${netStr}. Replicate ${best.label} and fix ${worst.label} early with TrendPulse!`,
    });

    const totalDurationSec = monthScenes.reduce((s, sc) => s + sc.durationSec, 0);
    const actionTips =
      lang === 'hi'
        ? [
            `Best महीना ${best.label} (${bestStr}) के ऑफ़र और ${best.topWinner?.name || 'टॉप सेगमेंट'} को दोहराएं।`,
            `Worst महीना ${worst.label} (${worstStr}) की दिक्कत — ${worst.topLoser?.name || 'खर्च/रिटर्न'} को पहले सुधारें।`,
            `जिन महीनों में Price घटा (${folderReport?.priceDownMonths || 0} mo), वहाँ मार्जिन सुरक्षा नियम लागू करें।`,
          ]
        : [
            `Replicate ${best.label} (${bestStr}) winning strategy across peak cycles.`,
            `Fix root issues from ${worst.label} (${worstStr}) inside ${worst.topLoser?.name || 'cost drivers'}.`,
            `Protect margins during the ${folderReport?.priceDownMonths || 0} month(s) where price declined.`,
          ];

    return {
      scenes: monthScenes,
      totalDurationSec,
      actionTips,
      ytTitle:
        lang === 'hi'
          ? `${fileName} Month-by-Month पूरा वीडियो | हर महीने का Profit, Loss और Price ↑↓ | TrendPulse`
          : `${fileName} Month-by-Month Complete Video Walkthrough | Profit, Loss & Price Trends | TrendPulse`,
      ytDescription: [
        `📊 TrendPulse Month-by-Month Video Report for ${fileName}`,
        ``,
        `⏱ MONTHLY CHAPTERS:`,
        ...monthScenes.map((s) => `${s.chapterTime} ${s.title}`),
        ``,
        `#TrendPulse #MonthlyPnL #ProfitAndLoss #PriceTrends`,
      ].join('\n'),
      fullScript: monthScenes
        .map((s, i) => `[Scene ${i + 1} • ${s.chapterTime}] ${s.title}\n${s.narration}`)
        .join('\n\n'),
      relatedYouTubeGuides: [
        {
          title: `Monthly Profit & Loss Analysis Explained Step-by-Step`,
          query: 'monthly profit and loss analysis step by step hindi',
          tag: 'Monthly P&L',
        },
        {
          title: `How to Manage Price Fluctuations & Margin Drops`,
          query: 'how to manage product price drop profit margin business',
          tag: 'Pricing',
        },
        {
          title: `Power BI Monthly Sales & Profit Dashboard Tutorial`,
          query: 'power bi monthly profit loss dashboard tutorial',
          tag: 'Power BI',
        },
      ],
    };
  }

  const scenes = [
    {
      id: 'intro',
      durationSec: 7,
      chapterTime: '00:00',
      badge: lang === 'hi' ? 'TRENDPULSE वीडियो रिपोर्ट' : 'TRENDPULSE VIDEO REPORT',
      title: lang === 'hi' ? `${fileName} — पूरा विश्लेषण` : `${fileName} — Full Data Story`,
      subtitle:
        lang === 'hi'
          ? `${k.totalMonths} महीनों और ${dataset.rows.length} रिकॉर्ड्स का ऑटोमैटिक Profit & Loss वीडियो`
          : `Automated Profit, Loss & Trend breakdown across ${k.totalMonths} months & ${dataset.rows.length} rows`,
      accent: 'sky',
      narration:
        lang === 'hi'
          ? `नमस्ते! TrendPulse में आपका स्वागत है। आज हम आपके डेटा "${fileName}" का पूरा मंथली प्रॉफिट और लॉस वीडियो विश्लेषण देखेंगे — कुल ${k.totalMonths} महीनों और ${dataset.rows.length} रिकॉर्ड्स के आधार पर।`
          : `Welcome to TrendPulse! Here is your automated video breakdown for "${fileName}", analyzing ${k.totalMonths} months and ${dataset.rows.length} records to uncover every peak and every dip.`,
    },
    {
      id: 'overview',
      durationSec: 9,
      chapterTime: '00:07',
      badge: lang === 'hi' ? 'कुल तस्वीर (BIG PICTURE)' : 'BIG PICTURE SCORECARD',
      title:
        lang === 'hi'
          ? `कुल Net P&L: ${netStr}`
          : `Total Net P&L: ${netStr}`,
      subtitle:
        lang === 'hi'
          ? `Revenue ${revStr} • Cost ${costStr} • Margin ${formatPct(k.overallMarginPct)}`
          : `Revenue ${revStr} • Cost ${costStr} • Margin ${formatPct(k.overallMarginPct)}`,
      accent: isNetPos ? 'emerald' : 'rose',
      narration:
        lang === 'hi'
          ? `कुल रेवेन्यू ${revStr} रहा और कुल खर्च ${costStr}। इस हिसाब से आपका नेट ${isNetPos ? 'प्रॉफिट' : 'लॉस'} ${netStr} रहा, और प्रॉफिट मार्जिन ${formatPct(k.overallMarginPct)} है। कुल ${k.totalMonths} में से ${k.profitMonthsCount} महीने फायदे में रहे।`
          : `Your total revenue hit ${revStr} against ${costStr} in cost, leaving a net ${isNetPos ? 'profit' : 'loss'} of ${netStr} at a ${formatPct(k.overallMarginPct)} margin. ${k.profitMonthsCount} out of ${k.totalMonths} months finished profitable.`,
    },
    {
      id: 'profit',
      durationSec: 9,
      chapterTime: '00:16',
      badge: lang === 'hi' ? 'कहाँ PROFIT हो रहा है' : 'WHERE PROFIT HAPPENED',
      title:
        lang === 'hi'
          ? `सबसे बड़ा Profit: ${best.label}`
          : `Peak Profit Month: ${best.label}`,
      subtitle:
        lang === 'hi'
          ? `${bestStr} का शानदार मुनाफ़ा${best.topWinner ? ` • विजेता: ${best.topWinner.name}` : ''}`
          : `${bestStr} net profit${best.topWinner ? ` • Winner: ${best.topWinner.name}` : ''}`,
      accent: 'emerald',
      narration:
        lang === 'hi'
          ? `अब देखते हैं सबसे ज़्यादा कमाई कहाँ से आई। आपका सबसे बेहतरीन महीना ${best.label} रहा, जहाँ ${bestStr} का ज़बरदस्त प्रॉफिट हुआ।${best.topWinner ? ` इसमें सबसे बड़ा योगदान ${best.topWinner.name} का रहा।` : ''}${topCat ? ` पूरे समय में ${topCat.name} आपकी टॉप विनिंग कैटेगरी रही।` : ''}`
          : `Let's spotlight your biggest win! ${best.label} was your strongest month, generating ${bestStr} in profit.${best.topWinner ? ` ${best.topWinner.name} led the surge.` : ''}${topCat ? ` Overall, ${topCat.name} is your top profit-generating category.` : ''}`,
    },
    {
      id: 'loss',
      durationSec: 10,
      chapterTime: '00:25',
      badge: lang === 'hi' ? 'कहाँ बहुत ज़्यादा LOSS हुआ' : 'HEAVIEST LOSS ALERT',
      title:
        worst.net < 0
          ? lang === 'hi'
            ? `सबसे बड़ा Loss: ${worst.label} (${worstStr})`
            : `Heaviest Loss: ${worst.label} (${worstStr})`
          : lang === 'hi'
          ? `सबसे कम मुनाफ़ा: ${worst.label}`
          : `Lowest Performing Month: ${worst.label}`,
      subtitle:
        worst.net < 0
          ? lang === 'hi'
            ? `${k.lossMonthsCount} Loss महीने${worst.topLoser ? ` • मुख्य कारण: ${worst.topLoser.name}` : ''}`
            : `${k.lossMonthsCount} loss month(s)${worst.topLoser ? ` • Main culprit: ${worst.topLoser.name}` : ''}`
          : lang === 'hi'
          ? `कोई भी महीना नेगेटिव लॉस में नहीं गया!`
          : `Zero net-loss months across this entire file!`,
      accent: worst.net < 0 ? 'rose' : 'amber',
      narration:
        worst.net < 0
          ? lang === 'hi'
            ? `ध्यान दें! सबसे ज़्यादा नुकसान ${worst.label} में हुआ, जहाँ ${worstStr} का भारी लॉस दर्ज किया गया।${worst.topLoser ? ` इसका मुख्य कारण ${worst.topLoser.name} रहा।` : ''} कुल ${k.lossMonthsCount} महीने लॉस में गए, जिन्हें रोककर आप बड़ा मुनाफ़ा वापस ला सकते हैं।`
            : `Critical alert! Your heaviest loss struck in ${worst.label} at ${worstStr}.${worst.topLoser ? ` ${worst.topLoser.name} was the main drag.` : ''} Across the file, ${k.lossMonthsCount} month(s) closed in the red, representing your fastest recovery opportunity.`
          : lang === 'hi'
          ? `अच्छी खबर! आपके डेटा में एक भी महीना नेगेटिव लॉस में नहीं गया। सबसे धीमा महीना ${worst.label} रहा (${formatCompact(worst.net, currency)}), जिसे और ऊपर ले जाने का मौका है।`
          : `Great news! Not a single month ended in a net loss. Your softest month was ${worst.label} at ${formatCompact(worst.net, currency)}, offering upside room for optimization.`,
    },
    {
      id: 'monthly',
      durationSec: 11,
      chapterTime: '00:35',
      badge: lang === 'hi' ? 'महीने-दर-महीने चार्ट' : 'MONTHLY P&L TIMELINE',
      title:
        lang === 'hi'
          ? `सभी ${k.totalMonths} महीनों की पूरी कहानी`
          : `All ${k.totalMonths} Months Side-by-Side`,
      subtitle:
        lang === 'hi'
          ? `हरा = Profit (${k.profitMonthsCount}) • लाल = Loss (${k.lossMonthsCount})`
          : `Green = Profit (${k.profitMonthsCount}) • Red = Loss (${k.lossMonthsCount})`,
      accent: 'indigo',
      narration:
        lang === 'hi'
          ? `इस चार्ट में हर महीने का प्रदर्शन आपके सामने है। हरे रंग के बार फायदे वाले महीने दिखाते हैं और लाल बार नुकसान वाले। आप ऊपर-नीचे के पैटर्न से साफ देख सकते हैं कि कब ग्रोथ बढ़ी और कब अचानक गिरावट आई।`
          : `Here is your complete month-by-month timeline. Green bars represent profitable months while red bars expose losses, helping you spot seasonality and sudden dips at a single glance.`,
    },
    {
      id: 'action',
      durationSec: 9,
      chapterTime: '00:46',
      badge: lang === 'hi' ? 'आगे का एक्शन प्लान' : 'ACTION PLAN & OUTRO',
      title:
        lang === 'hi'
          ? `अब क्या करें? 3 स्मार्ट कदम`
          : `Your 3-Step Growth Playbook`,
      subtitle:
        lang === 'hi'
          ? `TrendPulse — Spotting Every Peak, Solving Every Dip.`
          : `TrendPulse — Spotting Every Peak, Solving Every Dip.`,
      accent: 'emerald',
      narration:
        lang === 'hi'
          ? `आखिरी तीन कदम: पहला, ${best.label} की रणनीति को दोहराएं। दूसरा, ${badCat?.name || worst.topLoser?.name || 'कमज़ोर सेगमेंट'} के खर्च और स्टॉक की समीक्षा करें। तीसरा, हर हफ्ते TrendPulse में डेटा अपडेट करके लॉस को पहले ही रोकें। देखने के लिए धन्यवाद!`
          : `Here is your action plan: first, replicate what drove ${best.label}. Second, audit spending and returns inside ${badCat?.name || worst.topLoser?.name || 'your weakest segment'}. Third, keep tracking inside TrendPulse to stop dips early. Thanks for watching!`,
    },
  ];

  const totalDurationSec = scenes.reduce((s, sc) => s + sc.durationSec, 0);

  const actionTips =
    lang === 'hi'
      ? [
          `${best.label} में काम करने वाले कैंपेन और ${best.topWinner?.name || 'टॉप सेगमेंट'} को अगले महीने स्केल करें।`,
          `${worst.label} जैसे नुकसान से बचने के लिए ${worst.topLoser?.name || badCat?.name || 'कमज़ोर कैटेगरी'} के खर्च व रिटर्न की जाँच करें।`,
          `लगातार हर महीने TrendPulse पर डेटा डालकर Monthly P&L और Heavy Loss अलर्ट ट्रैक करें।`,
        ]
      : [
          `Scale the winning mix from ${best.label} and double down on ${best.topWinner?.name || 'your top category'}.`,
          `Fix leakage in ${worst.topLoser?.name || badCat?.name || 'your lagging segment'} to prevent repeats of ${worst.label}.`,
          `Monitor Monthly P&L and ${metricLabel} anomalies regularly inside TrendPulse.`,
        ];

  // YouTube SEO Metadata
  const ytTitle =
    lang === 'hi'
      ? `${fileName} Profit & Loss विश्लेषण | Best ${best.shortLabel} (${bestStr}) vs Worst ${worst.shortLabel} (${worstStr}) | TrendPulse`
      : `${fileName} Monthly Profit & Loss Breakdown | ${best.shortLabel} Peak vs ${worst.shortLabel} Loss | TrendPulse`;

  const ytDescription = [
    lang === 'hi'
      ? `📊 TrendPulse द्वारा ऑटोमैटिक जनरेट किया गया ${fileName} का पूरा Monthly Profit & Loss वीडियो विश्लेषण।`
      : `📊 Auto-generated Monthly Profit & Loss video report for ${fileName} powered by TrendPulse.`,
    ``,
    `⏱ CHAPTERS:`,
    ...scenes.map((s) => `${s.chapterTime} ${s.title}`),
    ``,
    `📈 Key Stats:`,
    `• Net P&L: ${netStr} (Margin: ${formatPct(k.overallMarginPct)})`,
    `• Profit Months: ${k.profitMonthsCount} | Loss Months: ${k.lossMonthsCount}`,
    `• Best Month: ${best.label} (${bestStr})`,
    `• Heaviest Loss: ${worst.label} (${worstStr})`,
    ``,
    `#TrendPulse #BusinessIntelligence #ProfitAndLoss #DataAnalytics #MonthlyReport`,
  ].join('\n');

  const fullScript = scenes
    .map((s, i) => `[Scene ${i + 1} • ${s.chapterTime}] ${s.title}\n${s.narration}`)
    .join('\n\n');

  // Dynamic, real YouTube search tutorial cards tailored to the uploaded dataset!
  const focusTopic = worst.topLoser?.name || badCat?.name || metricLabel;
  const relatedYouTubeGuides = [
    {
      title:
        worst.net < 0
          ? `How to Fix Business Loss & Improve Margin in ${focusTopic}`
          : `How to Scale Profitable Growth in ${topCat?.name || metricLabel}`,
      channel: 'YouTube Learning Search',
      duration: 'Video Guides',
      query:
        worst.net < 0
          ? `how to reduce business loss improve profit margin ${focusTopic}`
          : `how to scale business profit margin ${topCat?.name || 'retail'}`,
      tag: worst.net < 0 ? 'Loss Fix' : 'Scale Up',
    },
    {
      title: `Monthly Profit & Loss (P&L) Statement Explained Simply`,
      channel: 'YouTube Finance Guides',
      duration: 'Explainer',
      query: 'monthly profit and loss statement explained hindi english',
      tag: 'P&L Basics',
    },
    {
      title: `Power BI Sales & Profit Loss Dashboard Tutorial`,
      channel: 'YouTube BI Tutorials',
      duration: 'Dashboard',
      query: 'power bi profit and loss monthly dashboard tutorial',
      tag: 'Power BI',
    },
    {
      title: `How to Turn Data Dips into Business Recovery Strategy`,
      channel: 'YouTube Strategy Talks',
      duration: 'Case Study',
      query: 'business turnaround strategy recover declining sales profit',
      tag: 'Strategy',
    },
  ];

  return {
    scenes,
    totalDurationSec,
    actionTips,
    ytTitle,
    ytDescription,
    fullScript,
    relatedYouTubeGuides,
  };
}

// Renders a real, downloadable 1280x720 HD .webm animated explainer video using Canvas + MediaRecorder
export async function recordStoryboardWebM({
  storyboard,
  pnl,
  currency = '',
  datasetName = 'TrendPulse',
  onProgress,
}) {
  if (typeof window === 'undefined' || !window.MediaRecorder) {
    throw new Error('Your browser does not support in-browser video recording (.webm). Try Chrome or Edge.');
  }

  const width = 1280;
  const height = 720;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const stream = canvas.captureStream(30);
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3_500_000 });
  const chunks = [];

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const donePromise = new Promise((resolve) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: 'video/webm' }));
    };
  });

  recorder.start();

  // Render each scene smoothly (2.6s per scene for fast real-time export = ~15.6s HD video!)
  const exportSceneMs = 2600;
  const fps = 30;
  const framesPerScene = Math.round((exportSceneMs / 1000) * fps);
  const totalFrames = storyboard.scenes.length * framesPerScene;
  let globalFrame = 0;

  const accentHex = {
    emerald: '#10B981',
    rose: '#F43F5E',
    sky: '#38BDF8',
    amber: '#F59E0B',
    indigo: '#6366F1',
  };

  for (let si = 0; si < storyboard.scenes.length; si++) {
    const scene = storyboard.scenes[si];
    const color = accentHex[scene.accent] || '#10B981';

    for (let f = 0; f < framesPerScene; f++) {
      const t = f / Math.max(1, framesPerScene - 1);
      // Dark executive gradient background
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, '#060A13');
      bg.addColorStop(1, '#0F172A');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Soft corner glow
      const glow = ctx.createRadialGradient(width * 0.8, height * 0.2, 20, width * 0.8, height * 0.2, 460);
      glow.addColorStop(0, `${color}33`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // Subtle top bar brand
      ctx.fillStyle = '#94A3B8';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('TRENDPULSE • VIDEO REPORT', 64, 62);
      ctx.fillStyle = color;
      ctx.font = 'bold 18px monospace';
      ctx.fillText(`CHAPTER ${si + 1}/${storyboard.scenes.length}  •  ${scene.chapterTime}`, width - 330, 62);

      // Pill badge
      ctx.fillStyle = `${color}28`;
      roundRect(ctx, 64, 108, 340, 38, 19);
      ctx.fill();
      ctx.strokeStyle = `${color}88`;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(scene.badge, 86, 133);

      // Title
      ctx.globalAlpha = Math.min(1, t * 4);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = 'bold 54px sans-serif';
      wrapText(ctx, scene.title, 64, 215, 1140, 64, 2);

      // Subtitle
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '26px sans-serif';
      wrapText(ctx, scene.subtitle, 64, 300, 1080, 36, 2);
      ctx.globalAlpha = 1;

      // Scene 5 / Overview / Month-by-Month animated Monthly Bar Chart inside canvas!
      if (pnl?.monthly?.length && (scene.id === 'monthly' || scene.id === 'profit' || scene.id === 'loss' || scene.id === 'overview' || scene.isMonthScene)) {
        const chartX = 64;
        const chartY = 385;
        const chartW = width - 128;
        const chartH = 195;
        const zeroY = chartY + chartH * 0.62;
        const maxAbs = Math.max(...pnl.monthly.map((m) => Math.abs(m.net)), 1);

        ctx.strokeStyle = 'rgba(148,163,184,0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(chartX, zeroY);
        ctx.lineTo(chartX + chartW, zeroY);
        ctx.stroke();

        const count = pnl.monthly.length;
        const gap = 14;
        const barW = Math.min(82, (chartW - gap * (count - 1)) / count);
        const revealProgress = Math.min(1, t * 1.45);

        pnl.monthly.forEach((m, idx) => {
          const bx = chartX + idx * (barW + gap);
          const normH = (Math.abs(m.net) / maxAbs) * (chartH * 0.54) * revealProgress;
          const isNeg = m.net < 0;
          const isFocus =
            (scene.isMonthScene && m.key === scene.monthKey) ||
            (scene.id === 'profit' && m.key === pnl.kpis.bestMonth.key) ||
            (scene.id === 'loss' && m.key === pnl.kpis.worstMonth.key) ||
            scene.id === 'monthly' ||
            scene.id === 'overview';
          ctx.fillStyle = isNeg ? (isFocus ? '#F43F5E' : '#F43F5E55') : isFocus ? '#10B981' : '#10B98155';
          const by = isNeg ? zeroY : zeroY - normH;
          roundRect(ctx, bx, by, barW, Math.max(4, normH), 6);
          ctx.fill();

          ctx.fillStyle = '#94A3B8';
          ctx.font = 'bold 14px monospace';
          ctx.fillText(m.shortLabel, bx + 2, chartY + chartH + 22);
        });
      }

      // Subtitle Caption Bar (bottom YouTube CC style)
      ctx.fillStyle = 'rgba(2, 6, 23, 0.84)';
      roundRect(ctx, 64, height - 108, width - 128, 66, 14);
      ctx.fill();
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '20px sans-serif';
      const shortCaption = scene.narration.length > 105 ? `${scene.narration.slice(0, 102)}...` : scene.narration;
      ctx.fillText(shortCaption, 90, height - 68);

      // Progress bar at very bottom
      globalFrame++;
      const totalPct = globalFrame / totalFrames;
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(0, height - 6, width, 6);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(0, height - 6, width * totalPct, 6);

      onProgress?.(Math.round(totalPct * 100));
      // Wait 1 frame (~33ms) so MediaRecorder encodes smoothly
      await new Promise((r) => setTimeout(r, 28));
    }
  }

  recorder.stop();
  const blob = await donePromise;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${datasetName.toLowerCase().replace(/\s+/g, '-')}-trendpulse-explainer.webm`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 2) {
  const words = String(text || '').split(' ');
  let line = '';
  let lineCount = 0;
  for (let i = 0; i < words.length; i++) {
    const testLine = `${line}${words[i]} `;
    if (ctx.measureText(testLine).width > maxWidth && i > 0) {
      ctx.fillText(line.trim(), x, y + lineCount * lineHeight);
      line = `${words[i]} `;
      lineCount++;
      if (lineCount >= maxLines - 1) break;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line.trim(), x, y + lineCount * lineHeight);
}
