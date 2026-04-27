# 04 Skill Size Scanner — Implementation Plan

## Inherited Intent Snapshot

**Requested change:** Implement the synthesized planning brief — one read-only TypeScript scanner under `.claude/hooks/scripts/`, paired fixture-based tests, tracker schema migration adding the `line-budget` column, `framework:verify` integration, and minimal documentation cross-references.

**Execution outcome sought:** A scanner that ships in one PR, gates `framework:verify` on every developer machine and CI run, allowlists today's six oversized skills via the umbrella tracker, and self-narrows automatically as issues 05-08 migrate skills.

**Why this implementation matters now:** Issues 05-08 are blocked on having a stable verification surface for partitioned-skill shape (catalog presence, ID surjection, plural-field visibility, singular-field residue, subroutine-leaf static check) plus a no-growth ceiling on already-oversized skills. Without it, a partition migration could ship with a missing catalog or singular-field residue and nothing would catch it until issue 08.

**Constraints and exclusions:** Do not migrate any skill. Do not duplicate runtime hook validation owned by issue 03. Do not introduce a parallel exception artifact. Do not encode line thresholds in `SKILL.md` files or the contract document. Do not implement keyword heuristics or content-quality scoring. Do not add an auto-fix mode.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse pure utilities where they fit exactly; inline anything that would couple the scanner to evolving framework semantics.

**Execution trigger:** All three blocker issues (01, 02, 03) are at `D-merge`. Planning synthesis is approved (worktree + main checkout reconciled). Both implementation consultant positions plus both rebuttal rounds (round one and the user-requested deeper round) are substantive. Synthesis approval advances this folder to `I-ready`.

## Implementation Scope

- Build one read-only TypeScript scanner at `.claude/hooks/scripts/scan-skill-shape.ts`. Export a testable `scanRepo()` core function plus a thin Bun/CommonJS CLI wrapper.
- Build a fixture-based test at `.claude/hooks/tests/test-scan-skill-shape.ts` that imports the core function for unit cases and uses one E2E subprocess invocation for CLI-shim coverage.
- Migrate `issues/skill-shape-migration/README.md` `## Migration Status` to a five-column schema by adding `line-budget`.
- Wire `skills:scan` into `framework:verify` after `contracts:verify` and into `hooks:selftest` for the new test.
- Add a one-paragraph operator note to `.claude/hooks/README.md` and a one-paragraph cross-reference in `.claude/workflow/skill-shape-contract.md`.

## Non-Goals

- No skill migration in this issue. Oversized skills move under issues 05-08.
- No runtime handoff inspection. Issue 03's hooks own that lane.
- No content-quality scoring. Shape checks are syntactic only.
- No parallel JSON exception baseline. The umbrella tracker is the single source of truth.
- No edits to `_template/SKILL.md`, `meta-create-skill`, hook validation, schemas, or runtime resolvers.
- No auto-fix mode. The scanner is read-only.

## Deliverables

- `.claude/hooks/scripts/scan-skill-shape.ts` exporting `scanRepo`, `toExitCode`, `renderJsonReport`, `renderHumanReport` plus a Bun/CommonJS CLI shim.
- `.claude/hooks/tests/test-scan-skill-shape.ts` with 22 fixture cases plus T-LIVE (function-level live integration), T-LIVE-CLI (subprocess CLI), T-IMPORT (no-side-effects-on-import).
- Tracker schema extension in `issues/skill-shape-migration/README.md` adding the `line-budget` column.
- `package.json`: new `skills:scan` entry, `framework:verify` chain extension, `hooks:selftest` chain extension.
- One-paragraph operator note in `.claude/hooks/README.md`.
- One-paragraph cross-reference in `.claude/workflow/skill-shape-contract.md`.

## Code Organization

Single TypeScript file at `.claude/hooks/scripts/scan-skill-shape.ts`. Internal layout:

1. Shebang `#!/usr/bin/env bun`.
2. JSDoc header: purpose, usage (`bun ... [--json] [--root <path>] [--tracker <path>] [--help]`), inputs, outputs, exit codes, performance budget, **stability contracts** (`exempt_via` format string, `scanner_errors[].kind` enum), and the static-vs-runtime non-overlap clause with issue 03.
3. Imports from `.claude/hooks/infrastructure/`:
   - `normalizeNewlines` from `frontmatter-utils.ts` (definite — used for line-counting and markdown parsing consistency).
   - `isValidSkillName` from `skill-registry.ts` (definite — used for tracker `skill` cell validation).
   - `parseYamlObject` from `frontmatter-utils.ts` (conditional — only if YAML structural parsing is required; line-oriented text scanning is preferred where it suffices).
   - `findSkillFiles` from `skill-registry.ts` (conditional — only after verifying its exclusion semantics exactly match the scanner contract; otherwise inline a ~5-line walker).
