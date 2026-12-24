import React, { useEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';
import type { SoundscapeId } from '../lib/themes';

let sharedAudioCtx: AudioContext | null = null;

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
 * unlock Web Audio before React state effects spin up the soundscape.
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
      // Paul Kellet's refined pink-noise filter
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

  // Smooth loop crossfade on first/last 2000 samples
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

function buildSoundscape(
  ctx: AudioContext,
  masterGain: GainNode,
  soundscape: Exclude<SoundscapeId, 'off'>
): SoundGraphCleanup {
  const stoppables: Array<{ stop: () => void; disconnect: () => void }> = [];
  const intervals: number[] = [];

  if (soundscape === 'soft-rain') {
    const noise = ctx.createBufferSource();
    noise.buffer = createNoiseBuffer(ctx, 5, false);
    noise.loop = true;

    const warmFilter = ctx.createBiquadFilter();
    warmFilter.type = 'lowpass';
    warmFilter.frequency.value = 980;
    warmFilter.Q.value = 0.4;

    const shimmerFilter = ctx.createBiquadFilter();
    shimmerFilter.type = 'bandpass';
    shimmerFilter.frequency.value = 2400;
    shimmerFilter.Q.value = 0.9;

    const shimmerGain = ctx.createGain();
    shimmerGain.gain.value = 0.22;

    noise.connect(warmFilter);
    warmFilter.connect(masterGain);

    noise.connect(shimmerFilter);
    shimmerFilter.connect(shimmerGain);
    shimmerGain.connect(masterGain);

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
  } else if (soundscape === 'calm-lofi') {
    // Warm Fmaj9 ambient pad
    const freqs = [174.61, 220.0, 261.63, 329.63, 392.0];
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 540;
    padFilter.Q.value = 0.6;

    const breathLfo = ctx.createOscillator();
    breathLfo.type = 'sine';
    breathLfo.frequency.value = 0.08;

    const breathDepth = ctx.createGain();
    breathDepth.gain.value = 180;

    breathLfo.connect(breathDepth);
    breathDepth.connect(padFilter.frequency);
    padFilter.connect(masterGain);
    breathLfo.start();
    stoppables.push(breathLfo);

    freqs.forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = hz;
      osc.detune.value = (idx - 2) * 3.5;

      const voiceGain = ctx.createGain();
      voiceGain.gain.value = idx === 0 ? 0.14 : 0.08;

      osc.connect(voiceGain);
      voiceGain.connect(padFilter);
      osc.start();
      stoppables.push(osc);
    });
  } else if (soundscape === 'winter-frost') {
    // Soft airy breeze + gentle spaced crystalline chimes
    const breeze = ctx.createBufferSource();
    breeze.buffer = createNoiseBuffer(ctx, 5, false);
    breeze.loop = true;

    const airyFilter = ctx.createBiquadFilter();
    airyFilter.type = 'bandpass';
    airyFilter.frequency.value = 1400;
    airyFilter.Q.value = 0.65;

    const breezeGain = ctx.createGain();
    breezeGain.gain.value = 0.35;

    breeze.connect(airyFilter);
    airyFilter.connect(breezeGain);
    breezeGain.connect(masterGain);
    breeze.start();
    stoppables.push(breeze);

    const chimeNotes = [523.25, 659.25, 783.99, 987.77, 1174.66];
    const playChime = () => {
      if (ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const note = chimeNotes[Math.floor(Math.random() * chimeNotes.length)];
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = note;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.11, now + 0.25);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);

      osc.connect(env);
      env.connect(masterGain);
      osc.start(now);
      osc.stop(now + 3.3);
    };

    playChime();
    const timer = window.setInterval(playChime, 2600);
    intervals.push(timer);
  }

  return {
    dispose: () => {
      intervals.forEach((id) => window.clearInterval(id));
      stoppables.forEach((node) => {
        try {
          node.stop();
          node.disconnect();
        } catch {
          // Ignore already stopped nodes
        }
      });
    },
  };
}

/**
 * Offline Web Audio API Ambient Music Synthesizer.
 * Never auto-plays on load; responds immediately to user toggle & volume controls.
 */
export const AmbientAudio: React.FC = () => {
  const { soundscape, audioVolume, audioPlaying } = useTheme();
  const masterGainRef = useRef<GainNode | null>(null);
  const activeGraphRef = useRef<SoundGraphCleanup | null>(null);

  useEffect(() => {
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
    if (!audioPlaying || soundscape === 'off') {
      if (activeGraphRef.current) {
        const graph = activeGraphRef.current;
        activeGraphRef.current = null;
        const ctx = sharedAudioCtx;
        if (masterGainRef.current && ctx) {
          masterGainRef.current.gain.setTargetAtTime(
            0.0001,
            ctx.currentTime,
            0.08
          );
          const id = window.setTimeout(() => graph.dispose(), 220);
          return () => window.clearTimeout(id);
        }
        graph.dispose();
      }
      return;
    }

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

    if (activeGraphRef.current) {
      activeGraphRef.current.dispose();
      activeGraphRef.current = null;
    }

    const graph = buildSoundscape(ctx, masterGainRef.current, soundscape);
    activeGraphRef.current = graph;
    masterGainRef.current.gain.setTargetAtTime(
      Math.max(0.0001, audioVolume * 0.45),
      ctx.currentTime,
      0.22
    );

    return () => {
      graph.dispose();
      if (activeGraphRef.current === graph) {
        activeGraphRef.current = null;
      }
    };
    // Note: volume ramps smoothly in separate effect so changing slider never resets oscillators
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioPlaying, soundscape]);

  return null;
};
