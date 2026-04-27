# Position

This issue should ship a single deterministic scanner that measures every skill against the durable shape contract and the umbrella tracker, exits non-zero on regressions, and treats the umbrella tracker's `Migration Status` table as the canonical exception list. The scanner is a verification surface, not a migrator: it must not rewrite skills, change runtime behavior, or duplicate hook validation. Its job is to make oversized skills and old-shape residue visible, blocking, and self-cleaning as issues 05-08 land.

The scope splits cleanly into three concerns, all of which are in-scope here and must ship together:

1. **Size pressure signal.** Per-skill `SKILL.md` line count, with a single hard threshold and a soft warning band. The threshold is calibrated from the existing distribution, not invented.
2. **Shape compliance.** Objective, mechanical checks that the partitioned-skill contract from issue 01 is honored: `## Subroutines` catalog presence and shape, Direct Mode local-planning instruction block, plural `subroutines` field references, two-segment `<partition>/<name>` IDs, no singular-field residue.
3. **Exception baseline that auto-narrows.** A single source of truth for who is currently allowed to violate the size threshold and why. As each migration issue lands, that issue removes its rows from the source of truth, and the scanner's exempt set shrinks automatically. Issue 08 closes the loop by enforcing zero exemptions remain.

# Recommended Direction

## Scanner placement and entrypoint

- One TypeScript scanner at `.claude/hooks/scripts/scan-skill-shape.ts`, runnable via `bun run skills:scan` (new `package.json` script).
- Wire `skills:scan` into `framework:verify` so the gate fires on every full verification pass. Do not wire it into individual hook tests; this is a repository-shape check, not a per-tool guardrail.
- The scanner must not invoke a Task/Agent subagent and must not depend on any skill being loaded; it is a pure file-system + parser pass.

## Threshold calibration

Pick the thresholds from the live distribution recorded today, not from a round number:

| Bucket | Lines | Behavior |
|---|---|---|
| Compliant | <= 400 | pass |
| Soft warning | 401-500 | print a warning, do not fail |
| Oversized | > 500 | fail unless on the exception list |

Rationale: the largest currently non-oversized skill is `test-review-code` at 447 lines, and `write-content` at 430. The 6 already-flagged oversized skills all sit above 500 (smallest is `arch-design-landing-wireframe` at 533). A 500-line hard line and a 400-line warning band match what the umbrella tracker already calls "oversized" without forcing premature surgery on borderline skills.

Record the chosen numbers in the implementation plan, not in `SKILL.md` files. The scanner is the only place these numbers live. The contract document already states size is a pressure signal owned by this issue.

## Shape checks (partitioned skills only)

A partitioned skill is detected by the presence of a non-empty `.claude/skills/<skill>/subroutines/` directory excluding `_shared` and `_template`. For each partitioned skill, fail when any of these are missing or malformed:

1. **Subroutine catalog.** `SKILL.md` contains a `## Subroutines` heading with at least one row whose `id` matches `^[a-z0-9-]+/[a-z0-9-]+$` and resolves to an existing `subroutines/<partition>/<name>.md` file.
2. **ID surjection.** Every on-disk `subroutines/<partition>/<name>.md` (excluding `_shared`) appears in the catalog. Catalog rows whose `id` does not resolve on disk also fail.
3. **Local-planning block.** `SKILL.md` references `handoff.subroutines` (plural) at least once and contains a local-planning instruction (regex: a heading or paragraph mentioning "local plan", "best-fit", "advertised subroutine", or `NEEDS_CLARIFICATION` in proximity to a `handoff.subroutines` mention).
4. **No singular residue.** `SKILL.md`, `_template/SKILL.md`, `meta-create-skill/SKILL.md`, and any subroutine file must not contain `handoff.subroutine` as a bare singular field reference. Allowed: the prose noun "subroutine" (one procedure). Disallowed: `handoff.subroutine`, `subroutine:` YAML keys in blueprint examples, `handoff[subroutine]`, etc. Use a deterministic regex with explicit exclusions for prose noun forms.
5. **Subroutine leaf rule (lightweight).** Reject any subroutine file that contains a literal `Task(` or `Agent(` call, or a `subroutines:` array on its own. The existing hook validation owned by issue 03 covers handoff/runtime; this scanner check guards the static file shape only.

