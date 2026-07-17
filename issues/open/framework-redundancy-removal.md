# Seeded Issue

## User Intent Snapshot

The operator has consolidated all framework self-improvement, correction capture, and change review onto the global issue lifecycle (seed, consult, implement, check, merge). A full audit of the framework's contract surfaces — cross-checked against usage traces in two active consumer projects — found three concepts that are advertised everywhere and exercised nowhere: the learnings/corrections concept, the `improve` skill category, and two never-invoked skills (`test-review-code`, `admin-review-handoff`). The operator wants the entire `.spec/learnings/` folder removed, with one carve-out: the durable-patch archive it hosts is live in real projects and must survive by relocation, not deletion. Actively used machinery — the framework-update chain, `cast-draft-changelog`, and the patch archive itself — explicitly stays.

## Observed Symptom

- `.spec/learnings/corrections.md` is scaffolded into every project, copied by project init, and read by the orchestrator at every session start — yet no `COR-N` entry has ever been written in the framework repo or either observed consumer project. Its only real writer is an automated mode-drift migration sentinel line.
- `learnings/improvements.md` is authorized as a write lane by the spec-path validator but is defined by no doc, no template file, and no skill; it has never existed on disk anywhere.
- The `improve` category is advertised in the orchestrator category table with a nonexistent example skill (`improve-harden-hooks`) and a `/.spec/improvement/` lane referenced nowhere else; it is carried by the naming convention, the root project-instructions prefix list, an orphaned principles file (`_principles/principles-improve.md`), and prefix special-cases in two hooks plus their tests — while zero `improve-*` skills exist and zero usage traces appear anywhere.
- `test-review-code` is routed by the orchestrator's domain-routing and delegation tables, yet is wired into zero shipped blueprints and shows zero handoffs or log traces in either consumer project.
- `admin-review-handoff` sits in the orchestrator command table with zero usage traces anywhere.
- The one live artifact inside `learnings/` is the durable-patch archive (`.spec/learnings/patches/` — real patches observed in an active consumer project the same day as the audit), leaving a live lane entangled inside an otherwise dead folder.

## Expected Behavior

Every category, write lane, skill, command, startup read, and template file the framework advertises corresponds to a contract some live workflow actually exercises. Removed concepts leave no residue in orchestrator tables, hook allowlists, naming registries, routing tables, templates, tests, or reference docs. The durable-patch archive lives in its own sanctioned `.spec` location with a writable allowlist lane, independent of the removed learnings concept, and the framework-update flow migrates existing consumer patch archives to the new location losslessly.

## Violated Intent

The framework's contract surfaces — orchestrator instructions, the category table, the naming convention, hook path allowlists, and the agent quick-reference docs — exist to describe the system that actually runs. Carrying dead concepts makes every orchestrator session spend a mandatory startup read on permanently empty state, teaches agents and doc-grounded reasoning a category that cannot be exercised, and keeps routing tables pointing at skills no workflow reaches. Because the framework's own issue tooling grounds itself in these same docs, the dead surfaces actively corrupt future planning passes.

## Why This Is Systemic

This is not one stale file; it is the same defect repeated across independent shared contract layers: the category registry, the write-lane allowlist, the startup runbook, the command table, the domain-routing and delegation tables, the spec template scaffold, hook prefix special-cases, and the doc index each advertise machinery nothing exercises. Any single surface left behind re-teaches the dead concept to future agents, merge-time doc maintenance, and grounded issue planning. The prefix registries have already begun drifting apart (one quick-reference doc omits `improve` while three other surfaces include it), which is the predictable end state of unexercised contracts.

## Broken Systemic Contract

Advertised-equals-exercised: a framework contract surface may only advertise categories, lanes, skills, and state files that some live workflow exercises. The learnings/corrections concept, the ghost `improvements.md` lane, the `improve` category, `test-review-code`, and `admin-review-handoff` all break it. The durable-patch archive breaks the sibling contract (documented-but-unwritable, already tracked by the open `framework-patch-durability` and `local-patch-preservation` issues) and must be re-homed to a writable sanctioned lane, not deleted with its dead host folder.

## Scope Of The Problem

