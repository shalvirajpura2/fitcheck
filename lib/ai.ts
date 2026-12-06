import "server-only";
import { GoogleGenAI, ApiError } from "@google/genai";
import { z } from "zod";

// the one and only place that touches GEMINI_API_KEY. every feature calls askJson().

export type AiResult<T> = { ok: true; data: T } | { ok: false; reason: "rate_limit" | "invalid" | "error"; message: string };

export const AI_FALLBACK = {
  rate_limit: "the ai is on a chai break ☕ try again in a minute",
  invalid: "the ai got a bit confused 😵‍💫 try again?",
  error: "ai is taking a breather — the rest of the app still works",
} as const;

const MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";
// tried in order when a model is overloaded (503), missing (404) or too slow
const MODELS = [...new Set([MODEL, "gemini-flash-lite-latest", "gemini-2.5-flash"])];
const TIMEOUT_MS = 15_000;
// remember overloaded models for a while so every call doesn't wait on them first
const COOLDOWN_MS = 5 * 60_000;
const downUntil = new Map<string, number>();
let client: GoogleGenAI | null = null;

type AskOptions<S extends z.ZodType> = {
  /** what the model must do. keep the user's text inside it clearly labelled as data */
  prompt: string;
  schema: S;
  system?: string;
  image?: { data: Buffer | Uint8Array; mimeType: string };
  temperature?: number;
};

export async function askJson<S extends z.ZodType>(opts: AskOptions<S>): Promise<AiResult<z.infer<S>>> {
  if (!process.env.GEMINI_API_KEY) return fail("error");
  // v1beta: the -latest model aliases and responseJsonSchema only exist there
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, apiVersion: "v1beta" });

  // gemini only needs the schema body, not the $schema dialect marker
  const { $schema: _dialect, ...jsonSchema } = z.toJSONSchema(opts.schema, { target: "draft-7" });
  void _dialect;
  let prompt = opts.prompt;
  // start at the first model that isn't cooling down (fall back to the last one)
  let m = MODELS.findIndex((x) => (downUntil.get(x) ?? 0) < Date.now());
  if (m < 0) m = MODELS.length - 1;

  for (let attempt = 0; attempt < MODELS.length + 1; attempt++) {
    const model = MODELS[m];
    try {
      const parts: { text?: string; inlineData?: { data: string; mimeType: string } }[] = [];
      if (opts.image) parts.push({ inlineData: { data: Buffer.from(opts.image.data).toString("base64"), mimeType: opts.image.mimeType } });
      parts.push({ text: prompt });

      const res = await client.models.generateContent({
        model,
        contents: [{ role: "user", parts }],
        config: {
          systemInstruction: opts.system,
          responseMimeType: "application/json",
          responseJsonSchema: jsonSchema,
          temperature: opts.temperature ?? 0.4,
          abortSignal: AbortSignal.timeout(TIMEOUT_MS),
        },
      });

      const parsed = opts.schema.safeParse(safeJson(res.text ?? ""));
      if (parsed.success) return { ok: true, data: parsed.data };
      // one retry, telling the model exactly what was wrong
      prompt = `${opts.prompt}\n\nYour previous JSON was invalid: ${z.prettifyError(parsed.error).slice(0, 500)}\nReturn corrected JSON only.`;
    } catch (e) {
      const status = e instanceof ApiError ? e.status : 0;
      const msg = e instanceof Error ? e.message : String(e);
      if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(msg)) return fail("rate_limit");
      const unavailable = status === 503 || status === 404 || status === 500 || /aborted|timeout|UNAVAILABLE/i.test(msg);
      if (unavailable) downUntil.set(model, Date.now() + COOLDOWN_MS);
      if (unavailable && m < MODELS.length - 1) {
        console.warn(`[ai] ${model} unavailable (${status || "timeout"}), trying ${MODELS[m + 1]}`);
        m++;
        continue;
      }
      console.error("[ai] gemini call failed:", status, msg.slice(0, 200));
      return fail("error");
    }
  }
  return fail("invalid");
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    return null;
  }
}

const fail = (reason: keyof typeof AI_FALLBACK) => ({ ok: false as const, reason, message: AI_FALLBACK[reason] });
