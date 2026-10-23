/**
 * The few pages the Worker renders itself (the MCP consent page, GitHub App
 * errors), in the app's look: its font, colors and a card, in light or dark.
 * `title` is escaped here; `body` is HTML the caller has already escaped.
 */
export function pageHtml(title: string, body: string) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400..700&display=swap">
<style>
:root{color-scheme:light dark;--bg:light-dark(#f4f1ec,#171513);--surface:light-dark(#fbfaf7,#221f1c);--fg:light-dark(#1e1c1a,#ece7e0);--muted:light-dark(#807a72,#9d968c);--line:light-dark(rgb(30 28 26/.1),rgb(236 231 224/.1));--accent:light-dark(#5b54e8,#8f89ff)}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px 16px;font:15px/1.6 "Hanken Grotesk",system-ui,sans-serif;color:var(--fg);background:var(--bg)}
main{width:100%;max-width:480px}
.mark{display:block;margin-bottom:14px;font-size:14px;font-weight:600;color:var(--muted)}
.card{padding:24px;background:var(--surface);border:1px solid var(--line);border-radius:18px}
h1{margin:0 0 10px;font-size:20px;font-weight:600;letter-spacing:-.01em}
p{margin:0 0 12px}
ul{margin:0 0 12px;padding-left:20px}
.muted{color:var(--muted);font-size:13px}
a{color:var(--accent)}
.actions{display:flex;gap:8px;margin-top:18px}
button,.button{display:inline-flex;align-items:center;padding:8px 16px;font:inherit;font-size:14px;font-weight:500;color:var(--fg);text-decoration:none;cursor:pointer;background:none;border:1px solid var(--line);border-radius:999px}
button[value=approve],.button.primary{color:var(--surface);background:var(--fg);border-color:transparent}
</style>
<main><span class="mark">powerhouse</span><div class="card"><h1>${escapeHtml(title)}</h1>${body}</div></main></html>`;
}

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}
