# Position

The implementation should ship one self-contained TypeScript file at `.claude/hooks/scripts/scan-skill-shape.ts`, a sibling fixture-based test at `.claude/hooks/tests/test-scan-skill-shape.ts`, an extension of `## Migration Status` in the umbrella tracker to add the `line-budget` column, and three small wiring/documentation edits (`package.json`, `.claude/workflow/skill-shape-contract.md`, `.claude/hooks/README.md`). The scanner is read-only, has no runtime dependencies beyond `js-yaml` (already declared), and re-uses no shared helpers because none of the existing scripts/validators implement a skill-walker — adding a future shared helper is an explicit non-goal of this issue.

The implementation should follow a strict build order: (1) write the scanner against in-tree fixtures only, (2) write the tests, (3) migrate the tracker schema in one focused edit so the live repo passes the scanner immediately, (4) wire `skills:scan` into `framework:verify`, (5) add the documentation cross-references, (6) run the manual smoke matrix. Reordering this — for example, wiring `framework:verify` before the tracker migrates — guarantees one broken intermediate state where `bun run framework:verify` fails for any contributor who pulls the partial change.

The position is execution-ready against the synthesis: every fork was resolved in the planning phase. My implementation position adds (a) concrete code organization for the single-file scanner, (b) explicit parser contracts for the two markdown-table consumers (tracker `## Migration Status` and skill `## Subroutines`), (c) precise regex anchors for the singular-residue and leaf-static checks so they cannot false-trigger on prose, and (d) a fixture strategy that isolates tests from the live repo while keeping a single live-tracker integration assertion as schema-drift detection.

# Recommended Direction

## Code organization

One file. No sub-module. The script is < 800 lines including types, parser helpers, and CLI; splitting it into multiple files moves complexity into the import graph for no readability gain. Match the layout of `verify-astro-checksums.ts`: shebang, JSDoc header with purpose + usage, named TypeScript interfaces at the top, pure pass functions in the middle, a `main()` at the bottom that handles `--json` and exit codes.

Internal section order inside `scan-skill-shape.ts`:

1. `#!/usr/bin/env bun` shebang and JSDoc header (purpose, inputs, outputs, performance budget, exit codes).
2. Imports: `fs`, `path`, `js-yaml`. No imports from `validation/` — none of those helpers fit.
3. Type definitions: `Skill`, `Subroutine`, `CatalogRow`, `TrackerRow`, `ShapeChecks`, `Finding`, `ScanReport`.
4. Constants: thresholds (`HARD_THRESHOLD = 500`), root paths, status enum.
5. Pure helpers grouped by concern:
   - File-system walk (`walkSkills`, `walkSubroutines`).
   - Parsers (`parseTrackerTable`, `parseCatalogTable`, `parseSubroutineFile`).
   - Check functions (`checkSize`, `checkCatalogPresence`, `checkIdSurjection`, `checkPluralFieldVisibility`, `checkSingularResidue`, `checkLeafStatic`).
   - Reporters (`renderHumanReport`, `renderJsonReport`).
6. `main()` that orchestrates load → check → render → exit.

No exported functions. The script is a closed CLI; tests invoke `main()` via `bun ... --json` and parse stdout.

## Tracker parser contract (strict)

The `## Migration Status` parser must be hand-rolled, not regex-from-text. The exact contract:

1. Locate the H2 heading whose text equals `Migration Status`. Fail exit 2 if absent.
2. After the heading, find the first markdown table: a line starting with `|` whose next line starts with `|` and contains only `-`, `:`, ` `, and `|` characters.
3. Split the header row on `|`, trim each cell, drop leading/trailing empties. Required cell sequence, in order: `["skill", "owning subissue", "status", "line-budget", "notes"]`. Any other shape → exit 2 with `tracker schema failure: header drift`.
4. Skip the separator row.
5. For every subsequent row: split on `|`, trim cells, drop leading/trailing empties, require exactly 5 cells. Otherwise → exit 2 with `tracker schema failure: row width`.
6. Per cell:
   - `skill`: must be backtick-wrapped lowercase-kebab. Strip backticks. Must resolve to a directory under `.claude/skills/`.
   - `owning subissue`: must match `/^(0\d|none)$/`. Otherwise → exit 2.
   - `status`: must be one of `{oversized, in-migration, migrated, intentionally-deferred, exempt}`. Otherwise → exit 2 with `tracker schema failure: unknown status "<x>"`.
   - `line-budget`: when status is `oversized` or `in-migration`, must match `/^\d+$/`. When status is anything else, must be `-` or empty. Otherwise → exit 2 with `tracker schema failure: line-budget cell mismatch`.
   - `notes`: free-form, never parsed.
7. After parsing, verify on-disk skills mentioned by the tracker. A row whose `skill` cell does not resolve to `.claude/skills/<x>/` is recorded as a `tracker_orphan` (not a parse error — exit 1 not 2).

Two cell-trimming notes: (a) extract substring between the first and last `|` of each row before splitting, so a trailing `|` does not produce an extra empty cell; (b) collapse runs of spaces to a single space inside a cell only after backtick-stripping for the `skill` cell — never inside `notes`.

## Catalog parser contract

`## Subroutines` is a markdown table inside `SKILL.md`. The parser is structurally similar to the tracker parser but more permissive about column composition:

1. Locate the H2 heading whose text equals `Subroutines`.
2. Find the first markdown table after it. If absent on a partitioned skill → catalog-presence violation.
3. Header row must include at least an `id` column. Other columns (`purpose`, `use when`, `key inputs`, `key outputs`, `multi-subroutine fit`) are recorded but not validated. This stays permissive because the planning synthesis explicitly drops content-quality scoring.
4. For each data row: extract the `id` cell. Strip backticks. Must match `/^[a-z0-9-]+\/[a-z0-9-]+$/`. Else → catalog ID-shape violation.
5. Empty catalog (header but zero data rows) → catalog-presence violation.

