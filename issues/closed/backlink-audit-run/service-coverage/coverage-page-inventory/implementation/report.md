# Implementation report — coverage-page-inventory

## What landed

16 commits on `coverage-page-inventory` over `5d171dbde` (rebased onto the
merged `prior-disavow-lookup` leaf mid-implementation).

- `service-page-coverage.ts`: the counting rule (D1–D6) — `page_inventory`
  from the bound technical pack, phrase matching per taxonomy, `zero`/`one`/
  `covered`/`unavailable` with veto, unclear-marks second pass, seeds/severity
  behind the four gates, `crawl_date` on inventory-backed rows.
- `lib/pull-rebuild.ts`: exported `normalizeLabel` + `DEFAULT_CLUSTER_TAXONOMY`.
- `lib/run-diff.ts` + `libraries/run-diff-contract.md`: `coverage_baseline`
  arm when prior `coverage_findings` lack `crawl_date` (D7).
- Docs: `service-page-coverage.md` rewritten; `target-resolution.md`,
  `whole-skill-analysis.md`, `render-team-report.md`, `render-client-report.md`,
  `findings-consolidate.md`, `SKILL.md` updated (D8).
- Spine machinery (D9): `build-slice-technical-pack.ts`, `replay.ts`
  (`seedTechPack`, `seedUnclearMarks`, parameterized `seedRunAt`/`overlayOutput`),
  `capture-audit.ts` (pack seeded once per consumer, bound into every seeded
  manifest, `tech-pack/findings.json` recorded per session dir), the
  `coverage-page-inventory/target-resolution` capture driver and recording.
- Recordings re-captured under merged machinery: `analysis-happy`,
  `analysis-second`, `review-promote` (3 commits).
- `package.json`: `test:backlink-coverage` covers both coverage test files;
  `skills:typecheck` covers the two new spine scripts.

## Verification

- `bun run test:backlink-coverage` — 25 pass / 0 fail
- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` — 40 pass / 0 fail
- `akrogon run-check --name cheap` — pass (includes spine test + typecheck)
- `akrogon run-check --name rest-b` — pass, zero `(fail)` results
  (`implementation/check-rest-b-1792030769548-1145796.log`)

## Deviations from plan

- Plan note applied: D3 veto math corrected (marks on counted pages can veto
  downward; `covered` vetoes only when a boundary can cross); D9 pack recorded
  tokenized under `tech-pack/` rather than rebuilt (crawl_root embeds the
  absolute path), Robert export host-rewritten to `fixture-heating.test`.
- U1 deviation accepted: precedence `canonical-other → not_live → unresolved
  → counted`; phrase match covers consecutive words within one segment.
- Test expectation fix (`b553d14b7`): `"heating oil delivery slots"` matched
  the `heating` taxonomy entry first; anchor changed to `"fuel oil delivery
  slots"`.
- Rebase onto `5d171dbde` (`prior-disavow-lookup`): recordings re-captured
  under merged machinery (commits `3c7dda393`, `0ab3cf36c`, `eefeda919`);
  `seedTechPack` keeps the upstream call shape `(root, recordingRoot, runId)`.
- Capture worktree needed `bun install` first; first live capture was killed
  by a 120s exec-cell timeout and relaunched detached (`setsid`).

## Notes for check.review

- `canonical.state === "other"` pages are excluded from all three sets
  (deliberate-behavior fork; design accepted).
- `cluster-not-in-taxonomy:<label>` is a new `unavailable` reason not in the
  original design text.
- Dated-crawl seed wording lives in the render docs; the script stores
  `crawl_date` + seed name only.

## check.fix round 1 (2026-10-15)

Reviewed: base `5d171dbde`, head `61a1ee424`. Repaired review-A F1 and
review-B F1–F5. Committed head `d736347ab`.

- **review-A F1**: `package.json` `test:audit-design-impeccable` restored to
  `run-fixtures.ts && bun test ./.claude/skills/test-audit-design-impeccable/test/`;
  `capture.ts` pinned under `skills:typecheck` (plan D10).
