# 04 Skill Size Scanner Planning

## User Intent Snapshot

- **Requested change:** Add scanner enforcement for oversized or old-shape skill files.
- **Outcome sought:** The migration has measurable exceptions and regression protection.
- **Why this matters now:** Individual skill migrations (issues 05-08) need a baseline and a closure gate so they can land independently without contract drift.
- **Constraints and exclusions:** Do not migrate any skill in this issue. Do not duplicate hook validation owned by issue 03. Do not introduce a parallel exception artifact that can drift from the umbrella tracker.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Decision trigger:** Approve scanner work after the contract (issue 01), generators (issue 02), and runtime validation (issue 03) decisions are stable. All three are at `D-merge`; the gate is open.

## Scope

- One read-only TypeScript scanner that measures every skill against the durable shape contract from `D-merge-01-skill-shape-contract` and the umbrella tracker.
- Static line-count enforcement with a single hard threshold and a recorded per-row no-growth ceiling for tracker-exempt rows.
- Mechanical shape checks for partitioned skills: subroutine catalog presence, catalog-to-disk ID surjection, plural `handoff.subroutines` visibility, singular-field residue rejection, subroutine-leaf static check.
- Tracker schema extension: add an explicit `line-budget` column to `## Migration Status` so scanner-critical exception data lives in a parsed cell, not in free-form notes.
- Verification command wiring into `framework:verify` after `contracts:verify`.
- Stable JSON output and reviewer-friendly human output for downstream `check-issue` consumption.

## Non-goals

- No skill migration in this issue. Oversized skills move under issues 05-08.
- No runtime handoff inspection. Issue 03's hooks (`validate-handoff-schema.ts`, `validate-skill-invocation.ts`, etc.) own that lane.
- No content-quality scoring. Shape checks are syntactic only; the scanner does not judge prose.
- No parallel JSON exception baseline. The umbrella tracker is the single source of truth.
- No edits to `_template/SKILL.md`, `meta-create-skill`, hook validation, schemas, or runtime resolvers.
- No "auto-fix" mode. The scanner is read-only.

## Deliverables

- `.claude/hooks/scripts/scan-skill-shape.ts` — the scanner.
- `.claude/hooks/tests/test-scan-skill-shape.ts` — unit tests covering every check class plus tracker-parse failures.
- `package.json` script `skills:scan` and integration into `framework:verify`.
- Tracker schema extension in `issues/skill-shape-migration/README.md`: add `line-budget` column to `## Migration Status`, populate existing oversized rows, document the column meaning above the table.
- One-paragraph operator note in `.claude/hooks/README.md` describing how to add a tracker exception.
- One-paragraph cross-reference in `.claude/workflow/skill-shape-contract.md` § "What This Contract Does Not Govern" pointing at the scanner script as the verification surface for size and shape. No new contract clauses.

## Inputs Reviewed

- `issues/skill-shape-migration/README.md` — umbrella tracker (Subissue Status, Migration Status, Global Guardrails, Umbrella Close Criteria).
- `.claude/workflow/skill-shape-contract.md` — durable shape contract from issue 01 (now `D-merge`).
- Existing skill inventory under `.claude/skills/` — 30 skills, 6 oversized (>500 lines): `dev-build-astro` (2136), `design-create-components` (769), `design-create-mockup` (667), `meta-create-skill` (646), `test-audit-technical-seo` (639), `arch-design-landing-wireframe` (533).
- Borderline non-oversized skills: `test-review-code` (447), `write-content` (430).
- Existing enforcement script convention: `.claude/hooks/scripts/{generate-checksums.ts, validate-wireframe-contract.ts, verify-astro-checksums.ts}`.
- Existing test convention: `.claude/hooks/tests/test-*.ts` self-tests run by `hooks:selftest`.
- `package.json` script chain: `framework:verify = hooks:verify && test-workspace-paths && contracts:verify && integrations:verify`.

## Inherited Agreements

