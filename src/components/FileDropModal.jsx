import React, { useRef, useState } from 'react';
import Papa from 'papaparse';
import {
  X,
  UploadCloud,
  FileSpreadsheet,
  Download,
  AlertTriangle,
  Sparkles,
  ClipboardPaste,
  Plus,
  Trash2,
} from 'lucide-react';

const BLANK_12_MONTHS = [
  '2026-01-01',
  '2026-02-01',
  '2026-03-01',
  '2026-04-01',
  '2026-05-01',
  '2026-06-01',
  '2026-07-01',
  '2026-08-01',
  '2026-09-01',
  '2026-10-01',
  '2026-11-01',
  '2026-12-01',
].map((date) => ({ Date: date, Category: '', Revenue: '', Expense: '' }));

export default function FileDropModal({
  open,
  onClose,
  onFileSelected,
  onManualDataSubmitted,
  onDownloadTemplate,
  uploadError,
  isParsing,
  initialMode = 'upload',
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [mode, setMode] = useState(initialMode);
  const [pasteText, setPasteText] = useState('');
  const [localError, setLocalError] = useState('');
  const [datasetTitle, setDatasetTitle] = useState('');
  const [manualRows, setManualRows] = useState(BLANK_12_MONTHS);

  React.useEffect(() => {
    if (open) {
      setMode(initialMode);
      setLocalError('');
    }
  }, [open, initialMode]);

  if (!open) return null;

  const handleParsePaste = () => {
    setLocalError('');
    if (!pasteText.trim()) {
      setLocalError('Please paste CSV or tab-separated rows copied from Excel / Google Sheets.');
      return;
    }
    const parsed = Papa.parse(pasteText.trim(), {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: true,
    });
    if (!parsed.data || parsed.data.length < 1) {
      setLocalError('Could not read rows. Make sure the first line contains column headers (e.g., Date, Category, Revenue, Expense).');
      return;
    }
    onManualDataSubmitted(datasetTitle.trim() || 'New Data Folder', parsed.data);
  };

  const handleSubmitManual = () => {
    setLocalError('');
    const valid = manualRows
      .filter((r) => r.Date && (r.Revenue !== '' || r.Expense !== ''))
      .map((r) => ({
        Date: r.Date,
        Category: r.Category.trim() || 'General',
        Revenue: Number(r.Revenue) || 0,
        Expense: Number(r.Expense) || 0,
        Profit: (Number(r.Revenue) || 0) - (Number(r.Expense) || 0),
      }));
    if (valid.length < 1) {
      setLocalError('Please fill at least 1 month with your real Revenue or Expense numbers.');
      return;
    }
    onManualDataSubmitted(datasetTitle.trim() || 'My Monthly Data', valid);
  };

  const activeError = localError || uploadError;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
          <div>
            <h3 className="font-display text-lg font-bold text-[var(--text)]">
              Create Real Data Folder
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Upload your real Excel/CSV, paste from Google Sheets, or enter monthly numbers. Saved locally in IndexedDB.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Input Mode Tabs */}
        <div className="px-6 pt-4 flex flex-wrap items-center gap-2 border-b border-[var(--border)] pb-3">
          {[
            { id: 'upload', label: 'Upload CSV / Excel', icon: UploadCloud },
            { id: 'paste', label: 'Paste from Excel', icon: ClipboardPaste },
            { id: 'manual', label: 'Enter 12-Month Data', icon: Plus },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setMode(tab.id);
                setLocalError('');
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                mode === tab.id
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          {mode === 'upload' && (
            <>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  const f = e.dataTransfer?.files?.[0];
                  if (f) onFileSelected(f);
                }}
                onClick={() => inputRef.current?.click()}
                className={`cursor-pointer rounded-2xl border-2 border-dashed p-9 text-center transition-all ${
                  dragging
                    ? 'border-emerald-400 bg-emerald-500/10'
                    : 'border-[var(--border)] hover:border-emerald-500/60 bg-[var(--surface-2)]/50'
                }`}
              >
                <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                  {isParsing ? (
                    <div className="w-6 h-6 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <UploadCloud className="w-7 h-7 text-emerald-400" />
                  )}
                </div>
                <p className="font-semibold text-[var(--text)]">
                  {isParsing ? 'Analyzing & saving your folder...' : 'Click to browse or drag & drop your file'}
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Supports <span className="font-mono">.CSV</span>, <span className="font-mono">.TSV</span>,{' '}
                  <span className="font-mono">.XLSX</span>, and <span className="font-mono">.XLS</span>
                </p>
                <input
                  ref={inputRef}
                  type="file"
                  accept=".csv,.tsv,.xlsx,.xls"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onFileSelected(f);
                    e.target.value = '';
                  }}
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-4 py-3">
                <div className="flex items-center gap-3">
                  <FileSpreadsheet className="w-5 h-5 text-sky-400" />
                  <div>
                    <p className="text-xs font-semibold text-[var(--text)]">Need column headers?</p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Download a blank CSV template (Date, Category, Revenue, Total_Cost, Orders, Returns, Profit).
                    </p>
                  </div>
                </div>
                <button
                  onClick={onDownloadTemplate}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:border-sky-400/50 text-xs font-semibold text-[var(--text)]"
                >
                  <Download className="w-3.5 h-3.5 text-sky-400" /> Blank CSV
                </button>
              </div>
            </>
          )}

          {mode === 'paste' && (
            <div className="space-y-3">
              <input
                type="text"
                value={datasetTitle}
                onChange={(e) => setDatasetTitle(e.target.value)}
                placeholder="Folder Name (e.g., My Store 2026)"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs font-semibold text-[var(--text)] focus:outline-none focus:border-emerald-500"
              />
              <textarea
                rows={8}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={`Paste rows directly from Excel or Google Sheets (first row = column names):\n\nDate,Category,Revenue,Expense,Profit`}
                className="w-full rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5 text-xs font-mono text-[var(--text)] focus:outline-none focus:border-emerald-500"
              />
              <button
                onClick={handleParsePaste}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold"
              >
                <Sparkles className="w-4 h-4" /> Save Folder &amp; Analyze Real Data
              </button>
            </div>
          )}

          {mode === 'manual' && (
            <div className="space-y-3">
              <input
                type="text"
                value={datasetTitle}
                onChange={(e) => setDatasetTitle(e.target.value)}
                placeholder="Folder / Business Name (e.g., Main Shop FY2026)"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs font-semibold text-[var(--text)] focus:outline-none focus:border-emerald-500"
              />
              <div className="overflow-x-auto rounded-2xl border border-[var(--border)] max-h-[320px] overflow-y-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[var(--surface-2)] text-[10px] uppercase text-[var(--text-muted)] sticky top-0">
                    <tr>
                      <th className="text-left px-3 py-2">Month Date</th>
                      <th className="text-left px-3 py-2">Category</th>
                      <th className="text-right px-3 py-2">Revenue</th>
                      <th className="text-right px-3 py-2">Expense / Cost</th>
                      <th className="text-right px-3 py-2">Net P&amp;L</th>
                      <th className="w-8" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {manualRows.map((row, idx) => {
                      const hasVals = row.Revenue !== '' || row.Expense !== '';
                      const net = (Number(row.Revenue) || 0) - (Number(row.Expense) || 0);
                      return (
                        <tr key={idx}>
                          <td className="p-1.5">
                            <input
                              type="date"
                              value={row.Date}
                              onChange={(e) =>
                                setManualRows((rs) =>
                                  rs.map((x, i) => (i === idx ? { ...x, Date: e.target.value } : x))
                                )
                              }
                              className="w-full rounded-lg bg-[var(--surface-2)] border border-[var(--border)] px-2 py-1 text-[11px] text-[var(--text)]"
                            />
                          </td>
                          <td className="p-1.5">
                            <input
                              type="text"
                              value={row.Category}
                              placeholder="Product / Dept"
                              onChange={(e) =>
                                setManualRows((rs) =>
                                  rs.map((x, i) => (i === idx ? { ...x, Category: e.target.value } : x))
                                )
                              }
                              className="w-full rounded-lg bg-[var(--surface-2)] border border-[var(--border)] px-2 py-1 text-[11px] text-[var(--text)]"
                            />
                          </td>
                          <td className="p-1.5">
                            <input
                              type="number"
                              value={row.Revenue}
                              placeholder="0"
                              onChange={(e) =>
                                setManualRows((rs) =>
                                  rs.map((x, i) => (i === idx ? { ...x, Revenue: e.target.value } : x))
                                )
                              }
                              className="w-full text-right font-mono rounded-lg bg-[var(--surface-2)] border border-[var(--border)] px-2 py-1 text-[11px] text-[var(--text)]"
                            />
                          </td>
                          <td className="p-1.5">
                            <input
                              type="number"
                              value={row.Expense}
                              placeholder="0"
                              onChange={(e) =>
                                setManualRows((rs) =>
                                  rs.map((x, i) => (i === idx ? { ...x, Expense: e.target.value } : x))
                                )
                              }
                              className="w-full text-right font-mono rounded-lg bg-[var(--surface-2)] border border-[var(--border)] px-2 py-1 text-[11px] text-[var(--text)]"
                            />
                          </td>
                          <td
                            className={`px-3 py-1 text-right font-mono font-bold whitespace-nowrap ${
                              !hasVals ? 'text-[var(--text-muted)]' : net >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {hasVals ? `${net >= 0 ? '+' : ''}${net.toLocaleString()}` : '—'}
                          </td>
                          <td className="p-1">
                            <button
                              onClick={() => setManualRows((rs) => rs.filter((_, i) => i !== idx))}
                              className="p-1 text-[var(--text-muted)] hover:text-rose-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between gap-3">
                <button
                  onClick={() =>
                    setManualRows((rs) => [
                      ...rs,
                      { Date: '', Category: '', Revenue: '', Expense: '' },
                    ])
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs font-semibold text-[var(--text)]"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Row
                </button>
                <button
                  onClick={handleSubmitManual}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold"
                >
                  <Sparkles className="w-4 h-4" /> Save Folder &amp; Analyze Real P&amp;L
                </button>
              </div>
            </div>
          )}

          {activeError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-400 flex items-center gap-2 font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{activeError}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
