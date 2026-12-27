import React, { useMemo, useState } from 'react';
import { Database, Search, ShieldCheck, Sliders, UploadCloud, Download } from 'lucide-react';
import { prettyLabel } from '../lib/format';

export default function DataStudioTab({
  rows,
  schema,
  dateCol,
  metricCol,
  categoryCol,
  onChangeDateCol,
  onChangeMetricCol,
  onChangeCategoryCol,
  onOpenUpload,
  onDownloadTemplate,
  anomalies,
}) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const pageSize = 15;

  const eventByDate = useMemo(() => {
    const m = {};
    (anomalies || []).forEach((a) => {
      m[String(a.date)] = a.type;
    });
    return m;
  }, [anomalies]);

  const filtered = useMemo(() => {
    if (!search.trim()) return rows;
    const q = search.toLowerCase();
    return rows.filter((r) =>
      Object.values(r).some((v) => String(v ?? '').toLowerCase().includes(q))
    );
  }, [rows, search]);

  const pageRows = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));

  return (
    <div className="space-y-6">
      {/* Data Health & Schema Mapping */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-3xl glass-panel p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Data Health Audit
              </div>
              <h3 className="font-display text-lg font-bold text-[var(--text)]">
                Dataset Quality Score
              </h3>
            </div>
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center font-display text-xl font-bold text-emerald-400">
              {schema.health.qualityScore}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-[var(--surface-2)]/70 border border-[var(--border)] p-3">
              <div className="text-[var(--text-muted)]">Total Rows</div>
              <div className="font-mono text-base font-bold text-[var(--text)] mt-0.5">
                {schema.health.rowCount.toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl bg-[var(--surface-2)]/70 border border-[var(--border)] p-3">
              <div className="text-[var(--text-muted)]">Columns</div>
              <div className="font-mono text-base font-bold text-[var(--text)] mt-0.5">
                {schema.health.colCount}
              </div>
            </div>
            <div className="rounded-xl bg-[var(--surface-2)]/70 border border-[var(--border)] p-3">
              <div className="text-[var(--text-muted)]">Completeness</div>
              <div className="font-mono text-base font-bold text-emerald-400 mt-0.5">
                {schema.health.completeness}%
              </div>
            </div>
            <div className="rounded-xl bg-[var(--surface-2)]/70 border border-[var(--border)] p-3">
              <div className="text-[var(--text-muted)]">Duplicate Rows</div>
              <div className="font-mono text-base font-bold text-[var(--text)] mt-0.5">
                {schema.health.duplicates}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={onOpenUpload}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold"
            >
              <UploadCloud className="w-4 h-4" /> Replace Dataset
            </button>
            <button
              onClick={onDownloadTemplate}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs font-semibold text-[var(--text)]"
            >
              <Download className="w-4 h-4 text-sky-400" /> Sample CSV
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-3xl glass-panel p-6 space-y-5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-400 mb-1">
              <Sliders className="w-3.5 h-3.5" /> Smart Schema Mapper
            </div>
            <h3 className="font-display text-lg font-bold text-[var(--text)]">
              Remap Columns for Any Spreadsheet Format
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              TrendPulse auto-detects columns on upload. Override them anytime below — charts update immediately.
            </p>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-[var(--text)]">Time / Date Column</span>
              <select
                value={dateCol}
                onChange={(e) => onChangeDateCol(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-xs font-semibold text-[var(--text)] focus:outline-none focus:border-emerald-500"
              >
                {schema.columns.map((c) => (
                  <option key={c} value={c}>
                    {prettyLabel(c)}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-[var(--text)]">Primary KPI Metric</span>
              <select
                value={metricCol}
                onChange={(e) => onChangeMetricCol(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-xs font-semibold text-[var(--text)] focus:outline-none focus:border-emerald-500"
              >
                {schema.numericCols.map((c) => (
                  <option key={c} value={c}>
                    {prettyLabel(c)}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-[var(--text)]">Group / Segment</span>
              <select
                value={categoryCol}
                onChange={(e) => onChangeCategoryCol(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-xs font-semibold text-[var(--text)] focus:outline-none focus:border-emerald-500"
              >
                <option value="">None (Overall Only)</option>
                {schema.categoryCols.map((c) => (
                  <option key={c} value={c}>
                    {prettyLabel(c)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {schema.columns.map((col) => {
              const isNum = schema.numericCols.includes(col);
              const isDate = schema.dateCols.includes(col);
              return (
                <span
                  key={col}
                  className={`text-[11px] font-mono px-2.5 py-1 rounded-lg border ${
                    isNum
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                      : isDate
                      ? 'border-sky-500/30 bg-sky-500/10 text-sky-400'
                      : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)]'
                  }`}
                >
                  {col}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interactive Raw Data Table */}
      <div className="rounded-3xl glass-panel overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-400" />
            <h3 className="font-display text-base font-bold text-[var(--text)]">
              Raw Data Inspector ({filtered.length} rows)
            </h3>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Search values, dates, segments..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] pl-9 pr-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[var(--surface-2)]/70 uppercase tracking-wider text-[10px] text-[var(--text-muted)]">
              <tr>
                <th className="text-left px-4 py-3">Signal</th>
                {schema.columns.map((c) => (
                  <th key={c} className="text-left px-4 py-3 whitespace-nowrap">
                    {prettyLabel(c)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {pageRows.map((row, idx) => {
                const sig = eventByDate[String(row[dateCol] ?? '')];
                return (
                  <tr
                    key={idx}
                    className={
                      sig === 'peak'
                        ? 'bg-emerald-500/[0.04]'
                        : sig === 'dip'
                        ? 'bg-rose-500/[0.04]'
                        : 'hover:bg-[var(--surface-2)]/40'
                    }
                  >
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      {sig === 'peak' ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">
                          PEAK
                        </span>
                      ) : sig === 'dip' ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400">
                          DIP
                        </span>
                      ) : (
                        <span className="text-[10px] text-[var(--text-muted)]">—</span>
                      )}
                    </td>
                    {schema.columns.map((c) => (
                      <td
                        key={c}
                        className={`px-4 py-2.5 whitespace-nowrap ${
                          schema.numericCols.includes(c)
                            ? 'font-mono text-[var(--text)]'
                            : 'text-[var(--text)]/90'
                        }`}
                      >
                        {typeof row[c] === 'number' ? row[c].toLocaleString() : String(row[c] ?? '')}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-3 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span>
            Page {page + 1} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="px-3 py-1.5 rounded-lg border border-[var(--border)] disabled:opacity-40 hover:border-emerald-500/40"
            >
              Prev
            </button>
            <button
              disabled={page >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="px-3 py-1.5 rounded-lg border border-[var(--border)] disabled:opacity-40 hover:border-emerald-500/40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
