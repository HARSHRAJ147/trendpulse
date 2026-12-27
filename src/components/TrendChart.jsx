import React, { useMemo, useState } from 'react';
import {
  Area,
  Bar,
  Cell,
  ComposedChart,
  Line,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from 'recharts';
import { Activity, BarChart3, Eye, EyeOff, LineChart as LineIcon, TrendingUp, TrendingDown } from 'lucide-react';
import { formatCompact, formatFull, formatFullDate, formatPct, formatShortDate, prettyLabel } from '../lib/format';

function CustomEventDot({ cx, cy, payload, selectedEventId, onSelectPoint }) {
  if (cx === undefined || cy === undefined || !payload?.eventType) return null;
  const isPeak = payload.eventType === 'peak';
  const color = isPeak ? '#10B981' : '#F43F5E';
  const isSelected = selectedEventId && selectedEventId.endsWith(payload.date);

  return (
    <g
      onClick={(e) => {
        e.stopPropagation();
        onSelectPoint(payload.date);
      }}
      style={{ cursor: 'pointer' }}
    >
      <circle
        cx={cx}
        cy={cy}
        r={isSelected ? 15 : 11}
        fill={color}
        opacity={isSelected ? 0.35 : 0.2}
      />
      <circle
        cx={cx}
        cy={cy}
        r={isSelected ? 7.5 : 6}
        fill={color}
        stroke="#0B1120"
        strokeWidth={2}
      />
    </g>
  );
}

function CustomTooltip({ active, payload, currency, metricLabel }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xl p-3.5 shadow-2xl min-w-[210px]">
      <div className="flex items-center justify-between gap-3 mb-2">
        <span className="text-xs font-semibold text-[var(--text)]">
          {row.isForecast ? `Projected (${row.date})` : formatFullDate(row.date)}
        </span>
        {row.eventType && (
          <span
            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
              row.eventType === 'peak'
                ? 'bg-emerald-500/20 text-emerald-400'
                : 'bg-rose-500/20 text-rose-400'
            }`}
          >
            {row.eventType}
          </span>
        )}
      </div>

      <div className="space-y-1.5 text-xs">
        {row.value !== null && row.value !== undefined && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-[var(--text-muted)]">{metricLabel}</span>
            <span className="font-mono font-bold text-[var(--text)]">
              {formatFull(row.value, currency)}
            </span>
          </div>
        )}
        {row.ma !== null && row.ma !== undefined && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-[var(--text-muted)]">Moving Avg</span>
            <span className="font-mono text-slate-400">{formatFull(row.ma, currency)}</span>
          </div>
        )}
        {row.forecast !== null && row.forecast !== undefined && row.isForecast && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-sky-400">Forecast</span>
            <span className="font-mono font-bold text-sky-400">
              {formatFull(row.forecast, currency)}
            </span>
          </div>
        )}
        {row.deltaVsBaseline !== undefined && !row.isForecast && (
          <div className="flex items-center justify-between gap-4 pt-1 border-t border-[var(--border)]">
            <span className="text-[var(--text-muted)]">vs Baseline</span>
            <span
              className={`font-mono font-bold ${
                row.deltaVsBaseline >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {formatPct(row.deltaVsBaseline)}
            </span>
          </div>
        )}
      </div>
      {row.eventType && (
        <div className="mt-2 pt-1.5 border-t border-[var(--border)] text-[10px] text-emerald-400 font-medium">
          Click marker to inspect root cause →
        </div>
      )}
    </div>
  );
}

