import { useEffect, useRef, useState } from "react";
import { request } from "./api";
import type { VoiceLanguage } from "../../../../lib/sarvam-languages";

type State = "idle" | "requesting" | "recording" | "working";
type Recording = { recorder: MediaRecorder; stream: MediaStream; timer: number };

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
        clearTimeout(current.timer);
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
        if (recording.current) clearTimeout(recording.current.timer);
        recording.current = null;
        input.getTracks().forEach((track) => track.stop());
        if (!mounted.current) return;
        setState("working");
        const controller = new AbortController();
        requestController.current = controller;
        try {
          const type = recorder.mimeType || "audio/webm";
          const extension = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
          const file = new File(chunks, "voice." + extension, { type });
          if (!file.size) throw new Error("No audio was recorded. Try speaking again.");
          await onAudio(file, controller.signal);
        } catch (err) {
          if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Voice input failed.");
        } finally {
          requestController.current = null;
          if (mounted.current) setState("idle");
        }
      };
      recorder.start();
      const timer = window.setTimeout(() => { if (recorder.state === "recording") recorder.stop(); }, 25000);
      recording.current = { recorder, stream: input, timer };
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
  return request<{ transcript: string; fields?: Record<string, unknown> }>("/api/voice-fill", { method: "POST", body, signal });
}
