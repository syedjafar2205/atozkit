"use client";

import React, { useEffect, useRef, useState } from "react";
import type { ToolProps } from "./DataTools";
import {
  Download,
  Mic,
  Monitor,
  Pause,
  Play,
  Square,
  Upload,
  Video,
  Volume2,
  Camera,
} from "lucide-react";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const MEDIA_KIND: Record<string, "synth" | "recorder" | "audio" | "video"> = {
  "tone-generator": "synth",
  "noise-generator": "synth",
  "frequency-sweep": "synth",
  "binaural-beats": "synth",
  "dtmf-generator": "synth",
  "metronome": "synth",
  "screen-recorder": "recorder",
  "webcam-recorder": "recorder",
  "voice-recorder": "recorder",
  "webcam-photo": "recorder",
  "audio-waveform": "audio",
  "audio-spectrogram": "audio",
  "extract-audio": "audio",
  "audio-volume": "audio",
  "audio-fade": "audio",
  "audio-speed": "audio",
  "audio-tempo": "audio",
  "audio-pitch": "audio",
  "reverse-audio": "audio",
  "normalize-audio": "audio",
  "remove-silence": "audio",
  "stereo-to-mono": "audio",
  "audio-converter": "audio",
  "audio-joiner": "audio",
  "video-inspector": "video",
  "video-thumbnails": "video",
  "video-to-gif": "video",
  "gif-frames": "video",
  "video-trim": "video",
  "video-crop": "video",
  "video-compress": "video",
  "video-resize": "video",
  "mute-video": "video",
  "gif-maker-media": "video",
  "video-rotate": "video",
  "video-speed": "video",
  "video-converter": "video",
  "gif-maker": "video",
};

function encodeWavFromAudioBuffer(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = length * blockAlign;
  const out = new ArrayBuffer(44 + dataSize);
  const view = new DataView(out);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) channels.push(buffer.getChannelData(c));
  for (let i = 0; i < length; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([out], { type: "audio/wav" });
}

// Pure-JS GIF89a encoder using a 216-color 6x6x6 uniform palette + uncompressed LZW blocks
function encodeAnimatedGif(frames: ImageData[], delayMs: number): Blob {
  if (frames.length === 0) return new Blob([], { type: "image/gif" });
  const width = frames[0].width;
  const height = frames[0].height;
  const bytes: number[] = [];
  const pushStr = (s: string) => {
    for (let i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i));
  };
  const push16 = (v: number) => {
    bytes.push(v & 0xff, (v >> 8) & 0xff);
  };

  pushStr("GIF89a");
  push16(width);
  push16(height);
  bytes.push(0xf7, 0, 0); // 256-entry Global Color Table

  // 216 web-safe colors + 40 grayscale/padding
  for (let r = 0; r < 6; r++) {
    for (let g = 0; g < 6; g++) {
      for (let b = 0; b < 6; b++) {
        bytes.push(r * 51, g * 51, b * 51);
      }
    }
  }
  for (let i = 216; i < 256; i++) {
    const v = Math.round(((i - 216) / 39) * 255);
    bytes.push(v, v, v);
  }

  // Netscape 2.0 loop extension
  bytes.push(0x21, 0xff, 0x0b);
  pushStr("NETSCAPE2.0");
  bytes.push(0x03, 0x01, 0x00, 0x00, 0x00);

  const delayCs = Math.max(2, Math.round(delayMs / 10));

  for (const frame of frames) {
    // Graphic Control Extension
    bytes.push(0x21, 0xf9, 0x04, 0x04);
    push16(delayCs);
    bytes.push(0x00, 0x00);

    // Image Descriptor
    bytes.push(0x2c);
    push16(0);
    push16(0);
    push16(width);
    push16(height);
    bytes.push(0x00);

    // LZW Minimum Code Size = 8 (9-bit codes with clear code 256, EOI 257)
    bytes.push(8);
    const data = frame.data;
    const totalPixels = width * height;
    // Emit clear-code-delimited 9-bit uncompressed codes in chunks of 120 pixels
    let bitBuf = 0;
    let bitCount = 0;
    const subBlock: number[] = [];
    const flushSubBlock = () => {
      if (subBlock.length > 0) {
        bytes.push(subBlock.length, ...subBlock);
        subBlock.length = 0;
      }
    };
    const emitCode = (code: number) => {
      bitBuf |= code << bitCount;
      bitCount += 9;
      while (bitCount >= 8) {
        subBlock.push(bitBuf & 0xff);
        bitBuf >>= 8;
        bitCount -= 8;
        if (subBlock.length === 255) flushSubBlock();
      }
    };

    emitCode(256); // Clear code
    let sinceClear = 0;
    for (let i = 0; i < totalPixels; i++) {
      const p = i * 4;
      const r = Math.min(5, Math.round(data[p] / 51));
      const g = Math.min(5, Math.round(data[p + 1] / 51));
      const b = Math.min(5, Math.round(data[p + 2] / 51));
      emitCode(r * 36 + g * 6 + b);
      sinceClear++;
      if (sinceClear >= 240) {
        emitCode(256);
        sinceClear = 0;
      }
    }
    emitCode(257); // End of information
    if (bitCount > 0) {
      subBlock.push(bitBuf & 0xff);
    }
    flushSubBlock();
    bytes.push(0x00); // Block terminator
  }

  bytes.push(0x3b); // Trailer
  return new Blob([new Uint8Array(bytes)], { type: "image/gif" });
}

