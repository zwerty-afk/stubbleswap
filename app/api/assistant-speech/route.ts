import { z } from "zod";
import { demoAccount } from "@/lib/demo-auth";
import { failure, ProviderError } from "@/lib/provider";
import { speak, voiceLanguage } from "@/lib/sarvam";
import { sameOrigin, session } from "@/lib/supabase";

const input = z.object({ text: z.string().trim().min(1).max(1200), language: voiceLanguage });

export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const demo = await demoAccount();
    const member = demo?.id ?? (await session()).user.id;
    const result = input.safeParse(await req.json().catch(() => null));
    if (!result.success) throw new ProviderError("Choose a short reply and a supported language.", 400);
    const audio = await speak(member, result.data.text, result.data.language);
    return new Response(new Uint8Array(audio), { headers: { "Content-Type": "audio/wav", "Cache-Control": "private, no-store" } });
  } catch (error) { return failure(error); }
}
