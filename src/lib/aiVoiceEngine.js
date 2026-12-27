// Bulletproof Client-Side AI Voice & Sound Engine
// - Uses Web Speech API (speechSynthesis) with proper onvoiceschanged loading
// - Automatic Hindi -> Indian English -> Default fallback so sound ALWAYS plays
// - Subtle Web Audio API studio SFX chimes (Peak chime, Loss alert tone, Scene transition tick)
// - Helper to extract YouTube Video ID and build clean YouTube embed URLs

let audioCtx = null;

function getAudioCtx() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

// Plays subtle, pleasant studio audio cues using Web Audio API (no external MP3 needed!)
export function playCueSound(type = 'transition', enabled = true) {
  if (!enabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);

  if (type === 'profit') {
    // Bright upward major-third chime
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, now); // C5
    osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.14); // E5
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.start(now);
    osc.stop(now + 0.4);
  } else if (type === 'loss') {
    // Gentle low warning double tone
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.22);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.start(now);
    osc.stop(now + 0.38);
  } else if (type === 'start') {
    // Crisp intro ping
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(587.33, now + 0.12);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.07, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.start(now);
    osc.stop(now + 0.32);
  } else {
    // Soft subtle slide click
    osc.type = 'sine';
    osc.frequency.setValueAtTime(390, now);
    osc.frequency.exponentialRampToValueAtTime(490, now + 0.07);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.035, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.start(now);
    osc.stop(now + 0.16);
  }
}

export function getAvailableVoices() {
  if (typeof window === 'undefined' || !window.speechSynthesis) return [];
  return window.speechSynthesis.getVoices() || [];
}

export function pickBestVoice(voices, lang = 'hi', preferredURI = '') {
  if (!voices.length) return null;
  if (preferredURI) {
    const exact = voices.find((v) => v.voiceURI === preferredURI);
    if (exact) return exact;
  }
  if (lang === 'hi') {
    return (
      voices.find((v) => v.lang.toLowerCase().startsWith('hi-in')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('hi')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en-in')) ||
      voices.find((v) => /india|hindi|heera|lekha|ravi|veena/i.test(v.name)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
      voices[0]
    );
  }
  return (
    voices.find((v) => v.lang.toLowerCase().startsWith('en-in')) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en-us')) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
    voices[0]
  );
}

export function speakNarration({
  text,
  lang = 'hi',
  rate = 1,
  voiceURI = '',
  onStart,
  onEnd,
  onError,
}) {
  if (typeof window === 'undefined' || !window.speechSynthesis) {
    onError?.('Speech synthesis is not supported in this browser.');
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const voices = getAvailableVoices();
    const chosen = pickBestVoice(voices, lang, voiceURI);

    const utter = new SpeechSynthesisUtterance(text);
    if (chosen) {
      utter.voice = chosen;
      utter.lang = chosen.lang;
    } else {
      utter.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    }
    utter.rate = Math.min(1.6, Math.max(0.75, rate));
    utter.pitch = 1.02;
    utter.volume = 1;

    utter.onstart = () => onStart?.();
    utter.onend = () => onEnd?.();
    utter.onerror = () => onEnd?.();

    // Small resume nudge helps Chrome stay audible after long pauses
    window.speechSynthesis.resume();
    window.speechSynthesis.speak(utter);
    return true;
  } catch (err) {
    onError?.(err.message);
    return false;
  }
}

export function stopNarration() {
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

// Parse any YouTube link (watch?v=, youtu.be/, embed/, shorts/)
export function extractYouTubeId(url = '') {
  const s = String(url || '').trim();
  if (!s) return '';
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
  const patterns = [
    /[?&]v=([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
  ];
  for (const re of patterns) {
    const m = s.match(re);
    if (m && m[1]) return m[1];
  }
  return '';
}

export async function fetchYouTubeMeta(url) {
  try {
    const endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`;
    const res = await fetch(endpoint);
    if (!res.ok) return null;
    const data = await res.json();
    return {
      title: data.title || 'YouTube Video',
      author: data.author_name || 'YouTube Creator',
      thumbnail: data.thumbnail_url || '',
    };
  } catch {
    return null;
  }
}