The catalog parser does not need to handle YAML blocks or alternative encodings. Issue 01's contract specifies a markdown table; if a skill uses a different encoding, that is a contract violation that the scanner correctly surfaces as missing catalog.

## Regex anchors for the residue and leaf checks

The two text-pattern checks must use precise anchors so they cannot false-trigger on prose:

**Singular-field residue** (forbidden across `<skill>/**/*.md`):

```
Pattern A: /\bhandoff\.subroutine\b(?!s)/      // forbids `handoff.subroutine` not followed by `s`
Pattern B: /^\s*subroutine:\s/m  applied to    // forbids `subroutine:` YAML key
           contents inside fenced ```yaml      // ONLY inside YAML/JSON code blocks
           or ```json blocks
```

The scanner must walk fenced code blocks separately from prose. Use a state machine: track `in_fence` and `fence_lang` while iterating lines. Pattern B is evaluated only when `in_fence && fence_lang ∈ {yaml, json}`. Pattern A is evaluated everywhere except inside `<!-- ... -->` HTML comments.

The prose noun "subroutine" used in sentences is allowed because pattern A requires the field-access dot. The phrase "the subroutine that handles X" never matches.

**Leaf-static check** (forbidden inside `<skill>/subroutines/<partition>/<name>.md` and `<skill>/subroutines/_shared/**/*.md`):

```
Pattern C: /\bTask\(/        // forbids literal Task( call
Pattern D: /\bAgent\(/       // forbids literal Agent( call
Pattern E: /^\s*subroutines:\s*\n([\s\S]*?\n\s+- )/m  // forbids own subroutines: array
           applied to contents inside ```yaml or ```json blocks
```

Pattern E catches the YAML key `subroutines:` followed by a list. Inline mentions in prose ("Subroutines must not call Task") are allowed because patterns C and D require an open paren and patterns E requires the YAML structure.

The scanner records the offending line number for every match so diagnostics can name the file:line.

## Skill walker

Implement inline. No existing helper fits. The walker:

1. Reads `.claude/skills/` (relative to repo root, which is `process.cwd()` when launched from `package.json`).
2. For each entry, skip if name starts with `_` (excludes `_template`, `_shared`, etc.).
3. For each surviving entry, require `<entry>/SKILL.md` to exist; otherwise the entry is not a skill, skip silently.
4. For each skill, check whether `<entry>/subroutines/` exists and contains at least one non-`_shared` subdirectory; record `partitioned: true` if so.
5. For each partitioned skill, walk `<entry>/subroutines/<partition>/<name>.md` excluding any `_shared` partition.

This is ~30 lines of code. Promoting it to `_shared/` is an explicit non-goal of this issue — the synthesis says "TODO note for later promotion" if reuse appears later.

## Test fixture strategy

Use a per-test temporary directory under `<repo>/tmp/skill-shape-fixtures-<random>/` that mirrors the live layout. Each test:

1. Creates the temp dir with the minimal fixture for that case (e.g., one skill, one subroutine, one tracker row).
2. Runs the scanner against the temp dir by passing `--root <tmp>` (new CLI flag — the scanner defaults to `process.cwd()` and `issues/skill-shape-migration/README.md` but accepts overrides for testability).
3. Captures stdout JSON.
4. Asserts on the JSON shape (specific findings present, exit code).
5. Cleans up the temp dir in a `try/finally`.

Tests must not touch the live `.claude/skills/` directory. Exception: one `live tracker parses cleanly` integration test that runs the scanner with the default root against the live repo and asserts exit code 0 (this is the schema-drift detector).

The CLI flags I propose:

- `--json` — emit JSON to stdout instead of human output.
- `--root <path>` — override the scan root (default: `process.cwd()`). Used by tests.
- `--tracker <path>` — override the tracker file location (default: `<root>/issues/skill-shape-migration/README.md`). Used by tests.

These two override flags are the entire test surface. They are also useful for ad-hoc debugging.

## Build order (strict)

1. **Scanner script** (`.claude/hooks/scripts/scan-skill-shape.ts`). Build against fixtures only; do not run against live repo until tracker schema is migrated. Initial commit may safely fail `framework:verify` because nothing is wired in yet.
2. **Tests** (`.claude/hooks/tests/test-scan-skill-shape.ts`). Run `bun .claude/hooks/tests/test-scan-skill-shape.ts` directly; verify all 22 fixture cases pass.
3. **Tracker schema migration**. Edit `issues/skill-shape-migration/README.md` `## Migration Status` to add the `line-budget` column with current line counts re-measured at edit time. This must be a single atomic edit so no commit shows the table in a half-migrated state.
4. **`package.json` wiring**. Add `"skills:scan": "bun .claude/hooks/scripts/scan-skill-shape.ts"`. Append `&& bun run skills:scan` to `framework:verify`. Verify `bun run framework:verify` passes against live repo.
5. **Test integration**. Append the new test to `hooks:selftest` so `bun run hooks:verify` covers it.
6. **Documentation cross-references**. Add the contract footnote and the operator note. These are last because they reference behaviors that must already exist.
7. **Manual smoke matrix**. Walk the six-item matrix from planning section F.

## What gets re-measured at edit time

The planning brief's line counts (`dev-build-astro = 2136`, etc.) were measured during the synthesis pass. They may have drifted by one or two lines. At step 3, re-run a one-line shell measurement (`wc -l <SKILL.md>` equivalent — but using a Bun one-liner since this is Windows) on each oversized skill and use the fresh counts.

# Risks

1. **Hand-rolled markdown table parser fragility.** Even with the strict contract above, a pull request that adds an extra space inside a cell or a trailing `|` could produce silent off-by-one parsing. Mitigation: the schema contract intentionally fails closed (any deviation → exit 2, not silent allowlist); the live-tracker integration test catches drift before CI; trim/collapse rules are documented in the script's JSDoc so a future editor knows the constraints.

2. **Line-counting semantics on Windows.** `fs.readFileSync(...).toString().split('\n').length` over-counts by 1 when the file ends with a trailing newline (a 100-line file with trailing `\n` reports 101). Mitigation: define `lineCount(s) = s === '' ? 0 : s.endsWith('\n') ? s.split('\n').length - 1 : s.split('\n').length`. Add a unit test for this exact edge.

