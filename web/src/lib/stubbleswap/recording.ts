import { useEffect, useRef, useState } from "react";
import { request } from "./api";
import type { VoiceLanguage } from "../../../../lib/sarvam-languages";

type State = "idle" | "requesting" | "recording" | "working";
type Recording = { recorder: MediaRecorder; stream: MediaStream; stopMonitoring: () => void };

function detectSpeechPause(stream: MediaStream, onPause: () => void) {
  let context: AudioContext | undefined;
  try {
    const audio = new AudioContext();
    context = audio;
    const input = audio.createMediaStreamSource(stream);
    const analyser = audio.createAnalyser();
    const muted = audio.createGain();
    muted.gain.value = 0;
    input.connect(analyser);
    analyser.connect(muted);
    muted.connect(audio.destination);
    void audio.resume().catch(() => undefined);

    const samples = new Float32Array(analyser.fftSize);
    let quietLevel = 0.003;
    let speechFrames = 0;
    let lastSpeech: number | null = null;
    const monitor = window.setInterval(() => {
      if (audio.state !== "running") return;
      analyser.getFloatTimeDomainData(samples);
      let energy = 0;
      for (const value of samples) energy += value * value;
      const volume = Math.sqrt(energy / samples.length);
      const now = performance.now();

      if (volume >= Math.max(0.009, quietLevel * 3)) {
        speechFrames += 1;
        if (speechFrames >= 2 || lastSpeech !== null) lastSpeech = now;
      } else {
        speechFrames = 0;
        quietLevel = quietLevel * 0.96 + volume * 0.04;
        if (lastSpeech !== null && now - lastSpeech >= 1900) onPause();
      }
    }, 70);

    return () => {
      clearInterval(monitor);
      void audio.close().catch(() => undefined);
    };
  } catch {
    void context?.close().catch(() => undefined);
    return () => undefined;
  }
}

async function pcmVoiceFile(recorded: File) {
  // A PCM WAV gives the provider the same audio format across browser recorders.
  const audio = new AudioContext();
  let decoded: AudioBuffer;
  try {
    decoded = await audio.decodeAudioData(await recorded.arrayBuffer());
  } finally { await audio.close(); }
  const rate = 16000;
  const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(decoded.duration * rate)), rate);
  const source = offline.createBufferSource();
  source.buffer = decoded;
  source.connect(offline.destination);
  source.start();
  const samples = (await offline.startRendering()).getChannelData(0);
  const bytes = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(bytes);
  const tag = (offset: number, value: string) => { for (let index = 0; index < value.length; index++) view.setUint8(offset + index, value.charCodeAt(index)); };
  tag(0, "RIFF");
  view.setUint32(4, bytes.byteLength - 8, true);
  tag(8, "WAVE");
  tag(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  tag(36, "data");
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((sample, index) => {
    const clipped = Math.min(1, Math.max(-1, sample));
    view.setInt16(44 + index * 2, Math.round(clipped * (clipped < 0 ? 32768 : 32767)), true);
  });
  return new File([bytes], "voice.wav", { type: "audio/wav" });
}

export function useVoiceRecording(onAudio: (file: File, signal: AbortSignal) => Promise<void>) {
  const [state, setState] = useState<State>("idle");
  const [error, setError] = useState("");
  const mounted = useRef(true);
  const recording = useRef<Recording | null>(null);
  const requestController = useRef<AbortController | null>(null);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      requestController.current?.abort();
      const current = recording.current;
      recording.current = null;
      if (current) {
        current.stopMonitoring();
        current.recorder.onstop = null;
        if (current.recorder.state !== "inactive") current.recorder.stop();
        current.stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  async function toggle() {
    if (recording.current) {
      if (recording.current.recorder.state === "recording") recording.current.recorder.stop();
      return;
    }
    if (state !== "idle") return;
    setError("");
    setState("requesting");
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) { stream.getTracks().forEach((track) => track.stop()); return; }
      const input = stream;
      const recorder = new MediaRecorder(input);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = async () => {
        recording.current?.stopMonitoring();
        recording.current = null;
        input.getTracks().forEach((track) => track.stop());
        if (!mounted.current) return;
        setState("working");
        const controller = new AbortController();
        requestController.current = controller;
        try {
          const type = (recorder.mimeType || "audio/webm").split(";")[0];
          const extension = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
          const file = new File(chunks, "voice." + extension, { type });
          if (!file.size) throw new Error("No audio was recorded. Try speaking again.");
          const speech = await pcmVoiceFile(file).catch(() => file);
          if (!controller.signal.aborted) await onAudio(speech, controller.signal);
        } catch (err) {
          if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Voice input failed.");
        } finally {
          requestController.current = null;
          if (mounted.current) setState("idle");
        }
      };
      recorder.start();
      const stop = () => { if (recorder.state === "recording") recorder.stop(); };
      const stopDetector = detectSpeechPause(input, stop);
      const timeout = window.setTimeout(stop, 25000);
      recording.current = {
        recorder, stream: input,
        stopMonitoring: () => { clearTimeout(timeout); stopDetector(); },
      };
      setState("recording");
    } catch {
      stream?.getTracks().forEach((track) => track.stop());
      if (mounted.current) { setError("Microphone unavailable. You can type instead."); setState("idle"); }
    }
  }
  return { state, error, toggle };
}

export function sendRecording(file: File, language: VoiceLanguage, action: string, signal: AbortSignal) {
  const body = new FormData();
  body.set("audio", file); body.set("language", language); body.set("action", action);
  return request<{ transcript?: string; fields?: Record<string, unknown> }>("/api/voice-fill", { method: "POST", body, signal });
}
