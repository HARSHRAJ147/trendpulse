import React, { useMemo, useState } from 'react';
import {
  Area,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bot,
  CheckCircle2,
  Columns,
  Download,
  Film,
  Folder,
  FolderOpen,
  FolderPlus,
  Languages,
  LineChart as LineIcon,
  Minus,
  PieChart as PieIcon,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { buildFolderReport } from '../lib/monthlyFolderEngine.js';
import { exportMonthlyPnLCSV } from '../lib/pnlEngine.js';
import { formatCompact, formatFull, formatPct, prettyLabel } from '../lib/format.js';

export default function DataFoldersTab({
  activeDataset,
  uploadedDatasets = [],
  currencyOverride = '₹',
  darkMode,
  onSelectFolder,
  onOpenNewFolder,
  onDeleteCustomFolder,
  onJumpToTab,
}) {
  const [lang, setLang] = useState('hi');
  const [biMetric, setBiMetric] = useState('net'); // 'net' | 'price' | 'compare'
  const [chartType, setChartType] = useState('combo'); // 'combo' | 'bar' | 'line' | 'area' | 'pie'
  const [monthFilter, setMonthFilter] = useState('all'); // 'all' | 'issues' | 'up' | 'down'
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [focusedMonthKey, setFocusedMonthKey] = useState(null); // null = full-year analysis in side panel

  const allFolders = useMemo(() => {
    return uploadedDatasets.map((d) => ({ ...d, isCustom: true }));
  }, [uploadedDatasets]);

  // Slice active dataset rows by category chip if selected
  const activeCatCol = activeDataset?.defaultCategoryCol;
  const categories = useMemo(() => {
    if (!activeCatCol || !activeDataset?.rows?.length) return [];
    return Array.from(new Set(activeDataset.rows.map((r) => String(r[activeCatCol] ?? '')).filter(Boolean)));
  }, [activeDataset, activeCatCol]);

  const effectiveDataset = useMemo(() => {
    if (!activeDataset || selectedCategory === 'ALL' || !activeCatCol) return activeDataset;
    return {
      ...activeDataset,
      rows: activeDataset.rows.filter((r) => String(r[activeCatCol] ?? '') === selectedCategory),
    };
  }, [activeDataset, selectedCategory, activeCatCol]);

  const report = useMemo(
    () => buildFolderReport(effectiveDataset, currencyOverride),
    [effectiveDataset, currencyOverride]
  );

  // Full report (for donut category share even when sliced)
  const fullReport = useMemo(
    () => buildFolderReport(activeDataset, currencyOverride),
    [activeDataset, currencyOverride]
  );

  React.useEffect(() => {
    setSelectedCategory('ALL');
    setMonthFilter('all');
    setFocusedMonthKey(null);
  }, [activeDataset?.id]);

  if (!report || !fullReport) return null;

  const currency = report.currency;
  const gridStroke = darkMode ? 'rgba(148,163,184,0.1)' : 'rgba(15,23,42,0.08)';
  const tickColor = darkMode ? '#94A3B8' : '#64748B';

  const filteredMonths = report.months.filter((m) => {
    if (monthFilter === 'issues') return m.severity === 'critical' || m.severity === 'issue' || m.severity === 'watch';
    if (monthFilter === 'up') return m.priceDirection === 'up';
    if (monthFilter === 'down') return m.priceDirection === 'down';
    return true;
  });

  const donutData = (fullReport.pnl.categories || []).slice(0, 6).map((c) => ({
    name: c.name,
    value: Math.abs(c.profit || c.revenue),
    rawProfit: c.profit,
    revenue: c.revenue,
  }));

  const tooltipStyle = {
    background: darkMode ? '#0D1424' : '#ffffff',
    border: '1px solid rgba(148,163,184,0.2)',
    borderRadius: '12px',
    fontSize: '12px',
  };

  const isCustomActive = uploadedDatasets.some((d) => d.id === activeDataset.id);

  return (
    <div className="space-y-6">
      {/* 1. CLEAN VISUAL FOLDER SHELF ("Apna Data Folder Chunein ya Naya Banayein") */}
      <div className="rounded-3xl glass-panel p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--text)] flex items-center gap-2">
              <FolderOpen className="w-5 h-5 text-amber-400" />
              {lang === 'hi' ? 'आपके Data Folders' : 'Your Data Folders'}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {lang === 'hi'
                ? 'किसी भी folder पर क्लिक करें — उसी के अंदर Monthly दिक्कत, Price बदलाव और Power BI Dashboard साथ में दिखेगा।'
                : 'Select any folder to inspect its monthly issues, price trends, and embedded Power BI dashboard together.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-0.5">
              <button
                onClick={() => setLang('hi')}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${
                  lang === 'hi' ? 'bg-amber-400 text-slate-950' : 'text-[var(--text-muted)]'
                }`}
              >
                <Languages className="w-3.5 h-3.5" /> हिंदी
              </button>
              <button
                onClick={() => setLang('en')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${
                  lang === 'en' ? 'bg-amber-400 text-slate-950' : 'text-[var(--text-muted)]'
                }`}
              >
                EN
              </button>
            </div>
            <button
              onClick={() => onOpenNewFolder('upload')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold shadow-lg shadow-emerald-500/20"
            >
              <FolderPlus className="w-4 h-4" />
              <span>{lang === 'hi' ? '+ नया Folder' : '+ New Folder'}</span>
            </button>
          </div>
        </div>

        {/* Folder Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {allFolders.map((folder) => {
            const active = folder.id === activeDataset.id;
            return (
              <div
                key={folder.id}
                onClick={() => onSelectFolder(folder.id)}
                className={`group relative cursor-pointer rounded-2xl border p-4 transition-all ${
                  active
                    ? 'border-amber-400/70 bg-amber-400/[0.08] shadow-lg shadow-amber-500/10'
                    : 'border-[var(--border)] bg-[var(--surface-2)]/50 hover:border-amber-400/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-2.5">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      active
                        ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                        : 'bg-[var(--surface)] text-amber-400 border border-[var(--border)]'
                    }`}
                  >
                    {active ? <FolderOpen className="w-5 h-5" /> : <Folder className="w-5 h-5" />}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        folder.isCustom
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-sky-500/15 text-sky-400'
                      }`}
                    >
                      {folder.isCustom ? 'My File' : folder.badge}
                    </span>
                    {folder.isCustom && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteCustomFolder(folder.id);
                        }}
                        title="Delete Folder"
                        className="p-1 rounded-lg hover:bg-rose-500/20 text-[var(--text-muted)] hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="font-display font-bold text-sm text-[var(--text)] truncate">
                  {folder.name}
                </div>
                <div className="text-[11px] font-mono text-[var(--text-muted)] mt-0.5">
                  {folder.rows.length} rows
                </div>
              </div>
            );
          })}

          {/* Create / Put Data Folder Tile */}
          <button
            onClick={() => onOpenNewFolder('manual')}
            className="rounded-2xl border-2 border-dashed border-[var(--border)] hover:border-emerald-400/60 bg-[var(--surface-2)]/25 p-4 flex flex-col items-center justify-center gap-1.5 text-[var(--text-muted)] hover:text-emerald-400 transition-all min-h-[108px]"
          >
            <FolderPlus className="w-6 h-6" />
            <span className="text-xs font-bold">
              {lang === 'hi' ? 'अपना Data डालें (Upload / Paste)' : 'Add Your Own Data'}
            </span>
          </button>
        </div>
      </div>

      {/* 2. ACTIVE FOLDER SUMMARY BAR */}
      <div className="rounded-3xl border border-amber-400/25 bg-gradient-to-r from-amber-500/[0.06] via-[var(--surface)]/90 to-emerald-500/[0.06] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-xl font-bold text-[var(--text)]">
              📁 {activeDataset.name}
            </span>
            {isCustomActive && (
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">
                Saved Folder
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="font-mono font-bold text-emerald-400">
              Net: {report.pnl.kpis.netProfit >= 0 ? '+' : ''}
              {formatCompact(report.pnl.kpis.netProfit, currency)}
            </span>
            <span className="text-[var(--text-muted)]">•</span>
            <span className="font-semibold text-rose-400">
              {report.issueMonths.length} {lang === 'hi' ? 'महीनों में दिक्कत' : 'Issue Month(s)'}
            </span>
            <span className="text-[var(--text-muted)]">•</span>
            <span className="font-semibold text-emerald-400">
              Price ↑ {report.priceUpMonths} mo
            </span>
            <span className="font-semibold text-rose-400">
              Price ↓ {report.priceDownMonths} mo
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onJumpToTab('ai')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 text-white text-xs font-bold"
          >
            <Bot className="w-3.5 h-3.5" /> Ask AI
          </button>
          <button
            onClick={() => onJumpToTab('video')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold"
          >
            <Film className="w-3.5 h-3.5" /> Video
          </button>
          <button
            onClick={() => exportMonthlyPnLCSV(report.pnl, activeDataset.name)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs font-semibold text-[var(--text)] hover:border-emerald-400/50"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" /> CSV
          </button>
        </div>
      </div>

      {/* 3. EMBEDDED POWER BI DASHBOARD INSIDE THE FOLDER */}
      <div className="rounded-3xl glass-panel p-5 sm:p-6 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-400">
              <BarChart3 className="w-3.5 h-3.5" />
              {lang === 'hi' ? 'Power BI Live Dashboard (इसी Folder के अंदर)' : 'Embedded Power BI Dashboard'}
            </div>
            <h3 className="font-display text-lg font-bold text-[var(--text)] mt-0.5">
              {biMetric === 'price'
                ? `${report.priceLabel} — Monthly Movement`
                : biMetric === 'compare'
                ? lang === 'hi' ? 'Monthly Revenue बनाम Cost' : 'Monthly Revenue vs Cost'
                : lang === 'hi' ? 'Monthly Profit बनाम Loss' : 'Monthly Profit vs Loss'}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Metric Toggle */}
            <div className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-0.5">
              {[
                { id: 'net', label: 'Profit/Loss' },
                { id: 'price', label: 'Price Trend' },
                { id: 'compare', label: 'Rev vs Cost' },
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setBiMetric(m.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                    biMetric === m.id ? 'bg-sky-500 text-slate-950' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Graph Type Switcher */}
            <div className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-0.5">
              {[
                { id: 'combo', icon: Columns, title: 'Combo' },
                { id: 'bar', icon: BarChart3, title: 'Bar' },
                { id: 'line', icon: LineIcon, title: 'Line' },
                { id: 'area', icon: Activity, title: 'Area' },
                { id: 'pie', icon: PieIcon, title: 'Donut' },
              ].map((ct) => (
                <button
                  key={ct.id}
                  onClick={() => setChartType(ct.id)}
                  title={ct.title}
                  className={`p-1.5 rounded-lg transition-all ${
                    chartType === ct.id ? 'bg-emerald-500 text-slate-950' : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  <ct.icon className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Category Slicer Pills */}
        {categories.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mr-1">
              {prettyLabel(activeCatCol)} Filter:
            </span>
            <button
              onClick={() => setSelectedCategory('ALL')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                selectedCategory === 'ALL'
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                  : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)]'
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory((prev) => (prev === cat ? 'ALL' : cat))}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all ${
                  selectedCategory === cat
                    ? 'bg-sky-500 text-slate-950 border-sky-400 font-bold'
                    : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* 2-Panel Power BI Visual Grid + Sticky Live Side Analysis Panel */}
        <div className="grid xl:grid-cols-12 gap-5 pt-1 items-start">
          <div className="xl:col-span-8 space-y-4">
            <div className="h-[320px] rounded-2xl border border-[var(--border)] bg-[var(--bg)]/45 p-3">
              {chartType === 'pie' ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Tooltip
                      formatter={(v, n, item) => [formatFull(item?.payload?.raw ?? v, currency), n]}
                      contentStyle={tooltipStyle}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Pie
                      data={report.months.map((m) => ({
                        name: m.shortLabel,
                        value: Math.abs(biMetric === 'price' ? m.price : m.net),
                        raw: biMetric === 'price' ? m.price : m.net,
                        key: m.key,
                      }))}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="48%"
                      innerRadius="45%"
                      outerRadius="78%"
                      paddingAngle={2}
                      onClick={(d) => d?.key && setFocusedMonthKey(d.key)}
                      cursor="pointer"
                    >
                      {report.months.map((m, idx) => (
                        <Cell
                          key={m.key}
                          fill={
                            biMetric === 'net' && m.net < 0
                              ? '#F43F5E'
                              : ['#10B981', '#38BDF8', '#6366F1', '#F59E0B', '#14B8A6'][idx % 5]
                          }
                        />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={report.months}
                    margin={{ top: 12, right: 14, left: -4, bottom: 4 }}
                    onClick={(st) => {
                      if (st?.activePayload?.[0]?.payload?.key) {
                        setFocusedMonthKey(st.activePayload[0].payload.key);
                      }
                    }}
                  >
                    <defs>
                      <linearGradient id="fldArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={biMetric === 'price' ? '#38BDF8' : '#10B981'} stopOpacity={0.35} />
                        <stop offset="100%" stopColor={biMetric === 'price' ? '#38BDF8' : '#10B981'} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis dataKey="shortLabel" tick={{ fill: tickColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={(v) => formatCompact(v, currency)} tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} width={64} />
                    <Tooltip
                      formatter={(v, n) => [formatFull(v, currency), n]}
                      contentStyle={tooltipStyle}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    {biMetric === 'net' && <ReferenceLine y={0} stroke={tickColor} strokeOpacity={0.45} />}

                    {biMetric === 'compare' ? (
                      <>
                        <Bar dataKey="revenue" name="Revenue" fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={28} cursor="pointer" />
                        <Bar dataKey="expense" name="Cost" fill="#F43F5E" radius={[6, 6, 0, 0]} maxBarSize={28} cursor="pointer" />
                        <Line type="monotone" dataKey="net" name="Net P&L" stroke="#38BDF8" strokeWidth={2.3} dot={{ r: 3 }} />
                      </>
                    ) : biMetric === 'price' ? (
                      chartType === 'bar' ? (
                        <Bar dataKey="price" name={report.priceLabel} radius={[8, 8, 0, 0]} maxBarSize={38} cursor="pointer">
                          {report.months.map((m) => (
                            <Cell
                              key={m.key}
                              fill={m.priceDirection === 'up' ? '#10B981' : m.priceDirection === 'down' ? '#F43F5E' : '#38BDF8'}
                              stroke={focusedMonthKey === m.key ? '#FFFFFF' : 'none'}
                              strokeWidth={focusedMonthKey === m.key ? 2 : 0}
                            />
                          ))}
                        </Bar>
                      ) : chartType === 'area' ? (
                        <Area type="monotone" dataKey="price" name={report.priceLabel} stroke="#38BDF8" strokeWidth={2.6} fill="url(#fldArea)" />
                      ) : (
                        <>
                          {chartType === 'combo' && (
                            <Bar dataKey="price" name={report.priceLabel} fill="#38BDF8" fillOpacity={0.35} radius={[6, 6, 0, 0]} maxBarSize={36} cursor="pointer" />
                          )}
                          <Line type="monotone" dataKey="price" name="Price Trend" stroke="#38BDF8" strokeWidth={2.8} dot={{ r: 4, fill: '#38BDF8' }} />
                        </>
                      )
                    ) : chartType === 'area' ? (
                      <Area type="monotone" dataKey="net" name="Net P&L" stroke="#10B981" strokeWidth={2.6} fill="url(#fldArea)" />
                    ) : chartType === 'line' ? (
                      <Line type="monotone" dataKey="net" name="Net P&L" stroke="#10B981" strokeWidth={2.8} dot={{ r: 4, fill: '#10B981' }} />
                    ) : (
                      <>
                        <Bar dataKey="net" name="Net P&L" radius={[8, 8, 0, 0]} maxBarSize={38} cursor="pointer">
                          {report.months.map((m) => (
                            <Cell
                              key={m.key}
                              fill={m.net < 0 ? '#F43F5E' : '#10B981'}
                              stroke={focusedMonthKey === m.key ? '#FFFFFF' : 'none'}
                              strokeWidth={focusedMonthKey === m.key ? 2 : 0}
                            />
                          ))}
                        </Bar>
                        {chartType === 'combo' && (
                          <Line type="monotone" dataKey="price" name={report.priceLabel} stroke="#F59E0B" strokeWidth={2.2} dot={{ r: 3 }} />
                        )}
                      </>
                    )}
                  </ComposedChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Category Share Donut below main graph */}
            <div className="h-[220px] rounded-2xl border border-[var(--border)] bg-[var(--bg)]/45 p-3 flex flex-col">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] px-1 mb-1">
                {activeCatCol ? `${prettyLabel(activeCatCol)} Share (Click to Slice)` : 'Monthly Profit vs Loss Split'}
              </div>
              <div className="flex-1 min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Tooltip
                      formatter={(v, n, item) => [formatFull(item?.payload?.rawProfit ?? v, currency), n]}
                      contentStyle={tooltipStyle}
                    />
                    <Legend wrapperStyle={{ fontSize: '10px' }} />
                    <Pie
                      data={
                        donutData.length
                          ? donutData
                          : [
                              { name: 'Profit Months', value: fullReport.pnl.kpis.profitMonthsCount || 1, rawProfit: fullReport.pnl.kpis.totalProfitSum },
                              { name: 'Loss Months', value: fullReport.pnl.kpis.lossMonthsCount, rawProfit: -fullReport.pnl.kpis.totalLossSum },
                            ]
                      }
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="48%"
                      innerRadius="44%"
                      outerRadius="76%"
                      paddingAngle={2}
                      onClick={(d) => {
                        if (activeCatCol && d?.name) {
                          setSelectedCategory((prev) => (prev === d.name ? 'ALL' : d.name));
                        }
                      }}
                      cursor="pointer"
                    >
                      {(donutData.length ? donutData : [{ rawProfit: 1 }, { rawProfit: -1 }]).map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={entry.rawProfit < 0 ? '#F43F5E' : ['#10B981', '#38BDF8', '#6366F1', '#F59E0B'][idx % 4]}
                        />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* RIGHT: LIVE SIDE-BY-SIDE DASHBOARD ANALYSIS PANEL */}
          {(() => {
            const focusedMonth = focusedMonthKey ? report.months.find((x) => x.key === focusedMonthKey) : null;
            return (
              <div className="xl:col-span-4 rounded-2xl border border-sky-500/30 bg-gradient-to-b from-slate-900/90 via-[var(--surface)]/95 to-slate-950/90 p-5 space-y-4 shadow-xl">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-400">
                      <Bot className="w-3.5 h-3.5" />
                      {lang === 'hi' ? 'साइड लाइव विश्लेषण' : 'Live Side Analysis'}
                    </div>
                    <h4 className="font-display text-lg font-bold text-[var(--text)] mt-0.5">
                      {focusedMonth
                        ? focusedMonth.label
                        : lang === 'hi'
                        ? `पूरे ${report.months.length} महीने का विश्लेषण`
                        : `Full ${report.months.length}-Month Summary`}
                    </h4>
                  </div>
                  {focusedMonth && (
                    <button
                      onClick={() => setFocusedMonthKey(null)}
                      className="text-[10px] font-bold px-2 py-1 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-sky-400 hover:border-sky-400"
                    >
                      {lang === 'hi' ? 'पूरा साल' : 'Full Year'}
                    </button>
                  )}
                </div>

                {/* Clickable 12-Month Mini Calendar Strip */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    {lang === 'hi' ? 'महीना चुनें (क्लिक करें):' : 'Click Any Month:'}
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {report.months.map((m) => {
                      const isSel = focusedMonthKey === m.key;
                      const dotCls =
                        m.severity === 'critical'
                          ? 'bg-rose-600 text-white'
                          : m.net < 0
                          ? 'bg-rose-500/35 text-rose-200 border border-rose-500/50'
                          : m.severity === 'watch'
                          ? 'bg-amber-500/25 text-amber-300 border border-amber-500/40'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35';
                      return (
                        <button
                          key={m.key}
                          onClick={() => setFocusedMonthKey(isSel ? null : m.key)}
                          title={`${m.label}: ${formatCompact(m.net, currency)}`}
                          className={`rounded-lg py-1.5 text-[10px] font-mono font-bold transition-all ${dotCls} ${
                            isSel ? 'ring-2 ring-white scale-105' : 'hover:scale-105'
                          }`}
                        >
                          {m.shortLabel.slice(0, 3)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {focusedMonth ? (
                  <div className="space-y-3 pt-1">
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-xl bg-[var(--surface-2)]/70 border border-[var(--border)] p-3">
                        <div className="text-[10px] text-[var(--text-muted)]">Net P&amp;L</div>
                        <div className={`font-mono text-base font-bold mt-0.5 ${focusedMonth.net >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {focusedMonth.net >= 0 ? '+' : ''}
                          {formatCompact(focusedMonth.net, currency)}
                        </div>
                      </div>
                      <div className="rounded-xl bg-[var(--surface-2)]/70 border border-[var(--border)] p-3">
                        <div className="text-[10px] text-[var(--text-muted)]">Price Trend</div>
                        <div
                          className={`font-mono text-sm font-bold mt-0.5 ${
                            focusedMonth.priceDirection === 'up'
                              ? 'text-emerald-400'
                              : focusedMonth.priceDirection === 'down'
                              ? 'text-rose-400'
                              : 'text-sky-400'
                          }`}
                        >
                          {formatCompact(focusedMonth.price, currency)} ({formatPct(focusedMonth.priceDeltaPct)})
                        </div>
                      </div>
                      <div className="rounded-xl bg-[var(--surface-2)]/70 border border-[var(--border)] p-3">
                        <div className="text-[10px] text-[var(--text-muted)]">Revenue</div>
                        <div className="font-mono text-sm font-bold text-[var(--text)] mt-0.5">
                          {formatCompact(focusedMonth.revenue, currency)}
                        </div>
                      </div>
                      <div className="rounded-xl bg-[var(--surface-2)]/70 border border-[var(--border)] p-3">
                        <div className="text-[10px] text-[var(--text-muted)]">Margin %</div>
                        <div className={`font-mono text-sm font-bold mt-0.5 ${focusedMonth.marginPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {formatPct(focusedMonth.marginPct)}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/55 p-3.5 space-y-1.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                        {lang === 'hi' ? 'इस महीने का विश्लेषण' : 'Month Diagnosis'}
                      </div>
                      {(lang === 'hi' ? focusedMonth.issuesHi : focusedMonth.issuesEn).map((line, i) => (
                        <p key={i} className="text-xs text-[var(--text)]/90 leading-relaxed">
                          • {line}
                        </p>
                      ))}
                    </div>

                    <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.08] p-3.5 text-xs text-[var(--text)] leading-relaxed">
                      <b className="text-emerald-400">
                        {lang === 'hi' ? 'अब क्या करें:' : 'Action:'}
                      </b>{' '}
                      {focusedMonth.net < 0
                        ? lang === 'hi'
                          ? `${focusedMonth.topLoser?.name || 'नुकसान वाले सेगमेंट'} के खर्च, रिटर्न और स्टॉक की तुरंत जाँच करें।`
                          : `Audit spending, returns, and stockouts inside ${focusedMonth.topLoser?.name || 'dragging segments'}.`
                        : lang === 'hi'
                        ? `${focusedMonth.topWinner?.name || 'टॉप सेगमेंट'} में सफल रणनीति को अगले महीने स्केल करें।`
                        : `Scale the winning mix from ${focusedMonth.topWinner?.name || 'top segments'} into next month.`}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 pt-1">
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-xl bg-[var(--surface-2)]/70 border border-[var(--border)] p-3">
                        <div className="text-[10px] text-[var(--text-muted)]">
                          {lang === 'hi' ? 'साल का Net P&L' : 'Annual Net P&L'}
                        </div>
                        <div className={`font-mono text-base font-bold mt-0.5 ${report.pnl.kpis.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {report.pnl.kpis.netProfit >= 0 ? '+' : ''}
                          {formatCompact(report.pnl.kpis.netProfit, currency)}
                        </div>
                      </div>
                      <div className="rounded-xl bg-[var(--surface-2)]/70 border border-[var(--border)] p-3">
                        <div className="text-[10px] text-[var(--text-muted)]">Margin %</div>
                        <div className="font-mono text-base font-bold text-sky-400 mt-0.5">
                          {formatPct(report.pnl.kpis.overallMarginPct)}
                        </div>
                      </div>
                      <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3">
                        <div className="text-[10px] text-emerald-400">Profit Months</div>
                        <div className="font-mono text-base font-bold text-emerald-400 mt-0.5">
                          {report.pnl.kpis.profitMonthsCount} / {report.months.length}
                        </div>
                      </div>
                      <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3">
                        <div className="text-[10px] text-rose-400">Loss Months</div>
                        <div className="font-mono text-base font-bold text-rose-400 mt-0.5">
                          {report.pnl.kpis.lossMonthsCount} / {report.months.length}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3 text-xs space-y-1">
                      <div className="text-[10px] font-bold uppercase text-emerald-400">
                        ✓ {lang === 'hi' ? 'सबसे बड़ा Profit महीना' : 'Best Profit Month'}
                      </div>
                      <div className="font-bold text-[var(--text)]">
                        {report.pnl.kpis.bestMonth.label} (+{formatCompact(report.pnl.kpis.bestMonth.net, currency)})
                      </div>
                    </div>

                    <div className="rounded-2xl border border-rose-500/35 bg-rose-500/[0.08] p-3 text-xs space-y-1">
                      <div className="text-[10px] font-bold uppercase text-rose-400">
                        🔥 {lang === 'hi' ? 'सबसे बड़ी दिक्कत / Loss' : 'Biggest Loss / Issue'}
                      </div>
                      <div className="font-bold text-[var(--text)]">
                        {report.pnl.kpis.worstMonth.label} ({formatCompact(report.pnl.kpis.worstMonth.net, currency)})
                      </div>
                      {report.pnl.kpis.worstMonth.topLoser && (
                        <div className="text-[11px] text-rose-300">
                          {lang === 'hi' ? 'मुख्य कारण:' : 'Driver:'} {report.pnl.kpis.worstMonth.topLoser.name}
                        </div>
                      )}
                    </div>

                    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/55 p-3 text-xs flex items-center justify-between">
                      <span className="text-[var(--text-muted)]">Price ↑ / ↓</span>
                      <span className="font-mono font-bold">
                        <span className="text-emerald-400">↑ {report.priceUpMonths} mo</span>
                        <span className="text-[var(--text-muted)] mx-1.5">•</span>
                        <span className="text-rose-400">↓ {report.priceDownMonths} mo</span>
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        <div className="flex justify-end">
          <button
            onClick={() => onJumpToTab('powerbi')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-400 hover:text-sky-300"
          >
            {lang === 'hi' ? 'पूरा Advanced Power BI Studio खोलें' : 'Open Full Power BI Studio'}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 4. MONTHLY ISSUE & PRICE TRACKER ("इस महीने यहाँ दिक्कत है • Price बढ़ रहा है या घट रहा है") */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-[var(--text)]">
              {lang === 'hi'
                ? 'महीने-दर-महीने रिपोर्ट: कहाँ दिक्कत है & Price ↑↓'
                : 'Month-by-Month Issues & Price Movement'}
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              {lang === 'hi'
                ? `ट्रैक किया गया Price Signal: ${report.priceLabel}`
                : `Tracking Price Signal: ${report.priceLabel}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: `All (${report.months.length})` },
              { id: 'issues', label: lang === 'hi' ? `दिक्कत (${report.issueMonths.length})` : `Issues (${report.issueMonths.length})` },
              { id: 'up', label: `Price ↑ (${report.priceUpMonths})` },
              { id: 'down', label: `Price ↓ (${report.priceDownMonths})` },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setMonthFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                  monthFilter === f.id
                    ? f.id === 'issues' || f.id === 'down'
                      ? 'bg-rose-500 text-white border-rose-400'
                      : 'bg-emerald-500 text-slate-950 border-emerald-400'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMonths.map((m) => {
            const isCrit = m.severity === 'critical';
            const isIssue = m.severity === 'issue';
            const isWatch = m.severity === 'watch';
            const cardCls = isCrit
              ? 'border-rose-500/60 bg-rose-500/[0.09] shadow-glowDip'
              : isIssue
              ? 'border-rose-500/35 bg-rose-500/[0.05]'
              : isWatch
              ? 'border-amber-500/35 bg-amber-500/[0.05]'
              : 'border-[var(--border)] glass-panel';

            const issues = lang === 'hi' ? m.issuesHi : m.issuesEn;

            return (
              <div key={m.key} className={`rounded-3xl border p-5 space-y-3 transition-all ${cardCls}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-display text-base font-bold text-[var(--text)]">{m.label}</div>
                    <div className={`font-mono text-xl font-bold mt-0.5 ${m.net >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {m.net >= 0 ? '+' : ''}
                      {formatCompact(m.net, currency)}
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2.5 py-1 rounded-full ${
                      isCrit
                        ? 'bg-rose-600 text-white'
                        : isIssue
                        ? 'bg-rose-500/20 text-rose-300'
                        : isWatch
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-emerald-500/15 text-emerald-400'
                    }`}
                  >
                    {isCrit ? <AlertOctagon className="w-3 h-3" /> : isIssue || isWatch ? <AlertTriangle className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                    {isCrit
                      ? lang === 'hi' ? 'गंभीर दिक्कत' : 'Critical'
                      : isIssue
                      ? lang === 'hi' ? 'दिक्कत' : 'Issue'
                      : isWatch
                      ? lang === 'hi' ? 'ध्यान दें' : 'Watch'
                      : lang === 'hi' ? 'सही' : 'Healthy'}
                  </span>
                </div>

                {/* Price Rising / Falling Pill */}
                <div className="rounded-xl bg-[var(--surface)]/80 border border-[var(--border)] px-3 py-2 flex items-center justify-between text-xs">
                  <span className="text-[var(--text-muted)] font-medium">
                    Price: <b className="font-mono text-[var(--text)]">{formatCompact(m.price, currency)}</b>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-mono font-bold ${
                      m.priceDirection === 'up'
                        ? 'text-emerald-400'
                        : m.priceDirection === 'down'
                        ? 'text-rose-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {m.priceDirection === 'up' ? (
                      <>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        {lang === 'hi' ? 'बढ़ रहा' : 'Up'} {formatPct(m.priceDeltaPct)}
                      </>
                    ) : m.priceDirection === 'down' ? (
                      <>
                        <ArrowDownRight className="w-3.5 h-3.5" />
                        {lang === 'hi' ? 'घट रहा' : 'Down'} {formatPct(m.priceDeltaPct)}
                      </>
                    ) : (
                      <>
                        <Minus className="w-3.5 h-3.5" />
                        {lang === 'hi' ? 'स्थिर' : 'Flat'}
                      </>
                    )}
                  </span>
                </div>

                {/* Exact Monthly Issues */}
                <ul className="space-y-1.5 text-xs text-[var(--text)]/90">
                  {issues.map((txt, idx) => (
                    <li key={idx} className="flex items-start gap-2 leading-snug">
                      <span
                        className={`mt-1 w-1.5 h-1.5 rounded-full shrink-0 ${
                          isCrit || isIssue ? 'bg-rose-400' : isWatch ? 'bg-amber-400' : 'bg-emerald-400'
                        }`}
                      />
                      <span>{txt}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                  <span>Rev: {formatCompact(m.revenue, currency)}</span>
                  <span>Margin: {formatPct(m.marginPct)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
