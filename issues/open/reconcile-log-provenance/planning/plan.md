# Planning Brief

Seed: `issues/open/reconcile-log-provenance.md`
Issue root: `issues/open/reconcile-log-provenance/`

## User Intent Snapshot

- Requested change: Make the framework-update reconciliation log behave like a durable audit record — collision-free across same-day runs, accumulated under exactly one canonical root, and honest about the mode that produced it.
- Outcome sought: Each reconciliation run leaves a findable, surviving, self-describing record; a rehearsal is identifiable as a rehearsal from the artifact alone; no run silently destroys an earlier run's record.
- Why this matters now: Two real framework updates ran on one date over different merge ranges; the second run's log destroyed the first's at the shared date-derived path while the skill reported `DONE`. The audit trail is also split across a legacy `admin/` root and the canonical `administration/` root.
- Constraints and exclusions: No deletion or pruning of old logs; no widening the canonical mapping to accept two roots; no suppressing the log under `dry_run`; no silent redirection of a non-canonical `log_path`; per-consumer migration of existing legacy logs is app-local and out of scope.
- Decision trigger: Planning synthesis approved by the operator after both consultant positions and one rebuttal round.

## Observed Symptom

Three defects in the same artifact, all found in one update run:

1. **Same-day collision destroys the prior record.** The handoff's log path is `/.spec/administration/logs/admin-apply-framework-update/<date>-reconcile.md` (`.claude/skills/admin-factory-update/SKILL.md:116`); date is the only distinguishing component. The writer writes unconditionally — `writeFileSync(logPath, ...)` with no existence check (`.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts:430`) — so a second same-day run clobbers the first and prints `DONE` with the clobbered path.
2. **Audit trail split across two roots.** Both `.claude/hooks/validation/validate-spec-path.ts:12` and `.claude/hooks/infrastructure/skill-registry.ts:65` declare `admin: 'administration'`, yet consumer projects carry the longer run of reconcile logs under a legacy `admin/` root alongside canonical `administration/` logs. Nothing migrated the legacy logs or marks the split; on-disk precedent misleads toward the legacy root. The writer runs through the Bun runtime, not a tool call, so the PreToolUse `.spec/` path guard never observes the write and the handoff's `log_path` is honored verbatim.
3. **A rehearsal asserts work it did not do.** `dry_run` correctly suppresses the state writes (`run-reconcile.ts:420-427`), but the log is rendered and written outside that guard with hardcoded `status: complete` frontmatter and would-be repairs listed under `## Repaired (N)` (`run-reconcile.ts:366,373`). The run mode is known at render time and is not recorded. The skill doc says the dry-run log lists "would-be repairs" (`.claude/skills/admin-apply-framework-update/SKILL.md:213,311`), so the behavior is intentional; the defect is the artifact's self-description.

## Expected Behavior

Each reconciliation run produces a durable record that survives subsequent runs, lives at one canonical location, and states what it actually did. A rehearsal is identifiable as a rehearsal from the artifact alone. No run silently destroys an earlier run's record.

## Scope

