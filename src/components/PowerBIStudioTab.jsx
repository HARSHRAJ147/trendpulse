import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  BarChart3,
  Columns,
  Filter,
  LayoutGrid,
  LineChart as LineIcon,
  PieChart as PieIcon,
  Pin,
  ScatterChart as ScatterIcon,
  Sparkles,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { toMonthKey } from '../lib/pnlEngine.js';
import { formatCompact, formatFull, prettyLabel } from '../lib/format.js';

const CHART_TYPES = [
  { id: 'bar', label: 'Bar', icon: BarChart3 },
  { id: 'line', label: 'Line', icon: LineIcon },
  { id: 'area', label: 'Area', icon: Activity },
  { id: 'composed', label: 'Combo', icon: Columns },
  { id: 'pie', label: 'Donut', icon: PieIcon },
  { id: 'scatter', label: 'Scatter', icon: ScatterIcon },
];

const PALETTE = ['#10B981', '#38BDF8', '#6366F1', '#F59E0B', '#F43F5E', '#14B8A6', '#A855F7', '#EC4899'];

function toNum(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string') {
    const n = Number(v.replace(/[$,₹€£%\s,]/g, ''));
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

function aggregateValues(arr, agg) {
  if (!arr.length) return 0;
  if (agg === 'SUM') return arr.reduce((a, b) => a + b, 0);
  if (agg === 'AVG') return arr.reduce((a, b) => a + b, 0) / arr.length;
  if (agg === 'MAX') return Math.max(...arr);
  if (agg === 'MIN') return Math.min(...arr);
  if (agg === 'COUNT') return arr.length;
  return arr.reduce((a, b) => a + b, 0);
}

function buildGroupedData({
  rows,
  xAxis,
  yMetric,
  yMetric2,
  agg,
  sortMode,
  topN,
  pnlModeFilter,
  profitCol,
}) {
  const isMonthAxis = xAxis === '__MONTH__';
  const buckets = new Map();

  rows.forEach((row, idx) => {
    // Filter by Profit / Loss slicer if active
    if (pnlModeFilter !== 'ALL' && profitCol) {
      const pVal = toNum(row[profitCol]);
      if (pnlModeFilter === 'PROFIT' && pVal < 0) return;
      if (pnlModeFilter === 'LOSS' && pVal >= 0) return;
    }

    let key = '';
    let label = '';
    let sortKey = idx;

    if (isMonthAxis) {
      const rawD = row.Date || row.date || Object.values(row)[0];
      const mk = toMonthKey(rawD, idx);
      key = mk.key;
      label = mk.shortLabel || mk.label;
      sortKey = mk.sortKey;
    } else {
      key = String(row[xAxis] ?? 'Unknown');
      label = key.length > 16 ? `${key.slice(0, 15)}…` : key;
      const d = new Date(key);
      sortKey = !Number.isNaN(d.getTime()) && /\d{4}/.test(key) ? d.getTime() : idx;
    }

    if (!buckets.has(key)) {
      buckets.set(key, { key, label, sortKey, y1: [], y2: [] });
    }
    const b = buckets.get(key);
    if (yMetric) b.y1.push(toNum(row[yMetric]));
    if (yMetric2) b.y2.push(toNum(row[yMetric2]));
  });

  let data = Array.from(buckets.values()).map((b) => ({
    name: b.label,
    fullKey: b.key,
    sortKey: b.sortKey,
    val1: Number(aggregateValues(b.y1, agg).toFixed(2)),
    val2: yMetric2 ? Number(aggregateValues(b.y2, agg).toFixed(2)) : 0,
  }));

  if (sortMode === 'NATURAL') {
    data.sort((a, b) => a.sortKey - b.sortKey);
  } else if (sortMode === 'DESC') {
    data.sort((a, b) => b.val1 - a.val1);
  } else if (sortMode === 'ASC') {
    data.sort((a, b) => a.val1 - b.val1);
  }

  if (topN !== 'ALL' && Number(topN) > 0) {
    data = data.slice(0, Number(topN));
  }

  return data;
}

function DynamicChartRenderer({
  config,
  data,
  currency,
  darkMode,
  height = 360,
  onClickSlice,
}) {
  const { chartType, yMetric, yMetric2 } = config;
  const gridStroke = darkMode ? 'rgba(148,163,184,0.1)' : 'rgba(15,23,42,0.08)';
  const tickColor = darkMode ? '#94A3B8' : '#64748B';
  const y1Label = prettyLabel(yMetric);
  const y2Label = yMetric2 ? prettyLabel(yMetric2) : '';

  const tooltipStyle = {
    background: darkMode ? '#0D1424' : '#ffffff',
    border: '1px solid rgba(148,163,184,0.22)',
    borderRadius: '12px',
    fontSize: '12px',
    color: darkMode ? '#F1F5F9' : '#0F172A',
  };

  if (!data.length) {
    return (
      <div className="h-[260px] flex items-center justify-center text-sm text-[var(--text-muted)]">
        No rows match the selected filters / slicers.
      </div>
    );
  }

  if (chartType === 'pie') {
    const pieData = data.map((d) => ({
      name: d.name,
      value: Math.abs(d.val1),
      raw: d.val1,
    }));
    return (
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(val, name, item) => [
              formatFull(item?.payload?.raw ?? val, currency),
              `${name} (${y1Label})`,
            ]}
          />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
          <Pie
            data={pieData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="48%"
            innerRadius="48%"
            outerRadius="78%"
            paddingAngle={2}
            onClick={(entry) => onClickSlice?.(entry?.name)}
            cursor="pointer"
          >
            {pieData.map((entry, idx) => (
              <Cell
                key={entry.name}
                fill={entry.raw < 0 ? '#F43F5E' : PALETTE[idx % PALETTE.length]}
              />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
    );
  }

  if (chartType === 'scatter') {
    const scatterData = data.map((d) => ({
      name: d.name,
      x: d.val1,
      y: yMetric2 ? d.val2 : d.val1,
    }));
    return (
      <ResponsiveContainer width="100%" height={height}>
        <ScatterChart margin={{ top: 16, right: 20, left: 0, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
          <XAxis
            type="number"
            dataKey="x"
            name={y1Label}
            tickFormatter={(v) => formatCompact(v, currency)}
            tick={{ fill: tickColor, fontSize: 11 }}
          />
          <YAxis
            type="number"
            dataKey="y"
            name={y2Label || y1Label}
            tickFormatter={(v) => formatCompact(v, currency)}
            tick={{ fill: tickColor, fontSize: 11 }}
            width={66}
          />
          <Tooltip
            cursor={{ strokeDasharray: '3 3' }}
            contentStyle={tooltipStyle}
            formatter={(val, name) => [formatFull(val, currency), name]}
          />
          <Scatter name={`${y1Label} vs ${y2Label || y1Label}`} data={scatterData} fill="#38BDF8">
            {scatterData.map((entry, idx) => (
              <Cell
                key={idx}
                fill={entry.x < 0 || entry.y < 0 ? '#F43F5E' : PALETTE[idx % PALETTE.length]}
              />
            ))}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
    );
  }

  if (chartType === 'line') {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ top: 14, right: 16, left: -2, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
          <XAxis dataKey="name" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={(v) => formatCompact(v, currency)} tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} width={66} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v, n) => [formatFull(v, currency), n]} />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
          <ReferenceLine y={0} stroke={tickColor} strokeOpacity={0.4} />
          <Line type="monotone" dataKey="val1" name={y1Label} stroke="#10B981" strokeWidth={2.7} dot={{ r: 4, fill: '#10B981' }} />
          {yMetric2 && (
            <Line type="monotone" dataKey="val2" name={y2Label} stroke="#38BDF8" strokeWidth={2.4} dot={{ r: 3.5, fill: '#38BDF8' }} />
          )}
        </LineChart>
      </ResponsiveContainer>
    );
  }

  if (chartType === 'area') {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={{ top: 14, right: 16, left: -2, bottom: 8 }}>
          <defs>
            <linearGradient id="pbiArea1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10B981" stopOpacity={0.38} />
              <stop offset="100%" stopColor="#10B981" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="pbiArea2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
          <XAxis dataKey="name" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={(v) => formatCompact(v, currency)} tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} width={66} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v, n) => [formatFull(v, currency), n]} />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
          <ReferenceLine y={0} stroke={tickColor} strokeOpacity={0.4} />
          <Area type="monotone" dataKey="val1" name={y1Label} stroke="#10B981" strokeWidth={2.4} fill="url(#pbiArea1)" />
          {yMetric2 && (
            <Area type="monotone" dataKey="val2" name={y2Label} stroke="#38BDF8" strokeWidth={2.2} fill="url(#pbiArea2)" />
          )}
        </AreaChart>
      </ResponsiveContainer>
    );
  }

  if (chartType === 'composed') {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={data} margin={{ top: 14, right: 16, left: -2, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
          <XAxis dataKey="name" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={(v) => formatCompact(v, currency)} tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} width={66} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v, n) => [formatFull(v, currency), n]} />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
          <ReferenceLine y={0} stroke={tickColor} strokeOpacity={0.45} />
          <Bar dataKey="val1" name={y1Label} radius={[8, 8, 0, 0]} maxBarSize={52} onClick={(d) => onClickSlice?.(d?.fullKey)} cursor="pointer">
            {data.map((entry, idx) => (
              <Cell key={idx} fill={entry.val1 < 0 ? '#F43F5E' : '#10B981'} />
            ))}
          </Bar>
          {yMetric2 ? (
            <Line type="monotone" dataKey="val2" name={y2Label} stroke="#38BDF8" strokeWidth={2.6} dot={{ r: 3.5, fill: '#38BDF8' }} />
          ) : (
            <Line type="monotone" dataKey="val1" name={`${y1Label} Trend`} stroke="#38BDF8" strokeWidth={2} dot={false} />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    );
  }

  // Default: Bar Chart
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 14, right: 16, left: -2, bottom: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
        <XAxis dataKey="name" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis tickFormatter={(v) => formatCompact(v, currency)} tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} width={66} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v, n) => [formatFull(v, currency), n]} />
        <Legend wrapperStyle={{ fontSize: '11px' }} />
        <ReferenceLine y={0} stroke={tickColor} strokeOpacity={0.45} />
        <Bar dataKey="val1" name={y1Label} radius={[8, 8, 0, 0]} maxBarSize={52} onClick={(d) => onClickSlice?.(d?.fullKey)} cursor="pointer">
          {data.map((entry, idx) => (
            <Cell key={idx} fill={entry.val1 < 0 ? '#F43F5E' : '#10B981'} />
          ))}
        </Bar>
        {yMetric2 && (
          <Bar dataKey="val2" name={y2Label} fill="#38BDF8" radius={[8, 8, 0, 0]} maxBarSize={52} />
        )}
      </BarChart>
    </ResponsiveContainer>
  );
}

