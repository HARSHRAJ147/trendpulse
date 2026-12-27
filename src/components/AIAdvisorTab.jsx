import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Languages,
  Lightbulb,
  Send,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { answerAIQuestion, buildAIReport } from '../lib/aiAdvisorEngine.js';
import { formatCompact } from '../lib/format.js';

function renderFormattedText(text) {
  return String(text || '')
    .split('\n')
    .map((line, idx) => {
      const html = line
        .replace(/\*\*(.+?)\*\*/g, '<strong class="text-white font-bold">$1</strong>')
        .replace(/_(.+?)_/g, '<em class="text-sky-300 not-italic font-semibold">$1</em>');
      return <p key={idx} className="leading-relaxed" dangerouslySetInnerHTML={{ __html: html }} />;
    });
}

export default function AIAdvisorTab({ dataset, analysis, pnl, currency }) {
  const [lang, setLang] = useState('hi');
  const [needFilter, setNeedFilter] = useState('ALL');
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const chatEndRef = useRef(null);

  const aiReport = useMemo(
    () => buildAIReport({ dataset, analysis, pnl, currency }),
    [dataset, analysis, pnl, currency]
  );

  const [messages, setMessages] = useState([]);

  // Seed fresh AI greeting whenever dataset or language switches
  useEffect(() => {
    if (!aiReport) return;
    setMessages([
      {
        id: 'welcome',
        role: 'ai',
        text:
          lang === 'hi'
            ? `नमस्ते! मैंने आपकी फाइल **${dataset.name}** को पूरा स्कैन कर लिया है। नीचे किसी भी सवाल पर क्लिक करें या अपना सवाल लिखें — जैसे *"कहाँ लॉस हुआ?"* या *"कहाँ क्या ज़रूरत है?"*`
            : `Hello! I have finished scanning **${dataset.name}**. Tap any quick prompt below or ask your own question — like *"where did loss happen?"* or *"what actions are needed?"*`,
      },
    ]);
  }, [dataset.id, lang, aiReport?.fileName]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, isThinking]);

  if (!aiReport) return null;

  const filteredNeeds =
    needFilter === 'ALL' ? aiReport.needs : aiReport.needs.filter((n) => n.priority === needFilter);

  const handleSend = (rawText) => {
    const q = (rawText ?? input).trim();
    if (!q || isThinking) return;
    setInput('');
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text: q }]);
    setIsThinking(true);
    setTimeout(() => {
      const reply = answerAIQuestion({
        question: q,
        dataset,
        analysis,
        pnl,
        aiReport,
        currency,
        lang,
      });
      setMessages((prev) => [...prev, { id: `a-${Date.now()}`, role: 'ai', text: reply }]);
      setIsThinking(false);
    }, 360);
  };

  return (
    <div className="space-y-6">
      {/* AI COMMAND CENTER HERO */}
      <div className="rounded-3xl border border-indigo-500/35 bg-gradient-to-br from-indigo-950/60 via-[var(--surface)]/95 to-emerald-950/40 p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-sky-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-emerald-500/15 blur-3xl" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-indigo-500/25 to-sky-500/25 border border-sky-400/40 text-sky-300 text-[11px] font-bold uppercase tracking-widest">
                <Sparkles className="w-3.5 h-3.5" /> TrendPulse AI Diagnostic Copilot
              </span>
              <span className="text-[11px] font-mono text-[var(--text-muted)]">
                Scanned: <b className="text-[var(--text)]">{dataset.name}</b> ({dataset.rows.length} rows)
              </span>
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text)] leading-tight">
              {lang === 'hi'
                ? 'आपके डेटा में कहाँ क्या हो रहा है और कहाँ क्या ज़रूरत है'
                : 'What Is Happening & What Is Needed in Your Data'}
            </h2>

            <p className="text-sm text-[var(--text)]/85 leading-relaxed">
              {aiReport.executiveSummary[lang]}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
            <div className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-1 self-start lg:self-end">
              <button
                onClick={() => setLang('hi')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  lang === 'hi'
                    ? 'bg-gradient-to-r from-sky-500 to-indigo-500 text-white'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                <Languages className="w-3.5 h-3.5" /> हिंदी
              </button>
              <button
                onClick={() => setLang('en')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  lang === 'en'
                    ? 'bg-gradient-to-r from-sky-500 to-indigo-500 text-white'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                EN
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-center">
                <div className="text-[10px] font-bold uppercase text-emerald-400">Readiness</div>
                <div className="font-display text-xl font-bold text-white tabular-nums">
                  {aiReport.readinessScore}
                </div>
              </div>
              <div className="rounded-2xl border border-rose-500/35 bg-rose-500/15 px-3.5 py-2.5 text-center">
                <div className="text-[10px] font-bold uppercase text-rose-300">Urgent</div>
                <div className="font-display text-xl font-bold text-rose-300 tabular-nums">
                  {aiReport.urgentCount}
                </div>
              </div>
              <div className="rounded-2xl border border-sky-500/35 bg-sky-500/15 px-3.5 py-2.5 text-center">
                <div className="text-[10px] font-bold uppercase text-sky-300">Upside</div>
                <div className="font-mono text-sm font-bold text-sky-300 mt-1">
                  +{formatCompact(aiReport.estimatedUpside, currency)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* TWO-COLUMN CORE: "WHERE WHAT IS HAPPENING" & "WHERE WHAT IS NEEDED" */}
      <div className="grid xl:grid-cols-12 gap-6 items-start">
        {/* LEFT: कहाँ क्या हो रहा है (Live Diagnostic Scan) */}
        <div className="xl:col-span-5 rounded-3xl glass-panel p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-400">
                <Target className="w-3.5 h-3.5" />
                {lang === 'hi' ? 'कहाँ क्या हो रहा है' : 'What Is Happening & Where'}
              </div>
              <h3 className="font-display text-lg font-bold text-[var(--text)] mt-0.5">
                {lang === 'hi' ? 'ऑटोमैटिक AI स्कैन रिपोर्ट' : 'Live AI Diagnostic Findings'}
              </h3>
            </div>
            <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text-muted)]">
              {aiReport.happenings.length} Signals
            </span>
          </div>

          <div className="space-y-3">
            {aiReport.happenings.map((h) => {
              const style =
                h.tone === 'positive'
                  ? { box: 'border-emerald-500/30 bg-emerald-500/[0.06]', badge: 'bg-emerald-500/20 text-emerald-400', icon: TrendingUp }
                  : h.tone === 'critical'
                  ? { box: 'border-rose-500/45 bg-rose-500/[0.09]', badge: 'bg-rose-500/25 text-rose-300', icon: AlertOctagon }
                  : h.tone === 'warning'
                  ? { box: 'border-amber-500/35 bg-amber-500/[0.06]', badge: 'bg-amber-500/20 text-amber-400', icon: AlertTriangle }
                  : { box: 'border-sky-500/30 bg-sky-500/[0.06]', badge: 'bg-sky-500/20 text-sky-400', icon: Zap };
              const Icon = style.icon;

              return (
                <div key={h.id} className={`rounded-2xl border p-4 space-y-1.5 ${style.box}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${style.badge}`}>
                      <Icon className="w-3 h-3" />
                      {lang === 'hi' ? h.tagHi : h.tagEn}
                    </span>
                    <span className="font-mono text-xs font-bold text-[var(--text)]">{h.value}</span>
                  </div>
                  <div className="text-[11px] font-mono text-[var(--text-muted)]">📍 {h.where}</div>
                  <div className="text-sm font-bold text-[var(--text)] leading-snug">
                    {lang === 'hi' ? h.titleHi : h.titleEn}
                  </div>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                    {lang === 'hi' ? h.detailHi : h.detailEn}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT: कहाँ क्या ज़रूरत है (Prioritized Action Matrix) */}
        <div className="xl:col-span-7 rounded-3xl glass-panel p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                <Lightbulb className="w-3.5 h-3.5" />
                {lang === 'hi' ? 'कहाँ क्या ज़रूरत है' : 'What Is Needed & Where'}
              </div>
              <h3 className="font-display text-lg font-bold text-[var(--text)] mt-0.5">
                {lang === 'hi' ? 'AI प्राथमिकता एक्शन प्लान' : 'Prioritized AI Needs & Action Matrix'}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {['ALL', 'URGENT', 'HIGH', 'GROWTH', 'MEDIUM'].map((f) => (
                <button
                  key={f}
                  onClick={() => setNeedFilter(f)}
                  className={`px-2.5 py-1 rounded-xl text-[10px] font-bold border transition-all ${
                    needFilter === f
                      ? f === 'URGENT'
                        ? 'bg-rose-500 text-white border-rose-400'
                        : 'bg-sky-500 text-slate-950 border-sky-400'
                      : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3.5">
            {filteredNeeds.map((n) => {
              const badgeCls =
                n.priority === 'URGENT'
                  ? 'bg-rose-600 text-white'
                  : n.priority === 'HIGH'
                  ? 'bg-amber-500/25 text-amber-300 border border-amber-500/40'
                  : n.priority === 'GROWTH'
                  ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/40'
                  : 'bg-sky-500/20 text-sky-300 border border-sky-500/35';

              return (
                <div
                  key={n.id}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/55 hover:border-sky-400/45 p-4 sm:p-5 transition-all space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${badgeCls}`}>
                        {lang === 'hi' ? n.priorityHi : n.priority}
                      </span>
                      <span className="text-xs font-mono font-bold text-sky-400">
                        📍 {n.area}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      Est. {n.impact}
                    </span>
                  </div>

                  <div className="text-sm sm:text-base font-bold text-[var(--text)]">
                    {lang === 'hi' ? n.needHi : n.needEn}
                  </div>

                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                    <b className="text-[var(--text)]/90">{lang === 'hi' ? 'क्यों:' : 'Why:'}</b>{' '}
                    {lang === 'hi' ? n.whyHi : n.whyEn}
                  </p>

                  <div className="rounded-xl bg-[var(--surface)]/80 border border-[var(--border)] px-3.5 py-2.5 flex items-start gap-2 text-xs text-[var(--text)]">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <b className="text-emerald-400">{lang === 'hi' ? 'क्या करें:' : 'Action:'}</b>{' '}
                      {lang === 'hi' ? n.actionHi : n.actionEn}
                    </span>
                  </div>
                </div>
              );
            })}
            {!filteredNeeds.length && (
              <div className="rounded-2xl border border-[var(--border)] p-8 text-center text-xs text-[var(--text-muted)]">
                No items under this priority filter. Select <b>ALL</b> to see every recommendation.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* INTERACTIVE "ASK TRENDPULSE AI" CHAT COPILOT */}
      <div className="rounded-3xl border border-sky-500/35 glass-panel overflow-hidden shadow-card">
        <div className="px-6 py-4 border-b border-[var(--border)] bg-gradient-to-r from-indigo-500/15 via-sky-500/10 to-emerald-500/10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white shadow-lg">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[var(--text)]">
                Ask TrendPulse AI Copilot
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                {lang === 'hi'
                  ? 'हिंदी, Hinglish या English में अपनी फाइल के बारे में कुछ भी पूछें!'
                  : 'Ask anything about your uploaded dataset in English or Hindi!'}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Live Data Grounded
          </span>
        </div>

        {/* Chat Messages */}
        <div className="p-5 space-y-3.5 max-h-[340px] overflow-y-auto bg-[var(--bg)]/40">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-xs sm:text-sm space-y-1 ${
                  msg.role === 'user'
                    ? 'bg-gradient-to-r from-sky-500 to-indigo-600 text-white font-medium'
                    : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text)]/90'
                }`}
              >
                {renderFormattedText(msg.text)}
              </div>
            </div>
          ))}
          {isThinking && (
            <div className="flex justify-start">
              <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] px-4 py-2.5 text-xs text-sky-400 flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 animate-spin" />
                {lang === 'hi' ? 'आपके डेटा से जवाब निकाल रहा हूँ...' : 'Analyzing your live dataset...'}
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Quick Question Chips + Input Bar */}
        <div className="p-4 border-t border-[var(--border)] space-y-3">
          <div className="flex flex-wrap gap-2">
            {aiReport.suggestedQuestions[lang].map((q) => (
              <button
                key={q}
                onClick={() => handleSend(q)}
                className="px-3 py-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 text-[11px] font-semibold text-sky-300 transition-all"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                lang === 'hi'
                  ? 'पूछें: कहाँ सबसे ज़्यादा Loss हुआ? कहाँ क्या ज़रूरत है?'
                  : 'Ask: Where did the heaviest loss happen? What needs fixing?'
              }
              className="flex-1 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-xs sm:text-sm text-[var(--text)] focus:outline-none focus:border-sky-400"
            />
            <button
              type="submit"
              disabled={!input.trim() || isThinking}
              className="inline-flex items-center gap-1.5 px-5 py-3 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white text-xs font-bold shadow-lg disabled:opacity-45"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">{lang === 'hi' ? 'पूछें' : 'Ask AI'}</span>
            </button>
          </form>
        </div>
      </div>

      {/* Note about transparent local analysis */}
      <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] px-1">
        <ShieldAlert className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        <span>
          TrendPulse AI runs 100% locally on your uploaded rows inside this browser — your private company data never leaves your device.
        </span>
      </div>
    </div>
  );
}
