// Monthly Folder Intelligence Engine
// Computes month-by-month Price Movement (rising/falling/stable),
// exact Monthly Issues ("इस महीने यहाँ दिक्कत है"), Category Breakdown,
// and smart Power BI chart series for any uploaded data folder.

import { toMonthKey, analyzeMonthlyPnL, detectPnLColumns } from './pnlEngine.js';
import { detectSchema } from './analyticsEngine.js';
import { formatCompact, formatPct, prettyLabel } from './format.js';

function toNum(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string') {
    const n = Number(v.replace(/[$,₹€£%\s,]/g, ''));
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

function detectPriceSignal(numericCols = []) {
  const directPriceCol = numericCols.find((c) => /unit[_\s]?price|avg[_\s]?price|price|aov|arpu|mrp|rate/i.test(c) && !/churn|defect|return|tax|discount/i.test(c)) || '';
  const revenueCol = numericCols.find((c) => /revenue|sales|gmv|mrr|turnover|income/i.test(c)) || '';
  const volumeCol = numericCols.find((c) => /orders|units|qty|quantity|active_users|users|volume|count/i.test(c)) || '';
  const returnCol = numericCols.find((c) => /returns|refund|churn|defect|cancel/i.test(c)) || '';
  const costCol = numericCols.find((c) => /total[_\s]?cost|cost|expense|spend|cac|fulfillment/i.test(c)) || '';

  let priceMode = 'avg_value';
  let priceLabel = 'Avg Value';
  if (directPriceCol) {
    priceMode = 'direct';
    priceLabel = prettyLabel(directPriceCol);
  } else if (revenueCol && volumeCol) {
    priceMode = 'derived';
    priceLabel = `Avg Price (${prettyLabel(revenueCol)}/${prettyLabel(volumeCol)})`;
  } else if (revenueCol) {
    priceMode = 'avg_rev';
    priceLabel = `Avg ${prettyLabel(revenueCol)}`;
  }

  return { directPriceCol, revenueCol, volumeCol, returnCol, costCol, priceMode, priceLabel };
}

export function buildFolderReport(dataset, currencyOverride = '') {
  if (!dataset || !dataset.rows || !dataset.rows.length) return null;

  const schema = detectSchema(dataset.rows);
  const dateCol = dataset.defaultDateCol || schema.recommendedDate;
  const categoryCol =
    dataset.defaultCategoryCol !== undefined
      ? dataset.defaultCategoryCol
      : schema.recommendedCategory || '';
  const metricCol = dataset.defaultMetric || schema.recommendedMetric;
  const pnlCols = detectPnLColumns(schema.numericCols);
  const priceSig = detectPriceSignal(schema.numericCols);
  const currency = currencyOverride !== '' ? currencyOverride : dataset.currency || '₹';

  const pnl = analyzeMonthlyPnL({
    rows: dataset.rows,
    dateCol,
    categoryCol,
    profitCol: pnlCols.profitCol,
    revenueCol: pnlCols.revenueCol || metricCol,
    expenseCol: pnlCols.expenseCol,
    fallbackMetricCol: metricCol,
    currency,
  });

  if (!pnl) return null;

  // Group extra metrics (Price, Volume, Cost, Returns) per month
  const extraMap = new Map();
  dataset.rows.forEach((row, idx) => {
    const mk = toMonthKey(dateCol ? row[dateCol] : '', idx);
    if (!extraMap.has(mk.key)) {
      extraMap.set(mk.key, {
        priceVals: [],
        revSum: 0,
        volSum: 0,
        costSum: 0,
        retSum: 0,
        count: 0,
        catPrice: new Map(),
      });
    }
    const b = extraMap.get(mk.key);
    b.count += 1;
    const rev = priceSig.revenueCol ? toNum(row[priceSig.revenueCol]) : metricCol ? toNum(row[metricCol]) : 0;
    const vol = priceSig.volumeCol ? toNum(row[priceSig.volumeCol]) : 0;
    const ret = priceSig.returnCol ? toNum(row[priceSig.returnCol]) : 0;
    const cst = priceSig.costCol ? toNum(row[priceSig.costCol]) : 0;
    const dp = priceSig.directPriceCol ? toNum(row[priceSig.directPriceCol]) : 0;

    b.revSum += rev;
    b.volSum += vol;
    b.costSum += cst;
    b.retSum += ret;
    if (priceSig.priceMode === 'direct') b.priceVals.push(dp);
    else if (priceSig.priceMode === 'derived' && vol > 0) b.priceVals.push(rev / vol);
    else b.priceVals.push(rev);

    if (categoryCol) {
      const cname = String(row[categoryCol] || 'Other');
      if (!b.catPrice.has(cname)) b.catPrice.set(cname, { rev: 0, vol: 0, vals: [] });
      const cp = b.catPrice.get(cname);
      cp.rev += rev;
      cp.vol += vol;
      if (priceSig.priceMode === 'direct') cp.vals.push(dp);
      else if (priceSig.priceMode === 'derived' && vol > 0) cp.vals.push(rev / vol);
      else cp.vals.push(rev);
    }
  });

  // Compute monthly Price trend + Issues ("इस महीने यहाँ दिक्कत है")
  const months = pnl.monthly.map((m, idx) => {
    const ex = extraMap.get(m.key) || { priceVals: [m.revenue], revSum: m.revenue, volSum: 0, costSum: m.expense, retSum: 0, count: 1, catPrice: new Map() };
    const priceAvg =
      priceSig.priceMode === 'derived' && ex.volSum > 0
        ? ex.revSum / ex.volSum
        : ex.priceVals.length
        ? ex.priceVals.reduce((a, b) => a + b, 0) / ex.priceVals.length
        : 0;

    const prevM = idx > 0 ? pnl.monthly[idx - 1] : null;
    const prevEx = prevM ? extraMap.get(prevM.key) : null;
    const prevPrice = prevEx
      ? priceSig.priceMode === 'derived' && prevEx.volSum > 0
        ? prevEx.revSum / prevEx.volSum
        : prevEx.priceVals.length
        ? prevEx.priceVals.reduce((a, b) => a + b, 0) / prevEx.priceVals.length
        : priceAvg
      : null;

    const priceDeltaPct =
      prevPrice && prevPrice > 0 ? Number((((priceAvg - prevPrice) / prevPrice) * 100).toFixed(1)) : 0;

    let priceDirection = 'stable';
    if (priceDeltaPct >= 2.5) priceDirection = 'up';
    else if (priceDeltaPct <= -2.5) priceDirection = 'down';

    // Detect specific monthly problems ("यहाँ दिक्कत है")
    const issuesHi = [];
    const issuesEn = [];
    let severity = 'ok'; // ok | watch | issue | critical

    if (m.isHeavyLoss) {
      severity = 'critical';
      issuesHi.push(`भारी नुकसान (${formatCompact(m.net, currency)})${m.topLoser ? ` — मुख्य कारण: ${m.topLoser.name}` : ''}`);
      issuesEn.push(`Heavy Loss (${formatCompact(m.net, currency)})${m.topLoser ? ` — culprit: ${m.topLoser.name}` : ''}`);
    } else if (m.net < 0) {
      severity = 'issue';
      issuesHi.push(`महीना Loss में रहा (${formatCompact(m.net, currency)})${m.topLoser ? ` — ${m.topLoser.name} कमजोर` : ''}`);
      issuesEn.push(`Net Loss month (${formatCompact(m.net, currency)})${m.topLoser ? ` — weak: ${m.topLoser.name}` : ''}`);
    }

    if (priceDeltaPct <= -5) {
      if (severity === 'ok') severity = 'issue';
      issuesHi.push(`Price/Value गिर गया (${formatPct(priceDeltaPct)}) — बिक्री दबाव या डिस्काउंट चेक करें`);
      issuesEn.push(`Price/Value fell (${formatPct(priceDeltaPct)}) — check discounting or demand drop`);
    } else if (priceDeltaPct >= 8) {
      issuesHi.push(`Price/Value तेज़ी से बढ़ा (${formatPct(priceDeltaPct)}) — प्रीमियम डिमांड का संकेत`);
      issuesEn.push(`Price/Value rose sharply (${formatPct(priceDeltaPct)}) — strong pricing power`);
    }

    if (prevM && prevM.expense > 0) {
      const costJump = ((m.expense - prevM.expense) / prevM.expense) * 100;
      if (costJump >= 15 && m.net < prevM.net) {
        if (severity === 'ok') severity = 'watch';
        issuesHi.push(`खर्च अचानक +${costJump.toFixed(1)}% बढ़ा जिससे Profit दबा`);
        issuesEn.push(`Costs jumped +${costJump.toFixed(1)}%, squeezing profit`);
      }
    }

    if (priceSig.returnCol && prevEx && prevEx.retSum > 0) {
      const retJump = ((ex.retSum - prevEx.retSum) / prevEx.retSum) * 100;
      if (retJump >= 25) {
        if (severity === 'ok') severity = 'issue';
        issuesHi.push(`${prettyLabel(priceSig.returnCol)} +${retJump.toFixed(0)}% उछला — क्वालिटी/डिलीवरी देखें`);
        issuesEn.push(`${prettyLabel(priceSig.returnCol)} spiked +${retJump.toFixed(0)}% — audit quality/fulfillment`);
      }
    }

    if (issuesHi.length === 0) {
      issuesHi.push(`सब सामान्य और स्वस्थ है • Profit Margin ${formatPct(m.marginPct)}`);
      issuesEn.push(`Smooth performance • Profit Margin ${formatPct(m.marginPct)}`);
    }

    return {
      ...m,
      price: Number(priceAvg.toFixed(2)),
      priceDeltaPct,
      priceDirection,
      returnsVal: Number(ex.retSum.toFixed(1)),
      issuesHi,
      issuesEn,
      severity,
      problemCount: severity === 'ok' ? 0 : issuesHi.length,
    };
  });

  const issueMonths = months.filter((m) => m.severity === 'critical' || m.severity === 'issue');
  const priceUpMonths = months.filter((m) => m.priceDirection === 'up').length;
  const priceDownMonths = months.filter((m) => m.priceDirection === 'down').length;

  return {
    schema,
    pnl,
    currency,
    categoryCol,
    priceLabel: priceSig.priceLabel,
    months,
    issueMonths,
    priceUpMonths,
    priceDownMonths,
    latestMonth: months[months.length - 1],
  };
}
