# Fork notes A: fresh-clone SITE source

## Pick
Committed URL-only `.env.production` holding the canonical production URL, written by setup from the handoff `site_url` in place of the gitignored `.env` SITE line; process SITE and CF_PAGES_URL keep precedence (pattern-site-url.cjs:2). Reason: one committed source reaches every build that lacks a variable: clones, agent checks, machine moves and, per the finding below, static Workers preview builds. Cost: a domain change edits one committed file; the halt stays for repos without the file.

## Rejected
- Keep halt + better message: changes `pattern-site-url.cjs` text, so every downstream byte-equal copy goes stale (Check 27); leaves preview builds halting.
- `.env.development` fallback: localhost canonicals in production output (all slots).
- Trigger variable on the preview trigger only: fixes previews, not clones.

## Evidence
- better-than-training · dev-cf-workers-deploy/scripts/deploy-core.ts:3245 sets SITE only on the production trigger; :3246-3257 creates the static preview trigger ("Deploy preview branches", `wrangler versions upload`) with no `setTriggerBuildEnvironment` call; `CF_PAGES_URL` is a Pages variable, not Workers Builds. So static preview branch builds likely have no SITE and halt (masked today). Not proven on a live build. 2026-10-27.
- better-than-training · Vite loadEnv (node.js:6053-6091 in Stopsol's vite 8.3.2): production mode reads `.env`, `.env.local`, `.env.production`, `.env.production.local`; mode files override generic; process env overrides files (B map E7).
- better-than-training · kit/README.md:220,237,243 documents CF_PAGES_URL for previews, which applies to Pages only.

## Pitfalls
- Secrets in a committed env file: a check that rejects any key other than SITE in `.env.production` (C's P5).
- Two authorities (`.env` and `.env.production`): setup stops writing SITE to `.env` (B).
- Preview builds using the canonical URL: non-canonical hosts already get `X-Robots-Tag: noindex` (kit/README.md:365 for EmDash; check the static path).
- Existing sites lack the file: the migrator from forks/existing-site-upgrade.md can add it from a known URL source, or the halt stays until added.

## Question the fork does not ask
- Is a live probe of one static site's preview build needed before handoff to confirm the preview finding? It is a read of build logs on an existing Cloudflare account.
