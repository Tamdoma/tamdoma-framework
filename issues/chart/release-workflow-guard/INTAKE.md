# Intake: release-workflow-guard

## Scope

The framework release publisher never runs in a repository other than the framework's own.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1067
- Operator: door message 2026-12-15 (switch-on)

## Source: Tamdoma/tamdoma-framework#1067

# A consumer installed by cloning main keeps .github/workflows/release-branch.yml, which runs the framework release publisher on every main push with no repository guard

Source: Tamdoma/tamdoma-framework#1067
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1067

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

`.github/workflows/release-branch.yml` runs on every push to `main` with `permissions: contents: write` (lines 3-8). The `publish` job has no `if:` repository guard (lines 14-17). Its last step runs `bun .claude/skills/admin-factory-update/scripts/release-build.ts`, which pushes a built commit to `origin` `refs/heads/release` (release-build.ts:387).

The release drops this workflow (`RELEASE_DROPS`, release-build.ts:27). A consumer installed per `.claude/docs/getting-started.md:15` (`git clone` of main) still carries it. In an in-memory replay of the planner for e47a8577eb -> f8ffd00413 (charting #1065), `framework:update --check` lists it as `unresolved-retired:` and the update keeps it.

Not observed on a real consumer push.

## Location

`.github/workflows/release-branch.yml` in a consumer that started from a main clone. The consumer framework update (`.claude/skills/admin-factory-update/scripts/run-factory-update.ts`) keeps it.

## Reproduction

1. Clone `Tamdoma/tamdoma-framework` main into a new project and run `bun run framework:update`.
2. `bun run framework:update --check` lists `unresolved-retired: .github/workflows/release-branch.yml`, and the file stays tracked.
3. Not provided: a push of the consumer's main to its own GitHub repo.

## Expected behavior

Not provided.

## Urgency

Low to medium. A consumer hosted on GitHub that pushes main would run the framework's release build in its own repo, with write access, and push a `release` branch to its own origin. Workaround: delete the workflow by hand after the update.

## Suspected cause

Supported hypothesis, agent's view. The workflow assumes it only exists in the framework repo, so it has no repository guard. Releases stopped shipping it (#250). Consumers installed by cloning main still get it. The updater keeps it as unresolved-retired because a version of it was shipped with other bytes (run-factory-update.ts:488-505).
Files read: `.github/workflows/release-branch.yml`, `.claude/skills/admin-factory-update/scripts/release-build.ts` (RELEASE_DROPS, push at :387), `.claude/docs/getting-started.md:15`, `run-factory-update.ts:488-505`.
Not inspected: whether GitHub Actions is enabled by default on a consumer repo created this way, and whether the publisher run succeeds there.
Related reports: Tamdoma/tamdoma-framework#250 (closed; release snapshot shipped this workflow into consumers; this case is the main-clone route), #780 (closed; legacy fetchmerge brought the workflow in), #1065 (open; main-clone dev paths kept by the updater; its chart keeps this workflow outside the reserved removal set). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-12-12, "release-branch workflow" (limit 8).

## Source: operator door message 2026-12-15 (switch-on)

Okay, I just pulled a batch of four issues. We need to chart them out. Full autopilot mode. The consultant is already active in this tab. When you're done, run Akrogon next.

## Agent findings

- No seed holds a decision heading (door-open seed scan 2026-12-15T09:48Z: none).
- All named code is unchanged on origin/main 4b52ec7220.
