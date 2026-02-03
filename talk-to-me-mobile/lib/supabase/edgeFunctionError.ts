import type { FunctionsHttpError } from "@supabase/supabase-js";

/**
 * Extracts a user-friendly error message from an Edge Function error.
 * When the function returns 4xx/5xx with a JSON body like { error: "..." }, the client
 * only surfaces "Edge function returned a non-2xx status code". This helper reads the
 * response body to show the actual message (e.g. "Server configuration error" for missing Twilio).
 */
export async function getEdgeFunctionErrorMessage(
  error: unknown,
  fallback: string
): Promise<string> {
  if (error instanceof Error && "context" in error) {
    const ctx = (error as FunctionsHttpError).context;
    if (ctx && typeof (ctx as { text?: () => Promise<string> }).text === "function") {
      try {
        const text = await (ctx as { text: () => Promise<string> }).text();
        const body = text ? JSON.parse(text) : null;
        if (body?.error && typeof body.error === "string") {
          return body.error;
        }
      } catch {
        // use fallback
      }
    }
  }
  return error instanceof Error ? error.message : fallback;
}
