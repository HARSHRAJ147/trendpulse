// Clean real-data landing & workspace entry — ZERO fake or demo datasets.
// Users upload real CSV/Excel files, paste real spreadsheet rows, or enter
// their own monthly numbers to create persistent Data Folders stored in IndexedDB.

import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Bot,
  FileSpreadsheet,
  Film,
  FolderOpen,
  FolderPlus,
  GitBranch,
  Layers,
  Moon,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Trash2,
  UploadCloud,
  Wallet,
  AlertTriangle,
  ArrowRight,
  ClipboardPaste,
  Download,
  Play,
  Sparkles,
  Youtube,
} from 'lucide-react';
import Logo from './Logo';

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, delay: i * 0.07, ease: [0.22, 1, 0.36, 1] },
  }),
};

export default function LandingPage({
  darkMode,
  onToggleTheme,
  savedFolders = [],
  onOpenFolder,
  onDeleteFolder,
  onOpenDataModal,
  onFileSelected,
  onDownloadTemplate,
  onExportBackup,
  onImportBackup,
  uploadError,
  isParsing,
}) {
  const fileInputRef = useRef(null);
  const videoFileInputRef = useRef(null);
  const backupInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) onFileSelected(file);
  };

  return (
    <div className="min-h-screen relative overflow-x-clip">
      {/* Ambient Background */}
      <div
        className={`pointer-events-none fixed inset-0 -z-10 ${
          darkMode ? 'gradient-mesh-dark' : 'gradient-mesh-light'
        }`}
      />
      <div className="pointer-events-none fixed inset-0 -z-10 bg-grid-pattern opacity-40" />

      {/* Clean Sticky Top Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <a href="#top" className="focus:outline-none">
            <Logo size={36} />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--text-muted)]">
            <a href="#workspace" className="hover:text-[var(--text)] transition-colors">
              My Folders
            </a>
            <a href="#capabilities" className="hover:text-[var(--text)] transition-colors">
              Tools
            </a>
            <a href="#how-it-works" className="hover:text-[var(--text)] transition-colors">
              Workflow
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={onToggleTheme}
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={() => {
                if (savedFolders.length > 0) onOpenFolder(savedFolders[0].id, 'video');
                else videoFileInputRef.current?.click();
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold shadow-lg shadow-red-600/25 transition-all"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>AI YouTube Video</span>
            </button>
            <button
              onClick={() => onOpenDataModal('manual')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-emerald-500/50 text-sm font-semibold text-[var(--text)] transition-all"
            >
              <FolderPlus className="w-4 h-4 text-emerald-400" />
              <span>New Entry</span>
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold shadow-lg shadow-emerald-500/20 transition-all"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Upload Data</span>
            </button>
          </div>
        </div>
      </header>

      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.tsv,.xlsx,.xls"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFileSelected(f, 'folders');
          e.target.value = '';
        }}
      />
      <input
        ref={videoFileInputRef}
        type="file"
        accept=".csv,.tsv,.xlsx,.xls"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFileSelected(f, 'video');
          e.target.value = '';
        }}
      />

      {/* HERO — 100% REAL DATA INPUT FOCUSED */}
      <section id="top" className="relative pt-14 pb-12 sm:pt-20 sm:pb-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs font-bold tracking-wide"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Real Business Intelligence Platform • 100% Private &amp; Persistent in Your Browser
          </motion.div>

          <motion.h1
            custom={1}
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            className="font-display text-4xl sm:text-5xl lg:text-[60px] font-bold tracking-tight leading-[1.08] text-[var(--text)]"
          >
            Spotting Every{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">
              Peak
            </span>
            , Solving Every{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-400 to-orange-400">
              Dip
            </span>
            .
          </motion.h1>

          <motion.p
            custom={2}
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            className="text-base sm:text-lg text-[var(--text-muted)] leading-relaxed max-w-2xl mx-auto"
          >
            Apna asli company data (CSV / Excel) upload karein, paste karein ya monthly entry daalein.
            TrendPulse aapke real records se turant **Monthly Profit &amp; Loss**, **Price ↑↓**, **Issues**,
            **Power BI Dashboard**, **AI Advisor**, aur **Voice-Narrated Video** banata hai.
          </motion.p>

          {/* PRIMARY REAL FILE DROPZONE */}
          <motion.div
            custom={3}
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`max-w-3xl mx-auto rounded-3xl border-2 border-dashed p-7 sm:p-9 transition-all glass-panel ${
              isDragging
                ? 'border-emerald-400 bg-emerald-500/10 scale-[1.01]'
                : 'border-[var(--border)] hover:border-emerald-500/55'
            }`}
          >
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center shadow-glowPeak">
                {isParsing ? (
                  <div className="w-7 h-7 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <FileSpreadsheet className="w-8 h-8 text-emerald-400" />
                )}
              </div>

              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--text)]">
                  {isParsing
                    ? 'Processing & saving your file...'
                    : 'Drop your real CSV or Excel file here'}
                </h2>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1">
                  Supports <span className="font-mono">.CSV</span>, <span className="font-mono">.TSV</span>,{' '}
                  <span className="font-mono">.XLSX</span>, <span className="font-mono">.XLS</span> — saved privately in your browser (IndexedDB).
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-bold shadow-lg shadow-emerald-500/25 transition-all"
                >
                  <UploadCloud className="w-4 h-4" />
                  Upload CSV / Excel
                </button>
                <button
                  onClick={() => onOpenDataModal('paste')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 text-xs sm:text-sm font-bold transition-all"
                >
                  <ClipboardPaste className="w-4 h-4" />
                  Paste from Excel
                </button>
                <button
                  onClick={() => onOpenDataModal('manual')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl border border-amber-400/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-xs sm:text-sm font-bold transition-all"
                >
                  <FolderPlus className="w-4 h-4" />
                  Enter 12-Month Data
                </button>
                <button
                  onClick={onDownloadTemplate}
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] hover:border-slate-400/50 text-[var(--text)] text-xs font-semibold transition-all"
                >
                  <Download className="w-4 h-4 text-sky-400" />
                  Blank Template
                </button>
              </div>

              {uploadError && (
                <div className="mt-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-400 flex items-center gap-2 font-medium">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  {uploadError}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* DEDICATED ATTRACTIVE AI YOUTUBE VIDEO STUDIO LAUNCHER */}
      <section id="ai-video" className="py-6 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl p-[1.5px] bg-gradient-to-r from-red-500/65 via-emerald-500/45 to-sky-500/65 shadow-2xl">
            <div className="rounded-[22.5px] bg-[#070D19]/95 p-6 sm:p-9 relative overflow-hidden">
              <div className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-red-600/20 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-sky-500/15 blur-3xl" />

              <div className="relative z-10 grid lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-red-500/45 bg-red-600/15 text-red-400 text-[11px] font-bold uppercase tracking-widest">
                    <Youtube className="w-4 h-4" /> AI YouTube Video Studio • 12 Months
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-white leading-tight">
                    Kisi Bhi File Se{' '}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-rose-300 to-amber-300">
                      12-Month AI Video
                    </span>{' '}
                    Banayein
                  </h2>
                  <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                    Bas apni asli CSV ya Excel file yahan dalein — TrendPulse AI turant analyze karke{' '}
                    <b className="text-emerald-400">Profit</b>,{' '}
                    <b className="text-rose-400">Loss</b>,{' '}
                    <b className="text-sky-400">Price ↑↓</b>, aur har mahine ki dikkat ko{' '}
                    <b>bolkar (Hindi / English Voice)</b> YouTube-style HD video mein samjhata hai!
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      onClick={() => videoFileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold shadow-xl shadow-red-600/30 transition-all hover:scale-[1.02]"
                    >
                      <Play className="w-4 h-4 fill-white" />
                      <span>Upload File &amp; Generate AI Video</span>
                    </button>
                    {savedFolders.length > 0 && (
                      <button
                        onClick={() => onOpenFolder(savedFolders[0].id, 'video')}
                        className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl border border-white/20 bg-white/10 hover:bg-white/15 text-white text-sm font-semibold transition-all"
                      >
                        <Film className="w-4 h-4 text-emerald-400" />
                        <span>Watch: {savedFolders[0].name}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Attractive YouTube Studio Preview Tile */}
                <div className="lg:col-span-5">
                  <button
                    onClick={() => {
                      if (savedFolders.length > 0) onOpenFolder(savedFolders[0].id, 'video');
                      else videoFileInputRef.current?.click();
                    }}
                    className="w-full text-left aspect-video rounded-2xl border border-white/15 bg-gradient-to-br from-slate-900 via-[#091224] to-black p-5 flex flex-col justify-between relative overflow-hidden group hover:border-red-500/60 transition-all shadow-2xl"
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-300">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-red-600 text-white font-bold text-[10px]">
                        HD 16:9
                      </span>
                      <span className="inline-flex items-center gap-1 text-emerald-400">
                        <Sparkles className="w-3 h-3" /> Voice + .WEBM
                      </span>
                    </div>

                    <div className="flex items-center justify-center my-auto">
                      <span className="w-16 h-16 rounded-full bg-red-600 group-hover:bg-red-500 flex items-center justify-center shadow-2xl shadow-red-600/50 group-hover:scale-110 transition-transform">
                        <Play className="w-7 h-7 text-white fill-white ml-1" />
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="grid grid-cols-3 gap-1.5 text-[10px] font-bold text-center">
                        <span className="rounded-lg bg-emerald-500/20 text-emerald-300 py-1">Profit Months</span>
                        <span className="rounded-lg bg-rose-500/20 text-rose-300 py-1">Loss Alerts</span>
                        <span className="rounded-lg bg-sky-500/20 text-sky-300 py-1">12-Mo Story</span>
                      </div>
                      <div className="h-1 rounded-full bg-white/15 overflow-hidden">
                        <div className="h-full w-2/5 bg-red-500 rounded-full" />
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* REAL SAVED DATA FOLDERS VAULT */}
      <section id="workspace" className="py-10 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl glass-panel p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[var(--text)] flex items-center gap-2">
                  <FolderOpen className="w-6 h-6 text-amber-400" />
                  Your Saved Real Data Folders ({savedFolders.length})
                </h2>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5">
                  Every file you upload or enter is permanently stored locally in your browser — zero demo data.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {savedFolders.length > 0 && (
                  <button
                    onClick={onExportBackup}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] hover:border-sky-400/50 text-[var(--text)] text-xs font-semibold"
                  >
                    <Download className="w-3.5 h-3.5 text-sky-400" /> Backup JSON
                  </button>
                )}
                <button
                  onClick={() => backupInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] hover:border-amber-400/50 text-[var(--text)] text-xs font-semibold"
                >
                  <UploadCloud className="w-3.5 h-3.5 text-amber-400" /> Restore
                </button>
                <input
                  ref={backupInputRef}
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onImportBackup?.(f);
                    e.target.value = '';
                  }}
                />
                <button
                  onClick={() => onOpenDataModal('upload')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold"
                >
                  <FolderPlus className="w-4 h-4" /> Create New Folder
                </button>
              </div>
            </div>

            {savedFolders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface-2)]/35 p-10 text-center space-y-3">
                <FolderOpen className="w-10 h-10 text-[var(--text-muted)] mx-auto opacity-60" />
                <p className="font-display text-base font-bold text-[var(--text)]">
                  No data folders yet
                </p>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] max-w-md mx-auto">
                  Upload your real business CSV/Excel file, paste rows from Google Sheets, or enter your monthly numbers to create your first live folder.
                </p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {savedFolders.map((folder) => (
                  <div
                    key={folder.id}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/50 hover:border-amber-400/55 p-5 flex flex-col justify-between gap-4 transition-all"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div className="w-11 h-11 rounded-xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center text-amber-400">
                          <FolderOpen className="w-5 h-5" />
                        </div>
                        <button
                          onClick={() => onDeleteFolder(folder.id)}
                          title="Delete Folder"
                          className="p-1.5 rounded-lg hover:bg-rose-500/20 text-[var(--text-muted)] hover:text-rose-400"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <h3 className="font-display text-lg font-bold text-[var(--text)] truncate">
                        {folder.name}
                      </h3>
                      <p className="text-xs font-mono text-[var(--text-muted)] mt-1">
                        {folder.rows?.length?.toLocaleString() || 0} rows • Real Data
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--border)]">
                      <button
                        onClick={() => onOpenFolder(folder.id, 'folders')}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold"
                      >
                        Open Folder <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onOpenFolder(folder.id, 'ai')}
                        className="px-3 py-2 rounded-xl bg-sky-500/15 border border-sky-500/35 text-sky-300 text-xs font-bold"
                      >
                        AI
                      </button>
                      <button
                        onClick={() => onOpenFolder(folder.id, 'video')}
                        className="px-3 py-2 rounded-xl bg-red-600/20 border border-red-500/40 text-red-400 text-xs font-bold"
                      >
                        Video
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* REAL PLATFORM CAPABILITIES */}
      <section id="capabilities" className="py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-sky-400">
              Complete Analytics Suite
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text)] mt-2">
              Every Tool Runs on Your Real Data
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                icon: FolderOpen,
                title: 'Persistent Data Folders',
                desc: 'Keep separate folders for every shop, client, or year. Stored safely in your browser IndexedDB across reloads.',
              },
              {
                icon: Wallet,
                title: 'Monthly Profit, Loss & Heavy Loss',
                desc: 'Automatic Profit vs Loss separation, Heavy Loss alerts, margin tracking, category heatmaps & CSV export.',
              },
              {
                icon: BarChart3,
                title: 'Power BI Visual Studio',
                desc: 'Live switch between Bar, Line, Area, Combo, Donut & Scatter charts with X/Y fields, SUM/AVG/MAX/MIN & slicers.',
              },
              {
                icon: Bot,
                title: 'TrendPulse AI Diagnostic Copilot',
                desc: 'Instantly explains what is happening, where attention is needed, and answers Hindi/English questions from your rows.',
              },
              {
                icon: Film,
                title: 'Month-by-Month AI Video & Voice',
                desc: 'Narrated 16:9 video walkthrough of every month, YouTube link AI explanation, SFX chimes, and HD .webm download.',
              },
              {
                icon: Activity,
                title: 'Pulse Radar & What-If Simulator',
                desc: 'Adaptive Z-score anomaly detection, linear forecasting, Pearson correlations, and interactive recovery sliders.',
              },
            ].map((f, i) => (
              <div
                key={i}
                className="rounded-3xl glass-panel p-6 hover:-translate-y-0.5 hover:border-emerald-500/40 transition-all"
              >
                <div className="w-11 h-11 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center mb-4">
                  <f.icon className="w-5 h-5 text-emerald-400" />
                </div>
                <h3 className="font-display text-lg font-bold text-[var(--text)] mb-1.5">{f.title}</h3>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WORKFLOW */}
      <section id="how-it-works" className="py-10 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { step: '01', icon: UploadCloud, title: 'Put Real Data', desc: 'Upload CSV/XLSX, paste from Excel/Sheets, or enter monthly numbers directly.' },
              { step: '02', icon: Layers, title: 'Auto Schema & P&L', desc: 'Detects dates, prices, revenue, costs, profits, and segments with manual override.' },
              { step: '03', icon: SlidersHorizontal, title: 'Analyze, Fix & Export', desc: 'Inspect side-by-side analysis, ask AI Copilot, play video report, and export CSV/MD/WEBM.' },
            ].map((item) => (
              <div key={item.step} className="rounded-3xl glass-panel p-6">
                <div className="flex items-center justify-between mb-4">
                  <item.icon className="w-6 h-6 text-sky-400" />
                  <span className="font-mono text-2xl font-bold text-[var(--text-muted)]/35">{item.step}</span>
                </div>
                <h3 className="font-display text-lg font-bold text-[var(--text)] mb-1">{item.title}</h3>
                <p className="text-sm text-[var(--text-muted)]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[var(--border)] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Logo size={28} compact />
            <span className="text-xs text-[var(--text-muted)]">
              Spotting Every Peak, Solving Every Dip.
            </span>
          </div>
          <div className="text-xs text-[var(--text-muted)]">
            Real-World Local BI • Your data never leaves your browser
          </div>
        </div>
      </footer>
    </div>
  );
}
