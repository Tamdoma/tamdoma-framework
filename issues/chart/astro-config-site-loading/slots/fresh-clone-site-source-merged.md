# Merged notes: fresh-clone SITE source

## Options
- Committed URL-only `.env.production` (`SITE=<canonical URL>`), written by setup in place of the gitignored `.env` SITE line; process SITE and CF_PAGES_URL keep precedence; halt stays when no source exists; helper bytes unchanged. (A,B) Reason: one committed source reaches clones, agent checks, machine moves and static Workers preview builds. Cost: domain change edits one committed file; existing sites need an approved canonical value (never the migrator's injected localhost). (A,B)
- Keep halt, make the message name the remedy. (C) Reason: SITE is production identity; with no source there is no correct value. Cost: every clone and agent run must supply SITE; previews keep halting; a message change in `pattern-site-url.cjs` re-stales every byte-equal copy (A,B,C), unless the remedy text lives in the template's catch/rethrow (C Q-b).
- `.env.development` fallback: rejected (A,B,C), ships localhost canonicals.
- Fix only the preview trigger: rejected as a full answer (A,B); C names it as a separate deploy choice.
- Derive from git remote / package metadata / existing committed authority: rejected, none records the domain (C).

## Evidence
- Static Workers preview trigger gets no SITE: deploy-core.ts:3245 sets SITE on production only; :3246 creates the preview trigger with the same build command and no variable call; Workers Builds default variables include neither SITE nor CF_PAGES_URL (developers.cloudflare.com/workers/ci-cd/builds/configuration/#default-variables, read 2026-10-27). (A,B,C) Not proven on a live build.
- EmDash: covered (deploy-core.ts:2943, :3044, :3639) and deletes preview triggers (:2932). Pages skill uploads prebuilt output, no build of its own. (B,C)
- B probe with installed Vite 8.3.2 + unchanged resolver: committed `.env.production` wins over generic `.env` SITE; process SITE and CF_PAGES_URL override it; development mode still gets localhost; missing all sources still halts. (B)
- site-url-check.js:18 compares helper bytes, so any helper text change re-stales copies. (A,B,C)

## Pitfalls
- Two file authorities: setup stops writing SITE to `.env`. (A,B)
- Secret in committed file: check rejects any key other than SITE in `.env.production`. (A,C)
- Migrator persisting localhost or a dev override: file only from an approved canonical value; otherwise the halt stays. (B)
- Domain change leaves a stale committed URL: name the workflow that owns the update (go-live). (B)
- Proof leaking SITE from the shell or other env files: production NODE_ENV, all four production env files controlled, a real tracked-file clone. (B,C)

## Where slots differ
- A,B: commit the URL. C: keep the halt.
- Preview builds with the production URL as SITE: A,B accept (canonical points to production, which is normal for previews); C warns preview canonicals and sitemaps name the production host and wants preview SITE decided separately. Whether static previews send `X-Robots-Tag: noindex` was not verified (A).

## Open questions
- Q-a (C,B): what SITE should static previews use?
- Q-b (C): if halt is kept, put remedy text in the template, not the helper?
- Q-c (C): may agent verification builds use a throwaway `SITE=https://example.invalid`?
- Q2 (B): for existing sites, where does the approved canonical value come from?
- Q4 (B): which workflow updates the committed URL on a domain change?