From `D-merge-01-skill-shape-contract`:
- `handoff.subroutines` is the canonical plural field name (optional ordered array, 0..N). The singular `handoff.subroutine` is forbidden in framework files.
- Partitioned skills must include a `## Subroutines` catalog with `id`, `purpose`, `use when`, optional `key inputs/outputs`, optional `multi-subroutine fit`.
- Subroutine IDs are exactly two kebab-case segments matching `subroutines/<partition>/<name>.md`.
- `SKILL.md` must include a local-planning instruction block referencing `handoff.subroutines` for Direct Mode preservation.
- Subroutines must not call `Task`/`Agent` or dispatch to siblings (leaf-executor rule).
- Size is a pressure signal owned by this issue, not a contract clause. Obligations move to the right file rather than disappearing.

From `D-merge-02-meta-skill-enforcement`:
- Generators and templates already follow the contract; new skills produced through `meta-create-skill` will pass shape checks by construction.

From `D-merge-03-runtime-validation`:
- Runtime validation lives in hooks observing handoff JSON. The scanner must not duplicate runtime observations.

## Findings

The two consultant positions converge on one scanner shipping size + shape checks together, wired into `framework:verify`, with the umbrella tracker as the visible owner map. Real disagreement narrowed to one structural question and one threshold question.

### Resolved forks

1. **Scanner location.** Both agree: `.claude/hooks/scripts/scan-skill-shape.ts` for the script, `.claude/hooks/tests/test-scan-skill-shape.ts` for the tests. Matches existing convention (`scripts/` is enforcement, `tests/` is `test-*.ts` self-tests).
2. **Wiring.** Both agree: `framework:verify` after `contracts:verify`.
3. **No-growth check.** Both agree: every tracker exception row carries a recorded line ceiling; growth past it is a violation. Disagreement was where the ceiling lives, not whether it exists.
4. **Helper reuse.** Both agree: survey existing helpers (`hooks/validation/`, `hooks/scripts/`) before writing a new walker; reuse the YAML-frontmatter parser already in use.
5. **Static-vs-runtime non-overlap.** Both agree: scanner reads file content only; issue 03 hooks observe runtime artifacts only; the artifacts are disjoint.
6. **Shape checks (mostly).** Both agree on catalog presence, catalog-to-disk ID surjection, plural-field visibility, singular-field residue rejection, subroutine-leaf static check.
7. **Tracker reverse checks.** Both agree: orphan rows fail; rows with status `migrated` that fail any check are regressions.
8. **Output.** Both agree on `--json` plus human-readable; both agree the per-skill line should distinguish "compliant" from "exempt via tracker".
9. **Exit codes.** Both agree: 0 clean, 1 violations/regressions/orphans, 2 scanner self-failure.
10. **Bypass rule.** Both agree: tracker exemptions only suspend the size hard fail; shape checks always apply.

### Decision-required forks (resolved by this synthesis)

