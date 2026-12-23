import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";
import { modelInfo } from "../shared";
import { createAI } from "agents/models/ai-sdk";

/**
 * Keys a job's gateway requests carry, at most five (the gateway ignores the
 * rest). An admin can split a spend limit by `member` for a budget per
 * member, or by `role`.
 */
export type GatewayMetadata = {
  member?: string;
  role?: string;
  run?: string;
};

/**
 * The AI Gateway refused a request because a spend limit was reached: the
 * team's, or one split per member. Not a setup problem, so it is not shown
 * as the model needing attention for everyone.
 */
export function isSpendLimit(error: unknown) {
  const e = error as { status?: number; statusCode?: number; code?: string; message?: string; responseBody?: string };
  const status = e?.status ?? e?.statusCode;
  return (status === 429 || e?.code === "rate-limit") && /spend|budget/i.test(`${e?.message ?? ""} ${e?.responseBody ?? ""}`);
}

export const SPEND_LIMIT_REACHED =
  "An AI Gateway spend limit was reached: your own, if an admin gave each member a budget, or the team's. Jobs on this model can continue when the limit's window resets; an admin can raise it in the Cloudflare dashboard under AI > AI Gateway > Settings > Spend limits.";

/**
 * A vendor model (Claude, GPT) routed through the deployment's AI Gateway
 * over the AI binding. Requests keep the vendor's native format, so
 * streaming, tool calls, approvals and thinking go through the vendor's own
 * AI SDK provider. No key is held here: the gateway uses the key stored on
 * it for that vendor, or Unified Billing credits ("cloudflare" is a
 * placeholder the gateway strips).
 */
export function gatewayModel(env: Env, id: string, metadata?: GatewayMetadata) {
  const info = modelInfo(id);
  if (!(info && info.provider !== "workers-ai" && env.AI_GATEWAY_ID)) {
    throw new Error(`${id} needs the AI Gateway, which this deployment has not set up. Settings > Status shows how.`);
  }
  const ai = createAI({ binding: env.AI, id: env.AI_GATEWAY_ID, ...(metadata ? { metadata } : {}) });
  const vendorId = id.slice(id.indexOf("/") + 1);
  return info.provider === "anthropic"
    ? ai(createAnthropic({ apiKey: "cloudflare" })(vendorId))
    : ai(createOpenAI({ apiKey: "cloudflare" })(vendorId));
}

/**
 * Per-turn provider options for a model. Claude Opus 5.5 and the 5.6 models
 * default to medium effort; multi-step tool work does better at high.
 */
export function providerOptionsFor(id: string): Record<string, Record<string, string>> | undefined {
  return modelInfo(id)?.provider === "anthropic" ? { anthropic: { effort: "high" } } : undefined;
}

/** The cheapest model per vendor, for Settings' connection test. */
export const TEST_MODELS = { anthropic: "anthropic/claude-haiku-5-5", openai: "openai/gpt-6-luna" } as const;

/**
 * A failure someone can fix in setup or the dashboard, in plain words, or
 * null for other errors (a bad request, an outage), which are not about
 * setup. Gateway errors carry `status` and `code`; errors the vendor itself
 * returned come through its AI SDK provider with `statusCode`.
 */
export function modelSetupFailure(error: unknown, vendor: string): string | null {
  const e = error as { status?: number; statusCode?: number; code?: string; message?: string; responseBody?: string };
  const status = e?.status ?? e?.statusCode;
  const text = `${e?.message ?? ""} ${e?.responseBody ?? ""}`;
  if (status === 402 || /insufficient (balance|credit)|out of credits/i.test(text)) {
    return "Out of AI Gateway credits. Top them up in the Cloudflare dashboard under AI > AI Gateway > Credits.";
  }
  if (/\b2049\b/.test(text)) {
    return "The AI Gateway needs authentication turned on to use credits. Turn on Authenticated Gateway in the Cloudflare dashboard under AI > AI Gateway > your gateway > Settings.";
  }
  if (status === 401 || status === 403 || e?.code === "auth") {
    return `The ${vendor === "openai" ? "OpenAI" : "Anthropic"} key on the AI Gateway is missing or was rejected. An admin can add a working one in the Cloudflare dashboard under AI > AI Gateway > your gateway > Provider Keys, then send the job again.`;
  }
  // The gateway's own spend limits answer 429 as well; budgets are set there.
  if (isSpendLimit(error)) {
    return "The AI Gateway's spend limit was reached. Jobs on this model resume when its window resets, or raise the limit in the Cloudflare dashboard under AI > AI Gateway > Settings > Spend limits.";
  }
  if (status === 429 || e?.code === "rate-limit") {
    return `Rate limited by ${vendor} or the AI Gateway. Jobs retry on their own; if this keeps happening, check your plan's limits.`;
  }
  return null;
}
