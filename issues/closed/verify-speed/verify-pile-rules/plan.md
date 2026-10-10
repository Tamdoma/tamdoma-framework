# Plan: verify-pile-rules

Direct synthesis (debate off). Brief and design agree; design wins where wording differs.

## Decisions

- D1: Remove `test:content-prep-live-plan`, `test:satellite-ledger-write-paths`, `test:satellite-ledger-instructions`, `test:satellite-ledger-concurrency` from the `framework:verify:core` composition only. Keep all four script entries runnable standalone.
- D2: Prove criteria 2 and 3 in `.claude/hooks/tests/verify-aliases.test.ts` under `hooks:selftest`, one new assertion each, each shown failing on a planted break before landing green.
- D3: The once-per-file assertion expands the `bun test` path arguments of every core script to test files, including mixed `&&` commands such as `test:variant-review` where `bun test` is the fourth segment. Failure names the file and both scripts.
- D4: The base-closure test is rewritten in the same commit as the D1 removal (the old script-name comparison turns red on the removal alone): a dropped script's test files expand against the `AKROGON_BASE` tree, current coverage expands against the working tree, and script-name closure stays for scripts that are not `bun test`.
- D5: The cheaper-proof rule lives in new `.claude/guides/testing.md`, linked from the Guides line of `docs/reference-index.md`.
- D6: `disallowedFiles` and `DISALLOWED_ASSET_EXT` move to a sibling module that `review-variants.mjs` imports, because importing the script runs its CLI.
- D7: The new filesystem-level test sits directly under `.claude/skills/test-audit-design-impeccable/test/`, already run by `test:audit-design-impeccable`. No core script is added.
- D8: The `otf-asset` self-test case and its fixture dir `test/variant-review-fixtures/otf-asset/` are removed; nothing else references that dir.
- D9: No size/time manifest, no admission file, no pass-history deletion, no test-count assertion. Out of scope per design.
- D10: Sibling `verify-lanes` rewrites `framework:verify:core` into lanes. Whichever lands second rebases: the four D1 names come out of whichever list holds them.

## Read first