export default function PowerBIStudioTab({
  dataset,
  schema,
  dateCol,
  categoryCol,
  profitCol,
  revenueCol,
  expenseCol,
  currency,
  darkMode,
}) {
  const [chartType, setChartType] = useState('composed');
  const [xAxis, setXAxis] = useState(categoryCol || '__MONTH__');
  const [yMetric, setYMetric] = useState(profitCol || revenueCol || schema.numericCols[0] || '');
  const [yMetric2, setYMetric2] = useState(
    expenseCol && expenseCol !== (profitCol || revenueCol) ? expenseCol : revenueCol && revenueCol !== profitCol ? revenueCol : ''
  );
  const [agg, setAgg] = useState('SUM');
  const [sortMode, setSortMode] = useState('NATURAL');
  const [topN, setTopN] = useState('ALL');
  const [pnlModeFilter, setPnlModeFilter] = useState('ALL'); // ALL | PROFIT | LOSS
  const [activeCatFilter, setActiveCatFilter] = useState('ALL');
  const [pinnedCards, setPinnedCards] = useState([]);

  // Reset axis/metrics gracefully whenever user swaps to a brand new uploaded file
  React.useEffect(() => {
    setXAxis(categoryCol || '__MONTH__');
    const primary = profitCol || revenueCol || schema.numericCols[0] || '';
    setYMetric(primary);
    setYMetric2(
      revenueCol && revenueCol !== primary
        ? revenueCol
        : expenseCol && expenseCol !== primary
        ? expenseCol
        : ''
    );
    setActiveCatFilter('ALL');
    setPnlModeFilter('ALL');
    setPinnedCards([]);
  }, [dataset.id, categoryCol, profitCol, revenueCol, expenseCol, schema.numericCols]);

  const catOptions = useMemo(() => {
    if (!categoryCol) return [];
    return Array.from(new Set(dataset.rows.map((r) => String(r[categoryCol] ?? '')).filter(Boolean)));
  }, [dataset.rows, categoryCol]);

  const slicedRows = useMemo(() => {
    if (!categoryCol || activeCatFilter === 'ALL') return dataset.rows;
    return dataset.rows.filter((r) => String(r[categoryCol] ?? '') === activeCatFilter);
  }, [dataset.rows, categoryCol, activeCatFilter]);

  const chartData = useMemo(
    () =>
      buildGroupedData({
        rows: slicedRows,
        xAxis,
        yMetric,
        yMetric2,
        agg,
        sortMode,
        topN,
        pnlModeFilter,
        profitCol,
      }),
    [slicedRows, xAxis, yMetric, yMetric2, agg, sortMode, topN, pnlModeFilter, profitCol]
  );

  // Instant summary stats of the currently plotted chart
  const quickStats = useMemo(() => {
    if (!chartData.length) return null;
    const sorted = [...chartData].sort((a, b) => b.val1 - a.val1);
    const highest = sorted[0];
    const lowest = sorted[sorted.length - 1];
    const total = chartData.reduce((s, d) => s + d.val1, 0);
    const negCount = chartData.filter((d) => d.val1 < 0).length;
    return { highest, lowest, total, negCount, posCount: chartData.length - negCount };
  }, [chartData]);

  const handlePinVisual = () => {
    const id = `pin-${Date.now()}`;
    const title = `${agg} of ${prettyLabel(yMetric)}${yMetric2 ? ` & ${prettyLabel(yMetric2)}` : ''} by ${
      xAxis === '__MONTH__' ? 'Month' : prettyLabel(xAxis)
    }`;
    setPinnedCards((prev) => [
      {
        id,
        title,
        config: { chartType, xAxis, yMetric, yMetric2, agg, sortMode, topN, pnlModeFilter },
        data: chartData,
      },
      ...prev.slice(0, 5),
    ]);
  };

  const xAxisOptions = [
    { value: '__MONTH__', label: 'Month (Auto Monthly)' },
    ...(dateCol ? [{ value: dateCol, label: `${prettyLabel(dateCol)} (Exact Dates)` }] : []),
    ...schema.categoryCols.map((c) => ({ value: c, label: prettyLabel(c) })),
  ];

  return (
    <div className="space-y-6">
      {/* Power BI Interactive Header & Quick Slicers */}
      <div className="rounded-3xl glass-panel p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-400 mb-1">
            <LayoutGrid className="w-3.5 h-3.5" /> Power BI Visual Studio
          </div>
          <h2 className="font-display text-xl font-bold text-[var(--text)]">
            Interactive Graph Builder — {dataset.name}
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Change chart types live, swap X/Y axes, switch Profit vs Loss slicers, and pin custom visuals to your board!
          </p>
        </div>

        {/* Cross-Filter Slicer Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-[var(--text-muted)]" />
          {[
            { id: 'ALL', label: 'All Data' },
            { id: 'PROFIT', label: 'Profit Only' },
            { id: 'LOSS', label: 'Loss Only' },
          ].map((s) => (
            <button
              key={s.id}
              disabled={s.id !== 'ALL' && !profitCol}
              onClick={() => setPnlModeFilter(s.id)}
              title={s.id !== 'ALL' && !profitCol ? 'Available when a Profit column exists' : ''}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all disabled:opacity-35 ${
                pnlModeFilter === s.id
                  ? s.id === 'LOSS'
                    ? 'bg-rose-500/20 text-rose-400 border-rose-500/45'
                    : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/45'
                  : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category Slicer Bar (Power BI style clickable chips) */}
      {catOptions.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mr-1">
            {prettyLabel(categoryCol)} Slicer:
          </span>
          <button
            onClick={() => setActiveCatFilter('ALL')}
            className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all ${
              activeCatFilter === 'ALL'
                ? 'bg-sky-500 text-slate-950 border-sky-400 font-bold'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]'
            }`}
          >
            All ({catOptions.length})
          </button>
          {catOptions.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCatFilter((prev) => (prev === cat ? 'ALL' : cat))}
              className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all ${
                activeCatFilter === cat
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-emerald-500/45'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* MAIN POWER BI WORKSPACE: Left Fields Panel + Right Interactive Canvas */}
      <div className="grid xl:grid-cols-12 gap-6 items-start">
        {/* Left Visualizations & Fields Well */}
        <div className="xl:col-span-4 rounded-3xl glass-panel p-5 space-y-5">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2.5">
              1. Visualizations (Switch Graph)
            </div>
            <div className="grid grid-cols-3 gap-2">
              {CHART_TYPES.map((ct) => {
                const active = chartType === ct.id;
                return (
                  <button
                    key={ct.id}
                    onClick={() => setChartType(ct.id)}
                    className={`flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-2xl border text-[11px] font-bold transition-all ${
                      active
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400 shadow-glowPeak'
                        : 'bg-[var(--surface-2)]/60 border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-slate-500/50'
                    }`}
                  >
                    <ct.icon className="w-5 h-5" />
                    <span>{ct.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-[var(--border)]">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              2. Data Fields &amp; Axes
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--text)]">X-Axis / Group By</span>
              <select
                value={xAxis}
                onChange={(e) => setXAxis(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs font-semibold text-[var(--text)] focus:outline-none focus:border-emerald-500"
              >
                {xAxisOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--text)]">Primary Metric (Y-Axis)</span>
              <select
                value={yMetric}
                onChange={(e) => setYMetric(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs font-semibold text-[var(--text)] focus:outline-none focus:border-emerald-500"
              >
                {schema.numericCols.map((c) => (
                  <option key={c} value={c}>
                    {prettyLabel(c)}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--text)]">Compare With (Optional)</span>
              <select
                value={yMetric2}
                onChange={(e) => setYMetric2(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs font-semibold text-[var(--text)] focus:outline-none focus:border-emerald-500"
              >
                <option value="">None (Single Series)</option>
                {schema.numericCols.map((c) => (
                  <option key={c} value={c}>
                    {prettyLabel(c)}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-[var(--text-muted)]">Calc</span>
                <select
                  value={agg}
                  onChange={(e) => setAgg(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-2 py-2 text-[11px] font-bold text-[var(--text)]"
                >
                  {['SUM', 'AVG', 'MAX', 'MIN', 'COUNT'].map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-[var(--text-muted)]">Sort</span>
                <select
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-2 py-2 text-[11px] font-bold text-[var(--text)]"
                >
                  <option value="NATURAL">Default</option>
                  <option value="DESC">High → Low</option>
                  <option value="ASC">Low → High</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-[var(--text-muted)]">Show</span>
                <select
                  value={topN}
                  onChange={(e) => setTopN(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-2 py-2 text-[11px] font-bold text-[var(--text)]"
                >
                  <option value="ALL">All</option>
                  <option value="5">Top 5</option>
                  <option value="10">Top 10</option>
                </select>
              </label>
            </div>
          </div>

          <button
            onClick={handlePinVisual}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold shadow-lg shadow-sky-500/20 transition-all"
          >
            <Pin className="w-4 h-4" /> Pin Visual to My Custom Board
          </button>
        </div>

        {/* Right Live Chart Canvas */}
        <div className="xl:col-span-8 space-y-4">
          <div className="rounded-3xl glass-panel p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[var(--text)]">
                  {agg} of {prettyLabel(yMetric)}
                  {yMetric2 ? ` vs ${prettyLabel(yMetric2)}` : ''}
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Grouped by {xAxis === '__MONTH__' ? 'Month' : prettyLabel(xAxis)} • {chartData.length} items
                  {activeCatFilter !== 'ALL' ? ` • Filtered: ${activeCatFilter}` : ''}
                </p>
              </div>
              {activeCatFilter !== 'ALL' && (
                <button
                  onClick={() => setActiveCatFilter('ALL')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-400 text-[11px] font-bold"
                >
                  <X className="w-3 h-3" /> Clear Filter
                </button>
              )}
            </div>

            <DynamicChartRenderer
              config={{ chartType, yMetric, yMetric2 }}
              data={chartData}
              currency={currency}
              darkMode={darkMode}
              height={370}
              onClickSlice={(val) => {
                if (xAxis === categoryCol && val) {
                  setActiveCatFilter((prev) => (prev === val ? 'ALL' : val));
                }
              }}
            />
          </div>

          {/* Auto-Insight Bar beneath active graph */}
          {quickStats && (
            <div className="grid sm:grid-cols-4 gap-3">
              <div className="rounded-2xl glass-panel p-3.5">
                <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Total ({agg})</div>
                <div className="font-mono text-base font-bold text-[var(--text)] mt-0.5">
                  {formatCompact(quickStats.total, currency)}
                </div>
              </div>
              <div className="rounded-2xl glass-panel p-3.5 border border-emerald-500/25">
                <div className="text-[10px] font-bold uppercase text-emerald-400">Highest</div>
                <div className="font-mono text-sm font-bold text-emerald-400 mt-0.5 truncate">
                  {quickStats.highest.name}: {formatCompact(quickStats.highest.val1, currency)}
                </div>
              </div>
              <div className="rounded-2xl glass-panel p-3.5 border border-rose-500/25">
                <div className="text-[10px] font-bold uppercase text-rose-400">Lowest</div>
                <div className="font-mono text-sm font-bold text-rose-400 mt-0.5 truncate">
                  {quickStats.lowest.name}: {formatCompact(quickStats.lowest.val1, currency)}
                </div>
              </div>
              <div className="rounded-2xl glass-panel p-3.5">
                <div className="text-[10px] font-bold uppercase text-sky-400">Pos / Neg Split</div>
                <div className="font-mono text-sm font-bold text-[var(--text)] mt-0.5">
                  <span className="text-emerald-400">{quickStats.posCount}</span> /{' '}
                  <span className="text-rose-400">{quickStats.negCount}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* PINNED CUSTOM POWER BI DASHBOARD BOARD */}
      {pinnedCards.length > 0 && (
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2 font-display text-lg font-bold text-[var(--text)]">
              <Sparkles className="w-5 h-5 text-emerald-400" />
              My Custom Pinned Dashboard ({pinnedCards.length})
            </div>
            <button
              onClick={() => setPinnedCards([])}
              className="text-xs font-semibold text-rose-400 hover:underline"
            >
              Clear All
            </button>
          </div>
          <div className="grid md:grid-cols-2 gap-5">
            {pinnedCards.map((card) => (
              <div key={card.id} className="rounded-3xl glass-panel p-5">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <TrendingUp className="w-4 h-4 text-sky-400 shrink-0" />
                    <h4 className="font-display text-sm font-bold text-[var(--text)] truncate">
                      {card.title}
                    </h4>
                  </div>
                  <button
                    onClick={() => setPinnedCards((prev) => prev.filter((c) => c.id !== card.id))}
                    className="p-1.5 rounded-lg hover:bg-rose-500/15 text-[var(--text-muted)] hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <DynamicChartRenderer
                  config={card.config}
                  data={card.data}
                  currency={currency}
                  darkMode={darkMode}
                  height={240}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
