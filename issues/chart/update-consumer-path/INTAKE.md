# Intake: update-consumer-path

## Scope

Destination: framework repo (`framework`), `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`. A `framework:update` stop on a path the consumer created and a release now ships must name a way out, and each stop line must print once. One standalone issue expected.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#932
- Operator: door t1xr, 2026-11-26 chart-issues invocation

## Source: Tamdoma/tamdoma-framework#932

# framework:update exits 1 with consumer-path when a release adds a path the consumer already created locally, and --overwrite gives no way out

Source: Tamdoma/tamdoma-framework#932
URL: https://github.com/Tamdoma/tamdoma-framework/issues/932

Origin repo: Tamdoma/yale-pest-control

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-26)

- Drop the consumer's local `admin-mini-blueprint` version and take the release's thin `admin-mini-blueprint` entry plus `admin-design-mini-blueprint`.

## Observation

`bun run framework:update` (default ref `tamdomasource/release`, release commit `f928c7e88c`) exited 1 with nothing written:

```
Running the release updater from f928c7e88c5401e5b6bcaca8de12a698a17de3e9.
refusal: .claude/skills/admin-mini-blueprint/SKILL.md consumer-path
refusal: .claude/skills/admin-mini-blueprint/SKILL.md consumer-path
```

The refusal line printed twice for the same path. The output names no next step.

The consumer had fixed "planner can't be typed" locally with three commits:
- `cf6164bcb` renamed `admin-design-mini-blueprint` to `admin-mini-blueprint` and made it typeable (also touched `orchestrator.md`, `mini-blueprint-plan.md`, `contracts-verify.ts`, `admin-select-extensions/SKILL.md`, three hook tests).
- `fb58ad44c` dropped `context: fork` so it runs inline.
- `fb34edf53` skipped the completion notice for inline positional skill launches (`.claude/hooks/posttool/posttool-skill.ts`, `.claude/hooks/posttool/skill-completion.ts`).

Release `f928c7e88c` solved the same problem differently: it keeps the `admin-design-mini-blueprint` planner and adds a thin typed `admin-mini-blueprint/SKILL.md` that drafts a handoff and dispatches the planner.

## Location

`.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (`planUpdate`), command `bun run framework:update`.

## Reproduction

1. In a consumer, create a file under a framework-owned path the installed release does not ship.
2. Publish a release that adds the same path with different content.
3. Run `bun run framework:update`, then `bun run framework:update --overwrite`.

Frequency: seen once. Not provided whether `--overwrite` was tried here. Inspection says it would not help (see below).

## Expected behavior

The stop names a way to resolve the clash: either `--overwrite` takes the release version and lists it in the commit body like other local edits, or the refusal line says which manual step clears it. Each refusal prints once.

## Urgency

The update is blocked until the operator works out the cause. Workaround: delete the consumer's copy of the path (`git rm -r .claude/skills/admin-mini-blueprint`), commit, then rerun the updater with `--overwrite` to take the release versions of the files the local rename changed.

## Suspected cause

Agent view, from inspected code. In `planUpdate`, the row `h !== undefined && i === undefined && n !== undefined` pushes a `consumer-path` refusal before any equality or overwrite test. Refusals exit 1, which beats the exit-2 local-edit stop. The `--overwrite` flag is only read by `planSharedRoot` and by the exit-2 local-edit path, so it never clears a `consumer-path` refusal. Nothing in the output tells the operator how to clear it. The cause of the duplicated refusal line was not inspected.

`fb34edf53` may be superseded. The release's `posttool-skill.ts` now has an `isInlineSkill(skillName)` branch that "own[s] their finish" for registry-inline skills (around line 302), which looks like it covers the inline-launch completion notice. Not verified by running.

Files read: `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (lines 300-400, 870-905), the release diff of `.claude/skills/admin-mini-blueprint/SKILL.md`, the release's `admin-design-mini-blueprint/SKILL.md` header, the `fb34edf53` diff, and a grep of the release's `posttool-skill.ts`.

Not inspected: why the refusal prints twice, and whether `--overwrite` handling elsewhere covers `consumer-path`. A run with `--overwrite` that clears the refusal would disprove the main claim.

Related reports: Tamdoma/tamdoma-framework#585 (closed). Same "admin-design-mini-blueprint can't be typed" problem whose upstream fix created the clashing path. Tamdoma/tamdoma-framework#781 (closed). Similar refusal-without-adopt-flag pattern for `unmatched-overlap`. Searched Tamdoma/tamdoma-framework, all states: author @me since 2026-11-24 (limit 20), "consumer-path factory-update" (limit 10), "mini-blueprint typed" (limit 10).

## Source: operator door t1xr 2026-11-26

I need you to chart issue #932 that I just pulled. Use slot B AGY Neon High agent. We need an elegant and simple solution for this problem when updating the framework from the consumer repo. Full autopilot mode, even the signposts. When you're done, tell the w-framework agent to start the akrogon next process.

## Agent findings

- Seed decision section `## Operator decision (Ivan Juras, 2026-11-26)` counts: author `ivanjuras` reads `admin`, no body edits (`totalCount` 0, `lastEditedAt` null), created 2026-11-26T09:31:53Z before the pull at 2026-11-26T09:35:39Z. Written as forks/seed-decision-932.md.
- `planUpdate` (run-factory-update.ts:393-396) pushes `consumer-path` for HEAD present, installed absent, incoming present before any equality test. Refusals exit 1 at :946-947 before the exit-2 local-edit stop at :1077-1080, so `--overwrite` never reaches them.
- This refusal is an operator lock: update-ownership Q36 "36a" (2026-09-26), copied in issues/closed/update-ownership/file-ownership/design.md "Binding decisions": "a release adding a path the consumer already tracks that the installed release did not ship (`--overwrite` cannot take it)". The design table adds "equal or different".
- The duplicated line is `failBoth` (run-factory-update.ts:59-63), which writes every stop message to stdout and to stderr; a terminal or an agent shell shows both. The top-level catch (:1170-1177) does the same. Fixtures assert on stdout 113 times and on stderr 9 times.
- Related operator answer: #781 (markerless `unmatched-overlap`, no adopt flag) closed not planned 2026-11-25 ("n1 close", issues/chart/report-owner-sweep/forks/n1-legacy-crossover.md), keeping the 2026-10-01 answer and Q6.
- Origin repo Tamdoma/yale-pest-control is not a registered akrogon repo; the seed decision's consumer action runs there.
