# Intake: update-lockfile

## Scope

Destination: a framework update that changes the consumer's root `package.json` leaves a `bun.lock` consistent with it, so the consumer's lockfile CI step (`bun install --lockfile-only` then `git diff --exit-code -- bun.lock`) passes after the update commit (#316). Part of the autopilot handed list (#313-#341); grouping recorded in issues/chart/resumed-agent-completion/CHART.md mode record.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#316
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT

A new set of issues was pulled. Give me the overview of all of them and What they are all about and if we already tackled them, remove all the issues that were already tackled in the recent merges. Then I will decide whether we go to autopilot mode.

Let's do everything. Continue using slot b and slot c consultants. Do it all on autopilot.

bring them back
it's a must

And consult with them across all charts.

## Source: Tamdoma/tamdoma-framework#316

# framework:update changes package.json without regenerating bun.lock, failing consumer lockfile CI

Source: Tamdoma/tamdoma-framework#316
URL: https://github.com/Tamdoma/tamdoma-framework/issues/316

Unverified intake.

## Observation
Commit `e2c37d5ba`, "framework: update to release 02d7fcb8ebe4fa2e8c8c8f6b73bed55192a9f8fc (215 files)" (2026-10-13), added this to the root `package.json`:

```json
"trustedDependencies": ["bun", "ffmpeg-static", "ffprobe-static"]
```

It left `bun.lock` without that block.

The consumer workflow `.github/workflows/release-branch.yml` has a step named "Refuse a bun.lock that is out of date with package.json". The step runs `bun install --lockfile-only` and then `git diff --exit-code -- bun.lock`, with bun 1.4.2. It failed on every push to main from 2026-10-14.

## Location
- Command: `bun run framework:update` (admin-factory-update).
- Consumer: MDConsultingNY/archival-aesthetics, workflow `.github/workflows/release-branch.yml`.
- Failed runs: 38591808605, 38592183755, 39408320609.

## Reproduction
1. Run `framework:update` to release 02d7fcb8 on a consumer that has the release-branch workflow.
2. Push to main.
3. The lockfile step fails on every push.

## Expected behavior
The framework update ships a `bun.lock` consistent with the `package.json` it writes, or regenerates the lockfile as part of the update commit.

## Urgency
The consumer's release branch stops publishing until someone fixes the lockfile by hand.

Workaround: run `bun install --lockfile-only` and commit `bun.lock`. The diff is 5 lines, `trustedDependencies` only (commit `40a625287`). The run succeeded after that.
