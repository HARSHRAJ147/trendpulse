export function formatCompact(value, prefix = '') {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  const num = Number(value);
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}${prefix}${(abs / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${sign}${prefix}${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 10_000) return `${sign}${prefix}${(abs / 1_000).toFixed(1)}K`;
  if (abs >= 100) return `${sign}${prefix}${Math.round(abs).toLocaleString()}`;
  return `${sign}${prefix}${abs.toFixed(abs % 1 === 0 ? 0 : 2)}`;
}

export function formatFull(value, prefix = '') {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  const num = Number(value);
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  const formatted =
    abs >= 100
      ? Math.round(abs).toLocaleString()
      : abs.toLocaleString(undefined, { maximumFractionDigits: 2 });
  return `${sign}${prefix}${formatted}`;
}

export function formatPct(value, showSign = true) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  const num = Number(value);
  const sign = showSign && num > 0 ? '+' : '';
  return `${sign}${num.toFixed(1)}%`;
}

export function prettyLabel(col) {
  if (!col) return '';
  return String(col)
    .replace(/_/g, ' ')
    .replace(/\bPct\b/gi, '%')
    .replace(/\bRev\b/gi, 'Revenue')
    .trim();
}

export function formatShortDate(raw) {
  if (!raw) return '';
  const str = String(raw);
  const d = new Date(str);
  if (!Number.isNaN(d.getTime()) && /\d{4}/.test(str)) {
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
  return str.length > 12 ? str.slice(0, 12) : str;
}

export function formatFullDate(raw) {
  if (!raw) return '';
  const str = String(raw);
  const d = new Date(str);
  if (!Number.isNaN(d.getTime()) && /\d{4}/.test(str)) {
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  return str;
}

export function isLowerBetterMetric(metricName = '') {
  const m = String(metricName).toLowerCase();
  return /churn|defect|return|cost|expense|cac|loss|cancel|refund|downtime|delay|latency|error|bounce/.test(m);
}

export function guessCurrency(metricName = '', fallback = '') {
  const m = String(metricName).toLowerCase();
  if (/pct|percent|rate|ratio|score|units|orders|users|signups|count|qty|quantity|returns/.test(m)) return '';
  return fallback;
}
