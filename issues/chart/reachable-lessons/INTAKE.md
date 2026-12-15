# Intake: reachable-lessons

## Scope

Two lessons the operator's 2026-12-12 learn-issues sort marked checkable and still reachable: orphaned `test.each` callback bodies pass lint and run green (#1062), and the emdash upgrade recovery point records a deployment id as `active_worker_version` (#1063). One chart, two independent outcomes.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1062
- GitHub: Tamdoma/tamdoma-framework#1063
- Operator: door message 2026-12-13 (switch-on)

## Source: Tamdoma/tamdoma-framework#1062

# Test files with orphaned test.each callback bodies pass lint and run green

Source: Tamdoma/tamdoma-framework#1062
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1062

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-12-06-array-row-trim-orphans.md

Unverified intake.

## Observation

Lesson 2026-12-06 (never trim `test.each` arrays with span-cutting tools) is still reachable. When a `test.each` invocation is cut part way, its callback stays behind as a parenthesized comma-expression statement such as `('title %s', async (v) => { ... });`. That statement parses, never runs, and leaves the suite green. The deploy-trim-area leaf left 16 such bodies in six files. Today nothing in the repo's checks catches it: `biome lint --diagnostic-level=error` with the repo `biome.json` passed a temporary `.claude/hooks/tests` file holding such an orphan inside a `describe` (exit 0), and `check:test-census` compares only file and line counts.

## Location

Test files under `.claude/hooks/tests` and other suites; `biome.json` (recommended rules only); `package.json` `check:*` scripts.

## Reproduction

Put `('orphan case %s', async (v) => { expect(v).toBe(1); });` inside a `describe` in a test file and run biome lint with the repo config: exit 0. The test file's run stays green and the body never runs.

## Expected behavior

Not provided.

## Urgency

Tests silently stop running after a partial trim, so a regression they guarded can land green. Workaround: review trims by hand.

## Suspected cause

Agent view: no lint rule or check looks for a statement-level parenthesized expression holding a test title and callback. Files read: biome.json, package.json check scripts, check-test-census.ts, the lesson history file. Not inspected: other lint configs outside the repo root. Related reports: none found (searched Tamdoma/tamdoma-framework, query "test.each orphan", all states, limit 8; own reports in the last two days: none).

## Source: Tamdoma/tamdoma-framework#1063

# Emdash upgrade recovery point records a deployment id as active_worker_version

Source: Tamdoma/tamdoma-framework#1063
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1063

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-10-02-worker-deployment-version-identities.md

Unverified intake.

## Observation

Lesson "Cloudflare deployment IDs differ from serving Worker version IDs" is still reachable in the emdash upgrade recovery point. `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts` `recoveryPoint` (around line 753) writes `active_worker_version: newestDeployment(deployments)`, and `newestDeployment` (around lines 732-738) returns the newest deployment's `id`, not its serving `versions[].version_id`. The fleet backup path (`admin-emdash-fleet/scripts/libraries/deployed-commit.ts` `servingVersionId`, used at `backup-site.ts:187`) already reads `version_id`, so the two recovery records disagree on what `active_worker_version` holds.

## Location

dev-build-emdash upgrade run, `run-upgrade.ts` `recoveryPoint`.

## Reproduction

Not provided (found by reading the code).

## Expected behavior

Not provided.

## Urgency

A rollback that reads `active_worker_version` from an upgrade recovery point would get a deployment id where a version id is expected. No workaround known beyond reading the deployment's versions by hand.

## Suspected cause

Agent view: the fix from the lesson's case was applied to the fleet backup path only; `newestDeployment` in run-upgrade.ts still returns `deployment.id`. Files read: run-upgrade.ts lines 728-755, the lesson history file. Not inspected: which reader consumes the upgrade recovery point's `active_worker_version`. Related reports: none found (searched Tamdoma/tamdoma-framework, query "active_worker_version deployment", all states, limit 8).

## Source: operator door message 2026-12-13 (switch-on)

/chart-issues 9 new issues pulled. Get them, consolidate them, and chart them out. Slot b consultant: pi gpt 6.3 astra high effort.

Full autopilot mode.

When you're done, start akrogon next

## Agent findings

