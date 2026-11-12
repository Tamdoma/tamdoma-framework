# Deployed check (#601)

## Question

This round settles how the live site is checked after go-live, because every current redirect check reads files and the platform can still answer differently.

### 1 · Where does the live check run?

The extension's phases run before any deploy (inserted after page assembly or after applied fixes), so none of them can request the live site. Go-live in `dev-cf-workers-deploy` already requests the custom domain, and an extension can pass inputs to a later phase through `contributions[]` (proven by `.claude/extensions/fixture-extension-proof/extension.yaml`, C). `technical-seo-fix` has no deploy phase.

Research: better-than-training · `workflow/orchestrator/extension-composition.md` "Contribution Merge", `dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` `createRouteProbe`, read 2026-11-12 · go-live already follows pinned hops but keeps only the final status · decided to reuse that probe with every hop kept.

- **1a (recommended)** One verdict function owned by `test-verify`, fed observed hops: go-live calls it when the extension contributes `approved_redirect_map_path`, using `createRouteProbe` extended to return every hop; a `test-verify` command runs it standalone with plain fetch for `technical-seo-fix` and reruns, named as a step in the extension text.
- **1b** Only a standalone script after go-live. Skipped under launch pressure.
- **1c** Check on workers.dev at bring-up. Review mode runs a Worker in front of assets, which bypasses `_redirects` (B, Cloudflare docs).

### 2 · What does it require of each URL?

Research: better-than-training · live consumer site, free GETs 2026-11-12T18:30:08Z: `http://` and `www.` forms answer 301 to the https apex keeping the path, then the content rule answers 301 · host rules run before `_redirects`, so alias forms take two permanent hops · decided content hops and host hops are judged apart.

- **2a (recommended)** `redirect` and `merged` rows, each emitted source form: exactly one 301 whose Location is the target, and the target answers 200 directly; `external` rows: the 301 and exact Location, the outside page observed only; `live-route` rows: 200 directly; `excluded` rows: requested and their status reported, not judged; `http://` and the www/apex twin of `/` and of one redirect source: every hop 301 or 308, ending at the canonical https target answering 200, hop count reported. Any failure halts go-live completion naming each URL (a new block, N4).
- **2b** Host hops reported only. A temporary host hop ships unseen.

Pitfalls avoided: failures after cutover cannot be undone, so the check reports every failing URL at once and the way forward is decisions, emit, rebuild, redeploy and rerun; requests are public and unauthenticated on the canonical host from the deploy record, never a guessed host.

Reply `1a 2a`, or a numbered free-text answer.

Challenge check: C keeps host hops report-only (owned by the deploy lane). B would make the live check wait on the deploy-lane shared transport; C and D extend `createRouteProbe` in place instead. D makes this leaf wait on exact-final-urls, since maps frozen today would fail after cutover; C asks the same in operational terms.

### Carries

- Signposts 4a (a new block only where no producer guarantees the property), 5a, 7a, N4.
- deploy-lane leaves pages-public-liveness and shared-dns-query (shared-dns-query also edits `domain-readiness.ts`; file overlap is not a dependency).

## Findings

Merged notes slots/map-merged.md (F4); rebuttals slots/rebuttal-{B,C,D}.md.

