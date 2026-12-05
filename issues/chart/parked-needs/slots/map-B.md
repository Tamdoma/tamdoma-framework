# Map, slot B: parked-needs

Main at 7277b65be1. Evidence came from four read-only Haiku audits (one per group). I spot-checked the lines marked ✓ myself. Everything else is the audits' reading and is unchecked by me. No `.env` was opened. I read no other slot's map.

## State per report

| Report | On main today | Buffalo fix | Needs |
|---|---|---|---|
| #795 | Code port landed 2026-11-22/23 (leaves `reference-apply-port`, `apply-proves-its-run`, both in `issues/closed/analytics-apply-port` ✓). All 5 new files exist, all 9 removed files are gone, 3 blueprints bind `analytics_election: apply`. | Already ported. | One leaf: the live readback (L5). |
| #809 | Fully reproduced. `verify-variant-parity.ts:124` compares `y` and `height` ✓, `:130` fails dist-only sections ✓, no action timeout, no scenario viewport, no gutter reset. | Stash base of `verify-variant-parity.ts` equals main byte for byte. 6 fixture folders sit in the stash's third parent. 3 markdown hunks have drifted context. | Leaf L1. |
| #810 | Font half landed in a0b0d4ef78 (`write-policy.ts:403` discovers `font-delivery.json` ✓). Embed half reproduced: `--embed` is still a flag (`:351` ✓, `:406` ✓) and `build-entry.ts:89,216` forwards it only when the caller binds it. | Stash hunks are against the pre-a0b0d4ef78 file (422 diff lines). They do not apply. | Leaf L2, rewritten on main's `csp/discovery.ts`. |
| #811 | Reproduced. `tailwind-integration.md:73-87` defines role classes in `@layer utilities` ✓, `:123` uses them with variants, no `@utility` anywhere. A second copy sits in `tailwind-integration-reference.md:93-122`. | Commit 0c0770e0a holds only the `@utility` half, site files only. The `not-prose` half is at consumer HEAD in three section components (introducing commit not confirmed). | Leaf L3. |
| #856 | Half landed. Read, Grep and Glob are scoped for forked workers since 2026-11-24 (`pretool-read.ts:156-229`). Bash reads are not scoped (`pretool-bash-lease.ts:26-39` ✓ has one unrelated rule). `build-pools.ts` has no provenance check. | None. | Charting proof first, then close or leaf L4 (fork K4). |
| #848 | Not fixed. `subagentstop-skill.ts:18` "Always exits 0" ✓. The #731 fix reaches apply-change wrappers only (`context-build.ts:342-353`). | None. | Leaf L6 (shared with #858). |
| #858 | Symptom now visible (leaf `shell-stall-notice`, merged 2026-11-24). The stall itself remains: a running own shell suspends the stop with no limit (`hook-state-tracking.ts:1986-2011`). `run.md:35-36` gives no wait guidance. `run-sites.ts:113` already blocks until done. | None. | Leaf L6. |
| #855 | Not fixed. No `always_use_https` anywhere. Deploy passes the apex only (`deploy-core.ts:585,796` ✓). url-smoke drops any other origin (`url-smoke/index.ts:56` ✓). | None (hand changes on live zones only). | Leaf L7, check only. |

## Charts, leaves, forks

### Chart 1: build-gate-port (#809, #810, #811)

