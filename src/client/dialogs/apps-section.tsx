import { useCallback, useEffect, useState } from "react";
import { formatAgo } from "../lib/time";
import { useOrg } from "../org/org-context";
import styles from "./sheet.module.css";

interface ConnectedApp {
  grantId: string;
  client: string;
  createdAt: number;
}

/** A member's MCP apps, from the Worker (the grants live in the OAuth provider's KV, not in Org). */
export async function listApps(member?: string): Promise<ConnectedApp[]> {
  const response = await fetch(`/api/apps${member ? `?member=${encodeURIComponent(member)}` : ""}`);
  const body = (await response.json()) as { apps?: ConnectedApp[]; error?: string };
  if (!response.ok) {
    throw new Error(body.error ?? "Could not list the apps.");
  }
  return body.apps ?? [];
}

export async function removeApp(grantId: string, member?: string) {
  const response = await fetch(`/api/apps/${encodeURIComponent(grantId)}${member ? `?member=${encodeURIComponent(member)}` : ""}`, {
    method: "DELETE",
  });
  if (!response.ok) {
    throw new Error(((await response.json()) as { error?: string }).error ?? "Could not remove the app.");
  }
}

/** Where each app takes the URL; menu names change often, so the steps stay general. */
const CLIENT_STEPS = [
  { name: "Claude", steps: "Settings > Connectors > Add custom connector, then paste the URL." },
  { name: "ChatGPT", steps: "Settings > Apps & Connectors > Create (developer mode), then paste the URL." },
  { name: "Cursor", steps: 'Settings > MCP > Add, with { "url": "<the URL>" }.' },
];

/**
 * Whether Access lets apps through to the MCP paths, asked the way an app
 * would: without the member's cookies. The Worker answers (200, or 404 while
 * MCP is off) when it does; otherwise Access redirects to its sign-in page.
 * Checked rather than remembered, because the Access application can be
 * deleted in the Cloudflare dashboard.
 */
async function accessLetsAppsThrough() {
  const response = await fetch("/.well-known/oauth-authorization-server", {
    cache: "no-store",
    credentials: "omit",
    redirect: "manual",
  });
  return response.type === "basic" && (response.ok || response.status === 404);
}

/** A new Access application takes a few seconds to apply everywhere. */
async function waitForAccess() {
  for (let i = 0; i < 15; i++) {
    if (await accessLetsAppsThrough().catch(() => false)) {
      return true;
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  return false;
}

/**
 * Apps need an Access bypass on the MCP paths, and only an API token can add
 * one: an admin pastes a one-time token (pre-filled link, Access permissions
 * only), the Worker adds the Access application, and the token is not kept.
 */
function AccessStep({ onReady }: { onReady: () => void }) {
  const [tokenUrl, setTokenUrl] = useState<string | null>(null);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    fetch("/api/mcp-access")
      .then((r) => r.json() as Promise<{ tokenUrl: string }>)
      .then((body) => setTokenUrl(body.tokenUrl), () => setError("Could not load the token link."));
  }, []);
  const add = async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/mcp-access", {
        body: JSON.stringify({ token }),
        headers: { "content-type": "application/json" },
        method: "POST",
      });
      const body = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok) {
        throw new Error(body.error ?? "Adding the Access step failed.");
      }
      setToken("");
      if (!(await waitForAccess())) {
        throw new Error("Access has the new application but is not using it yet. Close Settings and open this page again in a minute.");
      }
      onReady();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className={styles.field}>
      <span className={styles.label}>One step left</span>
      <span className={styles.hint}>
        Apps reach powerhouse without signing in to Cloudflare Access, so Access needs to let them through to the MCP
        paths only.{" "}
        {tokenUrl && (
          <a href={tokenUrl} rel="noopener noreferrer" target="_blank">
            Create a one-time API token
          </a>
        )}{" "}
        (click Continue to summary, then Create token, and copy it), paste it here, and powerhouse adds the Access
        application. The token is used once and not kept; delete it afterwards.
      </span>
      <input
        aria-label="API token"
        autoComplete="off"
        className={styles.input}
        onChange={(e) => setToken(e.target.value)}
        placeholder="API token"
        type="password"
        value={token}
      />
      <div className={styles.actions}>
        <button className={styles.secondary} disabled={busy || !token.trim()} onClick={() => void add()} type="button">
          {busy ? "Adding..." : "Add the Access step"}
        </button>
      </div>
      <span className={styles.hint}>
        Cloudflare's Security Insights may then list "Overprovisioned Access Policies" for /mcp. That is expected:
        powerhouse checks each app's sign-in there itself.
      </span>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Settings > MCP: members start and read their jobs from
 * Claude, ChatGPT or Cursor over MCP. Admins turn it on; each member
 * connects their apps and can remove them here.
 */
