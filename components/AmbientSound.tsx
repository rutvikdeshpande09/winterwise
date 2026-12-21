"use client";
import { useEffect, useRef, useState } from "react";

/** Optional wind sound made with the Web Audio API. Off until you press it. Louder and higher with the wind. */
export default function AmbientSound({ windKmh }: { windKmh: number }) {
  const [on, setOn] = useState(false);
  const nodes = useRef<{ ctx: AudioContext; gain: GainNode; filter: BiquadFilterNode; lfo: GainNode } | null>(null);
  const wind = useRef(windKmh);
  useEffect(() => { wind.current = windKmh; }, [windKmh]);

  useEffect(() => {
    if (!on) return;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02; // brown noise
      d[i] = last * 3.5;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass"; filter.Q.value = 0.7;
    const gain = ctx.createGain(); gain.gain.value = 0;
    const lfoOsc = ctx.createOscillator(); lfoOsc.frequency.value = 0.12;
    const lfo = ctx.createGain();
    lfoOsc.connect(lfo); lfo.connect(filter.frequency);
    src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
    src.start(); lfoOsc.start();
    nodes.current = { ctx, gain, filter, lfo };
    const tick = window.setInterval(() => {
      const w = Math.min(wind.current, 70);
      const t = ctx.currentTime;
      filter.frequency.setTargetAtTime(220 + w * 14, t, 0.8);
      lfo.gain.setTargetAtTime(60 + w * 6, t, 0.8);
      gain.gain.setTargetAtTime(0.05 + w * 0.0042, t, 0.8);
    }, 400);
    return () => {
      window.clearInterval(tick);
      nodes.current = null;
      void ctx.close();
    };
  }, [on]);

  return (
    <button type="button" aria-label="Wind sound" aria-pressed={on} onClick={() => setOn((v) => !v)} className="btn btn-ghost !min-h-[2.75rem] !px-4 !text-base">
      {on ? "Sound: on" : "Sound: off"}
    </button>
  );
}
