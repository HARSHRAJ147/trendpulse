import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Bot,
  Database,
  Download,
  FileText,
  Film,
  FolderOpen,
  Layers,
  LayoutGrid,
  Moon,
  Search,
  SlidersHorizontal,
  Sun,
  TrendingDown,
  TrendingUp,
  UploadCloud,
  Wallet,
  Zap,
} from 'lucide-react';
import Logo from './Logo';
import TrendChart from './TrendChart';
import AnomalyInspector from './AnomalyInspector';
import MonthlyPnLTab from './MonthlyPnLTab';
import PowerBIStudioTab from './PowerBIStudioTab';
import VideoExplainerTab from './VideoExplainerTab';
import AIAdvisorTab from './AIAdvisorTab';
import DataFoldersTab from './DataFoldersTab';
import DriversTab from './DriversTab';
import ExecutiveBriefTab from './ExecutiveBriefTab';
import DataStudioTab from './DataStudioTab';
import { exportAnomaliesCSV } from '../lib/analyticsEngine';
import {
  formatCompact,
  formatFullDate,
  formatPct,
  guessCurrency,
  prettyLabel,
} from '../lib/format';

const NAV_TABS = [
  { id: 'folders', label: 'Data Folders', icon: FolderOpen },
  { id: 'overview', label: 'Pulse Radar', icon: Activity },
  { id: 'ai', label: 'AI Advisor', icon: Bot },
  { id: 'pnl', label: 'Monthly P&L', icon: Wallet },
  { id: 'powerbi', label: 'Power BI Studio', icon: LayoutGrid },
  { id: 'video', label: 'Video Explainer', icon: Film },
  { id: 'data', label: 'Data & Events', icon: Database },
];