**Learnings concept (dead, remove) and patch archive (live, relocate):**
- Spec template: `.claude/workflow/.spec-template/learnings/` (corrections.md plus patches/).
- Hooks: `validate-spec-path.ts` learnings family and both write lanes (including the ghost `improvements.md` pattern); `validate-orchestrator-work.ts` learnings path checks; `ensure-spec-exists.ts` corrections scaffolding; the mode-drift migration's sentinel log destination (the sole real writer).
- Skills: `admin-project-init` corrections copy step and terminal signal; `admin-pre-update-check` patch-archive path references.
- Orchestrator: `startup.md` corrections reads (steps at lines 29 and 112 plus the tree diagram); `orchestrator.md` core responsibility 7 ("Handle corrections and coordinate learning").
- Tests: `test-mode-drift-pretool.ts`, `test-migrate-mode-source.ts` (subject writes the sentinel), `test-workspace-state-scoping.ts`, `test-write-lane-reachability.ts` learnings fixtures.
- Docs: `concepts.md` COR-N contrast, `architecture.md`, `getting-started.md`, `framework-overview.md` learnings mentions; `reference-index.md` rows.
- Consumer migration: the update flow must move existing `.spec/learnings/patches/*` to the new home and retire `.spec/learnings/`.

**`improve` category (dead, remove):**
- `orchestrator.md` category-table row (`/.spec/improvement/` lane, `improve-harden-hooks` example); `naming-convention.md` row; root project-instructions prefix list; `_principles/principles-improve.md`; `git-messages.ts` improve-to-refactor mappings; `validate-handoff-schema.ts` exempt-prefix entry; `test-git-messages.ts` cases; `reference-index.md` row.

**Never-invoked skills (dead, retire):**
- `test-review-code`: skill folder; `domain-routing.md` code-review row; `delegation.md` example; `orchestrator.md` category-table example; hook-test harness fixtures and two hook tests that use it as their baseline skill name; doc mentions (`llm-context.md`, `creating-components.md`, `naming-convention.md`, `reference-index.md`, `commands.md` if present, `troubleshooting.md`).
- `admin-review-handoff`: skill folder; `orchestrator.md` command-table row; doc mentions (`llm-context.md`, `commands.md`, `troubleshooting.md`, `reference-index.md`).

## Recommended Direction

Execute as a deterministic series: one leaf per dead concept, then one integration leaf that proves zero residue. Relocate the patch archive to `.spec/patches/` with a writable allowlist lane in the same leaf that removes its host folder, so the live artifact never has a homeless intermediate state. Re-point the mode-drift sentinel to an infrastructure-owned log surface (exact surface decided in planning; it is telemetry, not operator learning material). The open `framework-patch-durability` and `local-patch-preservation` issues re-anchor their remediation to the relocated lane rather than closing.

### Issue Series Breakdown