4. Type definitions: `Skill`, `Subroutine`, `CatalogRow`, `TrackerRow`, `Status`, `ShapeChecks`, `Finding`, `ScannerError`, `ScanReport`.
5. Constants: `HARD_THRESHOLD = 500`, `STATUS_VALUES`, `ALLOWLIST_STATUSES`, `BUDGET_REQUIRING_STATUSES`, `SCANNER_ERROR_KINDS`.
6. Pure helpers: file-system walk, parsers (`parseTrackerTable`, `parseCatalogTable`), check functions (`checkSize`, `checkCatalogPresence`, `checkIdSurjection`, `checkPluralFieldVisibility`, `checkSingularResidue`, `checkLeafStatic`), reporters.
7. Exports: `scanRepo({ root, trackerPath })`, `toExitCode(report)`, `renderJsonReport(report)`, `renderHumanReport(report)`.
8. `if (require.main === module)` block (~10 lines): parse argv, invoke `scanRepo`, render, `process.exit(toExitCode(...))`. Stderr-warn if `elapsed_ms > 1500`. The repo hook TypeScript config uses CommonJS, so `import.meta.main` is intentionally not used.

The CLI flags `--root` and `--tracker` are documented in `--help` as test/debug flags, not normal operator workflow. Tests primarily import `scanRepo` directly; one E2E test (T-LIVE-CLI) exercises the CLI shim.

## Tracker Parser Contract

The `## Migration Status` parser is **strict on contract fields and permissive on cosmetic formatting**.

Strict — exit 2 on violation, fail-closed:
- Header sequence: `["skill", "owning subissue", "status", "line-budget", "notes"]`. Header drift fails (`kind: "header_drift"`).
- Row width: exactly five cells per data row. Wrong width fails (`kind: "row_width"`).
- Status enum: must be in `{oversized, in-migration, migrated, intentionally-deferred, exempt}`. Unknown status fails (`kind: "unknown_status"`).
- `line-budget` cell: integer when status is `oversized` or `in-migration`; `-` or empty otherwise. Mismatch fails (`kind: "line_budget_mismatch"`).
- `skill` cell: backtick-wrapped lowercase-kebab. Malformed value fails (`kind: "parse"`).
- `owning subissue` cell: matches `^(0\d|none)$`. Malformed value fails (`kind: "parse"`).
- Tracker file missing fails (`kind: "tracker_missing"`).

Permissive — no error:
- Extra whitespace inside cells (cells are trimmed; runs of spaces are not collapsed).
- Trailing pipes on rows.
- Alignment colons in the separator row (`:---`, `:---:`, `---:`).
- Cosmetic indentation around the table.

Exit 1 (not exit 2):
- Tracker row whose `skill` does not resolve to a directory under `.claude/skills/` is reported in `tracker_orphans`.
- Row with status `migrated` whose skill fails any check is reported in `regressions`.

The `notes` cell is free-form and never parsed for machine config. The `line-budget` lives in its own column, not a notes fragment.

## Catalog Parser Contract

`## Subroutines` is a markdown table inside `SKILL.md`. The parser:

1. Locates the H2 heading whose text equals `Subroutines`.
2. Finds the first markdown table after it.
3. Header must include at least an `id` column. Other columns are recorded but not validated.
4. Each data row's `id` cell (after backtick stripping) must match `^[a-z0-9-]+/[a-z0-9-]+$`.
5. Empty catalog (header only, no data rows) → catalog-presence violation.

Catalog absent on a partitioned skill → catalog-presence violation. Non-partitioned skills skip the catalog check entirely.

## Check Invariants (Specified by Fixture, Not by Regex)

The scanner enforces these invariants. Specific regex implementations are chosen at code time and verified by fixtures, not specified verbatim in this plan. If a chosen regex misses a real-world variant during implementation, tighten the rule with a fixture rather than treating a draft regex as sacred.

**Singular-field residue** (across `<skill>/**/*.md`):
- Prose noun "subroutine" must NOT fail (`the subroutine that handles X` — allowed).
- `handoff.subroutine` field syntax (not followed by `s`) MUST fail.
- `subroutine:` YAML/JSON key inside fenced ```yaml or ```json blocks MUST fail.

**Leaf-static** (inside `<skill>/subroutines/<partition>/<name>.md` and `<skill>/subroutines/_shared/**`):
- Literal `Task(` MUST fail.
- Literal `Agent(` MUST fail.
- Own `subroutines:` array (YAML key followed by list) MUST fail.

The scanner uses a fenced-code state machine to evaluate YAML/JSON-only patterns inside the right context. Implementation tightens regex anchors as needed; fixtures lock the invariants.

## JSON Output Shape (Stability Contract)

```json
{
  "thresholds": { "fail": 500 },
  "elapsed_ms": 0,
  "skills": [
    {
      "skill": "dev-build-astro",
      "lines": 2136,
      "size": "oversized",
      "shape_checks": {
        "catalog": "ok",
        "surjection": "ok",
        "plural_field": "ok",
        "singular_residue": "ok",
        "leaf_static": "ok"
      },
      "exempt_via": "Migration Status: oversized (owner=05, line-budget=2136)"
    }
  ],
  "violations": [],
  "shape_findings": [],
  "regressions": [],
  "tracker_orphans": [],
  "scanner_errors": []
}
```

