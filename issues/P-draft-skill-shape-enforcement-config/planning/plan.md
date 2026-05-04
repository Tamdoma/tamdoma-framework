# Planning Brief: Skill-Shape Enforcement Config

## User Intent Snapshot

- **Requested change**: Move skill-shape enforcement off the deleted `issues/skill-shape-migration/README.md` tracker so framework verification stops failing on missing historical issue state.
- **Outcome sought**: `bun run hooks:verify` and `bun run framework:verify` succeed without any `issues/`-resident migration tracker, while skill-shape rules remain enforceable for future framework work.
- **Why this matters now**: Verified during an unrelated backlink-audit issue. The chain `framework:verify` -> `skills:scan` -> hardcoded `issues/skill-shape-migration/README.md` raises `scanner_errors[].kind=tracker_missing` and exits with code 2, blocking unrelated work.
- **Constraints and exclusions**:
  - Do not delete skill-shape enforcement.
  - Do not restore `issues/skill-shape-migration/README.md` as the permanent fix.
  - Do not weaken the durable contract in `.claude/workflow/skill-shape-contract.md`.
  - Do not require consumer projects to carry migration tracker files.
  - Do not hide scanner failures by making the hook success-shaped.
  - Do not broaden into unrelated hook cleanup.
- **Decision trigger**: Both consultants converge on (a) whether to keep a tracker (relocated under `.claude/`) or go trackerless, and (b) the resulting scanner contract, doc, and test changes.

## Scope

In scope:

- Deciding whether `skills:scan` still needs a tracker file at all, given that all 29 framework skills currently scan `COMPLIANT` with zero exemptions.
- If kept: relocating the tracker to a framework-owned path under `.claude/` and updating scanner default path, help text, docstring, contract docs, and tests.
- If dropped: removing the tracker dependency from the scanner and simplifying the scanner contract, while preserving size/shape enforcement and leaving an explicit operator-driven path open via `--tracker`.
- Updating `bun run framework:verify`, `bun run skills:scan`, and `.claude/hooks/tests/test-scan-skill-shape.ts` so they agree on the new contract.
- Updating references in `.claude/workflow/skill-shape-contract.md` and any other docs that name `issues/skill-shape-migration/` as the source of truth.
- Preserving frozen citation anchors in the skill-shape contract.

## Non-Goals

- Reopening any historical skill-shape migration issue folders.
- Reworking the backlink-audit report renderer issue.
- Changing skill-shape rules themselves (size threshold, partition rules, leaf-static rules, plural-field rule, etc.).
- Refactoring `framework:verify` beyond removing the broken tracker dependency.
- Treating this as a consumer-app problem.

## Deliverables

- Updated `.claude/hooks/scripts/scan-skill-shape.ts` with a framework-owned config source or trackerless default behavior.
- Updated tests in `.claude/hooks/tests/test-scan-skill-shape.ts` covering the new contract.
- Updated docs in `.claude/workflow/skill-shape-contract.md` and any references pointing at the new source of truth.
- `package.json` script edits only if a path or script name needs to change.
- Verified `bun run hooks:verify` and `bun run framework:verify` succeed end-to-end on the current tree.

## Inputs Reviewed

- `issues/P-draft-skill-shape-enforcement-config.md` — portable seed report (imported source artifact).
- `.claude/hooks/scripts/scan-skill-shape.ts:541-547` — `scanRepo` resolves `trackerPath` default to `path.join(root, 'issues', 'skill-shape-migration', 'README.md')`.
- `.claude/hooks/scripts/scan-skill-shape.ts:261-267` — `parseTrackerTable` emits `scanner_errors` of kind `tracker_missing` when the file is absent.
- `.claude/hooks/scripts/scan-skill-shape.ts:606-610` — `toExitCode` returns 2 when `scanner_errors` is non-empty, blocking `framework:verify`.
- `.claude/hooks/scripts/scan-skill-shape.ts:1-19` — file-header docstring still names `issues/skill-shape-migration/README.md` as the umbrella migration tracker.
- `.claude/hooks/scripts/scan-skill-shape.ts:671-697` — `helpText()` still names `issues/skill-shape-migration/README.md` as the operator source of truth.
- `.claude/workflow/skill-shape-contract.md:5,131` — contract doc references `issues/skill-shape-migration/` for issue 02-08 ownership and ties scanner work to that folder.
- `.claude/hooks/tests/test-scan-skill-shape.ts:35-49` — test fixtures hardcode `issues/skill-shape-migration/README.md` under temp roots.
- `package.json:12,19,37` — `skills:scan`, `framework:verify`, and `hooks:verify` script wiring.
- Live `bun run skills:scan` output: 29 skills compliant, 0 exempt, 0 findings, exit 2 with `tracker_missing`.
- Live `git worktree list`: only the main checkout; no active worktree for this slug.

## Findings

