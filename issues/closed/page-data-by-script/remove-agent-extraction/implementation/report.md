# Implementation report: remove-agent-extraction

Base: `664098bb79` (origin/main at implement end; opened on `5145ea0a4c`, rebased twice — see Refreshes). Committed head: `df1b3fa00` (20 branch commits: 15 implementation, 3 pin corrections, 1 comment fix, 2 trailer-only citation commits). Branch commits: 16 (incl. 3 pin-correction commits).

## Outcome

All 31 pins of `.claude/hooks/tests/removal-pins.test.ts` green on the committed head (`check end-pins: 0`, red at 23-fail/8-pass on unmodified main, `check rae-pins-final-red: 1`). `akrogon verify` green: `verify leaf ccba607077dfc7e5c5614131e12beba480f9160e: green`; the two subsequent trailer-only citation commits are empty, so the verify of the final head df1b3fa00 reuses the receipt (`reuse receipt 4dbbcb25 tree=93552cb8...`) — the tested tree is byte-identical.

## Refreshes

1. Open: 6b79477e -> 5145ea0a4c, clean rebase of the red test commit.
2. Implement end: 5145ea0a4c -> 664098bb79. One conflict in `.claude/skills/_shared/scripts/unit-outcomes.ts` (main added `statSync`/`artifactBytesAt`/`isDirectoryAt` while the leaf deleted `loadAssignments`/`familyEvidence`): resolved keeping both true sides — main's directory-aware artifact reading intact, the leaf's extraction machinery deletion intact; `readdirSync` dropped because its only consumer (`loadAssignments`) is deleted. Typecheck green after resolution.

## Units, waves and commits

W1 (parallel, 3 workers):
- U1 mirror removal — `72e4f817dd` — worker af3de03a cherry-picked. approved-page-data.js + fixture runner + fixture corpus deleted; coverage.md/content-extraction.md mirror steps deleted; approved-render-coverage.test.ts deleted; page-map-data-pairing.test.ts MIGRATED (not deleted — see pin correction 1); pass-verbatim-status-mirror fixture migrated to pass-verbatim-underscore-claim (worker-proven: no underscore-DIRECTORY skip rule exists, verbatim-claim-over-differing-sibling is the real coverage). The offer lane's census/EVIDENCE-CHOICE machinery untouched.
- U2 emdash strip — `8d9405acd8`, `5995a3c82f` — worker 186694ae/f9d0f569 cherry-picked. Dead `_approved` branches out of build-seed/fill-local/route-families; fixture-root-routes moved to spine layout (pure git mv); route-buckets rows repointed.
- U3a outcome evaluator — `9da8dba8c9`, `134a6dd593` — worker 744f5656/aada34fe cherry-picked. extraction-review kind + familyEvidence/loadAssignments + script_families evidence gone; run-unit-outcome-proof seeds exactly satellite-update + rendered-review; run-extract-worker-reads-proof.ts deleted; batch-lane carve-out kept verbatim (worker evidence: batch-lane-fixtures.test.ts L940-1024 pins it for the KEPT offer lane); batch-lane-rewrite tests 7-8 migrated onto synthetic writer state with the same staleness mechanism.