**L1 parity-mockup-scope (#809).** Apply the stash's `verify-variant-parity.ts` whole, copy the 6 fixtures and the `fail-layout-box` edit, re-place the 3 markdown hunks by hand. Drop the stash's CSP hunk in `post-build-gate.md` (main rewrote that text at `:205-208`).

- K1, item 8 (stale `_variant-code/` after a client-review component change):
  - K1a (pick) `code-selectors` failure names the cause and the owner (design-create-components), proven by one fixture. Nothing more.
  - K1b Tie `apply-site-annotations` to a `_variant-code/` refresh. Could invite a second owner for carried code.
  - K1c Leave item 8 out. Leaves the failure unexplained to the next walk.
  - Why K1a: with the fix, a selector that exists on the mockup and not in dist still fails, which is correct. The gap is only that nobody is told whose move it is.
- K2, the earlier draft's extras (new CLI flags, registering parity in `verification-gates.json`, deleting the prose step):
  - K2a (pick) Out. The report does not name them and the operator verified the walk without them.
  - K2b In. Risks a gate that newly blocks sites on its first release.

**L2 csp-embed-notes (#810).** Add `csp-embed-*.json` discovery (project root, sorted) to `csp/discovery.ts`, use it in `write-policy.ts` and `verify-csp-freshness.ts`, remove `--embed` from both scripts and every caller. Callers the earlier draft missed: `build-entry.ts:14,38,89,216` and `whole-skill-default.md:1147,1158`. `--embed` joins main's existing removed-flag list (exit 2). The font half closes with evidence: a0b0d4ef78.

- K3, `data:` embed sources (consumer commit 96fc42a5b edits `write-policy.ts`, main has no such line):
  - K3a (pick) Same leaf. Accept `data:` only for a note of kind `font`, with a test.
  - K3b Out. Then discovery finds Buffalo's `website/csp-embed-elfsight-fonts.json` after its next update, `urlOrigin` rejects `data:`, and the compile exits 1.
  - K3c Accept `data:` for any kind. Invites `data:` in script or frame sources.
- Residual to verify in the leaf, not a fork: a site holding only the design-stage `_font-delivery.json` still compiles with no font sources and exit 0 (`discovery.ts:15-16`, `font-setup.md:53,76`). If the leaf's test shows a set-up site always has `font-delivery.json`, this is by design.

**L3 tailwind-v4-guide (#811).** Every custom utility in the guide becomes an `@utility` rule, line 9 is corrected, the duplicate block in the reference file is deleted, and the guide says a carried heading inside `.prose` takes `not-prose`.

- K5, proof:
  - K5a (pick) One compile test that takes the guide's CSS and compiles it with the variants the guide uses, on the kit's pinned Tailwind (4.3.3). Adds `tailwindcss`, `@tailwindcss/node`, `@tailwindcss/typography` to framework devDependencies.
  - K5b Docs only, proven once at charting. Invites the same rot: the v3 pattern survived because nothing compiled it.
- K6, surface classes: the earlier draft said Buffalo moved them to `@utility`. It did not (`.bg-surface-*` stay in `@layer utilities`). Pick: move them anyway, one rule for all custom utilities.
- K7, the `.prose` clash: `not-prose` is a rule the page author must remember. Pick: keep it (the seed makes Buffalo's fix canonical) and add no checker. A checker for "carried CSS defines `.prose` while the plugin is registered" is the alternative if A wants a floor.

Order inside the chart: L1 and L2 both edit `post-build-gate.md`, so L2 follows L1. L3 is independent.

### Chart 2: research-isolation (#856)

- Charting proof first: read the everis r1 worker transcript (allowed by N9) and count which tool loaded the sibling files. The intake does not say.
- K4:
  - K4a (pick, if the reads were Read/Grep/Glob) Close #856 with evidence: the route is shut on main, proven by the existing `file-read-scope-outside` test. The comment names the Bash route as open and bounded by the host setting the operator kept (N9).
  - K4b (pick, if any read was Bash) Leaf L4: `pretool-bash-lease.ts` refuses a forked worker's command when a path token resolves outside the repo root, spec root and scratch. It stops a helpful worker, not a determined one. Could break legitimate commands that name outside paths (`/tmp`, `~/.bun`), so the allowed set must come from what workers run today.
  - K4c Provenance rule in `build-pools.ts`. The earlier chart rejected it (`satellite-state-truth/forks/unit-outputs.md:62`): a copied entry carries a live URL. I agree.
  - K4d Prose in SKILL.md. Rejected there too: the r2 handoff said it and 2 of 65 topics still matched.
- Known gap either way: the read scope bounds a worker to the whole consumer repo, so another network of the same client stays readable.

### Chart 3: worker-stop-truth (#848, #858)

**L6 stop-refusal.** One mechanism, two conditions, as decided in `walk-stop-truth/forks/step-outcome.md:41,51`: SubagentStop refuses once when (a) a terminal stop has a bound dispatch whose declared log is absent, or (b) a stop is suspended only by the worker's own running shell after a handback. One refusal names every unmet item.

- Charting proof (was denied on 2026-11-23, now allowed with named tools): a nested `claude -p` in a scratch project with its own settings, a forked probe skill and a SubagentStop hook that blocks once. It must show two things: the fork continues and can write a file, and the fork can stop its own background shell.
- K8, if the probe shows a refused fork does not continue:
  - K8a (pick) #848 falls back to printing the log step for every handoff skill where the context is built (the #731 shape, one place). #858 is cut with the reason, since the notice already names the shell.
  - K8b Completer writes the log from the reply. Rejected earlier: the observer would write the owner's record.
- K9, a `run.md` wait line for #858: out. It is per-skill prose and `run-sites.ts` already blocks.
- What refusal could break: a worker ended by budget cannot comply, so only `terminal` stops are refused and only once. A worker without a shell-stop tool cannot meet (b), so it suspends as today.

### Chart 4: analytics-live-readback (#795)

**L5 buffalo-live-readback.** Re-audit the draft at `analytics-port/slots/leaves/buffalo-live-readback` (design.md:79-81): `runApply` through a client that forwards GETs, records responses, and throws on POST and DELETE. It must return `run: readback-only` and `matched: true` against GTM-WM22RG2N.

- Charting proof: `check-google-access.ts` with the Buffalo targets (read-only), run where the keys are.
- K10, main moved after Buffalo's version 10 (native Ads tags ec8926a7d5, later fixes). The plan built today may differ from live, so the run may want to build:
  - K10a (pick) The guard client makes that a clean halt. It becomes a needs row under 5a(1), and #795 waits on the operator's word to publish.
  - K10b Feed the run Buffalo's 2026-11-20 deliverable unchanged and call a match done. Proves the old plan, not today's code.
- Pitfall: token refresh is a POST to Google's OAuth endpoint. The guard must wrap the client after refresh, or it blocks its own login.
- Pitfall: the lock says "publishes and reads back clean". The earlier chart read Buffalo's own publish as satisfying "publishes" (`forks/live-clause.md:22,42`), an A pick. If A no longer holds that, the lock needs a publish and so a needs row.

### Chart 5: satellite-edge-check (#855)

**L7 edge-redirect-check.** After a custom-domain deploy, request `http://<domain>/` and `https://www.<domain>/` without following redirects. Record whether each answers 301 or 308 to the https apex. Local proof on the existing injected `fetch` seam (`liveness/index.ts:40-48`), red before.

- Setters (`always_use_https`, a www redirect) are cut: 5a(2) forbids any Cloudflare change and 4a cuts an operation with no safe proof.
- K11:
  - K11a (pick) Report only: the outcome goes in `deploy_log.json` and in the deploy's end line. The report's expected behaviour allows this ("or the deploy reports that it does not"), so #855 closes on this leaf with the setter cut named.
  - K11b Blocking check. With no setter, every new network deploy would fail.
  - K11c Park #855 whole.
- Pitfalls: an unresolved www must be recorded, not thrown. Skip in workers-dev mode. Put it beside liveness, not in url-smoke, which fails on any redirect by design. Liveness resolves A records only (`liveness/index.ts:30`), while the report saw an AAAA-only apex, so check resolution in the leaf.
- Charting proof: one no-follow request each to http and www of an already deployed satellite domain (public, read-only).

## External operations and their charting proofs

| Leaf | Outside operation | Charting proof |
|---|---|---|
| L1 | none (local browser) | `bun run test:variant-parity` exits 0 on main today |
| L2 | none | none needed |
| L3 | npm registry install of 3 devDependencies | scratch compile on the pinned versions |
| L4 or close | read of a sibling client transcript | the read itself (N9) |
| L5 | Google OAuth refresh, Tag Manager and GA4 Admin GETs | `check-google-access.ts`, read-only |
| L6 | paid nested `claude -p` | the probe above, named tools |
| L7 | HTTP requests to public satellite hosts | two no-follow requests |

## Split and order

Five charts as signpost 7a, with two refinements:

1. build-gate-port: L1, then L2, with L3 beside them.
2. research-isolation: likely a close, so it costs one transcript read.
3. worker-stop-truth: L6, gated on its probe. Run the probe early because its answer picks the design.
4. analytics-live-readback: L5. Small now. Run its read-only access check early, since a missing key is a late find.
5. satellite-edge-check: L7.

## For A, outside the handed list

- Commit 32ad6d738d ("add issues", 2026-11-30, 587 files, 19,964 deletions) removed the offer-import path: `prepare-offer-import.js`, `verify-offer-import.js`, `verify-offer-tracking.ts`, the `offer-import` fixtures and 318 lines of `serialize-gtm-import.js`. The message does not say so. Two of #795's four listed self-tests no longer exist. I did not check whether this was intended.
- #810 cites `admin-design-mini-blueprint/SKILL.md`. On main the folder is `admin-mini-blueprint`.

## Low confidence

- Clean placement of L1's three markdown hunks was judged by grep of line starts, not by `git apply --check`.
- Which consumer commit added `not-prose` (L3).
- That no satellite step writes to a zone rests on greps. `wrangler-runner.ts` and `post-deploy/index.ts` were not read.
- Whether SubagentStop fires for skill forks and honors a block is unknown until the L6 probe.