Non-partitioned skills (no `subroutines/` directory) are exempt from checks 1-3 and 5. They still receive size and singular-residue checks.

## Exception baseline = umbrella tracker

The umbrella tracker's `## Migration Status` table in `issues/skill-shape-migration/README.md` is already the source of truth for which skills are oversized and which subissue owns each migration. The scanner reads that table directly and treats every row whose `status` is `oversized`, `in-migration`, `intentionally-deferred`, or `exempt` as the allowlist. Rows with status `migrated` are not allowed to violate any check. This avoids a second parallel exception file (DRY).

Concrete contract:

- The scanner parses the markdown table by header (`skill | owning subissue | status | notes`).
- A skill listed in the table with permitted status passes the size check unconditionally but still runs all shape checks. Even an exempt skill must not have singular-field residue, missing catalogs, or broken IDs.
- A skill listed with `migrated` status that fails any check is a regression and exits non-zero with a clear "regressed migrated skill" diagnostic.
- A skill not listed and not compliant is a brand-new violation and exits non-zero.
- The implementation must include a reverse check: every row in `Migration Status` must reference a real on-disk skill folder; orphan rows fail the scanner.

This makes the closure gate automatic: when issue 05 migrates `dev-build-astro` and edits the tracker row from `oversized` to `migrated`, the scanner immediately starts enforcing full compliance on that skill. When issue 08 removes the last oversized row, the table empties and the scanner enforces full compliance everywhere.

## Output format

The scanner emits one block of human-readable output to stdout plus a structured JSON summary on `--json`, with stable shape:

```json
{
  "thresholds": { "warn": 400, "fail": 500 },
  "skills": [
    { "skill": "dev-build-astro", "lines": 2136, "size": "oversized", "shape": ["catalog-ok", "no-singular-residue"], "exempt_via": "Migration Status: oversized (issue 05)" }
  ],
  "violations": [],
  "regressions": [],
  "tracker_orphans": []
}
```

Exit codes:

- `0` only when `violations`, `regressions`, and `tracker_orphans` are all empty.
- `1` when any of those three are non-empty.
- `2` for scanner failure (parse error, missing tracker, etc.) -- these are bugs in the scanner itself.

Non-zero exits print one diagnostic per finding with the file path, line if applicable, the rule name, and the smallest safe fix in plain English.

## What this issue must NOT do

- Do not migrate any skill. The 6 oversized skills are owned by issues 05-08.
- Do not change `_template/SKILL.md`, `meta-create-skill`, hook validation, schemas, or runtime resolvers. Issues 02 and 03 own those surfaces.
- Do not introduce a new exception file format. Reuse the umbrella tracker.
- Do not encode size thresholds inside `SKILL.md` files or the contract document. They live only in the scanner script.
- Do not add an "auto-fix" mode. The scanner is read-only.

# Risks

1. **Tracker as exception list creates a circular dependency at first run.** If the scanner ships before the tracker rows are accurate, false negatives are likely. Mitigation: the implementation plan must include a one-time tracker reconcile step as the first checklist item, then ship the scanner.

2. **Markdown-table parsing is fragile.** A table format change in the tracker silently breaks the allowlist parse. Mitigation: scanner fails with exit code `2` ("scanner failure, not a violation") on parse errors, and a hook test verifies the live tracker parses cleanly. This keeps tracker breakage from masquerading as a skill violation.

3. **Singular-residue regex false positives on prose.** "the subroutine that..." is fine; `handoff.subroutine` is not. A naive regex on `subroutine` will false-trigger. Mitigation: anchor the rule to the singular field syntax (`handoff.subroutine` followed by non-`s`, `subroutine:` YAML key inside fenced code blocks marked `yaml`/`json`, etc.) and add a fixture-based unit test alongside the scanner.

4. **Threshold churn after first migration.** Once `dev-build-astro` migrates, the soft-warning band may need recalibration. Mitigation: hold thresholds stable through issue 08; revisit only after closure if the soft band is producing noise.

5. **Scanner blocks unrelated `framework:verify` runs during the migration window.** The exception list mitigates this, but if a developer adds a new skill at 600 lines without a tracker row, they hit a wall. This is intended behavior -- opening a tracker row is the correct response -- but the diagnostic must say so explicitly.

