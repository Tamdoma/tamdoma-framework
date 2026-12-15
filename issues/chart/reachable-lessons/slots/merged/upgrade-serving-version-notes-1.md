# Merged notes: upgrade-serving-version, batch 1

Skipped relabelling (one consultant return). Seat B, address t66w, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-13T07-41-57-777Z_cfa9ea20-143a-49ab-9c34-501b9fb48488.jsonl, collected 2026-12-13T07:58Z. Points tagged by seat letter, A's own note included.

## Points

- N1 [A] Option H0: delete `active_worker_version` from the upgrade recovery point, with `newestDeployment` (`run-upgrade.ts:732-738`) and the `listDeployments` call (`run-upgrade.ts:753`). Q2 becomes moot. Grounds: no code reads the field (grep, writer at `:754` only). The documented rollback is a Git revert plus redeploy and an operator Time Travel restore from `recovery.bookmark` (`subroutines/upgrade.md:59-74`). No `wrangler rollback` or versions-deploy call exists in `dev-build-emdash` or `admin-emdash-fleet`. The fleet backup the upgrade spawns (`run-upgrade.ts:1093-1102`) runs after the new deploy and records the new version, and the nightly fleet backup records the pre-upgrade serving version. Cost: a manual `wrangler rollback` needs the old version looked up by hand, as today, because today's value is a deployment id. Old records keep the wrong value with no reader.
- N2 [B] Option H1, refined: normalize absent `versions` to `[]`, validate rows with the fleet's existing `parseDeployments` (`cf-builds.ts:47-85`), then `servingVersionId(newestDeployment(rows))`. One rule, no fleet change. Cost: whole-response validation, empty history refuses instead of null, fleet codes reach the caller.
- N3 [B] Offline probe of the fleet exports: empty history, newest missing versions and newest split all raise `DEPLOYED_COMMIT_UNVERIFIED`. Newest `d2` serving `v2` before older `d1` returns `v2`. A 100% entry missing its id returns `undefined` without the parser.
- N4 [B] Pitfall: never drop incomplete rows before picking the newest, or an older version comes back. Removed by the parser plus the newest-then-serving order.
- N5 [B] Reject H2: no distinct selection or error policy justifies a module and a change to working backup code. [A] same, for a value with no reader.
- N6 [B] Reject H3: the REST client is not the fleet's transport, and join needs a deployment id. [A] same.
- N7 [B] Option T1, refined: read once on a fresh run after resume, canary and freeze-plan checks, before the run record is created or saved, and pass the id into the recovery point. Before `openGate` alone still allows a bucket write (`run-upgrade.ts:530-553,1364-1367`). The value attests a pre-freeze observation, not an atomic Worker-plus-D1 snapshot.
- N8 [B] Reject T2: a second read cannot make two systems atomic, and refusing on disagreement is the late halt. [A] same.
- N9 [A, B] Reject T3: refusal after the D1 upload leaves the freeze open (`run-upgrade.ts:745-754,1399-1403,1445-1456`). Signpost 4a.
- N10 [B] A preflight refusal writes no run record. The CLI exits nonzero with the coded error (`run-upgrade.ts:1534-1544`).
- N11 [B] Proof: the existing `upgrade.test.ts:188-193,410-411,775-785` with distinct ids and an older decoy. Refusal path by offline substitution: no gate open, no record write, no upload. Fleet already tests split and empty lists (`backup-site.test.ts:257-278`).
- N12 [A] Proof under H0: the existing `upgrade.test.ts` recovery check asserts the field is absent. No new test file, no net test-line growth.
- N13 [A] `learnings/LESSONS.md:118` stays. The fleet and launch paths still need it.
- N14 [A] Old records in the backup bucket are not rewritten. A side effect with no reader.

## A's leaning

H0. It removes the wrong copy of the rule instead of fixing it, with no reader losing anything. H1 with N2 and T1 with N7 is the shape if the field stays.

## Not carried

- N2, N3, N4, N7, N10, N11 [B]: ground, no reader for the value (N1). They are the carried shape only if H0 falls.
- N5, N6, N8, N9: carried as rejections.

## Open questions

- Is there any reader of `active_worker_version` in an upgrade record that the grep misses: an operator habit, a client runbook, a later restore step?

## Positions differ

- Rule owner: delete the field (A) against import the fleet rule (B, who was not shown H0).

## Rebuttal: upgrade-serving-version-rebuttal-1, 2026-12-13

Skipped relabelling (one consultant return). Seat B, address t66w, same session, collected 2026-12-13T07:58Z. Return: `slots/upgrade-serving-version-rebuttal-1-B.md`.

- B on N1: a nightly backup records the version at backup time, and a later deploy makes it differ from the pre-upgrade version. Outcome: accepted. That ground is dropped from H0. H0 rests on no reader and the documented Git and D1 rollback.
- B on N10: the CLI prints the redacted message, not the fleet code (`halt.ts:27-30`, `run-upgrade.ts:1538-1544`). Outcome: accepted, moot under H0.
- B on N12: absence alone would pass if `recovery` vanished. Keep the bookmark and export proof (`upgrade.test.ts:775-785`) and verify the removed lookup by diff. Outcome: accepted, replaces N12.
- B on A's leaning: H0 contradicts the Destination as written (`CHART.md:5`). B prefers H0 once the Destination changes. Outcome: the Destination is rewritten under A's pick.