- Home: test-verify oracle called from go-live plus standalone (B R7, C item 5, D item 5 as one function go-live calls and technical-seo-fix names).
- Asserts: excluded observed not judged (B,C,D after rebuttal); external Location only (C); host hops permanent to canonical https, count reported (B R8, D); C dissents.
- Production observation, A, 2026-11-12T18:30:08Z, free unauthenticated `curl -s -o /dev/null -m 15 -w '%{http_code} %{redirect_url} server=%header{server}'` on a live consumer site (All American, Cloudflare): `https://aacckc.com/about-us/` 301 `https://aacckc.com/about/`; `https://aacckc.com/about/` 200; `http://aacckc.com/` 301 `https://aacckc.com/`; `https://www.aacckc.com/` 301 `https://aacckc.com/`; `http://www.aacckc.com/about-us/` 301 `https://aacckc.com/about-us/`. Identity: none (public GETs). Cleanup: none. Limits: one site, one moment; does not prove the go-live probe's code path or a Workers custom-domain project built from this framework's template.
- Charting probe P1 (forks/exact-final-urls.md Findings) covers local asset-worker behavior.
- Contribution gate, A, 2026-11-12 (leaf drafting), repo ee56902b25: `.claude/hooks/tests/extension-verify-gates.test.ts` `contributionTargetFindings` refuses a contribution whose `target_phase` is missing from any blueprint that attaches the extension; `technical-seo-fix` attaches `redirect-continuity` (`extension_points` after `apply-approved-fixes`) and has no `deployment-go-live`, so the 1a contribution as written fails that gate. The runtime merge (`workflow/orchestrator/extension-composition.md` "Contribution Merge" step 4) already applies only contributions whose target phase exists, and the documented `06s-verify-gates` list ("Forward Verification Handoff") does not include this rule; the test is stricter than the documented contract. Limits: read only, the test suite not run for this.
- Contribution merge in a real run, A, 2026-11-12 (leaf drafting): no script merges `contributions[]` (only `.claude/hooks/infrastructure/extension-registry.ts` parses them); the orchestrator agent merges them while drafting the target handoff per `extension-composition.md` "Contribution Merge". Observed in consumer repo `tamdoma/website` (extension `journey-strategy-buildout` selected in `.spec/workspaces/website/orchestrator/state.md`): handoff `orchestrator/handoffs/2026-07-16T10-15-00Z__information-architecture.json` carries the contributed key `strategy_path` (value `.spec/shared/business/strategy/`, not the manifest's current path). Identity: local read. Limits: one run, July 2026, agent-performed merge with a value that differs from today's manifest; no code test composes contributions, so the leaf's criteria judge the manifest and go-live's handling of the input, not the merge.
- Base runs, A, 2026-11-12, repo ee56902b25, bun 1.4.4: `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts` 22 pass, 0 fail; `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` 421 pass, 0 fail (49.7 s). Limits: offline seams.

## Taken

A's pick, 2026-11-12, under full autopilot. A's answer, not operator words.

- 1: 1a. Decided by 3a (one verdict, two callers, existing probe and contribution mechanism) and 7a (checked at go-live, not by hand later). Rejected 1b, 1c.
- 2: 2a. Decided by 2a's evidence and 4a (host behavior has no producer in this lane, and a temporary hop reaches production silently). Rejected 2b. Standing dissent: C (host hops report-only).
- Dependency: blocked by exact-final-urls (D): without it, maps frozen today fail this check after cutover. No dependency on deploy-lane transport (C, D).
- Change to what blocks (N4 late item): go-live halts on a failing old URL or a temporary or non-canonical host hop when the extension's map is present.

Correction, 2026-11-12 (A, leaf drafting, after the contribution-gate finding; binds where it changes 1a):
- The extension's go-live contribution stays (one mechanism, 3a). The manifest check in `extension-verify-gates.test.ts` changes from "the target phase exists in every attaching blueprint" to "the target phase exists in at least one attaching blueprint", which still catches a misspelled target and matches the documented gate list and the runtime merge. This narrows a check, so it joins this fork's N4 late item.
- In `technical-seo-fix`, which has no go-live, the standalone command named in the extension text is the live check (1a's second caller), unchanged.
- Rejected: declaring `approved_redirect_map_path` on `deployment-go-live` in the three website blueprints with "run when the file exists" (three blueprint edits that know this extension's path, and a missing file silently skips the check); a per-blueprint `blueprints:` field on contributions (a new manifest field).
- A no on the N4 late item cuts the go-live call and the halt; the standalone command after go-live stays the check for every blueprint.
