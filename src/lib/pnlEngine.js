// Monthly Profit & Loss (P&L) Analysis Engine for TrendPulse.
// Automatically adapts to ANY uploaded dataset:
//   Mode 1 ("direct"): Dataset already contains a Profit / Net_Profit / PnL column
//   Mode 2 ("computed"): Dataset contains Revenue/Income AND Cost/Expense columns (Net = Revenue - Expense)
//   Mode 3 ("variance"): Dataset contains only a single metric — computes Period-vs-Baseline gain/loss
// Classifies every Month & Category into: Strong Profit | Profit | Break-even | Loss | Heavy Loss.

import Papa from 'papaparse';
import { formatCompact, formatPct, prettyLabel } from './format.js';
import { downloadBlob } from './analyticsEngine.js';

function toNum(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string') {
    const cleaned = v.replace(/[$,₹€£%\s,]/g, '');
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function toMonthKey(rawDate, fallbackIdx = 0) {
  if (!rawDate) {
    return { key: `M-${String(fallbackIdx + 1).padStart(2, '0')}`, label: `Month ${fallbackIdx + 1}`, sortKey: fallbackIdx };
  }
  const s = String(rawDate).trim();
  const d = new Date(s);
  if (!Number.isNaN(d.getTime()) && /\d{4}/.test(s)) {
    const y = d.getFullYear();
    const m = d.getMonth();
    return {
      key: `${y}-${String(m + 1).padStart(2, '0')}`,
      label: `${MONTH_NAMES[m]} ${y}`,
      shortLabel: `${MONTH_NAMES[m]} '${String(y).slice(2)}`,
      sortKey: y * 100 + m,
    };
  }
  // Handle "Jan 2026" or "Feb-25"
  const mMatch = s.match(/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s\-_/]*(\d{2,4})?/i);
  if (mMatch) {
    const mIdx = MONTH_NAMES.findIndex((mn) => mn.toLowerCase() === mMatch[1].slice(0, 3).toLowerCase());
    const yr = mMatch[2] ? (mMatch[2].length === 2 ? 2000 + Number(mMatch[2]) : Number(mMatch[2])) : 2026;
    if (mIdx >= 0) {
      return {
        key: `${yr}-${String(mIdx + 1).padStart(2, '0')}`,
        label: `${MONTH_NAMES[mIdx]} ${yr}`,
        shortLabel: `${MONTH_NAMES[mIdx]} '${String(yr).slice(2)}`,
        sortKey: yr * 100 + mIdx,
      };
    }
  }
  // Handle DD/MM/YYYY
  const dmy = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmy) {
    const mIdx = Math.max(0, Math.min(11, Number(dmy[2]) - 1));
    const yr = Number(dmy[3]);
    return {
      key: `${yr}-${String(mIdx + 1).padStart(2, '0')}`,
      label: `${MONTH_NAMES[mIdx]} ${yr}`,
      shortLabel: `${MONTH_NAMES[mIdx]} '${String(yr).slice(2)}`,
      sortKey: yr * 100 + mIdx,
    };
  }
  return { key: s, label: s, shortLabel: s.slice(0, 9), sortKey: fallbackIdx };
}

export function detectPnLColumns(numericCols = []) {
  const profitCol = numericCols.find((c) => /net[_\s]?profit|profit|pnl|p&l|earnings|gain|income_net/i.test(c)) || '';
  const revenueCol =
    numericCols.find((c) => /revenue|sales|gmv|mrr|turnover|income|gross/i.test(c) && c !== profitCol) || '';
  const expenseCol =
    numericCols.find(
      (c) =>
        /expense|cost|spend|loss|ad[_\s]?spend|cogs|cac|fulfillment|payout|burn|overhead/i.test(c) &&
        c !== profitCol &&
        c !== revenueCol
    ) || '';
  return { profitCol, revenueCol, expenseCol };
}

