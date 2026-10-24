# Plan: review-case-recorder

Case-directory seeding for the `rendered-review` kind of `run-unit-outcome-proof.ts`, with the
existing stub seed as the first committed case and per-case expected-result checks in both replay
readers. No model call; no grant. Design Q2, leaf scope only.

## Decisions

- D1 — Layout: `rendered-review` moves to a per-case directory:
  `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/<name>/case/` (committed case input)
  plus `<name>/recording/` (the recorded run's evidence.json, handoff.json, log.md,
  seeded-files.json, files/, agent-*.jsonl). The existing recording keeps its bytes and moves to
  `rendered-review/stub/recording/`; the stub case lands at `rendered-review/stub/case/`.
  `extraction-review` and `satellite-update` keep the flat `<kind>/` layout; the replay readers
  enumerate `<kind>/<name>/recording/` only for `rendered-review`. Rationale: cases multiply in
  `review-profile-teeth` (two more committed cases); nesting per case now avoids a second move.
- D2 — Case format, all under `case/`:
  - `case.yaml`: `name`, `network_id`, `reviewed` (site id), `expected: {result: pass|fail,
    p2_fail: {peer, page_kind, region} | null}`. `p2_fail` required when `result: fail`.
  - `review-manifest.yaml` and `_batch-assignments.yaml`: verbatim. Validation requires
    `units[0].unit_id === reviewed`.
  - `network-config.json`: verbatim config including `sites[]`; the recorder rewrites
    `network_id` and `network_dilutor_ledger_path` at seed time.
  - `sites/<site_id>/07-build/dist/**` and `07-build/build-record.json`: verbatim, optional
    (the stub peer omits both, reproducing the recorded empty-hash binding
    `sha256('')=e3b0c44…`). A present `build-record.json` gets `site_id` and `dist_tree_hash`
    rewritten to the computed values.
  - `sites/<site_id>/08-review/capture/`: `manifest.json` verbatim except `site_id`,
    `build_record_hash`, `dist_tree_hash` and every `pages[].captures[].png_sha256`, all
    recomputed from case bytes at seed time; `*.png`/`*.json` capture files verbatim.
  - `sites/<reviewed>/08-review/prior-review.json`: optional; seeded to `site-review.json` with
    `build_record_hash`, `dist_tree_hash`, `capture_manifest_hash` and every
    `p2[].compared_with[].capture_manifest_hash` recomputed. `review_session_id` stays verbatim.
    Presence drives `review_only: true` on the unit.
- D3 — New lib `.claude/workflow/scripts/lib/rendered-review-case.ts` (same layer as
  `lib/session-trace.ts`), exporting:
  - `class RenderedReviewCaseError extends Error` — `field` + detail, message `<field>: <detail>`.
  - `loadRenderedReviewCase(dir: string): RenderedReviewCase` — parses and validates the whole
    case; throws `RenderedReviewCaseError`. Validation refuses on: `case.yaml` malformed,
    `reviewed` absent from `sites/` or config `sites[]`, peer count outside 1..14, reviewed site
    missing `08-review/capture/` (manifest or referenced capture files), capture manifest entries
    referencing absent png/measured_json files, `prior-review.json` `compared_with` naming a site
    not among the peers, `expected` malformed, `expected.p2_fail.peer` not a case peer.
    Stored hash fields are never trusted or cross-checked; every hash is recomputed, which is
    what lets a changed PNG rebind instead of failing the case.
  - `seedRenderedReviewCase(consumerRoot: string, kase: RenderedReviewCase): void` — writes
    `network-config.json` (rewritten fields), each site tree (dist, rewritten build-record,
    capture files, rewritten manifest, rewritten prior-review → `site-review.json`), and returns
    peer manifest hashes for `compared_with` binding. Config `sites[]` is verbatim from
    `network-config.json` (no rewrite) so clone-built cases control the site set.
  - `assertCaseResult(kase: RenderedReviewCase, review: SiteReview): void` — compares
    `review.result` to `expected.result`; on `expected.p2_fail` also requires a `fail` p2 entry at
    the named (page_kind, region) whose `compared_with` contains the peer and whose
    `evidence[].note` or a `findings[].failure` names the peer id. Throws a message naming
    expected and recorded results (e.g. `expected fail p2[u7-peer,home,main] recorded pass`).
- D4 — Driver: `run-unit-outcome-proof.ts` gains `--case <dir>` valid only when `rendered-review`
  is selected; default is the committed stub case
  `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/stub/case`. `seedRendered` and the
  `REV_*` constants/`revJobs`/`seedDistAndBuild`/`seedCaptureTree`/`seedPriorReview` helpers are
  deleted; `KINDS` `rendered-review` entry's `seed` calls `loadRenderedReviewCase` +
  `seedRenderedReviewCase` and builds the same `KindSeed` shape (network rel path derived from
  `case.yaml` `network_id`). Case loading/validation runs in `main()` before
  `createAcceptanceConsumer` and before dry-run printing: `RenderedReviewCaseError` → stderr
  `case '<dir>' refused: <field>: <detail>`, exit 1 — the named pre-launch refusal for both
  dry-run and live paths. `runKind`'s `capture_command` records the resolved `--case` argument;
  `copyEvidenceToFixtures` writes to `rendered-review/<name>/recording/` for the case kind.
  `seedExtraction`/`seedSatellite`, `buildHandoff`, `launchFor`, `snapshotManifest`, `runKind`
  evaluation flow, USAGE text: updated only where the flag and layout require.
