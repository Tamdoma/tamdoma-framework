# Exact final URLs (V5, V6; serves #601's one-hop ask)

## Question

This round settles which URL form a map may point at, because the platform answers the wrong slash form with a temporary redirect that every current check folds away.

### 1 · Where is the exact final URL judged, and what changes?

`propose-map.ts` marks `/about/` as unchanged against route `/about`, and `verify-redirect-continuity.ts` accepts both slash forms. On the platform, `/about/` answers 307 to `/about`, and a target written `/new/` answers 301 then 307 (probe P1).

Research: better-than-training · probe P1 (local `wrangler@4.54.0 dev`, 2026-11-12) and a live consumer site (free GETs, 2026-11-12T18:30Z) · a `_redirects` rule wins over slash handling, so a 301 row removes the 307 · decided the map can be made exact at the producer and judged against `dist/`.

- **1a (recommended)** `verify` derives each page's exact final URL from `dist/` (`x.html` is `/x`, `x/index.html` is `/x/`, `index.html` is `/`) and fails a `live-route` source that is not exact, an internal target that is neither an exact final URL nor a real dist file, a target that is a rule-emitting row's source, and a rule source equal to a built page's final URL; propose marks `live-route` only on exact equality and lists slash twins as unresolved for the agent; emit never writes a source form equal to its own target. Removes verify's slash folding (a mask, N4).
- **1b** Leave folding and report the 307 at the live check. The harm ships and is found after go-live.

```text
1a                              1b
old /about/                      old /about/
  301 -> /about   200             307 -> /about   200
(one permanent hop)              (temporary hop, passes today)
```

Pitfalls avoided: a `[slug]` route cannot be expanded from `src/pages`, so the blocking judgment is in verify where `dist/` exists; sites built as directories (`/about/` final) are judged by their own dist layout, not the template's.

Reply `1a`, or a free-text answer.

Challenge check: D first proposed sharing the final-URL fact with link-final-url's website gate, then withdrew (verifier independence). B and C narrowed "target is another row's source" to rule-emitting rows, so `/` as a live route stays a valid target.

### Carries

- Signposts 4a (producer first; a removed mask is a change to what blocks), N4.
- link-final-url lock: the website href-gate fails internal links to `_redirects` sources.

## Findings

Merged notes slots/map-merged.md (F3); rebuttals slots/rebuttal-{B,C,D}.md (all accept the fork after P1).

- Probe P1, A, 2026-11-12T18:2xZ: `bunx wrangler@4.54.0 dev --port 8799 --ip 127.0.0.1` over scratch `dist/` (`index.html`, `about.html`, `new.html`) and `_redirects`. Rules `/old /new 301`, `/old/ /new 301`, `/about/ /about 301`, `/Mixed /new 301`, `/q /new 301`, `/chain /old 301`: `/about/` 301 to `/about`; `/about.html` 307 to `/about`; `/old`, `/old/` 301 to `/new`; `/Mixed` 301, `/mixed` 404; `/q?x=1` 301 to `/new?x=1`; `/chain` 301 to `/old`. Control `/old /new/ 301` only: `/about/` 307 to `/about`; `/new/` 307 to `/new`; `/old` 301 to `/new/`. Third run 2026-11-12T18:33:03Z, rules `/about.html /about 301`, `/old.html /new 301`: `/about.html` 301 to `/about`; `/about` 200; `/old.html` 301 to `/new`. Cleanup: server stopped each time; scratch folder deleted after charting. Limits: local workerd asset worker, wrangler 4.54.0; not the production edge; no Worker in front of assets; no host behavior.
- Production observation, A, 2026-11-12T18:30:08Z, free unauthenticated `curl -s -o /dev/null -w '%{http_code} %{redirect_url}'` on a live consumer site built as directories with a frozen map (All American, `seo/aacckc-com/approved-redirect-map.json`, row `/about-us/` redirect `/about/`): `/about-us/` 301 to `/about/`; `/about-us` 301 to `/about/`; `/about/` 200; `/about` 307 to `/about/`; `/` 200. Limits: one site, one build format; observes the edge's slash 307 and rule precedence in production.
- Website builds: `trailingSlash: 'never'`, `build.format: 'file'` (`dev-build-astro/kit/pattern-astro-config-template.mjs`); no website project sets `html_handling` (satellites do, D).

## Taken

A's pick, 2026-11-12, under full autopilot. A's answer, not operator words.

- 1: 1a. Decided by 4a (producer first; P1 shows the producer can remove the temporary hop) and 1a (silent production loss before late halts). Rejected 1b: harm found after cutover. Dropped from D's proposal: sharing the final-URL fact with link-final-url (D withdrew).
- Binding avoidance mechanisms: verify judges exactness from `dist/`; slash twins go to the agent; emit skips a form equal to its own target; a rule source equal to a built page fails.
- Change to what blocks (N4 late item): verify stops folding slashes and refuses non-exact `live-route` rows, non-exact internal targets and redirects shadowing a built page.

Correction, 2026-11-12 (A, leaf-review exchange with B, C, D; binds where it changes 1a's mechanisms):
- Verify keeps its own copy of the emitted-forms rule, because `test-verify/subroutines/verify/redirect-continuity.md` says the verifier "must not import emitter generation code"; hand-written expected `_redirects` lines are the agreement test (C, D).
- A terminal file target excludes `.html` files: `/new.html` and `/new/index.html` are not valid targets, their exact final URL is (B, C).
- Emit's form-equal-to-target skip applies only to same-site targets; an `external` row keeps every form (B).
- Emit also skips a twin form that is a static route of the new site, read from `pages_root` (a new emission-phase input), and verify skips expecting a twin form that is a built page's exact final URL; otherwise an old `/blog/` redirected elsewhere would shadow a new `/blog` page with no way forward, since map sources must be inventory sources (D).
