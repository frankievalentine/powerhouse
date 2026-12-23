import * as ai from "ai";
import { type OTLPTracing, otlpTracing } from "agents/observability";
import { wrapAISDK } from "agents/observability/ai";

/** Shared agent names keep the dashboard to one row per kind of work. */
export const TRACE_NAMES = { job: "powerhouse-job" } as const;

/**
 * Traces for the dashboard's Agents view, sent through the optional `otlp`
 * binding in wrangler.local.jsonc; undefined without it. The SDK records
 * content unless told not to, so everything is off by default: message and
 * tool payloads can contain personal data and are stored only with
 * TRACE_PAYLOADS=on, and system instructions (the company profile and team
 * memory) and error text never are.
 */
let shared: OTLPTracing | undefined;

export function tracingFor(env: Env) {
  if (!env.OTLP) {
    return undefined;
  }
  const payloads = env.TRACE_PAYLOADS === "on";
  // One instance for the isolate, so jobs and summaries share its queue.
  shared ??= otlpTracing({ agentName: TRACE_NAMES.job, content: false, exporter: env.OTLP, messages: payloads, toolCalls: payloads });
  return shared;
}

/** The AI SDK, traced when tracing is on. */
export function tracedAI(env: Env): typeof ai {
  const tracing = tracingFor(env);
  return tracing ? wrapAISDK(ai, { tracing }) : ai;
}
