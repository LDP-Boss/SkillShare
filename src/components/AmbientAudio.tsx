import React, { useEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';
import { SOUNDSCAPE_OPTIONS, type SoundscapeId } from '../lib/themes';

let sharedAudioCtx: AudioContext | null = null;
let sharedHtmlAudio: HTMLAudioElement | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor();
  }
  return sharedAudioCtx;
}

/**
 * Call synchronously inside user tap/click handlers so Safari & Chrome
 * unlock Web Audio / HTML5 Audio immediately on user gesture.
 */
export function unlockAmbientAudioContext(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume();
  }
}

function createNoiseBuffer(
  ctx: AudioContext,
  durationSecs = 4,
  brownish = false
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSecs);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  let lastOut = 0;

  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    if (brownish) {
      lastOut = (lastOut + 0.02 * white) / 1.02;
      data[i] = lastOut * 2.4;
    } else {
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.07;
      b6 = white * 0.115926;
    }
  }

  const fade = Math.min(2000, Math.floor(length / 8));
  for (let i = 0; i < fade; i += 1) {
    const w = i / fade;
    const endIdx = length - fade + i;
    data[i] = data[i] * w + data[endIdx] * (1 - w);
  }

  return buffer;
}

interface SoundGraphCleanup {
  dispose: () => void;
}

function buildSynthFallback(
  ctx: AudioContext,
  masterGain: GainNode,
  soundscape: Exclude<SoundscapeId, 'off'>
): SoundGraphCleanup {
  const stoppables: Array<{ stop: () => void; disconnect: () => void }> = [];
  const intervals: number[] = [];

  if (soundscape === 'rain-ambience') {
    const noise = ctx.createBufferSource();
    noise.buffer = createNoiseBuffer(ctx, 5, false);
    noise.loop = true;

    const warmFilter = ctx.createBiquadFilter();
    warmFilter.type = 'lowpass';
    warmFilter.frequency.value = 980;
    warmFilter.Q.value = 0.4;

    noise.connect(warmFilter);
    warmFilter.connect(masterGain);
    noise.start();
    stoppables.push(noise);
  } else if (soundscape === 'forest-breeze') {
    const noise = ctx.createBufferSource();
    noise.buffer = createNoiseBuffer(ctx, 6, true);
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 460;
    filter.Q.value = 0.85;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.065;

    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 220;

    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    noise.connect(filter);
    filter.connect(masterGain);

    noise.start();
    lfo.start();
    stoppables.push(noise, lfo);
  } else if (soundscape === 'lofi-study') {
    const freqs = [174.61, 220.0, 261.63, 329.63, 392.0];
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 540;
    padFilter.connect(masterGain);

    freqs.forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = hz;
      const voiceGain = ctx.createGain();
      voiceGain.gain.value = idx === 0 ? 0.14 : 0.08;
      osc.connect(voiceGain);
      voiceGain.connect(padFilter);
      osc.start();
      stoppables.push(osc);
    });
  } else {
    // soft-piano fallback chimes
    const notes = [261.63, 329.63, 392.0, 493.88, 587.33];
    const playNote = () => {
      if (ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const hz = notes[Math.floor(Math.random() * notes.length)];
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = hz;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.14, now + 0.08);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
      osc.connect(env);
      env.connect(masterGain);
      osc.start(now);
      osc.stop(now + 2.9);
    };
    playNote();
    intervals.push(window.setInterval(playNote, 2400));
  }

  return {
    dispose: () => {
      intervals.forEach((id) => window.clearInterval(id));
      stoppables.forEach((node) => {
        try {
          node.stop();
          node.disconnect();
        } catch {
          // Ignore stopped nodes
        }
      });
    },
  };
}

/**
 * Ambient Audio Player:
 * Plays local MP3 tracks from public/audio/ (`rain-ambience.mp3`, `lofi-study.mp3`,
 * `soft-piano.mp3`, `forest-breeze.mp3`) with graceful Web Audio synth fallback.
 * Never auto-plays on load; responds strictly to user toggle & volume controls.
 */
export const AmbientAudio: React.FC = () => {
  const { soundscape, audioVolume, audioPlaying } = useTheme();
  const masterGainRef = useRef<GainNode | null>(null);
  const fallbackGraphRef = useRef<SoundGraphCleanup | null>(null);

  useEffect(() => {
    if (sharedHtmlAudio) {
      sharedHtmlAudio.volume = Math.max(0, Math.min(1, audioVolume));
    }
    const ctx = sharedAudioCtx;
    if (masterGainRef.current && ctx) {
      const target =
        audioPlaying && soundscape !== 'off'
          ? Math.max(0.0001, audioVolume * 0.45)
          : 0.0001;
      masterGainRef.current.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
    }
  }, [audioVolume, audioPlaying, soundscape]);

  useEffect(() => {
    const stopFallback = () => {
      if (fallbackGraphRef.current) {
        fallbackGraphRef.current.dispose();
        fallbackGraphRef.current = null;
      }
    };

    const stopHtmlAudio = () => {
      if (sharedHtmlAudio) {
        sharedHtmlAudio.pause();
      }
    };

    if (!audioPlaying || soundscape === 'off') {
      stopHtmlAudio();
      stopFallback();
      return;
    }

    const meta = SOUNDSCAPE_OPTIONS.find((s) => s.id === soundscape);
    const audioSrc = meta?.audioSrc;

    const startSynthFallback = () => {
      const ctx = getAudioContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      if (!masterGainRef.current) {
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.connect(ctx.destination);
        masterGainRef.current = gain;
      }
      stopFallback();
      fallbackGraphRef.current = buildSynthFallback(
        ctx,
        masterGainRef.current,
        soundscape
      );
      masterGainRef.current.gain.setTargetAtTime(
        Math.max(0.0001, audioVolume * 0.45),
        ctx.currentTime,
        0.2
      );
    };

    if (!audioSrc) {
      startSynthFallback();
      return () => {
        stopFallback();
      };
    }

    if (!sharedHtmlAudio) {
      sharedHtmlAudio = new Audio();
      sharedHtmlAudio.loop = true;
      sharedHtmlAudio.preload = 'none';
    }

    const el = sharedHtmlAudio;
    let cancelled = false;

    const onError = () => {
      if (!cancelled) {
        startSynthFallback();
      }
    };

    el.addEventListener('error', onError);
    if (!el.src.endsWith(audioSrc)) {
      el.src = audioSrc;
    }
    el.volume = Math.max(0, Math.min(1, audioVolume));
    stopFallback();

    el.play().catch(() => {
      if (!cancelled) {
        startSynthFallback();
      }
    });

    return () => {
      cancelled = true;
      el.removeEventListener('error', onError);
      el.pause();
      stopFallback();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioPlaying, soundscape]);

  return null;
};
