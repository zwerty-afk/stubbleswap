import { useTranslate } from "@/lib/stubbleswap/locale";
import { useEffect, useRef, useState } from "react";
import { X, ArrowUp, Square } from "lucide-react";
import { Conversation, ConversationContent, ConversationEmptyState, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion";
import { suggestions, type AppRole } from "@/lib/stubbleswap/assistant-context";
import { post } from "@/lib/stubbleswap/api";
import { SaathiMark } from "./SaathiMark";

type Msg = { id: string; role: "user" | "assistant"; content: string };
type Status = "ready" | "submitted" | "error";
export type Locale = "en" | "hi" | "pa";

const placeholder: Record<Locale, string> = { en: "Ask about your offers, lots or pickups…", hi: "अपने प्रस्ताव, लॉट या पिकअप के बारे में पूछें…", pa: "ਆਪਣੀਆਂ ਪੇਸ਼ਕਸ਼ਾਂ, ਲਾਟ ਜਾਂ ਪਿਕਅੱਪ ਬਾਰੇ ਪੁੱਛੋ…" };

export function Assistant({ role, locale, onClose }: { role: AppRole; locale: Locale; onClose: () => void }) {
  const t = useTranslate();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [status, setStatus] = useState<Status>("ready");
  const [text, setText] = useState("");
  const abort = useRef<AbortController | null>(null);


  useEffect(() => () => abort.current?.abort(), []);

  async function send(q: string) {
    const content = q.trim();
    if (content.length < 2 || status === "submitted") return;
    const history = [...messages, { id: crypto.randomUUID(), role: "user" as const, content }];
    setMessages(history); setText(""); setStatus("submitted");
    const ctrl = new AbortController(); abort.current = ctrl;
    const aid = crypto.randomUUID();
    try {
      const result = await post<{ answer: string }>("/api/workspace/assistant", { question: content, language: locale, previous: messages.slice(-4).map(({role,content}) => ({role, content: content.slice(0, 600)})) }, ctrl.signal);
      setMessages((m) => [...m, { id: aid, role: "assistant", content: result.answer }]);
      setStatus("ready");
    } catch (e) {
      if (ctrl.signal.aborted) { setStatus("ready"); return; }
      setMessages((m) => [...m.filter((x) => x.id !== aid || x.content), { id: crypto.randomUUID(), role: "assistant", content: `${e instanceof Error && e.message ? e.message : "Something went wrong."}` }]);
      setStatus("error");
    }
  }

  return (
    <aside aria-label="Saathi assistant" className="flex h-full flex-col bg-card">
      <header className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 border-b px-3 py-2.5">
        <SaathiMark className="size-8" />
        <div className="min-w-0"><p className="truncate text-sm font-semibold leading-tight">Saathi</p>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><span className="size-1.5 rounded-full bg-emerald-500" />Online</p></div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && <button onClick={() => { abort.current?.abort(); setMessages([]); }} className="rounded px-2 py-1 text-xs text-muted-foreground hover:bg-muted">{t("Clear")}</button>}
          <button aria-label="Close assistant" onClick={onClose} className="rounded p-1.5 hover:bg-muted"><X className="size-4" /></button>
        </div>
      </header>
      <Conversation className="min-h-0 flex-1">
        <ConversationContent>
          {messages.length === 0 ? (
            <ConversationEmptyState>
              <SaathiMark className="size-10" />
              <p className="mt-3 text-sm font-semibold">{t("How can I help?")}</p>
            </ConversationEmptyState>
          ) : messages.map((m) => (
            <Message key={m.id} from={m.role}>
              <MessageContent className={`text-sm ${m.role === "user" ? "bg-primary text-primary-foreground" : ""}`}>
                {m.role === "assistant" ? <MessageResponse>{m.content}</MessageResponse> : m.content}
              </MessageContent>
            </Message>
          ))}
          {status === "submitted" && <Shimmer className="text-sm">{t("Reading your records…")}</Shimmer>}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
      <div className="space-y-2 p-3 pt-2">
        {messages.length === 0 && <Suggestions>{suggestions[role][locale].map((s) => <Suggestion key={s} suggestion={s} onClick={(v) => void send(v)} className="text-xs" />)}</Suggestions>}
        <form onSubmit={(e) => { e.preventDefault(); void send(text); }} className="flex items-end gap-2 rounded-2xl bg-muted/70 p-1.5 pl-4 transition focus-within:bg-muted">
          <textarea autoFocus rows={1} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder[locale]}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(text); } }}
            className="chat-input max-h-24 min-h-9 flex-1 resize-none border-0 bg-transparent py-2 text-sm shadow-none outline-hidden ring-0 focus:outline-hidden focus:ring-0 focus-visible:outline-hidden" />
          {status === "submitted"
            ? <button type="button" aria-label="Stop" onClick={() => abort.current?.abort()} className="grid size-9 shrink-0 place-items-center rounded-xl bg-foreground text-background"><Square className="size-3.5 fill-current" /></button>
            : <button type="submit" aria-label="Send" disabled={!text.trim()} className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground transition disabled:opacity-40"><ArrowUp className="size-4" /></button>}
        </form>
      </div>
    </aside>
  );
}