- `docs/reference-index.md` (grounding index; Guides line owns the D5 link)
- `package.json` (`framework:verify:core` line, the four D1 scripts, `test:satellite-content`, `test:satellite-network`, `test:audit-design-impeccable`, `test:variant-review`)
- `.claude/hooks/tests/verify-aliases.test.ts` (`effectiveSteps`, `isCompositionAlias`, base-closure test)
- `.claude/workflow/scripts/contracts-verify.ts` (`reachableScriptNames`, `collectFrameworkVerifyEvidence`)
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` (lines 48, 79-93, 254, CLI entry at file end)
- `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md` (area commands and patterns)
- `learnings/LESSONS.md`: 2026-09-13 `bun test` path needs `./` prefix; 2026-09-26 doc gate misses second changed claim (grep every claim on a touched surface)

## Needed interfaces

- `reachableScriptNames(scripts, rootScript)` in `contracts-verify.ts`: transitively resolves `bun run` lists; reuse for core-script enumeration.
- `effectiveSteps` / `isCompositionAlias` in `verify-aliases.test.ts`: extend, not replace; composition aliases stay transparent.
- `disallowedFiles(variantsDir)` in `review-variants.mjs`: keeps its signature and sorted variant-relative output; moves to the sibling module unchanged.
- `test:audit-design-impeccable` body: `bun .../run-fixtures.ts && bun test ./.claude/skills/test-audit-design-impeccable/test/`; a new `*.test.ts` directly in `test/` is picked up with no script change.

## Checklist

### Wave 1 (U1, U2, U3: disjoint paths, no shared test resource, no ordering)

- U1 core composition plus alias checks, criteria 1-3. Owns `package.json` (`framework:verify:core` line only) and `.claude/hooks/tests/verify-aliases.test.ts`. Shared test resource: none (uses `hooks:selftest`, `hooks:parity`). Prereqs: none.
  - [ ] C1: four D1 names gone from `framework:verify:core`; each of the four test files still reached by exactly one core script (`prepare-briefs-live-plan.test.ts` via `test:satellite-content`; the three ledger files via `test:satellite-network`); the four scripts still exist and run standalone.
  - [ ] C2: new assertion fails a core setup where one test file sits under two core scripts, naming file and both scripts; shown red on a planted double-coverage, then green.
  - [ ] C3: rewritten closure test fails a core setup where a dropped script's test files are reached by no remaining core script; shown red on a planted drop, then green.
- U2 cheaper-proof rule doc, criterion 4. Owns `.claude/guides/testing.md` (new) and `docs/reference-index.md` (Guides line only). Shared test resource: none. Prereqs: none.
  - [ ] C4: `testing.md` states the rule: a check moved out of a slower test names the cheaper test that now proves it and shows that test failing on a planted defect; a leaf that raises a heavy suite's time pastes the sorted `Done in` lines of its run into its plan. `docs/reference-index.md` Guides line links the new file.
- U3 variant-review move, criterion 5. Owns `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` (import + case removal), the new sibling module for `disallowedFiles`/`DISALLOWED_ASSET_EXT`, the new filesystem-level test under `.claude/skills/test-audit-design-impeccable/test/`, and deletion of `test/variant-review-fixtures/otf-asset/`. Shared test resource: none (uses `test:audit-design-impeccable`, `test:variant-review`). Prereqs: none.
  - [ ] C5: self-test has no `otf-asset` case; new test proves `.otf`, `.ttf`, `.eot` anywhere under a variants dir's `assets/` subtree are reported as disallowed with variant-relative paths, and fails when the extension check is broken (shown red on a planted break, then green).

## Docs affected

- `.claude/guides/testing.md`: new file stating the cheaper-proof rule (criterion 4 deliverable).
- `docs/reference-index.md`: Guides line gains the `testing.md` link.
- No agent doc enumerates the `otf-asset` case (no `.md` under `.claude/` references it); no SKILL.md change needed. Implement re-greps before landing.

## Verification

Concrete scenario for C1: today `prepare-briefs-live-plan.test.ts` runs under both `test:content-prep-live-plan` and `test:satellite-content` (broad dir run); after U1 it runs only under `test:satellite-content`. Same shape for the three ledger files under `test:satellite-network`.

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| C1 composition | `grep -o 'test:content-prep-live-plan\|test:satellite-ledger-[a-z-]*' package.json` shows the four names only in their own script entries, not in `framework:verify:core`; plus `bun run hooks:selftest` green (closure test) | a D1 name left in core, or a test file unreachable | minutes | any `package.json` core-list edit |
| C1 standalone | `bun run test:content-prep-live-plan`, `bun run test:satellite-ledger-write-paths`, `bun run test:satellite-ledger-instructions`, `bun run test:satellite-ledger-concurrency` each exit 0 | a kept script broken by the composition edit | minutes | same as above |
| C2 | planted break: temp fixture (or temp core-list edit) with one file under two scripts makes the new assertion fail naming file and both scripts; reverted to green under `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` | double-run reintroduced silently | seconds | any `verify-aliases.test.ts` edit |
| C3 | planted break: temp removal of a script whose files have no other coverage makes the closure test fail; reverted to green under the same file-scoped run | dropped script orphans test files | seconds | same as above |
| C4 | `grep -n 'cheaper' .claude/guides/testing.md docs/reference-index.md` plus a human read of the rule text | rule missing, misworded, or unlinked | seconds | any U2 file edit |
| C5 new test | `bun test ./.claude/skills/test-audit-design-impeccable/test/<new-file>` green; planted break of the extension set red; `bun run test:audit-design-impeccable` green | new test not picked up by core, or assertion vacuous | seconds for file run, minutes for suite | any U3 file edit |
| C5 self-test | `bun run test:variant-review` green with no `otf-asset` line in output; `grep -rn otf-asset` over the skill finds nothing | case left behind, or removal broke the self-test | minutes (browser) | any `review-variants.mjs` edit |

No whole `framework:verify` run is required: the brief names no whole-suite gate, so this plan proves each criterion with the leaf's own tests plus `hooks:selftest` / `hooks:parity`. No restart boundaries needed; the slowest proof is the browser `test:variant-review` self-test at minutes, single sitting, and it shrinks under this leaf.

This leaf lowers heavy-suite time (one fewer browser case; one fast filesystem test added), so the D5 paste-the-`Done in`-lines clause does not trigger here.

## Credentials

None. The design names no variables, `readiness.yaml` has no inputs, and `akrogon status verify-pile-rules` shows no `Missing:` lines.

## Implementation notes (2026-10-08)

- D3 scope is core scripts only: `csp-spine.test.ts` sits under `hooks:selftest` (fast) and `test:csp-spine` (core) at base, so a fast-plus-core scope would start red. The once-per-file assertion expands `framework:verify:core` reachable scripts only.
- D2 test file is checksum-pinned: `.claude/hooks/checksums.json` covers `.claude/hooks/tests/`, so U1 regenerates it after the final test edit and verifies only the touched entry's hash.
- Fifth double-run found live (2026-10-08): `refine-freshness.test.ts` sits under `test:variant-plan` (dir run) and `test:variant-review` (explicit-file fourth segment). The guard in D3 cannot land green without resolving it, so U1 also drops the redundant explicit-file segment from the `test:variant-review` body; the file stays covered by the broad dir run. Recorded for review: brief criterion 1 names four files, the live tree had five.

## Open limitation

The once-per-file check covers only `bun test` path arguments of core scripts. Non-`bun test` runners (`node --self-test` scripts, `playwright test` specs) keep script-name closure only, so a future double-run through two custom runners would not be caught. Extending coverage there is future work, not this leaf.