6. **Local-planning block detection is heuristic.** Regex-based prose detection can miss correctly written blocks or accept malformed ones. Mitigation: keep the heuristic permissive (any of several keywords near a `handoff.subroutines` mention) and treat the catalog + ID checks as the strict gates. Tighten the heuristic only if it produces false positives in practice.

7. **Performance.** Reading and regexing every `SKILL.md` plus subroutine file on every `framework:verify` run adds I/O. The skill count is small (~30) and files are kilobytes; expected cost is well under one second. Document the budget in the script header so a future regression is visible.

# Simpler Alternative

Ship only the size check first, with a hardcoded allowlist array of the 6 oversized skill names inside the scanner script, and defer all shape checks to a follow-up issue. This is faster and avoids tracker-parsing risk, but it splits scanner responsibility across two issues and leaves the partitioned-skill contract (issue 01) without a verification surface during the entire 05-08 migration window. That is a real regression vector: an issue 05 migration could partition `dev-build-astro` correctly on size but leave a missing `## Subroutines` catalog or singular-field residue, and nothing would catch it until issue 08. Reject the simpler alternative; ship size and shape together.

A second simpler alternative is to gate the scanner only as a warning (never failing `framework:verify`). Reject this too: the umbrella tracker already records which skills are allowed to be oversized. A warning-only gate makes the closure criterion in issue 08 unenforceable.

# Checklist

## Scanner script

- [ ] Create `.claude/hooks/scripts/scan-skill-shape.ts` with deterministic, no-side-effects pass over `.claude/skills/`.
- [ ] Implement size check: count `SKILL.md` lines, classify into `compliant` / `warn` / `oversized` using thresholds 400 / 500.
- [ ] Implement partitioned-skill detection: presence of non-empty `subroutines/` directory excluding `_shared`, `_template`.
- [ ] Implement subroutine catalog parser: read `## Subroutines` section, extract rows, validate `id` shape `^[a-z0-9-]+/[a-z0-9-]+$`.
- [ ] Implement catalog-vs-disk surjection check (every on-disk subroutine listed; every listed `id` resolves on disk).
- [ ] Implement local-planning block heuristic: at least one `handoff.subroutines` reference plus one of "local plan", "best-fit", "advertised subroutine", or `NEEDS_CLARIFICATION` in the same file.
- [ ] Implement singular-residue regex: forbid `handoff.subroutine` (without trailing `s`), `subroutine:` YAML keys inside fenced code blocks, etc. Allow prose noun usage.
- [ ] Implement subroutine-leaf static check: reject `Task(`, `Agent(`, or own-`subroutines:` arrays inside any subroutine file.
- [ ] Implement umbrella tracker parser: read `issues/skill-shape-migration/README.md`, extract the `## Migration Status` table by header.
- [ ] Implement tracker-orphan check: every row references an existing skill folder.
- [ ] Implement exception logic: skills with status `oversized` / `in-migration` / `intentionally-deferred` / `exempt` skip the size hard fail; all other checks still apply. `migrated` rows enforce full compliance and emit `regressions` on failure.
- [ ] Emit human-readable stdout report and JSON summary on `--json`.
- [ ] Set exit codes 0 / 1 / 2 per the rules above.

## package.json + framework:verify wiring

- [ ] Add `"skills:scan": "bun .claude/hooks/scripts/scan-skill-shape.ts"` to `package.json`.
- [ ] Add `bun run skills:scan` to the `framework:verify` chain after `contracts:verify`.
- [ ] Confirm `bun run framework:verify` passes cleanly on the current repo state with the 6 oversized skills allowlisted via the tracker.

## Test coverage

- [ ] Add `.claude/hooks/tests/test-scan-skill-shape.ts` with fixtures covering: oversized-but-allowlisted, oversized-not-allowlisted, missing-catalog, broken-ID, orphan-on-disk-subroutine, singular-residue, missing-local-planning-block, regressed-migrated-skill, tracker-orphan row, and tracker-parse-failure.
- [ ] Wire the new test into `hooks:selftest` in `package.json`.
- [ ] Add a hook-runtime-overhead budget assertion for the scanner: full repo pass under 1 second on a developer machine.

## Tracker reconciliation

