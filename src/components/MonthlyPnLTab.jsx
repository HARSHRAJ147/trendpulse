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
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Columns,
  Download,
  Flame,
  Languages,
  Layers,
  LineChart as LineIcon,
  PieChart as PieIcon,
  Search,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { exportMonthlyPnLCSV } from '../lib/pnlEngine';
import { formatCompact, formatFull, formatPct, prettyLabel } from '../lib/format';

function statusBadge(status, lang) {
  if (status === 'heavy_loss') {
    return {
      label: lang === 'hi' ? 'बहुत ज़्यादा Loss' : 'Heavy Loss',
      cls: 'bg-rose-600/25 text-rose-300 border border-rose-500/50',
    };
  }
  if (status === 'loss') {
    return {
      label: lang === 'hi' ? 'Loss' : 'Loss',
      cls: 'bg-rose-500/15 text-rose-400 border border-rose-500/30',
    };
  }
  if (status === 'strong_profit') {
    return {
      label: lang === 'hi' ? 'बड़ा Profit' : 'Strong Profit',
      cls: 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/45',
    };
  }
  if (status === 'breakeven') {
    return {
      label: lang === 'hi' ? 'Break-even' : 'Break-even',
      cls: 'bg-amber-500/15 text-amber-400 border border-amber-500/30',
    };
  }
  return {
    label: lang === 'hi' ? 'Profit' : 'Profit',
    cls: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30',
  };
}

function heatColor(value, maxAbs, darkMode) {
  if (!maxAbs || value === 0) {
    return darkMode ? 'rgba(148,163,184,0.08)' : 'rgba(148,163,184,0.12)';
  }
  const intensity = Math.min(1, Math.max(0.18, Math.abs(value) / maxAbs));
  if (value > 0) {
    return `rgba(16, 185, 129, ${(0.18 + intensity * 0.62).toFixed(2)})`;
  }
  return `rgba(244, 63, 94, ${(0.22 + intensity * 0.64).toFixed(2)})`;
}