1. **Migrations are functionally complete.** Every framework skill (29/29) is `COMPLIANT`. Zero rows currently need exemption, oversized, in-migration, intentionally-deferred, or exempt status. The tracker has no functional gating left to do.
2. **`tracker_missing` is the actual blocker.** The scanner exit-2 path triggers on `scanner_errors`, which fires whenever the default tracker path is absent — independent of whether any skill needs an exemption. This couples runtime verification to historical issue state.
3. **Two coupled concerns hide inside the tracker dependency.** (a) Exemption rows allow the size threshold to be relaxed for a named skill at a named line-budget. (b) `tracker_orphans` reports rows that no longer match a live skill. Both die together when the file is removed; (a) only matters when an oversized skill appears.
4. **The contract doc and help text are stale.** `.claude/workflow/skill-shape-contract.md` and `helpText()` both still treat `issues/skill-shape-migration/` as the source of truth. Even after the scanner is fixed, the docs need to follow or operators will be misled.
5. **Tests bake in the path.** `.claude/hooks/tests/test-scan-skill-shape.ts` constructs fixtures at `issues/skill-shape-migration/README.md`. Whichever decision wins, tests must move.
6. **No reverse coupling.** The broken contract direction is `framework verify -> issues/<tracker>`, not the other way around. Fixing this does not require touching skill code, blueprint phases, or runtime hooks.
7. **Operator-driven `--tracker` still has value.** The CLI flag lets a future operator point at any config file. Preserving it costs almost nothing and keeps a clean re-entry path if temporary exemptions ever return.

## Decision Framing

Two viable paths satisfy the seed report's recommended direction; a hybrid is also viable.

- **Path A — Trackerless scanner default.** Drop the default tracker path entirely. Size threshold is the only size gate. Tracker-related machinery (exemption rows, orphans, `exempt_via`) only activates when `--tracker <path>` is explicitly passed. If a future skill genuinely needs a temporary exemption, reintroduce a small config file at a framework-owned path then.
- **Path B — Relocated tracker default.** Keep the tracker concept; move the default path to a framework-owned location such as `.claude/hooks/config/skill-shape-tracker.md` or `.claude/workflow/skill-shape-tracker.md`. The scanner only fails when the configured file is malformed, not when it is absent. Ship a near-empty tracker so the file is real but trivial.
- **Hybrid — Trackerless default plus operator-overridable path.** Path A's default behavior with Path B's `--tracker` flag preserved. No default file on disk, no `tracker_missing` error on a clean tree, but a single CLI surface to opt into a config file when needed.

The hybrid is a strict superset of A and the simpler of the two real options. The remaining fork is whether to ship a default config file at all.

## Detailed Checklist

### Workstream 1: Scanner contract

- Choose Path A, Path B, or Hybrid.
- If trackerless or hybrid: change `scanRepo` so a missing default tracker produces no `scanner_errors` and no `tracker_orphans`; preserve `tracker_missing` only when the user explicitly passed `--tracker <path>` and that path is absent.
- If relocated: change the default path in `scanRepo` and the operator-facing strings in `helpText()` and the file-header docstring; verify no behavior change for valid trackers.
- Ensure exit code 0 when no skills are oversized, no findings exist, and no explicit tracker is configured.
- Update `helpText()` so it names the correct source of truth, including `--tracker` semantics.
- Update file-header docstring (`scan-skill-shape.ts:1-19`) to match.

### Workstream 2: Tests

- Update `.claude/hooks/tests/test-scan-skill-shape.ts` fixtures to either drop the tracker path or use the new path.
- Add: scanning a tree with no tracker file and no oversized skills returns exit 0 (regression test for the seed report's symptom).
- Add: scanning a tree with an oversized skill and no tracker still fails (size enforcement preserved).
- Add: explicit `--tracker <missing>` still produces a clear error (operator-driven failure preserved).
- Verify existing tracker-presence tests still pass on the new path.

### Workstream 3: Documentation

- Update `.claude/workflow/skill-shape-contract.md:5` so the deferred-implementation list does not anchor to `issues/skill-shape-migration/`.
- Update `.claude/workflow/skill-shape-contract.md:131` so the static verification surface description names the new source of truth.
- Preserve all frozen citation anchors (`#skill-md-allowed-content`, `#subroutine-as-execution-procedure`, etc.) — renaming is a contract amendment.
- Audit `.claude/hooks/README.md`, any `.claude/hooks/scripts/*.md` references, and any other docs for `issues/skill-shape-migration` strings; replace or remove.
- Update scanner help text matching the chosen path.

### Workstream 4: Verification

- `bun run hooks:typecheck`.
- `bun run hooks:verify` (which includes the scan-skill-shape selftest).
- `bun run skills:scan` returns exit 0.
- `bun run framework:verify` end-to-end.
- Grep for `issues/skill-shape-migration` returns no live references in framework code, scripts, tests, or docs (addendum-log history is allowed).

## Acceptance Criteria

- `bun run hooks:verify` and `bun run framework:verify` succeed without `issues/skill-shape-migration/README.md` existing.
- Skill-shape rules remain enforceable: an oversized skill still fails the scan; partition shape, plural-field, singular-residue, and leaf-static checks still run.
- Any remaining scanner configuration lives under a framework-owned path, never under `issues/`.
- Scanner help text and docstring name the correct source of truth.
- `.claude/workflow/skill-shape-contract.md` still documents the durable rule contract; frozen citation anchors are preserved.
- Hook tests cover the new expected behavior, including the no-config-needed path.
- Missing old issue folders never block unrelated issue verification.

## Done Means

- `bun run framework:verify` exits 0 on a clean tree with no `issues/skill-shape-migration/` present.
- A grep for `issues/skill-shape-migration` returns no live references in framework code, scripts, tests, or docs.
- The chosen scanner contract is documented and tested.
- The seed report's broken systemic contract is closed: framework verification reads framework-owned config (or none), not issue-folder state.

## Addendum Log

- 2026-05-04: Imported from portable seed report at `issues/P-draft-skill-shape-enforcement-config.md`.