- D5 — Expected-result checks live in the replay readers only, never in `runKind` (the recorder
  records what the model produced). `check-unit-outcome-proof.test.ts`: `rendered-review`
  describe enumerates case dirs and, inside the existing materialize+replay test or a new test,
  reads the materialized `site-review.json` (from `recording/files/`), parses it with
  `parseSiteReviewValue`, and calls `assertCaseResult`. `unit-outcome-spine.test.ts` stage 1:
  `replay('rendered-review')` resolves `rendered-review/stub/recording` and a stage-1 test calls
  `assertCaseResult` on the materialized review. Both import the lib lazily inside the tests so
  other kinds' tests are unaffected while the lib is absent.
- D6 — The stub `case/` is generated from the recorded bytes: every seeded input is copied
  verbatim from `stub/recording/files/`; `manifest.json`, `build-record.json`,
  `network-config.json` copies carry the recorded (already correct) hash fields;
  `prior-review.json` is the recorded `site-review.json` with `review_session_id` restored to
  `unit-outcome-seed/u7-judge`, serialized as `JSON.stringify(parseSiteReviewValue(v), null, 2)`
  so seeded output is byte-identical to the original seeder's write. Post-run artifacts are NOT
  case input: `site-review.json` (worker-overwritten), `08-review/unit-outcomes.json`, the worker
  log under `.spec/testing/logs/`, `seeded-files.json`.
- D7 — Fourteen-peer handoff surface confirmed open: the batch unit carries only the reviewed
  site; peers reach the worker via filesystem scan of sibling `*/08-review/capture/manifest.json`
  (subroutine, rendered-satellite-review.md). `UNITS_PER_BATCH`/batch cap is on units, not peers;
  `config.sites[]` holds all 15 ids. No worker-side limit applies.
- D8 — Serial-solo: one wave, one unit (the change is one mechanism; a tests/fixtures split still
  leaves each half unverifiable without the other).

## Read-first

- `.claude/workflow/scripts/run-unit-outcome-proof.ts` — driver; `seedRendered`, `KINDS`,
  `main()` arg parse, `copyEvidenceToFixtures`, `runKind`.
- `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` — replay reader; `replayDir`,
  `materialize`, `loadSeededFiles`, per-kind describe.
- `.claude/hooks/tests/unit-outcome-spine.test.ts` — stage-1 replay reader (`RECORDED_KINDS`,
  `replay`, `materialize`, `withPinnedRoot`).
- `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/` — recorded evidence + `files/`
  mirror (ground truth for the stub case bytes).
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — `SiteReview`, `P2Result`,
  `P2Comparison`, `parseSiteReviewValue`, `hashFileBytes`, `treeHashOrEmpty`.