function PnLTooltip({ active, payload, currency, mode }) {
  if (!active || !payload || !payload.length) return null;
  const m = payload[0]?.payload;
  if (!m) return null;
  const isProfit = m.net >= 0;

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xl p-3.5 shadow-2xl min-w-[220px]">
      <div className="flex items-center justify-between gap-3 mb-2">
        <span className="font-display text-xs font-bold text-[var(--text)]">{m.label}</span>
        <span
          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
            m.isHeavyLoss
              ? 'bg-rose-600/30 text-rose-300'
              : isProfit
              ? 'bg-emerald-500/20 text-emerald-400'
              : 'bg-rose-500/20 text-rose-400'
          }`}
        >
          {m.isHeavyLoss ? 'HEAVY LOSS' : isProfit ? 'PROFIT' : 'LOSS'}
        </span>
      </div>
      <div className="space-y-1 text-xs">
        <div className="flex justify-between gap-4">
          <span className="text-[var(--text-muted)]">Revenue</span>
          <span className="font-mono text-[var(--text)]">{formatFull(m.revenue, currency)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[var(--text-muted)]">{mode === 'variance' ? 'Baseline' : 'Cost / Exp'}</span>
          <span className="font-mono text-[var(--text-muted)]">{formatFull(m.expense, currency)}</span>
        </div>
        <div className="flex justify-between gap-4 pt-1 border-t border-[var(--border)]">
          <span className="font-semibold text-[var(--text)]">Net P&L</span>
          <span className={`font-mono font-bold ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
            {m.net > 0 ? '+' : ''}
            {formatFull(m.net, currency)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[var(--text-muted)]">Cumulative</span>
          <span className="font-mono text-sky-400">{formatFull(m.cumulative, currency)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[var(--text-muted)]">Margin</span>
          <span className={`font-mono font-semibold ${m.marginPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {formatPct(m.marginPct)}
          </span>
        </div>
      </div>
      {m.topLoser && m.net < 0 && (
        <div className="mt-2 pt-1.5 border-t border-[var(--border)] text-[11px] text-rose-400">
          Main Loss Driver: <b>{m.topLoser.name}</b>
        </div>
      )}
      {m.topWinner && m.net >= 0 && (
        <div className="mt-2 pt-1.5 border-t border-[var(--border)] text-[11px] text-emerald-400">
          Top Profit Driver: <b>{m.topWinner.name}</b>
        </div>
      )}
    </div>
  );
}

export default function MonthlyPnLTab({
  pnl,
  datasetName,
  numericCols,
  profitCol,
  revenueCol,
  expenseCol,
  onChangeProfitCol,
  onChangeRevenueCol,
  onChangeExpenseCol,
  currency,
  darkMode,
}) {
  const [lang, setLang] = useState('hi'); // default Hinglish/Hindi for the user's request!
  const [reportView, setReportView] = useState('all'); // 'all' | 'profit' | 'loss' | 'monthly'
  const [chartType, setChartType] = useState('combo'); // 'combo' | 'bar' | 'line' | 'area' | 'compare' | 'pie'
  const [selectedMonthKey, setSelectedMonthKey] = useState(null);
  const [tableFilter, setTableFilter] = useState('all'); // all | profit | loss | heavy_loss
  const [search, setSearch] = useState('');

  React.useEffect(() => {
    setSelectedMonthKey(null);
    setTableFilter(reportView === 'profit' ? 'profit' : reportView === 'loss' ? 'loss' : 'all');
  }, [datasetName, reportView]);

  const selectedMonth = useMemo(() => {
    if (selectedMonthKey) {
      const m = pnl.monthly.find((x) => x.key === selectedMonthKey);
      if (m) return m;
    }
    return pnl.kpis.worstMonth || pnl.monthly[0];
  }, [pnl, selectedMonthKey]);

  const maxHeatAbs = useMemo(() => {
    let max = 0;
    pnl.heatmap.forEach((row) =>
      row.cells.forEach((c) => {
        max = Math.max(max, Math.abs(c.profit));
      })
    );
    return max || 1;
  }, [pnl.heatmap]);

  const filteredMonthly = useMemo(() => {
    return pnl.monthly.filter((m) => {
      if (tableFilter === 'profit' && m.net < 0) return false;
      if (tableFilter === 'loss' && m.net >= 0) return false;
      if (tableFilter === 'heavy_loss' && !m.isHeavyLoss) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          m.label.toLowerCase().includes(q) ||
          (m.topWinner?.name || '').toLowerCase().includes(q) ||
          (m.topLoser?.name || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [pnl.monthly, tableFilter, search]);

  const verdict = pnl.verdict[lang];
  const gridStroke = darkMode ? 'rgba(148,163,184,0.09)' : 'rgba(15,23,42,0.08)';
  const tickColor = darkMode ? '#94A3B8' : '#64748B';
  const isNetPos = pnl.kpis.netProfit >= 0;

  return (
    <div className="space-y-6">
      {/* Top P&L Column Mapper + Language + Export Bar */}
      <div className="rounded-2xl glass-panel p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4 no-print">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 mr-1">
            <Wallet className="w-4 h-4" />
            <span>P&amp;L Mapping:</span>
          </div>

          <label className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] px-3 py-1.5 text-[11px]">
            <span className="text-[var(--text-muted)] font-semibold">Profit</span>
            <select
              value={profitCol}
              onChange={(e) => onChangeProfitCol(e.target.value)}
              className="bg-transparent font-bold text-[var(--text)] focus:outline-none cursor-pointer"
            >
              <option value="" className="bg-slate-900">Auto (Rev − Cost)</option>
              {numericCols.map((c) => (
                <option key={c} value={c} className="bg-slate-900">
                  {prettyLabel(c)}
                </option>
              ))}
            </select>
          </label>

          <label className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] px-3 py-1.5 text-[11px]">
            <span className="text-[var(--text-muted)] font-semibold">Revenue</span>
            <select
              value={revenueCol}
              onChange={(e) => onChangeRevenueCol(e.target.value)}
              className="bg-transparent font-bold text-[var(--text)] focus:outline-none cursor-pointer"
            >
              {numericCols.map((c) => (
                <option key={c} value={c} className="bg-slate-900">
                  {prettyLabel(c)}
                </option>
              ))}
            </select>
          </label>

          <label className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] px-3 py-1.5 text-[11px]">
            <span className="text-[var(--text-muted)] font-semibold">Cost/Loss</span>
            <select
              value={expenseCol}
              onChange={(e) => onChangeExpenseCol(e.target.value)}
              className="bg-transparent font-bold text-[var(--text)] focus:outline-none cursor-pointer"
            >
              <option value="" className="bg-slate-900">None / Baseline</option>
              {numericCols.map((c) => (
                <option key={c} value={c} className="bg-slate-900">
                  {prettyLabel(c)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-0.5">
            <button
              onClick={() => setLang('hi')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                lang === 'hi' ? 'bg-emerald-500 text-slate-950' : 'text-[var(--text-muted)]'
              }`}
            >
              <Languages className="w-3.5 h-3.5" /> हिंदी
            </button>
            <button
              onClick={() => setLang('en')}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                lang === 'en' ? 'bg-emerald-500 text-slate-950' : 'text-[var(--text-muted)]'
              }`}
            >
              EN
            </button>
          </div>
          <button
            onClick={() => exportMonthlyPnLCSV(pnl, datasetName)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold"
          >
            <Download className="w-3.5 h-3.5" /> Export Monthly P&amp;L
          </button>
        </div>
      </div>

      {/* Separate File Report Section Pills (All | Profit Only | Loss Only | Monthly Rev vs Cost) */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: lang === 'hi' ? 'संपूर्ण रिपोर्ट (All P&L)' : 'All P&L Overview', cls: 'emerald' },
            { id: 'profit', label: lang === 'hi' ? `सिर्फ Profit (${pnl.kpis.profitMonthsCount} mo)` : `Profit Only (${pnl.kpis.profitMonthsCount})`, cls: 'emerald' },
            { id: 'loss', label: lang === 'hi' ? `सिर्फ Loss (${pnl.kpis.lossMonthsCount} mo)` : `Losses Only (${pnl.kpis.lossMonthsCount})`, cls: 'rose' },
            { id: 'monthly', label: lang === 'hi' ? 'Monthly Rev vs Cost' : 'Monthly Comparison', cls: 'sky' },
          ].map((v) => {
            const active = reportView === v.id;
            return (
              <button
                key={v.id}
                onClick={() => setReportView(v.id)}
                className={`px-4 py-2 rounded-2xl text-xs font-bold border transition-all ${
                  active
                    ? v.cls === 'rose'
                      ? 'bg-rose-500 text-white border-rose-400 shadow-glowDip'
                      : v.cls === 'sky'
                      ? 'bg-sky-500 text-slate-950 border-sky-400 shadow-glowAccent'
                      : 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-glowPeak'
                    : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                {v.label}
              </button>
            );
          })}
        </div>
        <span className="text-[11px] font-mono text-[var(--text-muted)]">
          File: <b className="text-[var(--text)]">{datasetName}</b> • {pnl.kpis.totalMonths} months analyzed
        </span>
      </div>

      {/* 4 EXECUTIVE P&L HERO CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Net Profit / Loss */}
        <div
          className={`rounded-3xl glass-panel p-5 border ${
            isNetPos ? 'border-emerald-500/35' : 'border-rose-500/40 shadow-glowDip'
          }`}
        >
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold text-[var(--text-muted)]">
              {lang === 'hi' ? 'कुल Net Profit / Loss' : 'Total Net Profit / Loss'}
            </span>
            <span
              className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full ${
                isNetPos ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
              }`}
            >
              Margin {formatPct(pnl.kpis.overallMarginPct)}
            </span>
          </div>
          <div
            className={`font-display text-3xl font-bold tabular-nums ${
              isNetPos ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {isNetPos ? '+' : ''}
            {formatCompact(pnl.kpis.netProfit, currency)}
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-2 flex justify-between">
            <span>Rev: {formatCompact(pnl.kpis.totalRevenue, currency)}</span>
            <span>Cost: {formatCompact(pnl.kpis.totalExpense, currency)}</span>
          </div>
        </div>

        {/* Best Profit Month */}
        <button
          onClick={() => setSelectedMonthKey(pnl.kpis.bestMonth.key)}
          className="text-left rounded-3xl glass-panel p-5 border border-emerald-500/25 hover:border-emerald-500/60 transition-all"
        >
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold text-emerald-400 inline-flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" />
              {lang === 'hi' ? 'सबसे ज़्यादा Profit महीना' : 'Best Profit Month'}
            </span>
            <span className="text-[11px] font-mono font-bold text-emerald-400">
              {pnl.kpis.bestMonth.shortLabel}
            </span>
          </div>
          <div className="font-display text-3xl font-bold text-[var(--text)] tabular-nums">
            +{formatCompact(pnl.kpis.bestMonth.net, currency)}
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-2 flex items-center justify-between">
            <span>{pnl.kpis.bestMonth.label}</span>
            <span className="text-emerald-400 font-semibold inline-flex items-center">
              {pnl.kpis.bestMonth.topWinner?.name || 'Overall'}
              <ArrowUpRight className="w-3 h-3 ml-0.5" />
            </span>
          </div>
        </button>

        {/* HEAVIEST LOSS ALERT */}
        <button
          onClick={() => setSelectedMonthKey(pnl.kpis.worstMonth.key)}
          className="text-left rounded-3xl glass-panel p-5 border-2 border-rose-500/45 bg-rose-500/[0.06] hover:border-rose-400 transition-all shadow-glowDip"
        >
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-bold text-rose-400 inline-flex items-center gap-1">
              <Flame className="w-3.5 h-3.5" />
              {lang === 'hi' ? 'सबसे ज़्यादा Loss हुआ' : 'Heaviest Loss Month'}
            </span>
            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-rose-600/30 text-rose-300">
              {pnl.kpis.worstMonth.net < 0 ? 'ALERT' : 'LOW'}
            </span>
          </div>
          <div className="font-display text-3xl font-bold text-rose-400 tabular-nums">
            {formatCompact(pnl.kpis.worstMonth.net, currency)}
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-2 flex items-center justify-between">
            <span className="font-semibold text-[var(--text)]">{pnl.kpis.worstMonth.label}</span>
            <span className="text-rose-400 font-semibold inline-flex items-center">
              {pnl.kpis.worstMonth.topLoser?.name || 'Inspect'}
              <ArrowDownRight className="w-3 h-3 ml-0.5" />
            </span>
          </div>
        </button>

        {/* Profitable vs Loss Months Ratio */}
        <div className="rounded-3xl glass-panel p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[var(--text-muted)]">
              {lang === 'hi' ? 'Monthly Health अनुपात' : 'Monthly Win / Loss Ratio'}
            </span>
            <span className="text-xs font-mono text-[var(--text-muted)]">
              {pnl.kpis.totalMonths} Months
            </span>
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-2xl font-bold text-emerald-400">
              {pnl.kpis.profitMonthsCount}
            </span>
            <span className="text-xs text-[var(--text-muted)]">Profit</span>
            <span className="text-[var(--text-muted)]">/</span>
            <span className="font-display text-2xl font-bold text-rose-400">
              {pnl.kpis.lossMonthsCount}
            </span>
            <span className="text-xs text-[var(--text-muted)]">Loss</span>
          </div>
          <div className="mt-3 h-2.5 rounded-full bg-[var(--surface-2)] overflow-hidden flex">
            <div
              className="h-full bg-emerald-500"
              style={{
                width: `${(pnl.kpis.profitMonthsCount / Math.max(1, pnl.kpis.totalMonths)) * 100}%`,
              }}
            />
            <div
              className="h-full bg-rose-500"
              style={{
                width: `${(pnl.kpis.lossMonthsCount / Math.max(1, pnl.kpis.totalMonths)) * 100}%`,
              }}
            />
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-2 flex justify-between">
            <span className="text-emerald-400">+{formatCompact(pnl.kpis.totalProfitSum, currency)}</span>
            <span className="text-rose-400">-{formatCompact(pnl.kpis.totalLossSum, currency)}</span>
          </div>
        </div>
      </div>

      {/* CRITICAL HEAVY LOSS ALERT CARDS (Spotlights every month that lost money) */}
      {pnl.kpis.lossMonthsCount > 0 && (
        <div className="rounded-3xl border-2 border-rose-500/40 bg-gradient-to-br from-rose-500/[0.10] via-rose-950/[0.18] to-transparent p-5 sm:p-6 shadow-glowDip">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-300">
              <Flame className="w-4 h-4 text-rose-400 animate-pulse" />
              {lang === 'hi'
                ? `कहाँ Loss और बहुत ज़्यादा Loss हुआ (${pnl.kpis.lossMonthsCount} महीने)`
                : `Active Loss & Heavy Loss Alerts (${pnl.kpis.lossMonthsCount} Month${pnl.kpis.lossMonthsCount > 1 ? 's' : ''})`}
            </div>
            <span className="text-[11px] font-mono text-rose-300">
              Total Loss: -{formatCompact(pnl.kpis.totalLossSum, currency)}
            </span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {pnl.monthly
              .filter((m) => m.net < 0)
              .sort((a, b) => a.net - b.net)
              .map((m) => (
                <button
                  key={m.key}
                  onClick={() => setSelectedMonthKey(m.key)}
                  className={`text-left rounded-2xl border p-4 transition-all hover:-translate-y-0.5 ${
                    m.isHeavyLoss
                      ? 'border-rose-400/70 bg-rose-500/20'
                      : 'border-rose-500/35 bg-[var(--surface)]/75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-display text-sm font-bold text-[var(--text)]">{m.label}</span>
                    <span
                      className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        m.isHeavyLoss ? 'bg-rose-600 text-white' : 'bg-rose-500/25 text-rose-300'
                      }`}
                    >
                      {m.isHeavyLoss
                        ? lang === 'hi'
                          ? 'बहुत ज़्यादा LOSS'
                          : 'HEAVY LOSS'
                        : 'LOSS'}
                    </span>
                  </div>
                  <div className="font-mono text-2xl font-bold text-rose-400">
                    {formatFull(m.net, currency)}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-1.5 flex items-center justify-between">
                    <span>Margin {formatPct(m.marginPct)}</span>
                    {m.topLoser && (
                      <span className="text-rose-300 font-semibold truncate max-w-[140px]">
                        ↓ {m.topLoser.name}
                      </span>
                    )}
                  </div>
                </button>
              ))}
          </div>
        </div>
      )}

      {/* AUTO-GENERATED BILINGUAL VERDICT BANNER */}
      <div className="rounded-3xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/[0.07] via-[var(--surface)]/80 to-rose-500/[0.07] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
            <Sparkles className="w-4 h-4" />
            {lang === 'hi' ? 'आपके Data का पूरा निचोड़ (Auto P&L Summary)' : 'Automatic Profit & Loss Verdict'}
          </div>
          <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text-muted)]">
            {verdict.modeNote}
          </span>
        </div>
        <p className="font-display text-lg sm:text-xl font-bold text-[var(--text)] mb-4 leading-snug">
          {verdict.headline}
        </p>
        <div className="grid md:grid-cols-3 gap-3.5 text-xs sm:text-sm">
          <div className="rounded-2xl bg-[var(--surface)]/75 border border-emerald-500/25 p-4 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-emerald-400 text-[11px] uppercase tracking-wider mb-1">
                {lang === 'hi' ? 'कहाँ Profit हो रहा है' : 'Where Profit Happens'}
              </div>
              <p className="text-[var(--text)]/90 leading-relaxed">{verdict.whereProfit}</p>
            </div>
          </div>
          <div className="rounded-2xl bg-[var(--surface)]/75 border border-rose-500/25 p-4 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-rose-400 text-[11px] uppercase tracking-wider mb-1">
                {lang === 'hi' ? 'कहाँ Loss हो रहा है' : 'Where Loss Happens'}
              </div>
              <p className="text-[var(--text)]/90 leading-relaxed">{verdict.whereLoss}</p>
            </div>
          </div>
          <div className="rounded-2xl bg-[var(--surface)]/75 border border-rose-500/45 p-4 flex items-start gap-2.5">
            <AlertOctagon className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-rose-300 text-[11px] uppercase tracking-wider mb-1">
                {lang === 'hi' ? 'कहाँ बहुत ज़्यादा Loss हुआ' : 'Heaviest Loss Alert'}
              </div>
              <p className="text-[var(--text)]/90 leading-relaxed">{verdict.heavyLoss}</p>
            </div>
          </div>
        </div>
      </div>

      {/* MAIN MONTHLY PROFIT vs LOSS CHART + SELECTED MONTH DRILLDOWN */}
      <div className="grid xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 rounded-3xl glass-panel p-5 sm:p-6">
          <div className="flex flex-col gap-3 mb-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-bold text-[var(--text)]">
                  {reportView === 'profit'
                    ? lang === 'hi' ? 'सिर्फ Profit महीनों का चार्ट' : 'Profit-Only Months Chart'
                    : reportView === 'loss'
                    ? lang === 'hi' ? 'सिर्फ Loss महीनों का चार्ट' : 'Loss-Only Months Chart'
                    : reportView === 'monthly'
                    ? lang === 'hi' ? 'Monthly Revenue बनाम Cost / Expense' : 'Monthly Revenue vs Cost Comparison'
                    : lang === 'hi' ? 'Monthly Profit बनाम Loss चार्ट' : 'Monthly Profit vs Loss & Cumulative Curve'}
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  {lang === 'hi'
                    ? 'नीचे से किसी भी graph type (Combo, Bar, Line, Area, Donut, Rev vs Cost) को बदलकर देखें!'
                    : 'Switch chart types live below (Combo, Bar, Line, Area, Rev vs Cost, Donut). Click any point to drill down.'}
                </p>
              </div>
              {/* Live Power BI Graph Switcher */}
              <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-1">
                {[
                  { id: 'combo', label: 'Combo', icon: Columns },
                  { id: 'bar', label: 'Bar', icon: BarChart3 },
                  { id: 'line', label: 'Line', icon: LineIcon },
                  { id: 'area', label: 'Area', icon: Activity },
                  { id: 'compare', label: 'Rev/Cost', icon: Layers },
                  { id: 'pie', label: 'Donut', icon: PieIcon },
                ].map((ct) => (
                  <button
                    key={ct.id}
                    onClick={() => setChartType(ct.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                      chartType === ct.id
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    <ct.icon className="w-3 h-3" />
                    <span className="hidden sm:inline">{ct.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="h-[340px] w-full">
            {(() => {
              const chartRows =
                reportView === 'profit'
                  ? pnl.monthly.filter((m) => m.net >= 0)
                  : reportView === 'loss'
                  ? pnl.monthly.filter((m) => m.net < 0)
                  : pnl.monthly;
              const activeChart = reportView === 'monthly' && chartType === 'combo' ? 'compare' : chartType;

              if (!chartRows.length) {
                return (
                  <div className="h-full flex items-center justify-center text-sm text-[var(--text-muted)]">
                    {reportView === 'loss'
                      ? lang === 'hi'
                        ? 'बढ़िया! इस फाइल में कोई भी Loss महीना नहीं है।'
                        : 'Great news! No net-loss months were detected in this file.'
                      : 'No months match this view.'}
                  </div>
                );
              }

              if (activeChart === 'pie') {
                const pieRows = chartRows.map((m) => ({
                  name: m.shortLabel,
                  value: Math.abs(m.net),
                  raw: m.net,
                  key: m.key,
                }));
                return (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Tooltip
                        formatter={(v, n, item) => [formatFull(item?.payload?.raw ?? v, currency), n]}
                        contentStyle={{
                          background: darkMode ? '#0D1424' : '#fff',
                          border: '1px solid rgba(148,163,184,0.2)',
                          borderRadius: '12px',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Pie
                        data={pieRows}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="48%"
                        innerRadius="46%"
                        outerRadius="78%"
                        paddingAngle={2}
                        onClick={(d) => d?.key && setSelectedMonthKey(d.key)}
                        cursor="pointer"
                      >
                        {pieRows.map((entry, idx) => (
                          <Cell
                            key={entry.name}
                            fill={
                              entry.raw < 0
                                ? '#F43F5E'
                                : ['#10B981', '#059669', '#38BDF8', '#14B8A6', '#6366F1'][idx % 5]
                            }
                          />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                );
              }

              return (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={chartRows}
                    margin={{ top: 14, right: 16, left: -2, bottom: 8 }}
                    onClick={(state) => {
                      if (state?.activePayload?.[0]?.payload?.key) {
                        setSelectedMonthKey(state.activePayload[0].payload.key);
                      }
                    }}
                  >
                    <defs>
                      <linearGradient id="pnlAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10B981" stopOpacity={0.34} />
                        <stop offset="100%" stopColor="#10B981" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis
                      dataKey="shortLabel"
                      tick={{ fill: tickColor, fontSize: 11, fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v) => formatCompact(v, currency)}
                      tick={{ fill: tickColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={68}
                    />
                    <Tooltip content={<PnLTooltip currency={currency} mode={pnl.mode} />} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <ReferenceLine y={0} stroke={darkMode ? '#94A3B8' : '#475569'} strokeWidth={1.4} />

                    {activeChart === 'compare' && (
                      <>
                        <Bar dataKey="revenue" name="Revenue" fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={32} cursor="pointer" />
                        <Bar dataKey="expense" name={pnl.mode === 'variance' ? 'Baseline' : 'Cost / Loss'} fill="#F43F5E" radius={[6, 6, 0, 0]} maxBarSize={32} cursor="pointer" />
                        <Line type="monotone" dataKey="net" name="Net P&L" stroke="#38BDF8" strokeWidth={2.5} dot={{ r: 3.5, fill: '#38BDF8' }} />
                      </>
                    )}

                    {(activeChart === 'combo' || activeChart === 'bar') && (
                      <Bar dataKey="net" name="Net Profit / Loss" radius={[8, 8, 8, 8]} maxBarSize={54} cursor="pointer">
                        {chartRows.map((entry) => {
                          const isSelected = selectedMonth?.key === entry.key;
                          let fill = entry.net >= 0 ? '#10B981' : '#F43F5E';
                          if (entry.status === 'heavy_loss') fill = '#E11D48';
                          if (entry.status === 'strong_profit') fill = '#059669';
                          return (
                            <Cell
                              key={entry.key}
                              fill={fill}
                              stroke={isSelected ? '#FFFFFF' : 'none'}
                              strokeWidth={isSelected ? 2 : 0}
                            />
                          );
                        })}
                      </Bar>
                    )}

                    {activeChart === 'combo' && (
                      <Line
                        type="monotone"
                        dataKey="cumulative"
                        name="Cumulative P&L"
                        stroke="#38BDF8"
                        strokeWidth={2.5}
                        dot={{ r: 3.5, fill: '#38BDF8', stroke: '#0B1120', strokeWidth: 1.5 }}
                      />
                    )}

                    {activeChart === 'line' && (
                      <>
                        <Line type="monotone" dataKey="net" name="Net P&L" stroke="#10B981" strokeWidth={2.8} dot={{ r: 4.5, fill: '#10B981' }} />
                        <Line type="monotone" dataKey="cumulative" name="Cumulative" stroke="#38BDF8" strokeWidth={2.2} strokeDasharray="5 4" dot={false} />
                      </>
                    )}

                    {activeChart === 'area' && (
                      <>
                        <Area type="monotone" dataKey="net" name="Net P&L" stroke="#10B981" strokeWidth={2.5} fill="url(#pnlAreaGrad)" />
                        <Line type="monotone" dataKey="cumulative" name="Cumulative" stroke="#38BDF8" strokeWidth={2.2} dot={false} />
                      </>
                    )}
                  </ComposedChart>
                </ResponsiveContainer>
              );
            })()}
          </div>
        </div>

        {/* Selected Month Drill-Down Card */}
        <div className="xl:col-span-4 rounded-3xl glass-panel p-5 sm:p-6 space-y-4">
          {selectedMonth && (
            <>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${statusBadge(selectedMonth.status, lang).cls}`}>
                    {statusBadge(selectedMonth.status, lang).label}
                  </span>
                  <h3 className="font-display text-xl font-bold text-[var(--text)] mt-1.5">
                    {selectedMonth.label}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    {lang === 'hi' ? 'चयनित महीने का पूरा ब्रेकअप' : 'Selected month P&L breakdown'}
                  </p>
                </div>
                <div
                  className={`font-display text-xl font-bold tabular-nums ${
                    selectedMonth.net >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {selectedMonth.net > 0 ? '+' : ''}
                  {formatCompact(selectedMonth.net, currency)}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-xl bg-[var(--surface-2)]/70 border border-[var(--border)] p-2.5">
                  <div className="text-[10px] text-[var(--text-muted)]">Revenue</div>
                  <div className="font-mono font-bold text-[var(--text)] mt-0.5">
                    {formatCompact(selectedMonth.revenue, currency)}
                  </div>
                </div>
                <div className="rounded-xl bg-[var(--surface-2)]/70 border border-[var(--border)] p-2.5">
                  <div className="text-[10px] text-[var(--text-muted)]">
                    {pnl.mode === 'variance' ? 'Baseline' : 'Cost'}
                  </div>
                  <div className="font-mono font-bold text-[var(--text-muted)] mt-0.5">
                    {formatCompact(selectedMonth.expense, currency)}
                  </div>
                </div>
                <div className="rounded-xl bg-[var(--surface-2)]/70 border border-[var(--border)] p-2.5">
                  <div className="text-[10px] text-[var(--text-muted)]">Margin</div>
                  <div
                    className={`font-mono font-bold mt-0.5 ${
                      selectedMonth.marginPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {formatPct(selectedMonth.marginPct)}
                  </div>
                </div>
              </div>

              {selectedMonth.cats && selectedMonth.cats.length > 0 ? (
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    <Layers className="w-3.5 h-3.5" />
                    {lang === 'hi' ? 'Category के हिसाब से Profit / Loss' : 'Category Profit / Loss'}
                  </div>
                  {selectedMonth.cats.map((c) => {
                    const maxAbsCat = Math.max(...selectedMonth.cats.map((x) => Math.abs(x.profit)), 1);
                    const pct = Math.max(8, (Math.abs(c.profit) / maxAbsCat) * 100);
                    const pos = c.profit >= 0;
                    return (
                      <div key={c.name} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[var(--text)]">{c.name}</span>
                          <span className={`font-mono font-bold ${pos ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {pos ? '+' : ''}
                            {formatFull(c.profit, currency)}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[var(--surface-2)] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${pos ? 'bg-emerald-500' : 'bg-rose-500'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">
                  Map a Category column in Data Studio to see which product or region drove this month.
                </p>
              )}

              {selectedMonth.net < 0 && (
                <div className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-200 leading-relaxed">
                  <b className="text-rose-300">
                    {lang === 'hi' ? 'तुरंत सलाह:' : 'Recovery Tip:'}
                  </b>{' '}
                  {lang === 'hi'
                    ? `${selectedMonth.topLoser?.name || 'मुख्य सेगमेंट'} के खर्च/रिटर्न और स्टॉक की तुरंत समीक्षा करें — इसी महीने ने ${formatCompact(Math.abs(selectedMonth.net), currency)} का नुकसान दिया।`
                    : `Audit ${selectedMonth.topLoser?.name || 'top dragging segment'} spend, returns, and stockouts — this month erased ${formatCompact(Math.abs(selectedMonth.net), currency)}.`}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* CATEGORY PROFIT MAKERS vs LOSS MAKERS SPLIT */}
      {pnl.categories.length > 0 && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="rounded-3xl glass-panel p-6 border border-emerald-500/20">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  {lang === 'hi' ? 'कहाँ से ज़्यादा Profit आ रहा है' : 'Profit-Generating Segments'}
                </div>
                <h3 className="font-display text-lg font-bold text-[var(--text)]">
                  Top Winning Categories
                </h3>
              </div>
              <TrendingUp className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="space-y-3">
              {pnl.profitCategories.length > 0 ? (
                pnl.profitCategories.map((c) => (
                  <div
                    key={c.name}
                    className="rounded-2xl bg-[var(--surface-2)]/60 border border-[var(--border)] p-3.5 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-semibold text-sm text-[var(--text)]">{c.name}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {c.profitMonths} Profit mo • {c.lossMonths} Loss mo • Margin {formatPct(c.marginPct)}
                      </div>
                    </div>
                    <div className="text-right font-mono font-bold text-emerald-400">
                      +{formatCompact(c.profit, currency)}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-[var(--text-muted)]">No net-profitable segments found.</p>
              )}
            </div>
          </div>

          <div className="rounded-3xl glass-panel p-6 border border-rose-500/25">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-rose-400">
                  {lang === 'hi' ? 'कहाँ Loss / कमज़ोरी है' : 'Loss-Making / Weakest Segments'}
                </div>
                <h3 className="font-display text-lg font-bold text-[var(--text)]">
                  {pnl.lossCategories.length > 0 ? 'Loss-Making Categories' : 'Lowest Margin Categories'}
                </h3>
              </div>
              <TrendingDown className="w-5 h-5 text-rose-400" />
            </div>
            <div className="space-y-3">
              {(pnl.lossCategories.length > 0
                ? pnl.lossCategories
                : [...pnl.categories].sort((a, b) => a.profit - b.profit).slice(0, 3)
              ).map((c) => (
                <div
                  key={c.name}
                  className="rounded-2xl bg-rose-500/[0.06] border border-rose-500/25 p-3.5 flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold text-sm text-[var(--text)] flex items-center gap-2">
                      {c.name}
                      {c.heavyLossMonths > 0 && (
                        <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-rose-600/30 text-rose-300">
                          {c.heavyLossMonths} Heavy Loss mo
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {c.lossMonths} Loss mo • Margin {formatPct(c.marginPct)}
                    </div>
                  </div>
                  <div className={`text-right font-mono font-bold ${c.profit < 0 ? 'text-rose-400' : 'text-amber-400'}`}>
                    {c.profit > 0 ? '+' : ''}
                    {formatCompact(c.profit, currency)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MONTHLY × CATEGORY PROFIT/LOSS HEATMAP */}
      {pnl.heatmap.length > 0 && (
        <div className="rounded-3xl glass-panel p-6 overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-[var(--text)]">
                {lang === 'hi' ? 'Category × Month Profit/Loss हीटमैप' : 'Category × Month Profit / Loss Heatmap'}
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                {lang === 'hi'
                  ? 'गहरा हरा = बड़ा Profit • गहरा लाल = भारी Loss (एक नज़र में पकड़ें!)'
                  : 'Deep green = strong profit • Deep red = severe loss — spot leaks instantly.'}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-separate border-spacing-1.5">
              <thead>
                <tr>
                  <th className="text-left text-[11px] uppercase tracking-wider text-[var(--text-muted)] px-2 py-1 min-w-[120px]">
                    Category
                  </th>
                  {pnl.monthly.map((m) => (
                    <th
                      key={m.key}
                      className="text-center text-[10px] font-mono text-[var(--text-muted)] px-2 py-1 whitespace-nowrap"
                    >
                      {m.shortLabel}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pnl.heatmap.map((row) => (
                  <tr key={row.name}>
                    <td className="font-semibold text-[var(--text)] px-2 py-2 whitespace-nowrap">
                      {row.name}
                    </td>
                    {row.cells.map((cell) => (
                      <td
                        key={cell.monthKey}
                        onClick={() => setSelectedMonthKey(cell.monthKey)}
                        title={`${row.name} — ${cell.monthLabel}: ${formatFull(cell.profit, currency)} (${formatPct(cell.marginPct)})`}
                        style={{ backgroundColor: heatColor(cell.profit, maxHeatAbs, darkMode) }}
                        className="rounded-lg text-center px-2.5 py-2 font-mono text-[11px] font-bold text-white cursor-pointer hover:ring-2 hover:ring-white/60 transition-all whitespace-nowrap"
                      >
                        {cell.profit > 0 ? '+' : ''}
                        {formatCompact(cell.profit, currency)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* COMPLETE MONTHLY-WISE PROFIT & LOSS LEDGER TABLE */}
      <div className="rounded-3xl glass-panel overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-[var(--text)]">
              {lang === 'hi' ? 'महीने के हिसाब से पूरी रिपोर्ट (Monthly Ledger)' : 'Complete Monthly-Wise Profit & Loss Ledger'}
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Click any month row to inspect its category breakdown above.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 no-print">
            {[
              { id: 'all', label: `All (${pnl.monthly.length})` },
              { id: 'profit', label: `Profit (${pnl.kpis.profitMonthsCount})` },
              { id: 'loss', label: `Loss (${pnl.kpis.lossMonthsCount})` },
              { id: 'heavy_loss', label: `Heavy (${pnl.kpis.heavyLossCount})` },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setTableFilter(f.id)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                  tableFilter === f.id
                    ? f.id.includes('loss')
                      ? 'bg-rose-500/20 text-rose-400 border-rose-500/45'
                      : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/45'
                    : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)]'
                }`}
              >
                {f.label}
              </button>
            ))}
            <div className="relative w-44">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search month..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] pl-8 pr-2.5 py-1.5 text-xs text-[var(--text)] focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[var(--surface-2)]/70 uppercase tracking-wider text-[10px] text-[var(--text-muted)]">
              <tr>
                <th className="text-left px-5 py-3">Month</th>
                <th className="text-right px-4 py-3">Revenue</th>
                <th className="text-right px-4 py-3">{pnl.mode === 'variance' ? 'Baseline' : 'Cost / Exp'}</th>
                <th className="text-right px-4 py-3">Net Profit / Loss</th>
                <th className="text-right px-4 py-3">Margin %</th>
                <th className="text-right px-4 py-3">MoM Change</th>
                <th className="text-center px-4 py-3">Status</th>
                <th className="text-left px-5 py-3">Main Driver</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filteredMonthly.map((m) => {
                const badge = statusBadge(m.status, lang);
                const selected = selectedMonth?.key === m.key;
                return (
                  <tr
                    key={m.key}
                    onClick={() => setSelectedMonthKey(m.key)}
                    className={`cursor-pointer transition-colors ${
                      m.isHeavyLoss
                        ? 'bg-rose-500/[0.09] hover:bg-rose-500/[0.14]'
                        : selected
                        ? 'bg-emerald-500/[0.08]'
                        : 'hover:bg-[var(--surface-2)]/50'
                    }`}
                  >
                    <td className="px-5 py-3 font-bold text-[var(--text)] whitespace-nowrap">{m.label}</td>
                    <td className="px-4 py-3 text-right font-mono text-[var(--text)]">
                      {formatFull(m.revenue, currency)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[var(--text-muted)]">
                      {formatFull(m.expense, currency)}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono font-bold ${
                        m.net >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {m.net > 0 ? '+' : ''}
                      {formatFull(m.net, currency)}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono font-semibold ${
                        m.marginPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {formatPct(m.marginPct)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[var(--text-muted)]">
                      {m.momChangePct !== null ? formatPct(m.momChangePct) : '—'}
                    </td>
                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      <span className={`inline-block text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      {m.net < 0 && m.topLoser ? (
                        <span className="text-rose-400 font-semibold">
                          ↓ {m.topLoser.name}
                        </span>
                      ) : m.topWinner ? (
                        <span className="text-emerald-400 font-semibold">
                          ↑ {m.topWinner.name}
                        </span>
                      ) : (
                        <span className="text-[var(--text-muted)]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
