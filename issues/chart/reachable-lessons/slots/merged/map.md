# Merged map: reachable-lessons

Batch `map`, skipped relabelling (one consultant return). Seat B, address t66w, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-13T07-41-57-777Z_cfa9ea20-143a-49ab-9c34-501b9fb48488.jsonl, collected 2026-12-13T07:51Z. Points tagged by seat letter, A's own note included.

## #1062: orphaned test.each bodies

Points
- M1 [A, B] Cause: `biome.json:6-11` runs only `recommended`. `suspicious/noUnusedExpressions` is opt-in. `bun run lint` already runs in `framework:verify:cheap` (`package.json:13,184`), the repo's `checks.cheap`, and lint errors already fail that stage. The check runs everywhere and does not look.
- M2 [A, B] The 16 orphans from the deploy-trim-area leaf are gone. Zero rule hits today. Nothing to refix.
- M3 [A, B] Option: `noUnusedExpressions` at `"error"`. B's probe: it reports all 16 historical orphans in `7be24fe431^`, including the typed callback in `wrangler-replay.test.ts:103`. Cost: later discarded-value statements such as `cond && fn();` must be rewritten.
- M4 [A] Scope of M3: the whole lint scope. A's probe: rule at error over the whole scope, exit 0 (zero production hits too).
- M5 [B] Scope of M3: test files only, through an override.
- M6 [B] Option: `complexity/noCommaOperator` at error. It rejects the working helper at `validate-video-intake.test.ts:178` and misses a lone discarded callback.
- M7 [A] Option: a grit plugin matching a parenthesized title-plus-function statement.
- M8 [A, B] Option: a new census mode or test check. Both reject it.
- M9 [B] Coverage: Biome includes only `.ts`. 13 tracked `.test.js`/`.test.mjs` files sit outside lint, and `.claude/skills/dev-build-astro/test/site-url-env.test.mjs` uses `test.each`.
- M10 [A] Fact checked against M9, 2026-12-13, biome 2.5.13, temporary `biome.json` edit restored and diff-checked: adding `.claude/**/*.test.js` gives 25 `parse` errors in `design-bootstrap-image-slots/test/*.test.js` and `dev-build-astro/test/scan-helpers-*.test.js`. Adding only `.claude/**/*.test.mjs` with the rule at error: 1972 files, exit 0. B's "all 13 passed" does not hold for `.js`. No `.test.js` file uses `test.each`.
- M11 [B] A blanket `*.spec.ts` selector would reach `U/scripts/freeze-check.spec.ts`. A's reading: every `.ts` under `.claude/skills` and `.claude/hooks` is already included, so no `.ts` selector changes.
- M12 [B] Intake correction: the intake's untyped example fails hook typecheck (TS2695, TS7006). Typed callbacks pass, and skill tests are outside typecheck. Typecheck is not the catch.
- M13 [A, B] Pitfall: `lint-error-level.test.ts` requires warnings alone to stay green. Removed by raising one rule, never making warnings fatal. That test copies `biome.json`, so the change flows in with no edit.
- M14 [A] Question: once the check lands, does the leaf remove the 2026-12-06 line from `learnings/LESSONS.md`, or the next `/learn-issues` sort?
- M15 [B] Off route: whole-row loss, duplicate describes and interleaving are other mechanisms. No current instance found.

A's leaning: M3 over the whole lint scope (M4), plus `.claude/**/*.test.mjs` in includes (M10). The leaf removes the lesson line (M14).

## #1063: upgrade recovery point version id