export default function TrendChart({
  analysis,
  currency,
  darkMode,
  selectedEventId,
  onSelectAnomalyByDate,
  rangeSlice,
}) {
  const [showMA, setShowMA] = useState(true);
  const [showTrend, setShowTrend] = useState(false);
  const [showForecast, setShowForecast] = useState(true);
  const [showBands, setShowBands] = useState(true);
  const [vizType, setVizType] = useState('area'); // 'area' | 'line' | 'bar'

  const chartData = useMemo(() => {
    const base = showForecast ? analysis.forecastSeries : analysis.series;
    if (rangeSlice === 'ALL') return base;
    const realLen = analysis.series.length;
    if (rangeSlice === 'LAST_50') {
      const start = Math.floor(realLen * 0.5);
      return base.slice(start);
    }
    if (rangeSlice === 'LAST_30') {
      const start = Math.floor(realLen * 0.7);
      return base.slice(start);
    }
    return base;
  }, [analysis, showForecast, rangeSlice]);

  const metricLabel = prettyLabel(analysis.metricCol);
  const gridStroke = darkMode ? 'rgba(148,163,184,0.09)' : 'rgba(15,23,42,0.08)';
  const tickColor = darkMode ? '#94A3B8' : '#64748B';

  return (
    <div className="rounded-3xl glass-panel p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-lg font-bold text-[var(--text)]">
              Pulse Radar — {metricLabel}
            </h2>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
              {analysis.kpis.peakCount} Peaks
            </span>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-400">
              {analysis.kpis.dipCount} Dips
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Click any glowing emerald Peak or coral Dip dot to inspect its root-cause driver & playbook.
          </p>
        </div>

        {/* Live Chart Type Switcher + Layer Toggles */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-0.5">
            {[
              { id: 'area', label: 'Area', icon: Activity },
              { id: 'line', label: 'Line', icon: LineIcon },
              { id: 'bar', label: 'Bar', icon: BarChart3 },
            ].map((v) => (
              <button
                key={v.id}
                onClick={() => setVizType(v.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                  vizType === v.id
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                <v.icon className="w-3 h-3" />
                {v.label}
              </button>
            ))}
          </div>

          {[
            { label: 'Moving Avg', active: showMA, toggle: () => setShowMA((v) => !v), color: 'text-slate-400' },
            { label: 'Trendline', active: showTrend, toggle: () => setShowTrend((v) => !v), color: 'text-amber-400' },
            { label: 'Bands', active: showBands, toggle: () => setShowBands((v) => !v), color: 'text-indigo-400' },
            { label: 'Forecast', active: showForecast, toggle: () => setShowForecast((v) => !v), color: 'text-sky-400' },
          ].map((btn) => (
            <button
              key={btn.label}
              onClick={btn.toggle}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition-all ${
                btn.active
                  ? 'border-emerald-500/35 bg-[var(--surface-2)] text-[var(--text)]'
                  : 'border-[var(--border)] bg-transparent text-[var(--text-muted)] opacity-60 hover:opacity-100'
              }`}
            >
              {btn.active ? <Eye className={`w-3 h-3 ${btn.color}`} /> : <EyeOff className="w-3 h-3" />}
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      <div className="h-[340px] sm:h-[380px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 16, right: 16, left: -4, bottom: 8 }}>
            <defs>
              <linearGradient id="tpMainArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10B981" stopOpacity={darkMode ? 0.28 : 0.22} />
                <stop offset="100%" stopColor="#10B981" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="tpBandFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366F1" stopOpacity={0.09} />
                <stop offset="100%" stopColor="#6366F1" stopOpacity={0.02} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={(v) => (String(v).startsWith('F+') ? v : formatShortDate(v))}
              tick={{ fill: tickColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              minTickGap={22}
            />
            <YAxis
              tickFormatter={(v) => formatCompact(v, currency)}
              tick={{ fill: tickColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={64}
            />
            <Tooltip content={<CustomTooltip currency={currency} metricLabel={metricLabel} />} />

            <ReferenceLine
              y={analysis.kpis.avgValue}
              stroke={darkMode ? 'rgba(148,163,184,0.28)' : 'rgba(71,85,105,0.25)'}
              strokeDasharray="2 4"
            />

            {showBands && (
              <>
                <Area
                  type="monotone"
                  dataKey="upperBand"
                  stroke="none"
                  fill="url(#tpBandFill)"
                  connectNulls={false}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="lowerBand"
                  stroke="#6366F1"
                  strokeOpacity={0.22}
                  strokeWidth={1}
                  strokeDasharray="2 3"
                  dot={false}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              </>
            )}

            {vizType === 'bar' ? (
              <Bar
                dataKey="value"
                name={metricLabel}
                radius={[6, 6, 0, 0]}
                maxBarSize={36}
                onClick={(d) => {
                  if (d?.date && d?.eventType) onSelectAnomalyByDate(d.date);
                }}
                cursor="pointer"
              >
                {chartData.map((entry, idx) => (
                  <Cell
                    key={idx}
                    fill={
                      entry.eventType === 'dip'
                        ? '#F43F5E'
                        : entry.eventType === 'peak'
                        ? '#10B981'
                        : '#38BDF8'
                    }
                  />
                ))}
              </Bar>
            ) : (
              <Area
                type="monotone"
                dataKey="value"
                name={metricLabel}
                stroke="#10B981"
                strokeWidth={2.7}
                fill={vizType === 'area' ? 'url(#tpMainArea)' : 'none'}
                fillOpacity={vizType === 'area' ? 1 : 0}
                activeDot={{ r: 6, fill: '#10B981', stroke: '#fff', strokeWidth: 2 }}
                dot={(props) => (
                  <CustomEventDot
                    key={props.index}
                    {...props}
                    selectedEventId={selectedEventId}
                    onSelectPoint={onSelectAnomalyByDate}
                  />
                )}
                connectNulls={false}
              />
            )}

            {showMA && (
              <Line
                type="monotone"
                dataKey="ma"
                name="Moving Avg"
                stroke="#94A3B8"
                strokeWidth={1.7}
                strokeDasharray="4 4"
                dot={false}
                connectNulls={false}
              />
            )}

            {showTrend && (
              <Line
                type="monotone"
                dataKey="trend"
                name="Linear Trend"
                stroke="#F59E0B"
                strokeWidth={1.8}
                dot={false}
              />
            )}

            {showForecast && (
              <Line
                type="monotone"
                dataKey="forecast"
                name="Forecast"
                stroke="#38BDF8"
                strokeWidth={2.5}
                strokeDasharray="6 5"
                dot={{ r: 3.5, fill: '#38BDF8', stroke: '#0B1120', strokeWidth: 1.5 }}
                connectNulls
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Bottom Chart Legend */}
      <div className="mt-4 pt-3.5 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-glowPeak" /> Peak Anomaly
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400 shadow-glowDip" /> Dip Alert
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 bg-slate-400 border-t border-dashed border-slate-400" /> Moving Avg Baseline
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 bg-sky-400" /> Next-Period Forecast
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px]">
          <span className="inline-flex items-center gap-1 text-emerald-400">
            <TrendingUp className="w-3.5 h-3.5" />
            Max {formatCompact(analysis.kpis.topPeak.value, currency)}
          </span>
          <span className="inline-flex items-center gap-1 text-rose-400">
            <TrendingDown className="w-3.5 h-3.5" />
            Min {formatCompact(analysis.kpis.worstDip.value, currency)}
          </span>
        </div>
      </div>
    </div>
  );
}
