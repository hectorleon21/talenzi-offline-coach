import { getGenerativeModel, InferenceMode, InferenceSource, type GenerativeModel } from "firebase/ai";
import { getAiInstance } from "../firebase";
import { SYSTEM } from "./prompts";

export type JsonSchema = Record<string, unknown>;

// The hybrid router: every AI task goes through decide(), which picks the Firebase AI Logic
// inference mode, and the response says where it actually ran (inferenceSource).

export type Task = "exercises" | "grade" | "explain" | "lesson";
export type NanoStatus = "available" | "downloadable" | "downloading" | "unavailable" | "unsupported" | "checking";

export interface RouterContext {
  online: boolean;
  nano: NanoStatus;
  /** Private mode: nothing leaves the computer (ONLY_ON_DEVICE) */
  privateMode: boolean;
}

export type Reason = "private" | "offline" | "too_long" | "no_nano" | "big_task" | "practice";
export type Refusal = "private_too_long" | "offline_no_nano" | "offline_too_long" | "no_config";

export interface Decision {
  mode: InferenceMode;
  reason: Reason;
}

export interface RunResult<T> {
  data: T;
  source: InferenceSource;
  decision: Decision;
  ms: number;
  tokens: number;
  /** A PREFER_* mode ended up on the other side */
  fellBack: boolean;
}

export class RouterError extends Error {
  constructor(public refusal: Refusal, public tokens: number) {
    super(refusal);
  }
}

/** Gemini Nano in Chrome takes up to 9,216 tokens per request, the answer included. */
export const DEVICE_TOKEN_LIMIT = 9216;
const DEVICE_PROMPT_BUDGET = 7000;
const CLOUD_MODEL = "gemini-3.5-flash-lite";
const LANGUAGES = [{ type: "text" as const, languages: ["es"] }];

/** A rough count for Spanish text: about 4 characters per token. */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

export function decide(task: Task, tokens: number, ctx: RouterContext): Decision | Refusal {
  const fitsDevice = tokens <= DEVICE_PROMPT_BUDGET;
  if (ctx.privateMode) return fitsDevice ? { mode: InferenceMode.ONLY_ON_DEVICE, reason: "private" } : "private_too_long";
  if (!ctx.online) {
    if (ctx.nano !== "available") return "offline_no_nano";
    return fitsDevice ? { mode: InferenceMode.ONLY_ON_DEVICE, reason: "offline" } : "offline_too_long";
  }
  if (!fitsDevice) return { mode: InferenceMode.ONLY_IN_CLOUD, reason: "too_long" };
  if (ctx.nano !== "available") return { mode: InferenceMode.ONLY_IN_CLOUD, reason: "no_nano" };
  // Writing a whole lesson or a deeper explanation: the bigger cloud model first, Nano as fallback
  if (task === "lesson" || task === "explain") return { mode: InferenceMode.PREFER_IN_CLOUD, reason: "big_task" };
  // Practice (exercises and grading): on the computer, free and private; the cloud as fallback
  return { mode: InferenceMode.PREFER_ON_DEVICE, reason: "practice" };
}

function hybridModel(mode: InferenceMode, schema?: JsonSchema): GenerativeModel {
  const ai = getAiInstance();
  if (!ai) throw new RouterError("no_config", 0);
  return getGenerativeModel(ai, {
    mode,
    onDeviceParams: {
      createOptions: {
        expectedInputs: LANGUAGES,
        expectedOutputs: LANGUAGES,
        initialPrompts: [{ role: "system", content: [{ type: "text", value: SYSTEM }] }],
      },
      ...(schema ? { promptOptions: { responseConstraint: schema } } : {}),
    },
    inCloudParams: {
      model: CLOUD_MODEL,
      systemInstruction: SYSTEM,
      generationConfig: schema
        ? { responseMimeType: "application/json", responseJsonSchema: schema, temperature: 0.4 }
        : { temperature: 0.6 },
    },
  });
}

function parseJson<T>(text: string): T {
  const clean = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  return JSON.parse(clean) as T;
}

export async function run<T>(task: Task, prompt: string, ctx: RouterContext, schema?: JsonSchema): Promise<RunResult<T>> {
  const tokens = estimateTokens(SYSTEM + prompt);
  const decision = decide(task, tokens, ctx);
  if (typeof decision === "string") throw new RouterError(decision, tokens);
  const started = performance.now();
  const result = await hybridModel(decision.mode, schema).generateContent(prompt);
  const ms = Math.round(performance.now() - started);
  const source =
    result.response.inferenceSource ??
    (decision.mode === InferenceMode.ONLY_IN_CLOUD || decision.mode === InferenceMode.PREFER_IN_CLOUD
      ? InferenceSource.IN_CLOUD
      : InferenceSource.ON_DEVICE);
  const fellBack =
    (decision.mode === InferenceMode.PREFER_ON_DEVICE && source === InferenceSource.IN_CLOUD) ||
    (decision.mode === InferenceMode.PREFER_IN_CLOUD && source === InferenceSource.ON_DEVICE);
  const text = result.response.text();
  if (!schema) return { data: text as T, source, decision, ms, tokens, fellBack };
  try {
    return { data: parseJson<T>(text), source, decision, ms, tokens, fellBack };
  } catch (error) {
    // A small model can break the JSON now and then: one retry in the cloud, when the cloud is allowed
    const cloudAllowed = source === InferenceSource.ON_DEVICE && decision.mode === InferenceMode.PREFER_ON_DEVICE;
    if (!cloudAllowed) throw error;
    const retry = await hybridModel(InferenceMode.ONLY_IN_CLOUD, schema).generateContent(prompt);
    return {
      data: parseJson<T>(retry.response.text()),
      source: InferenceSource.IN_CLOUD,
      decision,
      ms: Math.round(performance.now() - started),
      tokens,
      fellBack: true,
    };
  }
}

/** What Chrome says about Gemini Nano for Spanish text, without downloading anything. */
export async function nanoAvailability(): Promise<NanoStatus> {
  const lm = (globalThis as { LanguageModel?: { availability(o?: object): Promise<string> } }).LanguageModel;
  if (!lm) return "unsupported";
  try {
    const status = await lm.availability({ expectedInputs: LANGUAGES, expectedOutputs: LANGUAGES });
    return (["available", "downloadable", "downloading", "unavailable"].includes(status) ? status : "unavailable") as NanoStatus;
  } catch {
    return "unavailable";
  }
}

/** Downloads (if needed) and loads Gemini Nano. Must run after a click: Chrome asks for a user gesture. */
export async function prepareNano(onProgress: (fraction: number) => void): Promise<void> {
  await hybridModel(InferenceMode.PREFER_ON_DEVICE).initializeDeviceModel(onProgress);
}
