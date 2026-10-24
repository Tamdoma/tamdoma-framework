# Plan: review-profile-teeth

Direct synthesis, `debate: "no"`. Sources: brief.md, design.md, live code at base c0d1796 (all three blockers merged). Grant G2 covers the three case recordings; the shared login proof is already recorded in readiness.yaml. No env values are needed (`akrogon status` shows no `Missing:` lines).

## Decisions

- D1 — Measured shape. `page-measure.mjs` `measureOnce` emits `design_profile: { heading_family, body_family, spacing, radius }` on every `default` capture: computed `fontFamily` of the first `h1,h2,h3` else `body`, computed `fontFamily` of `body`, and `getPropertyValue("--profile-spacing")` / `--profile-radius`. All-empty emits `null` (unprofiled page); any non-empty emits the object (empty members included, so a profiled page missing vars reads as a defect). `page-measure.d.mts` gains the field on `MeasuredPage`; `stubMeasuredJson` in `satellite-site-capture.ts` emits `null`; `CAPTURE_CONTRACT_VERSION` in `prepare-rendered-review.ts` goes `"2"` -> `"3"` so stored requests recapture.
- D2 — Verify's measured halt. New `requireMeasuredProfile(siteRoot, siteId)` in `verify-rendered-review.ts`, run for every config site (affected and peers) after freshness. Tolerant raw read of `07-build/variant-assignment.json`: absent file, absent `renderer_version`, or `profile` null/non-string skips. `loadProfilePool(version)` empty skips (a no-profile renderer has no expectation). Else `profileById` resolves the record; every `default` capture's measured JSON is read and compared by exact string against `fontStack(profile.fonts.heading.family)` (exported from `templates/styles.ts`), `fontStack(profile.fonts.body.family)`, `profile.spacingRem.md + "rem"`, `profile.radiusRem + "rem"`. `design_profile` key absent or null on a profiled site -> `REVIEW_CAPTURE_RECAPTURE` naming site and measured file. A differing value -> `RENDERED_PROFILE_DEFECT` naming `site=<id> url_path=<p> field=<f>`, halting before any envelope like `RENDERED_MODULE_DEFECT`; no repair.
- D3 — Judged-fail record. `ReviewFinding.assignment` gains optional `profile: { peer, page_kind, region, capture_path, peer_capture_path }`. `parseFinding` validates all five non-empty, `page_kind` in `PAGE_KINDS`, `region` in `chrome|main`; `parseSiteReviewValue` then requires a p2 entry with `result: "fail"` at that kind/region whose `compared_with` names `peer`. A `profile` object failing any of this halts `SITE_REVIEW_INVALID` naming `findings[<i>].profile.<field>`. `site-review.schema.json` needs no change (`findings` items are unvalidated). The bound counts assignment findings carrying `profile`, one per site.
- D4 — Bound record. `<site_root>/08-review/judged-repairs.json`: `{ schema: "1.0.0", rounds: [{ cycle_key, gate_handoff_id, peer, page_kind, region, recorded_at }] }`. `cycle_key` = the ledger's last `update_cycles[].cycle_id`, else `null` (first build). Inside `verifyRenderedReview`, after P2 coverage and before `mergeReviewFindings`: a failing review carrying a `profile` finding while `rounds` already holds `cycle_key` halts `REVIEW_PROFILE_BOUND` naming the site, peer and kind/region — pre-envelope, so the failed review stays, no repair is emitted, no STATUS/log writes, and `advance-phase` has no repairs.json bound to that handoff (proven refuse by `advancePhaseCase` mechanics; the spine asserts the halt and absence directly). After a successful envelope write, each such site's round is appended by atomic write.
- D5 — Repair apply. `apply-review-repair.ts` `parseAssignmentItems` validates `profile` (same shape as D3). `applyReviewRepair`: when any item carries `profile`, `loadProfilePool(rendererVersion)` empty halts `REVIEW_PROFILE_UNAVAILABLE` naming site and version with the renderer-upgrade directive; else `pickProfileForSite({ siteId, networkSeed: networkId + "|" + siteId + "|profile-repair", pool, occupied: occupiedProfilesForSite(siteRoot, version) ∪ {currentFile.profile}, mode: siteThemeMode(siteRoot) })` picks the replacement — the site's own recorded profile joins `occupied` so the draw cannot return it. Slots merge unchanged (`mergeRepairSlots` ignores `profile`); the written record keeps `source: "review"` and schema 1.1.0.
- D6 — Rubric. `rendered-satellite-review.md` Step 3 gains the look-alike rule: a pair whose rendered pages look like the same site may be failed even when recorded profile and module ids differ; the reviewer names peer, page kind, region and both capture paths; the finding is `assignment` with `slots: {}` (no module proposal) and `profile` `{peer, page_kind, region, capture_path, peer_capture_path}` — the spreader picks the replacement. Measured `design_profile` is named as compare context, never a fail ground. Findings table gains the profile row.
- D7 — Case-dir extension. `rendered-review-case.ts`: the loader validates optional `prior-review.json` on every site (`site_id` matches dir, `compared_with` ids restricted to the case's other sites); `seedSite` rebinds and seeds each prior as the site's `site-review.json` the way the reviewed site's already works, and copies optional `07-build/variant-assignment.json`, `01-persona/persona.json`, `03-ia/sitemap.json`, and (reviewed only) the remaining full site inputs needed by `renderSites`. `assertCaseResult` extends `expected.p2_fail` to require an `assignment` finding whose `profile` carries `{peer, page_kind, region}` and all-P1-pass on the recorded review.
- D8 — Fifteen-site cases. Two committed case dirs `distinct-15` and `lookalike-15` under `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/<name>/case/`, generated by a committed builder script (real renderer at this leaf's head through `captureSite` on a real Chrome — `CDP_BROWSER_BINARY`/`CHROME_PATH` or `bun playwright install chromium`; site ids `site-1..site-15`). Reviewed site carries full inputs and the full capture set; peers carry assignment + persona + sitemap + slim captures (the compared kinds — `home` plus one shared kind — at P2 widths: 1440 default PNG+JSON, 360 PNG, home 390 menu-open for chrome judging) plus 07-build minimal dist. All sites carry `prior-review.json` with full peer coverage. `distinct-15` expects `result: pass`; `lookalike-15` expects `result: fail` + `p2_fail {peer, page_kind, region}` and is built so one named pair renders look-alike under distinct profile and module ids — same persona family, tokens and chrome strings on the pair, different `header_nav|footer` and `hero|columns` pair draws and different profile draws (P1 stays clean; borderline verdicts are not committed — the pair is tuned until the recorded review fails it, inside the 2-attempt bound per case).
- D9 — Recordings. Under G2: `run-unit-outcome-proof.ts --kind rendered-review --case <dir>` for stub (rubric re-record), `distinct-15`, `lookalike-15` — at most 2 attempts per case, ceiling 9 top-level sessions, stop lines per the grant. Never re-run to change a verdict.
- D10 — Chart spine test `.claude/hooks/tests/satellite-review-spine.test.ts`: per committed case — seed into a temp root (`CLAUDE_PROJECT_DIR` + `TAMDOMA_TEST_SPEC_ROOT` pinned, restored in finally); stage 1 real: `ensureNetworkAssignments` over all 15 site roots asserts no drift, and `renderSites(networkId, [reviewed], {})` reproduces the reviewed site's committed dist (byte-identical tree hash) from committed inputs; stage 2 replay: committed capture files seed verbatim; stage 3 replay: the case's recorded `site-review.json` from `recording/files/` is the reviewed site's review; stage 4 real: ledger written with `update_cycles` marking the reviewed site affected, per-site comparison payloads built by `buildPayload`, then `verifyRenderedReview` — distinct asserts `repairs: []`; lookalike asserts one `assignment` repair carrying `profile`, then `applyReviewRepair` runs the real spreader (assert new profile unheld by peers and different), stub recapture, fresh reviews, second verify passes, a planted second profile fail halts `REVIEW_PROFILE_BOUND` with the failed review kept and no envelope, and a corrupted `design_profile` halts `RENDERED_PROFILE_DEFECT`.
- D11 — `reviewFreshness` needs no change: a repaired site's new capture manifest already staleness-marks every peer review citing the old hash (verified in code; proven by the existing `dispatch` fixture round-trip and the spine's second verify).
- D12 — `advance-phase` needs no change: a halt writes nothing, so the latest gate handoff has no bound `repairs.json` and close refuses ("no repairs.json bound"); assert covered by the bound fixture's envelope-absence check plus spine.
- D13 — Brief/design agreement: none conflicting; design wins where it goes further (named bound halt, slim peer captures, real-renderer captures). Standing limitation kept: per-site quality verdict for an unfinished site is out (B's dissent); borderline look-alike pairs stay unproven and `implementation/report.md` says so.
- D14 — Halt codes added: `RENDERED_PROFILE_DEFECT` (verify), `REVIEW_CAPTURE_RECAPTURE` reused for absent `design_profile`, `REVIEW_PROFILE_BOUND` (verify), `REVIEW_PROFILE_UNAVAILABLE` (apply), `SITE_REVIEW_INVALID` fields `findings[i].profile.*` (parser).

## Read-first paths

- `.claude/skills/_shared/libraries/page-measure.mjs` (`measureOnce`, `EXPR_*`), `page-measure.d.mts`
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` (stub JSON, manifest writer)
- `.claude/skills/_shared/libraries/satellite-review-records.ts` (`ReviewFinding`, `parseFinding`, `parseSiteReviewValue`, `reviewFreshness`), `site-review.schema.json`, `satellite-review-records.test.ts`
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` (per-site loop, `mergeReviewFindings`, envelope/status/log writes), `scripts/prepare-rendered-review.ts` (`CAPTURE_CONTRACT_VERSION`)
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` (Step 2/3/4)
- `.claude/skills/dev-render-satellite/scripts/apply-review-repair.ts` (`parseAssignmentItems`, `mergeRepairSlots`, profile draw), `scripts/variant-assignment.ts` (`pickProfileForSite`, `occupiedProfilesForSite`, `siteThemeMode`), `scripts/profiles.ts` (`loadProfilePool`, `profileById`), `templates/styles.ts` (`fontStack`), `renderers/1.10.2/modules.json`, `profiles.json`
- `.claude/workflow/scripts/lib/rendered-review-case.ts` (loader, `seedSite`, `seedRenderedReviewCase`, `assertCaseResult`), `.claude/workflow/scripts/run-unit-outcome-proof.ts`, `.claude/workflow/scripts/check-unit-outcome-proof.test.ts`
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (`stageReviewNetwork`, `expectVerifyHalt`, `expectRepairHalt`, `writeFreshSiteReview`, `reviewNet`)
- `.claude/hooks/tests/unit-outcome-spine.test.ts` (case enumeration, materialize), `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/stub/` (case layout)
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` (`affectedSites`, cycle_id), `lib/network-paths.ts`; `.claude/skills/_shared/scripts/gate-repairs.ts` (`gateRunDir`)
- `learnings/LESSONS.md` — relevant: 2026-09-29 last-leaf integration (thin real pipeline early; share one function between writer and checker — mirrored by measuredStateFailures precedent and this plan's shared parser/spreader reuse); 2026-09-13 leaf-artifacts belong under the registered checkout's issues/ tree (this file's location).

## Waves

Wave 1 (parallel, disjoint paths):

- U1 contract+measure: `satellite-review-records.ts` (D3 finding shape + cross-field), `satellite-site-capture.ts` + `page-measure.mjs` + `page-measure.d.mts` + `prepare-rendered-review.ts` (D1) — one unit, shared measured-field concern; red tests already committed.
- U2 rubric: `rendered-satellite-review.md` Step 3 + findings table (D6). Doc-only.

Wave 2 (parallel, disjoint product paths; `run-fixtures.ts` is read-only for implementers since its test cases are committed in this commit):

- U3 verify: `verify-rendered-review.ts` (D2 + D4), `templates/styles.ts` (export `fontStack`).
- U4 repair apply: `apply-review-repair.ts` (D5).
- U5 case lib: `rendered-review-case.ts` (D7 loader/seeder/assertCaseResult).

Wave 3:

- U6 case build: committed `build-review-cases.ts` + the two `case/` directories (D8). Depends on U1 measured fields (real captures carry `design_profile`) and U5 (case layout validation/seed), runs the real renderer + real Chrome captures.

Wave 4:

- U7 recordings under G2: `run-unit-outcome-proof.ts --kind rendered-review --case` for `stub`, `distinct-15`, `lookalike-15` (D9). Depends on all product code (recording inputs) and U6.

Wave 5:

- U8 spine test wiring check + any test-shape adjustments discovered while landing U6/U7 (D10). Depends on committed recordings.

Every wave past W2 is serial: each depends on the previous wave's artifacts. With the parallel structure above the run is not serial-solo.

## Criterion proofs

C1 — measured profile mismatch halts naming site/page/field, no repair.
- Tests: `verify-rendered-review.test.ts` `measuredProfileFailures` table (missing block -> 'missing', mismatch -> field-named defect); `run-fixtures.ts` cases `gate-profile-defect-2026-q2` (mismatched `design_profile.heading_family` -> `RENDERED_PROFILE_DEFECT` naming site, url_path, field, envelope absent) and `gate-profile-recapture-2026-q2` (absent `design_profile` -> `REVIEW_CAPTURE_RECAPTURE`).
- Proof command: `akrogon run-check --name c1a-measured-unit -- bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` (seconds) and `akrogon run-check --name c123-fixtures -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (minutes). Rerun on changes to page-measure design_profile emission, verify per-site loop, or capture contract.
- Red evidence: `check c1a-measured-unit: 1` (missing `measuredProfileFailures` export); `check c123-fixtures: 1` (both fixture cases fail, all pre-existing cases pass).

C2 — judged fail becomes a `profile` repair; applying gives an unheld profile, slots unchanged.
- Tests: `run-fixtures.ts` cases `gate-profile-repair-2026-q2` (envelope's assignment repair carries the `profile` object verbatim) and `repair-profile-draw-2026-q2` (apply writes a new pool profile not held by peers and not the old one, `source: 'review'`, slots merged as proposed); `repair-profile-unavailable-2026-q2` (pool-less pinned version -> `REVIEW_PROFILE_UNAVAILABLE` naming renderer upgrade).
- Proof command: same `c123-fixtures` run (minutes). Rerun on apply-review-repair or spreader changes.
- Red evidence: `check c123-fixtures: 1` (all three cases fail).

C3 — second judged fail in one cycle halts with named code, review kept, no advance.
- Tests: `run-fixtures.ts` case `gate-profile-bound-2026-q2` (verify -> apply -> stub recapture -> second profile fail -> `REVIEW_PROFILE_BOUND` naming site, `site-review.json` still failing, no `repairs.json` for the second gate handoff, `judged-repairs.json` still one round; `advancePhaseCase`-equivalent envelope absence proven by the same file check) and `gate-profile-bound-cycle-2026-q2` (a different `cycle_id` re-opens one round).
- Proof command: same `c123-fixtures` run (minutes). Rerun on bound-record logic or envelope write order changes.
- Red evidence: `check c123-fixtures: 1` (both bound cases fail).

C4 — judged fail missing peer/kind/region/either capture path is refused by the parser.
- Tests: `satellite-review-records.test.ts` — one refusal per missing/invalid `findings[i].profile` field (`peer`, `page_kind`, `region`, `capture_path`, `peer_capture_path`), plus refusal when no failed p2 entry matches the tuple, plus acceptance of a complete one.
- Proof command: `akrogon run-check --name c4-parser -- bun test ./.claude/skills/_shared/libraries/satellite-review-records.test.ts` (seconds). Rerun on parser or schema changes.
- Red evidence: `check c4-parser: 1` (all 10 profile-finding tests fail; 32 existing pass).

C5 — recorded distinct case passes; recorded look-alike case fails on the named pair, P1 passing; replays check it.
- Tests: `check-unit-outcome-proof.test.ts` `rendered-review case set` asserts `renderedReviewCaseDirs` yields `distinct-15`, `lookalike-15`, `stub`; the existing replay describe then checks each recording's review against `case.yaml.expected` (extended `assertCaseResult` proves the profile finding + all-P1-pass for the fail case); `unit-outcome-spine.test.ts` stage 1 replay covers the same recordings.
- Proof command: `akrogon run-check --name c5-case-dirs -- bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts` (seconds). Model-facing inputs (rerun trigger): `rendered-satellite-review.md`, the pin in `run-unit-outcome-proof.ts`, and each case's bytes — a change to any re-records the affected case under the same bound and replays `check-unit-outcome-proof` (the standing-design recorded-output rule).
- Red evidence: `check c5-case-dirs: 1` (`rendered-review case set` fails; `distinct-15` and `lookalike-15` absent).

C6 — stub case re-recorded for the rubric change; replay passes.
- Tests: `check-unit-outcome-proof.test.ts` `recording revisions pin the current rubric` asserts each rendered-review recording's `evidence.json` `source_revision` contains the worktree's current `rendered-satellite-review.md` blob (`git show <rev>:<rubric-path>` byte-compared to the worktree file) — after the D6 rubric edit the stub's old blob differs until re-recorded. Replay of stub then passes through the same file's describe.
- Proof command: same `c5-case-dirs` run (seconds). Rerun on rubric edits (the test itself is the staleness tripwire).
- Red evidence: green at base by construction (the rubric is unchanged); its red lands the moment the U2 rubric edit commits, and clears on the U7 stub re-record.

C7 — chart spine stages run under `bun run hooks:selftest`, spreader and verify real.
- Tests: `.claude/hooks/tests/satellite-review-spine.test.ts` (D10) — real `ensureNetworkAssignments`, `renderSites` byte-identical reproduction, `verifyRenderedReview` (distinct pass; lookalike repair emit), real `pickProfileForSite` apply, bound halt, measured-defect halt.
- Proof command: `akrogon run-check --name c7-spine -- bun test --timeout=30000 ./.claude/hooks/tests/satellite-review-spine.test.ts` (seconds-to-minutes; single `renderSites` call is the slow stage). Rerun on any spine stage's code (assignment spreader, render, capture, verify, repair).
- Red evidence: `check c7-spine: 1` (`profiled rendered-review cases exist for the spine` fails; no case dirs yet).

## Doc surface

Affected agent/human docs (one line each): `rendered-satellite-review.md` (Step 3 + findings table — edited). `dev-render-satellite/kit/quickref.md` gains one line noting the verify measured-profile halt and the profile repair route; `satellite-network-v2.md` is untouched (the bound is a verify halt inside `network-review-verify`, which the blueprint's gate text already covers). No other doc is affected.

## Risks

- R1 — Real-Chrome captures for case build: host needs `CDP_BROWSER_BINARY` or `bun playwright install chromium` (Playwright cache here is version-skewed). Builder fails loudly; fix is env, not code.
- R2 — `runPerNetwork` inside verify reads seeded `site-review.json` under the stricter parser: peers' prior reviews must parse (all-P2-pass + empty p1/findings is schema-valid). Builder asserts it by seeding every site.
- R3 — Look-alike tuning: the pair may read "different" to the model. Bound is 2 recording attempts; the case builder iterates captures locally (free) before any paid launch, so tuning costs no grant sessions.
- R4 — Bound file lives on artifact roots: `writeJsonAtomic` per site; a halt mid-batch leaves already-written rounds, which is correct (their repairs were emitted).
- R5 — Serial waves 3–5 make this a slow-run leaf; restart boundaries: U6 rebuild re-runs `build-review-cases.ts` (idempotent overwrites), U7 re-runs only the missing recording dirs under the same 2-attempt bound, U8 is test-only.

## Decision log addendum — operator rulings after check.review (2026-10-22)

- D14 — Criterion 5 narrowed: the look-alike half of brief item 5 and criterion 5 is withdrawn. Three recorded sessions (`cb50e0ce`, `3527a745`, `4d741643`) and a local pixel measurement (commit `31901615b`, ~2.5% RMSE on the best distinct-draw pair) established that renderer 1.10.2's module inventory cannot produce a distinct-draw pair the judge reads as identical; the only visually identical pair requires shared modules. The rubric's look-alike rule stands as written (apply it when the input occurs); the distinct fifteen-site case and the stub re-record remain criterion 5's proof.
- D15 — lookalike-15 removed from the committed proof set: case, recordings, and replay assertions deleted together with code added only to serve them (builder's pair branches); its expectations were not rewritten to fit a recorded verdict. History retained in `implementation/report.md` and `implementation/lookalike-15-attempt-history/`.
