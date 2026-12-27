import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { formatCompact, formatFullDate, formatPct, isLowerBetterMetric, prettyLabel } from './format.js';

// Parse CSV, TSV, or Excel files purely client-side
export async function parseUploadedFile(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (ext === 'csv' || ext === 'tsv' || ext === 'txt') {
    return new Promise((resolve, reject) => {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: false,
        complete: (results) => {
          if (!results.data || results.data.length === 0) {
            reject(new Error('The file appears to be empty or has no readable rows.'));
            return;
          }
          resolve({
            name: file.name.replace(/\.[^.]+$/, ''),
            fileName: file.name,
            rows: cleanRows(results.data),
          });
        },
        error: (err) => reject(new Error(err.message || 'Failed to parse CSV file.')),
      });
    });
  }

  if (ext === 'xlsx' || ext === 'xls') {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      throw new Error('No sheets found inside the Excel workbook.');
    }
    const sheet = workbook.Sheets[firstSheetName];
    const jsonRows = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false });
    if (!jsonRows || jsonRows.length === 0) {
      throw new Error('The first sheet in your Excel file is empty.');
    }
    return {
      name: file.name.replace(/\.[^.]+$/, ''),
      fileName: file.name,
      rows: cleanRows(jsonRows),
    };
  }

  throw new Error('Unsupported file format. Please upload a .CSV, .TSV, .XLSX, or .XLS file.');
}

function cleanRows(rawRows) {
  return rawRows
    .map((row) => {
      const cleaned = {};
      Object.keys(row).forEach((k) => {
        const key = String(k || '').trim();
        if (!key) return;
        const val = row[k];
        if (typeof val === 'string') {
          const trimmed = val.trim();
          const strippedNum = trimmed.replace(/[$,₹€£%\s,]/g, '');
          if (strippedNum !== '' && !Number.isNaN(Number(strippedNum)) && !isLikelyDateString(trimmed)) {
            cleaned[key] = Number(strippedNum);
          } else {
            cleaned[key] = trimmed;
          }
        } else {
          cleaned[key] = val;
        }
      });
      return cleaned;
    })
    .filter((r) => Object.values(r).some((v) => v !== '' && v !== null && v !== undefined));
}

function isLikelyDateString(val) {
  if (typeof val !== 'string') return false;
  const s = val.trim();
  if (!s) return false;
  if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(s)) return true;
  if (/^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/.test(s)) return true;
  if (/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(s) && /\d/.test(s)) return true;
  if (/^q[1-4]\s*[-/]?\s*\d{2,4}/i.test(s)) return true;
  if (/^\d{4}\s*q[1-4]/i.test(s)) return true;
  return false;
}

export function detectSchema(rows) {
  if (!rows || rows.length === 0) {
    return { columns: [], dateCols: [], numericCols: [], categoryCols: [], health: {} };
  }
  const columns = Object.keys(rows[0]);
  const dateCols = [];
  const numericCols = [];
  const categoryCols = [];

  let missingCells = 0;
  let totalCells = rows.length * columns.length;

  columns.forEach((col) => {
    let numCount = 0;
    let dateCount = 0;
    let nonEmpty = 0;
    const unique = new Set();

    rows.forEach((row) => {
      const v = row[col];
      if (v === null || v === undefined || v === '') {
        missingCells++;
        return;
      }
      nonEmpty++;
      unique.add(String(v));
      if (typeof v === 'number' && Number.isFinite(v)) {
        numCount++;
      } else if (typeof v === 'string' && isLikelyDateString(v)) {
        dateCount++;
      }
    });

    const lower = col.toLowerCase();
    const isDateName = /date|day|week|month|year|period|time|quarter/.test(lower);
    if ((dateCount > nonEmpty * 0.5 || (isDateName && nonEmpty > 0)) && numCount < nonEmpty * 0.85) {
      dateCols.push(col);
    } else if (numCount > nonEmpty * 0.65 && nonEmpty > 0) {
      numericCols.push(col);
    } else if (unique.size <= Math.max(40, rows.length * 0.45) && unique.size > 1) {
      categoryCols.push(col);
    }
  });

  // Duplicate check
  const seen = new Set();
  let duplicates = 0;
  rows.forEach((r) => {
    const key = JSON.stringify(r);
    if (seen.has(key)) duplicates++;
    else seen.add(key);
  });

  const completeness = totalCells > 0 ? ((totalCells - missingCells) / totalCells) * 100 : 100;
  const qualityScore = Math.max(40, Math.min(100, Math.round(completeness - (duplicates / Math.max(1, rows.length)) * 20)));

  return {
    columns,
    dateCols,
    numericCols,
    categoryCols,
    recommendedDate: dateCols[0] || columns[0],
    recommendedMetric:
      numericCols.find((c) => /rev|sales|mrr|profit|income|amount|units|value|total|gmv/i.test(c)) ||
      numericCols[0] ||
      '',
    recommendedCategory:
      categoryCols.find((c) => /cat|tier|segment|region|plant|product|channel|dept/i.test(c)) ||
      categoryCols[0] ||
      '',
    health: {
      rowCount: rows.length,
      colCount: columns.length,
      missingCells,
      duplicates,
      completeness: Number(completeness.toFixed(1)),
      qualityScore,
    },
  };
}

