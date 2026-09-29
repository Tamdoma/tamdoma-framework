# Rebuttal C on fork-runtime-shape-merged.md

Disagreements only. Docs paths are `docs/src/content/docs/...` in emdash-cms/emdash at commit 3c11cfb, read 2026-09-29.

## R1. 3a as merged leaves the site empty between bring-up and go-live

The merged challenge check moves the admin claim to after go-live. But seed content is sample data that is applied only when the administrator chooses it in the setup wizard, or when `emdash seed` is run from the CLI. The first request applies schema and structure only.

- `deployment/cloudflare.mdx:107`: "Sample content from the seed is applied only when an administrator chooses it in the setup wizard."
- `themes/seed-files.mdx:70, 317, 346, 625`: `content`, taxonomy terms and bylines are sample data gated by `includeContent`; "Programmatic application defaults `includeContent` to `false`. The setup wizard passes the administrator's sample-content choice. The `emdash seed` CLI includes content by default unless `--no-content` is set."

Consequence: with the wizard deferred past go-live, `emdash-first-boot` cannot check "seed applied" for content, and analytics apply, client review and go-live all run against a site with a schema and no pages. The 3a phase list in the merged round is wrong as written. Two ways to close it, and the choice belongs in this round because it changes 3a's phases, not the editor-access fork:

- Complete the wizard on the `workers.dev` address during `emdash-first-boot` using a login that is not domain-bound. Docs `guides/authentication.mdx:97-99`: GitHub and Google providers "can create the first user, so a fresh install can skip passkeys entirely"; `:303` confirms passkeys are domain-bound and a new one must be registered per domain, which the same agency account can do after go-live once logged in through the provider. This makes the auth provider choice a dependency of 3a rather than a later fork.
- Or load content with `emdash seed` (content included by default) against the remote D1 before the wizard, then claim admin after go-live. Whether `emdash seed` can target a remote D1 from the deploy runner is unproven and needs a real call.

## R2. Placement direction is reversed in 1a

1a says "with the database placed near the Worker". The mechanism is the opposite: the Worker is pinned near the D1 primary with `placement.mode: "targeted"` and one selector (`region`, `host` or `hostname`), read replicas stay off and `session` stays `"disabled"` (`deployment/cloudflare.mdx:113-115`). The distinction matters for the deploy leaf: it is a `placement` key in `wrangler.jsonc`, not a D1 setting.

## R3. Cache purge on publish is not automatic by configuration

1a says the page cache is "purged automatically when content is published". Tag purge happens only when a page calls `Astro.cache.set(cacheHint)` for every entry it rendered and has an explicit `routeRules` or `Cache-Control` entry (`guides/querying-content.mdx:35, 234, 304`; `deployment/cloudflare.mdx:141-176`). A rewritten page that forgets either is cached two hours by heuristic and never purged. This is a per-page obligation for the page-rewrite subroutine and a check for the crawl verify, and should be stated as such in 1a.

## R4. The passkey citations are weaker than stated

GH #1643 is a Docker plus Cloudflare Tunnel report on EmDash 0.21 about an existing instance after a hostname change; the reporter adds that a fresh setup on the final domain worked. `gh api repos/emdash-cms/emdash/issues/2929` returns 404, so "marks-zyz #2929" is not an issue number and may be a discussion or a typo. The underlying claim (passkeys are bound to the domain) is correct per `guides/authentication.mdx:23, 303`; cite the docs, not those two references.

## R5. Seed media cannot carry local files

Question 2's pitfalls list "images" generically. The specific fact: "Seed media references do not accept a local `file` property" and `mediaBasePath` is not read by the apply engine (`themes/seed-files.mdx:467`). Starting content can only reference media by URL or upload it after boot with `emdash media upload`. One consequence favours 3a: the throwaway static deploy on `workers.dev` gives every image a public URL the seed can reference. That should be recorded as a reason for 3a, not left as a generic pitfall.
