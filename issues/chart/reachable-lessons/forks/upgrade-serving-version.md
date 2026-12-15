# Upgrade recovery point: serving version rule and read time (#1063)

## Question

Q1. Where does the upgrade get its "newest deployment's serving version at 100%" rule?
- H0 (added by A at notes batch 1): delete `active_worker_version` from the recovery point, with `newestDeployment` (`run-upgrade.ts:732-738`) and the `listDeployments` call (`run-upgrade.ts:753`). Q2 becomes moot. Cost: the upgrade record keeps no observation of the pre-upgrade Worker version. An operator wanting a `wrangler rollback` looks it up by hand, as today, because today's value is a deployment id.
- H1: import the fleet's `newestDeployment` and `servingVersionId` from `.claude/skills/admin-emdash-fleet/scripts/libraries/deployed-commit.ts:28-36`. The upgrade's rows come from `cf-rest.ts:261-277`, where `versions` is optional, so the call site passes `versions ?? []` and a missing list halts like a split one. One definition. Cost: the fleet's `DEPLOYED_COMMIT_UNVERIFIED` code and `FleetHalt` type appear in upgrade records (`run-upgrade.ts:381-384` records any `.code`). An empty deployment list halts where today it writes null.
- H2: extract only the selection into a new shared function, and keep each caller's own validation and error policy. Cost: a new shared module and two call sites changed, the working fleet path included.
- H3: move the rule into `dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` beside `listDeployments`, used by both. Cost: touches the fleet path and the shared client that launch and join also use.

Q2. When does the upgrade read the serving version?
- T1: once, before the freeze opens (after the canary check, before `openGate`), stored and written into the recovery point. A split or missing version refuses with no side effect. The record attests the version serving when the run started. Cost: a deploy landing between that read and the D1 snapshot is not reflected.
- T2: T1's read plus a second read at the recovery point, with a policy for a mismatch or a failed second read. Cost: a refusal at the second read is the post-freeze halt signpost 4a rejected. Recording either value without refusing needs a rule for which one the field holds.
- T3: one read at the recovery point, halting there. Leaves the site frozen until `unfreeze`.

### Carries

- Intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/reachable-lessons/INTAKE.md` `## Source: Tamdoma/tamdoma-framework#1063`.
- Session signposts (A's picks under Full autopilot): fix causes with what exists; no new tests where a current check catches the defect; no new guard code where removal or an existing tool works; stop only before side effects. Signpost 4a was picked to avoid "a client site left frozen by a late refusal".
- Operator, 2026-12-12: "I don't want the framework to get bloated again. Think about every problem from the systems thinking point of view."
- Operator: "you don't have to refix what's already been actually fixed".
- Map fact: no code reads the upgrade record's `recovery.active_worker_version`. It is evidence for an operator rollback.
- Contract cut: no live Worker read with the upgrade's own identity is possible this session. The leaf proves the saved value offline with a fixture response holding distinct deployment and version ids. (Moot under H0: the leaf removes the read and names no outside operation.)
- Related fork: none yet. The #1062 lint fork is independent.

## Findings

Merged notes and rebuttal: `slots/merged/upgrade-serving-version-notes-1.md` (batch `upgrade-serving-version-notes-1`, rebuttal `upgrade-serving-version-rebuttal-1`, both skipped relabelling, seat B). Map evidence: `slots/merged/map.md` M16-M31.

- No code reads `recovery.active_worker_version`: the writer at `run-upgrade.ts:754` is the only hit in `.claude`. `upgrade-record.schema.json:38` types `recovery` as any object.
- The documented rollback is a Git revert plus redeploy at a no-go, and an operator Time Travel restore from `recovery.bookmark` (`subroutines/upgrade.md:59-74`). No `wrangler rollback` or versions-deploy call exists in `dev-build-emdash` or `admin-emdash-fleet`.
- Every other copy of the deployment rule is right: fleet backup (`deployed-commit.ts:28-36`, `backup-site.ts:187`), launch (`launch-core.ts:911-938`), join (`deploy-core.ts:2330-2352`).
- B's shape if the field stays: normalize `versions` to `[]`, validate with the fleet's `parseDeployments` (`cf-builds.ts:47-85`), `servingVersionId(newestDeployment(rows))`, read once on a fresh run before the run record is saved. B's offline probe of the fleet exports: empty, missing and split lists all raise `DEPLOYED_COMMIT_UNVERIFIED`. The newest row wins over an older one.
- Rebuttal corrections accepted: a nightly backup can predate a later deploy, so it does not stand in for the pre-upgrade version (A's ground dropped). The CLI prints the message, not the fleet code. Proof under H0: keep the existing bookmark and export check (`upgrade.test.ts:775-785`) and verify the removed lookup by diff, with no new assertion about an absent key.
- B on H0: preferred once the Destination changes, resting on the documented Git and D1 rollback path. No standing dissent.

## Charting proofs

- Existing upgrade test passes on main. Command: `bun test ./.claude/skills/dev-build-emdash/test/upgrade.test.ts`. Identity: local checkout, fakes only, no credentials. Version: main `3a145c8fd0`, bun as installed. Date: 2026-12-13. Result: 28 pass, 0 fail, 107 expect() calls. It includes "recovery point saves the recorded bookmark and the uploaded export holds the recorded SQL". Cleanup: none needed. Limits: says nothing about `active_worker_version`. That test asserts the bookmark and the export only.

## Taken

A's pick under Full autopilot, 2026-12-13, not operator words: H0. Q2 is moot.

Reason: the field is wrong and has no reader, and the documented rollback never needs it. Deleting it removes the wrong copy of the rule instead of adding a validated copy and a new pre-freeze Cloudflare read. Decided by signposts 2a ("Can we use less code than needed, and can we actually remove redundant code") and the evidence above. Rejected: H1 (correct, but adds a halt and a read for a value nothing uses), H2 (a new shared module for no reader), H3 (touches the shared client launch and join rely on), and T1-T3 (only matter if the field stays; T3 brings back the frozen-site trap 4a avoids). No trap from the taken signposts returns.

The Destination's #1063 sentence is rewritten to match: the recovery point no longer holds a deployment id under a version name.
