import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bar,
  BarChart,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Bell,
  BellOff,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Film,
  Languages,
  Link2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
  Subtitles,
  ThumbsUp,
  TrendingDown,
  TrendingUp,
  Volume2,
  VolumeX,
  Youtube,
} from 'lucide-react';
import { buildVideoStoryboard, recordStoryboardWebM } from '../lib/videoScriptBuilder.js';
import {
  extractYouTubeId,
  fetchYouTubeMeta,
  getAvailableVoices,
  playCueSound,
  speakNarration,
  stopNarration,
} from '../lib/aiVoiceEngine.js';
import { formatCompact, formatPct } from '../lib/format.js';

function formatTimer(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function AudioEqualizer({ active }) {
  const bars = [0.1, 0.35, 0.0, 0.45, 0.2, 0.55, 0.15];
  return (
    <div className="inline-flex items-end gap-[3px] h-4 px-1">
      {bars.map((delay, i) => (
        <span
          key={i}
          style={{ animationDelay: `${delay}s` }}
          className={`w-[3px] h-full rounded-full ${
            active
              ? 'eq-bar bg-gradient-to-t from-emerald-400 via-sky-400 to-white'
              : 'eq-bar-paused bg-slate-500'
          }`}
        />
      ))}
    </div>
  );
}

export default function VideoExplainerTab({ dataset, analysis, pnl, currency, onUploadFile }) {
  const [lang, setLang] = useState('hi');
  const [videoMode, setVideoMode] = useState('monthly'); // 'monthly' | 'story' | 'youtube'
  const [sceneIdx, setSceneIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [elapsedInScene, setElapsedInScene] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [muted, setMuted] = useState(false);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [showCC, setShowCC] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copiedType, setCopiedType] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportError, setExportError] = useState('');
  const [liked, setLiked] = useState(false);

  // Voice list state
  const [voices, setVoices] = useState([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');

  // YouTube Link AI Explainer state
  const [ytInputUrl, setYtInputUrl] = useState('');
  const [ytVideoId, setYtVideoId] = useState('');
  const [ytMeta, setYtMeta] = useState(null);
  const [ytError, setYtError] = useState('');

  const playerRef = useRef(null);
  const speechFinishedRef = useRef(true);

  useEffect(() => {
    const loadVoices = () => {
      const list = getAvailableVoices();
      setVoices(list);
    };
    loadVoices();
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, []);

  const storyboard = useMemo(
    () =>
      buildVideoStoryboard({
        dataset,
        analysis,
        pnl,
        currency,
        lang,
        mode: videoMode === 'story' ? 'story' : 'monthly',
      }),
    [dataset, analysis, pnl, currency, lang, videoMode]
  );

  // Stop speech cleanly on unmount, dataset, language, or mode switch
  useEffect(() => {
    setIsPlaying(false);
    setIsSpeaking(false);
    setSceneIdx(0);
    setElapsedInScene(0);
    stopNarration();
    return () => stopNarration();
  }, [dataset.id, lang, videoMode]);

  // Speak scene narration + play subtle SFX cue when playing
  useEffect(() => {
    if (!storyboard || videoMode === 'youtube') return;
    stopNarration();
    setIsSpeaking(false);
    if (!isPlaying) return;

    const scene = storyboard.scenes[sceneIdx];
    if (!scene) return;

    // Play subtle studio cue sound on scene start
    if (sceneIdx === 0) playCueSound('start', sfxEnabled);
    else if (scene.accent === 'rose') playCueSound('loss', sfxEnabled);
    else if (scene.accent === 'emerald') playCueSound('profit', sfxEnabled);
    else playCueSound('transition', sfxEnabled);

    if (muted) {
      speechFinishedRef.current = true;
      return;
    }

    speechFinishedRef.current = false;
    speakNarration({
      text: scene.narration,
      lang,
      rate: speed,
      voiceURI: selectedVoiceURI,
      onStart: () => setIsSpeaking(true),
      onEnd: () => {
        setIsSpeaking(false);
        speechFinishedRef.current = true;
      },
      onError: () => {
        setIsSpeaking(false);
        speechFinishedRef.current = true;
      },
    });
  }, [isPlaying, sceneIdx, muted, lang, speed, selectedVoiceURI, sfxEnabled, storyboard, videoMode]);

  // Scene auto-advance timer (waits nicely for AI voice to finish before jumping!)
  useEffect(() => {
    if (!isPlaying || !storyboard || videoMode === 'youtube') return;
    const scene = storyboard.scenes[sceneIdx];
    if (!scene) return;

    const tickMs = 120;
    const timer = setInterval(() => {
      setElapsedInScene((prev) => {
        const next = prev + (tickMs / 1000) * speed;
        const voiceReady = muted || speechFinishedRef.current || next >= scene.durationSec + 9;
        if (next >= scene.durationSec && voiceReady) {
          if (sceneIdx < storyboard.scenes.length - 1) {
            setSceneIdx((idx) => idx + 1);
            return 0;
          } else {
            setIsPlaying(false);
            return scene.durationSec;
          }
        }
        return Math.min(next, scene.durationSec + 9);
      });
    }, tickMs);

    return () => clearInterval(timer);
  }, [isPlaying, sceneIdx, speed, muted, storyboard, videoMode]);

  if (!storyboard) return null;

  const scene = storyboard.scenes[sceneIdx] || storyboard.scenes[0];
  const elapsedBefore = storyboard.scenes.slice(0, sceneIdx).reduce((s, sc) => s + sc.durationSec, 0);
  const totalElapsed = elapsedBefore + Math.min(elapsedInScene, scene.durationSec);
  const overallPct = (totalElapsed / Math.max(1, storyboard.totalDurationSec)) * 100;
  const k = pnl.kpis;

  const jumpToScene = (idx) => {
    setSceneIdx(Math.max(0, Math.min(storyboard.scenes.length - 1, idx)));
    setElapsedInScene(0);
  };

  const handlePlayPause = () => {
    // Unlock Web Audio + Speech directly inside user click gesture
    if (!isPlaying) {
      playCueSound('start', sfxEnabled);
      if (sceneIdx === storyboard.scenes.length - 1 && elapsedInScene >= scene.durationSec - 0.1) {
        setSceneIdx(0);
        setElapsedInScene(0);
      }
    }
    setIsPlaying((p) => !p);
  };

  const handleTestVoice = () => {
    playCueSound('profit', sfxEnabled);
    speakNarration({
      text:
        lang === 'hi'
          ? `नमस्ते! TrendPulse AI आवाज़ बिल्कुल ठीक काम कर रही है। आपकी फाइल ${dataset.name} तैयार है।`
          : `Hello! TrendPulse AI voice is working clearly. Your dataset ${dataset.name} is ready.`,
      lang,
      rate: speed,
      voiceURI: selectedVoiceURI,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  };

  const handleLoadYouTubeLink = async (e) => {
    e?.preventDefault();
    setYtError('');
    const id = extractYouTubeId(ytInputUrl);
    if (!id) {
      setYtError('Please paste a valid YouTube link (e.g., https://www.youtube.com/watch?v=... or https://youtu.be/...).');
      return;
    }
    setYtVideoId(id);
    setVideoMode('youtube');
    const canonical = `https://www.youtube.com/watch?v=${id}`;
    const meta = await fetchYouTubeMeta(canonical);
    setYtMeta(meta || { title: 'Connected YouTube Video', author: 'YouTube' });
  };

  const ytDataConnectionSpeech = useMemo(() => {
    const titlePart = ytMeta?.title ? `"${ytMeta.title}"` : 'this YouTube video';
    const best = k.bestMonth;
    const worst = k.worstMonth;
    if (lang === 'hi') {
      return `आपने ${titlePart} को अपने डेटा "${dataset.name}" के साथ जोड़ा है। TrendPulse AI का विश्लेषण: कुल ${k.totalMonths} महीनों में से ${k.profitMonthsCount} महीने प्रॉफिट में और ${k.lossMonthsCount} महीने लॉस में रहे। सबसे बड़ा प्रॉफिट ${best.label} (+${formatCompact(best.net, currency)}) में हुआ${worst.net < 0 ? `, जबकि सबसे ज़्यादा नुकसान ${worst.label} (${formatCompact(worst.net, currency)}) में ${worst.topLoser?.name || 'लागत/रिटर्न'} की वजह से हुआ` : ''}। इस वीडियो से सीखकर आप सीधे अपनी कमज़ोर कैटेगरी सुधार सकते हैं!`;
    }
    return `You connected ${titlePart} to your dataset "${dataset.name}". TrendPulse AI takeaway: ${k.profitMonthsCount} of ${k.totalMonths} months were profitable and ${k.lossMonthsCount} lost money. Peak profit hit ${best.label} (+${formatCompact(best.net, currency)})${worst.net < 0 ? `, while the heaviest loss struck ${worst.label} (${formatCompact(worst.net, currency)}) driven by ${worst.topLoser?.name || 'cost/returns'}` : ''}. Apply the strategy from this video directly to strengthen your weakest segments!`;
  }, [ytMeta, dataset.name, k, currency, lang]);

  const handleSpeakYtConnection = () => {
    playCueSound('start', sfxEnabled);
    speakNarration({
      text: ytDataConnectionSpeech,
      lang,
      rate: speed,
      voiceURI: selectedVoiceURI,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  };

  const handleFullscreen = () => {
    if (!playerRef.current) return;
    if (!document.fullscreenElement) {
      playerRef.current.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleCopy = async (text, type) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(''), 2000);
    } catch {
      // ignore
    }
  };

  const handleExportVideo = async () => {
    setExportError('');
    setIsExporting(true);
    setExportProgress(0);
    setIsPlaying(false);
    stopNarration();
    try {
      await recordStoryboardWebM({
        storyboard,
        pnl,
        currency,
        datasetName: dataset.name,
        onProgress: setExportProgress,
      });
    } catch (err) {
      setExportError(err.message || 'Video export failed. Try Chrome or Edge browser.');
    } finally {
      setIsExporting(false);
    }
  };

  const accentClasses = {
    emerald: {
      glow: 'from-emerald-500/30 via-emerald-500/8 to-transparent',
      badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    },
    rose: {
      glow: 'from-rose-500/35 via-rose-500/10 to-transparent',
      badge: 'bg-rose-500/25 text-rose-300 border-rose-500/45',
    },
    sky: {
      glow: 'from-sky-500/30 via-sky-500/8 to-transparent',
      badge: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    },
    amber: {
      glow: 'from-amber-500/28 via-amber-500/8 to-transparent',
      badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    },
    indigo: {
      glow: 'from-indigo-500/30 via-indigo-500/8 to-transparent',
      badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
    },
  };
  const ac = accentClasses[scene.accent] || accentClasses.emerald;

  return (
    <div className="space-y-5">
      {/* SOUND & VOICE CONTROL + YOUTUBE LINK AI BAR */}
      <div className="rounded-3xl glass-panel p-4 sm:p-5 grid lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-6 flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-xs font-bold text-emerald-400">
            <AudioEqualizer active={isSpeaking} />
            <span>{isSpeaking ? 'AI Speaking Live...' : 'AI Voice Ready'}</span>
          </div>

          <button
            onClick={() => onUploadFile?.()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-bold"
          >
            <Film className="w-3.5 h-3.5" /> Analyze New File
          </button>

          <button
            onClick={handleTestVoice}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white text-xs font-bold shadow-md"
          >
            <Volume2 className="w-3.5 h-3.5" /> Test Voice Sound
          </button>

          <button
            onClick={() => setSfxEnabled((s) => !s)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold ${
              sfxEnabled
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)]'
            }`}
          >
            {sfxEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
            SFX {sfxEnabled ? 'On' : 'Off'}
          </button>

          {voices.length > 0 && (
            <select
              value={selectedVoiceURI}
              onChange={(e) => setSelectedVoiceURI(e.target.value)}
              title="Choose AI Voice"
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-2 text-[11px] font-semibold text-[var(--text)] max-w-[190px]"
            >
              <option value="">Voice: Auto Best</option>
              {voices.slice(0, 20).map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Paste Any YouTube URL to Explain With Your Data */}
        <form onSubmit={handleLoadYouTubeLink} className="lg:col-span-6 flex items-center gap-2">
          <div className="relative flex-1">
            <Link2 className="w-4 h-4 text-red-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={ytInputUrl}
              onChange={(e) => setYtInputUrl(e.target.value)}
              placeholder="Paste any YouTube link to explain with your data..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] pl-9 pr-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-red-500"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shrink-0"
          >
            <Youtube className="w-4 h-4" /> Explain Link
          </button>
        </form>
        {ytError && (
          <div className="lg:col-span-12 text-xs text-rose-400 font-medium">{ytError}</div>
        )}
      </div>

      {/* MAIN YOUTUBE WATCH PAGE LAYOUT */}
      <div className="grid xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-4">
          {/* Mode Switch Pills above video */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1">
              <button
                onClick={() => setVideoMode('monthly')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  videoMode === 'monthly' ? 'bg-emerald-500 text-slate-950' : 'text-[var(--text-muted)]'
                }`}
              >
                Month-by-Month AI Video
              </button>
              <button
                onClick={() => setVideoMode('story')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  videoMode === 'story' ? 'bg-emerald-500 text-slate-950' : 'text-[var(--text-muted)]'
                }`}
              >
                Full Story
              </button>
              {ytVideoId && (
                <button
                  onClick={() => setVideoMode('youtube')}
                  className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    videoMode === 'youtube' ? 'bg-red-600 text-white' : 'text-red-400'
                  }`}
                >
                  <Youtube className="w-3.5 h-3.5" /> Linked Video
                </button>
              )}
            </div>

            <div className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-0.5">
              <button
                onClick={() => setLang('hi')}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${
                  lang === 'hi' ? 'bg-red-600 text-white' : 'text-[var(--text-muted)]'
                }`}
              >
                <Languages className="w-3.5 h-3.5" /> हिंदी
              </button>
              <button
                onClick={() => setLang('en')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${
                  lang === 'en' ? 'bg-red-600 text-white' : 'text-[var(--text-muted)]'
                }`}
              >
                EN
              </button>
            </div>
          </div>

          {/* 16:9 PLAYER STAGE (switches cleanly between AI Data Video & Embedded YouTube Link!) */}
          <div
            ref={playerRef}
            className="rounded-3xl overflow-hidden border border-slate-700/70 bg-[#050912] shadow-2xl relative"
          >
            {videoMode === 'youtube' && ytVideoId ? (
              <div className="space-y-0">
                <div className="aspect-video w-full bg-black">
                  <iframe
                    src={`https://www.youtube.com/embed/${ytVideoId}?rel=0`}
                    title={ytMeta?.title || 'YouTube Video'}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
                <div className="bg-slate-950 border-t border-white/10 p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                      <Sparkles className="w-4 h-4" />
                      <span>AI Explanation Connected to Your Data ({dataset.name})</span>
                      <AudioEqualizer active={isSpeaking} />
                    </div>
                    <button
                      onClick={handleSpeakYtConnection}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 text-white text-xs font-bold"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> Speak AI Explanation
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                    {ytDataConnectionSpeech}
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="relative aspect-video w-full overflow-hidden flex flex-col justify-between p-5 sm:p-8 select-none">
                  <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${ac.glow} transition-all duration-700`} />
                  <div className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-25" />

                  {/* Top Studio Watermark + Live Equalizer */}
                  <div className="relative z-10 flex items-center justify-between text-[11px] font-mono">
                    <div className="inline-flex items-center gap-2 text-slate-200">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-600 text-white font-bold text-[10px] tracking-wider">
                        <Play className="w-2.5 h-2.5 fill-white" /> AI HD
                      </span>
                      <span className="font-bold">TrendPulse Video Studio</span>
                      {isSpeaking && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/35 text-emerald-300 text-[10px]">
                          <AudioEqualizer active /> Speaking
                        </span>
                      )}
                    </div>
                    <span className="text-slate-400">
                      Chapter {sceneIdx + 1}/{storyboard.scenes.length} • {scene.chapterTime}
                    </span>
                  </div>

                  {/* Animated Scene Content */}
                  <div className="relative z-10 flex-1 flex flex-col justify-center py-2">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={`${scene.id}-${lang}-${videoMode}`}
                        initial={{ opacity: 0, y: 18, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -14, scale: 0.98 }}
                        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                        className="space-y-3 sm:space-y-3.5"
                      >
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] sm:text-[11px] font-bold uppercase tracking-widest ${ac.badge}`}>
                          <Sparkles className="w-3 h-3" />
                          {scene.badge}
                        </span>

                        <h2 className="font-display text-2xl sm:text-4xl lg:text-[40px] font-bold text-white leading-tight max-w-2xl">
                          {scene.title}
                        </h2>

                        <p className="text-xs sm:text-base text-slate-300 max-w-2xl">
                          {scene.subtitle}
                        </p>

                        {scene.id === 'intro' && (
                          <div className="flex flex-wrap items-center gap-3 pt-1">
                            {[
                              { label: 'Rows Analyzed', val: dataset.rows.length.toLocaleString(), c: 'text-sky-400' },
                              { label: 'Months Covered', val: k.totalMonths, c: 'text-emerald-400' },
                              { label: 'Pulse Score', val: `${analysis.kpis.pulseScore}/100`, c: 'text-amber-400' },
                            ].map((chip) => (
                              <div key={chip.label} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-2">
                                <div className="text-[10px] uppercase tracking-wider text-slate-400">{chip.label}</div>
                                <div className={`font-mono text-lg sm:text-xl font-bold ${chip.c}`}>{chip.val}</div>
                              </div>
                            ))}
                          </div>
                        )}

                        {scene.id === 'overview' && (
                          <div className="grid grid-cols-3 gap-2.5 sm:gap-4 max-w-xl pt-1">
                            <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                              <div className="text-[10px] text-slate-400">Revenue</div>
                              <div className="font-mono text-base sm:text-xl font-bold text-white">
                                {formatCompact(k.totalRevenue, currency)}
                              </div>
                            </div>
                            <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                              <div className="text-[10px] text-slate-400">Cost / Exp</div>
                              <div className="font-mono text-base sm:text-xl font-bold text-slate-300">
                                {formatCompact(k.totalExpense, currency)}
                              </div>
                            </div>
                            <div className={`rounded-2xl border p-3 ${k.netProfit >= 0 ? 'border-emerald-500/40 bg-emerald-500/15' : 'border-rose-500/40 bg-rose-500/15'}`}>
                              <div className="text-[10px] text-slate-200">Margin</div>
                              <div className={`font-mono text-base sm:text-xl font-bold ${k.netProfit >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                                {formatPct(k.overallMarginPct)}
                              </div>
                            </div>
                          </div>
                        )}

                        {(scene.id === 'profit' || scene.id === 'loss' || scene.id === 'monthly' || scene.isMonthScene) && (
                          <div className="space-y-2.5 max-w-2xl mt-1">
                            {scene.isMonthScene && scene.monthData && (
                              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                                <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                                  <div className="text-[10px] text-slate-400">Revenue</div>
                                  <div className="font-mono text-sm sm:text-base font-bold text-white">
                                    {formatCompact(scene.monthData.revenue, currency)}
                                  </div>
                                </div>
                                <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                                  <div className="text-[10px] text-slate-400">Price / Value</div>
                                  <div
                                    className={`font-mono text-sm sm:text-base font-bold ${
                                      scene.monthData.priceDirection === 'up'
                                        ? 'text-emerald-300'
                                        : scene.monthData.priceDirection === 'down'
                                        ? 'text-rose-300'
                                        : 'text-sky-300'
                                    }`}
                                  >
                                    {formatCompact(scene.monthData.price, currency)}{' '}
                                    <span className="text-[10px]">
                                      {scene.monthData.priceDirection === 'up'
                                        ? `↑${scene.monthData.priceDeltaPct}%`
                                        : scene.monthData.priceDirection === 'down'
                                        ? `↓${scene.monthData.priceDeltaPct}%`
                                        : '→'}
                                    </span>
                                  </div>
                                </div>
                                <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                                  <div className="text-[10px] text-slate-400">Margin</div>
                                  <div className={`font-mono text-sm sm:text-base font-bold ${scene.monthData.marginPct >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                                    {formatPct(scene.monthData.marginPct)}
                                  </div>
                                </div>
                              </div>
                            )}
                            <div className={`${scene.isMonthScene ? 'h-[95px] sm:h-[115px]' : 'h-[135px] sm:h-[170px]'} w-full rounded-2xl border border-white/10 bg-slate-950/60 p-2.5`}>
                              <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={pnl.monthly} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
                                  <XAxis dataKey="shortLabel" tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} />
                                  <YAxis tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => formatCompact(v, currency)} />
                                  <ReferenceLine y={0} stroke="#475569" />
                                  <Bar dataKey="net" radius={[6, 6, 0, 0]} maxBarSize={44}>
                                    {pnl.monthly.map((m) => {
                                      const isBest = scene.id === 'profit' && m.key === k.bestMonth.key;
                                      const isWorst = scene.id === 'loss' && m.key === k.worstMonth.key;
                                      const isCurrent = scene.isMonthScene && m.key === scene.monthKey;
                                      let fill = m.net >= 0 ? '#10B981' : '#F43F5E';
                                      if (scene.isMonthScene && !isCurrent) fill = 'rgba(148,163,184,0.22)';
                                      if (scene.id === 'profit' && !isBest) fill = m.net >= 0 ? 'rgba(16,185,129,0.32)' : 'rgba(148,163,184,0.18)';
                                      if (scene.id === 'loss' && !isWorst) fill = m.net < 0 ? 'rgba(244,63,94,0.45)' : 'rgba(148,163,184,0.16)';
                                      return <Cell key={m.key} fill={fill} stroke={isCurrent ? '#FFFFFF' : 'none'} strokeWidth={isCurrent ? 2 : 0} />;
                                    })}
                                  </Bar>
                                </BarChart>
                              </ResponsiveContainer>
                            </div>
                          </div>
                        )}

                        {scene.id === 'action' && (
                          <div className="space-y-2 max-w-2xl pt-1">
                            {storyboard.actionTips.map((tip, i) => (
                              <div key={i} className="flex items-start gap-2.5 rounded-xl bg-white/5 border border-white/10 px-3.5 py-2 text-xs sm:text-sm text-slate-100">
                                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                                <span>{tip}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  {/* Clean Right-Positioned Play Button when paused */}
                  {!isPlaying && (
                    <button
                      onClick={handlePlayPause}
                      aria-label="Play video with AI voice"
                      className="absolute inset-0 z-20 flex items-end sm:items-center justify-end p-5 sm:p-10 bg-black/10 hover:bg-black/20 transition-colors"
                    >
                      <span className="flex items-center gap-2 px-5 py-4 rounded-full bg-red-600/95 hover:bg-red-500 shadow-2xl shadow-red-600/45 transition-transform hover:scale-105 text-white font-bold text-sm">
                        <Play className="w-6 h-6 fill-white" />
                        <span className="hidden sm:inline">Play with Sound</span>
                      </span>
                    </button>
                  )}

                  {/* Live Subtitle CC Bar */}
                  {showCC && (
                    <div className="relative z-10 mt-2">
                      <div className="mx-auto max-w-2xl text-center rounded-xl bg-black/80 border border-white/10 px-4 py-2 text-[11px] sm:text-xs font-medium text-white leading-relaxed">
                        {scene.narration}
                      </div>
                    </div>
                  )}
                </div>

                {/* YouTube-style Control Bar */}
                <div className="bg-slate-950/95 border-t border-white/10 px-4 py-2.5 space-y-2">
                  <div className="relative flex-1 h-1.5 rounded-full bg-white/20 cursor-pointer">
                    <div
                      className="h-full rounded-full bg-red-500 transition-all duration-100"
                      style={{ width: `${Math.min(100, overallPct)}%` }}
                    />
                    {storyboard.scenes.map((sc, i) => {
                      const pos =
                        (storyboard.scenes.slice(0, i).reduce((s, x) => s + x.durationSec, 0) /
                          storyboard.totalDurationSec) *
                        100;
                      return (
                        <button
                          key={sc.id}
                          onClick={() => jumpToScene(i)}
                          title={`${sc.chapterTime} ${sc.title}`}
                          style={{ left: `${pos}%` }}
                          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-white/80 hover:bg-red-400 hover:scale-125 transition-all"
                        />
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-white">
                    <div className="flex items-center gap-2">
                      <button onClick={() => jumpToScene(sceneIdx - 1)} disabled={sceneIdx === 0} className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-30">
                        <SkipBack className="w-4 h-4" />
                      </button>
                      <button onClick={handlePlayPause} className="p-2 rounded-xl bg-red-600 hover:bg-red-500 text-white">
                        {isPlaying ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white ml-0.5" />}
                      </button>
                      <button onClick={() => jumpToScene(sceneIdx + 1)} disabled={sceneIdx >= storyboard.scenes.length - 1} className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-30">
                        <SkipForward className="w-4 h-4" />
                      </button>
                      <button onClick={() => { jumpToScene(0); setIsPlaying(true); }} title="Restart" className="p-1.5 rounded-lg hover:bg-white/10">
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => setMuted((m) => !m)} title={muted ? 'Unmute Voice' : 'Mute Voice'} className="p-1.5 rounded-lg hover:bg-white/10">
                        {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
                      </button>
                      <span className="font-mono text-xs text-slate-300 ml-1">
                        {formatTimer(totalElapsed)} / {formatTimer(storyboard.totalDurationSec)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <select
                        value={speed}
                        onChange={(e) => setSpeed(Number(e.target.value))}
                        className="bg-white/10 border border-white/15 rounded-lg px-2 py-1 text-[11px] font-mono text-white"
                      >
                        <option value={0.75} className="bg-slate-900">0.75x</option>
                        <option value={1} className="bg-slate-900">1x</option>
                        <option value={1.25} className="bg-slate-900">1.25x</option>
                        <option value={1.5} className="bg-slate-900">1.5x</option>
                      </select>
                      <button
                        onClick={() => setShowCC((c) => !c)}
                        className={`p-1.5 rounded-lg border ${showCC ? 'border-red-500/60 bg-red-500/20 text-white' : 'border-transparent hover:bg-white/10 text-slate-400'}`}
                      >
                        <Subtitles className="w-4 h-4" />
                      </button>
                      <button onClick={handleFullscreen} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300">
                        {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* TITLE, EXPORT & SCRIPT */}
          <div className="rounded-3xl glass-panel p-5 space-y-4">
            <h3 className="font-display text-lg sm:text-xl font-bold text-[var(--text)] leading-snug">
              {videoMode === 'youtube' && ytMeta?.title ? ytMeta.title : storyboard.ytTitle}
            </h3>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center text-white shadow-lg">
                  <Film className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-sm text-[var(--text)] flex items-center gap-1.5">
                    TrendPulse Video AI <CheckCircle2 className="w-3.5 h-3.5 text-sky-400" />
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Live Voice + SFX • Grounded in {dataset.name}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setLiked((l) => !l)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold ${
                    liked ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400' : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text)]'
                  }`}
                >
                  <ThumbsUp className="w-3.5 h-3.5" /> {liked ? 'Saved' : 'Like'}
                </button>
                <button
                  onClick={handleExportVideo}
                  disabled={isExporting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-lg shadow-red-600/25 disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5" />
                  {isExporting ? `Recording ${exportProgress}%...` : 'Download HD Video (.webm)'}
                </button>
              </div>
            </div>

            {exportError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2 text-xs text-rose-400">
                {exportError}
              </div>
            )}

            <div className="rounded-2xl bg-[var(--surface-2)]/70 border border-[var(--border)] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--text)]">
                  YouTube Description, Chapters &amp; Full Voiceover Script
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleCopy(storyboard.ytDescription, 'desc')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[11px] font-semibold text-[var(--text)]"
                  >
                    {copiedType === 'desc' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    {copiedType === 'desc' ? 'Copied!' : 'Copy Description'}
                  </button>
                  <button
                    onClick={() => handleCopy(storyboard.fullScript, 'script')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[11px] font-semibold text-[var(--text)]"
                  >
                    {copiedType === 'script' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    {copiedType === 'script' ? 'Copied!' : 'Copy Full Script'}
                  </button>
                </div>
              </div>
              <pre className="text-[11px] font-mono text-[var(--text-muted)] whitespace-pre-wrap leading-relaxed max-h-36 overflow-y-auto">
                {storyboard.ytDescription}
              </pre>
            </div>
          </div>
        </div>

        {/* RIGHT: CHAPTERS & REAL YOUTUBE GUIDES */}
        <div className="xl:col-span-4 space-y-5">
          <div className="rounded-3xl glass-panel p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-display text-sm font-bold text-[var(--text)]">
                Video Chapters ({storyboard.scenes.length})
              </h4>
              <span className="text-[11px] font-mono text-[var(--text-muted)]">
                {formatTimer(storyboard.totalDurationSec)}
              </span>
            </div>
            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {storyboard.scenes.map((sc, i) => {
                const active = videoMode !== 'youtube' && i === sceneIdx;
                return (
                  <button
                    key={sc.id}
                    onClick={() => {
                      if (videoMode === 'youtube') setVideoMode('monthly');
                      jumpToScene(i);
                      setIsPlaying(true);
                    }}
                    className={`w-full text-left flex items-center gap-3 p-2.5 rounded-2xl border transition-all ${
                      active ? 'bg-red-500/15 border-red-500/45' : 'bg-[var(--surface-2)]/50 border-[var(--border)] hover:border-slate-500/50'
                    }`}
                  >
                    <div className={`w-12 h-9 rounded-lg flex items-center justify-center font-mono text-[10px] font-bold shrink-0 ${active ? 'bg-red-600 text-white' : 'bg-[var(--surface)] text-[var(--text-muted)] border border-[var(--border)]'}`}>
                      {active && isPlaying ? <Pause className="w-3.5 h-3.5 fill-white" /> : sc.chapterTime}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--text)] truncate">{sc.title}</div>
                      <div className="text-[10px] text-[var(--text-muted)] truncate">{sc.badge}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-3xl glass-panel p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Youtube className="w-4 h-4 text-red-500" />
              <h4 className="font-display text-sm font-bold text-[var(--text)]">
                Recommended YouTube Guides
              </h4>
            </div>
            <div className="space-y-2.5">
              {storyboard.relatedYouTubeGuides.map((g, i) => (
                <a
                  key={i}
                  href={`https://www.youtube.com/results?search_query=${encodeURIComponent(g.query)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-3 p-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/50 hover:border-red-500/45 transition-all group"
                >
                  <div className="w-11 h-10 rounded-xl bg-red-600/15 border border-red-500/30 flex items-center justify-center shrink-0">
                    {g.tag === 'Loss Fix' ? (
                      <TrendingDown className="w-4 h-4 text-rose-400" />
                    ) : g.tag === 'Scale Up' ? (
                      <TrendingUp className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Play className="w-4 h-4 text-red-500 fill-red-500/40" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[var(--text)] group-hover:text-red-400 transition-colors leading-snug">
                      {g.title}
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)] mt-1">
                      <span>{g.tag} • YouTube</span>
                      <ExternalLink className="w-3 h-3" />
                    </div>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