export default function StudioDashboard({
  dataset,
  uploadedDatasets = [],
  onDeleteCustomFolder,
  currencyOverride = '₹',
  onChangeCurrency,
  analysis,
  pnl,
  initialTab = 'overview',
  dateCol,
  metricCol,
  categoryCol,
  profitCol,
  revenueCol,
  expenseCol,
  selectedCategory,
  sensitivity,
  darkMode,
  onToggleTheme,
  onBackHome,
  onOpenUpload,
  onLoadSample,
  onDownloadTemplate,
  onChangeDateCol,
  onChangeMetricCol,
  onChangeCategoryCol,
  onChangeProfitCol,
  onChangeRevenueCol,
  onChangeExpenseCol,
  onChangeCategory,
  onChangeSensitivity,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);

  React.useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, dataset.id]);
  const [rangeSlice, setRangeSlice] = useState('ALL');
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [eventFilter, setEventFilter] = useState('all'); // all | peak | dip | critical
  const [eventSearch, setEventSearch] = useState('');

  const currency = guessCurrency(metricCol, currencyOverride);
  const metricLabel = prettyLabel(metricCol);

  // Selected event for inspector panel (defaults to most impactful dip or peak)
  const selectedEvent = useMemo(() => {
    if (selectedEventId) {
      const found = analysis.anomalies.find((a) => a.id === selectedEventId);
      if (found) return found;
    }
    return analysis.kpis.worstDip || analysis.kpis.topPeak || null;
  }, [selectedEventId, analysis]);

  const uniqueCategories = useMemo(() => {
    if (!categoryCol) return [];
    return Array.from(new Set(dataset.rows.map((r) => String(r[categoryCol] ?? '')).filter(Boolean)));
  }, [dataset.rows, categoryCol]);

  const filteredEvents = useMemo(() => {
    return analysis.anomalies.filter((a) => {
      if (eventFilter === 'peak' && a.type !== 'peak') return false;
      if (eventFilter === 'dip' && a.type !== 'dip') return false;
      if (eventFilter === 'critical' && a.severity !== 'critical') return false;
      if (eventSearch.trim()) {
        const q = eventSearch.toLowerCase();
        return (
          a.headline.toLowerCase().includes(q) ||
          a.driverSegment.toLowerCase().includes(q) ||
          a.date.toLowerCase().includes(q) ||
          a.summary.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [analysis.anomalies, eventFilter, eventSearch]);

  const handleSelectAnomalyByDate = (dateStr) => {
    const match = analysis.anomalies.find((a) => a.date === dateStr);
    if (match) {
      setSelectedEventId(match.id);
    }
  };

  const handleFilterSegmentFromDrivers = (segName) => {
    onChangeCategory(segName);
    setActiveTab('overview');
  };

  return (
    <div className="min-h-screen relative">
      {/* Background Accent */}
      <div
        className={`pointer-events-none fixed inset-0 -z-10 ${
          darkMode ? 'gradient-mesh-dark' : 'gradient-mesh-light'
        }`}
      />
      <div className="pointer-events-none fixed inset-0 -z-10 bg-grid-pattern opacity-35" />

      {/* Sticky Studio Top Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-xl no-print">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={onBackHome}
              title="Back to Landing Page"
              className="p-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="hidden sm:block">
              <Logo size={30} compact />
            </div>
            <div className="h-6 w-px bg-[var(--border)] hidden sm:block" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-sm text-[var(--text)] truncate">
                  {dataset.name}
                </span>
                <span className="hidden md:inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                  {dataset.badge || 'Uploaded CSV'}
                </span>
              </div>
              <div className="text-[11px] text-[var(--text-muted)] truncate font-mono">
                {dataset.rows.length} rows • {analysis.series.length} periods • Score {analysis.kpis.pulseScore}/100
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Real Saved Data Folders Switcher */}
            {uploadedDatasets.length > 0 && (
              <select
                value={dataset.id}
                onChange={(e) => onLoadSample(e.target.value)}
                className="hidden lg:block rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--text)] focus:outline-none focus:border-emerald-500 max-w-[220px]"
              >
                {uploadedDatasets.map((ud) => (
                  <option key={ud.id} value={ud.id}>
                    📁 {ud.name} ({ud.rows.length} rows)
                  </option>
                ))}
              </select>
            )}

            {/* Currency Switcher */}
            <select
              value={currencyOverride}
              onChange={(e) => onChangeCurrency?.(e.target.value)}
              title="Display Currency"
              className="hidden sm:block rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-xs font-mono font-bold text-[var(--text)] focus:outline-none focus:border-emerald-500"
            >
              <option value="₹">₹</option>
              <option value="$">$</option>
              <option value="€">€</option>
              <option value="">#</option>
            </select>

            <button
              onClick={() => setActiveTab('video')}
              title="Watch YouTube-Style AI Video Explainer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-lg shadow-red-600/25 transition-all"
            >
              <Film className="w-3.5 h-3.5" />
              <span className="hidden md:inline">AI Video</span>
            </button>

            <button
              onClick={() => exportAnomaliesCSV(analysis, dataset.name)}
              title="Export Detected Peaks & Dips CSV"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-sky-400/50 text-xs font-semibold text-[var(--text)]"
            >
              <Download className="w-3.5 h-3.5 text-sky-400" />
              <span className="hidden md:inline">Export CSV</span>
            </button>

            <button
              onClick={onOpenUpload}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold shadow-lg shadow-emerald-500/20"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Upload</span>
            </button>

            <button
              onClick={onToggleTheme}
              className="p-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto pb-2 pt-1">
          {NAV_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/35'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]/60 border border-transparent'
                }`}
              >
                <tab.icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.id === 'events' && (
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--text)]">
                    {analysis.anomalies.length}
                  </span>
                )}
                {tab.id === 'pnl' && pnl && (
                  <span
                    className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full ${
                      pnl.kpis.lossMonthsCount > 0
                        ? 'bg-rose-500/20 text-rose-400 border border-rose-500/35'
                        : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/35'
                    }`}
                  >
                    {pnl.kpis.lossMonthsCount > 0 ? `${pnl.kpis.lossMonthsCount} Loss` : 'Profit'}
                  </span>
                )}
                {tab.id === 'ai' && (
                  <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 text-white">
                    AI
                  </span>
                )}
                {tab.id === 'video' && (
                  <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-red-600 text-white">
                    HD
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Global Control Bar (Metric, Segment, Sensitivity, Window) */}
        <div className="rounded-2xl glass-panel p-3.5 flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] px-3 py-1.5">
              <BarChart3 className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">KPI</span>
              <select
                value={metricCol}
                onChange={(e) => {
                  onChangeMetricCol(e.target.value);
                  setSelectedEventId(null);
                }}
                className="bg-transparent text-xs font-bold text-[var(--text)] focus:outline-none cursor-pointer"
              >
                {analysis.schema.numericCols.map((col) => (
                  <option key={col} value={col} className="bg-slate-900 text-slate-100">
                    {prettyLabel(col)}
                  </option>
                ))}
              </select>
            </label>

            {categoryCol && uniqueCategories.length > 0 && (
              <label className="inline-flex items-center gap-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] px-3 py-1.5">
                <Layers className="w-3.5 h-3.5 text-sky-400" />
                <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                  {prettyLabel(categoryCol)}
                </span>
                <select
                  value={selectedCategory}
                  onChange={(e) => {
                    onChangeCategory(e.target.value);
                    setSelectedEventId(null);
                  }}
                  className="bg-transparent text-xs font-bold text-[var(--text)] focus:outline-none cursor-pointer"
                >
                  <option value="ALL" className="bg-slate-900 text-slate-100">
                    All Segments
                  </option>
                  {uniqueCategories.map((cat) => (
                    <option key={cat} value={cat} className="bg-slate-900 text-slate-100">
                      {cat}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {/* Range Selector */}
            <div className="inline-flex items-center rounded-xl bg-[var(--surface-2)] border border-[var(--border)] p-0.5">
              {[
                { id: 'ALL', label: 'All' },
                { id: 'LAST_50', label: 'Recent 50%' },
                { id: 'LAST_30', label: 'Recent 30%' },
              ].map((r) => (
                <button
                  key={r.id}
                  onClick={() => setRangeSlice(r.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                    rangeSlice === r.id
                      ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sensitivity Tuner */}
          <div className="flex items-center gap-3 px-2">
            <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="text-[11px] font-semibold text-[var(--text-muted)] whitespace-nowrap">
              Detector Sensitivity
            </span>
            <input
              type="range"
              min="0.8"
              max="1.9"
              step="0.1"
              value={2.7 - sensitivity}
              onChange={(e) => {
                const next = Number((2.7 - Number(e.target.value)).toFixed(2));
                onChangeSensitivity(next);
              }}
              className="w-24 sm:w-28 pulse-slider pulse-slider-accent"
            />
            <span className="text-[10px] font-mono font-bold text-sky-400 w-16 text-right">
              {sensitivity <= 1.0 ? 'High' : sensitivity <= 1.45 ? 'Balanced' : 'Strict'}
            </span>
          </div>
        </div>

        {/* OVERVIEW / PULSE RADAR TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* 4 Executive KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {/* Total / Avg */}
              <div className="rounded-3xl glass-panel p-5 flex flex-col justify-between">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-[var(--text-muted)]">
                    {analysis.isRateMetric ? `Average ${metricLabel}` : `Total ${metricLabel}`}
                  </span>
                  <span
                    className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full ${
                      analysis.kpis.momentumPct >= 0
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-rose-500/15 text-rose-400'
                    }`}
                  >
                    {formatPct(analysis.kpis.momentumPct)}
                  </span>
                </div>
                <div className="font-display text-3xl font-bold text-[var(--text)] tabular-nums">
                  {formatCompact(analysis.kpis.totalValue, currency)}
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-2 flex items-center justify-between">
                  <span>Avg / period: {formatCompact(analysis.kpis.avgValue, currency)}</span>
                  <span className="text-sky-400 font-mono">
                    Next {formatCompact(analysis.kpis.nextForecast, currency)}
                  </span>
                </div>
              </div>

              {/* Pulse Health Score */}
              <div className="rounded-3xl glass-panel p-5 flex flex-col justify-between">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-[var(--text-muted)]">
                    Pulse Health Score
                  </span>
                  <Activity className="w-4 h-4 text-sky-400" />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-3xl font-bold text-emerald-400 tabular-nums">
                    {analysis.kpis.pulseScore}
                  </span>
                  <span className="text-sm text-[var(--text-muted)]">/ 100</span>
                </div>
                <div className="mt-3 h-2 rounded-full bg-[var(--surface-2)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-500"
                    style={{ width: `${analysis.kpis.pulseScore}%` }}
                  />
                </div>
              </div>

              {/* Top Peak */}
              <button
                onClick={() => setSelectedEventId(analysis.kpis.topPeak.id)}
                className="text-left rounded-3xl glass-panel p-5 hover:border-emerald-500/50 transition-all group"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-emerald-400 inline-flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5" /> Biggest Peak
                  </span>
                  <span className="text-[11px] font-mono font-bold text-emerald-400 bg-emerald-500/15 px-2 py-0.5 rounded-full">
                    {formatPct(analysis.kpis.topPeak.deltaVsBaseline)}
                  </span>
                </div>
                <div className="font-display text-3xl font-bold text-[var(--text)] tabular-nums">
                  {formatCompact(analysis.kpis.topPeak.value, currency)}
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-2 flex items-center justify-between">
                  <span>{formatFullDate(analysis.kpis.topPeak.date)}</span>
                  <span className="font-semibold text-emerald-400 group-hover:translate-x-0.5 transition-transform inline-flex items-center">
                    {analysis.kpis.topPeak.driverSegment}
                    <ArrowUpRight className="w-3 h-3 ml-0.5" />
                  </span>
                </div>
              </button>

              {/* Worst Dip */}
              <button
                onClick={() => setSelectedEventId(analysis.kpis.worstDip.id)}
                className="text-left rounded-3xl glass-panel p-5 hover:border-rose-500/50 transition-all group"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-rose-400 inline-flex items-center gap-1">
                    <TrendingDown className="w-3.5 h-3.5" /> Critical Dip
                  </span>
                  <span className="text-[11px] font-mono font-bold text-rose-400 bg-rose-500/15 px-2 py-0.5 rounded-full">
                    {formatPct(analysis.kpis.worstDip.deltaVsBaseline)}
                  </span>
                </div>
                <div className="font-display text-3xl font-bold text-[var(--text)] tabular-nums">
                  {formatCompact(analysis.kpis.worstDip.value, currency)}
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-2 flex items-center justify-between">
                  <span>{formatFullDate(analysis.kpis.worstDip.date)}</span>
                  <span className="font-semibold text-rose-400 group-hover:translate-x-0.5 transition-transform inline-flex items-center">
                    {analysis.kpis.worstDip.driverSegment}
                    <ArrowUpRight className="w-3 h-3 ml-0.5" />
                  </span>
                </div>
              </button>
            </div>

            {/* Monthly Profit & Loss Quick Spotlight Banner */}
            {pnl && (
              <div className="rounded-3xl border border-emerald-500/25 bg-gradient-to-r from-emerald-500/[0.08] via-[var(--surface)]/80 to-rose-500/[0.09] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
                    <Wallet className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                        Monthly Profit &amp; Loss Spotlight
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                        {pnl.kpis.profitMonthsCount} Profit Months
                      </span>
                      {pnl.kpis.lossMonthsCount > 0 && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400">
                          {pnl.kpis.lossMonthsCount} Loss Months
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-[var(--text)] leading-snug">
                      {pnl.verdict.hi.headline}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    onClick={() => setActiveTab('video')}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-lg shadow-red-600/25 transition-all"
                  >
                    <Film className="w-4 h-4" />
                    Watch Video
                  </button>
                  <button
                    onClick={() => setActiveTab('pnl')}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold shadow-lg shadow-emerald-500/20 transition-all"
                  >
                    <Wallet className="w-4 h-4" />
                    Open Monthly P&amp;L Dashboard
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Chart + Live Root-Cause Inspector */}
            <div className="grid xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-8">
                <TrendChart
                  analysis={analysis}
                  currency={currency}
                  darkMode={darkMode}
                  selectedEventId={selectedEvent?.id}
                  onSelectAnomalyByDate={handleSelectAnomalyByDate}
                  rangeSlice={rangeSlice}
                />
              </div>
              <div className="xl:col-span-4">
                <AnomalyInspector
                  event={selectedEvent}
                  metricCol={metricCol}
                  currency={currency}
                />
              </div>
            </div>

            {/* Quick Peak & Dip Feed Strip */}
            <div className="rounded-3xl glass-panel p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display text-base font-bold text-[var(--text)]">
                    Detected Fluctuation Signals ({analysis.anomalies.length})
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    Select any turning point to inspect root cause & recovery playbook above.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('events')}
                  className="text-xs font-bold text-emerald-400 hover:text-emerald-300"
                >
                  View All Signals →
                </button>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {analysis.anomalies.slice(0, 8).map((ev) => {
                  const isPeak = ev.type === 'peak';
                  const active = selectedEvent?.id === ev.id;
                  return (
                    <button
                      key={ev.id}
                      onClick={() => setSelectedEventId(ev.id)}
                      className={`text-left rounded-2xl border p-3.5 transition-all ${
                        active
                          ? isPeak
                            ? 'border-emerald-500 bg-emerald-500/10'
                            : 'border-rose-500 bg-rose-500/10'
                          : 'border-[var(--border)] bg-[var(--surface-2)]/45 hover:border-slate-500/50'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                            isPeak ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                          }`}
                        >
                          {isPeak ? 'Peak' : 'Dip'}
                        </span>
                        <span
                          className={`font-mono text-xs font-bold ${
                            isPeak ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {formatPct(ev.deltaVsBaseline)}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-[var(--text)] truncate">
                        {ev.headline}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        {formatFullDate(ev.date)} • {ev.driverSegment}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* MONTHLY PROFIT & LOSS DASHBOARD TAB */}
        {activeTab === 'pnl' && pnl && (
          <MonthlyPnLTab
            pnl={pnl}
            datasetName={dataset.name}
            numericCols={analysis.schema.numericCols}
            profitCol={profitCol}
            revenueCol={revenueCol}
            expenseCol={expenseCol}
            onChangeProfitCol={onChangeProfitCol}
            onChangeRevenueCol={onChangeRevenueCol}
            onChangeExpenseCol={onChangeExpenseCol}
            currency={currencyOverride}
            darkMode={darkMode}
          />
        )}

        {/* POWER BI VISUAL BUILDER TAB */}
        {activeTab === 'powerbi' && (
          <PowerBIStudioTab
            dataset={dataset}
            schema={analysis.schema}
            dateCol={dateCol}
            categoryCol={categoryCol}
            profitCol={profitCol}
            revenueCol={revenueCol}
            expenseCol={expenseCol}
            currency={currencyOverride}
            darkMode={darkMode}
          />
        )}

        {/* UNIFIED DATA FOLDERS + MONTHLY PRICE/ISSUE + EMBEDDED POWER BI */}
        {activeTab === 'folders' && (
          <DataFoldersTab
            activeDataset={dataset}
            uploadedDatasets={uploadedDatasets}
            currencyOverride={currencyOverride}
            darkMode={darkMode}
            onSelectFolder={onLoadSample}
            onOpenNewFolder={(mode) => onOpenUpload(mode)}
            onDeleteCustomFolder={onDeleteCustomFolder}
            onJumpToTab={setActiveTab}
          />
        )}

        {/* TRENDPULSE AI ADVISOR TAB */}
        {activeTab === 'ai' && pnl && (
          <AIAdvisorTab
            dataset={dataset}
            analysis={analysis}
            pnl={pnl}
            currency={currencyOverride}
          />
        )}

        {/* YOUTUBE-STYLE VIDEO EXPLAINER TAB */}
        {activeTab === 'video' && pnl && (
          <VideoExplainerTab
            dataset={dataset}
            analysis={analysis}
            pnl={pnl}
            currency={currencyOverride}
            onUploadFile={() => onOpenUpload('upload', 'video')}
          />
        )}

        {/* COMBINED DATA, EVENTS, DRIVERS & BRIEF SUB-BAR (Moderated clean navigation) */}
        {['data', 'events', 'drivers', 'brief'].includes(activeTab) && (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl glass-panel p-2.5 no-print">
            {[
              { id: 'data', label: 'Raw Data & Schema Mapper' },
              { id: 'events', label: `Peaks & Dips (${analysis.anomalies.length})` },
              { id: 'drivers', label: 'Growth Drivers & Correlation' },
              { id: 'brief', label: 'Executive Brief & Simulator' },
            ].map((sub) => (
              <button
                key={sub.id}
                onClick={() => setActiveTab(sub.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activeTab === sub.id
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>
        )}

        {/* PEAKS & DIPS EXPLORER TAB */}
        {activeTab === 'events' && (
          <div className="space-y-5">
            <div className="rounded-2xl glass-panel p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'all', label: `All (${analysis.anomalies.length})` },
                  { id: 'peak', label: `Peaks (${analysis.kpis.peakCount})` },
                  { id: 'dip', label: `Dips (${analysis.kpis.dipCount})` },
                  {
                    id: 'critical',
                    label: `Critical (${analysis.anomalies.filter((a) => a.severity === 'critical').length})`,
                  },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setEventFilter(f.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                      eventFilter === f.id
                        ? f.id === 'dip'
                          ? 'bg-rose-500/15 text-rose-400 border-rose-500/40'
                          : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40'
                        : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={eventSearch}
                  onChange={(e) => setEventSearch(e.target.value)}
                  placeholder="Search events or segments..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] pl-9 pr-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {filteredEvents.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-5">
                {filteredEvents.map((ev) => (
                  <AnomalyInspector
                    key={ev.id}
                    event={ev}
                    metricCol={metricCol}
                    currency={currency}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-3xl glass-panel p-10 text-center">
                <p className="font-semibold text-[var(--text)]">No events match your current filter.</p>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Try increasing Detector Sensitivity above or resetting the filter pills.
                </p>
              </div>
            )}
          </div>
        )}

        {/* GROWTH DRIVERS TAB */}
        {activeTab === 'drivers' && (
          <DriversTab
            analysis={analysis}
            currency={currency}
            darkMode={darkMode}
            onFilterSegment={handleFilterSegmentFromDrivers}
          />
        )}

        {/* EXECUTIVE BRIEF & SIMULATOR TAB */}
        {activeTab === 'brief' && (
          <ExecutiveBriefTab
            analysis={analysis}
            datasetName={dataset.name}
            currency={currency}
            darkMode={darkMode}
          />
        )}

        {/* DATA STUDIO TAB */}
        {activeTab === 'data' && (
          <DataStudioTab
            rows={dataset.rows}
            schema={analysis.schema}
            dateCol={dateCol}
            metricCol={metricCol}
            categoryCol={categoryCol}
            onChangeDateCol={onChangeDateCol}
            onChangeMetricCol={onChangeMetricCol}
            onChangeCategoryCol={onChangeCategoryCol}
            onOpenUpload={onOpenUpload}
            onDownloadTemplate={onDownloadTemplate}
            anomalies={analysis.anomalies}
          />
        )}
      </main>

      {/* Floating Quick AI Copilot Button (visible on every tab except AI itself) */}
      {activeTab !== 'ai' && (
        <button
          onClick={() => setActiveTab('ai')}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-sky-500 via-indigo-500 to-emerald-500 text-white text-xs font-bold shadow-2xl shadow-indigo-500/40 hover:scale-105 transition-transform no-print"
        >
          <Bot className="w-4 h-4" />
          <span>Ask TrendPulse AI</span>
        </button>
      )}
    </div>
  );
}