```yaml
series_slug: framework-redundancy-removal
phases:
  - phase_folder: 01-learnings-removal
    parallelization_claim:
      files_disjoint: single-leaf phase; no intra-phase parallelism claimed
      runtime_independent: single-leaf phase; no intra-phase parallelism claimed
      acceptance_independent: single-leaf phase; no intra-phase parallelism claimed
    is_integration_phase: false
    leaves:
      - leaf_slug: learnings-removal
        leaf_file: 01s-learnings-removal.md
        summary: Remove the never-exercised learnings/corrections concept everywhere while relocating the live durable-patch archive to .spec/patches/ with a writable allowlist lane.
        scope: Spec template learnings folder, validate-spec-path learnings family and lanes, validate-orchestrator-work checks, ensure-spec-exists scaffolding, admin-project-init copy step, admin-pre-update-check patch paths, startup.md reads, orchestrator.md responsibility 7, mode-drift sentinel destination, four hook tests, learnings mentions in concepts/architecture/getting-started/framework-overview/reference-index docs, and update-flow migration of consumer patch archives.
        observed_symptom: corrections.md is scaffolded and read every session but has never received a COR entry anywhere, improvements.md exists only as a validator regex, and the only live artifact in learnings/ is the patch archive trapped inside the dead folder.
        expected_behavior: No learnings surface remains in template, hooks, orchestrator, tests, or docs; patches live at .spec/patches/ behind a writable lane; the update flow migrates existing consumer patch archives losslessly; the mode-drift sentinel logs to an infrastructure-owned surface.
        recommended_direction: Delete the concept and its lanes, add the .spec/patches/ family and writable lane in the same change, re-point admin-pre-update-check and the two open patch issues at the new path, and re-point or retire the sentinel logging with its tests.
        acceptance_criteria: hooks verify and typecheck pass; a repo-wide scan finds zero learnings/corrections/COR-N/improvements.md references outside issues/; a patch file write to .spec/patches/ passes the spec-path validator; the migration step is exercised by a test or fixture.
        constraints_and_exclusions: Do not delete or weaken the patch concept; do not close the framework-patch-durability or local-patch-preservation issues (re-anchor them); the update chain and admin-pre-update-check remain functional; consumer .spec state is migrated by the update flow, never hand-edited here.
  - phase_folder: 02-improve-category
    dependency_barrier: starts after phase 01 merges; shares orchestrator.md and reference-index.md surfaces
    parallelization_claim:
      files_disjoint: single-leaf phase; no intra-phase parallelism claimed
      runtime_independent: single-leaf phase; no intra-phase parallelism claimed
      acceptance_independent: single-leaf phase; no intra-phase parallelism claimed
    is_integration_phase: false
    leaves:
      - leaf_slug: improve-category
        leaf_file: 02s-improve-category.md
        summary: Remove the improve skill category that has zero skills, zero usage, and a lane referenced nowhere else.
        scope: orchestrator.md category-table row, naming-convention.md row, root project-instructions prefix list, _principles/principles-improve.md, git-messages.ts prefix mappings, validate-handoff-schema.ts exempt-prefix entry, test-git-messages.ts cases, reference-index.md row.
        observed_symptom: The category table advertises an improve lane and a nonexistent example skill, two hooks special-case the improve- prefix, and the prefix registries already disagree about whether improve exists, while zero improve-* skills or usage traces exist anywhere.
        expected_behavior: No contract surface advertises an improve category, lane, principles file, or prefix special-case, and all prefix registries list the same live set.
        recommended_direction: Delete the category row, principles file, prefix-registry entries, hook special-cases, and their tests in one pass, treating llm-context.md's already-improve-free prefix list as the canonical set.
        acceptance_criteria: hooks verify and typecheck pass; a repo-wide scan finds zero improve-category references outside issues/; every prefix registry lists the identical live prefix set.
        constraints_and_exclusions: Do not touch other category rows or unrelated prefix handling in git-messages.ts and validate-handoff-schema.ts; incidental improve substrings in URLs or prose are out of scope.
  - phase_folder: 03-skill-retirements
    dependency_barrier: starts after phase 02 merges; shares orchestrator.md, llm-context.md, and reference-index.md surfaces
    parallelization_claim:
      files_disjoint: single-leaf phase; no intra-phase parallelism claimed
      runtime_independent: single-leaf phase; no intra-phase parallelism claimed
      acceptance_independent: single-leaf phase; no intra-phase parallelism claimed
    is_integration_phase: false
    leaves:
      - leaf_slug: skill-retirements
        leaf_file: 03s-skill-retirements.md
        summary: Retire test-review-code and admin-review-handoff, the two skills with zero blueprint wiring and zero usage traces in any observed project.
        scope: Both skill folders, domain-routing.md code-review row, delegation.md example, orchestrator.md category-table example and command-table row, hook-test harness fixtures and hook tests using test-review-code as baseline skill name, and doc mentions in llm-context.md, commands.md, creating-components.md, naming-convention.md, troubleshooting.md, and reference-index.md.
        observed_symptom: Routing tables send code review to a skill no blueprint or project has ever invoked, and the command table lists a handoff-review command with zero usage traces anywhere.
        expected_behavior: Neither skill exists on disk or in any routing table, command table, doc, or test fixture; code review and pre-merge checking are owned by the global issue lifecycle; harness fixtures use a live skill as baseline.
        recommended_direction: Delete both skill folders, remove routing and command rows, swap harness-fixture baseline skill names to a live spawned skill, and purge doc mentions in the same pass.
        acceptance_criteria: hooks verify and typecheck pass including the retargeted harness fixtures; a repo-wide scan finds zero test-review-code or admin-review-handoff references outside issues/; domain-routing leaves code review unrouted or explicitly notes global-lifecycle ownership.
        constraints_and_exclusions: test-verify, test-audit-* skills, cast-draft-changelog, and the entire framework-update chain are explicitly out of scope and must remain untouched.
  - phase_folder: 04-removal-verify
    is_integration_phase: true
    dependency_barrier: starts after phases 01-03 have all merged
    parallelization_claim:
      files_disjoint: sequential single-leaf integration phase
      runtime_independent: sequential single-leaf integration phase
      acceptance_independent: sequential single-leaf integration phase
    leaves:
      - leaf_slug: removal-verify
        leaf_file: 04s-removal-verify.md
        summary: Prove zero residue of all removed concepts and full framework health after the three removal leaves merge.
        scope: Read-only verification sweep plus any residual reference cleanup it uncovers across .claude/ and the spec template, with the full hook verification and framework test suites as the gate.
        observed_symptom: Prior concept removals in this framework have historically left stragglers in doc indexes, fixtures, and registries because each surface is maintained independently.
        expected_behavior: A repo-wide scan for learnings, corrections, COR-N, improvements.md, the improve category, test-review-code, and admin-review-handoff finds zero references outside issues/, and hooks verify, typecheck, and framework verify scripts all pass.
        recommended_direction: Run the scans and full verification, fix any straggler references found, and record the clean scan output as the series closure evidence.
        acceptance_criteria: All scans return zero matches outside issues/; bun run hooks:verify and hooks:typecheck pass; the recorded scan output is attached as closure evidence.
        constraints_and_exclusions: No new concept work; this leaf only verifies and sweeps stragglers from the three prior leaves.
```

