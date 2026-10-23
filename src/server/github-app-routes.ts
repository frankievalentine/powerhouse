import { getAgentByName } from "agents";
import { Hono } from "hono";
import type { AuthVariables } from "./auth";
import { safeError } from "./log";
import { escapeHtml, pageHtml } from "./page";

/**
 * Where GitHub sends the admin after creating the org's GitHub App from the
 * manifest (Settings > MCP > GitHub). Mounted under /api, so Access has
 * already checked who this is; Org checks that this admin started it. On
 * success the admin lands back in Settings > MCP, where GitHub's row offers
 * Choose repositories and Sign in.
 */
export const githubAppRoutes = new Hono<{ Bindings: Env; Variables: AuthVariables }>();

githubAppRoutes.get("/created", async (c) => {
  const code = c.req.query("code") ?? "";
  const state = c.req.query("state") ?? "";
  const origin = new URL(c.req.url).origin;
  try {
    const org = await getAgentByName(c.env.Org, c.get("orgId"));
    await org.finishGitHubApp(code, state, c.get("email"), origin);
    return Response.redirect(`${origin}/?settings=mcp&github=created`, 302);
  } catch (error) {
    console.warn("Finishing the GitHub App failed", safeError(error));
    const message = error instanceof Error ? error.message : String(error);
    return new Response(
      pageHtml(
        "GitHub was not connected",
        `<p>${escapeHtml(message)}</p><div class="actions"><a class="button primary" href="/?settings=mcp">Back to powerhouse</a></div>`,
      ),
      { headers: { "content-type": "text/html; charset=utf-8", "referrer-policy": "no-referrer" }, status: 400 },
    );
  }
});