- Log naming/collision behavior in the reconcile lane: the `log_path` template authored by `admin-factory-update` (`SKILL.md:116`) and the unconditional write in `run-reconcile.ts` (`import.meta.main` block).
- Run-mode and provenance fields in the rendered artifact: `renderLog` frontmatter and section headings in `run-reconcile.ts:362-398`. The merge range is already rendered (`run-reconcile.ts:371`); mode is not.
- The canonical log-root question: legacy `admin/` versus canonical `administration/`, and the root-scoped versus workspace-scoped path-shape tension recorded under `## Doc/Code Tensions`.
- Whether the reconcile lane owns migrating or marking its own legacy logs (framework behavior, not any one consumer's files).
- The destination-validation question for runtime (non-tool-lane) writes of a declared deliverable — settled here only in a direction consistent with `issues/open/skill-invocation-lane.md`, which concerns the same guard-observability gap.
- One additive export in `.claude/hooks/infrastructure/skill-registry.ts` so the writer consumes the existing category mapping instead of restating it (see `## Decision`, Fork 2).

## Non-Goals

- Deleting, pruning, or rewriting historical log content.
- Accepting both roots as canonical.
- Suppressing the dry-run log.
- Silently redirecting a non-canonical `log_path` to the canonical root.
- Migrating any specific consumer project's legacy logs (app-local).
- Solving the general PreToolUse observability gap for all runtime writes (owned by the `skill-invocation-lane` issue; this issue must not contradict it).
- De-duplicating the category mapping inside `.claude/hooks/validation/validate-spec-path.ts`. That module's private copy stays untouched here; it is golden-tested enforcement surface and its dedupe is pre-existing debt, not this issue's deliverable.
- Changing the `DONE\nLog: <path>` return contract.

## Deliverables

- Updated `run-reconcile.ts` write behavior (range-keyed naming, collision refusal, destination validation, legacy migration, mode-honest rendering) with fixture coverage following the file's existing pure-export test convention.
- One additive `export` on the existing prefix-to-category mapping in `.claude/hooks/infrastructure/skill-registry.ts`, consumed by the writer.
- Updated `admin-factory-update` handoff `log_path` template and `admin-apply-framework-update` SKILL.md doc (log template block, dry-run acceptance criteria, execution-log-path example stem) kept in lockstep with the code.
- A corrected root-scoped placement statement in `.claude/docs/architecture.md` matching what the validator already does.
- An updated `run-reconcile.ts` row in `.claude/docs/reference-index.md`.
- This planning brief synthesized into one decision contract.

## Inputs Reviewed

- Seed report: `issues/open/reconcile-log-provenance.md` (also lifecycle `seed_path`).
- Live surfaces: `run-reconcile.ts`, `admin-apply-framework-update/SKILL.md`, `admin-apply-framework-update/test/run-fixtures.ts`, `admin-factory-update/SKILL.md:116`, `validate-spec-path.ts`, `skill-registry.ts:65`, `.claude/docs/architecture.md:57-67`, `.claude/docs/llm-context.md:111`, `.claude/docs/reference-index.md` (Skills rows 27-28, 32-33; hook rows 559, 588), `package.json` (`hooks:selftest`, `test:apply-framework-update-reconcile`), `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`.
- Consultant positions and rebuttals: `planning/claude.md`, `planning/codex.md`.
- Peer seed: `issues/open/skill-invocation-lane.md` (guard-reachability cross-reference).

## Findings

- Every seed-asserted contract resolved to a live surface; none resolved to nothing. See `## Grounding Anchors`.
- The log already records the merge range (`run-reconcile.ts:371`); the provenance gap is mode only.
- The renderer omits `created:` frontmatter that the SKILL.md log template specifies (`SKILL.md:232` vs `renderLog` at `run-reconcile.ts:363-367`).
- `admin-apply-framework-update/SKILL.md:266` already declares "legacy `logs/admin/` paths are not authorized," so the legacy-root question has a doc-level precedent leaning toward mark-historical/refuse rather than dual-accept.
- The `.spec/` path guard cannot see the write because it happens inside a Bun process via `writeFileSync`, not through a Write tool call — same observability gap class as `skill-invocation-lane`.
- **The date component is mandatory, not decorative.** The root skill-execution-log lane is `.spec/[category]/logs/[skill]/[YYYY-MM-DD]-[task].md` with the task component restricted to `[a-z0-9-]+` (`.claude/hooks/validation/validate-spec-path.ts`, `buildRootOutputPatterns`, 'skill execution log'). A literal `pre..post` range in the filename is rejected twice over — `..` segments are refused outright and dots fall outside the task class. Any naming scheme must keep a leading `YYYY-MM-DD` and encode the range in hyphenated lowercase alphanumerics.
- **The legacy root is already unauthorized in code, not merely in prose.** `.spec/admin/logs/...` matches the same pattern with `admin` extracted as the category, which is not a known agent, so the validator returns BLOCKED. The legacy logs exist only because the Bun write is never observed.
- **Root-scoped category paths are valid alongside an active workspace, for every category.** `buildValidSpecPatterns` returns the root patterns unconditionally and merely prepends workspace patterns when a workspace is active (`.claude/hooks/validation/validate-spec-path.ts`, `buildValidSpecPatterns`). `architecture.md`'s claim that root-scoped category paths are valid "only when no workspace is active" is contradicted by the validator today. Fork E is therefore a documentation repair, not a per-skill carve-out.
- **The file is already pure-core-plus-thin-CLI, and all three defects sit in the thin part.** The module's header comment declares safety-critical deterministic operations live in exported pure functions (`run-reconcile.ts:3-13`), and the fixture harness exercises only those exports, never `import.meta.main` (`.claude/skills/admin-apply-framework-update/test/run-fixtures.ts`). Every new decision in this issue becomes a pure exported function over already-read inputs; no subprocess harness and no temp `.spec` root are needed.
- **Skill scripts importing hook modules is established practice, including from the validation lane, and this exact file already does it.** `run-reconcile.ts:19` imports `resolveRepoPathField` from `../../../hooks/infrastructure/paths`, and `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts:25` imports from `../../../hooks/validation/validate-handoff-schema`. Fourteen further skill scripts import from `hooks/infrastructure/`. Codex's rebuttal asserted this precedent was absent from the cited connector surface; it is present at that exact line.
- **Both SHAs must already resolve before the log is written.** `import.meta.main` calls `buildRenameMap` unconditionally (`run-reconcile.ts:408`), which calls `deletedSkillsFromDiff(pre, post)` (`run-reconcile.ts:334`), which runs `git diff --name-status <pre> <post>`. An unresolvable SHA already fails the run upstream of the log write. Codex's "additional Git subprocess and failure mode" objection to a git-derived date is therefore about a second subprocess, not a new failure class.
- **Committer dates are not stable identifiers.** A rebase rewrites committer dates, so the same logical merge range can yield a different committer date on a re-fetch. A filename date derived from the post-merge commit is therefore not a reliable collision key by itself — which is what pushed the synthesis to key collisions on the range rather than on any date.

## Judge Synthesis

Both consultants ran the same live scan and converged on far more than they disputed. Settled by agreement across both rebuttals, and therefore not re-argued below:

- The writer, not the factory, is the enforcement boundary — it is the smallest place that sees the resolved destination, the run mode, and the existing tree.
- Architecture: new decisions become pure exported functions over already-read inputs; all filesystem mutation stays in the `import.meta.main` lane. Fixtures assert the pure exports only.
- Filename skeleton: mandatory date prefix, plus both merge-range endpoints, twelve lowercase hex characters each.
- The factory authors the basename; the writer verifies it and HALTs on mismatch rather than silently repairing it. This preserves the `outputs.log_path` file-shaped envelope contract and the `DONE\nLog: <path>` return format.
- A `-rehearsal` basename component under `dry_run`, unsuffixed when live — without it the locked "dry-run log is still produced" rule and the locked "identical-range re-run HALTs" rule deadlock the ordinary rehearse-then-execute workflow.
- The new log is created with exclusive-create semantics (`flag: "wx"`), with a pure mapper from the failed-create condition to a `HALT: LOG_ALREADY_EXISTS` diagnostic carrying both the existing path and the merge range.
- Every collision — migration destinations and the new log — is preflighted before any mutation.
- Legacy migration runs on live runs only; dry runs report planned moves without performing them. Migration enumerates regular `.md` files directly under `/.spec/admin/logs/admin-apply-framework-update/`, preserves basenames, and leaves the emptied directory in place.
- `renderLog` takes one explicit run-mode value that drives `created`, `mode`, mode-derived `status`, and mode-derived heading tense.
- `architecture.md` gets a general correction rather than a fictional per-skill exception.

Three real forks survived the rebuttal round. Each is resolved below on evidence.

## Decision

### Fork 1 — What makes an identical-range re-run collide?

**Claude** derived the filename's date from the post-merge commit (`git show -s --format=%cs`) so the whole basename is a pure function of the handoff, making the locked "identical-range re-run HALTs" criterion hold across days.

**Codex** kept the execution date, arguing the brief asks for the artifact's *creation* date and a commit date describes source history, and that the criterion is scoped to same-day survival.

**Decision: merged, via a mechanism neither proposed — collisions key on the range, not on any date.**

Codex is right about `created:`. The brief locks the renderer to stamp `created:` with the run date, and "creation date" plainly means when the record was made. Claude's recommendation 1 quietly re-opened that locked decision by making `created:` provenance-true from the merge; it does not get to.

Claude is right that the acceptance criterion is unqualified. The criterion reads "an identical-range re-run HALTs," with no same-day scoping; the same-day language belongs to the *different*-range criterion. Under a wall-clock filename date with exact-path collision detection, the same range reconciled tomorrow produces a different path, no collision, and a silent duplicate — the criterion is unsatisfiable by construction, exactly as Claude argued.

But Claude's own fix does not survive Claude's own risk 5: committer dates move under rebase, so a re-fetched identical range can yield a different date and therefore a different filename, reintroducing the duplicate the fix exists to prevent. A date — any date — is the wrong collision key.

The merge range is the identity. So: the date component stays the execution date (Codex's semantics, one consistent meaning of "date" across the filename and `created:`, no new git subprocess, no rebase sensitivity, no change to how the factory computes it), and collision preflight scans the canonical directory for any existing basename carrying the same range key and the same mode, rather than testing one exact path. Two rehearsals of one range still collide; a live run over a rehearsed range does not; an identical-range re-run collides regardless of the day it happens on.

What each side gives up: Claude loses the full-basename equality assertion — the writer validates the date's *shape* and the range components' *values*, not the date's value. Codex loses the claim that exact-path equality is the whole destination check. The scan is a pure function over a basename list (`findRangeCollision(existingBasenames, rangeKey, mode)`), so it stays inside the file's existing pure-core architecture and is testable without a filesystem.

`flag: "wx"` remains on the final write as the race-closer, unchanged.

### Fork 2 — How does the writer know the canonical directory?

**Claude** exported the `admin → administration` mapping once from the infrastructure lane and imported it in both the validator and the writer, on the grounds that hardcoding a literal canonical path would state the mapping a third time — the exact duplication class that produced the split root.

**Codex** rejected the refactor as scope expansion into hook infrastructure, argued a skill runtime should not couple to registry internals, and challenged Claude's cited precedent as absent from the connector surface.

**Decision: merged — export from `skill-registry.ts` and import in the writer; leave `validate-spec-path.ts` alone.**

Codex's factual challenge is refuted on the live surface. `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts:25` does import from `../../../hooks/validation/validate-handoff-schema`, and `run-reconcile.ts:19` itself already imports from `hooks/infrastructure/paths`. Skill-to-hook imports are established practice generally, from the validation lane specifically, and in this exact file. The coupling objection does not stand.

Claude's no-third-declaration argument stands: hardcoding `/.spec/administration/logs/admin-apply-framework-update/` as a literal restates the mapping's output in a form no rename of either declaration would ever update, while citing that mapping as its authority.

Codex's scope objection nonetheless has independent force, and it survives on the part Claude's plan got wrong: editing `validate-spec-path.ts` drags a log fix into golden-tested enforcement surface for no benefit this issue needs. So the mapping is exported additively from `skill-registry.ts` and imported by the writer — no new declaration is created, no golden-tested validator is touched, and the validator's private duplicate stays as recorded pre-existing debt outside this issue.

This is the minimum that satisfies both: Claude's duplication ceiling and Codex's scope ceiling.

### Fork 3 — What happens when a legacy log cannot move without overwriting?

**Codex** HALTs the entire run before any move and before any state write, because leaving a file in `admin/` means logs do not accumulate under exactly one root, failing a locked acceptance criterion.

**Claude** left the colliding file in place, recorded it in the run's log as unmigrated with its reason, and continued — arguing that blocking workspace-state repair on audit-tree tidiness inverts the risk.

**Decision: Claude, with Claude's reachability claim struck from the record.**

Claude's supporting argument that the collision is "structurally impossible" is wrong and must not carry into implementation. It reasoned that a clash requires two legacy files with one name. It does not: it requires one legacy file and one canonical file sharing a basename, and both roots have been accumulating date-only `<date>-reconcile.md` names under the old scheme. Overlapping dates across the two roots is precisely the real-world split this issue exists to repair. The collision is reachable, and the design must handle it rather than assume it away.

Handled how, though, is where Claude wins — on the brief's own constraint. The brief states that hand-migrating a consumer's legacy logs is out of scope, and that the framework deliverable is the behavior that performs the migration on every consumer's next run. Codex's HALT produces the opposite: the framework refuses to migrate *and* blocks every subsequent framework update until an operator performs by hand the exact action the deliverable was meant to replace. That inverts both the risk ordering (a stale audit filename outranks broken workspace state) and the deliverable's stated purpose.

So: preflight detects the collision, the run continues, the state repair completes, and the log records the unmigrated file under a dedicated section naming the source path, the occupied destination, and the reason. That never overwrites, never deletes, stays idempotent, and is not silent — the evidence lands in the same deliverable the locked criterion already requires it to land in. `HALT: LEGACY_LOG_COLLISION` is dropped from the HALT vocabulary.

HALT stays reserved for the two conditions where *this run's own record* is at risk: `HALT: LOG_DESTINATION_MISMATCH` and `HALT: LOG_ALREADY_EXISTS`.

### Settled smaller items

- **Filename stem is `reconcile`.** `admin-factory-update` authors `-reconcile.md` while the owner's own example shows `-update.md` (`.claude/skills/admin-apply-framework-update/SKILL.md`, `### Execution Log Path Example`). The code receives the factory's value, so the owner's example changes. Codex's checklist left this unresolved; it is resolved here.
- **Final basename contract:** `<YYYY-MM-DD>-reconcile-<pre12>-<post12>.md` live, `<YYYY-MM-DD>-reconcile-<pre12>-<post12>-rehearsal.md` under `dry_run`. Date is the execution date. Both endpoints are twelve lowercase hex characters. The whole task component satisfies `[a-z0-9-]+`.
- **HALT format** follows the existing `HALT: <CODE>: <detail>` convention already asserted by prefix in the fixtures.
- **`import.meta.main` stays uncovered by fixtures.** That is the coverage boundary the file already accepts; it is stated, not papered over.

## Dependencies

- `.claude/hooks/infrastructure/skill-registry.ts` must export the mapping before the writer can import it; these land in one change.
- `admin-factory-update`'s `log_path` template and the writer's expectation must land together — a template mismatch is a HALT by design, so a partial rollout blocks reconciliation.
- No dependency on `issues/open/skill-invocation-lane.md`. The writer-local check enforces at the write site and takes no position on guard-lane observability.

## Detailed Checklist

- [ ] Workstream 1 — Naming and collision behavior
  - [ ] Add pure `reconcileLogBasename({ date, preSha, postSha, dryRun })` to `run-reconcile.ts` producing the settled contract; twelve-character lowercase normalization of both SHAs.
  - [ ] Add pure `rangeKey(preSha, postSha)` used by both the basename builder and the collision scan, so the two cannot drift.
  - [ ] Add pure `findRangeCollision(existingBasenames, rangeKey, dryRun)` → matching basename or `null`; matches only same-mode artifacts.
  - [ ] Add pure `logAlreadyExistsHalt(existingPath, preSha, postSha)` → `HALT: LOG_ALREADY_EXISTS` naming the existing log and the merge range; used both by the preflight scan and by the `EEXIST` mapper, so both paths emit the identical diagnostic.
  - [ ] Update the `log_path` template at `.claude/skills/admin-factory-update/SKILL.md:116` to the range-keyed form, documenting the rehearsal variant and that the date is the execution date.
  - [ ] Fixture: two runs, same date, different merge ranges → two distinct basenames, no collision.
  - [ ] Fixture: identical range, different date → `findRangeCollision` still matches (this is the criterion Fork 1 exists to protect).
  - [ ] Fixture: rehearsal and live over one range → distinct basenames, no collision between them.
  - [ ] Fixture: two rehearsals of one range → collision.
- [ ] Workstream 2 — Destination validation
  - [ ] Add `export` to the existing prefix-to-category mapping in `.claude/hooks/infrastructure/skill-registry.ts`. Additive only; no behavior change, no consumer of the private name broken.
  - [ ] Add pure `expectedLogPath(...)` in `run-reconcile.ts` composing the imported category mapping, the skill name, and the basename builder. No literal `administration` string in this file.
  - [ ] Add pure `assertDeclaredLogPath(declared, expected)` → `HALT: LOG_DESTINATION_MISMATCH` naming both declared and expected.
  - [ ] Confirm the assertion validates the parent directory and range components by value and the date component by shape (`\d{4}-\d{2}-\d{2}`), per Fork 1.
  - [ ] Record the coordination note against `issues/open/skill-invocation-lane.md`: writer-local enforcement is independent of, and consistent with, guard-observability work.
  - [ ] Fixture: handoff with a non-canonical `log_path` → HALT; nothing written.
  - [ ] Fixture: handoff with a canonical directory but a date-only stem → HALT (catches a stale factory template).
- [ ] Workstream 3 — Mode-honest rendering
  - [ ] Export `renderLog`; thread one explicit run-mode value into it.
  - [ ] Emit `created:` (execution date), `mode: live|dry-run`, `status: complete|rehearsal`, and `## Repaired (N)` / `## Would Repair (N)`.
  - [ ] Add the migration evidence sections: `## Migrated Legacy Logs (N)` on live runs, `## Would Migrate Legacy Logs (N)` on rehearsals, and `## Unmigrated Legacy Logs (N)` listing each blocked source path, its occupied destination, and the reason.
  - [ ] Update the SKILL.md log template (`.claude/skills/admin-apply-framework-update/SKILL.md:230-286`) and the dry-run acceptance line (311) to the two documented artifact shapes.
  - [ ] Update `### Execution Log Path Example` (303) to the `-reconcile` stem and the range-keyed form.
  - [ ] Fixture: `dry_run: true` renders an artifact identifiable as a rehearsal from its own bytes — mode field, status, heading tense, and `created:` all assertable.
- [ ] Workstream 4 — Legacy migration
  - [ ] Add pure `planLegacyMigration(legacyBasenames, canonicalBasenames)` → `{ moves, blocked }` over two string lists; no filesystem inside the decision.
  - [ ] CLI block enumerates regular `.md` files directly under `<specRoot>/admin/logs/admin-apply-framework-update/`; an absent directory is a no-op.
  - [ ] Live runs perform the moves preserving basenames; rehearsals perform none and report the plan.
  - [ ] Blocked entries never HALT, never overwrite, never delete; they surface in `## Unmigrated Legacy Logs (N)`.
  - [ ] Leave the emptied legacy directory in place.
  - [ ] Fixture: already-migrated tree → empty `moves` (the idempotence proof, as a pure assertion).
  - [ ] Fixture: a basename present in both roots → reported in `blocked`, absent from `moves`, and not dropped from the result.
  - [ ] Fixture: absent legacy directory → no-op.
- [ ] Workstream 5 — Wiring and docs
  - [ ] Order the CLI block: assert destination → scan for range collision → plan migration → (live only) apply migration and state writes → render → create log with `flag: "wx"`, mapping `EEXIST` through `logAlreadyExistsHalt` → echo `Log:`.
  - [ ] Correct the root-scoped placement line in `.claude/docs/architecture.md:57-67` to match `buildValidSpecPatterns` — root-scoped category paths are valid alongside an active workspace, for every category — rather than adding a per-skill exception.
  - [ ] Update the `run-reconcile.ts` row in `.claude/docs/reference-index.md:28` to mention destination validation, range-keyed collision refusal, and legacy migration.
  - [ ] Consider whether `.claude/docs/reference-index.md:559` should note that `skill-registry.ts` also owns the exported prefix-to-category mapping (see `## Doc/Code Tensions`).
- [ ] Verification
  - [ ] `bun run test:apply-framework-update-reconcile`
  - [ ] `bun run hooks:typecheck`
  - [ ] `bun run hooks:verify`
  - [ ] `bun run framework:verify`
- [ ] Preservation constraints
  - [ ] Existing logs are never deleted, pruned, or rewritten.
  - [ ] The dry-run log continues to be produced.
  - [ ] `DONE\nLog: <path>` return contract stays intact.
  - [ ] State-write behavior (`dry_run` guard, allowlist repair) is untouched by this issue.
  - [ ] `.claude/hooks/validation/validate-spec-path.ts` is not modified by this issue.

## Acceptance Criteria

- [ ] Two reconciliation runs on the same date both retain a durable record; neither is destroyed without an explicit, surfaced decision.
- [ ] A run cannot silently overwrite an existing reconciliation log.
- [ ] A `dry_run` log is identifiable as a rehearsal from the artifact alone, and does not report would-be repairs as completed.
- [ ] The artifact records the mode, merge range, and creation date that produced it: `mode: live|dry-run` and `created:` frontmatter on every log (merge range already present at `run-reconcile.ts:371`); rehearsals carry `status: rehearsal` and `## Would Repair (N)`.
- [ ] An identical-range re-run HALTs with a diagnostic naming the existing log and the attempted write, **on any date**, and the existing log is untouched.
- [ ] A rehearsal followed by a live run over the same range completes; the two artifacts coexist under distinct basenames.
- [ ] A non-canonical `log_path` in the handoff HALTs before anything is written; no silent redirection.
- [ ] Reconciliation logs accumulate under exactly one root — root-scoped `/.spec/administration/logs/admin-apply-framework-update/` — consistent with the declared `admin` → `administration` mapping, and `architecture.md` records the corrected general rule.
- [ ] Legacy `admin/` logs for this skill are migrated (move-only, idempotent, recorded in the run's log); any log that cannot move without overwriting is recorded as unmigrated with its reason and does not block the run.
- [ ] `run-reconcile.ts` contains no literal `administration` string; the category comes from the exported mapping.

## Constraints And Exclusions

- Do not resolve the collision by deleting or pruning old logs; they are the audit trail.
- Do not widen the canonical mapping to accept both roots.
- Do not suppress the log under `dry_run`; the fix is labeling, not omission.
- Do not silently redirect a non-canonical `log_path`; surface the caller's error.
- Migrating any one consumer's existing legacy logs by hand is app-local and out of scope; the framework deliverable is the reconciliation-owned migration behavior that performs it on every consumer's next run.
- The migration step is move-only and idempotent: it never deletes, rewrites, or prunes a log, and a re-run over an already-migrated tree is a no-op.
- The writer-local destination check must not contradict `skill-invocation-lane`; it enforces at the write site and takes no position on guard-lane observability.
- Do not modify `.claude/hooks/validation/validate-spec-path.ts`.

## Done Means

The planning phase is done when this brief is approved as the decision contract: naming keyed on the merge range with an execution date and a rehearsal component, collision refusal by range scan plus exclusive create, destination validation against the exported category mapping, non-blocking legacy migration with recorded exceptions, and mode-honest rendering.

## Grounding Anchors

- `.claude/docs/reference-index.md` - first lookup surface; rows 27-28 and 32-33 for the admin update surfaces, 559 and 588 for the hook modules (partial read: only the rows this issue relies on; remaining sections not relevant).
- `.claude/skills/admin-factory-update/SKILL.md` - authors the handoff `log_path` with the date-derived `<date>-reconcile.md` template (line 116).
- `.claude/skills/admin-apply-framework-update/SKILL.md` - `output-type: log`, dry-run semantics (213, 311), log template (230-286), legacy-path enforcement prose (266), example log path (303).
- `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts` - pure-core boundary comment (3-13), `hooks/infrastructure/paths` import (19), `deletedSkillsFromDiff` git call (308-323), `buildRenameMap` unconditional invocation (408), `renderLog` hardcoded `status: complete` (366) and `## Repaired (N)` (373), merge range rendered (371), `dry_run` guard scope (420-427), unconditional `writeFileSync` (430).
- `.claude/skills/admin-apply-framework-update/test/run-fixtures.ts` - pure-export-only fixture convention and `HALT:` prefix assertion style.
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` - skill script importing the hook validation lane (25).
- `.claude/hooks/validation/validate-spec-path.ts` - `admin: 'administration'` mapping (12), root skill-execution-log pattern in `buildRootOutputPatterns`, unconditional root patterns in `buildValidSpecPatterns`.
- `.claude/hooks/infrastructure/skill-registry.ts` - second independent `admin: 'administration'` declaration (65); the export site chosen by Fork 2.
- `.claude/docs/architecture.md` - deliverable/log placement conventions (57-67).
- `.claude/docs/llm-context.md` - logs vocabulary: `.spec/workspaces/<name>/logs/` as execution history (111).
- `package.json` - `test:apply-framework-update-reconcile` runner and `hooks:selftest` golden-test coverage of the validator.
- `issues/.scripts/lifecycle.ts` - config parsing and issue-state resolution.

## Doc/Code Tensions

- Path-shape tension, now resolved as a doc defect: `architecture.md:59-67` states root-scoped category paths are valid only when no workspace is active, while `buildValidSpecPatterns` returns root patterns unconditionally for every category. The doc is wrong; the correction is general, not a per-skill exception (Fork E).
- Renderer/template drift: `admin-apply-framework-update/SKILL.md:232` specifies `created:` frontmatter; `renderLog` emits none. The SKILL.md template also shows a richer body than `renderLog` produces; the code is the behavior truth.
- Dry-run self-description: SKILL.md says the dry-run log lists "would-be repairs" (213, 311); the artifact says `## Repaired (N)` under `status: complete` (366, 373).
- Stem conflict: `admin-factory-update/SKILL.md:116` authors `-reconcile.md`; `admin-apply-framework-update/SKILL.md:303` shows `-update.md`. Resolved to `reconcile`; the owner's example changes.
- Declared mapping vs on-disk precedent: both mapping surfaces say `administration`; consumer log history accumulates under legacy `admin/`. Confirmed as the seed states.
- Duplicate mapping declaration: `admin: 'administration'` is declared privately in both `validate-spec-path.ts:12` and `skill-registry.ts:65`. This issue exports the `skill-registry.ts` copy and consumes it; the validator's duplicate is left as recorded pre-existing debt and is explicitly out of scope.
- Index gap: `.claude/docs/reference-index.md:559` describes `skill-registry.ts` as a catalog-only registry of skill file paths and does not mention that it also declares the prefix-to-category mapping this issue exports from it. Rows 27, 28, 32, 33, and 588 were spot-checked against live reality and match.
- Terminology resolved: this issue concerns the reconciliation **log** as a framework-declared deliverable (`output-type: log`, `outputs.log_path`) — not console output and not the consolidated factory-update operator report.

## Addendum Log

- 2026-07-24: Issue imported from portable seed `issues/open/reconcile-log-provenance.md` via consult-issue seed-import flow; grounding pass confirmed all seed-asserted contracts against live surfaces and added Fork E (root-scoped vs workspace-scoped path shape) from a newly observed doc tension.
- 2026-07-24: Planning grill pass — operator locked all five forks (range-key + refuse-on-collision; reconciliation-owned legacy migration; mode field + rehearsal status + tense change; writer-local destination validation; root-scoped canonical path) plus the `created:` drift fix.
- 2026-07-24: Planning synthesis — merged both consultant positions and both rebuttals into one decision contract. Three surviving forks resolved: collisions key on the merge range rather than on any date (execution date retained in the filename and in `created:`); the category mapping is exported from `skill-registry.ts` and imported by the writer while `validate-spec-path.ts` stays untouched; a legacy-migration collision is recorded as unmigrated and does not HALT the run. Claude's claim that such a collision is structurally impossible was struck as incorrect.
