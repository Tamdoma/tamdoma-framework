# Plan: build-record-no-clock

Leaf for design Q3 (build-input-truth `## Taken`). Brief done-criteria 1–3. Run shape: **serial-solo** — every owned edit lands in one coherent diff (type + schema + parser + writers + literals are mutually dependent; splitting leaves reds), so a single unit holds all paths.

## Decisions

- **D1 — locked surface cut.** `built_at` is deleted from the satellite `BuildRecord` interface, from `build-record.schema.json` (`required` entry and `properties` entry), and from the named-key copy in `parseBuildRecord`. `writeBuildRecord` is unchanged. Design Q3 verbatim; the `.build-published.json` `.build-origin.json` `built_at` surfaces are out of scope and untouched.
- **D2 — parse tolerance by shape, not branch.** `parseBuildRecord` copies named keys only, so a record on disk still carrying `built_at` parses unchanged; no legacy tolerance code is added. Criterion-2 test writes the legacy-shaped record and asserts the parsed value equals the new-shape record and carries no `built_at`.
- **D3 — writers stop writing it.** `render-sites.ts` drops `built_at` from the `BuildRecord` literal; the then-unused `now` plumbing is removed with it (`renderSiteRecorded`'s `now?: string` input field and the `now: options.frozen_time_iso` call argument). `options.frozen_time_iso` itself stays — it still stamps ledger `site-render`/`network-build` entries and `recordPrepassFailure`. `run-satellite-cadence-capture.ts` drops `built_at: now` (its `now` still feeds `deployed_at` and the synthetic ledger update); `regenerate-fixture.ts` drops `built_at: now` (`now` still feeds `deployed_at` and the phase log).
- **D4 — design's open question answered: dist bytes are deterministic.** `run-render-sites.test.ts` "rerender is deterministic (same dist tree hash)" already proves identical inputs yield identical `dist_tree_hash` on this fixture; the deliberate-break run of the new criterion-1 test showed `built_at` as the only record byte that moved between clocks. No second nondeterministic byte source exists inside the record; a future one would turn criterion 1 red at the byte assertion.
- **D5 — criterion-1 boundary.** `renderSites` (real, frozen pooled bundle) → `writeSiteReview` (real, schema-validated) bound to first-render hashes → second `renderSites` under a different `frozen_time_iso` → `reviewFreshness` (real). Implemented as `--second-frozen <iso>` on `render-fixture-run.ts` plus one `run-render-sites.test.ts` case. Chosen over seeding a replay fixture: it exercises the exact writer that produced the bug.
- **D6 — criterion 3 is diff-observed (B).** The leaf's committed surface is the test commit `b26f6884c` plus one product commit over D1–D3 paths only; no `07-build/build-record.json`, `08-review/site-review.json` or `recording/**` path is touched. Committed records on disk keep `built_at` and stay parseable (D2).
- **D7 — no `now` keeps a residual consumer.** After D3, `renderSiteRecorded`'s `now` parameter has no reader; keeping it invites a second clock write back. Remove the parameter and its one call argument rather than leave it dangling.
- **D8 — landing order.** Merges before `one-build-freshness-rule` (its `blocked-by`), after or independent of `finalize-no-clock`; no ordering constraint inside this leaf.

## Read-first

- `.claude/skills/_shared/libraries/build-record.ts` — `BuildRecord`, `parseBuildRecord`, `writeBuildRecord`, `buildRecordFileHash`, `staleBuildInputs`
- `.claude/skills/_shared/libraries/build-record.schema.json` — write-side validation (`additionalProperties: false`, `required`)
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — `reviewFreshness`/`reviewFreshnessSync` (`build_record_hash`, `dist_tree_hash`, `capture_manifest_hash` file-hash comparisons), `writeSiteReview`, `SiteReview`/`ReviewResult`
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `renderSites`, `renderSiteRecorded`, `RenderSitesOptions.frozen_time_iso`
- `.claude/skills/dev-render-satellite/test/render-fixture-run.ts` + `run-render-sites.test.ts` — the render-twice harness and `rerender is deterministic` precedent
- `.claude/workflow/scripts/run-satellite-cadence-capture.ts`, `.claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts` — the two non-renderer writers
- `learnings/LESSONS.md` — read; relevant: `bun test <path>` needs `./` prefix (2026-09-13); Test-Change trailers are one line each in the final trailer block (2026-10-24); "changed halt message sibling test" (2026-11-12) — all `built_at`-literal test files were enumerated by grep across the whole worktree, not just configured checks

## Needed interfaces

None new. Test machinery reuses exported `writeSiteReview`, `reviewFreshness`, `buildRecordPath`/`treeHash`/`sha256` (fixture-ctx).

## File / criterion checklist — wave 1 (single unit, serial-solo)

Owned product paths:
- `.claude/skills/_shared/libraries/build-record.ts` — drop `built_at` field (line ~66) and its `requireString` copy (line ~162)
- `.claude/skills/_shared/libraries/build-record.schema.json` — drop `"built_at"` from `required` and `properties`
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — drop `built_at` literal (line ~515), remove `now?: string` from `renderSiteRecorded` input (~428) and `now: options.frozen_time_iso` at the call (~937)
- `.claude/workflow/scripts/run-satellite-cadence-capture.ts` — drop `built_at: now` (~802)
- `.claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts` — drop `built_at: now` (~213)

Test/literal paths (landed, commit `b26f6884c`): `build-record.test.ts` (literal drop + criterion-2 case); `render-fixture-run.ts` (4 literal drops + `--second-frozen` machinery); `run-render-sites.test.ts` (1 literal drop + criterion-1 case); literal drops in `check-satellite-live-replay.test.ts`, `record-design-step-timing.test.ts`, `unit-path-authority.test.ts`, `manual-gate-entry.test.ts`, `resolve-gate.test.ts`, `homepage-design.test.ts`, `check-site-design-network.test.ts`, `check-site-design.test.ts`, `admin-satellite-discard/test/fixture.ts`, `network-plan.test.ts`, `cast-satellite-status-report/test/run-fixtures.ts`, `design-prep.test.ts`, `dev-cf-pages-deploy` (`deploy-core`, `redeploy-reconcile`, `renderer-deploy-contract`, `_helpers/network-fixture`, `_helpers/site-fixture`), `dilutor-liveness-prepass`, `home-display-freshness`, `jsonld-slot-fill`, `local-qa-answer-attribution`, `package-freeze`, `photo-gate`, `site-address-binding`, `text-gate-fixture`, `variant-assignment`, `test-audit-satellite-network/test/run-fixtures.ts`, `chrome-gate.test.ts`, `write-satellite-publish-cadence/test/run-real-inputs.ts`, `rendered-pairs-test.ts`, `run-fixture-network.ts`.

Docs: no agent or human doc affected. The only `built_at` doc mentions are `.build-published`/`.build-origin` surfaces (`deferred-gates-enable/MUTATIONS.md`, dev-build-astro kit docs — locked exclusion) and the historical `RERECORD.md` re-record note.

## Verification

### Criterion 1 — identical rebuild keeps records byte-identical and reviews fresh

- Test: `run-render-sites.test.ts` → "a rebuild at a later clock keeps build records byte-identical and reviews fresh"
- Command: `bun test --timeout=300000 ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "a rebuild at a later clock"`
- Boundary: real `renderSites` twice over the 4-site fixture network (`frozen_time_iso` 12:00 then 13:00 via `--second-frozen`), real `writeSiteReview` bound to render-1 hashes between runs, real `reviewFreshness` per site after render 2.
- State before: seeded network, sites pinned `1.11.3`; after render 1: records + dist + reviews written. State after: render 2 rewrites records under the later clock; assert `secondRecordBytes === firstRecordBytes` per site and `freshness === "fresh"` for all four sites.
- Failure it catches: any clock- or nondeterminism-written byte in the record (byte diff assertion names it verbatim), and the product failure of #860 — a rebuilt record hashing differently flips `reviewFreshness` to `stale`, marking every rendered review stale.
- Red observed at planning:
  - `check c1-clock-rerender`: `check c1-clock-rerender: 1 …/check-c1-clock-rerender-1795473651738-175135.log` — first render halts `BUILD_RECORD_INVALID: built_at: missing` (seeded pins dropped `built_at`; parser still requires it — removal-path red).
  - `check c1-clock-rerender-break` (temporary `requireString` removal, discarded before commit): `check c1-clock-rerender-break: 1 …/check-c1-clock-rerender-break-1795473691471-212388.log` — byte assertion diff shows `- "built_at": "2026-05-10T12:00:00.000Z"` / `+ "built_at": "2026-05-10T13:00:00.000Z"` per site, and a manual rerun recorded `freshness: stale` ×4 — the exact #860 shape.
- Size: minutes (seed clone + two pooled renders; break run ~4s for the test body after seed reuse).
- Rerun trigger: any change to `build-record.ts`, `build-record.schema.json`, `render-sites.ts`, `satellite-review-records.ts`, or the fixture seed.

Condition checks for C1 (each plan decision against the criterion's stated conditions):
- "at different clocks": second render passes `frozen_time_iso: opts.secondFrozen` (13:00) vs first at `FROZEN` (12:00); the break run's byte diff is the observed clock difference reaching the record today.
- "unchanged inputs": `--second-frozen` performs no mutation between renders; `renderIds` unset → `affectedSites` targets identically.
- "every site's record byte-identical": per-site record-bytes map equality over all four seeded sites.
- "every site's `reviewFreshness` `fresh`": per-site `reviewFreshness` map asserted `["fresh"]×4`; the only kept-state path from decisions to staleness is the record/dist/manifest file hash, and `staleBuildInputs` is not reachable on this boundary (freshness compares the three recorded hashes only). Break-run freshness `stale`×4 is the shown violation.
- Cases a decision could reachably break and their shown-red: the record write itself (break run above) and the review-binding step (a `writeSiteReview` failure surfaces as `first.ok`/`second.ok` or a missing `freshness` map — no separate break needed; it cannot silently pass since the assertions read the produced map).

### Criterion 2 — a record still carrying `built_at` parses

- Test: `build-record.test.ts` → "parseBuildRecord accepts a record that still carries built_at"
- Command: `bun test --timeout=30000 ./.claude/skills/_shared/libraries/build-record.test.ts`
- Boundary: real `parseBuildRecord` over a written record carrying `built_at` (the on-disk shape of every committed fixture record); asserts parsed equals the new-shape record and `"built_at" in parsed === false`.
- Failure it catches: a `requireString`/schema path that still demands or re-emits the field, and any future unknown-key rejection that would strand committed records.
- Red observed: `check c2-legacy-parse`: `check c2-legacy-parse: 1 …/check-c2-legacy-parse-1795473641503-135831.log` — `(fail) parseBuildRecord accepts a record that still carries built_at` with `+ "built_at": "2026-09-27T00:00:00.000Z"` in received; six sibling fails on the same removal path (dropped literal still required by `requireString`), all green after D1.
- Size: seconds. Rerun trigger: any change to `build-record.ts` or its schema.

Condition checks for C2: "a build record on disk that still carries `built_at`" — the case writes exactly the legacy shape through `writeRecord`; a decision rejecting unknown keys fails it, and the old parser fails it as shown.

### Criterion 3 — no committed build record, review record or recording changes

- Proof: the leaf diff (B observes). A-side evidence: test commit `b26f6884c` touched 34 test files only; the product commit touches only the D1–D3 paths above; `git diff --name-only` contains no `07-build/build-record.json`, `08-review/site-review.json`, or `recording/**` path. Not a model-choice criterion.
- Size: seconds. Rerun trigger: the leaf diff itself.

## Implementation notes

- 2026-11-23: `bun test <path>` needs `./` prefix (lesson 2026-09-13); proof commands carry it.
- `bun install` was run in this worktree before the planned checks (`js-yaml` unresolved at first `run-check`).

## Gaps / notes for review

- No `grounding.index` exists (`akrogon.yaml` declares only `issues_repo`; `find` shows none). Grounded instead in `.claude/README.md`'s doc index, the design's own surface list, `learnings/LESSONS.md`, and the live files above.
- The design's Q3 block and the brief agree; no conflict to carry to review.
- `staleBuildInputs`/`buildFreshness` work (Q2) is a different leaf (`one-build-freshness-rule`, `blocked-by` this leaf); no Q2 surface is touched here.
