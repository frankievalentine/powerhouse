# Changelog

What changed in each powerhouse release. Updates follow these releases: Deploy to Cloudflare copies get a pull request from the Update powerhouse workflow, and clones update with `node setup.mjs --update`. Every release keeps working with data saved by earlier versions.

## Unreleased

## 1.2.0 (2026-12-22)

This release changes how jobs are stored, and updated data cannot be read by 1.1.2 or earlier. If something goes wrong, update to a newer release instead of rolling back.

### Added

- Settings > Status shows deployments made with Deploy to Cloudflare how to add Claude or GPT after setup.

### Fixed

- Finish setup said jobs run on open models until you add your key or credits. They fail instead, so the last screen now lists that step before "Sign in", and everything that can wait after it.
- `node setup.mjs --help` printed merge conflict markers.
- Messages about a missing or rejected AI key say where to add it in the Cloudflare dashboard, instead of asking to rerun setup, which Deploy to Cloudflare deployments cannot do.
- Directions to the model test name Settings > Status, where it is.
- The update workflow compares file contents, so an update cannot miss a changed file whose size and time match the old one.

### Changed

- Finish setup asks for Zero Trust before the first step, and shows the address you will sign in with before it finishes.
- AI Gateways that Finish setup creates no longer log prompts and results, the same as `node setup.mjs`. Existing gateways keep their setting: to turn logs off, open the gateway's Settings in the Cloudflare dashboard.
- Setup needs Node 24 or later. Node 20 is no longer supported by Node or by Wrangler, which already refused to run on it.
- The Agents SDK is updated from 0.30 to 0.38. Jobs cut off by a restart or an update resume within seconds, starting many jobs at once no longer stalls them, and connections refuse more private network addresses.
- Job traces need a new setting to reach the dashboard's Agents view: `"otlp": { "binding": "OTLP" }` in `wrangler.local.jsonc`. Without it, they are no longer recorded. Messages and tool results are still left out unless `TRACE_PAYLOADS` is `"on"`.

## 1.1.2 (2026-12-22)

### Added

- Claude Opus 5.6, Claude Sonnet 5.6 and GPT-6.2 Sol, for the org default or a role. The automatic choice is still Claude Opus 5.5, then GPT-6 Sol. Claude Opus 5.6 needs 30-day data retention, so it does not work for Anthropic accounts with zero data retention.

### Fixed

- With the job window open, the answer after an approval showed twice until you reloaded.
- `bun run dev` failed on a clean install ("Could not resolve just-bash").

### Changed

- Dependencies are updated, including the Anthropic and OpenAI providers, which now know the new models.

## 1.1.1 (2026-12-21)

### Fixed

- Jobs on Kimi K2.7 Code, Kimi K2.6 or GLM 5.3 Flash failed: Cloudflare shut those models off on November 20, 2026. They are gone from the model lists. Settings and roles that named one use the automatic choice or the org's default, and a follow-up on an older job runs on the new default open model.
- After creating the GitHub App, GitHub sends you back to Settings > MCP with the next steps (choose repositories, sign in) instead of a plain page, and messages name Settings > MCP instead of the old Settings > Connections.
- Pages powerhouse shows outside the app (the MCP Allow page, GitHub errors) use the app's look; an app name with special characters no longer shows escaped twice.

### Changed

- The default open model, used when neither Claude nor GPT is set up, is now DeepSeek V4.1 Flash. Like Kimi before it, it needs Workers Paid.
- The backup router, which picks the role when Clef-Flash is unavailable, is now a Cloudflare decision model: Clef (the default) or Clef-Omni, in Settings > Jobs. It used to be a chat model (Kimi by default), which took 20 seconds or more and needed Workers Paid. A backup router saved by an earlier version reads as Clef. Each routing call now gives up after 10 seconds, so a stalled call no longer leaves a job picking a role.
- Setup no longer opens the MCP paths in Cloudflare Access. Turning on Settings > MCP does, with a one-time token, so deployments that do not use MCP no longer get Cloudflare's "Overprovisioned Access Policies" finding. If yours has it and MCP is off, delete the Access application "powerhouse apps (MCP)". Settings > MCP now checks whether apps can get through, and offers the step again if the application is gone.
- Finish setup and the README say to turn off preview builds for the Worker, so update pull requests no longer show a failed `wrangler preview` build.
- Dependencies are updated, which fixes known security issues in Hono, the MCP SDK and the development tools.

## 1.1.0 (2026-10-22)

### Added