Points
- M16 [A, B] Cause: `run-upgrade.ts:732-738` narrows rows to id and time and returns the deployment `id`. `run-upgrade.ts:754` writes it as `active_worker_version`. `cf-rest.ts:261-277` already returns `versions` when present.
- M17 [A, B] Other copies: fleet backup is correct (`deployed-commit.ts:28-36`, `backup-site.ts:187`). Launch (`launch-core.ts:911-938`) and join (`deploy-core.ts:2330-2352`) need and label deployment ids correctly. Only the upgrade copy is wrong.
- M18 [A, B] No code reads the upgrade record's `recovery.active_worker_version`. It is evidence for an operator rollback. Rollback runs through Git and the D1 bookmark. Old records stay wrong.
- M19 [A, B] Option: reuse the fleet's `newestDeployment` and `servingVersionId`. One definition. `run-upgrade.ts` already imports from `admin-emdash-fleet/scripts/libraries/backup-store`.
- M20 [B] Cost of M19: fleet input is validated (`cf-builds.ts:47-79`, required `versions`), upgrade input has optional `versions`. Fleet errors carry `DEPLOYED_COMMIT_UNVERIFIED`. Changing the fleet selection can alter backup provenance.
- M21 [B] Option: share only the selection, keep each boundary's validation and error policy.
- M22 [A] Option: move the rule into `cf-rest.ts` for both callers.
- M23 [A] Option: fix the local copy only. Two definitions stay.
- M24 [B] Pitfall: lexical and parsed timestamps disagree across offsets. Today's upgrade compares strings. The fleet compares parsed times.
- M25 [A, B] Timing option: read and check the serving version before the freeze (B: after resume and canary checks). Cost: a deploy between the read and the snapshot makes the record stale.
- M26 [A] Timing option: halt at the recovery point. Leaves the site frozen. Signpost 4a rejected that route.
- M27 [B] Timing option: record null as explicit absence. [A] Not a version id, brings the defect class back.
- M28 [B] Today a throw at the recovery point lands after the freeze and the D1 upload, and the catch records a halt without closing the gate (`run-upgrade.ts:1399-1403,1445-1456`).
- M29 [B] Proof: the upgrade test fake supplies no `versions`. Its recovery check inspects the bookmark only. Extend that existing path with distinct ids and an older decoy. Net test-line growth falls under the census area rule.
- M30 [A, B] `upgrade-record.schema.json:38` types `recovery` as any object.
- M31 [A] Proof before handoff: a free `listDeployments` read on a real Worker with the leaf's identity, observing `versions[].version_id` and `percentage`.

A's leaning: one definition (M19 or M21, decided in its fork), read before the freeze (M25), proven through the existing upgrade test with distinct ids (M29).

## Not carried

- M5 [B]: ground, concrete cost. An override block adds config while M4 shows zero hits over the whole scope.
- M6 [B]: ground, repo fact. Breaks `validate-video-intake.test.ts:178` and misses a lone callback.
- M7 [A]: ground, extra moving part where an existing rule catches it.
- M8 [A, B]: ground, signposts 2a and 3a.
- `.test.js` includes from M9 [B]: ground, repo fact M10 (parse errors, no `test.each` there).
- M11 [B]: ground, repo fact. Every `.ts` path it names is already included.
- M15 [B]: ground, no observed defect to file.
- M23 [A]: ground, one definition of a copied rule (SKILL Drain).
- M26 [A]: ground, signpost 4a.
- M27 [B, A]: ground, brings back a non-version value in the field.
- Typing `recovery` in the schema (M30) [A]: ground, no code reader. Adds schema with no consumer.

## Open questions

- Where the serving-version rule lives: M19, M21 or M22.
- Whether M25's stale-snapshot window needs a re-read at the recovery point.
- Which Worker and identity prove `listDeployments` (M31).

## Positions differ

- Rule scope: whole lint scope (A) against tests only (B).
- `.js` coverage: B says all pass, A's probe says 25 parse errors.

## Rebuttal: map-rebuttal, 2026-12-13

Skipped relabelling (one consultant return). Seat B, address t66w, same session as above, collected 2026-12-13T07:54Z. Return: `slots/map-rebuttal-B.md`.

- B on M1: lint already reports `complexity/noCommaOperator` as a warning, and `--diagnostic-level=error` hides it. MJS is outside lint today. Outcome: accepted as a fact correction. It does not change M3 or M4.
- B on M12: typing the callback removes TS7006, not TS2695. Typecheck misses skill tests because `tsconfig.skills.json:17-22` excludes them. Outcome: accepted as a fact correction.
- B defends against A's M14 leaning: `learnings/LESSONS.md:4` also covers duplicate describes, whole-invocation removal and per-file count checks, which M3 cannot see. Outcome: verified (A read `LESSONS.md:4` and the history file's Learning). The leaf leaves the lesson line, and the next `/learn-issues` sort narrows it. A's M14 leaning is dropped.
- B on M31: a live Worker read shows API shape, not the persisted upgrade value. The recorded 2026-10-02 live response already shows both ids (`learnings/history/2026-10-02-worker-deployment-version-identities.md:7`, `backup-site.test.ts:257-268`). The missing proof is the saved value in `upgrade.test.ts`. Outcome: carried with A's check. No real deploy registry exists on disk (only `deploy-accounts.example.yaml`), and reading `.env` is refused. So no live read with the upgrade's own identity is possible this session. The contract is cut to what is offline-proven: the saved value from a fixture response with distinct ids. The 2026-10-02 observation is cited as shape evidence, not as a proof. Named at the handoff review.
- B on M25-M28: a second read detects drift but needs a mismatch policy, and a refusal there recreates the post-freeze halt. Decide what the record attests before adding a second read. Outcome: carried into the timing fork.
- B on M9/M10: withdraws "all JS passes in the checkout". MJS is the only non-TS registration. Outcome: settles in favour of M10.