W2 (parallel, 3 workers):
- U5 proof deletions — `8336a4510c`, `9244696012` — worker 2b3701cf/ff267fca cherry-picked. writer-proof.test.ts + fixtures/writer-proof + extract-worker-reads-proof.test.ts deleted; voice-spine rewrite recording stripped of extraction stages (03-extract-1, 07-extract-rewrite-1 + extraction inputs/artifacts); client-voice-spine.test.ts / website-rewrite.test.ts / recording-driver-inputs.test.ts trimmed to writer-side chains (scope gap resolved via worker question — those two files were unowned; A authorized O1 trim); capture-website.ts extraction seeding/capture removed.
- U4a blueprints/orchestrator/docs — `86dd67558e` — worker died mid-pass (provider/transcript truncation) after completing all edits uncommitted; A verified the edits against the brief, fixed the one remaining blocker (contracts-verify phase-route-missing on the re-skilled vacuum phase — added `route: data-extraction-finalize`, the nearest truthful route key since the batch-model execution phase never invokes a skill and `default` is mandate-blocked for parallel_mode: internal; recorded as a model-choice reading in plan.md implementation notes), trimmed the dead script-producer repair branch out of content-extraction-coverage.md, ran the targeted checks green, and committed as cca3558dc.
- U4b checker census-only migration — `146d12c71c`, `9378148da6`, `5007d968d4`, `ca1a8683a9` — worker 44d13e5a/cb40c09f/407cb504/e021a487 cherry-picked. writer-manifest/secondary mode removed from checker + runner; 52 corpus cases: 51 converted to census mode, 1 deleted (mixed-cohort, website-only shape); splitTitleDescription credit carried into census form; extracted-entries-regressions migrated (3 deletes as corpus duplicates with covering cases named in `.temp/u4b/case-table.md` — NOTE: that file went away with the worker worktree; the per-case table content is in the worker's transcript and its commit messages); scope expansion authorized via worker question for joint-step-order/landing-label-coverage (converted) and composition-spine single test + extracted-entries fixture tree / heading-only checker leg (deleted as production-dead for census lanes).

## Pin corrections (planned tests wrong, Test-Change trailers on each)

1. `f33d00d937` — page-map-data-pairing.test.ts is synthetic route-pairing coverage, no extraction recording replay; pin corrected from deletion to mirror-literal absence (U1 migrated the file).
2. `7b03c2c01a` — writer-proof.test.ts is itself deleted by the leaf; pin corrected from content-read to absence.
3. `4d4c26c1ce` — the data-verify pin forbade any `repairs_with` in a 300-char window, geometrically impossible beside the kept component-verify lane's `repairs_with: dev-build-astro`; corrected to the intended `repairs_with: dev-extract-batch` literal.

## Proof results (all on committed head ca1a8683a9 after the final refresh)

- `check end-pins: 0` — removal-pins 31/31 green (criterion proofs 1-7).
- `check end-corpus: 0` — census-only corpus runner, 52 cases pass (criterion 6 kept-lane behavior).
- `check end-outcomes: 0` — unit-outcomes + spine 72 tests (criterion 3 kept kinds).
- `check end-rewrite: 0` — batch-lane-rewrite, website-rewrite, recording-driver-inputs, reader-consistency 41 tests.
- `check end-regressions: 0` — extracted-entries-regressions + converted invokers 25 tests.
- `check end-render-kit: 0` — render-paragraph pairing tests.
- `check end-emdash: 0` — route-buckets 5/5.
- `check end-contracts: 0` — contracts:verify incl. the re-skilled vacuum-phase route validity.
- `check end-decomp: 0` — phase-decomposition-rules + page-data-guidance + page-data-build-entry-docs 59 tests.
- `check end-voice-spine: 0` — client-voice-spine 195 tests (criterion 7 surviving lanes).
- `akrogon verify` green on committed head (writes the check.review receipt). Wall time: minutes (full cheap+core lanes on fresh checkout).

Criterion 2's doc shape is proven by the pins + page-data-build-entry-docs suite (rewrite lane/build entry/repair exits); criterion 4 by pins + contracts. Criterion 5 by pins + phase-decomposition + contracts-verify. The deliberate-break demonstrations from planning (lane pins catch insertion/deletion) stand as the negative evidence.

## Known limitations / unverified criteria

- The live-proof driver `run-unit-outcome-proof.ts` re-recordings (operator-lane `claude -p` runs) were not re-run — they never are in implement; the committed recorded evidence for satellite-update/rendered-review replays green in check-unit-outcome-proof (one pre-existing red there, `stub case seeds byte-identical pre-launch inputs`, reproduces on unmodified base — U3 evidence, verified before the leaf's changes; it is a base red, not caused by this leaf).
- Pre-existing base reds observed, none caused by this leaf: emdash build-seed 5 failures + fill-local 1 failure reproduce on unmodified base (U2 evidence logs captured in worker transcripts); check-unit-outcome-proof stub-case failure as above. `akrogon verify` green means none of these are in the blocking checks or they pass in the fresh-checkout context.
- U1's repo-wide `rg '_approved'` criterion as literally written is unattainable in isolation (negative guards and immutable recordings legitimately carry the literal); the enforced form is the pin suite's per-tree assertions, all green.
- The stale seeding comment in run-internal-gate-function-proof.ts L172 was corrected in ccba607077.

## Lessons / means replacements

No reusable lesson found requiring the lesson rule. Pin corrections and the vacuum-phase route reading are recorded in plan.md `## Implementation notes` and commit trailers.

## Phase-move notes

The implement->check.review move initially refused on the frozen-citation guard: the fixture-tree deletions/migrations (voice-spine recording trees, unit-outcome extraction fixture, composition-spine extracted-entries, census-converted corpus files, render-paragraph kit fixtures) lacked per-path Test-Change citations. Two trailer-only empty commits (`3c5484536a`, `df1b3fa003`) carry the 668 per-path citations with reasons, the sanctioned exception in the citation rule. Leaf is in check.review.

## check.fix round 1 — 2026-11-25 (A)

Input: review-B's `Handed to A` held exactly one item, F2 (B repaired F1/F3/F4 itself in `886329040e`/`4092fd7bb2`). Refresh at pass start rebased the 21 leaf commits onto main `ae5e990b8b` cleanly; a second refresh after the repair found no new main commits. Prior reviewed base `664098bb79`, prior reviewed head `df1b3fa003`; handed-off base `ae5e990b8b`, handed-off head `75477d00e4`.

### F2 — privacy split compared a vendor array no lane produces

Red reproduction on the rejected head (before repair): the real secondary CLI run over the Buffalo snapshot writer page emits `src/data/pages/privacy.json` with keys `slug, route, pageType, meta, content` and no `vendors`; driving the then-current runner with that real output crashed inside `applyPrivacySplit` (`run-fixtures.ts:100`, `.map` on the missing array). Kept: `implementation/check-f2-red-repro-1795594301725-3955488.log` (exit 1).

Repair (one commit `75477d00e4`, contract and proof together per B's handoff):

- `page-assembly.md` privacy split now compares the offer's privacy `content` against the shared page's `content`, matching exactly apart from trailing whitespace. Rationale recorded in plan.md implementation notes: no lane ever emits a structured vendor list (no extract/derive instruction produces one; the real derivation carries `content` only), so the privacy text is the only vendor/purpose declaration in existence and text identity is the mechanical form of the mirror-era intent. Any text difference takes the safe branch: per-offer `src/pages/<slug>/privacy.astro`, `/<slug>/privacy` links, per-offer consent config.
- `run-fixtures.ts` rewritten: the shared privacy data is no longer planted; the runner writes the fixture's writer unit (real writer shape with section markers) and derives the data through the real `extract-template-family.ts --kind secondary` CLI. The comparison model reads `content` on both sides with a typed-shape assert instead of crashing silently. DOC_CONTRACTS literals updated (`vendors`/`purposes` dropped as mechanism words, `src/data/pages/privacy.json` added).
- Fixture converted and renamed `vendor-purpose-split` → `privacy-text-split`: `shared` now supplies the writer markdown body, route and meta; offer legs carry policy `content` strings. Expected outcomes unchanged in kind (offer-a shared, offer-b own). `reporting.test.ts` case names and one comment updated; no expectation changed.

Correction evidence:

- Deliberate break 1 (the defect vector B cited — derivation dropping content): patched `deriveSecondaryPage` to emit empty content → `[FAIL] privacy-text-split: offer-a privacy outcome own !== shared`, `implementation/check-f2-break-content-1795594474588-3966690.log` (exit 1). Reverted byte-identical (git diff empty).
- Deliberate break 2 (product behavior under proof — inverted comparison): `[FAIL] privacy-text-split: offer-a privacy outcome own !== shared`, `implementation/check-f2-break-invert-1795594479671-3967113.log` (exit 1). Reverted.
- Green runs: `implementation/check-f2-runner-green2-1795594485794-3967450.log` (runner, exit 0), `implementation/check-f2-reporting-1795594486477-3967551.log` (runner reporting test, exit 0), `implementation/check-f2-pins-1795594596537-3973368.log` (31 removal pins, exit 0), `implementation/check-f2-typecheck-1795594604311-3973439.log` (hooks typecheck, exit 0).
- `akrogon verify` green on committed head `75477d00e4` — fresh receipt.

Doc updates: `page-assembly.md` privacy split paragraph and validation checklist line, both quoted above. No other doc consumed the `vendors` comparison (repo-wide grep: only the runner's own comments, now rewritten).

Base reds unchanged and untouched by this round.

## check.fix round 2 — 2026-11-25 (A)

Input: review-B's re-check handed two items. Refresh after the repair found no new main commits; base stays `ae5e990b8b`. Handed-off head `69f97b06c6`.

### F2 offer side — real extraction path

Red evidence on the round-1 head: the census (`family-membership.ts` CENSUS_ROUTE_SEGMENT) maps writer stem `privacy-policy` to unit `privacy-policy` at route `/<slug>/privacy`; the retained offer-census fixture records extraction output at `src/offers/offer-a/data/pages/privacy-policy.json` (`manifest.yaml` unit row, `logs/extract-b2.md`) and the committed output carries `content`. Round 1's `privacy.json` offer path exists nowhere in the producer chain.

### F5 — exact-text rule contradicts the shipped contract

Red reproduction on the round-1 head: fixture offer text changed only in the revision-date line still split `own` — `implementation/check-r2-date-only-red-1795595052477-477891.log` (exit 1, `offer-a privacy outcome own !== shared`) — while the landing blueprint (lines 918, 1467) and the base assembly contract share the page whenever vendors and purposes do not differ.

### Repair (one commit `69f97b06c6`, guidance and proof together per the handoff)

- `page-assembly.md`: the assembler reads vendor/purpose declarations in the offer's `src/offers/<slug>/data/pages/privacy-policy.json` and the shared `src/data/pages/privacy.json`, decides by vendor/purpose equivalence — explicitly never text equality, revision dates and wording may differ freely — and records the decision as a parseable `PRIVACY-SPLIT <slug> choice=… vendors=… shared_vendors=…` line in `log_path` (the `EVIDENCE-CHOICE` idiom). Validation checklist updated to the record plus consequences.
- `run-fixtures.ts`: input validation (both files exist at the real paths, nonblank content), decision-record write/read-back/validation, then execution of the recorded consequences. `samePrivacyText` deleted.
- Fixture renamed back to `vendor-purpose-split` and re-keyed: offer legs carry realistic policy prose plus the vendor declarations the assembler reads out of them. Three legs distinguish the triggers — offer-a (identical text, shared), offer-b (differing purposes, own), offer-c (same vendors/purposes, different revision date and entirely different wording, shared). Under round 1's rule offer-c would have split `own`; under the restored contract it shares.
- `removal-pins.test.ts` path assertion corrected to `privacy-policy.json`; `reporting.test.ts` case names restored, one comment corrected.

Correction evidence:

- Deliberate break 1 (shared derivation drops content): `[FAIL] vendor-purpose-split: shared /privacy page data carries no content string` — `implementation/check-r2-break-input-1795595229283-826722.log` (exit 1). Reverted byte-identical.
- Deliberate break 2 (consequence execution inverted): `[FAIL] vendor-purpose-split: offer-a privacy outcome own !== shared` — `implementation/check-r2-break-exec-1795595229574-826826.log` (exit 1). Reverted.
- Green: runner `check-r2-runner-verify-1795595240661-827577.log` (exit 0), reporting test `check-r2-reporting-1795595234854-827266.log`, removal pins `check-r2-pins-1795595254610-832842.log` (31 pass), hooks typecheck `check-r2-typecheck-1795595265004-833057.log`, extraction-checker corpus `check-r2-corpus-1795595276667-833307.log`.
- `akrogon verify` green on committed head `69f97b06c6` — fresh receipt (`check-cheap-1795595329817-841571.log`).

## check.fix round 3 — 2026-11-25 (A)

Input: review-B's round-2 handoff held exactly one item, F6 (B repaired the F5 asymmetry itself in `b38c99d90`). Refresh after the repair found no new main commits; base stays `ae5e990b8b`. Handed-off head `374d29b602`.

### F6 — record grammar could not represent real input

B's evidence: the retained offer-census extraction output (`test/check-extracted-entries/offer-census/output/src/offers/offer-a/data/pages/privacy-policy.json`) is policy markdown naming no vendor; the round-2 grammar requiring two parseable vendor lists rejected a valid recorded decision on that input before applying it (`check-recheck-r2-unnamed-vendor` log), and the grammar carried no reason.

### Repair (one commit `374d29b602`, guidance and proof together)

- `page-assembly.md`: each vendor list is `<name>:<purposes>` entries or the literal `none` when the policy names no vendor — honest record, never an invented declaration. Mandatory nonblank `reason` naming what the two policies declare and why the choice follows. The downstream-reader claim corrected to what exists: the record is the auditable evidence this assembly's validation checklist requires.
- `run-fixtures.ts`: parser accepts `none` on either side and validates a nonblank reason; round-trip assertions strengthened to canonical vendor-string comparison plus exact reason equality.
- Fixture: `reason` added per leg; `offer-d` added carrying the real census artifact text verbatim — no named vendor, `choice: own` since the shared page declares vendors the offer does not.

Correction evidence:

- Deliberate break 1 (shared derivation drops content): red — `implementation/check-r3-break-input-1795595715026-889017.log`. Reverted byte-identical.
- Deliberate break 2 (consequence execution inverted): red — `implementation/check-r3-break-exec-1795595715322-889131.log`. Reverted.
- Record-validation negative (blank reason in a copied fixture): `[FAIL] case: PRIVACY-SPLIT reason is blank` — `implementation/check-r3-blank-reason-red-1795595721224-889414.log` (exit 1); the production fixture passes — `implementation/check-r3-runner-green-1795595721540-889522.log` (exit 0).
- Green: reporting test `check-r3-reporting-1795595722258-889637.log`, removal pins `check-r3-pins-1795595727632-889983.log` (31 pass), hooks typecheck `check-r3-typecheck-1795595735356-890063.log`.
- `akrogon verify` green on committed head `374d29b602` — fresh receipt.
