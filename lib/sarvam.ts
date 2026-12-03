import { z } from "zod";
import { credential, ProviderError } from "./provider";
import { languageCode, voiceLanguages, type VoiceLanguage } from "./sarvam-languages";

export const voiceLanguage = z.enum(Object.keys(voiceLanguages) as [VoiceLanguage, ...VoiceLanguage[]]);
export const audioTypes = /^audio\/(webm|mp4|ogg|wav|mpeg|x-wav|aac)(;|$)/i;
const usage = new Map<string, { count: number; until: number }>();
const models = {
  "deepseekv4.1-flash-1017": { version: "v2", effort: "none" },
  "sarvam-105b-conversations": { version: "v1", effort: null },
  "gemma4": { version: "v2", effort: "none" },
  "kimi-k3.1-pro": { version: "v2", effort: "low" },
} as const;

export function limitSarvam(member: string, operation: "chat" | "speak" | "record") {
  const now = Date.now();
  for (const [id, value] of usage) if (value.until <= now) usage.delete(id);
  const counts = [[operation + ":" + member, 10], [operation + ":all", 50]] as const;
  for (const [id, max] of counts) if ((usage.get(id)?.count ?? 0) >= max) throw new ProviderError("Please wait a minute before using Saathi again.", 429);
  for (const [id] of counts) {
    const entry = usage.get(id) ?? { count: 0, until: now + 60000 };
    entry.count++;
    usage.set(id, entry);
  }
}

async function sarvam(path: string, body: FormData | Record<string, unknown>) {
  const key = credential("SARVAM_API_KEY");
  const multipart = body instanceof FormData;
  let response: Response;
  try {
    response = await fetch("https://api.sarvam.ai" + path, {
      method: "POST", headers: { "api-subscription-key": key, ...(multipart ? {} : { "Content-Type": "application/json" }) },
      body: multipart ? body : JSON.stringify(body), signal: AbortSignal.timeout(20000),
    });
  } catch { throw new ProviderError("Sarvam could not be reached. Try again in a moment.", 502); }
  if (response.status === 402) throw new ProviderError("Sarvam credits are exhausted.", 503);
  if (response.status === 429) throw new ProviderError("Sarvam is busy. Try again shortly.", 429);
  if (!response.ok) throw new ProviderError("Sarvam could not complete this request.", response.status === 401 || response.status === 403 ? 503 : 502);
  return response.json();
}

export async function sarvamAnswer(member: string, input: unknown, instructions: string, json = false) {
  limitSarvam(member, "chat");
  const preferred = process.env.SARVAM_CHAT_MODEL?.trim();
  const model = preferred && Object.hasOwn(models, preferred) ? preferred as keyof typeof models : "deepseekv4.1-flash-1017";
  const config = models[model];
  const result = await sarvam("/" + config.version + "/chat/completions", {
    model, temperature: 0.2, max_tokens: 650, reasoning_effort: config.effort,
    messages: [{ role: "system", content: instructions }, { role: "user", content: JSON.stringify(input) }],
    ...(json ? { response_format: { type: "json_object" } } : {}),
  });
  const parsed = z.object({ choices: z.array(z.object({ message: z.object({ content: z.string().trim().min(1) }) })).min(1) }).safeParse(result);
  if (!parsed.success) throw new ProviderError("Saathi returned no answer. Try a shorter question.", 502);
  return parsed.data.choices[0].message.content;
}

export async function transcribe(member: string, audio: File, language: VoiceLanguage, translate = false) {
  limitSarvam(member, "record");
  const body = new FormData();
  const contentType = audio.type.split(";")[0];
  body.set("file", contentType === audio.type ? audio : new File([audio], audio.name, { type: contentType }));
  body.set("model", "saaras:v4");
  body.set("mode", translate ? "translate" : "transcribe");
  body.set("language_code", languageCode(language));
  const result = z.object({ transcript: z.string().trim().min(1).max(6000) }).safeParse(await sarvam("/speech-to-text", body));
  if (!result.success) throw new ProviderError("No usable speech was detected.", 422);
  return result.data.transcript;
}

export async function speak(member: string, text: string, language: VoiceLanguage) {
  limitSarvam(member, "speak");
  const plain = text.replace(/https?:\/\/\S+/g, "").replace(/[*#`_]/g, "").trim();
  if (!plain) throw new ProviderError("Enter a reply to read aloud.", 400);
  const result = z.object({ audios: z.array(z.string().min(1)).min(1) }).safeParse(await sarvam("/text-to-speech", {
    model: "bulbul:v3", speaker: "shubh", text: plain, target_language_code: languageCode(language), output_audio_codec: "wav",
  }));
  if (!result.success) throw new ProviderError("Sarvam returned no audio.", 502);
  return Buffer.from(result.data.audios[0], "base64");
}