- [ ] Verify `issues/skill-shape-migration/README.md` `## Migration Status` rows match the live oversized set before scanner ships.
- [ ] Update the tracker `## Subissue Status` row for issue 04: prefix advances to the next durable state, done-evidence cites scanner test fixtures and `framework:verify` integration.
- [ ] Confirm no stale `oversized` rows reference deleted skills.

## Documentation hooks (minimal)

- [ ] Add a one-paragraph note to `.claude/workflow/skill-shape-contract.md` "What This Contract Does Not Govern" pointing to the scanner script as the verification surface for size and shape. No new contract clauses.
- [ ] Add a one-paragraph operator note in `.claude/hooks/README.md` describing what `skills:scan` does and how to add a new tracker exception.

## Acceptance verification

- [ ] `bun run framework:verify` passes on a clean checkout.
- [ ] Manually simulate each violation class (rename one subroutine to break ID surjection, drop the catalog from one `SKILL.md`, etc.) and confirm the scanner exits non-zero with a clear diagnostic.
- [ ] Manually flip a tracker row from `oversized` to `migrated` for `dev-build-astro` and confirm the scanner immediately starts enforcing all checks against it (then revert the flip).
- [ ] Manually delete the tracker row for `dev-build-astro` and confirm the scanner reports the skill as a brand-new violation (then revert).

## Done means

- [ ] Scanner script, package.json wiring, tests, and tracker note are all on disk.
- [ ] `framework:verify` passes against the live repo with no skill migrations performed.
- [ ] Issues 05, 06, 07, 08 can each remove their owned tracker exception rows and gain enforcement automatically without further changes to issue 04.

## Rebuttal Addendum

Codex's independent position lands very close to mine on intent: a baseline-aware scanner that catches new oversized skills, tolerates the six known ones, and pulls double duty as a lightweight shape gate. Real forks cluster in three places: where the scanner lives, where the exception baseline lives, and how aggressive the shape and threshold checks should be. I concede two of Codex's points, defend three of mine, and propose one merged synthesis that takes the strongest part of each side.

### Concede 1: Drop the 400-line soft warning band

Codex anchors the threshold to Claude Code's documented 500-line guideline and argues that a single threshold tied to public guidance is less arbitrary than a self-invented 400/500 split. That is correct. My 400-line warning band looked like extra signal but is actually noise: it would fire today against `test-review-code` (447) and `write-content` (430), neither of which is a migration target. A soft band that warns about non-migration-target skills converts the scanner output from "things to act on" to "things to ignore." Adopt Codex's single-threshold model: pass <= 500, fail > 500 unless allowlisted. Keep the threshold in one place inside the scanner script.

### Concede 2: Add Codex's no-growth check (max_current_lines)

Codex proposes that baselined skills carry a recorded maximum line count and that the scanner fails when an oversized skill grows beyond that maximum without an explicit baseline update. I missed this in my position; it is the right guardrail. Without it, `dev-build-astro` could quietly drift from 2136 to 2400 lines during the migration window and the scanner would say nothing. Adopt this rule: the allowlist entry for each oversized skill records its current line count, and the scanner fails on growth past that number. The fix when a baselined skill legitimately needs to grow is to bump the recorded ceiling in the same change, which is a visible, reviewable diff -- exactly the friction we want.

### Concede 3 (partial): Reuse existing helpers; do not write a parallel crawler

Codex's checklist item "reuse existing skill discovery/frontmatter helpers where practical" is correct and I left it implicit. The implementation plan should explicitly survey `.claude/hooks/validation/` and `.claude/hooks/scripts/` for an existing skill-walker before writing a new one, and reuse the YAML-frontmatter parser already in use rather than re-importing `js-yaml` ad hoc.

### Defend 1: Exception baseline lives in the umbrella tracker, not a parallel JSON file

Codex proposes `.claude/hooks/tests/skill-shape-baseline.json` as a separate machine-readable artifact with `skill`, `max_current_lines`, `target_issue`, `reason`. I disagree. The umbrella tracker's `## Migration Status` table at `issues/skill-shape-migration/README.md` already records the exact same data: skill name, owning subissue, status, and free-form notes. Adding a parallel JSON file creates two sources of truth for "which skills are oversized and who owns them," and the failure mode is silent drift -- a skill marked `migrated` in the tracker but still listed in the JSON baseline (or vice versa) will produce confusing scanner output that says "this skill is fine" or "this skill is broken" depending on which source you read. The umbrella tracker already has the `Tracker Update Imperative` discipline attached to it (see `D-merge-01`, `D-merge-02`, `D-merge-03` done evidence); piggybacking on that contract is cheaper than inventing a second one.