- Team memory: notes every job can look up (decisions, contacts, product facts, preferences). Jobs search them and start with the ones that match; when you tell a job something worth keeping, it proposes a note, and an admin approves, edits or rejects it in Settings > Organization > Team memory. The header shows how many wait for review.
- Concise answers, on by default (Settings > Jobs): answers lead with the result in a few short lines. Adapted from the MIT-licensed i-have-adhd output style.
- Documents show as cards in the job window: rendered, with Open (a wide reader), Copy and Download .md. Code blocks get a header with Copy, long answers collapse, and tables render.
- Long jobs summarize their older steps instead of running out of context, with the cost counted in the job. The transcript marks where.
- Scheduled runs know what the schedule's last run reported, so a digest can say what is new.
- Voice, off until an admin turns it on in Settings > Jobs: a microphone in the composer (the Agents SDK's voice input, Deepgram Nova 3 on Workers AI) shows your words as you speak and puts them in the box to edit, and finished answers can be read aloud (Deepgram Aura 1). Billed per use; on Workers Free it shares the free daily Workers AI units with routing.
- Attach files to a job: PDFs, Word and Excel documents, CSVs and text files, up to 5 of 5 MB each, from the composer's paperclip or by dropping them. They become text through Workers AI Markdown Conversion; only the text is kept, and it is deleted with the job's history.
- MCP server: members start jobs and read their results from Claude, ChatGPT or Cursor at `https://<your powerhouse>/mcp`, after allowing the app in powerhouse. Off until an admin turns it on in Settings; setup adds the Access bypass it needs. Deployments set up before it add it once: rerun setup, or, for Deploy to Cloudflare copies, paste a one-time token in Settings > MCP. Jobs show which app started them, members remove their apps in Settings, and admins can disconnect a member's apps.
- Per-member budgets: jobs tell the AI Gateway who started them (`member`), plus the role and run, so a spend limit split by `member` gives each member their own budget. A member who reaches theirs gets a clear message, and it no longer marks the model as needing attention for everyone.
- GitHub connection: Settings > MCP creates a private GitHub App for your org in one click (GitHub's manifest flow), limited to the repositories you choose and to contents, issues and pull requests. Other servers without automatic registration take an OAuth app's client ID and secret.

### Fixed

- A role's suggestion on the home page goes to that role instead of through routing.
- After a deploy or restart, a job that was being routed is routed again, an approved email or connection write is never repeated, and the job says it resumed.
- Deployed copies: Create the GitHub App did nothing and left the Connect buttons disabled, because the page's security policy blocked the form to GitHub. Read aloud and the voice microphone would have been blocked the same way.

### Changed

- Settings opens to a list of pages (Organization, Jobs, Safety, MCP, Members, Status), each saving on its own, with the theme switch on the list. Team memory sits under the company profile; the job model, routing and history are under Jobs; tools and notifications are under Status; using powerhouse from Claude, ChatGPT or Cursor and the servers it connects to are under MCP.
- The org's time zone is set from the first admin's browser instead of staying unset.
- The Worker is about 300 KB smaller (gzipped) than it would otherwise be, despite the new features, by leaving out an unused shell library.
- Built on Agents SDK 0.30 and Think 0.21: a job turn that keeps hitting the memory limit stops after five attempts instead of retrying forever.

## 1.0.1 (2026-10-22)

### Added

- Remove powerhouse: `node setup.mjs --remove`, and a guide in the README for removing it by hand.
- Finish setup asks for your GitHub repository and links straight to adding the update workflow and to the setting that lets it open pull requests. Settings > Organization keeps the repository.

### Fixed

- Updates for Deploy to Cloudflare copies: the copy does not receive workflow files, so copies now add a short workflow that calls powerhouse's own update workflow.

### Changed

- The README lays out Finish setup's steps, and Finish setup ends with a short checklist of what is left, each with its own button.

## 1.0.0 (2026-10-22)

### Added

- Finish setup: a deployment made with Deploy to Cloudflare sets itself up in the browser (Cloudflare Access, who can sign in, AI models, tools).
- Updates: the Update powerhouse workflow for Deploy to Cloudflare copies, `node setup.mjs --update` for clones, and Settings > Status says when a newer release is out.
- First-run suggestions for every role, which adapt to the tools that are on and to your website.
- A Website setting; jobs know it.
- Settings > Tools explains how to turn on each tool that is off; the "... is off" line opens it.
- Admins and members, dark theme, the orb favicon and notification icon.

## 0.1.0

The first version deployed with `node setup.mjs`.