1. **Where does the line-budget live?**
   - Claude's first rebuttal: inside the existing `notes` cell as a `line-budget: <N>` fragment.
   - Codex's deeper rebuttal: in an explicit dedicated tracker column or a checked separate file, because mixing prose and machine-config in one cell is fragile.
   - **Decision: explicit column.** Codex's option 1 wins. Add a `line-budget` column to the `## Migration Status` table. The notes column stays free-form prose. The scanner parses by header. A reviewer editing notes for readability cannot corrupt scanner state. Single source of truth (Claude's win) is preserved; structural separation (Codex's win) is preserved.

2. **400-line warning band: keep or drop?**
   - Claude's first rebuttal: drop, single 500.
   - Codex's first rebuttal: keep 400/500 split.
   - Claude's second rebuttal: re-adopt 400/500 in a separate `warnings` array.
   - Codex's deeper rebuttal: drop again — warning on `test-review-code` and `write-content` is noise before they are migration targets.
   - **Decision: drop. Single 500-line threshold.** Both consultants flipped twice; the last-word reasoning on each side is even, but the framework's verification surface is binary (pass/fail) and adding a third advisory state is new convention with no precedent. The complexity posture pushes toward the lower-complexity option. If `test-review-code` ever crosses 500, the same workflow exists then as now: slim it or open a tracker exception row. Early-pressure value is hypothetical; noise cost is concrete.

3. **Local-planning block heuristic.**
   - Claude's first rebuttal: keywords ("local plan", "best-fit", `NEEDS_CLARIFICATION`) near a `handoff.subroutines` mention.
   - Codex's deeper rebuttal: drop the keyword heuristic; reduce to mechanical structural rules (mention the plural field + have a catalog).
   - **Decision: drop the keyword heuristic.** Codex is right that "favored phrase" detection is content-quality scoring. The structural rules — plural-field mention plus catalog presence — already capture the contract obligation without prose judgment. If a partitioned `SKILL.md` mentions `handoff.subroutines` and exposes a catalog, Direct Mode local planning is documented enough for issue 03's hooks to enforce the rest.

## Decision

Build one read-only TypeScript scanner at `.claude/hooks/scripts/scan-skill-shape.ts` that:

1. Walks `.claude/skills/` excluding `_shared` and `_template`.
2. For every skill, counts `SKILL.md` lines and applies a single 500-line hard threshold.
3. For every partitioned skill (non-empty `subroutines/`), runs four mechanical shape checks: catalog presence, catalog-to-disk ID surjection, plural-field visibility, singular-field residue rejection.
4. For every subroutine file, runs the leaf-executor static check (`Task(`, `Agent(`, own-`subroutines:` arrays forbidden).
5. Parses `issues/skill-shape-migration/README.md` `## Migration Status` table with a strict five-column row schema: `skill | owning subissue | status | line-budget | notes`.
6. Treats rows with `status` in `{oversized, in-migration, intentionally-deferred, exempt}` as the size-allowlist; for `oversized` and `in-migration` rows, enforces the row's `line-budget` as a no-growth ceiling.
7. Treats rows with `status = migrated` as full-compliance rows (size + shape) and reports failures as regressions.
8. Reports tracker rows whose `skill` does not resolve on disk as orphans.
9. Emits human-readable output plus `--json`, with per-skill markers `COMPLIANT` / `EXEMPT` / `FAIL` / `REGR`.
10. Exits 0 clean, 1 on violations/regressions/orphans, 2 on scanner self-failure (parse error, missing tracker, etc.).
11. Wires into `framework:verify` after `contracts:verify` via a new `package.json` script `skills:scan`.

Tracker schema change: extend `## Migration Status` from four columns to five, adding `line-budget` between `status` and `notes`. Populate existing oversized rows with their current line counts. Document the column above the table.

This decision is execution-ready. No user-only forks remain.

## Detailed Checklist

### A. Scanner script (`.claude/hooks/scripts/scan-skill-shape.ts`)

- [ ] Survey `.claude/hooks/validation/` and `.claude/hooks/scripts/` for an existing skill-walker helper. Reuse if present; otherwise add a small one in the script with a TODO note for later promotion to `_shared`.
- [ ] Reuse the existing `js-yaml` import and any frontmatter helper already used by hooks.
- [ ] Walk `.claude/skills/` excluding `_shared/` and `_template/`. Each `<skill>/SKILL.md` is a candidate.
- [ ] Detect partitioned skills by presence of a non-empty `<skill>/subroutines/` directory excluding `_shared`.
- [ ] **Size check.** Count `SKILL.md` lines (newline count + 1 if non-empty). Hard threshold: 500. Allowlist suspension: status in `{oversized, in-migration, intentionally-deferred, exempt}` from the tracker row.
- [ ] **No-growth check.** For tracker rows with status `oversized` or `in-migration`, the row's `line-budget` is the ceiling. `lines > line-budget` is a violation regardless of allowlist.
- [ ] **Catalog presence.** Partitioned skill: `SKILL.md` must contain a `## Subroutines` heading with at least one row whose `id` matches `^[a-z0-9-]+/[a-z0-9-]+$`.
- [ ] **ID surjection.** Set equality between (a) on-disk subroutine files under `<skill>/subroutines/<partition>/<name>.md` excluding `_shared` and (b) catalog `id` values. Missing on either side fails.
- [ ] **Plural-field visibility.** Partitioned `SKILL.md` must mention `handoff.subroutines` at least once. (Replaces the keyword heuristic.)
- [ ] **Singular-field residue.** Anywhere under `<skill>/`: forbid `handoff.subroutine\b` (without trailing `s`), and forbid `subroutine:` YAML keys inside fenced ` ```yaml ` or ` ```json ` blocks. The prose noun "subroutine" is allowed.
- [ ] **Subroutine-leaf static check.** Inside any `<skill>/subroutines/<partition>/<name>.md` and `<skill>/subroutines/_shared/**`: forbid literal `Task(`, `Agent(`, or own-`subroutines:` arrays.
- [ ] **Tracker parser.** Read `issues/skill-shape-migration/README.md`. Locate `## Migration Status`. Parse the markdown table strictly:
  - Required headers, in order: `skill | owning subissue | status | line-budget | notes`.
  - `skill` cell: backtick-wrapped lowercase-kebab; must resolve to `.claude/skills/<skill>/`.
  - `owning subissue`: numeric (e.g., `05`) or `none`.
  - `status`: enum `{oversized, in-migration, migrated, intentionally-deferred, exempt}`.
  - `line-budget`: integer for `oversized`/`in-migration`; `-` (or empty) otherwise.
  - `notes`: free-form prose; not parsed for machine config.
- [ ] **Tracker schema failure → exit 2.** Header drift, unknown status, malformed line-budget cell, or missing required column fails with exit 2 and a "scanner self-failure" diagnostic.
- [ ] **Orphan rows.** A row whose `skill` does not resolve on disk is reported in the `tracker_orphans` array and triggers exit 1.
- [ ] **Migrated regressions.** A row with status `migrated` whose skill fails any size or shape check is a regression and triggers exit 1.
- [ ] **Bypass rule.** Tracker allowlist only suspends the size hard fail. Shape checks (catalog, surjection, plural-field, singular residue, leaf-static) always apply, regardless of status.
- [ ] **JSON output (`--json` flag).** Top-level shape:
  ```json
  {
    "thresholds": { "fail": 500 },
    "skills": [
      { "skill": "dev-build-astro", "lines": 2136, "size": "oversized", "shape_checks": { "catalog": "ok", "surjection": "ok", "plural_field": "ok", "singular_residue": "ok", "leaf_static": "ok" }, "exempt_via": "Migration Status: oversized (owner=05, line-budget=2136)" }
    ],
    "violations": [],
    "regressions": [],
    "tracker_orphans": []
  }
  ```
- [ ] **Human output.** One line per skill. Markers: `COMPLIANT`, `EXEMPT (tracker: <status>, owner=<id>, line-budget=<N>)`, `FAIL <reason>`, `REGR <reason>`. Plus a short summary footer.
- [ ] **Exit codes.** `0` when `violations`, `regressions`, `tracker_orphans` are all empty. `1` when any are non-empty. `2` for scanner self-failure.
- [ ] **Performance budget.** Document an O(skills × file size) target with an expected wall-clock under 1 second on a developer machine. Header comment records the budget.

### B. `package.json` and `framework:verify` wiring

- [ ] Add `"skills:scan": "bun .claude/hooks/scripts/scan-skill-shape.ts"`.
- [ ] Append `&& bun run skills:scan` to `framework:verify` after `contracts:verify`.
- [ ] Run `bun run framework:verify` and confirm clean pass against the live repo (after the tracker schema migration in step D below).

### C. Tests (`.claude/hooks/tests/test-scan-skill-shape.ts`)

Fixture-based unit tests covering every check class. Each fixture is a small in-memory or `tmp/` directory tree.

- [ ] Compliant skill (size <= 500, partitioned, all shape checks pass) → no findings.
- [ ] Non-partitioned skill (no `subroutines/` dir) → only size + singular-residue checks apply; shape checks skipped.
- [ ] Oversized + allowlisted (status `oversized`, lines == line-budget) → size suspended; shape checks pass; no findings.
- [ ] Oversized + allowlisted but grown past line-budget → no-growth violation in `violations`.
- [ ] Oversized + not in tracker → size violation in `violations`.
- [ ] Partitioned skill missing `## Subroutines` catalog → catalog-presence violation.
- [ ] Catalog `id` not matching kebab pattern → ID-shape violation.
- [ ] On-disk subroutine missing from catalog (surjection break) → surjection violation.
- [ ] Catalog `id` not resolving on disk (reverse surjection break) → surjection violation.
- [ ] `SKILL.md` lacks any `handoff.subroutines` mention → plural-field violation.
- [ ] `SKILL.md` contains `handoff.subroutine` (singular) → singular-residue violation.
- [ ] Subroutine file contains `Task(` or `Agent(` → leaf-static violation.
- [ ] Subroutine file declares its own `subroutines:` array → leaf-static violation.
- [ ] Tracker missing → exit 2 (scanner self-failure).
- [ ] Tracker header drift → exit 2.
- [ ] Tracker unknown status → exit 2.
- [ ] Tracker `line-budget` cell malformed (non-integer for oversized row) → exit 2.
- [ ] Tracker orphan row (status not `migrated`, skill missing on disk) → in `tracker_orphans`, exit 1.
- [ ] Migrated row failing any check → in `regressions` with "regressed migrated skill" diagnostic, exit 1.
- [ ] Tracker exemption never bypasses shape checks (oversized + missing catalog still fails the catalog check).
- [ ] Live tracker parses cleanly (integration test against the real `issues/skill-shape-migration/README.md`).
- [ ] Wire the new test into `hooks:selftest` in `package.json`.
- [ ] Add a runtime-overhead assertion: full repo pass under 1 second on a developer machine.

### D. Tracker schema migration

- [ ] Edit `issues/skill-shape-migration/README.md` `## Migration Status` table:
  - [ ] Change header to `| skill | owning subissue | status | line-budget | notes |`.
  - [ ] Update separator row to five `---` cells.
  - [ ] Add `line-budget` cell to every existing row. For the six current oversized rows, populate with the current line count: `dev-build-astro = 2136`, `design-create-components = 769`, `design-create-mockup = 667`, `meta-create-skill = 646`, `test-audit-technical-seo = 639`, `arch-design-landing-wireframe = 533`. (Re-measure at implementation time in case files change.)
  - [ ] Add a one-line schema note above the table: "`line-budget` records the current line count for any row with status `oversized` or `in-migration`. The scanner enforces no-growth past this number. Use `-` for other statuses."
- [ ] Update `## Subissue Status` row for issue 04: prefix advances to the next durable state at synthesis approval; done-evidence cites scanner test fixtures and `framework:verify` integration.
- [ ] Confirm no `## Migration Status` row references a deleted skill.

### E. Documentation cross-references

- [ ] Add a one-paragraph note to `.claude/workflow/skill-shape-contract.md` § "What This Contract Does Not Govern" pointing to the scanner script as the verification surface for size and shape. No new contract clauses.
- [ ] Add a one-paragraph operator note in `.claude/hooks/README.md`: what `skills:scan` does, how to read `EXEMPT` markers, how to add a new tracker exception row (open a tracker row with `oversized` status, line-budget = current count, owning subissue = the migration issue that will resolve it).

### F. Acceptance verification (manual smoke before sign-off)

- [ ] `bun run framework:verify` passes on a clean checkout against the live repo.
- [ ] Manually rename one subroutine file to break ID surjection; scanner exits 1 with a clear "surjection" diagnostic. Revert.
- [ ] Manually drop the `## Subroutines` heading from one partitioned `SKILL.md`; scanner exits 1 with a "catalog-presence" diagnostic. Revert.
- [ ] Manually flip a tracker row from `oversized` to `migrated` for `dev-build-astro` without migrating the skill; scanner exits 1 with `REGR` markers across every failed check. Revert.
- [ ] Manually delete the `dev-build-astro` tracker row; scanner reports it as a brand-new size violation. Revert.
- [ ] Manually inflate `arch-design-landing-wireframe` past its `line-budget`; scanner exits 1 with a "no-growth" violation. Revert.
- [ ] Manually corrupt the tracker header (e.g., rename `status` to `state`); scanner exits 2 with a "tracker schema failure" diagnostic. Revert.

## Acceptance Criteria

- A single deterministic scanner ships under `.claude/hooks/scripts/` with a sibling test under `.claude/hooks/tests/`.
- `framework:verify` runs the scanner and passes on the live repo today, with the six oversized skills allowlisted via the extended tracker schema.
- `## Migration Status` carries the new `line-budget` column with all current oversized rows populated.
- The five mechanical shape checks fire on every partitioned skill regardless of allowlist, and tracker exemptions never bypass them.
- Issues 05, 06, 07, 08 each remove their owned tracker rows (or flip them to `migrated`) and gain full enforcement automatically without any further changes to issue 04.
- Output stable enough for `check-issue` to grep without parsing JSON.
- Static-vs-runtime artifact non-overlap with issue 03 is recorded in the implementation contract as an explicit clause.

## Done Means

Planning is complete when the implementation can ship a measurable, mechanical skill-shape verification surface that:

- gates `framework:verify` on every developer machine and CI run;
- absorbs each migration issue's closure automatically as tracker rows flip;
- carries no parallel exception artifact;
- never overlaps with runtime hook validation;
- fails loudly on tracker contract drift instead of silently allowing all skills.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log

- Planning file restored during canonical issue-structure migration.
- 2026-04-25: Updated after issue 01 Direct Mode clarification. Scanner planning should include objective shape checks for advertised subroutine catalogs and Direct Mode local planning guidance in partitioned `SKILL.md` files.
- 2026-04-25: Issue 01 contract reversal — `handoff.subroutine` (singular scalar) replaced with `handoff.subroutines` (optional ordered array, 0..N). Scanner shape checks should look for SKILL.md local-planning instructions that reference the plural field name. No change to line-count behavior. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.
- 2026-04-26: Synthesis pass merged Claude and Codex independent positions plus both rebuttal addendums and Claude's user-requested second-round rebuttal. Resolved three real forks: (1) line-budget data lives in an explicit new `line-budget` column on the tracker, not in free-form notes (Codex's deeper rebuttal won — explicit column beats embedded mini-syntax); (2) drop the 400-line warning band in favor of a single 500-line hard threshold (Codex's deeper rebuttal won — lower complexity, framework's verification surface is binary); (3) drop the local-planning keyword heuristic in favor of mechanical "plural field mention + catalog presence" rules (Codex's deeper rebuttal won — no content-quality scoring). Adopted from Claude: tracker as single source of truth, scanner placement under `hooks/scripts/`, the five mechanical shape checks including singular-field residue and subroutine-leaf static check, JSON output shape with `exempt_via`, human-readable `COMPLIANT`/`EXEMPT`/`FAIL`/`REGR` markers, exit codes 0/1/2, explicit static-vs-runtime artifact non-overlap with issue 03. Adopted from Codex: single 500-line threshold tied to Claude Code's documented guideline, no-growth ceiling concept, helper reuse, fixture-backed tests for tracker parser and every check class.