function toNum(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string') {
    const n = Number(v.replace(/[$,₹€£%\s,]/g, ''));
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

function parseSortableDate(val, fallbackIdx) {
  const s = String(val || '');
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) return d.getTime();
  return fallbackIdx;
}

function mean(arr) {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function stdDev(arr, avg) {
  if (arr.length < 2) return 0;
  const m = avg !== undefined ? avg : mean(arr);
  const variance = arr.reduce((acc, v) => acc + Math.pow(v - m, 2), 0) / arr.length;
  return Math.sqrt(variance);
}

function linearRegression(values) {
  const n = values.length;
  if (n < 2) return { slope: 0, intercept: values[0] || 0, r2: 0 };
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumXX += i * i;
  }
  const denom = n * sumXX - sumX * sumX;
  const slope = denom === 0 ? 0 : (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;

  const yMean = sumY / n;
  let ssTot = 0;
  let ssRes = 0;
  for (let i = 0; i < n; i++) {
    const pred = slope * i + intercept;
    ssTot += Math.pow(values[i] - yMean, 2);
    ssRes += Math.pow(values[i] - pred, 2);
  }
  const r2 = ssTot === 0 ? 0 : Math.max(0, 1 - ssRes / ssTot);
  return { slope, intercept, r2 };
}

function pearson(xArr, yArr) {
  const n = Math.min(xArr.length, yArr.length);
  if (n < 3) return 0;
  const mx = mean(xArr);
  const my = mean(yArr);
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    const a = xArr[i] - mx;
    const b = yArr[i] - my;
    num += a * b;
    dx += a * a;
    dy += b * b;
  }
  const denom = Math.sqrt(dx * dy);
  return denom === 0 ? 0 : num / denom;
}

function getActionPlaybook(eventType, metricName, driverName, deltaPct) {
  const m = String(metricName || '').toLowerCase();
  const absDelta = Math.abs(deltaPct).toFixed(1);
  const lowerGood = isLowerBetterMetric(metricName);
  const isFavorable = lowerGood ? eventType === 'dip' : eventType === 'peak';

  if (isFavorable) {
    if (/rev|sales|mrr|gmv|income|profit/.test(m)) {
      return [
        `Double down on ${driverName || 'top-performing segment'} — replicate the campaign mix or pricing that lifted output ${absDelta}% above baseline.`,
        `Lock in repeat buyers from this peak window with a 14-day retention / upsell sequence.`,
        `Audit inventory and fulfillment headroom before scaling paid acquisition on winning cohorts.`,
      ];
    }
    if (/churn|defect|return|cost|cac/.test(m)) {
      return [
        `Document what changed in ${driverName || 'operations'} during this ${absDelta}% improvement so the team can standardize it company-wide.`,
        `Convert the efficiency gain into margin buffer or reinvest savings into high-ROI growth channels.`,
      ];
    }
    return [
      `Benchmark ${driverName || 'this leading segment'} (+${absDelta}% vs baseline) and share the winning process across peer teams.`,
      `Verify whether this peak represents a sustainable new baseline or a one-time promotional burst.`,
    ];
  } else {
    if (/rev|sales|mrr|gmv|income|profit/.test(m)) {
      return [
        `Immediate triage on ${driverName || 'affected segment'}: inspect stockouts, payment failures, pricing friction, or paused ad sets.`,
        `Launch a targeted recovery offer for customers who dropped off during this ${absDelta}% dip.`,
        `Set an automated early-warning alert at -12% deviation from moving average to catch dips 48 hours faster.`,
      ];
    }
    if (/churn|defect|return|cost|cac/.test(m)) {
      return [
        `Investigate root causes inside ${driverName || 'the highest-variance segment'} driving this ${absDelta}% spike.`,
        `Deploy immediate containment: QA inspection, customer win-back outreach, or spend pacing guardrails.`,
      ];
    }
    return [
      `Audit operational logs and campaign changes for ${driverName || 'this segment'} around this ${absDelta}% shortfall.`,
      `Reallocate budget temporarily to resilient segments while resolving the bottleneck.`,
    ];
  }
}

