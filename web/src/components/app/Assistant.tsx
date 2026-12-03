import { useTranslate } from "@/lib/stubbleswap/locale";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, ChevronDown, LoaderCircle, Mic, Square, Volume2, X } from "lucide-react";
import { Conversation, ConversationContent, ConversationEmptyState, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion";
import { suggestions, type AppRole } from "@/lib/stubbleswap/assistant-context";
import { useDeviceLocation } from "@/lib/stubbleswap/device-location";
import { sendRecording, useVoiceRecording } from "@/lib/stubbleswap/recording";
import { post } from "@/lib/stubbleswap/api";
import { voiceLanguages, type VoiceLanguage } from "../../../../lib/sarvam-languages";
import { SaathiMark } from "./SaathiMark";

type Msg = { id: string; role: "user" | "assistant"; content: string; language: VoiceLanguage; error?: boolean };
export type Locale = "en" | "hi" | "pa";

const placeholder = {
  en: "Ask about your offers, lots or pickups…",
  hi: "अपने ऑफ़र, पराली या पिकअप के बारे में पूछें…",
  pa: "ਆਪਣੀਆਂ ਪੇਸ਼ਕਸ਼ਾਂ, ਪਰਾਲੀ ਜਾਂ ਪਿਕਅੱਪ ਬਾਰੇ ਪੁੱਛੋ…",
  mr: "तुमच्या ऑफर, काडीकचरा किंवा संकलनाबद्दल विचारा…",
} as const;

export function Assistant({ role, locale, onClose }: { role: AppRole; locale: Locale; onClose: () => void }) {
  const t = useTranslate();
  const device = useDeviceLocation();
  const [language, setLanguage] = useState<VoiceLanguage>(locale);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [audio, setAudio] = useState<{ message: string; url?: string; error?: string } | null>(null);
  const answerRequest = useRef<AbortController | null>(null);
  const audioRequest = useRef<AbortController | null>(null);
  const { state: recordState, error: recordError, toggle } = useVoiceRecording(async (file, signal) => {
    const result = await sendRecording(file, language, "assistant", signal);
    if (!signal.aborted && result.transcript) void send(result.transcript.slice(0, 1000), true);
  });

  useEffect(() => setLanguage(locale), [locale]);
  useEffect(() => () => { answerRequest.current?.abort(); audioRequest.current?.abort(); }, []);
  useEffect(() => () => { if (audio?.url) URL.revokeObjectURL(audio.url); }, [audio?.url]);

  async function send(question: string, spoken = false) {
    const content = question.trim();
    if (content.length < 2 || pending || (!spoken && recordState !== "idle")) return;
    const controller = new AbortController();
    answerRequest.current = controller;
    setMessages([...messages, { id: crypto.randomUUID(), role: "user", content, language }]);
    setText("");
    setPending(true);
    try {
      const { answer } = await post<{ answer: string }>("/api/workspace/assistant", {
        question: content, language, position: device ?? undefined,
        previous: messages.filter((message) => !message.error).slice(-4).map(({ role, content }) => ({ role, content: content.slice(0, 600) })),
      }, controller.signal);
      setMessages((previous) => [...previous, { id: crypto.randomUUID(), role: "assistant", content: answer, language }]);
    } catch (error) {
      if (!controller.signal.aborted) setMessages((previous) => [...previous, {
        id: crypto.randomUUID(), role: "assistant", language, error: true,
        content: error instanceof Error ? error.message : "Saathi could not answer. Try again.",
      }]);
    } finally {
      if (answerRequest.current === controller) { answerRequest.current = null; setPending(false); }
    }
  }

  async function play(message: Msg) {
    audioRequest.current?.abort();
    const controller = new AbortController();
    audioRequest.current = controller;
    setAudio({ message: message.id });
    try {
      const response = await fetch("/api/assistant-speech", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: message.content.slice(0, 1200), language: message.language }), signal: controller.signal,
      });
      if (!response.ok) throw new Error((await response.json().catch(() => null))?.error ?? "Could not read this reply aloud.");
      const blob = await response.blob();
      if (!controller.signal.aborted) setAudio({ message: message.id, url: URL.createObjectURL(blob) });
    } catch (error) {
      if (!controller.signal.aborted) setAudio({ message: message.id, error: error instanceof Error ? error.message : "Could not read this reply aloud." });
    }
  }

  const localizedSuggestions = suggestions[role][language === "en" || language === "hi" || language === "pa" ? language : "en"];
  return (
    <aside aria-label="Saathi assistant" className="flex h-full flex-col bg-card">
      <header className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 border-b px-3 py-2.5">
        <SaathiMark className="size-8" />
        <div className="min-w-0"><p className="truncate text-sm font-semibold leading-tight">Saathi</p>
          <span className="relative inline-flex max-w-full items-center">
            <select aria-label="Saathi language" value={language} onChange={(e) => setLanguage(e.target.value as VoiceLanguage)} disabled={recordState !== "idle"}
              className="min-h-7 max-w-full appearance-none bg-card pr-5 text-xs text-muted-foreground">
              {Object.entries(voiceLanguages).map(([code, item]) => <option key={code} value={code}>{item.label}</option>)}
            </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute right-0.5 size-3 text-muted-foreground" />
          </span>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && <button type="button" onClick={() => {
            answerRequest.current?.abort(); audioRequest.current?.abort(); setMessages([]); setAudio(null);
          }} className="rounded px-2 py-1 text-xs text-muted-foreground hover:bg-muted">{t("Clear")}</button>}
          <button type="button" aria-label="Close assistant" onClick={onClose} className="rounded p-1.5 hover:bg-muted"><X className="size-4" /></button>
        </div>
      </header>
      <Conversation className="min-h-0 flex-1">
        <ConversationContent>
          {messages.length === 0 ? <ConversationEmptyState>
            <SaathiMark className="size-10" />
            <p className="mt-3 text-sm font-semibold">{t("How can I help?")}</p>
          </ConversationEmptyState> : messages.map((message) => (
            <Message key={message.id} from={message.role}>
              <MessageContent className={`text-sm ${message.role === "user" ? "bg-primary text-primary-foreground" : ""}`}>
                {message.role === "assistant" ? <MessageResponse>{message.content}</MessageResponse> : message.content}
              </MessageContent>
              {message.role === "assistant" && !message.error && <div className="space-y-1">
                {audio?.message === message.id && audio.url
                  ? <audio controls autoPlay src={audio.url} aria-label="Spoken reply" className="h-9 max-w-full" />
                  : <button type="button" onClick={() => void play(message)} disabled={audio?.message === message.id && !audio.error}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-primary hover:bg-accent">
                    <Volume2 className="size-4" />{audio?.message === message.id && !audio.error ? "Preparing audio…" : "Read aloud"}
                  </button>}
                {audio?.message === message.id && audio.error && <p role="status" className="text-xs text-destructive">{audio.error}</p>}
              </div>}
            </Message>
          ))}
          {pending && <Shimmer className="text-sm">{t("Reading your records…")}</Shimmer>}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
      <div className="space-y-2 p-3 pt-2">
        {messages.length === 0 && <Suggestions>{localizedSuggestions.map((item) => <Suggestion key={item} suggestion={item} onClick={(value) => void send(value)} className="text-xs" />)}</Suggestions>}
        {recordError && <p role="status" className="text-xs text-destructive">{recordError}</p>}
        {recordState !== "idle" && <p role="status" className="text-xs text-muted-foreground">{recordState === "recording" ? "Listening. Pause to send your question." : recordState === "working" ? "Transcribing your question…" : "Opening microphone…"}</p>}
        <form onSubmit={(event) => { event.preventDefault(); void send(text); }} className="flex items-end gap-1 rounded-2xl bg-muted/70 p-1.5 pl-3 focus-within:bg-muted">
          <textarea rows={1} maxLength={1000} value={text} onChange={(event) => setText(event.target.value)}
            aria-label="Ask a question" placeholder={placeholder[language as keyof typeof placeholder] ?? placeholder.en}
            onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void send(text); } }}
            className="chat-input max-h-24 min-h-9 min-w-0 flex-1 resize-none border-0 bg-transparent py-2 text-sm outline-hidden" />
          <button type="button" aria-label={recordState === "recording" ? "Stop recording" : "Speak your question"} onClick={() => void toggle()}
            disabled={pending || recordState === "working" || recordState === "requesting"} className="grid size-9 shrink-0 place-items-center rounded-xl text-primary hover:bg-accent disabled:opacity-50">
            {recordState === "recording" ? <Square className="size-4 fill-current" /> : recordState === "working" ? <LoaderCircle className="size-4 animate-spin" /> : <Mic className="size-4" />}
          </button>
          {pending ? <button type="button" aria-label="Stop" onClick={() => answerRequest.current?.abort()} className="grid size-9 shrink-0 place-items-center rounded-xl bg-foreground text-background"><Square className="size-3.5 fill-current" /></button>
            : <button type="submit" aria-label="Send" disabled={text.trim().length < 2 || recordState !== "idle"} className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground disabled:opacity-40"><ArrowUp className="size-4" /></button>}
        </form>
      </div>
    </aside>
  );
}