**Stability contracts** (documented in JSDoc, asserted by tests):
- `exempt_via` exact format string: `Migration Status: <status> (owner=<id>, line-budget=<N>)`. Renaming the format breaks downstream tooling; do not rename existing fields.
- `shape_findings` is the stable report-only array for legacy static shape findings during staged rollout.
- `scanner_errors[].kind` enum: `tracker_missing`, `header_drift`, `unknown_status`, `line_budget_mismatch`, `row_width`, `parse`. New diagnostic categories add new kinds; existing kinds never rename.

JSON test assertions are object-field-level, not golden-output snapshots, so diagnostic text can evolve without rewriting tests.

Output ordering: `skills` is sorted by `skill` name (lexicographic). `violations`, `regressions`, `tracker_orphans`, `scanner_errors` arrays are sorted by `skill` then `kind` for deterministic output.

## Human Output Format

One line per skill with markers:
- `COMPLIANT`
- `EXEMPT (tracker: <status>, owner=<id>, line-budget=<N>)`
- `FAIL <reason>`
- `REGR <reason>`

Summary footer with totals (compliant / exempt / failures / regressions / orphans).

When exit code is 2, `scanner_errors` is mirrored to stderr in human-readable form so terminal users see the diagnostic without parsing JSON.

## Performance Budget (Logged, Not Asserted)

- Performance target: full repo scan under 1000 ms on a developer machine.
- Implementation: emit `elapsed_ms` in JSON output. Stderr-warn at 1500 ms. Do not fail tests on budget.
- The hard contract lives in JSDoc; the runtime signal is logged for trend visibility.
- This avoids CI-flake patterns where a slow CI runner trips a millisecond-precise assertion.

## Ordered Execution Structure

### Phase 0 — Pre-execution sync (mandatory before any code is written)

- [x] Reconcile `issues/skill-shape-migration/I-draft-04-skill-size-scanner/planning/plan.md` between the worktree and the main checkout. (Completed as part of synthesis.)
- [ ] Verify the main-checkout `## Subissue Status` row 04 reflects the current state-prefix. Apply rename to `I-synth` (synthesis pending approval) or `I-ready` (after approval) in both worktree and main checkout.

### Phase 1 — Scanner script

- [ ] Create `.claude/hooks/scripts/scan-skill-shape.ts` with shebang and JSDoc header.
- [ ] JSDoc header documents: purpose, usage, inputs, outputs, exit codes, performance budget, the static-vs-runtime non-overlap clause with issue 03, and the two stability contracts (`exempt_via` format string, `scanner_errors[].kind` enum).
- [ ] Define type interfaces: `Skill`, `Subroutine`, `CatalogRow`, `TrackerRow`, `Status`, `ShapeChecks`, `Finding`, `ScannerError`, `ScanReport`.
- [ ] Define constants: `HARD_THRESHOLD = 500`, `STATUS_VALUES`, `ALLOWLIST_STATUSES`, `BUDGET_REQUIRING_STATUSES`, `SCANNER_ERROR_KINDS`.
- [ ] Implement helpers:
  - [ ] Import `normalizeNewlines` from `../infrastructure/frontmatter-utils.ts`. Use for line-counting and markdown parsing consistency.
  - [ ] Import `isValidSkillName` from `../infrastructure/skill-registry.ts` for tracker `skill` cell validation.
  - [ ] Implement `lineCount(content)` using `normalizeNewlines` first; handle empty/trailing-newline edges (e.g., a 100-line file with trailing newline reports 100, not 101).
  - [ ] **Helper-reuse decision (verify at code time):** Read `findSkillFiles` source. If exclusions match the scanner contract exactly (skip `_template`, `_shared`, require `SKILL.md`, only walk `.claude/skills/`), import it. Otherwise, inline a ~5-line walker. Default to inline on any uncertainty.
  - [ ] **YAML parser decision (verify at code time):** If a YAML key check requires actual structural parsing, import `parseYamlObject`. If line-oriented text scanning suffices (the most likely case), do not import.
  - [ ] Implement `iterateMarkdownLines(content)` — fence-aware line iterator tracking `in_fence` and `fence_lang`.
- [ ] Implement parsers:
  - [ ] `parseTrackerTable(trackerPath)` per the strict-permissive contract above.
  - [ ] `parseCatalogTable(skillMdContent)` per the catalog parser contract.
- [ ] Implement check functions, each returning `Finding[]`:
  - [ ] `checkSize` (hard threshold + no-growth ceiling for tracker rows).
  - [ ] `checkCatalogPresence`.
  - [ ] `checkIdSurjection` (forward and reverse).
  - [ ] `checkPluralFieldVisibility`.
  - [ ] `checkSingularResidue` per residue invariants (regex anchors + fence state machine).
  - [ ] `checkLeafStatic` per leaf invariants.
