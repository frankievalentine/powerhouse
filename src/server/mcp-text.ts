import type { ConsentDescription } from "@cloudflare/workers-oauth-provider";
import type { RunSummary } from "../shared";
import { escapeHtml as escape, pageHtml } from "./page";

export { escape, pageHtml };

// The parts of the MCP server (mcp.ts) that need no Workers runtime, so
// they can be tested: which paths are MCP paths, how a run reads to an app,
// and the consent page's HTML.

const PUBLIC_PREFIXES = ["/mcp/", "/oauth/", "/.well-known/oauth-"];

/** Paths the OAuth provider answers (the consent page among them). */
export function isMcpPath(pathname: string) {
  return pathname === "/authorize" || isPublicMcpPath(pathname);
}

/** The paths MCP clients call without an Access session. */
export function isPublicMcpPath(pathname: string) {
  return pathname === "/mcp" || PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

/** A run as an app reads it: where it stands, what it said, and where to see it. */
export function describeRun(run: RunSummary, roleName: string | null, origin: string) {
  const link = `${origin}/?run=${encodeURIComponent(run.runId)}`;
  const role = roleName ?? (run.phase === "routing" ? "being routed" : "a role");
  const lines = [`Job ${run.runId} (${role}): ${RUN_PHASE_TEXT[run.phase] ?? run.phase}.`];
  if (run.phase === "awaiting_approval") {
    lines.push(`It is waiting for an approval, which only happens in powerhouse: ${link}`);
  } else if (run.activity && (run.phase === "running" || run.phase === "routing")) {
    lines.push(`Now: ${run.activity}`);
  }
  if (run.error) {
    lines.push(`Error: ${run.error}`);
  }
  if (run.summary) {
    lines.push(`Answer:\n${run.summary}`);
  }
  lines.push(`Open it in powerhouse: ${link}`);
  return lines.join("\n");
}

export const RUN_PHASE_TEXT: Record<string, string> = {
  aborted: "stopped",
  awaiting_approval: "waiting for approval",
  completed: "done",
  error: "failed",
  interrupted: "interrupted",
  routing: "picking a role",
  running: "working",
};

export function consentPage(details: ConsentDescription, handle: string, email: string) {
  const name = escape(details.clientName);
  const origin = details.clientDomain
    ? `Published by <b>${escape(details.clientDomain)}</b>.`
    : "This app named itself; powerhouse cannot verify the name.";
  return pageHtml(
    `Allow ${details.clientName} to use powerhouse?`,
    `<p>${origin} Access goes to <b>${escape(details.redirectHost)}</b>.</p>
     ${details.redirectIsLoopback ? "<p><b>This sends access to an app on your computer.</b> Continue only if you just started connecting from it.</p>" : ""}
     <p>As <b>${escape(email)}</b>, ${name} will be able to:</p>
     <ul><li>see the team's roles</li><li>start jobs as you</li><li>read the jobs you started</li></ul>
     <p>Approvals (emails, writes to connected accounts) still happen only in powerhouse. You can remove this app any time in Settings > MCP.</p>
     <form method="post">
       <input type="hidden" name="handle" value="${escape(handle)}">
       <div class="actions"><button name="decision" value="approve" type="submit">Allow</button><button name="decision" value="deny" type="submit">Deny</button></div>
     </form>`,
  );
}
