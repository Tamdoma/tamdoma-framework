# Plan: satellite-predeploy-dilutor-swap

Debate off; synthesized directly from brief, design and the live worktree.

## Implementation notes

- 2026-10-23 check.repair: when joining an existing cycle, append the citing site's idea after adding its entry (brief What and design decisions 1/2 require an idea on every citing never-deployed site); resolve successive replacements in cycle order during assembly (design decisions 5/6 require swapping a dead replacement again without changing earlier outcomes).

## Decisions

- **D1 Baseline union, byte-compatible.** `CycleSite` becomes a discriminated pair: the deployed variant keeps today's flat `baseline_revision` + `baseline_dist_tree_hash` fields (stored consumer ledgers read unchanged, no migration, cadence writer unchanged); the never-deployed variant carries `baseline: 'none'` and no flat fields. `cycleBaseline(site)` exported from `update-cycle.ts` returns `{ revision, dist_tree_hash } | null` and is the only baseline reader. `cycle_site` in `ledger.schema.json` becomes a `oneOf` of the two variants; the 64-char hash constraints keep their wording. No `_schema_version` bump (the producer gate watches `.claude/schemas/` only; the field is not versioned today).
- **D2 Opener is `write-satellite-content/scripts/predeploy-dilutor-swap.ts`.** CLI `bun predeploy-dilutor-swap.ts <network_id> <failed_url>`. It does not call `previewSiteDraws`: the three fit axes are computed directly — `configHash(configRaw)`, `citationsSha256 = sha256(citations.json bytes)`, `pagesHash` over staged `03-ia/sitemap.json` pages (`{slug, display_title, page_kind}` per site in config order). A never-deployed network's staged pages are the drawn set the eligibility file binds, so `assertFitCurrent()` checks the real binding with a small fixture surface. Eligible URLs come from `eligibleBySlug(file)`; a citing page absent from the file halts `PREDEPLOY_FIT_PAGE_MISSING` naming site+slug before any write.
- **D3 Candidates.** Per never-deployed site: citing pages = sitemap pages whose `04-content/pages/<slug>.md` body links `failed_url`. Candidate set = intersection of eligible URL sets over citing pages (citation order, `citations.json` order), minus `failed_url` and every URL cited on any citing page. Empty set halts `PREDEPLOY_NO_CANDIDATES` naming site+URL before any ledger write (criterion 2's byte-identical ledger). A missing `dilutor-eligibility.json` or a `PLAN_FIT_STALE` axis halts before any write too.
- **D4 Membership.** Never-deployed = `currentSnapshot() === null` AND no completed `09-deploy` phase-log entry (local helper in the opener; no existing helper combines both). Create mode (no cycle, or last cycle fully closed): one `openUpdateCycle` with an entry per never-deployed site, `baseline: 'none'`, empty `ideas` where nothing cites; `cycle_id` = `predeploy-dilutor-swap-<compact ISO>`; `suggestions_sha256` = `sha256('predeploy-dilutor-swap:' + failed_url)` (the field is required and no suggestions artifact exists). Append mode (open sites in the last cycle): for every never-deployed site — no entry → `addOpenCycleSite` adds `{baseline:'none', ideas:[]}`; entry exists and cites → `appendCycleIdeas` appends one `dilutor_refresh` unless a pending `dilutor_refresh` for the same `replace_url` is already present (re-runs dedupe). Deployed citing sites are reported `not_covered` in stdout, never written and never halt (design's mixed-networks lock). All ledger mutation in one `updateNetworkLedger` call. No drip fields touched. `idea_id` = `site-dilutor-<sha256(url).slice(0,8)>` (suffix `-2`… on collision).
- **D5 Choice transition (B F1).** `isValidChoiceFile` keeps its name; `hashOf` becomes `bodyOf(slug) → body string | null`, `idea` gains `replace_url`. A judged source is valid when its body hash still matches `judged_sources` (unchanged) OR the body links `choice.dilutor_url` and not `replace_url` (swapped). Shared helper `choiceSourceState` in `update-units.ts` returns `unchanged | swapped | unknown` per source; `isValidChoiceFile` = structural checks + every source not `unknown`.
- **D6 Swap resolution shared.** `resolveDilutorEntry` in `update-units.ts` returns `{choice}|null` (invalid or missing), `swap` `{page_slugs, replace_url, dilutor_url}` for a non-null URL, and `applied` = every judged source `swapped`. `finalize-network.ts` `resolveCycleSite` uses it: non-null URL → push swap (unchanged behavior — `dilutors.json` swaps on first valid choice), applied now derives from `choiceSourceState` instead of the body-link check (same condition, shared code); null URL → `rejected NO_REPLACEMENT_CHOSEN` unchanged.
- **D7 Content-verify records applied (B Q1).** `verify-network.ts` main gains a per-site swap-apply pass after `loadSite` and before `checkPage`: for each pending `dilutor_refresh`, `resolveDilutorEntry` — applied → write `dilutors.json` (`applyDilutorSwaps`, `atomicWriteIfChanged`, `parseDilutors` re-parse), patch the swapped slugs' weave-manifest rows from current page+evidence (generation hash, `anchor_judgments`, `anchor_judgments_body_sha256`, `links` target+anchor, `placed_dilutor_urls` URL only), validate + atomicWrite the manifest, refresh `site.manifest` in memory, record `{status:'applied', slugs, dilutor_url}` via `setIdeaOutcome` inside `updateNetworkLedger`. Null choice → `rejected NO_REPLACEMENT_CHOSEN`. Ledger reload after the apply pass so `updateFindings` and `repairBrief` read post-apply state. `updateFindings` loop 1 drops the `dilutor_url === null` arm (dead: apply resolves it) and emits `dilutor_swap_pending` only for `unchanged`/`unknown` sources that still link `replace_url`; stale stays file-invalid-or-any-`unknown`-source.
- **D8 Repair brief projection.** `repairBrief` page-unit `update.ideas` carries a pending `dilutor_refresh` whose entry has a resolved non-null choice as `{status:'applied', slugs, dilutor_url}` — `swapContexts` in `assemble-page.ts` sees the applied form and runs its swap checks (`dilutor_swap_pending` per remaining `replace_url` link, `dilutor_swap_count_mismatch` vs the pre-repair body), `finalBodyFor` runs `swapRepair` (no injection), so the swap repair assembles on the real path. Ledger outcome is untouched by the projection.
- **D9 Assemble writes its manifest row.** `assemble-page.ts` upserts the already-built `manifestEntry` into `04-content/weave-manifest.json` (slug match → replace, else append), rebuilds `placed_dilutor_urls` from all rows (preserving prior `iso_timestamp` per `site_id+page_slug+url`, new timestamp for new rows), validates against `weave-manifest.schema.json`, atomic write. Skip the `dilutor_swap_count_mismatch` check when `replaceCount === 0` (a post-swap source body means the second repair round would fail against its own clean state). Every other check unchanged.
- **D10 Deploy + gate.** `deploy-core.ts` `maybeHashIdenticalUpdate` reads `cycleBaseline(entry.site)` → `null` ⇒ `return null` before the hash compare; the live check already excludes never-deployed sites and stays. `finishActivatedDeploy`/`run-network.ts` unchanged — `closeCycleSite` closes the none-baseline entry at first deploy. `discard-update.ts` halts `UPDATE_BASELINE_MISSING` immediately when `cycleBaseline(open.site) === null`, before the snapshot read. `admin-satellite-reject` `rejectSatelliteGate`: `discard_sites` = named ∩ open ∩ `cycleBaseline !== null`; `halt_sites` = every other named site (open-no-baseline and not-open). `assertReviewedBuilds` and the kept-sites intent unchanged.
- **D11 Consumers audited, no changes.** `affectedSites`/`openCycleSite` semantics are baseline-blind: `render-sites.ts`, `photo-gate.ts`, `prepare-rendered-review.ts`, `check-chrome-set.ts`, `purchase-approval.ts`, `admin-satellite-approve` iterate open entries correctly — a never-deployed site in a pre-deploy cycle is affected exactly like a deployed one. `network-plan.ts` on re-entry: `updateRun` path already reads `openCycleSite().suggestions_sha256`, `currentSnapshot` null ⇒ `keptPersonas` skip, `draw.snapshot` null ⇒ `checkDrift` skip, `collectSwaps` only consumes `applied` ideas — no pre-deploy-cycle breakage; a stale `drip-proposal.json` still refuses `PROPOSAL_BINDING_MISMATCH` (correct).
- **D12 Docs.** `runbook.md` gains a short pre-deploy dilutor-swap route note (opener command, `--at content-review` re-entry, entries close at first deploy, reject halts). `check-dilutor-liveness.md` halt guidance names the opener for never-deployed networks (cadence owns deployed sites). `repair-links.md` gets one line: a swap repair's `applied_ideas` records the `dilutor_refresh` idea_id so the `allEvidenced` guard short-circuits on rerun.
- **D13 Never-deployed entry + halted site.** `site-state.ts` transitions unchanged — `writeHaltReasons` already moves a never-deployed row to `halted` and the cycle entry stays `open` (pre-deploy reject behavior the brief names).

## Answers to the design's open questions

- **Smallest `--at content-review` integration:** D7+D8+D9 — verify records the outcome and `dilutors.json` inside its own pass; no new lane or phase.
- **Reject path:** D10 — no-baseline open entries go to `halt_sites`, never `discard_sites`.
- **Applied outcome on the entry:** D7 — `content-verify`'s swap-apply pass records it; `finalize` is never re-run on this route.
- **Choice-hash transition:** D5 — tolerant per-source validity (`unchanged`/`swapped`), same validator used by prepare, finalize and verify.
- **Never-deployed:** D4 — no current snapshot and no completed `09-deploy` entry.
- **Per-consumer audit:** D11.

## Read-first

- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — cycle types and mutators
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` (`cycle_site` def)
- `.claude/skills/write-satellite-content/scripts/{verify-network.ts,finalize-network.ts,update-units.ts,assemble-page.ts,prepare-briefs.ts}` — choice/swap chain
- `.claude/skills/arch-plan-satellite-network/scripts/{dilutor-contract.ts,link-allocator.ts}` — `assertFitCurrent`, `eligibleBySlug`, `pagesHash`, `applyDilutorSwaps`
- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` (`baselineFor`) — the deployed-baseline writer, unchanged
- `.claude/skills/dev-cf-pages-deploy/scripts/{deploy-core.ts,run-network.ts}` + `test/_helpers/network-fixture.ts` — deploy close and hash-identical shortcut
- `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts`, `admin-satellite-discard/scripts/discard-update.ts` + `test/fixture.ts` — gate split and baseline refusal
- `.claude/workspaces/seo/satellite-network/runbook.md`, `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md`, `.claude/skills/write-satellite-content/subroutines/targeted/repair-links.md` — docs
- Fixtures: `write-satellite-content/test/{verify-network.test.ts,finalize-network.test.ts,run-in-process.ts}`, `dev-cf-pages-deploy/test/redeploy-reconcile.test.ts`, `admin-satellite-discard/test/{fixture.ts,reject-branch.test.ts,discard-update.test.ts}`, `workspaces/seo/satellite-network/test/{update-cycle.test.ts,ledger-schema.test.ts}`

## Waves

Every unit's tests are criterion tests; serial-solo is acceptable given shared types but the waves below hold at most 3 disjoint units.

### Wave 1

- **W1.U1 update-cycle lib + ledger schema.** Owns `lib/update-cycle.ts` (`CycleSite` union, `cycleBaseline`, `appendCycleIdeas`, `addOpenCycleSite`), `schemas/ledger.schema.json` (`cycle_site` `oneOf`), `test/update-cycle.test.ts`, `test/ledger-schema.test.ts`. Nothing lands first.
- **W1.U2 deploy close path.** Owns `deploy-core.ts` (`maybeHashIdenticalUpdate` via `cycleBaseline`), `dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` (criterion 5). Depends on U1's `cycleBaseline`. Shared resource: offline cloudflare seams (only this unit uses them).

Wave 1 could also run solo-serial; U2's product file and U1's lib are different paths, but U2's types import U1, so U1 lands first and U2 takes wave 2 in practice.

### Wave 2 (max 3, all depend on W1.U1)

- **W2.U1 opener.** Owns `write-satellite-content/scripts/predeploy-dilutor-swap.ts` (new), `write-satellite-content/test/predeploy-dilutor-swap.test.ts` (new). Needs W1.U1 (`baseline:'none'`, `appendCycleIdeas`, `addOpenCycleSite`). Own test file; no shared resource.
- **W2.U2 verify/finalize swap chain.** Owns `update-units.ts`, `verify-network.ts`, `finalize-network.ts`, `assemble-page.ts`, `prepare-briefs.ts` (signature only), `subroutines/targeted/repair-links.md`, `test/{verify-network.test.ts,finalize-network.test.ts}` (new criterion-4 case + real-order adjustments). Needs W1.U1 types.
- **W2.U3 gate split + discard refusal.** Owns `admin-satellite-reject/scripts/resolve-gate.ts`, `admin-satellite-discard/scripts/discard-update.ts`, `admin-satellite-discard/test/{fixture.ts,reject-branch.test.ts,discard-update.test.ts}`. Needs W1.U1 `cycleBaseline`. Shared resource: the discard fixture — only this unit edits it.

### Wave 3

- **W3.U1 docs + runbook.** Owns `runbook.md`, `check-dilutor-liveness.md`. No code dependency; last so the documented command name is final.

## Criterion → proof

| Criterion | Observation that proves it | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 three-site open | New test `criterion 1` in `predeploy-dilutor-swap.test.ts`: fixture 3 never-deployed sites, failed URL on pages of 2; after one run the ledger holds one open cycle, entries on all 3 (`baseline:'none'`), pending `dilutor_refresh` with intersected `candidate_urls` on the citing sites, empty `ideas` on the third, `affectedSites()` returns all 3, `drip_history`/`drip_state` untouched, stdout names deployed citing sites `not_covered` when present | `bun test .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts -t "criterion 1"` | seconds | opener or cycle-lib change |
| 2 empty candidates | `criterion 2` in the same file: eligible sets leave no candidate → exit 1 naming site+URL, `ledger.json` bytes identical | same file, `-t "criterion 2"` | seconds | candidate rule change |
| 3 second URL appends | `criterion 3`: run opener for URL A then URL B while open → both `dilutor_refresh` ideas pending, first idea's outcome bytes unchanged | same file, `-t "criterion 3"` | seconds | append mutator change |
| 4 real-order swap | New case in `verify-network.test.ts`: pending `dilutor_refresh` on a no-baseline entry; verify pass 1 → `dilutor_choice_stale` repair; write the choice file judged on the OLD body; verify pass 2 → `dilutor_swap_pending` page repair; write swapped body + evidence, run `assembleMain` (real `assemble-page.ts`) → `ASSEMBLY_OK`, weave-manifest row rebound; verify pass 3 → `repairs: []`, outcome `applied` with slugs+URL, `dilutors.json` carries the new URL, no `replace_url` link in the page | `bun test .claude/skills/write-satellite-content/test/verify-network.test.ts -t "dilutor swap"` | seconds | choice transition, apply pass, assemble swap path |
| 5 deploy close | New case in `redeploy-reconcile.test.ts`: `openCycle:'none'` fixture extension; first deploy runs the normal path (one `versions`-free `deploy` call, no `versions upload`/`versions deploy`), entry closes `deployed`; existing `openCycle:'same'`/`'older'` tests keep the flat form proven | `bun test .claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts -t "no-baseline"` | seconds (offline seams) | `cycleBaseline`, deploy finish path |
| 6 reject split | New cases in `reject-branch.test.ts` (no-baseline open site: halt_sites not discard_sites, `halt_reason` written, gate resolved, no snapshot restore, entry stays open) and `discard-update.test.ts` (none-baseline → `UPDATE_BASELINE_MISSING` even with a snapshot present); today's discard tests keep the deployed-baseline arm | `bun test .claude/skills/admin-satellite-discard/test/reject-branch.test.ts -t "no-baseline"` and `bun test .claude/skills/admin-satellite-discard/test/discard-update.test.ts -t "no-baseline"` | seconds | `cycleBaseline`, reject split |
| docs | Both docs name the opener | `grep -l "predeploy-dilutor-swap" .claude/workspaces/seo/satellite-network/runbook.md .claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md` | seconds | doc drift |

Regression coverage kept green by existing tests: flat-entry deploy (`redeploy-reconcile`), cadence `openUpdateCycle` (cadence + `update-cycle.test.ts`), finalize swap semantics (`finalize-network.test.ts`), discard deployed path (`discard-update.test.ts`, `reject-branch.test.ts`), ledger schema (`ledger-schema.test.ts`).

## Red evidence recorded

Tests committed at `fef3dc62e`; every criterion test fails on the pre-implementation code.

- C1-C3 (opener): `error: Cannot find module '../scripts/predeploy-dilutor-swap'` — `check-red-opener` log, run `fb15b5f4`.
- C4 (real-order chain): pass-2 swap repair brief carries `outcome.status 'pending'`, expected `'applied'` — `check-red-criteria-4` log, run `43f1a11b`.
- Cycle lib: `SyntaxError: Export named 'addOpenCycleSite' not found` (whole file red) — same `check-red-cycle-lib` run.
- Ledger schema: `never-deployed cycle site must validate: required baseline_revision/baseline_dist_tree_hash, additionalProperty baseline` — `check-red-cycle-lib`, run in same log.
- C5 (deploy close): `runNetworkDeploy` exits 1 (`HALT: LEDGER_SCHEMA_INVALID` on the `baseline:'none'` entry) — `check-red-criteria-5`, run `54420aab`.
- C6 (reject split): reject exits 1 with `HALT: LEDGER_SCHEMA_INVALID`; discard exits `UPDATE_BASELINE_MISMATCH` instead of `UPDATE_BASELINE_MISSING` — `check-red-criteria-6`, run `2c8cd118`.
- Docs: `grep -l predeploy-dilutor-swap runbook.md check-dilutor-liveness.md` exits 1 (no match) — criterion-7 proof.

Regression arm verified green on the same base run: `redeploy-reconcile` flat-form tests and the existing reject/discard cases were untouched by the seeding path (fixture `openCycle` `'same'`/`'older'` unchanged; reject fixture writes the union only inside the new test).

## Restart boundaries

Serial-friendly: W1.U1 → W1.U2 → W2.U1 → W2.U2 → W2.U3 → W3.U1. Each unit is one commit's worth of product + test changes; the verify-side criterion-4 test is the slowest fixture (a few seconds in-process).