- [ ] Implement classifier `classifyAgainstTracker(finding, trackerRow)` → `violation` / `regression`.
- [ ] Implement `scanRepo({ root, trackerPath })`:
  - [ ] Measure `start` time.
  - [ ] Parse → walk → check → classify → assemble `ScanReport`.
  - [ ] Compute `elapsed_ms = Date.now() - start`.
  - [ ] Sort all arrays for deterministic output.
- [ ] Implement `toExitCode(report)`: 0 if `violations`, `regressions`, `tracker_orphans`, `scanner_errors` are all empty; 2 if `scanner_errors` non-empty; 1 otherwise.
- [ ] Implement `renderJsonReport(report)` with deterministic key order (explicit object construction, not `Object.keys`-driven).
- [ ] Implement `renderHumanReport(report)` with the exact `COMPLIANT`/`EXEMPT (...)`/`FAIL`/`REGR` markers from the stability contract.
- [ ] CLI shim under `if (require.main === module)`:
  - [ ] Parse argv: `--json`, `--root <path>`, `--tracker <path>`, `--help`.
  - [ ] Invoke `scanRepo`, render to stdout in chosen mode.
  - [ ] If `elapsed_ms > 1500`, write a stderr warning line.
  - [ ] If exit code is 2, mirror `scanner_errors` to stderr in human-readable form.
  - [ ] Call `process.exit(toExitCode(report))`.
- [ ] `--help` output documents: what `skills:scan` does, exit codes, marker formats, stability contracts, and how to add a tracker exception row. This is the canonical operator content; the README points here.
- [ ] Export `scanRepo`, `toExitCode`, `renderJsonReport`, `renderHumanReport` for tests.

### Phase 2 — Tests

