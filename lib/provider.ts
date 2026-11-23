export class ProviderError extends Error {
  constructor(message: string, public status = 503) { super(message); }
}
export function credential(name: string) {
  const value = process.env[name]?.trim();
  if (!value || /(?:^your-|\.\.\.|<[^>]+>)/i.test(value)) throw new ProviderError("This live provider needs active credentials.");
  return value;
}
export async function upstream(url: string | URL, init?: RequestInit & { next?: { revalidate: number } }) {
  try {
    const response = await fetch(url, { ...init, signal: AbortSignal.timeout(9500) });
    if (!response.ok) throw new ProviderError("The live provider did not return data.", 502);
    return response;
  } catch (error) {
    if (error instanceof ProviderError) throw error;
    throw new ProviderError("The live provider could not be reached. Try again shortly.", 502);
  }
}
export function failure(error: unknown) {
  if (error instanceof ProviderError) return Response.json({error: error.message}, {status:error.status});
  return Response.json({error:"This request could not be completed."}, {status:500});
}