3. **Fenced code block state machine bugs.** A nested triple-backtick or a fence inside a fence will confuse a naive state machine. Mitigation: only track outermost fences; close fence on a line whose content matches the opening fence's exact backtick count. The risk is small because skill files do not contain nested fences in practice; a unit test asserts on `nested fences` fixture behavior anyway.

4. **`tmp/` fixture cleanup leak on test crash.** A test that throws between mkdir and cleanup will leave residue in `<repo>/tmp/`. Mitigation: place all fixtures under one parent `tmp/skill-shape-fixtures-<run>/` directory removed in a global `try/finally` around the test entrypoint; add `tmp/` to `.gitignore` if not already present.

5. **`framework:verify` ordering exposes the scanner to upstream failures.** If `contracts:verify` is broken on a branch, `skills:scan` never runs. That is correct behavior (composition) but means scanner regressions can hide behind upstream failures. Mitigation: the scanner self-test runs in `hooks:selftest` (step 5 in build order), which is upstream of `contracts:verify` in the chain. So even if `contracts:verify` is broken, `bun run hooks:selftest` will exercise the scanner.

6. **Tracker `line-budget` re-measurement skew.** If the tracker is migrated with measurements from the planning synthesis (Apr 25) and a skill grew by one line in the interim, the scanner will exit 1 on first run. Mitigation: step 3 of the build order requires re-measurement at edit time. Document this in the implementation commit message.

7. **Singular-residue regex over-anchors and misses real violations.** Pattern A only catches `handoff.subroutine` followed by a non-`s`. A residue like `handoff.subroutineRef` would slip through (the next char is `R`, not `s`). Mitigation: the planning contract names the exact forbidden token; bare `handoff.subroutine` is the canonical residue. If `handoff.subroutineRef` appears, that is a different (also-broken) pattern and should be added to the regex set in a follow-up rather than retro-engineered into pattern A.

8. **Performance on a developer machine that mounts the repo over a slow filesystem.** The script reads ~30 SKILL.md files plus their subroutine files. On NTFS over SMB, that can take a few hundred milliseconds. Mitigation: read all files synchronously in one pass, no re-reads; document the < 1 second budget in the JSDoc; if budget is missed, the test asserting it will catch the regression locally before CI.

9. **JSON output ordering instability.** If the `skills` array is ordered by `Object.keys()` of an internal map, output order may not be stable across Node versions. Mitigation: explicitly `skills.sort((a, b) => a.skill.localeCompare(b.skill))` before serializing. Same for `violations`, `regressions`, `tracker_orphans`.

10. **`exempt_via` string format coupling.** `check-issue` agents and reviewers may grep on the exact format of `EXEMPT (tracker: oversized, owner=05, line-budget=2136)`. If the format drifts later, downstream tooling silently breaks. Mitigation: document the exact format string in the JSDoc as a stability contract; the integration test asserts on the live string for one known-oversized skill so a format change must update the test.

# Simpler Alternative

Skip the `--root` and `--tracker` CLI flags and rely entirely on the live repo as the test corpus, asserting only "scanner exits 0 on live repo" and "manual rename-and-revert reproduces each violation." This eliminates the temp-dir fixture infrastructure (~150 lines of test setup) and produces a much shorter test file.

Reject this. The planning synthesis explicitly calls for fixture-based unit tests covering every check class (22 cases). Live-only tests cannot exercise paths like "tracker header drift" or "non-`migrated` row whose skill is missing on disk" without temporarily corrupting the live tracker, which is unsafe in a shared repo. The CLI override flags are 4 lines of additional code each and unlock the entire fixture suite. The complexity bargain is in favor of fixtures.

A second simpler alternative: combine the test into a single large file with a giant fixture tree containing every violation case at once, asserted against a single golden JSON output. This halves the test file's line count.

Reject this too. A single mega-fixture is harder to debug when one assertion fails, and the planning synthesis lists 22 distinct cases as separate checklist items. Per-fixture isolation matches the synthesis intent.

A third simpler alternative worth keeping is to inline the JSDoc operator note into the scanner script's header instead of editing `.claude/hooks/README.md`. This drops one file edit. The hooks README already covers most operator content and the scanner is largely self-explanatory once you see its `--help`. I would still keep the contract footnote in `skill-shape-contract.md` because that is referenced by other framework files and by issue 03's runtime hooks.