The "machine-readable" concern is real but solvable inside the tracker: extend the `notes` column to carry structured fragments like `line-budget: 2136` that the scanner parses with a strict regex. The tracker stays human-friendly markdown; the scanner reads the line-budget fragment for the no-growth check; one source of truth, two consumers. If the parse fails, the scanner exits with code 2 ("scanner failure, not a violation") and a hook test verifies the live tracker parses cleanly, so format drift cannot masquerade as skill drift.

This change preserves the auto-narrowing closure: when issue 05 flips the row from `oversized | line-budget: 2136` to `migrated`, the scanner immediately enforces full compliance against `dev-build-astro` with no second file to remember to update.

### Defend 2: Scanner under `.claude/hooks/scripts/`, not `.claude/hooks/tests/`

Codex suggests `.claude/hooks/tests/scan-skill-shape.ts`. The existing convention disagrees: `.claude/hooks/tests/` is exclusively `test-*.ts` self-tests run by `hooks:selftest`, while `.claude/hooks/scripts/` already hosts enforcement utilities (`generate-checksums.ts`, `validate-wireframe-contract.ts`, `verify-astro-checksums.ts`). The scanner is an enforcement script, not a self-test. The unit tests for the scanner (which Codex's checklist does not mention but mine does) belong in `.claude/hooks/tests/test-scan-skill-shape.ts`. Same convention as `verify-astro-checksums.ts` (script) plus its sibling tests under `tests/`.

### Defend 3: Mechanical shape checks are not "semantic"

Codex urges caution: "do not try to judge whether prose is 'too procedural' through brittle text heuristics" and "do not attempt semantic route quality scoring." I agree completely with the framing, and the checks I proposed are not semantic. They are mechanical regex/parser checks against syntactic surfaces:

- **ID surjection** is a set-equality check between two filename lists. It cannot be brittle in the prose sense; either the catalog `id` resolves on disk or it does not.
- **Singular `handoff.subroutine` residue** is a literal field-name regex anchored to syntactic context (field access, YAML key in fenced code blocks). It does not judge prose quality; it forbids one specific old-shape token. The plural noun "subroutine" in normal sentences is explicitly allowed via the regex anchor.
- **Subroutine-leaf static check** is a literal-string scan for `Task(`, `Agent(`, or own-`subroutines:` arrays inside subroutine files. No prose judgment.

The only check Codex's "no semantic scoring" warning legitimately applies to is my local-planning block heuristic, where I propose detecting "local plan", "best-fit", or `NEEDS_CLARIFICATION` near a `handoff.subroutines` mention. I keep that one as proposed and accept Codex's mitigation: keep the heuristic permissive (any of several keywords near a plural-field mention), and if it produces false positives in practice, fall back to checking only that the plural field name appears at all and let issue 03's runtime validation handle the rest. This matches Codex's "structural, not semantic" framing while still catching the most common old-shape regression: a `SKILL.md` that talks only about `handoff.subroutine` (singular) and never mentions the local-planning path.

### Synthesis offer

The merged plan I would carry into synthesis:

- One scanner at `.claude/hooks/scripts/scan-skill-shape.ts` with unit tests at `.claude/hooks/tests/test-scan-skill-shape.ts`.
- Single 500-line threshold tied to Claude Code's documented guideline; no soft band.
- Allowlist source = umbrella tracker `## Migration Status` table only. The `notes` column carries a `line-budget: <N>` fragment per oversized row to support the no-growth check. No parallel JSON baseline.
- Five mechanical checks: size (with allowlist + no-growth), catalog presence, ID surjection, singular-field residue, subroutine-leaf static check. One permissive heuristic for the local-planning block.
- Five fail conditions: non-allowlisted oversized skill; allowlisted skill exceeds its `line-budget`; tracker row references a missing skill; `migrated` row fails any check (regression); shape check fails on any partitioned skill regardless of allowlist.
- Wired into `framework:verify` after `contracts:verify`. Reuses existing skill-walker and frontmatter-parser helpers; does not write a parallel crawler.

This synthesis adopts Codex's threshold anchor and no-growth guardrail, keeps Claude's tracker-as-source-of-truth and aggressive-but-mechanical shape checks, and lands in one self-narrowing scanner that issues 05-08 can lean on without further changes to issue 04.

### Second-round rebuttal (user-requested deeper debate)

Codex's rebuttal addendum lands almost entirely on the synthesis I offered. It adopts the umbrella-tracker-as-allowlist direction subject to a strict-parse contract, accepts the static shape checks as long as they stay objective and do not duplicate issue 03's runtime validation, accepts the JSON-output and `framework:verify` wiring, and accepts my five-check / five-fail set. There is one genuine reversal worth pressing back on, two clarifications worth tightening into the synthesis, and one alignment that Codex's rebuttal already grants but the merged plan should make explicit.

#### Reversal: The 400-line warning band, returned

Codex's rebuttal endorses the 400/500 split I dropped: "the warning band adds early pressure without blocking current borderline skills and should be included if it stays stable through issues 05-08." The original concession was wrong. I dropped it because warnings on `test-review-code` (447) and `write-content` (430) looked like noise. Codex's framing -- "early pressure, not blocking" -- corrects the framing. A warning is signal precisely when the borderline skill is *not* a migration target: it tells the author "you are approaching a limit you do not currently have an exemption for, and you should stop adding without thinking." That is the inverse of the migration-target case, where a warning would indeed be noise on top of an existing tracker row.

The right resolution is to keep the 400-line warning *and* keep it strictly out of the failure path. Concretely:

- The JSON output gains a top-level `warnings: []` array distinct from `violations`, `regressions`, and `tracker_orphans`.
- The `warnings` array never affects exit code. Exit code 1 is reserved for the three failure arrays.
- Human-readable output prints `WARN ...` lines for the 401-500 band, marked "advisory only" so reviewers do not treat them as gates.
- A skill that already appears in the tracker as `oversized` does not also emit a warning -- it is past the warning band into outright failure-or-exempt, and double-marking is just noise.

This re-adopts my original position with Codex's rebuttal as supporting evidence and resolves the reversal cleanly.

#### Tightening 1: The tracker `notes` fragment is a strict row schema, not a convention

Codex's rebuttal explicitly refuses any "tracker-as-allowlist that merely regexes arbitrary table text." That is fair, and I should be more precise than my first-round language. The merged synthesis should treat the `## Migration Status` row schema as a parser contract, not a hint:

- Row order: exactly four columns matching the headers `skill | owning subissue | status | notes`. Header drift fails parse with exit 2.
- `skill` cell: backtick-wrapped lowercase-kebab name resolving to an existing `.claude/skills/<skill>/` folder. Orphan rows fail parse with exit 1 in the `tracker_orphans` array.
- `owning subissue` cell: a numeric ID (e.g. `05`) or `none` for closed rows.
- `status` cell: must be one of the documented enum values (`oversized`, `in-migration`, `migrated`, `intentionally-deferred`, `exempt`). Unknown statuses fail parse with exit 2.
- `notes` cell: when `status` is `oversized` or `in-migration`, must contain a `line-budget: <integer>` fragment matching `\bline-budget:\s*\d+\b`. Missing fragment fails parse with exit 2. The fragment is the no-growth ceiling; growth past it is a violation.

This addresses Codex's "machine-readability" concern inside the tracker without inventing a parallel JSON file, and it converts every kind of tracker breakage from "silent allowlist behavior" into "loud scanner-error exit 2." A hook test in `.claude/hooks/tests/test-scan-skill-shape.ts` parses the live tracker to catch contract drift before it reaches CI.

#### Tightening 2: Human-readable output must distinguish "compliant" from "exempt"

Codex's rebuttal asks the diagnostics to expose the parsed exception source so `check-issue` can tell whether a skill passed because it is compliant or because the tracker still exempts it. The JSON shape I proposed already includes `exempt_via`, but the human-readable line was not explicit. Add it:

```
PASS  test-review-code              447  COMPLIANT
WARN  test-review-code              447  401-500 advisory band (advisory only)
PASS  dev-build-astro              2136  EXEMPT (tracker: oversized, owner=05, line-budget=2136)
FAIL  some-new-skill                612  not in tracker, exceeds 500
FAIL  dev-build-astro              2400  exceeds tracker line-budget=2136 (no-growth violation)
REGR  arch-create-ia                450  status=migrated but missing ## Subroutines catalog
```

This makes exemptions visible at a glance and gives `check-issue` a deterministic surface to grep without parsing JSON.

#### Alignment: Static scanner and runtime hooks never overlap

Codex's rebuttal repeats the "do not duplicate issue 03 runtime target validation" rule and accepts my static checks as long as that boundary is held. The merged plan should record the boundary explicitly so it survives later refactoring:

- The scanner only reads file contents on disk. It never observes a `handoff` JSON object, never simulates a dispatch, never runs a hook. Its inputs are `.claude/skills/**/*.md` and `issues/skill-shape-migration/README.md` text only.
- Issue 03's hook validation (`validate-handoff-schema.ts`, `validate-skill-invocation.ts`, etc.) only observes runtime artifacts: `handoff` JSON, tool calls, parsed YAML inside the hook pipeline. It never reads `SKILL.md` text shape.
- Overlap is impossible because the artifacts are disjoint. The merged plan should call this out in the implementation contract so a future PR cannot accidentally move static-shape checks into runtime hooks or vice versa.

#### Updated synthesis (after second round)

The merged plan now reads:

- One scanner at `.claude/hooks/scripts/scan-skill-shape.ts` with unit tests at `.claude/hooks/tests/test-scan-skill-shape.ts`.
- **400-line advisory band** (warning, never affects exit code) and 500-line hard threshold (violation unless tracker-exempt).
- Allowlist source = umbrella tracker `## Migration Status` table parsed as a strict four-column row schema. `line-budget: <N>` is mandatory in `notes` for `oversized` / `in-migration` rows and enforces no-growth. Header drift, unknown statuses, or missing line-budget fragments fail with exit 2.
- Five mechanical violation checks (size + 4 shape) + one permissive local-planning heuristic. Static-only; never overlaps with issue 03 runtime hooks.
- JSON output adds `warnings: []` distinct from `violations`, `regressions`, and `tracker_orphans`. Human output line includes `COMPLIANT` / `EXEMPT (tracker: ...)` / `FAIL` / `WARN` / `REGR` markers so `check-issue` and reviewers can read state at a glance.
- Static-vs-runtime artifact boundary recorded as an explicit non-overlap contract in the implementation plan.

This is the version I would carry into synthesis.

## Addendum Log

- 2026-04-26: Initial independent Claude planning position written. Treats the umbrella tracker's `Migration Status` table as the single source of truth for size exceptions, calibrates 400/500-line thresholds from the live distribution (`test-review-code` 447 / `arch-design-landing-wireframe` 533 as the natural seam), and folds shape checks (subroutine catalog, ID surjection, local-planning block, singular-field residue, subroutine-leaf static check) into the same scanner pass to give issues 05-08 a single regression gate.
- 2026-04-26: Rebuttal addendum written against Codex's independent position. Conceded Codex's single 500-line threshold (drop the 400 soft warning) and no-growth `line-budget` guardrail; conceded helper reuse. Defended the umbrella-tracker-as-baseline (rejected the parallel `skill-shape-baseline.json`), defended scanner placement under `hooks/scripts/` (not `hooks/tests/`), and defended the mechanical shape checks as syntactic, not semantic. Offered a merged synthesis that keeps one self-narrowing scanner with no parallel exception artifact.
- 2026-04-26: Second-round rebuttal added at user request (deeper debate). Reverted the 400-line warning concession after Codex's rebuttal endorsed the original 400/500 split; the warning band stays in but lives in a separate `warnings` array that never affects exit code. Tightened the umbrella-tracker schema into a strict four-column parser contract (header drift / unknown status / missing `line-budget: <N>` fragment all fail with exit 2). Added a "compliant vs. exempt" marker to the human-readable output so `check-issue` can grep state without parsing JSON. Recorded the static-vs-runtime artifact non-overlap with issue 03 explicitly in the merged plan.