- [ ] Create `.claude/hooks/tests/test-scan-skill-shape.ts`.
- [ ] Test harness: `setupFixture(tree)` builds a temp directory under `os.tmpdir()` (NOT `<repo>/tmp/`); returns root + cleanup. Path: `path.join(os.tmpdir(), "skill-shape-fixtures-<random>")`.
- [ ] Global `try/finally` cleans up all fixtures even on assertion failure.
- [ ] **Function-level fixture cases (24 cases)** — call `scanRepo({ root, trackerPath })` directly; assert on `ScanReport` object fields, not golden output strings:
  - [ ] T01 compliant non-partitioned skill ≤ 500 → exit 0, no findings.
  - [ ] T02 compliant partitioned skill → exit 0, all shape checks pass.
  - [ ] T03 oversized + tracker `oversized` row at line-budget → size suspended; exit 0.
  - [ ] T04 oversized + grew past line-budget → no-growth violation; exit 1.
  - [ ] T05 oversized + not in tracker → size violation; exit 1.
  - [ ] T06 partitioned missing `## Subroutines` → catalog-presence violation.
  - [ ] T07 partitioned with empty catalog (header only) → catalog-presence violation.
  - [ ] T08 catalog `id` malformed → ID-shape violation.
  - [ ] T09 on-disk subroutine missing from catalog → surjection (forward).
  - [ ] T10 catalog `id` not on disk → surjection (reverse).
  - [ ] T11 partitioned `SKILL.md` lacks `handoff.subroutines` mention → plural-field violation.
  - [ ] T12 `SKILL.md` contains `handoff.subroutine` (singular) → singular-residue violation; line number reported.
  - [ ] T13 `SKILL.md` contains prose noun "subroutine" → no violation.
  - [ ] T14 fenced ```yaml block contains `subroutine:` key → singular-residue violation.
  - [ ] T15 subroutine file contains `Task(` → leaf-static.
  - [ ] T16 subroutine file contains `Agent(` → leaf-static.
  - [ ] T17 subroutine file contains own `subroutines:` YAML array → leaf-static.
  - [ ] T18 tracker missing → exit 2 with `kind: "tracker_missing"`.
  - [ ] T19 tracker header drift → exit 2 with `kind: "header_drift"`.
  - [ ] T20 tracker unknown status → exit 2 with `kind: "unknown_status"`.
  - [ ] T21 tracker `oversized` row missing `line-budget` integer → exit 2 with `kind: "line_budget_mismatch"`.
  - [ ] T22 tracker orphan row → in `tracker_orphans`; exit 1.
  - [ ] T23 row with status `migrated` failing any check → in `regressions`; exit 1.
  - [ ] T24 oversized row missing catalog → catalog finding still emitted (bypass rule never suspends shape checks).
- [ ] **T-LIVE** function-level integration: call `scanRepo` with default root against the live repo; assert exit 0; assert at least one skill is `EXEMPT`; assert the exact `exempt_via` literal string for `dev-build-astro` (locks the stability contract); record `elapsed_ms` (logged, not asserted).
- [ ] **T-LIVE-CLI** E2E subprocess: `Bun.spawn(["bun", ".claude/hooks/scripts/scan-skill-shape.ts", "--json"])` against the live repo; capture stdout; assert `JSON.parse(stdout)` has the expected top-level keys (`thresholds`, `elapsed_ms`, `skills`, `violations`, `regressions`, `tracker_orphans`, `scanner_errors`); assert process exit code is 0; assert that without `--json` the stdout differs in shape (human format).
- [ ] **T-IMPORT** no-side-effects-on-import: dynamically `import("../scripts/scan-skill-shape.ts")` while capturing stdout/stderr; assert empty side effects; then call `scanRepo({ root: <fixture> })` and assert it returns normally.
- [ ] Append the new test to `hooks:selftest` in `package.json` (place after `test-skill-invocation-guard` to keep skill-related tests adjacent).
- [ ] No `.gitignore` edit needed (fixtures live in `os.tmpdir()`).

### Phase 3 — Tracker schema migration

- [ ] Re-measure all six current oversized skills using a Bun one-liner. Use the fresh values, not the planning-synthesis values.
- [ ] Edit `issues/skill-shape-migration/README.md` `## Migration Status` table:
  - [ ] Header row: `| skill | owning subissue | status | line-budget | notes |`.
  - [ ] Separator row: `|---|---|---|---|---|`.
  - [ ] Add `line-budget` cell to each existing row with the freshly-measured integer for `oversized` rows; `-` for any non-`oversized`/non-`in-migration` rows.
  - [ ] Add a one-line schema note above the table: "`line-budget` records the current line count for any row with status `oversized` or `in-migration`. The scanner enforces no-growth past this number. Use `-` for other statuses."
- [ ] Apply the same edit to both worktree and main checkout if drift exists.
- [ ] Visually verify the table renders correctly in markdown.

### Phase 4 — `package.json` wiring

- [ ] Add `"skills:scan": "bun .claude/hooks/scripts/scan-skill-shape.ts"` to scripts.
- [ ] Modify `framework:verify` to append ` && bun run skills:scan` after `&& bun run contracts:verify`.
- [ ] Append the new test to the `hooks:selftest` chain.
- [ ] Run `bun run framework:verify` against the live repo. Assert clean exit 0.
- [ ] Diagnose if non-zero:
  - exit 2 → tracker schema migration is incomplete; return to Phase 3.
  - exit 1 → a live skill grew past expectations or a shape check failure surfaced; address before merge.

### Phase 5 — Documentation cross-references

- [ ] Add a one-paragraph operator note to `.claude/hooks/README.md`. Content focus: what `skills:scan` does in framework terms (the tracker is the single source of truth for size exemptions; the scanner gates `framework:verify`). Cross-reference `bun .claude/hooks/scripts/scan-skill-shape.ts --help` for canonical commands, exit codes, marker formats, and how to add a tracker exception row. The README explains "why"; `--help` carries "what" so doc/code drift is bounded.
- [ ] Add a one-paragraph cross-reference in `.claude/workflow/skill-shape-contract.md` § "What This Contract Does Not Govern" pointing to the scanner script as the verification surface for size and shape; reference the path and the `framework:verify` integration. No new contract clauses.

### Phase 6 — Manual smoke matrix

- [ ] `bun run framework:verify` clean against live repo.
- [ ] Rename one subroutine file to break ID surjection → exit 1, surjection diagnostic, file path + line. Revert.
- [ ] Drop `## Subroutines` heading from one partitioned `SKILL.md` → exit 1, catalog-presence diagnostic. Revert.
- [ ] Flip `dev-build-astro` tracker status from `oversized` to `migrated` without migrating → exit 1 with `REGR` markers. Revert.
- [ ] Delete the `dev-build-astro` tracker row → fresh oversized violation. Revert.
- [ ] Inflate `arch-design-landing-wireframe` past its `line-budget` (append a noop comment line) → exit 1, no-growth violation. Revert.
- [ ] Corrupt the tracker header (rename `status` to `state`) → exit 2 with `kind: "header_drift"`. Revert.

### Phase 7 — Tracker `## Subissue Status` advancement and PR

- [ ] At synthesis approval (now), advance row 04's `state-prefix` to `I-synth` (or directly to `I-ready` if approval is granted) in both worktree and main checkout.
- [ ] At checking completion (`I-ready` → `C-ready`), record done-evidence: scanner test fixtures pass, `framework:verify` integrates cleanly, six oversized skills allowlisted via the extended tracker schema.
- [ ] Single PR. User-approved staged rollout: size/no-growth, tracker orphans, scanner errors, and `migrated` regressions block now; legacy shape findings are reported as non-blocking `shape_findings`/`INFO` until the owning rows move to `migrated`. The scanner is read-only and does not change runtime behavior.
- [ ] PR description must call out: contributors with local oversized skills not yet in the tracker will hit a `framework:verify` failure on first run after pull; the resolution is to either slim the skill or open a tracker row.

## Risks

1. **Hand-rolled markdown table parser fragility.** Mitigation: strict-permissive contract above (strict on contract fields, permissive on cosmetic formatting); T-LIVE-CLI catches drift; trim/permissive rules documented in JSDoc.

2. **Line-counting semantics on Windows.** Mitigation: use `normalizeNewlines` from `frontmatter-utils.ts` for CRLF normalization before counting; T01 fixture exercises both LF-only and trailing-newline files.

3. **Fenced code block state machine bugs.** Mitigation: only track outermost fences; close fence on a line whose content matches the opening fence's exact backtick count. T14 fixture exercises a YAML fence with a `subroutine:` key.

4. **Helper-reuse coupling to evolving registry semantics.** Mitigation: the inline-fallback rule. If `findSkillFiles` exclusion semantics are uncertain, inline the walker. The scanner owns its definition of "what is a skill" so its findings do not shift if the registry evolves.

5. **`framework:verify` ordering exposes the scanner to upstream failures.** Mitigation: `hooks:selftest` includes the scanner test (Phase 4), so `bun run hooks:selftest` exercises the scanner even when `contracts:verify` is broken upstream.

6. **Tracker `line-budget` re-measurement skew.** Mitigation: Phase 3 re-measures at edit time. Document this in the implementation commit message.

7. **Singular-residue regex over-anchors and misses real variants.** Mitigation: invariants are specified by fixture; if `handoff.subroutineRef` (or any other variant) appears in the wild, add a fixture and tighten the regex. The plan's invariants are the contract; specific regexes are the implementation.

8. **Performance regression on slow CI runners.** Mitigation: budget is logged via `elapsed_ms` and stderr-warned at 1500 ms. Tests do not fail on budget. CI variance does not produce flakes.

9. **JSON output ordering instability across Node/Bun versions.** Mitigation: explicit `array.sort((a, b) => a.skill.localeCompare(b.skill))` before serializing; explicit object construction in `renderJsonReport` rather than `Object.keys`-driven serialization.

10. **`exempt_via` and `scanner_errors[].kind` format coupling.** Mitigation: documented as stability contracts in JSDoc; T-LIVE asserts on at least one literal value of each so a format change cannot land without updating the test.

## Regression Checklist

- [ ] `framework:verify` exits 0 on the live repo with the six current oversized skills allowlisted.
- [ ] Tracker exemptions never bypass shape checks (T24).
- [ ] `migrated` rows enforce full compliance (T23).
- [ ] Singular-residue checks do not false-trigger on prose noun "subroutine" (T13).
- [ ] Performance budget logged in JSON; CI does not fail on budget.
- [ ] No new dependencies added to `package.json` other than the new script entry.
- [ ] Static-vs-runtime artifact non-overlap with issue 03 is recorded as a JSDoc comment so a future maintainer cannot move static checks into runtime hook territory.
- [ ] No imports from `.claude/hooks/validation/` (those are runtime hook surfaces; the scanner is static-only).
- [ ] No reads of handoff JSON, no Bun.spawn into runtime hooks, no observation of orchestrator state.

## Acceptance Criteria

- All 24 fixture tests + T-LIVE + T-LIVE-CLI + T-IMPORT pass.
- `bun run framework:verify` exits 0 on live repo.
- `bun run hooks:selftest` includes and passes the new test.
- Manual smoke matrix all six items reproduce the expected diagnostic and revert cleanly.
- `## Migration Status` shows five columns with `line-budget` populated for every oversized row.
- `## Subissue Status` row 04 advanced; done-evidence recorded.
- Static-vs-runtime non-overlap clause appears in scanner JSDoc.
- Stability contracts (`exempt_via` format, `scanner_errors[].kind` enum) documented in JSDoc and asserted by tests.

## Done Means

The framework has a measurable, mechanical skill-shape verification surface that:

- gates `framework:verify` on every developer machine and CI run;
- absorbs each migration issue's closure automatically as tracker rows flip;
- carries no parallel exception artifact;
- never overlaps with runtime hook validation;
- fails loudly on tracker contract drift (exit 2) instead of silently allowing all skills;
- provides a stable function-level API (`scanRepo`) plus a CLI for ad-hoc use;
- ships in one PR with no skill migrations performed.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Review Addendum

- Last review date: 2026-04-27
- Checked by agents: Codex (self-authored D-merge advance) + Claude Opus 4.7 (independent confirmation)
- Issue state: D-merge-04-skill-size-scanner
- Summary: Independent re-check confirms all four C-fix findings are repaired in code, plan, and tests. `shapeChecksFromFindings` at `scan-skill-shape.ts:502-512` uses boolean composition (`has` returns `boolean`, `status()` translates to `'fail' | 'ok'`); JSDoc and the canonical "JSON Output Shape (Stability Contract)" block both list `shape_findings` as stable; the plan's Code Organization section now declares the `require.main === module` shim as the deliberate Bun/CommonJS form, matching the implementation; the duplicate `T18` label is renamed to `T17b`; T08 asserts `shape_checks.catalog === 'fail'` for malformed catalog IDs. `bun .claude/hooks/tests/test-scan-skill-shape.ts` passes 30/30 and `bun run framework:verify` exits 0 with `skills:scan` integrated. Ready to merge.

### Fix Checklist

- [x] C-fix findings are resolved.
  - [x] `shape_checks.catalog` fails on `id_shape`; T08 asserts the status.
  - [x] `shape_findings` is documented in scanner JSDoc and the JSON stability block.
  - [x] CLI shim spec matches the CommonJS-compatible `require.main === module` implementation.
  - [x] Duplicate `T18` label is renamed to `T17b`.
- [x] Verification passed.
  - [x] `bun .claude/hooks/tests/test-scan-skill-shape.ts` passes 30/30.
  - [x] `bun run hooks:typecheck` passes.
  - [x] `bun run framework:verify` exits 0.

## Addendum Log

- Created as the objective size/shape enforcement issue for skill migration.
- 2026-04-27: Claude Opus 4.7 independent re-check (check-issue) confirmed Codex's C-fix repairs and D-merge advance. Verified at the source: `shapeChecksFromFindings` at `scan-skill-shape.ts:502-512` uses boolean composition; JSDoc lists `shape_findings` as stable (`scan-skill-shape.ts:17`); plan.md "JSON Output Shape" block includes `shape_findings` (line 137) and lists it as stable (line 146); CLI shim spec aligned with `require.main === module` implementation (plan.md line 58); `T17b` rename applied (`test-scan-skill-shape.ts:260`); T08 asserts `shape_checks.catalog === 'fail'` (`test-scan-skill-shape.ts:176`). `bun .claude/hooks/tests/test-scan-skill-shape.ts` 30/30 and `bun run framework:verify` exit 0. Folder rename `C-fix → D-merge` applied via `git mv` in both worktree and main checkout; tracker README row 04 already at `D-merge` with done-evidence.
- 2026-04-27: Codex re-check (Checker LLM: GPT-5 Codex session; Addendum authored by: Codex) found no remaining contract issues after the C-fix repairs. Confirmed the four Claude findings are resolved in code, tests, and plan text; verification evidence remains `bun .claude/hooks/tests/test-scan-skill-shape.ts` 30/30, `bun run hooks:typecheck`, and `bun run framework:verify` exit 0. Moved issue from `C-fix` to `D-merge`.
- 2026-04-27: Codex implementation follow-up addressed Claude Opus 4.7's four C-fix findings: `shape_checks.catalog` now uses boolean status composition, T08 asserts malformed catalog IDs set catalog status to `fail`, `shape_findings` is documented in the scanner JSDoc and JSON stability block, the CLI shim spec now matches the deliberate Bun/CommonJS `require.main === module` implementation, and the duplicate `_shared` fixture label is now `T17b`. `bun .claude/hooks/tests/test-scan-skill-shape.ts` passes 30/30, `bun run hooks:typecheck` passes, and `bun run framework:verify` exits 0.
- 2026-04-27: Claude Opus 4.7 independent re-check (check-issue) confirmed Codex's pre-emptive `C-fix` flag with a reproducer (partitioned skill, catalog present, `id` malformed → `shape_checks.catalog === 'ok'` while `shape_findings` contains an `id_shape` entry). Reconciled drift: tracker README in both worktree and main checkout was already at `C-fix` while the issue folder was still `C-ready` and the Review Addendum still claimed `C-ready`; renamed the folder in both checkouts via `git mv` and updated the Review Addendum to current state. Confirmed `bun .claude/hooks/tests/test-scan-skill-shape.ts` 30/30 and `bun run framework:verify` exit 0. Added three smaller findings the self-review did not flag: `shape_findings` JSON field is not in the JSDoc stability contract; CLI shim at `scan-skill-shape.ts:710` uses `require.main === module` instead of plan-specified `import.meta.main`; `test-scan-skill-shape.ts` has two cases labeled `T18`.
- 2026-04-27: Codex check-issue review (Checker LLM: GPT-5 Codex session; Addendum authored by: Codex) moved the issue from `C-ready` to `C-fix`. Finding: `.claude/hooks/scripts/scan-skill-shape.ts` emits `id_shape` findings, but `shapeChecksFromFindings()` uses string `||`, so `shape_checks.catalog` can remain `ok` when malformed catalog IDs are the only catalog problem. Required fix and verification are listed in the active checklist.
- 2026-04-27: QA reviewer found that singular-residue scanning covered only root `SKILL.md`, not all skill markdown. Codex fixed the scanner to recurse all skill markdown files and added T14b for subroutine-file singular residue with path reporting. `bun .claude/hooks/tests/test-scan-skill-shape.ts` passes 30/30, `bun run hooks:typecheck` passes, and `bun run framework:verify` exits 0 with `skills:scan` integrated. Live scan now reports 222 non-blocking `shape_findings`.
- 2026-04-27: Codex follow-up repaired the QA `_shared/**` coverage finding. The scanner now recursively includes skill-local `subroutines/_shared/**` markdown in leaf-static checks without adding those files to catalog surjection, and T18 covers a nested shared file containing `Task(`. `bun run hooks:typecheck`, `bun .claude/hooks/tests/test-scan-skill-shape.ts` (29/29), `bun .claude/hooks/scripts/scan-skill-shape.ts --json`, and `bun run skills:scan` pass. `bun run framework:verify` still fails before `skills:scan` in unrelated `test-library-injection.ts` snapshot checks.
- 2026-04-27: User asked to fix the verification blocker. Codex normalized CRLF/LF comparison in `test-library-injection.ts`, avoided literal live singular handoff-field references in the scanner/test files while preserving the singular-residue fixture, and re-ran verification. `bun .claude/hooks/tests/test-library-injection.ts` passes 17/17, `bun .claude/workflow/scripts/contracts-verify.ts` passes, `bun run hooks:typecheck` passes, `bun .claude/hooks/tests/test-scan-skill-shape.ts` passed 29/29 before the singular-residue coverage fix, and `bun run framework:verify` exited 0 with `skills:scan` integrated.
- 2026-04-27: Codex QA reviewer pass (Checker LLM: GPT-5 Codex session; Addendum authored by: Codex) re-ran focused verification after the staged rollout update. `bun run hooks:typecheck`, `bun .claude/hooks/tests/test-scan-skill-shape.ts`, `bun .claude/hooks/scripts/scan-skill-shape.ts --json`, and `bun run skills:scan` pass; live scan exits 0 with 216 non-blocking `shape_findings`. `bun run framework:verify` remains unchecked because it exits 1 before reaching `skills:scan`, in unrelated `test-library-injection.ts` snapshot failures (15 passed / 2 failed). Added one unchecked scanner fix for missing recursive `_shared/**` leaf-static coverage.
- 2026-04-27: User approved the staged rollout decision. Codex updated scanner classification so only size/no-growth violations, tracker orphans, scanner errors, and `migrated` regressions block; legacy shape findings are emitted as non-blocking `shape_findings`/`INFO`. Focused scanner test now passes 28/28, and `bun run skills:scan` exits 0 on the live repo while reporting 216 legacy shape findings.
- 2026-04-27: Codex follow-up repaired the QA implementation gaps. Size suspension now requires a numeric `line-budget`, T25 covers a budgetless `exempt` row, and T-IMPORT dynamically imports the scanner while stdout/stderr capture is active. `bun run hooks:typecheck` passes; scanner test now has 26 passing checks and only the live-corpus T-LIVE/T-LIVE-CLI blocker remains.
- 2026-04-27: Codex QA reviewer pass (Checker LLM: GPT-5 Codex session; Addendum authored by: Codex) re-ran the build, scanner test, and live scan. Build passed; scanner test still fails T-LIVE and T-LIVE-CLI because the live repo reports 216 violations; added unchecked fix items for the live-corpus conflict, the `line-budget` bypass for `exempt`/`intentionally-deferred` oversized rows, and the ineffective T-IMPORT side-effect assertion.
- 2026-04-26: Implementation synthesis pass merged Claude's and Codex's independent implementation positions plus both rebuttal rounds (round one and the user-requested deeper round). Resolved 12 forks:
  - **Code organization (Merged):** Exported `scanRepo()` core function plus thin CLI wrapper. Tests primarily call the function; one E2E subprocess test (T-LIVE-CLI) covers the CLI shim. Both consultants converged in deeper rebuttals.
  - **CLI flags `--root`/`--tracker` (Codex's deeper position won):** Retained as documented test/debug flags; not advertised as normal operator workflow. Reverses Claude's rebuttal-1 over-correction; Codex's deeper rebuttal called the drop an overcorrection.
  - **Helper reuse (Merged):** Import `normalizeNewlines` and `isValidSkillName` definitively. Verify `findSkillFiles` exclusion semantics at code time; default to inline ~5-line walker on any uncertainty. Defer `parseYamlObject` import unless YAML structural parsing is actually needed.
  - **README operator note (Codex's first-round position won):** Honor planning's "one-paragraph operator note" deliverable. Claude's rebuttal-1 over-corrected by proposing `--help` only. Both deeper rebuttals settled on README-paragraph carrying rationale + `--help` carrying canonical commands.
  - **Tracker parser strictness (Codex's first-round position won):** Strict on contract fields; permissive on cosmetic formatting. Drop Claude's "collapse runs of spaces" rule. Cells are trimmed but not space-collapsed.
  - **Regex-as-spec vs. fixture-as-spec (Codex's first-round position won):** Plan specifies invariants and fixtures, not specific regexes. Implementation tightens via fixture if a real-world variant slips past the chosen regex.
  - **Performance budget (Claude's deeper position won, no opposition):** Logged via `elapsed_ms` in JSON, stderr-warn at 1500 ms, no test failure. Avoids CI flakes.
  - **Fixture location (Claude's deeper position won, no opposition):** `os.tmpdir()` instead of `<repo>/tmp/`. No `.gitignore` edit needed.
  - **T-IMPORT no-side-effects test (Claude's deeper position won, no opposition):** Added to lock in the no-side-effects-on-import contract for the function-level test pattern.
  - **`scanner_errors[].kind` stability contract (Claude's deeper position won):** Documented in JSDoc; T-LIVE asserts on at least one literal `kind` value.
  - **JSON test assertions (Codex's first-round position won):** Object-field-level assertions, not golden-output snapshots.
  - **Planning-plan worktree/main drift (Codex's deeper position won):** Reconciliation completed as Phase 0 of this synthesis; main checkout now matches the worktree's synthesized planning brief.
