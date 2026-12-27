import React from 'react';
import {
  TrendingUp,
  TrendingDown,
  Lightbulb,
  Target,
  Activity,
  X,
  CheckCircle2,
} from 'lucide-react';
import { formatFull, formatFullDate, formatPct, prettyLabel } from '../lib/format';

export default function AnomalyInspector({ event, metricCol, currency, onClose }) {
  if (!event) return null;
  const isPeak = event.type === 'peak';

  return (
    <div
      className={`rounded-3xl border p-5 sm:p-6 transition-all ${
        isPeak
          ? 'border-emerald-500/35 bg-emerald-500/[0.04]'
          : 'border-rose-500/35 bg-rose-500/[0.04]'
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isPeak
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
            }`}
          >
            {isPeak ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  isPeak ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                }`}
              >
                {isPeak ? 'Peak Opportunity' : 'Dip Alert'}
              </span>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-[var(--surface-2)] text-[var(--text-muted)] border border-[var(--border)]">
                {event.severity} • Z={event.zScore}
              </span>
            </div>
            <h3 className="font-display text-lg font-bold text-[var(--text)] mt-1">
              {event.headline}
            </h3>
            <p className="text-xs text-[var(--text-muted)]">{formatFullDate(event.date)}</p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--surface-2)] text-[var(--text-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Numeric Snapshot */}
      <div className="grid grid-cols-3 gap-2.5 mb-4">
        <div className="rounded-xl bg-[var(--surface)]/80 border border-[var(--border)] p-3">
          <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
            {prettyLabel(metricCol)}
          </div>
          <div className="font-mono text-sm sm:text-base font-bold text-[var(--text)] mt-0.5">
            {formatFull(event.value, currency)}
          </div>
        </div>
        <div className="rounded-xl bg-[var(--surface)]/80 border border-[var(--border)] p-3">
          <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
            Expected
          </div>
          <div className="font-mono text-sm sm:text-base font-bold text-[var(--text-muted)] mt-0.5">
            {formatFull(event.baseline, currency)}
          </div>
        </div>
        <div className="rounded-xl bg-[var(--surface)]/80 border border-[var(--border)] p-3">
          <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
            Deviation
          </div>
          <div
            className={`font-mono text-sm sm:text-base font-bold mt-0.5 ${
              isPeak ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatPct(event.deltaVsBaseline)}
          </div>
        </div>
      </div>

      {/* Plain-English Root Cause */}
      <div className="rounded-2xl bg-[var(--surface)]/75 border border-[var(--border)] p-3.5 mb-4">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-400 mb-1.5">
          <Target className="w-3.5 h-3.5" /> Root-Cause Summary
        </div>
        <p className="text-xs sm:text-sm text-[var(--text)] leading-relaxed">{event.summary}</p>
      </div>

      {/* Segment Breakdown Bars */}
      {event.segmentBreakdown && event.segmentBreakdown.length > 0 && (
        <div className="mb-4">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">
            <Activity className="w-3.5 h-3.5" /> Segment Shift vs Average
          </div>
          <div className="space-y-2">
            {event.segmentBreakdown.map((seg) => {
              const barPct = Math.min(100, Math.max(8, Math.abs(seg.pct)));
              const pos = seg.pct >= 0;
              return (
                <div key={seg.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--text)]">{seg.name}</span>
                    <span className={`font-mono font-semibold ${pos ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {formatPct(seg.pct)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--surface-2)] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${pos ? 'bg-emerald-500' : 'bg-rose-500'}`}
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Action Playbook */}
      <div>
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-400 mb-2">
          <Lightbulb className="w-3.5 h-3.5" /> Recommended Action Playbook
        </div>
        <ul className="space-y-2">
          {(event.actions || []).map((action, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2 text-xs text-[var(--text-muted)] bg-[var(--surface)]/60 border border-[var(--border)] rounded-xl p-2.5"
            >
              <CheckCircle2
                className={`w-4 h-4 shrink-0 mt-0.5 ${isPeak ? 'text-emerald-400' : 'text-rose-400'}`}
              />
              <span className="text-[var(--text)]/90 leading-relaxed">{action}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
