import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Copy,
  Check,
  Download,
  FileText,
  Languages,
  Printer,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { exportExecutiveMarkdown } from '../lib/analyticsEngine';
import { formatCompact, formatFull, formatPct, prettyLabel } from '../lib/format';

export default function ExecutiveBriefTab({ analysis, datasetName, currency, darkMode }) {
  const [lang, setLang] = useState('en');
  const [copied, setCopied] = useState(false);

  // What-If Simulator Sliders
  const [dipRecoveryPct, setDipRecoveryPct] = useState(60);
  const [peakScalePct, setPeakScalePct] = useState(15);
  const [efficiencyLiftPct, setEfficiencyLiftPct] = useState(5);

  const brief = analysis.executiveBrief[lang];
  const metricLabel = prettyLabel(analysis.metricCol);

  const simData = useMemo(() => {
    const baseTotal = analysis.kpis.totalValue;
    const dipPool = analysis.kpis.estimatedDipLoss || baseTotal * 0.08;
    const topPeakContribution = analysis.kpis.topPeak?.value || baseTotal * 0.1;

    const recovered = dipPool * (dipRecoveryPct / 100);
    const scaled = topPeakContribution * (peakScalePct / 100) * Math.max(1, Math.min(3, analysis.kpis.peakCount));
    const baselineLift = baseTotal * (efficiencyLiftPct / 100);
    const projectedTotal = baseTotal + recovered + scaled + baselineLift;
    const netLiftPct = baseTotal > 0 ? ((projectedTotal - baseTotal) / baseTotal) * 100 : 0;

    return {
      baseTotal,
      recovered,
      scaled,
      baselineLift,
      projectedTotal,
      netLiftPct,
      chartRows: [
        { name: 'Current Total', value: Math.round(baseTotal), fill: '#64748B' },
        { name: '+ Dip Recovery', value: Math.round(baseTotal + recovered), fill: '#F43F5E' },
        { name: '+ Peak Scaling', value: Math.round(baseTotal + recovered + scaled), fill: '#10B981' },
        { name: 'Projected Total', value: Math.round(projectedTotal), fill: '#38BDF8' },
      ],
    };
  }, [analysis, dipRecoveryPct, peakScalePct, efficiencyLiftPct]);

  const handleCopy = async () => {
    const text = [
      `TrendPulse Executive Brief — ${datasetName}`,
      brief.headline,
      '',
      ...brief.bullets.map((b) => `• ${b}`),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="space-y-6">
      {/* Executive Brief Card */}
      <div className="rounded-3xl glass-panel p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1">
              <FileText className="w-3.5 h-3.5" /> Automated Executive Brief
            </div>
            <h2 className="font-display text-2xl font-bold text-[var(--text)]">
              Plain-Language Insights for {datasetName}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            {/* Bilingual EN / HI Toggle */}
            <div className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-1">
              <button
                onClick={() => setLang('en')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  lang === 'en'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                <Languages className="w-3.5 h-3.5" /> EN
              </button>
              <button
                onClick={() => setLang('hi')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  lang === 'hi'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                हिंदी
              </button>
            </div>

            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] hover:border-emerald-500/40 text-xs font-semibold text-[var(--text)]"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>

            <button
              onClick={() => exportExecutiveMarkdown(analysis, datasetName, currency, lang)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold"
            >
              <Download className="w-3.5 h-3.5" /> Export .MD
            </button>

            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] hover:border-sky-400/50 text-xs font-semibold text-[var(--text)]"
            >
              <Printer className="w-3.5 h-3.5 text-sky-400" /> Print
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-5 mb-6">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <p className="font-display text-lg font-semibold text-[var(--text)] leading-snug">
              {brief.headline}
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-3.5">
          {brief.bullets.map((bullet, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/55 p-4 flex items-start gap-3"
            >
              <span className="w-6 h-6 rounded-lg bg-sky-500/15 text-sky-400 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <p className="text-sm text-[var(--text)]/90 leading-relaxed">{bullet}</p>
            </div>
          ))}
        </div>
      </div>

      {/* WHAT-IF GROWTH SIMULATOR */}
      <div className="rounded-3xl glass-panel p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400 mb-1">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Interactive What-If Simulator
            </div>
            <h3 className="font-display text-xl font-bold text-[var(--text)]">
              Model Recovery & Growth Impact on {metricLabel}
            </h3>
          </div>
          <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-right">
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
              Projected Net Lift
            </div>
            <div className="font-display text-xl font-bold text-[var(--text)] tabular-nums">
              {formatCompact(simData.projectedTotal, currency)}{' '}
              <span className="text-sm text-emerald-400">
                ({formatPct(simData.netLiftPct)})
              </span>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-center">
          {/* Sliders */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-[var(--text)]">Recover Flagged Dips</span>
                <span className="font-mono font-bold text-rose-400">{dipRecoveryPct}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={dipRecoveryPct}
                onChange={(e) => setDipRecoveryPct(Number(e.target.value))}
                className="w-full pulse-slider pulse-slider-dip"
              />
              <p className="text-xs text-[var(--text-muted)]">
                Reclaims <span className="font-mono text-[var(--text)]">{formatFull(simData.recovered, currency)}</span> from detected dip shortfalls.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-[var(--text)]">Scale Top Peak Campaigns</span>
                <span className="font-mono font-bold text-emerald-400">+{peakScalePct}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="50"
                value={peakScalePct}
                onChange={(e) => setPeakScalePct(Number(e.target.value))}
                className="w-full pulse-slider"
              />
              <p className="text-xs text-[var(--text-muted)]">
                Adds <span className="font-mono text-[var(--text)]">{formatFull(simData.scaled, currency)}</span> by repeating winning peak periods.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-[var(--text)]">Baseline Execution Lift</span>
                <span className="font-mono font-bold text-sky-400">+{efficiencyLiftPct}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="25"
                value={efficiencyLiftPct}
                onChange={(e) => setEfficiencyLiftPct(Number(e.target.value))}
                className="w-full pulse-slider pulse-slider-accent"
              />
              <p className="text-xs text-[var(--text-muted)]">
                Compounds <span className="font-mono text-[var(--text)]">{formatFull(simData.baselineLift, currency)}</span> across regular operations.
              </p>
            </div>

            <div className="rounded-xl bg-[var(--surface-2)]/70 border border-[var(--border)] p-3 flex items-center gap-2.5 text-xs text-[var(--text-muted)]">
              <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                Note: Calculations dynamically use your dataset&apos;s real dip gap & peak magnitude.
              </span>
            </div>
          </div>

          {/* Projection Bar Chart */}
          <div className="lg:col-span-7 h-[290px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={simData.chartRows} margin={{ top: 16, right: 16, left: -4, bottom: 8 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={darkMode ? 'rgba(148,163,184,0.09)' : 'rgba(15,23,42,0.08)'}
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  tick={{ fill: darkMode ? '#94A3B8' : '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => formatCompact(v, currency)}
                  tick={{ fill: darkMode ? '#94A3B8' : '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={68}
                />
                <Tooltip
                  formatter={(value) => [formatFull(value, currency), metricLabel]}
                  contentStyle={{
                    background: darkMode ? '#0D1424' : '#ffffff',
                    border: '1px solid rgba(148,163,184,0.2)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="value" radius={[12, 12, 0, 0]} maxBarSize={76}>
                  {simData.chartRows.map((entry, idx) => (
                    <Cell key={idx} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