export function analyzeDataset({
  rows,
  dateCol,
  metricCol,
  categoryCol,
  selectedCategory = 'ALL',
  sensitivity = 1.25, // lower = more peaks/dips detected
  currency = '',
}) {
  if (!rows || !rows.length || !metricCol) {
    return null;
  }

  const schema = detectSchema(rows);
  const isRateMetric = /pct|percent|rate|ratio|margin|score/i.test(metricCol);
  const lowerBetter = isLowerBetterMetric(metricCol);

  // Filter by selected segment if applicable
  const filteredRows =
    categoryCol && selectedCategory && selectedCategory !== 'ALL'
      ? rows.filter((r) => String(r[categoryCol]) === String(selectedCategory))
      : rows;

  if (!filteredRows.length) return null;

  // Aggregate by date period
  const byDate = new Map();
  const numericCols = schema.numericCols;

  filteredRows.forEach((row, idx) => {
    const rawDate = dateCol ? String(row[dateCol] ?? `Row ${idx + 1}`) : `Period ${idx + 1}`;
    if (!byDate.has(rawDate)) {
      byDate.set(rawDate, {
        date: rawDate,
        sortKey: parseSortableDate(rawDate, idx),
        values: [],
        rows: [],
        sum: 0,
        count: 0,
        otherTotals: {},
        segmentTotals: {},
        tags: new Set(),
      });
    }
    const bucket = byDate.get(rawDate);
    const val = toNum(row[metricCol]);
    bucket.values.push(val);
    bucket.rows.push(row);
    bucket.sum += val;
    bucket.count += 1;

    numericCols.forEach((nc) => {
      bucket.otherTotals[nc] = (bucket.otherTotals[nc] || 0) + toNum(row[nc]);
    });

    if (categoryCol) {
      const seg = String(row[categoryCol] || 'Other');
      bucket.segmentTotals[seg] = (bucket.segmentTotals[seg] || 0) + val;
    }

    if (row.Campaign_Tag && row.Campaign_Tag !== 'Regular Week') {
      bucket.tags.add(row.Campaign_Tag);
    }
  });

  const sortedBuckets = Array.from(byDate.values()).sort((a, b) => a.sortKey - b.sortKey);

  // Build clean numeric series
  const rawSeries = sortedBuckets.map((b, i) => {
    const value = isRateMetric ? mean(b.values) : b.sum;
    return {
      idx: i,
      date: b.date,
      value: Number(value.toFixed(2)),
      rowsCount: b.count,
      segmentTotals: b.segmentTotals,
      otherTotals: b.otherTotals,
      eventTag: b.tags.size ? Array.from(b.tags)[0] : null,
    };
  });

  const values = rawSeries.map((d) => d.value);
  const globalMean = mean(values);
  const globalStd = stdDev(values, globalMean) || 1;
  const reg = linearRegression(values);

  // Adaptive moving average window
  const windowSize = Math.max(3, Math.min(7, Math.floor(values.length / 4) || 3));

  // Global baseline share per segment for Root-Cause Attribution
  const segmentGlobalAvg = {};
  if (categoryCol) {
    const segSums = {};
    rawSeries.forEach((pt) => {
      Object.entries(pt.segmentTotals).forEach(([seg, v]) => {
        segSums[seg] = (segSums[seg] || 0) + v;
      });
    });
    Object.entries(segSums).forEach(([seg, total]) => {
      segmentGlobalAvg[seg] = total / Math.max(1, rawSeries.length);
    });
  }

  // Enrich each point with MA, residual z-score, trend, bands
  const series = rawSeries.map((pt, i) => {
    const half = Math.floor(windowSize / 2);
    const start = Math.max(0, i - half);
    const end = Math.min(values.length - 1, i + half);
    const slice = values.slice(start, end + 1);
    const ma = mean(slice);
    const trendVal = Math.max(0, reg.slope * i + reg.intercept);
    const residual = pt.value - ma;
    const localRef = trendVal || globalMean || 1;
    const deltaVsBaseline = ((pt.value - localRef) / Math.abs(localRef)) * 100;

    return {
      ...pt,
      ma: Number(ma.toFixed(2)),
      trend: Number(trendVal.toFixed(2)),
      upperBand: Number((ma + globalStd * sensitivity * 0.85).toFixed(2)),
      lowerBand: Number(Math.max(0, ma - globalStd * sensitivity * 0.85).toFixed(2)),
      residual,
      zGlobal: (pt.value - trendVal) / globalStd,
      deltaVsBaseline: Number(deltaVsBaseline.toFixed(1)),
      eventType: null,
      severity: 'normal',
    };
  });

  // Compute residual std for accurate turning-point detection
  const resStd = stdDev(series.map((s) => s.residual)) || globalStd * 0.45 || 1;

  // Detect Peaks and Dips combining local extrema + residual Z-score
  const anomalies = [];
  const zThreshold = Math.max(0.75, sensitivity * 0.92);

  series.forEach((pt, i) => {
    const prev = i > 0 ? series[i - 1].value : pt.value;
    const next = i < series.length - 1 ? series[i + 1].value : pt.value;
    const isLocalMax = pt.value >= prev && pt.value >= next && (pt.value > prev || pt.value > next);
    const isLocalMin = pt.value <= prev && pt.value <= next && (pt.value < prev || pt.value < next);
    const zRes = pt.residual / resStd;

    let type = null;
    if ((isLocalMax && zRes >= zThreshold * 0.72) || pt.zGlobal >= zThreshold * 1.15) {
      type = 'peak';
    } else if ((isLocalMin && zRes <= -zThreshold * 0.72) || pt.zGlobal <= -zThreshold * 1.15) {
      type = 'dip';
    }

    if (type) {
      // Avoid noisy duplicate adjacent same-type events; keep stronger point
      const last = anomalies[anomalies.length - 1];
      if (last && last.type === type && i - last.idx <= 1) {
        if (Math.abs(pt.zGlobal) > Math.abs(last.zScore)) {
          series[last.idx].eventType = null;
          series[last.idx].severity = 'normal';
          anomalies.pop();
        } else {
          return;
        }
      }

      const absZ = Math.max(Math.abs(zRes), Math.abs(pt.zGlobal));
      const severity = absZ >= 1.9 ? 'critical' : absZ >= 1.25 ? 'high' : 'moderate';
      pt.eventType = type;
      pt.severity = severity;

      // Dynamic Root-Cause Attribution: which segment shifted most vs its baseline?
      let driverSegment = selectedCategory !== 'ALL' ? selectedCategory : 'Overall Dataset';
      let driverDeltaPct = pt.deltaVsBaseline;
      let driverSharePct = 100;
      let segmentBreakdown = [];

      if (categoryCol && Object.keys(pt.segmentTotals).length > 0) {
        const diffs = Object.entries(pt.segmentTotals).map(([seg, val]) => {
          const avg = segmentGlobalAvg[seg] || val || 1;
          const diff = val - avg;
          const pct = ((val - avg) / Math.abs(avg)) * 100;
          return { seg, val, avg, diff, pct };
        });

        const totalDirDiff = diffs.reduce((acc, d) => {
          const matches = type === 'peak' ? d.diff > 0 : d.diff < 0;
          return acc + (matches ? Math.abs(d.diff) : 0);
        }, 0);

        diffs.sort((a, b) => (type === 'peak' ? b.diff - a.diff : a.diff - b.diff));
        const top = diffs[0];
        if (top) {
          driverSegment = top.seg;
          driverDeltaPct = Number(top.pct.toFixed(1));
          driverSharePct = totalDirDiff > 0 ? Math.round((Math.abs(top.diff) / totalDirDiff) * 100) : 100;
        }
        segmentBreakdown = diffs.slice(0, 4).map((d) => ({
          name: d.seg,
          value: Number(d.val.toFixed(1)),
          avg: Number(d.avg.toFixed(1)),
          pct: Number(d.pct.toFixed(1)),
        }));
      }

      const headline =
        type === 'peak'
          ? pt.eventTag
            ? `${pt.eventTag} Peak`
            : `${driverSegment} Surge`
          : pt.eventTag
          ? `${pt.eventTag}`
          : `${driverSegment} Drop`;

      const summary =
        type === 'peak'
          ? `${prettyLabel(metricCol)} spiked ${formatPct(pt.deltaVsBaseline)} above baseline on ${formatFullDate(
              pt.date
            )}. ${categoryCol ? `${driverSegment} drove ~${driverSharePct}% of the upward surge (${formatPct(driverDeltaPct)} vs avg).` : ''}`
          : `${prettyLabel(metricCol)} dipped ${formatPct(pt.deltaVsBaseline)} below baseline on ${formatFullDate(
              pt.date
            )}. ${categoryCol ? `${driverSegment} accounted for ~${driverSharePct}% of the drop (${formatPct(driverDeltaPct)} vs avg).` : ''}`;

      anomalies.push({
        id: `${type}-${i}-${pt.date}`,
        idx: i,
        type,
        severity,
        date: pt.date,
        value: pt.value,
        baseline: pt.trend,
        deltaVsBaseline: pt.deltaVsBaseline,
        zScore: Number(pt.zGlobal.toFixed(2)),
        driverSegment,
        driverDeltaPct,
        driverSharePct,
        segmentBreakdown,
        eventTag: pt.eventTag,
        headline,
        summary,
        actions: getActionPlaybook(type, metricCol, driverSegment, pt.deltaVsBaseline),
        isFavorable: lowerBetter ? type === 'dip' : type === 'peak',
      });
    }
  });

  // Forecast next 4 periods
  const forecastPeriods = Math.min(5, Math.max(3, Math.round(series.length * 0.16)));
  const forecastSeries = [...series.map((s) => ({ ...s, forecast: null, forecastHigh: null, forecastLow: null }))];
  if (forecastSeries.length > 0) {
    forecastSeries[forecastSeries.length - 1].forecast = forecastSeries[forecastSeries.length - 1].value;
  }

  for (let f = 1; f <= forecastPeriods; f++) {
    const idx = series.length - 1 + f;
    const pred = Math.max(0, reg.slope * idx + reg.intercept);
    const uncertainty = globalStd * (0.35 + f * 0.12);
    forecastSeries.push({
      idx,
      date: `F+${f}`,
      value: null,
      ma: null,
      trend: Number(pred.toFixed(2)),
      forecast: Number(pred.toFixed(2)),
      forecastHigh: Number((pred + uncertainty).toFixed(2)),
      forecastLow: Number(Math.max(0, pred - uncertainty).toFixed(2)),
      eventType: null,
      isForecast: true,
    });
  }

  // Segment performance comparison (First half vs Second half growth)
  let segmentStats = [];
  if (categoryCol) {
    const segMap = {};
    const midpoint = Math.floor(series.length / 2);
    const midDateSet = new Set(series.slice(0, midpoint).map((s) => s.date));

    rows.forEach((r) => {
      const seg = String(r[categoryCol] || 'Other');
      if (!segMap[seg]) {
        segMap[seg] = { name: seg, total: 0, count: 0, early: [], late: [], peakVal: -Infinity, dipVal: Infinity };
      }
      const val = toNum(r[metricCol]);
      segMap[seg].total += val;
      segMap[seg].count += 1;
      segMap[seg].peakVal = Math.max(segMap[seg].peakVal, val);
      segMap[seg].dipVal = Math.min(segMap[seg].dipVal, val);
      const rawDate = dateCol ? String(r[dateCol] ?? '') : '';
      if (midDateSet.has(rawDate)) segMap[seg].early.push(val);
      else segMap[seg].late.push(val);
    });

    const grandTotal = Object.values(segMap).reduce((a, s) => a + s.total, 0) || 1;
    segmentStats = Object.values(segMap)
      .map((s) => {
        const earlyMetric = isRateMetric ? mean(s.early) : s.early.reduce((a, b) => a + b, 0);
        const lateMetric = isRateMetric ? mean(s.late) : s.late.reduce((a, b) => a + b, 0);
        const growthPct = earlyMetric > 0 ? ((lateMetric - earlyMetric) / earlyMetric) * 100 : 0;
        const sharePct = (s.total / grandTotal) * 100;
        return {
          name: s.name,
          total: Number((isRateMetric ? s.total / s.count : s.total).toFixed(2)),
          sharePct: Number(sharePct.toFixed(1)),
          growthPct: Number(growthPct.toFixed(1)),
          avg: Number((s.total / Math.max(1, s.count)).toFixed(2)),
          peakVal: Number(s.peakVal.toFixed(1)),
          dipVal: Number(s.dipVal.toFixed(1)),
        };
      })
      .sort((a, b) => b.total - a.total);
  }

  // Correlation matrix between primary metric and other numeric columns
  const correlations = [];
  if (numericCols.length >= 2) {
    numericCols.forEach((otherCol) => {
      if (otherCol === metricCol) return;
      const x = series.map((s) => s.value);
      const y = series.map((s) => s.otherTotals[otherCol] ?? 0);
      const r = pearson(x, y);
      correlations.push({
        metric: otherCol,
        label: prettyLabel(otherCol),
        r: Number(r.toFixed(2)),
        strength: Math.abs(r) >= 0.7 ? 'Strong' : Math.abs(r) >= 0.4 ? 'Moderate' : 'Weak',
        direction: r >= 0 ? 'positive' : 'negative',
      });
    });
    correlations.sort((a, b) => Math.abs(b.r) - Math.abs(a.r));
  }

  // Top KPIs
  const totalValue = isRateMetric ? mean(values) : values.reduce((a, b) => a + b, 0);
  const firstSlice = values.slice(0, Math.max(1, Math.floor(values.length * 0.25)));
  const lastSlice = values.slice(Math.max(0, values.length - Math.max(1, Math.floor(values.length * 0.25))));
  const momentumPct = mean(firstSlice) !== 0 ? ((mean(lastSlice) - mean(firstSlice)) / Math.abs(mean(firstSlice))) * 100 : 0;

  const peaks = anomalies.filter((a) => a.type === 'peak').sort((a, b) => b.deltaVsBaseline - a.deltaVsBaseline);
  const dips = anomalies.filter((a) => a.type === 'dip').sort((a, b) => a.deltaVsBaseline - b.deltaVsBaseline);

  const highestPoint = [...series].sort((a, b) => b.value - a.value)[0];
  const lowestPoint = [...series].sort((a, b) => a.value - b.value)[0];

  const topPeak = peaks[0] || {
    id: 'fallback-peak',
    type: 'peak',
    date: highestPoint.date,
    value: highestPoint.value,
    deltaVsBaseline: highestPoint.deltaVsBaseline,
    driverSegment: segmentStats[0]?.name || 'Overall',
    headline: 'Highest Period',
    summary: `Highest recorded ${prettyLabel(metricCol)} was on ${formatFullDate(highestPoint.date)}.`,
    actions: getActionPlaybook('peak', metricCol, segmentStats[0]?.name || 'leading segment', highestPoint.deltaVsBaseline),
    severity: 'moderate',
  };

  const worstDip = dips[0] || {
    id: 'fallback-dip',
    type: 'dip',
    date: lowestPoint.date,
    value: lowestPoint.value,
    deltaVsBaseline: lowestPoint.deltaVsBaseline,
    driverSegment: segmentStats[segmentStats.length - 1]?.name || 'Overall',
    headline: 'Lowest Period',
    summary: `Lowest recorded ${prettyLabel(metricCol)} occurred on ${formatFullDate(lowestPoint.date)}.`,
    actions: getActionPlaybook('dip', metricCol, segmentStats[segmentStats.length - 1]?.name || 'lagging segment', lowestPoint.deltaVsBaseline),
    severity: 'moderate',
  };

  // Lost value estimate from dips below baseline
  const estimatedDipLoss = dips.reduce((acc, d) => acc + Math.max(0, d.baseline - d.value), 0);
  const volatilityPct = globalMean > 0 ? (globalStd / globalMean) * 100 : 0;

  // Health score (business stability & momentum index 0-100)
  const rawScore = 68 + Math.min(20, momentumPct * 0.45) - Math.min(18, volatilityPct * 0.35) + Math.min(8, peaks.length * 1.8) - Math.min(12, dips.length * 2.2);
  const pulseScore = Math.max(25, Math.min(98, Math.round(rawScore)));

  // Bilingual Executive Summary (English & Hindi/Hinglish)
  const metricLabel = prettyLabel(metricCol);
  const topDriver = segmentStats[0];
  const fastestGrower = [...segmentStats].sort((a, b) => b.growthPct - a.growthPct)[0];
  const executiveBrief = {
    en: {
      headline:
        momentumPct >= 0
          ? `${metricLabel} is trending upward (${formatPct(momentumPct)}) with ${peaks.length} standout peaks and ${dips.length} actionable dips.`
          : `${metricLabel} softened ${formatPct(momentumPct)} across the window — resolving ${dips.length} detected dips can unlock quick recovery.`,
      bullets: [
        `Overall Trajectory: ${metricLabel} moved from an average of ${formatCompact(mean(firstSlice), currency)} early in the period to ${formatCompact(mean(lastSlice), currency)} recently (${formatPct(momentumPct)} momentum, R² trend fit ${(reg.r2 * 100).toFixed(0)}%).`,
        `Strongest Peak: ${formatFullDate(topPeak.date)} reached ${formatCompact(topPeak.value, currency)} (${formatPct(topPeak.deltaVsBaseline)} vs baseline), led by ${topPeak.driverSegment}.`,
        `Biggest Dip to Solve: ${formatFullDate(worstDip.date)} dropped to ${formatCompact(worstDip.value, currency)} (${formatPct(worstDip.deltaVsBaseline)} vs baseline), driven mostly by ${worstDip.driverSegment}.`,
        topDriver
          ? `Top Segment: ${topDriver.name} contributes ${topDriver.sharePct}% of total volume${fastestGrower ? `, while ${fastestGrower.name} is the fastest riser (${formatPct(fastestGrower.growthPct)})` : ''}.`
          : `Volatility Index: ${volatilityPct.toFixed(1)}% fluctuation spread across ${series.length} time periods.`,
        correlations[0]
          ? `Key Driver Link: ${correlations[0].label} shows a ${correlations[0].strength.toLowerCase()} ${correlations[0].direction} correlation (r = ${correlations[0].r}) with ${metricLabel}.`
          : `Forecast Outlook: Expected next-period trend points toward ${formatCompact(forecastSeries[series.length]?.forecast, currency)}.`,
      ],
    },
    hi: {
      headline:
        momentumPct >= 0
          ? `${metricLabel} ऊपर की ओर बढ़ रहा है (${formatPct(momentumPct)}) — ${peaks.length} प्रमुख Peak और ${dips.length} सुधारने योग्य Dip मिले हैं।`
          : `${metricLabel} में ${formatPct(momentumPct)} की नरमी दिखी — ${dips.length} Dip को ठीक करने से तेज़ रिकवरी संभव है।`,
      bullets: [
        `कुल ट्रेंड: ${metricLabel} शुरुआती औसत ${formatCompact(mean(firstSlice), currency)} से बढ़कर/बदलकर हाल ही में ${formatCompact(mean(lastSlice), currency)} पहुँचा (${formatPct(momentumPct)} गति)।`,
        `सबसे बड़ा Peak: ${formatFullDate(topPeak.date)} को ${formatCompact(topPeak.value, currency)} दर्ज हुआ (बेसलाइन से ${formatPct(topPeak.deltaVsBaseline)}), जिसका मुख्य चालक ${topPeak.driverSegment} रहा।`,
        `सबसे गंभीर Dip: ${formatFullDate(worstDip.date)} को घटकर ${formatCompact(worstDip.value, currency)} रह गया (${formatPct(worstDip.deltaVsBaseline)}), मुख्य रूप से ${worstDip.driverSegment} के कारण।`,
        topDriver
          ? `टॉप सेगमेंट: ${topDriver.name} का कुल योगदान ${topDriver.sharePct}% है${fastestGrower ? `, जबकि ${fastestGrower.name} सबसे तेज़ी से बढ़ा (${formatPct(fastestGrower.growthPct)})` : ''}।`
          : `उतार-चढ़ाव (Volatility): कुल ${series.length} अवधि में ${volatilityPct.toFixed(1)}% का औसत उतार-चढ़ाव रहा।`,
        correlations[0]
          ? `मुख्य संबंध (Correlation): ${correlations[0].label} का ${metricLabel} के साथ ${correlations[0].strength} ${correlations[0].direction === 'positive' ? 'सकारात्मक' : 'नकारात्मक'} संबंध है (r = ${correlations[0].r})।`
          : `भविष्य का अनुमान: अगली अवधि में अनुमानित ट्रेंड ${formatCompact(forecastSeries[series.length]?.forecast, currency)} की ओर है।`,
      ],
    },
  };

  return {
    schema,
    metricCol,
    dateCol,
    categoryCol,
    selectedCategory,
    isRateMetric,
    lowerBetter,
    series,
    forecastSeries,
    anomalies,
    peaks,
    dips,
    segmentStats,
    correlations,
    kpis: {
      totalValue: Number(totalValue.toFixed(2)),
      avgValue: Number(globalMean.toFixed(2)),
      momentumPct: Number(momentumPct.toFixed(1)),
      volatilityPct: Number(volatilityPct.toFixed(1)),
      peakCount: peaks.length,
      dipCount: dips.length,
      topPeak,
      worstDip,
      estimatedDipLoss: Number(estimatedDipLoss.toFixed(2)),
      pulseScore,
      nextForecast: forecastSeries[series.length]?.forecast ?? globalMean,
      trendSlope: Number(reg.slope.toFixed(2)),
      r2: Number(reg.r2.toFixed(2)),
    },
    executiveBrief,
  };
}