function mean(arr) {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function stdDev(arr, avg) {
  if (arr.length < 2) return 0;
  const m = avg !== undefined ? avg : mean(arr);
  return Math.sqrt(arr.reduce((s, v) => s + Math.pow(v - m, 2), 0) / arr.length);
}

export function analyzeMonthlyPnL({
  rows,
  dateCol,
  categoryCol,
  profitCol = '',
  revenueCol = '',
  expenseCol = '',
  fallbackMetricCol = '',
  currency = '',
}) {
  if (!rows || !rows.length) return null;

  // Determine calculation mode
  let mode = 'variance';
  if (profitCol) mode = 'direct';
  else if (revenueCol && expenseCol) mode = 'computed';
  else mode = 'variance';

  const primaryRev = revenueCol || fallbackMetricCol || profitCol || '';

  // First pass: aggregate monthly & category-per-month buckets
  const monthMap = new Map();
  const catGlobal = new Map();
  const allMonthKeys = [];

  rows.forEach((row, idx) => {
    const rawDate = dateCol ? row[dateCol] : '';
    const mk = toMonthKey(rawDate, idx);
    if (!monthMap.has(mk.key)) {
      monthMap.set(mk.key, {
        key: mk.key,
        label: mk.label,
        shortLabel: mk.shortLabel || mk.label,
        sortKey: mk.sortKey,
        revenue: 0,
        expense: 0,
        profitRaw: 0,
        rowsCount: 0,
        cats: new Map(),
      });
      allMonthKeys.push(mk.key);
    }
    const mb = monthMap.get(mk.key);
    mb.rowsCount += 1;

    const rev = primaryRev ? toNum(row[primaryRev]) : 0;
    const exp = expenseCol ? toNum(row[expenseCol]) : 0;
    let prof = 0;

    if (mode === 'direct') {
      prof = toNum(row[profitCol]);
      mb.revenue += rev;
      mb.expense += exp > 0 ? exp : Math.max(0, rev - prof);
      mb.profitRaw += prof;
    } else if (mode === 'computed') {
      prof = rev - exp;
      mb.revenue += rev;
      mb.expense += exp;
      mb.profitRaw += prof;
    } else {
      mb.revenue += rev;
      mb.profitRaw += rev;
    }

    if (categoryCol) {
      const catName = String(row[categoryCol] || 'Other');
      if (!mb.cats.has(catName)) {
        mb.cats.set(catName, { name: catName, revenue: 0, expense: 0, profit: 0 });
      }
      const cb = mb.cats.get(catName);
      cb.revenue += rev;
      cb.expense += mode === 'direct' ? (exp > 0 ? exp : Math.max(0, rev - prof)) : exp;
      cb.profit += prof;

      if (!catGlobal.has(catName)) {
        catGlobal.set(catName, { name: catName, revenue: 0, expense: 0, profit: 0, lossMonths: 0, profitMonths: 0, heavyLossMonths: 0 });
      }
      const cg = catGlobal.get(catName);
      cg.revenue += rev;
      cg.expense += mode === 'direct' ? (exp > 0 ? exp : Math.max(0, rev - prof)) : exp;
      cg.profit += prof;
    }
  });

  const sortedMonths = Array.from(monthMap.values()).sort((a, b) => a.sortKey - b.sortKey);

  // If variance mode (no explicit profit/expense col), compute gain/loss relative to monthly average baseline
  let baselineMonthly = 0;
  if (mode === 'variance') {
    baselineMonthly = mean(sortedMonths.map((m) => m.revenue));
    sortedMonths.forEach((m) => {
      m.expense = baselineMonthly;
      m.profitRaw = m.revenue - baselineMonthly;
      // Compute category variance relative to category's own monthly average
      if (categoryCol && sortedMonths.length > 0) {
        m.cats.forEach((cb, cname) => {
          const globalRev = catGlobal.get(cname)?.revenue || 0;
          const catAvg = globalRev / sortedMonths.length;
          cb.expense = catAvg;
          cb.profit = cb.revenue - catAvg;
        });
      }
    });
    if (categoryCol) {
      catGlobal.forEach((cg) => {
        cg.expense = cg.revenue;
        cg.profit = 0;
        sortedMonths.forEach((m) => {
          const cb = m.cats.get(cg.name);
          if (cb) cg.profit += cb.profit;
        });
      });
    }
  }

  // Compute thresholds for Heavy Loss & Strong Profit
  const netValues = sortedMonths.map((m) => m.profitRaw);
  const avgNet = mean(netValues);
  const stdNet = stdDev(netValues, avgNet) || Math.abs(avgNet) * 0.25 || 1;
  const negativeValues = netValues.filter((v) => v < 0);
  const avgLossMagnitude = negativeValues.length ? mean(negativeValues.map(Math.abs)) : stdNet;
  const positiveValues = netValues.filter((v) => v > 0);
  const avgPositive = positiveValues.length ? mean(positiveValues) : stdNet;
  const heavyLossThreshold =
    negativeValues.length === 1
      ? -Math.min(Math.abs(negativeValues[0]), Math.max(1, avgPositive * 0.35))
      : negativeValues.length > 1
      ? -Math.max(avgLossMagnitude * 1.05, Math.abs(Math.min(...negativeValues)) * 0.55)
      : avgNet - stdNet * 1.2;

  const strongProfitThreshold = positiveValues.length
    ? mean(positiveValues) * 1.28
    : avgNet + stdNet * 1.1;

  // Build final monthly rows with Cumulative P&L, Margin %, MoM delta, Status, Top Winner & Culprit
  let cumulative = 0;
  const monthly = sortedMonths.map((m, idx) => {
    const net = Number(m.profitRaw.toFixed(2));
    cumulative += net;
    const rev = Number(m.revenue.toFixed(2));
    const exp = Number(m.expense.toFixed(2));
    const marginPct = rev > 0 ? Number(((net / rev) * 100).toFixed(1)) : 0;
    const prevNet = idx > 0 ? sortedMonths[idx - 1].profitRaw : null;
    const momChangePct =
      prevNet !== null && Math.abs(prevNet) > 0
        ? Number((((net - prevNet) / Math.abs(prevNet)) * 100).toFixed(1))
        : null;

    let status = 'profit';
    if (net <= heavyLossThreshold && net < 0) status = 'heavy_loss';
    else if (net < 0) status = 'loss';
    else if (net >= strongProfitThreshold && net > 0) status = 'strong_profit';
    else if (Math.abs(net) < 0.01) status = 'breakeven';

    const catList = Array.from(m.cats.values())
      .map((c) => ({
        name: c.name,
        revenue: Number(c.revenue.toFixed(2)),
        expense: Number(c.expense.toFixed(2)),
        profit: Number(c.profit.toFixed(2)),
        marginPct: c.revenue > 0 ? Number(((c.profit / c.revenue) * 100).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.profit - a.profit);

    const topWinner = catList[0] || null;
    const topLoser = catList.length > 0 ? catList[catList.length - 1] : null;

    // Update category month counts
    catList.forEach((c) => {
      const cg = catGlobal.get(c.name);
      if (!cg) return;
      if (c.profit < 0) {
        cg.lossMonths += 1;
        if (c.profit <= heavyLossThreshold * 0.45) cg.heavyLossMonths += 1;
      } else {
        cg.profitMonths += 1;
      }
    });

    const lossGapVsAvg = Math.min(0, net - avgNet);

    return {
      key: m.key,
      label: m.label,
      shortLabel: m.shortLabel,
      revenue: rev,
      expense: exp,
      net,
      profitBar: net >= 0 ? net : 0,
      lossBar: net < 0 ? net : 0,
      cumulative: Number(cumulative.toFixed(2)),
      marginPct,
      momChangePct,
      status,
      isHeavyLoss: status === 'heavy_loss',
      isLoss: net < 0,
      rowsCount: m.rowsCount,
      cats: catList,
      topWinner,
      topLoser,
      lossGapVsAvg: Number(lossGapVsAvg.toFixed(2)),
    };
  });

  // Category global leaderboard (Profit makers vs Loss makers)
  const categories = Array.from(catGlobal.values())
    .map((cg) => ({
      ...cg,
      revenue: Number(cg.revenue.toFixed(2)),
      expense: Number(cg.expense.toFixed(2)),
      profit: Number(cg.profit.toFixed(2)),
      marginPct: cg.revenue > 0 ? Number(((cg.profit / cg.revenue) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.profit - a.profit);

  const profitCategories = categories.filter((c) => c.profit >= 0);
  const lossCategories = categories.filter((c) => c.profit < 0).sort((a, b) => a.profit - b.profit);

  // Totals & KPIs
  const totalRevenue = monthly.reduce((s, m) => s + m.revenue, 0);
  const totalExpense = monthly.reduce((s, m) => s + m.expense, 0);
  const netProfit = monthly.reduce((s, m) => s + m.net, 0);
  const overallMarginPct = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

  const profitMonths = monthly.filter((m) => m.net >= 0);
  const lossMonths = monthly.filter((m) => m.net < 0);
  const heavyLossMonths = monthly
    .filter((m) => m.status === 'heavy_loss' || (lossMonths.length > 0 && m.net < 0))
    .sort((a, b) => a.net - b.net);

  // Mark worst month(s) clearly even if dataset is mostly profitable
  const bestMonth = [...monthly].sort((a, b) => b.net - a.net)[0];
  const worstMonth = [...monthly].sort((a, b) => a.net - b.net)[0];
  const totalLossSum = lossMonths.reduce((s, m) => s + Math.abs(m.net), 0);
  const totalProfitSum = profitMonths.reduce((s, m) => s + m.net, 0);

  // Heavy loss alerts (actual negative heavy losses first; else sharpest dip below avg)
  let severeAlerts = monthly
    .filter((m) => m.status === 'heavy_loss')
    .sort((a, b) => a.net - b.net);
  if (!severeAlerts.length && lossMonths.length > 0) {
    severeAlerts = [...lossMonths].sort((a, b) => a.net - b.net).slice(0, 2);
  }
  if (!severeAlerts.length && worstMonth) {
    severeAlerts = [worstMonth];
  }

  // Category × Month heatmap matrix
  const heatmap = categories.slice(0, 8).map((cat) => {
    const cells = monthly.map((m) => {
      const found = m.cats.find((c) => c.name === cat.name);
      return {
        monthKey: m.key,
        monthLabel: m.shortLabel,
        profit: found ? found.profit : 0,
        revenue: found ? found.revenue : 0,
        marginPct: found ? found.marginPct : 0,
      };
    });
    return { name: cat.name, totalProfit: cat.profit, cells };
  });

  // Bilingual Plain-Language Verdict (Hindi / English)
  const modeNoteHi =
    mode === 'direct'
      ? `सीधे '${prettyLabel(profitCol)}' कॉलम से विश्लेषण`
      : mode === 'computed'
      ? `'${prettyLabel(revenueCol)}' − '${prettyLabel(expenseCol)}' से Net Profit/Loss निकाला गया`
      : `औसत मासिक बेसलाइन (${formatCompact(baselineMonthly, currency)}) के मुकाबले Gain/Loss`;

  const modeNoteEn =
    mode === 'direct'
      ? `Analyzed directly from '${prettyLabel(profitCol)}'`
      : mode === 'computed'
      ? `Computed dynamically as '${prettyLabel(revenueCol)}' − '${prettyLabel(expenseCol)}'`
      : `Measured as Gain/Loss vs monthly baseline (${formatCompact(baselineMonthly, currency)})`;

  const verdict = {
    hi: {
      headline:
        lossMonths.length > 0
          ? `कुल ${monthly.length} महीनों में से ${profitMonths.length} महीने Profit में और ${lossMonths.length} महीने Loss में रहे — सबसे बड़ा झटका ${worstMonth.label} (${formatCompact(worstMonth.net, currency)}) में लगा।`
          : `सभी ${monthly.length} महीने Profit में रहे! सबसे बेहतरीन महीना ${bestMonth.label} (${formatCompact(bestMonth.net, currency)}) रहा।`,
      whereProfit: `सबसे ज़्यादा Profit ${bestMonth.label} में ${formatCompact(bestMonth.net, currency)} हुआ${bestMonth.topWinner ? ` (मुख्य विजेता: ${bestMonth.topWinner.name} — ${formatCompact(bestMonth.topWinner.profit, currency)})` : ''}।`,
      whereLoss:
        lossMonths.length > 0
          ? `कुल ${lossMonths.length} महीनों में ${formatCompact(totalLossSum, currency)} का कुल Loss दर्ज हुआ (${lossMonths.map((m) => m.shortLabel).join(', ')})।`
          : `किसी भी महीने में Net Loss नहीं हुआ; सबसे कम मुनाफा ${worstMonth.label} (${formatCompact(worstMonth.net, currency)}) में रहा।`,
      heavyLoss:
        worstMonth.net < 0
          ? `सबसे ज़्यादा Loss ${worstMonth.label} में ${formatCompact(worstMonth.net, currency)} (Margin ${formatPct(worstMonth.marginPct)}) हुआ${worstMonth.topLoser ? ` — सबसे बड़ा नुकसान ${worstMonth.topLoser.name} (${formatCompact(worstMonth.topLoser.profit, currency)}) से हुआ` : ''}।`
          : `कोई गंभीर Negative Loss महीना नहीं मिला — पर ${worstMonth.label} की गति सुधारने की गुंजाइश है।`,
      modeNote: modeNoteHi,
    },
    en: {
      headline:
        lossMonths.length > 0
          ? `Out of ${monthly.length} months, ${profitMonths.length} generated Profit and ${lossMonths.length} suffered Loss — heaviest hit was ${worstMonth.label} (${formatCompact(worstMonth.net, currency)}).`
          : `All ${monthly.length} months stayed profitable! Top performer was ${bestMonth.label} (${formatCompact(bestMonth.net, currency)}).`,
      whereProfit: `Peak Profit occurred in ${bestMonth.label} at ${formatCompact(bestMonth.net, currency)}${bestMonth.topWinner ? `, led by ${bestMonth.topWinner.name} (${formatCompact(bestMonth.topWinner.profit, currency)})` : ''}.`,
      whereLoss:
        lossMonths.length > 0
          ? `${lossMonths.length} loss-making month(s) erased ${formatCompact(totalLossSum, currency)} in total (${lossMonths.map((m) => m.shortLabel).join(', ')}).`
          : `Zero net-loss months recorded; lowest month was ${worstMonth.label} (${formatCompact(worstMonth.net, currency)}).`,
      heavyLoss:
        worstMonth.net < 0
          ? `Heaviest Loss struck in ${worstMonth.label}: ${formatCompact(worstMonth.net, currency)} (Margin ${formatPct(worstMonth.marginPct)})${worstMonth.topLoser ? ` — primarily dragged by ${worstMonth.topLoser.name} (${formatCompact(worstMonth.topLoser.profit, currency)})` : ''}.`
          : `No negative net-loss months detected — focus on lifting ${worstMonth.label} toward your peak benchmark.`,
      modeNote: modeNoteEn,
    },
  };

  return {
    mode,
    profitCol,
    revenueCol: primaryRev,
    expenseCol,
    monthly,
    categories,
    profitCategories,
    lossCategories,
    heatmap,
    severeAlerts,
    kpis: {
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalExpense: Number(totalExpense.toFixed(2)),
      netProfit: Number(netProfit.toFixed(2)),
      overallMarginPct: Number(overallMarginPct.toFixed(1)),
      totalProfitSum: Number(totalProfitSum.toFixed(2)),
      totalLossSum: Number(totalLossSum.toFixed(2)),
      profitMonthsCount: profitMonths.length,
      lossMonthsCount: lossMonths.length,
      heavyLossCount: monthly.filter((m) => m.status === 'heavy_loss').length,
      totalMonths: monthly.length,
      bestMonth,
      worstMonth,
    },
    verdict,
  };
}

export function exportMonthlyPnLCSV(pnl, datasetName) {
  const rows = pnl.monthly.map((m) => ({
    Month: m.label,
    Revenue: m.revenue,
    Expense_or_Baseline: m.expense,
    Net_Profit_or_Loss: m.net,
    Cumulative_PnL: m.cumulative,
    Margin_Pct: m.marginPct,
    MoM_Change_Pct: m.momChangePct ?? '',
    Status: m.status.toUpperCase().replace('_', ' '),
    Top_Profit_Driver: m.topWinner ? `${m.topWinner.name} (${m.topWinner.profit})` : '',
    Top_Loss_Driver: m.topLoser ? `${m.topLoser.name} (${m.topLoser.profit})` : '',
  }));
  const csv = Papa.unparse(rows);
  downloadBlob(csv, `${datasetName.toLowerCase().replace(/\s+/g, '-')}-monthly-pnl.csv`, 'text/csv;charset=utf-8;');
}
