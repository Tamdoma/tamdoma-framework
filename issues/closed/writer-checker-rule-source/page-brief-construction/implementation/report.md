# Implementation report: page-brief-construction

Serial-solo run (one unit, plan's final wave holds a single unit); no workers,
no grant lines, no sub-briefs.

## Branch

- Prior base `d41fd0ce3f` → new base `ffa7d3117b` after the implement-end
  refresh (main advanced during the pass; rebase applied all three leaf
  commits cleanly).
- Prior head `eda68090c` → committed head `5b9b40871e`.
- Commits on the leaf: `c4911de825` criterion tests (planned, committed at
  planning), `05379d6185` fixture correction, `5b9b40871e` product code.

## Changed files and reasons

- `scripts/page-brief.ts` (new): the one construction, moved verbatim from
  `prepare-briefs.briefJson`; `direction` optional (pre-direction sites);
  `ranked_window` passed in, emitted for `topn_list` only.
- `scripts/prepare-briefs.ts`: `briefJson` delegates to `pageBrief`
  (`windowsBySlug` resolved caller-side); the moved body, `clientLinkFor`,
  `BriefClientLink`, local `HUB_KINDS` and the imports that served only the
  moved code deleted. Prep output is byte-identical (T5).
- `scripts/verify-network.ts`: `pageBriefInputsFor` adapter +
  `briefFieldsFor` (sitemap-first, frontmatter fallback, synthetic
  dilutor_choice fields); `repairBrief` page/choice paths call the
  construction; the copy branch, both synthesized branches, all shared-field
  overrides and `voiceFields` deleted; `loadSite` projects `DilutorEntry`
  rows to `{url,title}` at load so records match the declared map type;
  `main` validation widened to `dilutor_choice` buckets.
- `test/verify-network.test.ts` (commit `05379d6185`): two swap fixtures
  gained the `dilutors.json` row production always writes for a placed
  dilutor — see incident below.

## Incident during implement

First full-suite run on the product diff failed two swap tests
(`dilutor swap repair chain`, `suppressed withdrawn swaps`) with
`ASSEMBLY_FINDING … outbound_link_unplanned`. Cause: assembly's
allowed-target list is `brief.dilutors`; the fixtures modeled the placed
dilutor only in the saved prep brief, a state the link allocator never
produces (every placed link also gets a `dilutors.json` row). The base's
copy branch papered over the fixture gap; the record-sourced field exposed
it. Repaired the fixtures (record, not brief) — one commit with a
`Test-Change:` trailer; no production code adjusted for it.

## Commands and proof results

All proof runs `akrogon run-check --name <label> -- bun test --isolate
./.claude/skills/write-satellite-content/test/<file> -t '<case>'` in the
worktree; logs `implementation/check-pb-*.log` + `capture-pb-*`. Base
red-run evidence recorded in `plan.md` (T1/T2/T4/U1/U2 red, T3 temp-edit
red, T5/U3 green, suite otherwise clean at 785/790).

Post-implementation, on head `5b9b40871e` family (pre-rebase equivalents
noted):

- T1–T4 `pb-v-post`: 4/4 pass — criteria 1–4 green on product code.
- U1+U2 `pb-u-post`: 2/2 pass. U3 `pb-u3-post`: pass.
- T5 `pb-c5-post`: pass — prep bytes identical to the base snapshot.
- T6 deliberate break (`pb-c6-break-t1`, `pb-c6-break-t5`): temp-edited
  `dilutors:` to `[]`; T1 red (expected 10-entry list, got `[]`) and T5 red
  (bytes diverged at the allowlist+… diff), both reverted — criterion 6
  proven.
- Full suite `pb-suite-post` (first run): 788 pass, 2 fail — the fixture
  incident above; `pb-fix-check`: all 9 swap/withdrawn tests pass after the
  fixture correction.
- Full suite `pb-suite-post2`: 790/790 pass on `eda68090c`.
- Full suite `pb-suite-head`: 797/797 pass on `5b9b40871e` (suite grew by
  main's added tests).
- `akrogon verify` on committed head `5b9b40871e`: `verify leaf
  5b9b40871e4f15d668e7fa3e9d0d65bea90b2d26: green` — the `cheap` check
  (install + `framework:verify:cheap` incl. `test:satellite-content`) ran on
  a fresh checkout; receipt written.

## Done-criteria coverage

- C1 dilutors on the synthesized repair path: T1 (`pb-v-post` line 1).
- C2 shared fields from current records, every kind: T2.
- C3 window precedence + no-direction + records refreshed: T3, U1, and the
  saved-brief assertions inside T2.
- C4 all three brief shapes schema-valid: T4 (choice), plus the existing
  `repair-brief-projection` schema assertions (pass inside `pb-suite-head`).
- C5 prep byte-identity: T5 (`pb-c5-post`).
- C6 one change reaches both callers: T6 break outputs above.

## Known limitations

- Unchanged from plan: repair-subroutine consumption of the fuller brief is
  `finding-remedy-records`' real-run scope, not proven here.
- `dilutor_choice` briefs now validate against `page-brief.schema.json`;
  the schema already accepts every emitted field (no schema change).
- No doc or instruction file needed updating: the diff is internal to two
  scripts plus one new module; no `AREA.md` exists for the skill.
