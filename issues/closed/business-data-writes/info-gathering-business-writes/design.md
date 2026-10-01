# Design: info-gathering-business-writes

## Binding decisions, verbatim

From `issues/chart/business-write-grant/forks/grant.md`:

> Operator 2026-10-01: "1 - I want it automated, no magic words from the operator", then "no permissions for me to grant, just make it possible to write into during the info-gathering phase."
> - No grant. While the selected blueprint resolves the current phase to `info-gathering`, agents may write business files. Every other phase denies. Missing or invalid state denies.
> - Kept from the round (A,B): `from-client/` stays read-only, with no delete or rename. Media copies use literal `cp` and `mkdir -p` only, with no recursive copy, globbing or compound commands. Real paths are resolved, and symlinks and prefix lookalikes are rejected.
> - Dropped: prompt control, grant record, session binding, lifetime rules.
> - This overrides report #109's "only when the operator explicitly tells the agent".
>
> Correction 2026-10-01 "go 1a": `mode: single` (no blueprint) state denies agent business writes like every other non-info-gathering state. Business reads are unchanged. Also settled at handoff review (A,B): copying from `from-client/` is reading and stays allowed. "Blank template" during `project-init` means empty or whitespace-only content written to a missing path.

From `issues/chart/business-write-grant/forks/owners.md`:

> - Q1 1a: generated artifacts leave the business root, so it holds only operator-owned facts and default deny has no producer exceptions. Foreclosed: named producer exceptions (1b), manual operator writes (1c).
> - Q3 3a: project setup may create a missing blank business template file, never modify an existing one.

Owners Q2 (artifact destinations) is excluded here. It is owned by `strategy-output-relocation`, `media-manifest-relocation` and `team-data-relocation`.

How the decisions are read here:
- "Project setup" means resolved phase `project-init`, the blueprint phase that creates the business folder structure (`.claude/workspaces/website/blueprints/local-business-website.md:564-575`). (A,B)
- "Blank" means the written content is empty or whitespace-only, checked on the proposed content. (A) B proposed a defined template list with per-file blank content. A chose empty content because no template contents exist in the framework today, and an empty-content check enforces "blank" without a new registry.
- "Read-only" for `from-client/` means no write, delete or rename. Copying from it is reading. (A,B)

Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Here it means:
- The rule lives in hook code, so unit tests prove the matrix, and two process tests prove the wiring through the real registered entries.
- Runtime dispatch of Write, Edit and Bash `cp` to these entries was proven live on 2026-10-01 (operation proof in `forks/grant.md`), so no live model run is needed.
- Each negative case protects operator facts or client originals on a realistic path.

## Leaf architecture

Owned surfaces (inspected 2026-10-01 at main a5898e73b):
- One shared predicate, for example `decideBusinessWrite(operation, realPath, phase)`, owns phase, path and operation permission. Both adapters call it. (A,B)
- `.claude/hooks/validation/validate-orchestrator-work.ts:109-135`:
  - `resolveBusinessPathAccess` and `applyBusinessPathAccess` move from "deny only actor user, allow unavailable" to the shared predicate.
  - The orchestrator-owned early allow (`:297-303`) still does not cover the business root.
- `.claude/hooks/index.ts:140-147`:
  - Today `preWriteValidation` calls `validateOrchestratorWork('Write', { file_path })` and drops the operation and content.
  - This leaf passes the real operation (Write or Edit), whether the target exists, and the proposed content to the business decision. (A,B)
- `.claude/hooks/validation/classify-spec-bash-mutation.ts`:
  - Business targets reach `decideTarget` (`:1026-1033`) through `mutationTargets`. `copyMoveTargets` (`:587-598`) returns only the final operand.
  - For `cp`, the leaf derives each resulting destination file, and it checks sources only for containment and symlinks.
  - The registered Bash entry is `.claude/hooks/pretool/pretool-bash-astro-init.ts` (`.claude/settings.json:116-122`). `index.ts:253-255` allows non-Write/Edit tools. (A,B)
- `.claude/hooks/infrastructure/phase-actor.ts` is used read-only:
  - `getCurrentPhaseActor()` returns `PhaseActorResult.phase` (`:72-78`).
  - `unavailable` has reasons `missing-state` (`:513-526`), `non-blueprint-mode` (`:531-534`) and `unreadable-blueprint`, and all of them deny.
- Tests:
  - `user-phase-gate.test.ts`, `validate-orchestrator-work.test.ts` and `classify-spec-bash-mutation.test.ts`
  - plus process tests using `.claude/hooks/tests/harness/temp-project-root`
- Block messages keep the `[tamdoma][BLOCK][user-phase-write]` code, name the phase, and state that business writes open only during info-gathering.

Exclusions:
- No grant, prompt control, UserPromptSubmit handler, timer or new hook registration.
- No change to `user-phase-gate` Skill dispatch, workspace or phase transitions, `.spec/` paths outside the business root, or business reads.
- No migration of consumer files.

Dependencies: `strategy-output-relocation`, `media-manifest-relocation` and `team-data-relocation` must merge first. Their output, no producer writing the business root, is what makes deny-by-default safe.