- **review-B F1**: `phraseMatchesPath` accepts only consecutive words inside
  one segment; the whole-segment-run acceptance is gone. Reproduction test
  `/ac/repair/` vs `ac repair` was red (`one`) and is green (`zero` + seed).
  Veto test input corrected `/ac/repair/` → `/ac-repair/` under the repair
  exception (was green on old matcher, stays green).
- **review-B F2**: eligibility facts (status/content_type/indexability) that
  are missing now resolve the candidate to `unresolved` before `!live`.
  Reproduction test (missing Status Code) was red (`zero`) and is green
  (`unavailable`, `unresolved-candidate`).
- **review-B F3**: `seedTechPack` in `replay.ts` now derives the pack during
  replay — `build-slice-technical-pack.ts` + `select-technical-pack.ts
  select/verify` for real — instead of restoring recorded bytes.
- **review-B F4**: both render docs gate on `coverage_baseline` field
  presence, matching `diff.coverage_baseline !== undefined`.
- **review-B F5**: new spine test `analyst taxonomy seeds the zero cluster; a
  non-analyst flag never does` loads the target-resolution recording's
  manifest, rebuilds cluster rows through the real rebuild entry, binds a
  pack through the real mapper, and shows the seed present under the
  recorded `analyst` flag and absent under `default` (asserts JSON fields,
  not prose).
- **Re-captures** (`ccfafc924`, `000355555`, `d736347ab`): corrected matcher
  changed live coverage bytes (`ac repair` and `heating repair` no longer
  counted; an agent unclear mark on `/air-conditioning/repair/` now vetoes
  `ac repair`), so all three recordings were re-recorded under the fixed
  machinery.

### Verification after repair

- `bun run test:backlink-coverage` — 27 pass / 0 fail
- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` — 41 pass / 0 fail
- `akrogon run-check --name cheap` — pass (`implementation/check-cheap-1792036300660-3974325.log`)
- `akrogon run-check --name rest-b` — all 44 scripts ran, zero `(fail)`
  (`implementation/check-rest-b-1792035880394-3688692.log`)
- `akrogon verify` — leaf receipt **green** on `d736347ab`

### Deliberate-break and red evidence

- F1 reproduction red on `61a1ee424`: `ac repair` reported `one` for
  `/ac/repair/` (expected `zero`).
- F2 reproduction red on `61a1ee424`: missing-status match reported `zero`
  (expected `unavailable`).
- F5 flag gate: identical run under `default` emits no seed, while `analyst`
  does — the flag is the only difference.

Fix-round head: `21d20f44a` (empty citation commit for the 12 new re-capture
files; verify receipt from `d736347ab` carries — identical tree). Handoff:
`akrogon phase coverage-page-inventory check.review --slot A` → moved
check.review.

## check.fix round 2 (2026-10-15)

B's re-check held F5 open: the seed-gate positive arm overwrote the recorded
flag it claimed to verify. Repair: `runRecordedCoverage()` preserves the
recorded `cluster_taxonomy_source`, asserts it is `"analyst"` before seeding
assertions, and the `default` arm remains the separate break. A rebase onto
`61038b18e` (competitor-brand-names) mid-pass union-merged
`replay.ts`/`capture-audit.ts` (site trees + pack derivation) and dropped my
earlier spine-test edits, which were re-applied; the three recordings were
re-captured under the merged machinery, and a stale `.spec`-absence
assertion was removed (the F3-derived pack legitimately creates `.spec`).

Commits: `80fc7e699` (flag fix + merged machinery), `7d1805ad4` (assertion
drop), re-captures `6649cb0`..`646615535` series (`analysis-happy`,
`analysis-second`, `review-promote`).

### Verification after round 2

- `bun run test:backlink-coverage` — 27/0
- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` — 50/0
- `akrogon run-check --name cheap` — pass (`check-cheap-1792039353310-1179253.log`)
- `akrogon run-check --name rest-b` — all scripts, zero `(fail)` (`check-rest-b-1792039119116-974836.log`)
- `akrogon verify` — leaf receipt **green** on `7d1805ad4`

Handed-off base `5d171dbde` → new base `61038b18e`; reviewed head
`21d20f44a` → repaired head plus two citation commits (final head carries an
identical tree to the verified `7d1805ad4`). Handoff:
`akrogon phase coverage-page-inventory check.review --slot A` → moved
check.review.