- `.claude/skills/_shared/libraries/tree-hash.ts` — `treeHashSync`.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` —
  model-facing contract: P2 shape, `compared_with`, evidence naming.
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — review
  manifest/unit shape and the `PrepHalt` error style for named refusals.
- `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/README.md` — rewrite for case layout.
- `.gitignore` lines 52-53 — confirm `**/` negations cover the nested `recording/files/.spec`.

## Needed interfaces

- `loadRenderedReviewCase(dir)` / `seedRenderedReviewCase(root, kase)` / `assertCaseResult(kase,
  review)` / `RenderedReviewCaseError` from
  `.claude/workflow/scripts/lib/rendered-review-case.ts` (D3) — consumed by the driver and both
  replay readers.
- `parseSiteReviewValue` from `_shared/libraries/satellite-review-records.ts` (exists).
- `load`/`dump` from `js-yaml` (exists; `prepare-rendered-review.ts` precedent).

## File/criterion checklist

### Wave 1 (serial-solo, one unit)

U1 owns:

- `.claude/workflow/scripts/lib/rendered-review-case.ts` (new)
- `.claude/workflow/scripts/run-unit-outcome-proof.ts` (`--case`, case seed, validation boundary,
  fixture copy path, header docstring)
- `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` (per-case enumeration, expected-result
  check, new case-machinery tests)
- `.claude/hooks/tests/unit-outcome-spine.test.ts` (stage-1 expected-result check, case-dir
  resolution)
- `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/` (`git mv` of recorded files to
  `stub/recording/`; new `stub/case/` tree; `README.md` rewrite)

| Criterion | Test that proves it | Lives in |
|---|---|---|
| C1 dry-run prints handoff+argv for stub and a built 14-peer case, no session | `dry-run prints handoff and argv for the stub case` + `dry-run prints handoff and argv for a fourteen-peer case` (Bun.spawnSync on the driver, assert exit 0 and handoff/argv content; dry-run structurally cannot launch) | check-unit-outcome-proof.test.ts |
| C2 converted stub reproduces original pre-launch model-facing bytes; existing recording replays | `stub case seeds byte-identical pre-launch inputs` (seed into temp root, per-path byte equality against `recording/files/` seeded inputs; seeded `site-review.json` byte-equal to case `prior-review.json`; post-run paths excluded) + existing per-case replay tests incl. `assertCaseResult` | check-unit-outcome-proof.test.ts (+ spine stage 1) |
| C3 mutated expected fail fails replay naming expected and recorded | `expected fail makes the replay refuse naming expected and recorded` (copy stub case to temp, set `expected.result: fail` + `p2_fail`, call `assertCaseResult` on the recorded review, assert throw names both) | check-unit-outcome-proof.test.ts |
| C4 changed PNG rebinds manifest+prior review; >14 peers / missing reviewed captures refused pre-launch | `changed capture PNG rebinds manifest hash and prior review` + `case refusals name the cause before launch` (15-peer and missing-capture cases via driver dry-run subprocess: exit ≠0, stderr `refused: <field>`) | check-unit-outcome-proof.test.ts |
| C5 extraction-review and satellite-update replay unchanged | existing per-kind replay tests | check-unit-outcome-proof.test.ts + unit-outcome-spine.test.ts |

Docs: `fixtures/unit-outcome/rendered-review/README.md` rewritten for case layout and `--case`;
`run-unit-outcome-proof.ts` and `check-unit-outcome-proof.test.ts` header comments updated. No
agent or human doc under `docs/` or `.claude/skills/` is affected.

## Intended reds (recorded at plan.synthesis)

`akrogon run-check --name check-unit-outcome-proof -- bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts`
→ `check check-unit-outcome-proof: 1 …/check-check-unit-outcome-proof-1792617149863-2859886.log`.
13 pass, 9 fail. Intended reds: C1 both dry-run tests exit 2 (`unknown arg(s): --case`);
C2 `stub case seeds byte-identical pre-launch inputs` module-not-found (`./lib/rendered-review-case`);
C3 `expected fail makes the replay refuse…` module-not-found; C4 `changed capture PNG rebinds…`
module-not-found plus both refusal tests failing on `--case` unknown-arg (proving the refusal
boundary does not exist yet); the replay `snapshot materializes…` test for `rendered-review/stub`
red on the missing case lib. C5 holds: extraction-review and satellite-review replay tests all
pass against the moved fixture.

`akrogon run-check --name unit-outcome-spine -- bun test ./.claude/hooks/tests/unit-outcome-spine.test.ts`
→ `check unit-outcome-spine: 1 …/check-unit-outcome-spine-1792617153873-2860075.log`.
28 pass, 1 fail. Intended red: `recorded kind: rendered-review > stage 1: recorded review result
matches the case expected result` module-not-found; every other stage including rendered-review
stage 3-4 passes against the moved recording.

## Verification (repo runner: `bun test`)

| Criterion | Proof command | Boundary observed | Before → after | Catches | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| C1 | `bun test .claude/workflow/scripts/check-unit-outcome-proof.test.ts` | real driver argv over a real committed case dir and a 14-peer temp case | `--case` unknown-arg exit 2 → exit 0 with handoff JSON + argv printed | flag parse, case wiring, 14-peer acceptance regressions | seconds | driver or lib changes |
| C2 | `bun test .claude/workflow/scripts/check-unit-outcome-proof.test.ts` | seeded temp root vs recorded mirror bytes | seeder wrote from code constants → identical bytes emitted from case files | case/disk drift in any seeded input byte | seconds | case files, lib, recorded fixture changes |
| C3 | `bun test .claude/workflow/scripts/check-unit-outcome-proof.test.ts` | `assertCaseResult` against recorded review under mutated case | check absent → throws naming expected fail tuple and recorded pass | silent accept of verdict drift | seconds | lib or case changes |
| C4 | `bun test .claude/workflow/scripts/check-unit-outcome-proof.test.ts` | seeded manifest/prior-review hashes + driver refusal path | PNG edit invisible to stored hashes → recomputed manifest hash and prior binding move together; oversize/broken cases exit 1 naming field | stale bindings, launching on malformed input | seconds | lib or driver validation changes |
| C5 | `bun test .claude/workflow/scripts/check-unit-outcome-proof.test.ts` and `bun test .claude/hooks/tests/unit-outcome-spine.test.ts` | both replay readers over both unchanged kinds | green → green | reader breakage from the per-case layout | minutes | reader changes |

All commands use the repo's `bun test` runner and `akrogon run-check` for recorded output. No
`merge_checks` addition; no credential, grant, or env value is required (this leaf launches no
model call). No slow-run boundaries.

## Open questions answered

- Design open item "keep the recording at its path or move it under a case subdirectory": moved —
  `rendered-review/stub/recording/`, both readers updated (D1).
- Design open item "confirm the handoff accepts fourteen peer manifests": confirmed — peers are
  discovered by filesystem scan, not the handoff (D7).

## Implementation notes

- 2026-10-21 check.repair: enumerate and replay every rendered-review case in spine stage 1, including case-specific replay state, as brief What 3 requires each case in both replay readers.