Recommendation: drop the README operator note (move its content into the scanner's `--help` output and JSDoc header), keep the contract footnote, keep the fixture-based tests, keep the override CLI flags.

# Checklist

## Phase 1 — scanner script

- [ ] Create `.claude/hooks/scripts/scan-skill-shape.ts` with `#!/usr/bin/env bun` shebang.
- [ ] JSDoc header: purpose, usage (`bun ... [--json] [--root <path>] [--tracker <path>]`), inputs (`SKILL.md`, `subroutines/**`, `issues/skill-shape-migration/README.md`), outputs (human + JSON), performance budget (< 1s on developer machine), exit codes (0/1/2).
- [ ] Type definitions: `Skill`, `Subroutine`, `CatalogRow`, `TrackerRow`, `Status` enum, `ShapeChecks`, `Finding`, `ScanReport`.
- [ ] Constants: `HARD_THRESHOLD = 500`, `STATUS_VALUES`, `ALLOWLIST_STATUSES = {oversized, in-migration, intentionally-deferred, exempt}`, `BUDGET_REQUIRING_STATUSES = {oversized, in-migration}`.
- [ ] CLI argv parser: support `--json`, `--root <path>`, `--tracker <path>`.
- [ ] `lineCount(content: string): number` with the empty/trailing-newline edge handled.
- [ ] `walkSkills(root: string): Skill[]`. Excludes entries beginning with `_` and entries lacking `SKILL.md`.
- [ ] `walkSubroutines(skillRoot: string): Subroutine[]`. Excludes `_shared` partition.
- [ ] `parseTrackerTable(trackerPath: string): { rows: TrackerRow[]; errors: string[] }`. Implements the strict 5-column contract above. Header drift / unknown status / malformed line-budget → returned in `errors` and surfaced as exit 2.
- [ ] `parseCatalogTable(skillMdContent: string): { rows: CatalogRow[]; present: boolean }`. Locates `## Subroutines` heading + first table; surfaces malformed `id` cells as separate findings.
- [ ] `iterateMarkdownLines(content: string): { line: string; lineNo: number; inFence: boolean; fenceLang: string | null }[]` — generator-ish helper for the fence-aware text scanner.
- [ ] `checkSize(skill: Skill, tracker: TrackerRow | undefined): Finding | null` — returns size violation, no-growth violation, or null.
- [ ] `checkCatalogPresence(skill: Skill, catalog: CatalogRow[] | null): Finding | null`.
- [ ] `checkIdSurjection(skill: Skill, catalog: CatalogRow[], onDisk: Subroutine[]): Finding[]` — emits one finding per missing-on-disk and per missing-in-catalog mismatch.
- [ ] `checkPluralFieldVisibility(skill: Skill, skillMd: string): Finding | null` — partitioned skills must mention `handoff.subroutines`.
- [ ] `checkSingularResidue(skill: Skill): Finding[]` — applies pattern A across all `<skill>/**/*.md` and pattern B inside YAML/JSON fenced blocks.
- [ ] `checkLeafStatic(skill: Skill, subroutines: Subroutine[]): Finding[]` — applies patterns C, D, E to every subroutine file.
- [ ] `classifyAgainstTracker(finding: Finding, trackerRow: TrackerRow | undefined): "violation" | "regression" | "exempt-shape-finding"` — promotes findings into the right top-level array.
- [ ] `renderHumanReport(report: ScanReport): string`. Per-skill line with `COMPLIANT` / `EXEMPT (tracker: <status>, owner=<id>, line-budget=<N>)` / `FAIL <reason>` / `REGR <reason>` markers; summary footer with totals.
- [ ] `renderJsonReport(report: ScanReport): string` — sorted `skills` and sorted finding arrays, deterministic key order via explicit object construction.
- [ ] `main()`: orchestrate parse → walk → check → classify → render → exit. Wrap in `try/catch` that prints exit-2 diagnostic on uncaught.

## Phase 2 — tests

- [ ] Create `.claude/hooks/tests/test-scan-skill-shape.ts` with `#!/usr/bin/env bun` shebang.
- [ ] Test harness: `setupFixture(tree: FixtureTree): { root: string; cleanup: () => void }` builds a temp dir, writes files, returns root + cleanup.
- [ ] Test runner: `runScanner(root: string): { exitCode: number; json: ScanReport }` invokes `bun .claude/hooks/scripts/scan-skill-shape.ts --json --root <root>` via `Bun.spawn`, captures stdout, parses JSON.
- [ ] Global `try/finally` cleans up `tmp/skill-shape-fixtures-<run>/` even on assertion failure.
- [ ] **22 fixture cases** (each with its own temp dir):
  - [ ] T01 compliant non-partitioned skill ≤ 500 lines → exit 0, no findings.
  - [ ] T02 compliant partitioned skill ≤ 500 lines → exit 0, all shape checks pass.
  - [ ] T03 oversized + tracker `oversized` row at exact line-budget → size suspended; exit 0.
  - [ ] T04 oversized + tracker row at line-budget but skill grew by 1 line → no-growth violation; exit 1.
  - [ ] T05 oversized + not in tracker → size violation; exit 1.
  - [ ] T06 partitioned skill missing `## Subroutines` heading → catalog-presence violation; exit 1.
  - [ ] T07 partitioned skill with empty `## Subroutines` table (header but no data rows) → catalog-presence violation.
  - [ ] T08 catalog row `id` does not match kebab pattern → ID-shape violation.
  - [ ] T09 on-disk subroutine missing from catalog → surjection violation (forward).
  - [ ] T10 catalog row `id` does not resolve on disk → surjection violation (reverse).
  - [ ] T11 partitioned `SKILL.md` lacks `handoff.subroutines` mention → plural-field violation.
  - [ ] T12 `SKILL.md` contains `handoff.subroutine` (singular) → singular-residue violation; assert line number reported.
  - [ ] T13 `SKILL.md` contains the prose phrase "the subroutine that..." with no field syntax → no violation.
  - [ ] T14 fenced ```yaml block contains `subroutine:` key → singular-residue violation.
  - [ ] T15 subroutine file contains `Task(` → leaf-static violation.
  - [ ] T16 subroutine file contains `Agent(` → leaf-static violation.
  - [ ] T17 subroutine file contains its own `subroutines:` YAML array → leaf-static violation.
  - [ ] T18 tracker missing → exit 2.
  - [ ] T19 tracker header drift (e.g., `state` instead of `status`) → exit 2 with "header drift" diagnostic.
  - [ ] T20 tracker unknown status → exit 2.
  - [ ] T21 tracker `oversized` row missing line-budget cell → exit 2.
  - [ ] T22 tracker orphan row (status `oversized`, skill missing on disk) → in `tracker_orphans`; exit 1.
  - [ ] T23 row with status `migrated` whose skill fails any shape check → in `regressions`; exit 1.
  - [ ] T24 row with status `oversized` whose skill is missing the catalog → catalog finding still emitted (bypass rule: tracker exemption never suspends shape checks).
- [ ] **One live integration test (T-LIVE)**: run scanner with default root against the live repo; assert exit code 0; assert at least one skill is `EXEMPT` with the documented format string. This is the schema-drift detector.
- [ ] **Performance assertion**: T-LIVE also records wall-clock; assert < 1500 ms (allows margin over the 1000 ms documented budget for slower CI).
- [ ] Append new test to `hooks:selftest` chain in `package.json` (after `test-skill-invocation-guard` to keep skill-related tests adjacent).

## Phase 3 — tracker schema migration

- [ ] Re-measure all current oversized skills using a Bun one-liner. Record the actual values for use in step (b) below.
- [ ] Edit `issues/skill-shape-migration/README.md` `## Migration Status` table:
  - [ ] (a) Replace the header row with `| skill | owning subissue | status | line-budget | notes |`.
  - [ ] (b) Replace the separator row with `|---|---|---|---|---|`.
  - [ ] (c) Add `line-budget` cell to all six existing oversized rows with the freshly-measured value.
  - [ ] (d) Add a one-line note above the table: `\`line-budget\` is the recorded current line count for any row with status \`oversized\` or \`in-migration\`. The scanner enforces no-growth past this number. Use \`-\` for other statuses.`
  - [ ] (e) Apply the same edit to the worktree copy if state-sync drift exists.
- [ ] Verify the table renders correctly in markdown: header, separator, six data rows, no orphan whitespace.

## Phase 4 — `package.json` wiring

- [ ] Add `"skills:scan": "bun .claude/hooks/scripts/scan-skill-shape.ts"` to the scripts block, alphabetically near `seo-spider:*`.
- [ ] Modify `framework:verify`: append ` && bun run skills:scan` after `&& bun run contracts:verify`.
- [ ] Run `bun run framework:verify` against live repo. Assert clean exit 0.
- [ ] If exit non-zero, diagnose:
  - exit 2 → tracker schema migration is incomplete, fix Phase 3.
  - exit 1 → a live skill grew past expectations or a shape check failure surfaced; address before merge.

## Phase 5 — documentation cross-references

- [ ] Add a one-paragraph note to `.claude/workflow/skill-shape-contract.md` § "What This Contract Does Not Govern" pointing to the scanner script as the verification surface for size and shape; reference the path `.claude/hooks/scripts/scan-skill-shape.ts` and the `framework:verify` integration. No new contract clauses.
- [ ] Skip `.claude/hooks/README.md` operator note per the simpler-alternative recommendation; instead embed the operator content into the scanner's `--help` output (when invoked with `--help`, print: what `skills:scan` does, how to add a tracker exception row, exit code meanings).
- [ ] If the user later requests a `hooks/README.md` operator note, it can be added separately.

## Phase 6 — manual smoke matrix

Walk every item in planning section F before declaring `I-ready`:

- [ ] `bun run framework:verify` clean against live repo.
- [ ] Rename one subroutine file to break ID surjection → exit 1, surjection diagnostic, file path + line cited. Revert.
- [ ] Drop `## Subroutines` heading from one partitioned `SKILL.md` → exit 1, catalog-presence diagnostic. Revert.
- [ ] Flip `dev-build-astro` tracker status from `oversized` to `migrated` without migrating the skill → exit 1 with `REGR` markers across every failed check. Revert.
- [ ] Delete the `dev-build-astro` tracker row → scanner reports it as a fresh oversized violation. Revert.
- [ ] Inflate `arch-design-landing-wireframe` past its `line-budget` (append a noop comment line in `SKILL.md`) → exit 1, no-growth violation. Revert.
- [ ] Corrupt the tracker header (rename `status` to `state`) → exit 2, `tracker schema failure: header drift` diagnostic. Revert.

## Phase 7 — tracker `## Subissue Status` advancement

- [ ] At synthesis approval (i.e., when implementation `plan.md` is signed off), update `issues/skill-shape-migration/README.md` `## Subissue Status` row 04 to reflect the next durable state.
- [ ] At checking completion (`I-ready → C-ready`), record done-evidence: scanner test fixtures pass, `framework:verify` integrates, six oversized skills allowlisted via the extended tracker schema.

## Cleanup

- [ ] Delete any temp `tmp/skill-shape-fixtures-*` directories left from local development.
- [ ] Confirm `.gitignore` excludes `tmp/` (add if missing — verify in main checkout, not just worktree).
- [ ] No new dependencies in `package.json` other than the new script entry.

## Acceptance verification (gate to declare I-ready)

- [ ] All 22 fixture tests + T-LIVE pass.
- [ ] `bun run framework:verify` exits 0 against live repo.
- [ ] `bun run hooks:selftest` includes and passes the new test.
- [ ] Manual smoke matrix all six items reproduce the expected diagnostic and revert cleanly.
- [ ] Tracker `## Migration Status` shows five columns with `line-budget` populated for every oversized row.
- [ ] `## Subissue Status` row 04 advanced and done-evidence recorded.
- [ ] Static-vs-runtime artifact non-overlap clause appears as a comment in the scanner's JSDoc header so a future maintainer cannot accidentally migrate it into runtime hook territory.

## Rebuttal Addendum

Codex's independent implementation position lands on the same shape my position lands on: one TS scanner under `.claude/hooks/scripts/`, sibling fixture-based test, tracker schema migration to add `line-budget`, single 500-line threshold, mechanical static checks only, no keyword heuristic, `framework:verify` wiring after `contracts:verify`. Real forks are narrower than they were in planning. I concede three of Codex's points (one is a factual correction of my survey), defend one with a small compromise, and propose the merged synthesis that integrates them.

### Concede 1: Reusable scanner core function plus thin CLI wrapper

My position said "no exported functions; tests invoke `main()` via subprocess and parse stdout JSON." Codex says structure the scanner with "a testable scanner function plus a thin CLI wrapper" so tests can call the function directly. Codex is right.

The subprocess approach has three real costs: (a) `Bun.spawn` setup × 22 fixtures = noticeable test runtime overhead, (b) capturing stderr alongside stdout is awkward and error-prone, (c) breakpoint debugging in a child process is harder than in an in-process call. The risk I worried about — "tests exercise different code than CLI users see" — is solvable by making the CLI a literal one-line wrapper:

```ts
// scan-skill-shape.ts
export interface ScanOptions { root: string; trackerPath: string; }
export async function scanRepo(opts: ScanOptions): Promise<ScanReport> { /* ... */ }
function toExitCode(report: ScanReport): number { /* 0/1/2 logic */ }

if (import.meta.main) {
  const opts = parseArgs(process.argv);
  const report = await scanRepo(opts);
  process.stdout.write(opts.json ? renderJsonReport(report) : renderHumanReport(report));
  process.exit(toExitCode(report));
}
```

Tests import `scanRepo`, `toExitCode`, `renderJsonReport` directly. The CLI is three lines. Both surfaces share every byte of behavior.

### Concede 2: `.claude/hooks/infrastructure/` helpers are reusable (factual correction)

My position said "no existing helper fits" after surveying `validation/`, `scripts/`, and `tests/`. I missed `.claude/hooks/infrastructure/`. Codex names `frontmatter-utils.ts` and `skill-registry.ts` — both exist and both export functions directly applicable to this scanner:

- `frontmatter-utils.ts` exports `normalizeNewlines(text)`, `extractFrontmatter(content)`, and `parseYamlObject(content)`. `normalizeNewlines` solves my Risk #2 (Windows CRLF line-counting edge) for free, and `parseYamlObject` removes a `js-yaml` direct dependency from the scanner.
- `skill-registry.ts` exports `findSkillFiles(dir, files)` for SKILL.md discovery, `isValidSkillName(name)`, `buildSkillRegistry()`, and `getSkillByName(name)`. The first two replace my inline `walkSkills` helper; the registry-level functions are heavier than this scanner needs but exist if the catalog-vs-disk surjection check wants a canonical skill set.

Adopt: import `normalizeNewlines` and `parseYamlObject` from `frontmatter-utils.ts`; reuse `findSkillFiles` and `isValidSkillName` from `skill-registry.ts` for the walker. Keep the subroutine walker inline since no equivalent helper exists. This is a real complexity reduction — the walker drops from ~30 lines to ~5 lines and inherits whatever exclusions `findSkillFiles` already encodes.

The implementation step "Survey existing helpers" in my Phase 1 checklist becomes "Import the named helpers from `infrastructure/` and verify the surjection set against `findSkillFiles` output."

### Concede 3: `scanner_errors` array in JSON output

Codex's JSON shape includes a top-level `scanner_errors` array; mine put exit-2 diagnostics on stderr only. Codex is right. A machine-readable diagnostic array is the cleaner contract: tooling that wraps the scanner (CI dashboards, `check-issue` aggregators) can read structured error info without parsing free-form stderr text. Adopt:

```json
{
  "thresholds": { "fail": 500 },
  "skills": [...],
  "violations": [...],
  "regressions": [...],
  "tracker_orphans": [...],
  "scanner_errors": []
}
```

`scanner_errors` is empty on exit 0 and exit 1; populated only on exit 2. Each entry has `{ kind, message, location? }` where `kind ∈ {tracker_missing, header_drift, unknown_status, line_budget_mismatch, row_width, parse}`. Stderr still receives a human-readable mirror so terminal users see the message without parsing JSON.

### Concede 4 (consequence of concede 1): Drop `--root` and `--tracker` CLI flags

My position proposed `--root` and `--tracker` as the test surface. With concede 1's exported `scanRepo({ root, trackerPath })`, the test surface is the function signature, not CLI flags. Drop the flags from the public CLI.

If a one-off ad-hoc invocation against a non-default location is needed later, it can be added back as hidden debugging flags. The default behavior is "scan `process.cwd()` against `<cwd>/issues/skill-shape-migration/README.md`" — that is the only documented CLI mode.

### Defend: `hooks/README.md` operator note vs. `--help`-only

My position recommended dropping the `hooks/README.md` operator note and folding its content into the scanner's `--help` output. Codex's checklist keeps the README note. The discoverability concern is real — a contributor browsing `hooks/README.md` will see the other hooks-related scripts listed and naturally expect `skills:scan` to be there too. Pure `--help` content requires the contributor to already know the script exists.

Compromise: add a one-line entry to `.claude/hooks/README.md` pointing at the canonical operator content, not duplicating it:

```markdown
- `skills:scan` — scans `.claude/skills/` for size and shape compliance against the umbrella tracker. Run `bun .claude/hooks/scripts/scan-skill-shape.ts --help` for exit codes, the `EXEMPT` marker format, and how to add a tracker exception row.
```

The canonical operator content (exit codes, marker formats, "how to add a tracker exception row" workflow) lives in `--help` output where it cannot drift from the code. The README serves only as a discoverability index. This satisfies Codex's discoverability point while keeping doc/code coupling tight.

### Updated merged synthesis (after rebuttal)

The implementation plan after these concessions:

- One TS file at `.claude/hooks/scripts/scan-skill-shape.ts`. Exports `scanRepo({ root, trackerPath }): Promise<ScanReport>`, `toExitCode(report): number`, `renderJsonReport(report)`, `renderHumanReport(report)`. `if (import.meta.main)` block invokes them as the CLI; tests import them directly. No `--root` or `--tracker` flags on the CLI.
- Imports from `.claude/hooks/infrastructure/`: `normalizeNewlines` and `parseYamlObject` from `frontmatter-utils.ts`; `findSkillFiles` and `isValidSkillName` from `skill-registry.ts`. The skill walker collapses from inline ~30 lines to a 5-line wrapper.
- `js-yaml` direct import replaced by `parseYamlObject` from `frontmatter-utils.ts` to keep YAML parsing consistent across hooks code.
- JSON output adds top-level `scanner_errors` array. Empty on exit 0/1. Populated on exit 2 with `{ kind, message, location? }` entries; mirrored to stderr in human-readable form.
- `.claude/hooks/README.md` gains a one-line pointer entry for `skills:scan` referencing `--help` for canonical content.
- All other planning-synthesis decisions and my Phases 1-7 build order remain intact: tests are still fixture-based with one live integration assertion, tracker schema migration still precedes `framework:verify` wiring, manual smoke matrix still gates `I-ready`.

This is the version I would carry into synthesis.

### Second-round rebuttal (user-requested deeper debate)

After re-reading my first-round rebuttal, three concessions were too quick, the README compromise needs sharpening, and three depth-issues never came up in round one but matter for execution. None of these reverse a first-round concession outright; they refine it.

#### Refine Concede 1: function-level tests plus exactly one E2E subprocess test

Conceding "tests import `scanRepo` directly" was right for fixture coverage, but it leaves the CLI shim itself untested: `parseArgs`, the `--json` switch, `process.exit(toExitCode(...))`, and stderr output for exit-2 diagnostics never run during the test suite. The shim is three lines, but three lines is exactly where regressions hide. I dismissed this concern in the first round — that was wrong.

The right pattern is function-level tests **plus exactly one E2E subprocess test**:

- 22 fixture cases call `scanRepo()` directly (fast, debuggable).
- T-LIVE-CLI: one `Bun.spawn` invocation of the actual script against the live repo, asserting `exitCode === 0`, that stdout parses as JSON with the expected top-level keys, and that `--json` plus no-`--json` produce different stdout shapes.

Cost: ~30 lines of test setup. Coverage gain: every byte of the CLI shim is exercised at least once. This eliminates the only legitimate concern I had with the function-level approach. Fold it into the Phase 2 test checklist.

#### Refine Concede 2: import pure utilities, inline the discovery logic

Conceding "import `findSkillFiles` and `isValidSkillName` from `skill-registry.ts`" was half right. The pure utilities (`normalizeNewlines`, `parseYamlObject`) are correct to import — they are deterministic, dependency-free, and unlikely to change. But importing `findSkillFiles` couples the scanner's notion of "what is a skill" to whatever discovery rules `skill-registry.ts` evolves to support. That is the wrong direction for a verification surface.

Concrete failure mode: today, `findSkillFiles` walks `.claude/skills/` and emits SKILL.md paths. Tomorrow, someone extends the registry to support skills under `.claude/_libraries/skills/` (legitimate framework evolution). The scanner silently starts validating those skills too — or silently misses them, depending on which exclusion rules change. The change is invisible at scanner-edit time because the scanner just imports a function name.

Tighten the rule:

- **Pure utilities → import.** `normalizeNewlines`, `parseYamlObject`, `isValidSkillName`. These have stable semantics with no implicit framework coupling.
- **Discovery → inline (~5 lines).** The scanner contains its own definition of "what is a skill": "any directory under `.claude/skills/` whose name does not begin with `_` and which contains a `SKILL.md` file." That definition is part of the scanner's contract, not borrowed from a sibling subsystem.
- **If a future helper formalizes that exact rule with the right exclusion semantics, revisit.** Until then, owning the rule keeps the verification surface stable.

This is a small surface-area win — five lines of inline walk versus one import — but it is the right architectural posture for a check that gates `framework:verify`. Update the merged synthesis bullet from "import `findSkillFiles`" to "inline ~5-line walker; import `isValidSkillName` for name-shape validation."

#### Refine Concede 3: document `scanner_errors[].kind` as a stability contract

Adding `scanner_errors` was strictly better. But the `kind` enum becomes a public API the moment external tooling depends on it. If a `check-issue` aggregator greps for `kind: "header_drift"` and a future PR renames it to `kind: "tracker_header_drift"`, the aggregator silently breaks. Codex did not raise this; it falls on me.

Tighten the rule:

- The `kind` enum is documented in the scanner's JSDoc header alongside `exempt_via` as a stability contract.
- Initial enum values: `tracker_missing`, `header_drift`, `unknown_status`, `line_budget_mismatch`, `row_width`, `parse`. Lock these names; new diagnostic categories add new kinds rather than rename existing ones.
- The integration test (T-LIVE) asserts on at least one specific `kind` value to break loudly when the contract drifts.

Same discipline I applied to `exempt_via` in the first round. Apply it consistently.

#### Sharpen the README compromise: split "what" from "why"

My first-round compromise — "one-line pointer in `hooks/README.md` referencing `--help` for canonical content" — addressed discoverability but accepted Codex's framing that the README is mostly redundant. That is too defensive. The README and `--help` should not duplicate; they should partition by concern:

- **`--help` owns "what"**: exact commands, flag names, exit codes, marker formats. Specs that change with the code.
- **`hooks/README.md` owns "why"**: the framework rationale — why `skills:scan` exists, what it gates, how it interacts with the umbrella tracker, why a tracker exception is the correct response to a new oversized skill rather than raising the threshold.

Concretely, the README entry grows from a one-line pointer to a focused 4-5-line operator paragraph that explains the framework reasoning without duplicating any command. Drift risk stays low because the README never names exit codes or flag names — only the contract relationships ("the tracker is the single source of truth for size exemptions"). This satisfies discoverability and rationale-discoverability without coupling docs to flag names. Codex's "one operator paragraph" was right; my "one-line pointer" was too defensive. Fold this version in.

#### New depth-issue 1: fixtures should live under `os.tmpdir()`, not `<repo>/tmp/`

My first-round position placed fixtures under `<repo>/tmp/skill-shape-fixtures-<random>/`. That decision is silently fragile:

- `<repo>/tmp/` may conflict with bundler scratch dirs, `bun build` output, or contributor-specific habits.
- It must be `.gitignore`'d, but enforcing that adds a `.gitignore` edit to the implementation PR — which contributors can forget on follow-up changes.
- A test crash leaves residue in the repo working tree, which `git status` then surfaces and confuses the next operation.

Better: use `os.tmpdir()` (which is `C:\Users\<user>\AppData\Local\Temp` on Windows, `/tmp` on Linux). The OS tempdir auto-cleans, never appears in `git status`, and never collides with build artifacts. The fixture root becomes `path.join(os.tmpdir(), "skill-shape-fixtures-<random>")`. Every test still cleans up in `try/finally`; orphan dirs in `os.tmpdir()` are harmless.

Replace the Phase 2 fixture path; drop the `.gitignore` edit from Phase 7 cleanup.

#### New depth-issue 2: performance budget is logged, not asserted

Both consultants agreed on a < 1 second target. My first-round position asserted `< 1500 ms` in T-LIVE. Codex said "roughly one second on a developer machine" and didn't propose an assertion. CI runners vary by 2-3× over time, so a hard millisecond assertion is a flake source. The right pattern:

- Measure wall-clock during T-LIVE.
- Print `elapsed_ms` in the JSON report (top-level, alongside `thresholds`).
- Log a stderr **warning** (not failure) if elapsed exceeds 1500 ms. This makes regressions visible without blocking CI.
- The hard performance contract lives in the JSDoc header, not in test assertions.

If the scanner ever takes 5+ seconds, that is a real regression that needs investigation, not a flake-and-retry. But that case is best surfaced through the warning + logged trend, not through a brittle assertion.

#### New depth-issue 3: import-time side-effects must be tested

The function-level test pattern only works if `import { scanRepo } from "../scripts/scan-skill-shape"` does not trigger the CLI block. Bun's `import.meta.main` is true only when the script is the entrypoint, so this is correct by construction. But "correct by construction" is exactly the kind of contract that silently breaks — for example, if someone wraps the CLI block in a top-level `await` that runs unconditionally.

Add one explicit test:

- T-IMPORT: `import { scanRepo } from "../scripts/scan-skill-shape"` and assert that no stdout/stderr is emitted as a side effect of the import. (Capture both during the import; assert empty.) Then call `scanRepo({ root: "<fixture>" })` and assert it returns normally.

This is two lines of test code that locks in the no-side-effects-on-import contract permanently. Add to Phase 2.

#### Updated merged synthesis (after second-round rebuttal)

The implementation plan after the deeper round:

- Function-level tests plus **exactly one E2E subprocess test** (T-LIVE-CLI) that exercises the actual CLI shim against the live repo.
- Add **T-IMPORT** to lock in the no-side-effects-on-import contract.
- **Inline the skill walker (~5 lines)** rather than importing `findSkillFiles`. Import `normalizeNewlines`, `parseYamlObject`, and `isValidSkillName` only — the pure utilities.
- Document `scanner_errors[].kind` enum and the `EXEMPT (...)` format string in the scanner's JSDoc as stability contracts; T-LIVE asserts on at least one literal `kind` value.
- `hooks/README.md` gains a focused 4-5-line operator paragraph framed as rationale ("why this exists, how the tracker is the source of truth"), explicitly partitioning "why" from `--help`'s "what."
- Test fixtures live under `os.tmpdir()`, not `<repo>/tmp/`. No `.gitignore` edit needed.
- Performance budget is logged, not asserted: emit `elapsed_ms` in JSON, stderr-warn at 1500 ms, do not fail.

All other planning-synthesis decisions and my Phases 1-7 build order remain intact, with Phase 2 absorbing T-LIVE-CLI and T-IMPORT, Phase 7 dropping the `.gitignore` edit, and Phase 5 expanding the README entry from a pointer to a rationale paragraph.

## Addendum Log

- 2026-04-26: Independent Claude implementation position written. Adopts the planning synthesis verbatim; adds (a) single-file code organization matching `verify-astro-checksums.ts` precedent, (b) hand-rolled strict markdown table parsers for `## Migration Status` (5-column contract) and `## Subroutines` (id-only validation), (c) precise regex anchors plus a fenced-code state machine for singular-residue and leaf-static checks so prose noun usage cannot false-trigger, (d) `--root` / `--tracker` CLI overrides as the test surface, (e) fixture-based unit tests with one live-tracker integration test as schema-drift detector, (f) strict 7-phase build order (scanner → tests → tracker migration → wiring → selftest integration → docs → smoke matrix). Recommends dropping the planned `hooks/README.md` operator note and folding its content into the scanner's `--help` output. Notes a state-sync drift between the worktree's synthesized `planning/plan.md` (252 lines) and the main checkout's `planning/plan.md` (55 lines, still the seed scaffold) — flagged for the user, does not block this draft.
- 2026-04-26: Rebuttal addendum written against Codex's independent implementation position. Conceded three points: (1) export a testable `scanRepo()` core function plus a thin `import.meta.main` CLI wrapper instead of treating tests as subprocess invocations, dropping `--root`/`--tracker` CLI flags as a consequence; (2) factual correction — `.claude/hooks/infrastructure/frontmatter-utils.ts` and `.claude/hooks/infrastructure/skill-registry.ts` exist with reusable helpers (`normalizeNewlines`, `parseYamlObject`, `findSkillFiles`, `isValidSkillName`) that collapse the inline walker from ~30 lines to ~5 and standardize line-counting; (3) add a top-level `scanner_errors` array to the JSON output for machine-readable exit-2 diagnostics. Defended `--help` as the canonical operator content surface but compromised by adding a one-line pointer entry in `.claude/hooks/README.md` for discoverability. All planning-synthesis decisions and the 7-phase build order remain intact.
- 2026-04-26: Second-round rebuttal added at user request (deeper debate). Refined three concessions and added three depth-issues. (1) Function-level tests plus **exactly one E2E subprocess test** (T-LIVE-CLI) so the CLI shim itself gets exercised — fixed too-quick concession on subprocess testing. (2) Inline the ~5-line skill walker rather than import `findSkillFiles`; import only the pure utilities (`normalizeNewlines`, `parseYamlObject`, `isValidSkillName`) — corrects coupling to evolving registry semantics. (3) Document `scanner_errors[].kind` enum as a stability contract in JSDoc, same discipline as `exempt_via`. Sharpened the README compromise from a one-line pointer to a focused 4-5-line rationale paragraph, partitioning "why" (README) from "what" (`--help`). New depth-issues: fixtures live under `os.tmpdir()` not `<repo>/tmp/` (avoids `.gitignore` coupling and crash residue); performance budget is logged not asserted (emit `elapsed_ms` in JSON, stderr-warn at 1500 ms, do not fail) to avoid CI flakes; add T-IMPORT test that locks in no-side-effects-on-import contract for the function-level test pattern.