export function exportAnomaliesCSV(analysis, datasetName) {
  const rows = analysis.anomalies.map((a) => ({
    Type: a.type.toUpperCase(),
    Severity: a.severity.toUpperCase(),
    Date: a.date,
    Metric: analysis.metricCol,
    Value: a.value,
    Baseline: a.baseline,
    Delta_Pct: a.deltaVsBaseline,
    Z_Score: a.zScore,
    Primary_Driver: a.driverSegment,
    Driver_Share_Pct: a.driverSharePct,
    Insight: a.summary,
    Top_Action: a.actions[0] || '',
  }));
  const csv = Papa.unparse(rows);
  downloadBlob(csv, `${datasetName.toLowerCase().replace(/\s+/g, '-')}-trendpulse-insights.csv`, 'text/csv;charset=utf-8;');
}

export function exportExecutiveMarkdown(analysis, datasetName, currency = '', lang = 'en') {
  const brief = analysis.executiveBrief[lang] || analysis.executiveBrief.en;
  const lines = [
    `# TrendPulse Executive Report — ${datasetName}`,
    `> *Spotting Every Peak, Solving Every Dip.*`,
    ``,
    `**Metric Analyzed:** ${prettyLabel(analysis.metricCol)}`,
    `**Pulse Health Score:** ${analysis.kpis.pulseScore}/100`,
    `**Total / Avg:** ${formatCompact(analysis.kpis.totalValue, currency)} (${formatPct(analysis.kpis.momentumPct)} momentum)`,
    `**Peaks Detected:** ${analysis.kpis.peakCount} | **Dips Flagged:** ${analysis.kpis.dipCount}`,
    ``,
    `## Key Summary`,
    brief.headline,
    ``,
    ...brief.bullets.map((b) => `- ${b}`),
    ``,
    `## Top Recommended Actions`,
    ...analysis.kpis.worstDip.actions.map((a, i) => `${i + 1}. **[Solve Dip]** ${a}`),
    ...analysis.kpis.topPeak.actions.slice(0, 2).map((a, i) => `${i + 1}. **[Scale Peak]** ${a}`),
    ``,
    `---`,
    `*Generated automatically by TrendPulse Automated BI Engine.*`,
  ];
  downloadBlob(
    lines.join('\n'),
    `${datasetName.toLowerCase().replace(/\s+/g, '-')}-executive-brief.md`,
    'text/markdown;charset=utf-8;'
  );
}

export function downloadBlob(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