## Acceptance Criteria

- No contract surface in `.claude/` (orchestrator files, hooks, skills, templates, tests, docs) references the learnings concept, `corrections.md`, `COR-N`, `improvements.md`, the `improve` category, `test-review-code`, or `admin-review-handoff`, verified by a repo-wide scan excluding `issues/`.
- The durable-patch archive lives at `.spec/patches/` with a validator-accepted writable lane, `admin-pre-update-check` points at it, and the framework-update flow migrates existing consumer archives losslessly.
- The mode-drift migration sentinel logs to an infrastructure-owned surface with its tests updated.
- All prefix registries list the identical live prefix set.
- `bun run hooks:verify` and `bun run hooks:typecheck` pass at every leaf boundary and at series close.

## Constraints And Exclusions

- The framework-update chain (`admin-factory-update`, `admin-pre-update-check`, `admin-fetchmerge`, `admin-schema-sync`, `admin-apply-framework-update`) is actively used and stays.
- `cast-draft-changelog` stays by operator decision despite zero observed usage.
- The patch concept survives relocation; the open `framework-patch-durability` and `local-patch-preservation` issues stay open and re-anchor to the relocated lane.
- Business/project skills (PBN suite, build, design, write, audit skills) and `test-verify` are out of scope.
- Local cleanup of the framework repo's own `.spec/learnings/` runtime folder is incidental and excluded from the systemic contract; it falls out of the migration step.

## Sanitized Evidence Summary

- Usage was verified two ways: repo-wide reference scans across the framework's contract surfaces, and usage-trace scans (handoff JSONs, execution logs, learnings state) across two active consumer projects built with the framework. The retired items show zero traces in both; the patch archive showed live, same-day patch files in one consumer project, and the update-chain skills showed repeated real handoffs in both.
- Live `corrections.md` files in the framework repo and both consumer projects contain only the scaffold template (plus one automated migration sentinel line in the framework repo) — no operator or agent has ever recorded a correction.
- The orchestrator startup runbook mandates reading `corrections.md` in both its startup paths, making the dead concept a per-session cost in every project.

## Grounding Anchors

- `issues/config.yaml`
- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/concepts.md`
- `.claude/docs/architecture.md`
- `.claude/docs/getting-started.md`
- `.claude/docs/naming-convention.md`
- `.claude/workflow/orchestrator.md`
- `.claude/workflow/orchestrator/startup.md`
- `.claude/workflow/orchestrator/domain-routing.md`
- `.claude/workflow/orchestrator/delegation.md`
- `.claude/workflow/.spec-template/`
- `.claude/hooks/validation/validate-spec-path.ts`
- `.claude/hooks/validation/validate-orchestrator-work.ts`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/hooks/infrastructure/ensure-spec-exists.ts`
- `.claude/hooks/infrastructure/git-messages.ts`
- `.claude/skills/admin-pre-update-check/SKILL.md`
- `.claude/skills/admin-project-init/SKILL.md`
- `.claude/skills/admin-factory-update/SKILL.md`
- `.claude/skills/test-review-code/SKILL.md`
- `.claude/skills/admin-review-handoff/SKILL.md`
- `.claude/skills/cast-draft-changelog/SKILL.md`
- `.claude/skills/_principles/` (directory listing)

## Doc/Code Tensions

- `orchestrator.md` category table advertises the `improve` category with example skill `improve-harden-hooks` and lane `/.spec/improvement/`; no `improve-*` skill exists on disk and the lane is referenced nowhere else in the repo.
- `validate-spec-path.ts` authorizes a `learnings/improvements.md` write lane; no doc, template, or skill defines or produces `improvements.md`.
- `admin-pre-update-check` documents `/.spec/learnings/patches/` as the durable patch archive while the spec-path allowlist does not authorize writes to it (independently tracked by the open `framework-patch-durability` and `local-patch-preservation` issues; relocation must land the writable lane at the new path).
- `domain-routing.md` and `delegation.md` route code review to `test-review-code`, but no shipped blueprint wires it and no observed project has ever invoked it.
- `orchestrator.md` core responsibility 7 ("Handle corrections and coordinate learning") has no implementing runbook and no writer; every observed `corrections.md` contains only scaffold.
- Prefix registries disagree: `llm-context.md` omits `improve` from its allowed-prefix list while `naming-convention.md`, the root project instructions, and `orchestrator.md` include it — evidence the unexercised category is already drifting.