export function AppsSection() {
  const { isAdmin, saveSettings, state } = useOrg();
  const [apps, setApps] = useState<ConnectedApp[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** null while checking. */
  const [open, setOpen] = useState<boolean | null>(null);
  const on = state.settings.mcpServer;
  const url = `${location.origin}/mcp`;
  const now = Date.now();

  const load = useCallback(() => listApps().then(setApps, (e: Error) => setError(e.message)), []);
  useEffect(() => {
    if (on) {
      void load();
    }
  }, [load, on]);

  useEffect(() => {
    let current = true;
    setOpen(null);
    accessLetsAppsThrough().then(
      (result) => current && setOpen(result),
      () => current && setError("Could not check whether apps can reach powerhouse. Check your connection and open this page again."),
    );
    return () => {
      current = false;
    };
  }, [on]);

  const act = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Denied or unavailable; the URL is on screen to copy by hand.
    }
  };

  return (
    <section className={styles.section}>
      <h3 className={styles.sectionTitle}>Use powerhouse in Claude, ChatGPT or Cursor</h3>
      <p className={styles.hint}>
        powerhouse is an MCP server too: members connect their AI app to it, then start jobs and read their results from
        there, signed in as themselves. Approvals still happen here.
      </p>
      <label className={styles.check}>
        <input
          checked={on}
          disabled={!isAdmin || busy}
          onChange={(e) => void act(() => saveSettings({ mcpServer: e.target.checked }))}
          type="checkbox"
        />
        <span>
          <span className={styles.toolName}>Allow AI apps to connect</span>
          <span className={styles.hint}>
            {isAdmin ? "Turning it off stops every connected app at once." : "Only admins can turn this on or off."}
          </span>
        </span>
      </label>
      {/* Local dev has no Access in front of it, so there is nothing to close. */}
      {!on && open && isAdmin && !import.meta.env.DEV && (
        <p className={styles.hint}>
          Cloudflare Access still lets everyone through to the MCP paths, where powerhouse answers "Not found" while this
          is off. To close them too, delete the application "powerhouse apps (MCP)" in the{" "}
          <a href="https://one.dash.cloudflare.com/" rel="noopener noreferrer" target="_blank">
            Zero Trust dashboard
          </a>{" "}
          under Access controls &gt; Applications. Turning this on again walks you through adding it back.
        </p>
      )}
      {on && open === null && !error && <p className={styles.muted}>Checking whether apps can reach powerhouse...</p>}
      {on && open === false && (isAdmin ? <AccessStep onReady={() => setOpen(true)} /> : <p className={styles.hint}>An admin needs to finish one setup step before apps can connect.</p>)}
      {on && open && (
        <>
          <div className={styles.field}>
            <span className={styles.label}>Connect an app</span>
            <code className={styles.snippet}>{url}</code>
            <div className={styles.actions}>
              <button className={styles.secondary} onClick={() => void copy()} type="button">
                {copied ? "Copied" : "Copy URL"}
              </button>
            </div>
            <ul className={styles.hint}>
              {CLIENT_STEPS.map((c) => (
                <li key={c.name}>
                  <b>{c.name}:</b> {c.steps}
                </li>
              ))}
            </ul>
            <span className={styles.hint}>The app opens powerhouse to ask you to allow it. Click Allow, and you are done.</span>
          </div>
          <p className={styles.label}>Your connected apps</p>
          {!apps && !error && <p className={styles.muted}>Loading...</p>}
          {apps?.length === 0 && <p className={styles.muted}>None yet.</p>}
          <ul className={styles.checklist}>
            {apps?.map((app) => (
              <li className={styles.checkItem} data-status="on" key={app.grantId}>
                <div className={styles.checkHead}>
                  <span className={styles.checkLabel}>{app.client}</span>
                  <button
                    className={styles.secondary}
                    disabled={busy}
                    onClick={() => void act(async () => {
                      await removeApp(app.grantId);
                      await load();
                    })}
                    type="button"
                  >
                    Remove
                  </button>
                </div>
                <p className={styles.hint}>Connected {formatAgo(app.createdAt, now)}</p>
              </li>
            ))}
          </ul>
        </>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
