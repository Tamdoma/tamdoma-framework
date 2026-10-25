# Plan: verify-dedup-guard

Debate is off (`debate: no`); synthesized directly from brief and design. No `Open for the plan:` questions in the design; none invented.

## Decisions

- D1 — Dedup scope is the `framework:verify` closure, not lanes. The check counts every effective (non-pure-composition) script's `bun run` references inside the union of the `framework:verify:cheap` + `framework:verify:core` closures: membership is measured per alias as total token references across all members of the union closure, because a script reached once but `bun run`-named twice still runs twice. Composition aliases (`bun run`-only bodies: rest lanes, core) are exempt per the file's existing `isCompositionAlias` rule. Names the duplicate in `name via referrers` form. Claims nothing about nested subprocess work (lanes-and-guard 2a).
- D2 — File double-reach is checked over the union closure too. The existing `coreCoverage` machinery moves from `framework:verify:core` only to `framework:verify` so a file hit by a cheap alias and by `hooks:selftest`'s directory glob conflicts. The existing core-only test stays; a union-level test is added.
- D3 — `--path-ignore-patterns` parsed per script, repeatable, both `=` and space forms (verified: space form works on this host, value is consumed). Patterns match `Bun.Glob(pattern).match(relPath)` on `./`-normalized cwd-relative paths (verified: `**/a.test.ts`, `a.test.ts`, `buntf/a.test.ts` match against `bun test` from the repo root; absolute and `./`-prefixed patterns do not). Applies to explicit file args too (verified: an ignored explicit arg runs zero files). Not applying it to name-filter tokens that resolve to neither file nor directory — those stay non-paths.
- D4 — `hooks:selftest` gains `--path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts` (cwd-relative form without `./`, matching how bun resolves patterns). Cheap's explicit `test:backlink-audit-spine` entry is the single kept reach.
- D5 — Remove `test:backlink-promotion-map` from `framework:verify:rest-b`; cheap copy stays (leaf gate). The `expect(restB).toContain('test:backlink-promotion-map')` pin is deleted (superseded by the union once-ness property, per design); the `not.toContain('test:variant-parity')` pin and all other exact-name pins stay for verify-lanes-rebalance.
- D6 — `testing.md` gains the merge-owner duty verbatim in scope: at each merge the merge owner reads the completed run's slowest scripts and new `akrogon flaky` entries and records any new cost or flip with its log in the merge report. Placed beside the Cheaper-proof rule. No cost table, no seconds ceiling (rejected 2a).
- D7 — `akrogon status verify-dedup-guard` shows no `Missing:` env lines; no credentials named by the design. No blockers.

## Read-first paths

- `package.json` — `framework:verify*` script bodies (the owned edit surface).
- `.claude/hooks/tests/verify-aliases.test.ts` — traversal, `expandScriptFiles`, `coreCoverage`, `findConflicts`, lane pins.
- `.claude/workflow/scripts/contracts-verify.ts` — `reachableScriptNames` (read-only reference for traversal semantics; not edited).
- `.claude/guides/testing.md` — Cheaper-proof rule (doc edit surface).
- `docs/reference-index.md`, `learnings/LESSONS.md` — grounding. Relevant lesson: a docs gate keyed to one sentence misses a second stale claim (2026-09-26) → the doc test keys on the three duty elements, not one long string.

## Interfaces