function SoundSynthTool({ slug, onStatus }: ToolProps) {
  const ctxRef = useRef<AudioContext | null>(null);
  const stopRef = useRef<(() => void) | null>(null);
  const [playing, setPlaying] = useState(false);

  // Tone / Sweep / Binaural
  const [freq, setFreq] = useState(440);
  const [freqEnd, setFreqEnd] = useState(880);
  const [beatHz, setBeatHz] = useState(10);
  const [waveform, setWaveform] = useState<OscillatorType>("sine");
  const [volume, setVolume] = useState(0.35);
  const [noiseType, setNoiseType] = useState<"white" | "pink" | "brown">("white");
  const [durationSec, setDurationSec] = useState(3);
  const [bpm, setBpm] = useState(120);
  const [beatIndex, setBeatIndex] = useState(0);
  const [dtmfInput, setDtmfInput] = useState("");

  useEffect(() => {
    return () => {
      stopRef.current?.();
      ctxRef.current?.close().catch(() => {});
    };
  }, []);

  const ensureCtx = () => {
    if (!ctxRef.current || ctxRef.current.state === "closed") {
      ctxRef.current = new AudioContext();
    }
    if (ctxRef.current.state === "suspended") {
      ctxRef.current.resume().catch(() => {});
    }
    return ctxRef.current;
  };

  const stopAudio = () => {
    stopRef.current?.();
    stopRef.current = null;
    setPlaying(false);
  };

  const startToneOrSweepOrBinaural = () => {
    stopAudio();
    const ctx = ensureCtx();
    const master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);

    if (slug === "binaural-beats") {
      const merger = ctx.createChannelMerger(2);
      const oscL = ctx.createOscillator();
      const oscR = ctx.createOscillator();
      oscL.frequency.value = freq;
      oscR.frequency.value = freq + beatHz;
      oscL.connect(merger, 0, 0);
      oscR.connect(merger, 0, 1);
      merger.connect(master);
      oscL.start();
      oscR.start();
      stopRef.current = () => {
        try {
          oscL.stop();
          oscR.stop();
          master.disconnect();
        } catch {}
      };
      setPlaying(true);
      onStatus(`Playing ${freq} Hz / ${freq + beatHz} Hz (${beatHz} Hz beat)`);
      return;
    }

    if (slug === "noise-generator") {
      const bufSize = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, lastOut = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        if (noiseType === "white") ch[i] = white * 0.5;
        else if (noiseType === "pink") {
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          ch[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
          b6 = white * 0.115926;
        } else {
          lastOut = (lastOut + 0.02 * white) / 1.02;
          ch[i] = lastOut * 2.5;
        }
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(master);
      src.start();
      stopRef.current = () => {
        try {
          src.stop();
          master.disconnect();
        } catch {}
      };
      setPlaying(true);
      onStatus(`Playing ${noiseType} noise`);
      return;
    }

    const osc = ctx.createOscillator();
    osc.type = waveform;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slug === "frequency-sweep") {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), ctx.currentTime + durationSec);
    }
    osc.connect(master);
    osc.start();
    let timer: number | null = null;
    if (slug === "frequency-sweep") {
      timer = window.setTimeout(() => {
        stopAudio();
      }, durationSec * 1000);
    }
    stopRef.current = () => {
      if (timer) clearTimeout(timer);
      try {
        osc.stop();
        master.disconnect();
      } catch {}
    };
    setPlaying(true);
    onStatus(slug === "frequency-sweep" ? `Sweeping ${freq} Hz → ${freqEnd} Hz` : `Playing ${freq} Hz ${waveform}`);
  };

  const startMetronome = () => {
    stopAudio();
    const ctx = ensureCtx();
    let step = 0;
    const tick = () => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.frequency.value = step % 4 === 0 ? 1100 : 780;
      g.gain.setValueAtTime(volume, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.06);
      setBeatIndex((step % 4) + 1);
      step++;
    };
    tick();
    const id = window.setInterval(tick, Math.round(60000 / bpm));
    stopRef.current = () => {
      clearInterval(id);
      setBeatIndex(0);
    };
    setPlaying(true);
    onStatus(`Metronome running at ${bpm} BPM`);
  };

  const playDtmfKey = (key: string) => {
    const map: Record<string, [number, number]> = {
      "1": [697, 1209], "2": [697, 1336], "3": [697, 1477], "A": [697, 1633],
      "4": [770, 1209], "5": [770, 1336], "6": [770, 1477], "B": [770, 1633],
      "7": [852, 1209], "8": [852, 1336], "9": [852, 1477], "C": [852, 1633],
      "*": [941, 1209], "0": [941, 1336], "#": [941, 1477], "D": [941, 1633],
    };
    const pair = map[key];
    if (!pair) return;
    const ctx = ensureCtx();
    const g = ctx.createGain();
    g.gain.value = volume * 0.5;
    g.connect(ctx.destination);
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.frequency.value = pair[0];
    o2.frequency.value = pair[1];
    o1.connect(g);
    o2.connect(g);
    o1.start();
    o2.start();
    o1.stop(ctx.currentTime + 0.18);
    o2.stop(ctx.currentTime + 0.18);
    setDtmfInput((prev) => prev + key);
    onStatus(`DTMF ${key} (${pair[0]} Hz + ${pair[1]} Hz)`);
  };

  const exportToneWav = async () => {
    const sr = 44100;
    const len = Math.max(1, Math.round(sr * durationSec));
    const offline = new OfflineAudioContext(slug === "binaural-beats" ? 2 : 1, len, sr);
    const master = offline.createGain();
    master.gain.value = volume;
    master.connect(offline.destination);
    if (slug === "binaural-beats") {
      const merger = offline.createChannelMerger(2);
      const o1 = offline.createOscillator();
      const o2 = offline.createOscillator();
      o1.frequency.value = freq;
      o2.frequency.value = freq + beatHz;
      o1.connect(merger, 0, 0);
      o2.connect(merger, 0, 1);
      merger.connect(master);
      o1.start();
      o2.start();
    } else {
      const o = offline.createOscillator();
      o.type = waveform;
      o.frequency.setValueAtTime(freq, 0);
      if (slug === "frequency-sweep") {
        o.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), durationSec);
      }
      o.connect(master);
      o.start();
    }
    const rendered = await offline.startRendering();
    downloadBlob(encodeWavFromAudioBuffer(rendered), `${slug}.wav`);
    onStatus(`Exported ${slug}.wav`);
  };

  if (slug === "dtmf-generator") {
    const keys = ["1", "2", "3", "A", "4", "5", "6", "B", "7", "8", "9", "C", "*", "0", "#", "D"];
    return (
      <div className="space-y-4">
        <div className="p-3 rounded-lg border border-border bg-surface-2 flex items-center justify-between">
          <span className="font-mono text-lg tracking-widest">{dtmfInput || "Press keypad…"}</span>
          <button type="button" onClick={() => setDtmfInput("")} className="btn-secondary text-xs">
            Clear
          </button>
        </div>
        <div className="grid grid-cols-4 gap-2 max-w-xs">
          {keys.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => playDtmfKey(k)}
              className="btn-secondary py-3 text-base font-bold font-mono"
            >
              {k}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (slug === "metronome") {
    return (
      <div className="space-y-5">
        <div className="flex items-center gap-4">
          {[1, 2, 3, 4].map((b) => (
            <div
              key={b}
              className={`w-10 h-10 rounded-full border-2 flex items-center justify-center font-mono font-bold transition-transform ${
                beatIndex === b ? "bg-accent text-white border-accent scale-110" : "border-border bg-surface-2"
              }`}
            >
              {b}
            </div>
          ))}
        </div>
        <div className="max-w-sm space-y-2">
          <label className="text-xs font-semibold flex justify-between">
            <span>Tempo (BPM)</span>
            <span className="font-mono">{bpm} BPM</span>
          </label>
          <input
            type="range"
            min={30}
            max={240}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={playing ? stopAudio : startMetronome}
            className="btn-primary flex items-center gap-2"
          >
            {playing ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {playing ? "Stop Metronome" : "Start Metronome"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-2 gap-4">
        {slug !== "noise-generator" && (
          <div>
            <label className="text-xs font-semibold block mb-1">
              {slug === "frequency-sweep" ? `Start Frequency (${freq} Hz)` : `Frequency (${freq} Hz)`}
            </label>
            <input type="range" min={40} max={2000} value={freq} onChange={(e) => setFreq(Number(e.target.value))} className="w-full" />
          </div>
        )}
        {slug === "frequency-sweep" && (
          <div>
            <label className="text-xs font-semibold block mb-1">End Frequency ({freqEnd} Hz)</label>
            <input type="range" min={40} max={4000} value={freqEnd} onChange={(e) => setFreqEnd(Number(e.target.value))} className="w-full" />
          </div>
        )}
        {slug === "binaural-beats" && (
          <div>
            <label className="text-xs font-semibold block mb-1">Beat Offset ({beatHz} Hz)</label>
            <input type="range" min={1} max={40} value={beatHz} onChange={(e) => setBeatHz(Number(e.target.value))} className="w-full" />
          </div>
        )}
        {slug === "noise-generator" && (
          <div>
            <label className="text-xs font-semibold block mb-1">Noise Color</label>
            <select
              value={noiseType}
              onChange={(e) => setNoiseType(e.target.value as "white" | "pink" | "brown")}
              className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-sm"
            >
              <option value="white">White Noise</option>
              <option value="pink">Pink Noise</option>
              <option value="brown">Brownian Noise</option>
            </select>
          </div>
        )}
        {slug !== "noise-generator" && slug !== "binaural-beats" && (
          <div>
            <label className="text-xs font-semibold block mb-1">Waveform</label>
            <select
              value={waveform}
              onChange={(e) => setWaveform(e.target.value as OscillatorType)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-sm"
            >
              <option value="sine">Sine</option>
              <option value="square">Square</option>
              <option value="triangle">Triangle</option>
              <option value="sawtooth">Sawtooth</option>
            </select>
          </div>
        )}
        <div>
          <label className="text-xs font-semibold block mb-1">Volume ({Math.round(volume * 100)}%)</label>
          <input type="range" min={0.05} max={1} step={0.05} value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="w-full" />
        </div>
        {slug !== "noise-generator" && (
          <div>
            <label className="text-xs font-semibold block mb-1">Export / Sweep Duration ({durationSec}s)</label>
            <input type="range" min={1} max={15} value={durationSec} onChange={(e) => setDurationSec(Number(e.target.value))} className="w-full" />
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={playing ? stopAudio : startToneOrSweepOrBinaural}
          className="btn-primary flex items-center gap-2"
        >
          {playing ? <Pause className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          {playing ? "Stop" : "Play Live"}
        </button>
        {slug !== "noise-generator" && (
          <button type="button" onClick={exportToneWav} className="btn-secondary flex items-center gap-2">
            <Download className="w-4 h-4" /> Download WAV
          </button>
        )}
      </div>
    </div>
  );
}

function RecorderTool({ slug, onStatus }: ToolProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [recording]);

  const startCapture = async () => {
    try {
      setRecordedUrl(null);
      setRecordedBlob(null);
      let stream: MediaStream;
      if (slug === "screen-recorder") {
        stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      } else if (slug === "voice-recorder") {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } else {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: slug === "webcam-recorder" });
      }
      streamRef.current = stream;
      if (videoRef.current && slug !== "voice-recorder") {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      if (slug === "webcam-photo") {
        setCameraActive(true);
        onStatus("Webcam active — click Capture Photo");
        return;
      }
      const chunks: BlobPart[] = [];
      const mr = new MediaRecorder(stream);
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      mr.onstop = () => {
        const type = slug === "voice-recorder" ? "audio/webm" : "video/webm";
        const blob = new Blob(chunks, { type });
        setRecordedBlob(blob);
        setRecordedUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        onStatus(`Recording finished (${formatBytes(blob.size)})`);
      };
      recorderRef.current = mr;
      setSeconds(0);
      mr.start();
      setRecording(true);
      onStatus("Recording in progress…");
    } catch (err) {
      onStatus(`Permission or device error: ${err instanceof Error ? err.message : "denied"}`);
    }
  };

  const stopCapture = () => {
    if (slug === "webcam-photo") {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      setCameraActive(false);
      return;
    }
    recorderRef.current?.stop();
  };

  const takePhoto = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(v, 0, 0);
    canvas.toBlob((b) => {
      if (!b) return;
      setPhotoUrl(URL.createObjectURL(b));
      setRecordedBlob(b);
      onStatus(`Captured ${canvas.width}×${canvas.height} photo`);
    }, "image/png");
  };

  return (
    <div className="space-y-4">
      {slug !== "voice-recorder" && (
        <video ref={videoRef} muted playsInline className="w-full max-h-72 rounded-xl border border-border bg-black/80" />
      )}
      <div className="flex flex-wrap items-center gap-2">
        {!recording && !cameraActive ? (
          <button type="button" onClick={startCapture} className="btn-primary flex items-center gap-2">
            {slug === "screen-recorder" ? <Monitor className="w-4 h-4" /> : slug === "voice-recorder" ? <Mic className="w-4 h-4" /> : <Video className="w-4 h-4" />}
            {slug === "webcam-photo" ? "Start Camera" : "Start Recording"}
          </button>
        ) : (
          <>
            {slug === "webcam-photo" && (
              <button type="button" onClick={takePhoto} className="btn-primary flex items-center gap-2">
                <Camera className="w-4 h-4" /> Capture Photo
              </button>
            )}
            <button type="button" onClick={stopCapture} className="btn-secondary flex items-center gap-2">
              <Square className="w-4 h-4" /> {slug === "webcam-photo" ? "Close Camera" : `Stop (${seconds}s)`}
            </button>
          </>
        )}
      </div>
      {photoUrl && (
        <div className="space-y-2">
          <img src={photoUrl} alt="Webcam snapshot" className="max-h-72 rounded-xl border border-border" />
          {recordedBlob && (
            <button type="button" onClick={() => downloadBlob(recordedBlob, "webcam-photo.png")} className="btn-primary flex items-center gap-2">
              <Download className="w-4 h-4" /> Download PNG
            </button>
          )}
        </div>
      )}
      {recordedUrl && recordedBlob && slug !== "webcam-photo" && (
        <div className="space-y-3 p-4 rounded-xl border border-border bg-surface-2">
          {slug === "voice-recorder" ? (
            <audio src={recordedUrl} controls className="w-full" />
          ) : (
            <video src={recordedUrl} controls className="w-full max-h-72 rounded-lg" />
          )}
          <button
            type="button"
            onClick={() => downloadBlob(recordedBlob, `${slug}.webm`)}
            className="btn-primary flex items-center gap-2"
          >
            <Download className="w-4 h-4" /> Download Recording ({formatBytes(recordedBlob.size)})
          </button>
        </div>
      )}
    </div>
  );
}

function AudioProcessorTool({ slug, onStatus, initialFile }: ToolProps) {
  const [files, setFiles] = useState<File[]>(initialFile ? [initialFile] : []);
  const [gainFactor, setGainFactor] = useState(1.5);
  const [fadeInSec, setFadeInSec] = useState(1.5);
  const [fadeOutSec, setFadeOutSec] = useState(1.5);
  const [rate, setRate] = useState(1.25);
  const [thresholdDb, setThresholdDb] = useState(-40);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [meta, setMeta] = useState<string>("");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const drawCanvas = (buf: AudioBuffer) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, w, h);

    const data = buf.getChannelData(0);
    if (slug === "audio-spectrogram") {
      // Draw magnitude bands over time slices using simple DFT bins
      const cols = 120;
      const rows = 48;
      const step = Math.max(1, Math.floor(data.length / cols));
      const colW = w / cols;
      const rowH = h / rows;
      for (let c = 0; c < cols; c++) {
        const start = c * step;
        for (let r = 0; r < rows; r++) {
          let energy = 0;
          const win = Math.min(256, step);
          const freqBin = (r + 1) * 0.45;
          for (let i = 0; i < win; i += 4) {
            energy += Math.abs(data[start + i] || 0) * (0.5 + 0.5 * Math.cos(i * freqBin));
          }
          const intensity = Math.min(1, (energy / (win / 4)) * 3.5);
          ctx.fillStyle = `hsl(${260 - intensity * 210}, 90%, ${12 + intensity * 60}%)`;
          ctx.fillRect(c * colW, h - (r + 1) * rowH, colW + 1, rowH + 1);
        }
      }
    } else {
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const step = Math.max(1, Math.floor(data.length / w));
      for (let x = 0; x < w; x++) {
        let min = 1, max = -1;
        const start = x * step;
        for (let i = 0; i < step; i++) {
          const v = data[start + i] || 0;
          if (v < min) min = v;
          if (v > max) max = v;
        }
        ctx.moveTo(x, ((1 - max) * h) / 2);
        ctx.lineTo(x, ((1 - min) * h) / 2);
      }
      ctx.stroke();
    }
  };

  const processAudio = async () => {
    if (files.length === 0) return;
    try {
      onStatus("Decoding audio locally…");
      const ctx = new AudioContext();
      const decodedList: AudioBuffer[] = [];
      for (const f of files) {
        const arr = await f.arrayBuffer();
        decodedList.push(await ctx.decodeAudioData(arr));
      }
      const primary = decodedList[0];
      setMeta(`${primary.duration.toFixed(2)}s · ${primary.sampleRate} Hz · ${primary.numberOfChannels} ch`);

      if (slug === "audio-waveform" || slug === "audio-spectrogram") {
        drawCanvas(primary);
        setResultBlob(null);
        setResultUrl(URL.createObjectURL(files[0]));
        onStatus(`Rendered ${slug === "audio-spectrogram" ? "spectrogram" : "waveform"}`);
        await ctx.close();
        return;
      }

      let outBuf: AudioBuffer;
      if (slug === "audio-joiner" && decodedList.length > 1) {
        const totalLen = decodedList.reduce((sum, b) => sum + b.length, 0);
        outBuf = ctx.createBuffer(primary.numberOfChannels, totalLen, primary.sampleRate);
        let offset = 0;
        for (const b of decodedList) {
          for (let c = 0; c < outBuf.numberOfChannels; c++) {
            const srcCh = b.getChannelData(Math.min(c, b.numberOfChannels - 1));
            outBuf.getChannelData(c).set(srcCh, offset);
          }
          offset += b.length;
        }
      } else if (slug === "stereo-to-mono") {
        outBuf = ctx.createBuffer(1, primary.length, primary.sampleRate);
        const dst = outBuf.getChannelData(0);
        for (let i = 0; i < primary.length; i++) {
          let sum = 0;
          for (let c = 0; c < primary.numberOfChannels; c++) sum += primary.getChannelData(c)[i];
          dst[i] = sum / primary.numberOfChannels;
        }
      } else if (slug === "audio-speed" || slug === "audio-tempo" || slug === "audio-pitch") {
        const newLen = Math.max(1, Math.floor(primary.length / rate));
        outBuf = ctx.createBuffer(primary.numberOfChannels, newLen, primary.sampleRate);
        for (let c = 0; c < primary.numberOfChannels; c++) {
          const src = primary.getChannelData(c);
          const dst = outBuf.getChannelData(c);
          for (let i = 0; i < newLen; i++) {
            const idx = Math.min(src.length - 1, Math.floor(i * rate));
            dst[i] = src[idx];
          }
        }
      } else if (slug === "remove-silence") {
        const thresh = Math.pow(10, thresholdDb / 20);
        const keep: number[] = [];
        const ch0 = primary.getChannelData(0);
        for (let i = 0; i < primary.length; i++) {
          if (Math.abs(ch0[i]) >= thresh) keep.push(i);
        }
        const newLen = Math.max(1, keep.length);
        outBuf = ctx.createBuffer(primary.numberOfChannels, newLen, primary.sampleRate);
        for (let c = 0; c < primary.numberOfChannels; c++) {
          const src = primary.getChannelData(c);
          const dst = outBuf.getChannelData(c);
          for (let i = 0; i < keep.length; i++) dst[i] = src[keep[i]];
        }
      } else {
        outBuf = ctx.createBuffer(primary.numberOfChannels, primary.length, primary.sampleRate);
        let peak = 0;
        if (slug === "normalize-audio") {
          for (let c = 0; c < primary.numberOfChannels; c++) {
            const src = primary.getChannelData(c);
            for (let i = 0; i < src.length; i++) peak = Math.max(peak, Math.abs(src[i]));
          }
        }
        const normScale = peak > 0 ? 0.98 / peak : 1;
        const fadeInSamples = Math.floor(fadeInSec * primary.sampleRate);
        const fadeOutSamples = Math.floor(fadeOutSec * primary.sampleRate);

        for (let c = 0; c < primary.numberOfChannels; c++) {
          const src = primary.getChannelData(c);
          const dst = outBuf.getChannelData(c);
          for (let i = 0; i < src.length; i++) {
            if (slug === "reverse-audio") {
              dst[i] = src[src.length - 1 - i];
            } else if (slug === "audio-volume") {
              dst[i] = Math.max(-1, Math.min(1, src[i] * gainFactor));
            } else if (slug === "normalize-audio") {
              dst[i] = src[i] * normScale;
            } else if (slug === "audio-fade") {
              let g = 1;
              if (i < fadeInSamples) g *= i / Math.max(1, fadeInSamples);
              if (i > src.length - fadeOutSamples) g *= Math.max(0, (src.length - i) / Math.max(1, fadeOutSamples));
              dst[i] = src[i] * g;
            } else {
              dst[i] = src[i];
            }
          }
        }
      }

      drawCanvas(outBuf);
      const wav = encodeWavFromAudioBuffer(outBuf);
      setResultBlob(wav);
      setResultUrl(URL.createObjectURL(wav));
      onStatus(`Processed ${files[0].name} -> WAV (${formatBytes(wav.size)})`);
      await ctx.close();
    } catch (err) {
      onStatus(`Audio decode error: ${err instanceof Error ? err.message : "unsupported"}`);
    }
  };

  return (
    <div className="space-y-4">
      <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-accent transition-colors bg-surface-2">
        <Upload className="w-6 h-6 mb-2 text-muted" />
        <span className="text-sm font-medium">
          {files.length > 0 ? files.map((f) => f.name).join(", ") : slug === "audio-joiner" ? "Drop or select 2+ audio files" : "Drop or select an audio or video file"}
        </span>
        <input
          type="file"
          accept={slug === "extract-audio" ? "video/*,audio/*" : "audio/*,video/*"}
          multiple={slug === "audio-joiner"}
          className="hidden"
          onChange={(e) => {
            const picked = Array.from(e.target.files || []);
            if (picked.length > 0) setFiles(picked);
          }}
        />
      </label>

      {slug === "audio-volume" && (
        <div>
          <label className="text-xs font-semibold block mb-1">Gain Multiplier ({gainFactor.toFixed(2)}×)</label>
          <input type="range" min={0.1} max={3} step={0.1} value={gainFactor} onChange={(e) => setGainFactor(Number(e.target.value))} className="w-full max-w-sm" />
        </div>
      )}
      {slug === "audio-fade" && (
        <div className="grid sm:grid-cols-2 gap-4 max-w-md">
          <div>
            <label className="text-xs font-semibold block mb-1">Fade In ({fadeInSec}s)</label>
            <input type="range" min={0} max={10} step={0.5} value={fadeInSec} onChange={(e) => setFadeInSec(Number(e.target.value))} className="w-full" />
          </div>
          <div>
            <label className="text-xs font-semibold block mb-1">Fade Out ({fadeOutSec}s)</label>
            <input type="range" min={0} max={10} step={0.5} value={fadeOutSec} onChange={(e) => setFadeOutSec(Number(e.target.value))} className="w-full" />
          </div>
        </div>
      )}
      {(slug === "audio-speed" || slug === "audio-tempo" || slug === "audio-pitch") && (
        <div>
          <label className="text-xs font-semibold block mb-1">Rate ({rate.toFixed(2)}×)</label>
          <input type="range" min={0.5} max={2.5} step={0.05} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full max-w-sm" />
        </div>
      )}
      {slug === "remove-silence" && (
        <div>
          <label className="text-xs font-semibold block mb-1">Silence Threshold ({thresholdDb} dB)</label>
          <input type="range" min={-60} max={-10} step={2} value={thresholdDb} onChange={(e) => setThresholdDb(Number(e.target.value))} className="w-full max-w-sm" />
        </div>
      )}

      <button type="button" disabled={files.length === 0} onClick={processAudio} className="btn-primary">
        Process Audio
      </button>

      {meta && <p className="text-xs font-mono text-muted">{meta}</p>}
      <canvas ref={canvasRef} width={720} height={160} className="w-full rounded-xl border border-border bg-slate-900" />
      {resultUrl && <audio src={resultUrl} controls className="w-full" />}
      {resultBlob && (
        <button type="button" onClick={() => downloadBlob(resultBlob, `${slug}.wav`)} className="btn-primary flex items-center gap-2">
          <Download className="w-4 h-4" /> Download WAV ({formatBytes(resultBlob.size)})
        </button>
      )}
    </div>
  );
}

function VideoAndGifTool({ slug, onStatus, initialFile }: ToolProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [videoUrl, setVideoUrl] = useState<string | null>(initialFile ? URL.createObjectURL(initialFile) : null);
  const [info, setInfo] = useState<string>("");
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [rotateDeg, setRotateDeg] = useState<0 | 90 | 180 | 270>(90);
  const [scaleW, setScaleW] = useState(640);
  const [speedRate, setSpeedRate] = useState(1.5);
  const [fps, setFps] = useState(8);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(4);
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [outUrl, setOutUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onFilePick = (f: File) => {
    setFile(f);
    setVideoUrl(URL.createObjectURL(f));
    setThumbs([]);
    setOutBlob(null);
    setOutUrl(null);
  };

  const handleLoadedMetadata = () => {
    const v = videoRef.current;
    if (!v) return;
    setInfo(`${v.videoWidth}×${v.videoHeight}px · ${v.duration.toFixed(2)}s · ${file ? formatBytes(file.size) : ""}`);
    setTrimEnd(Math.min(5, Math.max(1, Math.round(v.duration))));
  };

  const extractThumbnails = async () => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    setBusy(true);
    const count = 6;
    const urls: string[] = [];
    const canvas = document.createElement("canvas");
    canvas.width = Math.min(480, v.videoWidth || 320);
    canvas.height = Math.round((canvas.width * (v.videoHeight || 180)) / (v.videoWidth || 320));
    const ctx = canvas.getContext("2d")!;
    for (let i = 0; i < count; i++) {
      v.currentTime = (v.duration * i) / count;
      await new Promise<void>((res) => {
        const onSeek = () => {
          v.removeEventListener("seeked", onSeek);
          res();
        };
        v.addEventListener("seeked", onSeek);
      });
      ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
      urls.push(canvas.toDataURL("image/png"));
    }
    setThumbs(urls);
    setBusy(false);
    onStatus(`Generated ${urls.length} thumbnails`);
  };

  const makeGifFromVideo = async () => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    setBusy(true);
    onStatus("Capturing frames & encoding GIF89a…");
    const width = Math.min(360, v.videoWidth || 320);
    const height = Math.round((width * (v.videoHeight || 240)) / (v.videoWidth || 320));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;
    const start = Math.max(0, trimStart);
    const end = Math.min(v.duration, Math.max(start + 0.5, trimEnd));
    const totalFrames = Math.min(36, Math.max(4, Math.round((end - start) * fps)));
    const frames: ImageData[] = [];
    for (let i = 0; i < totalFrames; i++) {
      v.currentTime = start + ((end - start) * i) / totalFrames;
      await new Promise<void>((res) => {
        const onSeek = () => {
          v.removeEventListener("seeked", onSeek);
          res();
        };
        v.addEventListener("seeked", onSeek);
      });
      ctx.drawImage(v, 0, 0, width, height);
      frames.push(ctx.getImageData(0, 0, width, height));
    }
    const gifBlob = encodeAnimatedGif(frames, Math.round(1000 / fps));
    setOutBlob(gifBlob);
    setOutUrl(URL.createObjectURL(gifBlob));
    setBusy(false);
    onStatus(`Encoded ${frames.length}-frame GIF (${formatBytes(gifBlob.size)})`);
  };

  const makeGifFromImages = async (imgFiles: FileList | null) => {
    if (!imgFiles || imgFiles.length === 0) return;
    setBusy(true);
    const width = 320;
    const height = 240;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;
    const frames: ImageData[] = [];
    for (const f of Array.from(imgFiles)) {
      const bmp = await createImageBitmap(f);
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(bmp, 0, 0, width, height);
      frames.push(ctx.getImageData(0, 0, width, height));
      bmp.close();
    }
    const gifBlob = encodeAnimatedGif(frames, Math.round(1000 / fps));
    setOutBlob(gifBlob);
    setOutUrl(URL.createObjectURL(gifBlob));
    setBusy(false);
    onStatus(`Created animated GIF from ${frames.length} images`);
  };

  const processVideoCanvas = async () => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    setBusy(true);
    onStatus("Re-encoding video locally via Canvas + MediaRecorder…");
    const srcW = v.videoWidth || 640;
    const srcH = v.videoHeight || 360;
    const targetW = slug === "video-resize" || slug === "video-compress" ? scaleW : srcW;
    const targetH = Math.round((targetW * srcH) / srcW);
    const swap = slug === "video-rotate" && (rotateDeg === 90 || rotateDeg === 270);
    const canvas = document.createElement("canvas");
    canvas.width = swap ? targetH : targetW;
    canvas.height = swap ? targetW : targetH;
    const ctx = canvas.getContext("2d")!;

    const stream = canvas.captureStream(24);
    const chunks: BlobPart[] = [];
    const mr = new MediaRecorder(stream, {
      mimeType: "video/webm",
      videoBitsPerSecond: slug === "video-compress" ? 600_000 : 1_800_000,
    });
    mr.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    const start = slug === "video-trim" ? trimStart : 0;
    const end = slug === "video-trim" ? Math.min(v.duration, trimEnd) : Math.min(v.duration, 10);
    v.muted = true;
    v.playbackRate = slug === "video-speed" ? speedRate : 1;
    v.currentTime = start;

    let rafId = 0;
    const drawLoop = () => {
      ctx.save();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (slug === "video-rotate") {
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((rotateDeg * Math.PI) / 180);
        ctx.drawImage(v, -targetW / 2, -targetH / 2, targetW, targetH);
      } else if (slug === "video-crop") {
        ctx.drawImage(v, srcW * 0.15, srcH * 0.15, srcW * 0.7, srcH * 0.7, 0, 0, canvas.width, canvas.height);
      } else {
        ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
      }
      ctx.restore();
      if (!v.paused && v.currentTime < end) {
        rafId = requestAnimationFrame(drawLoop);
      } else {
        mr.stop();
        v.pause();
      }
    };

    mr.onstop = () => {
      cancelAnimationFrame(rafId);
      const blob = new Blob(chunks, { type: "video/webm" });
      setOutBlob(blob);
      setOutUrl(URL.createObjectURL(blob));
      setBusy(false);
      onStatus(`Exported ${slug}.webm (${formatBytes(blob.size)})`);
    };

    mr.start();
    await v.play();
    drawLoop();
  };

  if (slug === "gif-maker" || slug === "gif-maker-media") {
    return (
      <div className="space-y-4">
        <div className="max-w-xs">
          <label className="text-xs font-semibold block mb-1">Frame Rate ({fps} FPS)</label>
          <input type="range" min={1} max={20} value={fps} onChange={(e) => setFps(Number(e.target.value))} className="w-full" />
        </div>
        <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-accent bg-surface-2">
          <Upload className="w-6 h-6 mb-2 text-muted" />
          <span className="text-sm font-medium">Select 2 or more images (PNG / JPG / WebP) to build an animated GIF</span>
          <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => makeGifFromImages(e.target.files)} />
        </label>
        {outUrl && outBlob && (
          <div className="space-y-3">
            <img src={outUrl} alt="Animated GIF preview" className="rounded-xl border border-border max-h-72" />
            <button type="button" onClick={() => downloadBlob(outBlob, "animated.gif")} className="btn-primary flex items-center gap-2">
              <Download className="w-4 h-4" /> Download GIF ({formatBytes(outBlob.size)})
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-accent bg-surface-2">
        <Upload className="w-6 h-6 mb-2 text-muted" />
        <span className="text-sm font-medium">{file ? file.name : "Drop or select a video / GIF file"}</span>
        <input
          type="file"
          accept={slug === "gif-frames" ? "image/gif,video/*" : "video/*"}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onFilePick(f);
          }}
        />
      </label>

      {videoUrl && (
        <div className="space-y-3">
          {slug === "gif-frames" && file?.type === "image/gif" ? (
            <img src={videoUrl} alt="GIF source" className="max-h-64 rounded-xl border border-border" />
          ) : (
            <video
              ref={videoRef}
              src={videoUrl}
              controls
              onLoadedMetadata={handleLoadedMetadata}
              className="w-full max-h-72 rounded-xl border border-border bg-black"
            />
          )}
          {info && <p className="text-xs font-mono text-muted">{info}</p>}
        </div>
      )}

      {(slug === "video-trim" || slug === "video-to-gif") && (
        <div className="grid sm:grid-cols-2 gap-3 max-w-md">
          <div>
            <label className="text-xs font-semibold block mb-1">Start (s)</label>
            <input type="number" min={0} step={0.5} value={trimStart} onChange={(e) => setTrimStart(Number(e.target.value))} className="w-full px-3 py-1.5 rounded-lg border border-border bg-surface text-sm" />
          </div>
          <div>
            <label className="text-xs font-semibold block mb-1">End (s)</label>
            <input type="number" min={0.5} step={0.5} value={trimEnd} onChange={(e) => setTrimEnd(Number(e.target.value))} className="w-full px-3 py-1.5 rounded-lg border border-border bg-surface text-sm" />
          </div>
        </div>
      )}

      {slug === "video-rotate" && (
        <div className="flex gap-2">
          {([90, 180, 270] as const).map((deg) => (
            <button key={deg} type="button" onClick={() => setRotateDeg(deg)} className={rotateDeg === deg ? "btn-primary" : "btn-secondary"}>
              {deg}°
            </button>
          ))}
        </div>
      )}

      {(slug === "video-resize" || slug === "video-compress") && (
        <div className="max-w-xs">
          <label className="text-xs font-semibold block mb-1">Target Width ({scaleW}px)</label>
          <input type="range" min={240} max={1280} step={40} value={scaleW} onChange={(e) => setScaleW(Number(e.target.value))} className="w-full" />
        </div>
      )}

      {slug === "video-speed" && (
        <div className="max-w-xs">
          <label className="text-xs font-semibold block mb-1">Playback Speed ({speedRate}×)</label>
          <input type="range" min={0.5} max={3} step={0.25} value={speedRate} onChange={(e) => setSpeedRate(Number(e.target.value))} className="w-full" />
        </div>
      )}

      {file && (
        <div className="flex flex-wrap gap-2">
          {(slug === "video-thumbnails" || slug === "gif-frames") && (
            <button type="button" disabled={busy} onClick={extractThumbnails} className="btn-primary">
              {busy ? "Extracting…" : "Extract Frames"}
            </button>
          )}
          {slug === "video-to-gif" && (
            <button type="button" disabled={busy} onClick={makeGifFromVideo} className="btn-primary">
              {busy ? "Encoding GIF…" : "Convert to GIF"}
            </button>
          )}
          {!["video-inspector", "video-thumbnails", "gif-frames", "video-to-gif"].includes(slug) && (
            <button type="button" disabled={busy} onClick={processVideoCanvas} className="btn-primary">
              {busy ? "Processing…" : "Process & Export WebM"}
            </button>
          )}
        </div>
      )}

      {thumbs.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {thumbs.map((src, idx) => (
            <a key={idx} href={src} download={`frame-${idx + 1}.png`} className="block rounded-lg overflow-hidden border border-border hover:border-accent">
              <img src={src} alt={`Frame ${idx + 1}`} className="w-full h-auto" />
            </a>
          ))}
        </div>
      )}

      {outUrl && outBlob && (
        <div className="space-y-3 p-4 rounded-xl border border-border bg-surface-2">
          {outBlob.type === "image/gif" ? (
            <img src={outUrl} alt="GIF output" className="max-h-72 rounded-lg" />
          ) : (
            <video src={outUrl} controls className="w-full max-h-72 rounded-lg" />
          )}
          <button
            type="button"
            onClick={() => downloadBlob(outBlob, outBlob.type === "image/gif" ? `${slug}.gif` : `${slug}.webm`)}
            className="btn-primary flex items-center gap-2"
          >
            <Download className="w-4 h-4" /> Download ({formatBytes(outBlob.size)})
          </button>
        </div>
      )}
    </div>
  );
}

export function MediaParityRenderer(props: ToolProps) {
  const kind = MEDIA_KIND[props.slug];
  if (!kind) return null;
  if (kind === "synth") return <SoundSynthTool {...props} />;
  if (kind === "recorder") return <RecorderTool {...props} />;
  if (kind === "audio") return <AudioProcessorTool {...props} />;
  return <VideoAndGifTool {...props} />;
}
