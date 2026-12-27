import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from 'recharts';
import { GitBranch, Layers, TrendingDown, TrendingUp } from 'lucide-react';
import { formatCompact, formatFull, formatPct, prettyLabel } from '../lib/format';

export default function DriversTab({ analysis, currency, darkMode, onFilterSegment }) {
  const metricLabel = prettyLabel(analysis.metricCol);
  const gridStroke = darkMode ? 'rgba(148,163,184,0.09)' : 'rgba(15,23,42,0.08)';
  const tickColor = darkMode ? '#94A3B8' : '#64748B';

  return (
    <div className="space-y-6">
      {/* Segment Performance Charts */}
      {analysis.segmentStats.length > 0 ? (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="rounded-3xl glass-panel p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[var(--text)]">
                  Contribution by {prettyLabel(analysis.categoryCol)}
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Click a segment row below to isolate its peaks & dips.
                </p>
              </div>
              <Layers className="w-5 h-5 text-sky-400" />
            </div>

            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analysis.segmentStats} layout="vertical" margin={{ top: 4, right: 20, left: 10, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                  <XAxis
                    type="number"
                    tickFormatter={(v) => formatCompact(v, currency)}
                    tick={{ fill: tickColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={96}
                    tick={{ fill: darkMode ? '#E2E8F0' : '#0F172A', fontSize: 11, fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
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
                  <Bar dataKey="total" radius={[0, 10, 10, 0]} maxBarSize={32}>
                    {analysis.segmentStats.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={['#10B981', '#38BDF8', '#6366F1', '#F59E0B', '#EC4899'][idx % 5]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-3xl glass-panel p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[var(--text)]">
                  Growth Momentum (Late vs Early Half)
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Spots which segments are accelerating vs losing steam.
                </p>
              </div>
              <TrendingUp className="w-5 h-5 text-emerald-400" />
            </div>

            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analysis.segmentStats} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: tickColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fill: tickColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <ReferenceLine y={0} stroke={tickColor} strokeOpacity={0.5} />
                  <Tooltip
                    formatter={(v) => [formatPct(v), 'Growth']}
                    contentStyle={{
                      background: darkMode ? '#0D1424' : '#ffffff',
                      border: '1px solid rgba(148,163,184,0.2)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="growthPct" radius={[10, 10, 0, 0]} maxBarSize={56}>
                    {analysis.segmentStats.map((entry) => (
                      <Cell key={entry.name} fill={entry.growthPct >= 0 ? '#10B981' : '#F43F5E'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl glass-panel p-8 text-center">
          <Layers className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-2" />
          <p className="font-semibold text-[var(--text)]">No category segment column mapped</p>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Switch to Data Studio to assign a Category / Region / Segment column for breakdown charts.
          </p>
        </div>
      )}

      {/* Segment Scorecard Table */}
      {analysis.segmentStats.length > 0 && (
        <div className="rounded-3xl glass-panel overflow-hidden">
          <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[var(--text)]">
              Segment Performance Scorecard
            </h3>
            <span className="text-xs text-[var(--text-muted)]">Click any row to filter Radar</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--surface-2)]/70 text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th className="text-left px-6 py-3">Segment</th>
                  <th className="text-right px-4 py-3">Total {metricLabel}</th>
                  <th className="text-right px-4 py-3">Share</th>
                  <th className="text-right px-4 py-3">Period Growth</th>
                  <th className="text-right px-4 py-3">Peak Record</th>
                  <th className="text-right px-6 py-3">Dip Low</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {analysis.segmentStats.map((seg) => (
                  <tr
                    key={seg.name}
                    onClick={() => onFilterSegment(seg.name)}
                    className="hover:bg-emerald-500/[0.06] cursor-pointer transition-colors"
                  >
                    <td className="px-6 py-3.5 font-semibold text-[var(--text)]">{seg.name}</td>
                    <td className="px-4 py-3.5 text-right font-mono text-[var(--text)]">
                      {formatFull(seg.total, currency)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-[var(--text-muted)]">
                      {seg.sharePct}%
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-xs font-bold px-2.5 py-1 rounded-full ${
                          seg.growthPct >= 0
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-rose-500/15 text-rose-400'
                        }`}
                      >
                        {seg.growthPct >= 0 ? (
                          <TrendingUp className="w-3 h-3" />
                        ) : (
                          <TrendingDown className="w-3 h-3" />
                        )}
                        {formatPct(seg.growthPct)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-emerald-400">
                      {formatCompact(seg.peakVal, currency)}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-rose-400">
                      {formatCompact(seg.dipVal, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Metric Correlation Radar */}
      <div className="rounded-3xl glass-panel p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-400 mb-1">
              <GitBranch className="w-3.5 h-3.5" /> Correlation Radar (Pearson r)
            </div>
            <h3 className="font-display text-lg font-bold text-[var(--text)]">
              What Moves {metricLabel}?
            </h3>
          </div>
          <span className="text-xs text-[var(--text-muted)]">
            Range: -1.0 (inverse) to +1.0 (direct)
          </span>
        </div>

        {analysis.correlations.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {analysis.correlations.map((c) => {
              const absR = Math.abs(c.r);
              const isPos = c.r >= 0;
              return (
                <div
                  key={c.metric}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--text)]">{c.label}</span>
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        absR >= 0.7
                          ? isPos
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-rose-500/20 text-rose-400'
                          : 'bg-slate-500/20 text-[var(--text-muted)]'
                      }`}
                    >
                      {c.strength}
                    </span>
                  </div>
                  <div
                    className={`font-mono text-2xl font-bold ${
                      isPos ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {isPos ? '+' : ''}
                    {c.r.toFixed(2)}
                  </div>
                  <div className="h-2 rounded-full bg-[var(--surface)] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${isPos ? 'bg-emerald-500' : 'bg-rose-500'}`}
                      style={{ width: `${Math.max(8, absR * 100)}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] leading-snug">
                    {isPos
                      ? `Moves upward together with ${metricLabel}.`
                      : `Moves inversely when ${metricLabel} shifts.`}
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-[var(--text-muted)]">
            Add at least two numeric columns to your dataset to unlock automatic Pearson correlation discovery.
          </p>
        )}
      </div>
    </div>
  );
}