All inside `verify-aliases.test.ts` (checker machinery is the leaf's product):

- `scriptReachCounts(scripts, root): Map<string, {count, via}>` — per member of `reachableScriptNames`, each `bun run` token occurrence (`directTokens`) counts one reach of the named script.
- `findAliasConflicts(scripts, roots): string[]` — sums `scriptReachCounts` across roots; emits `name reached N times via refA, refB` for effective names with count > 1.
- `bunTestInvocations(body): {paths, ignorePatterns}[]` — replaces `bunTestPathArgs`; per `bun test` segment collects path args plus repeatable `--path-ignore-patterns` in `=` and space forms. `expandScriptFiles` filters explicit files and directory listings through `Bun.Glob(pattern).match(normalized entry)`.

## Waves

### Wave 1

- U1 (owns `package.json`, `.claude/hooks/tests/verify-aliases.test.ts`): add dedup machinery + tests (commit 1, red); then dedup package.json + remove stale rest-b pin context (commit 2, green). No shared test resource; no prerequisites.
- U2 (owns `.claude/guides/testing.md`): merge-owner duty paragraph (commit 2 or own commit). Disjoint paths, no shared resource — could share Wave 1; kept separate only for commit clarity, not a dependency.

## Criteria → proof

C1 (each of `test:backlink-promotion-map`, `test:backlink-audit-spine` runs once per `framework:verify`; cheap copies kept; selftest stops reaching spine via `--path-ignore-patterns`):

- New tests in `verify-aliases.test.ts`:
  - `no executable check alias is reached twice across cheap+core` — counts alias references over the union closure; red today on `test:backlink-promotion-map` (live double-reach). Observation boundary: package.json script bodies; product failure caught: a script scheduled under two stage members. Command: `bun test ./.claude/hooks/tests/verify-aliases.test.ts` (file-level; existing alias). Size: seconds. Rerun: any `framework:verify*` edit.
  - `no test file sits under two scripts across cheap+core` — `findConflicts(coreCoverage(current, 'framework:verify', worktreeTree))`; red today on `backlink-audit-spine.test.ts: hooks:selftest, test:backlink-audit-spine` AND promotion-map via cheap+rest-b (promotion-map also visible at file level since cheap's alias names the file directly). Same command/size.
  - `hooks:selftest expansion excludes the spine file via --path-ignore-patterns` — `expandScriptFiles(current.scripts, 'hooks:selftest', worktreeTree)` excludes the spine entry while `test:backlink-audit-spine` still expands to it (cheap copy kept). Red until package.json gains the flag.
- Fixture tests of the machinery:
  - alias reached once via cheap member and once via a core member → `findAliasConflicts` emits `dup-name via ...` naming it (planted).
  - file under two scripts across two roots → conflict line names file + both scripts (planted).
  - `--path-ignore-patterns` honored: `=` form, repeated flags, space form, explicit-file arg ignored (planted fixtures against `expandScriptFiles`).
  - doc test for C3 (below) also in this file run.

C2 (planted second reach turns verify-aliases red naming the duplicate; file expansion honors the ignore pattern; reads package.json + test dirs; pins no lane name or member count): proven by the same run — fixture tests are the planted-reach proof; live tests prove it goes red on real duplicates; all synthetic manifests use renamed lanes (`lane-a`/`core`) so no lane pin. Command: same file run, seconds.

C3 (`testing.md` states the merge-owner duty): proof is direct review evidence — the reviewer inspects `.claude/guides/testing.md` at the reviewed head against the criterion (owner named, slowest-scripts read, `akrogon flaky`, merge-report recording). ~Corrected during check.fix: the planned substring gate in `verify-aliases.test.ts` violated check-issue's prohibition on prose-wording tests (a synonym rewrite would fail while preserving the duty), so the mechanical gate was removed; the doc text itself is verified by reading. Command recorded below in the report's correction entry.

No criterion needs new proof machinery: `bun test` + `akrogon run-check` exist; no env values, no outside calls, no paid actions, no restart boundaries.

## Red results at plan.synthesis

`check dedup-tests-red: 1` — log `implementation/check-dedup-tests-red-1792865530056-1145834.log` (23 pass, 4 fail), all reds are this leaf's missing product behavior:

- `no executable check alias is reached twice across cheap+core` → `test:backlink-promotion-map reached 2 times via framework:verify:cheap, framework:verify:rest-b` (C1/C2 alias half).
- `no test file is reached twice across cheap+core scripts` → `.claude/hooks/tests/backlink-audit-spine.test.ts: hooks:selftest, test:backlink-audit-spine` (C1 spine half).
- `hooks:selftest leaves the spine file to its cheap alias via --path-ignore-patterns` → selftest expansion still contains the spine (flag not yet on the entry).
- `testing.md assigns the merge owner a run-cost and flaky duty` → no `merge owner` text yet (C3).

Fixture tests (planted alias double-reach, planted file double-reach across two roots, ignore-pattern forms, core-only conflict detector) pass: they prove the new machinery detects planted duplicates.

## Implementation notes

- 2026-10-25: F3 repairs Q5's required cause removal by releasing the ephemeral print-plan consumer in the driver on success or failure, leaving the test teardown only small fixtures and restoring its default hook timeout; the real print-plan CLI case proves the consumer is absent on exit.
