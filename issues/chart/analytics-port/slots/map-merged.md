# Map merged, analytics-port (A, B, C), 2026-11-22

Sources: map-A.md, map-B.md, map-C.md. Tags name the seats that wrote the line. SK = `.claude/skills/arch-create-analytics-config`. R0 = Buffalo `f772a0b07`, R1 = Buffalo `12d61837f`.

## Baseline

- Reference range R0..R1: 182 files, 54 outside fixtures (A, B, C). No later Buffalo commit touches SK or `google-api` (A, B, C).
- Installed base: A read release `bb3eedcf17` = main `d5f0d61912`; C read `.claude/installed-release` `33ddfafc53` = main `1533d719d7`. The drifted set is the same 16 files under both (A checked both). B: R0 equals framework `1533d719d7` for 178 of 182 paths; the 3 blueprints and `context-loading-coverage.md` carry Buffalo-local edits, so those take range hunks only (B, C).
- Framework drift touching the range: open-event-items and GA4 click bindings (6d2f1f9286 .. 593e3dd820), consent ad signals (9d7cd87357, a3d593530a), catalog columns (e52c065536), deferred `gtm.js` (73812b9217, 4de1eab908), secret-env routing (470cad4dae) (A, B, C).

## Port mechanics

- Whole copy (no framework drift): all new files, all 9 deletions, all 128 fixtures, the five SK scripts, `run-execute-branch-live.ts`, the two SK tests, `analytics-preflight-election.test.ts`, and the unchanged-by-framework docs (A, B, C).
- Hunk merge, clean in a trial 3-way merge: 14 files (B trial; C agrees 12 of the non-generated files merge clean).
- Real conflicts, two, both with a fixed resolution (B, C): `SK/SKILL.md` catalog table (keep e52c065536's columns, drop the three removed rows, take Buffalo's reworded purpose text); `hooks/tests/context-loading-coverage.md` is generated, rerun `scan-context-loading.ts`, never hand-merge (`hooks:verify-libraries` byte-compares it).
- `zod` is imported by `apply-gtm-api.ts` (`z.json()`, zod 4) but declared in neither repo's `package.json`; it resolves only transitively (B; A confirmed no `"zod"` in framework `package.json`). Port declares it.
- `SK/test/{apply-gtm-api,declined-import,click-selector}.test.ts` run in no `package.json` script; only `test:open-event-items` and `test:consent-jurisdiction` name SK tests (B, C; A confirmed). Port wires them into verify.
- `.env.example` must list the three keys: `validators:verify-secret-env-index` fails when a `resolveSecret("...")` literal is missing from it (C).
- Seed pass counts (353, 5503) will not match main; criteria use exit codes (B).
- Dependencies present: `_shared/libraries/secret-env` API intact (A, B, C).

## Scope

- Whole range (A, B, C). Existing tests bind the prose to the code: `analytics-preflight-election.test.ts`, `analytics-config-contracts.test.ts`, `validate-handoff-schema.test.ts`, `hooks:verify-libraries`; a code-only port halts walks at the import gate because `verify-gtm-import.js` `measurementFindings` rejects `gaawc` and `eventParameters` that the unported `goal-to-gtm.md` still teaches (B, C).
- Framework-only code stays compatible without change: `open-event-items.ts` reads only `customEvent` triggers and `analytics-config.yaml`; its fixtures hold no `gaawc` (B, C).
- Hunk merges keep framework deletions: whole-copying `goal-event-mapping.md` or `analytics-tracking.md` restores prose 6d2f1f9286 deleted (B).

## Live Done-when

- Converge rule `runApply`: live version ours (`SIGNATURE` and empty `contentDiff`) -> `readback-only`, no `:publish` (A, B, C).
- Buffalo's container GTM-WM22RG2N holds version 10 from R1 (`outputs.json` `run: built`, published 10, `matched: true`) (B). The framework's unchanged serializer builds the same file, so a framework run there is `readback-only` and publishes nothing (A, B, C).
- `verify-analytics-apply.js` never reads `run`; console still prints "published version 10" on readback-only (B).
- A non-Buffalo container needs its own deliverable dir (`analytics-apply-branch.json`, `gtm-container-import.json`, `gtm-desired-state.json`), which only a real walk produces (B).
- The script writes `outputs.json` and `api-log.md` into the deliverable dir, so the live run uses a copy (B).
- Runner: a leaf seat, `check-google-access.ts` then `apply-gtm-api.ts`, no model call (A, B, C).
- 6a: a readback-only run changes nothing; a build on Buffalo's container changes what the live site loads (B, C).

## Open items

- Stale `outputs.json` after a halt passes `verify-analytics-apply.js` (A recorded, B and C inside outcome). Fix that removes the state: delete it at run start (B, C).
- Hit check: readback matched v7 while the lead could not fire; `verify-offer-tracking.ts` already captures `/g/collect` with hits blocked (A, B, C).
- Retried POST: B says converge plus the pre-publish content check covers it; C wants retries limited to pre-execution rejections.
- Stale text: `verification-gates.json` apply-output description, "GA4 Configuration tag" in `analytics-config-contracts.test.ts`, `spa-tracking.md` telling the operator to remove the destination tag's trigger, `Analytics.astro` comment, console "published" line on readback-only (A, B, C; C keeps `property_name` as a v2 contract field).
- Separate destinations, recorded only: second config tag on offer/declined paths, `form_name` custom dimension, #745, `gsc-api` (lock) (A, B, C). By design: `form_location`, election bound to apply.
- `dest_ga` console import unmeasured (A, B, C; B lists it as an operator need N5).
- `run-execute-branch-live.ts` recordings (two paid sessions, 2026-10-17) have model-facing inputs the port changes; no script replays them (B; A confirmed no reference outside the file).
- Deferred `gtm.js` with the `domReady` lead trigger: expected to work, unmeasured (C, low confidence).

## Forks

- K8-1 Port unit. Whole range in one leaf, plus `zod`, test wiring, generated coverage file (A, B, C). Code-only fails the gates (B, C).
- K8-2 Live clause. (a) Operator-named real container where the run is `built` or `published-existing`; `readback-only` does not pass (A, C). (b) Buffalo readback-only plus blob identity with R1 (B). (c) Force a rebuild on Buffalo (none recommend; needs a flag the reference lacks, touches 6a).
- K8-3 Hit check. Record only (A, C). Own follow-on leaf, not holding the port (B).
- K8-4 Stale `outputs.json` and stale text. Follow-on leaf (B). In the port leaf (C). Record only (A).
- K8-5 POST retry. Record only (A, B). Limit retries (C).
- K8-6 Runner recordings. Keep as the reference did (A by default). Delete runner and recordings, move the `DESIRED_STATE_MISMATCH` guard into the script (B, low confidence). Re-record, 2 paid sessions (B option).
- Split. L1 port, L2 live proof blocked by L1 and N1 (A, B, C); L3 per-run outputs (B, C in L1); L4 hit check (B, C optional).

## Pitfalls

- Merge drops framework drift: whole copy only where `git diff <base>..HEAD -- <path>` is empty, else 3-way merge; framework tests in verify (A, B, C).
- Publish over client hand edits: note-scoped replace, `RESOURCE_NAME_CONFLICT`, `DUPLICATE_GOOGLE_TAG`, `UNPUBLISHED_VERSION_AHEAD` (A, B, C).
- Keys printed: `redact`, registered access token, names-only output (A, B, C).
- Fixture regenerated: copy, never regenerate; a failing self-test is investigated (A, B, C).
- Open leaves on the same files, rebase only: `runner-names-unbound-route`, `record-amend-skill`, `handoff-inputs-checked`, `csp-finds-fonts-and-outputs`, `walk-gates-carry-phase`, `inline-markdown-refuses-blocks` (B, C).

## Needs

- N1 refinements: the refresh token comes from an OAuth app set to Internal or In production (Testing tokens expire after 7 days) (C); the account holds Publish on the container and Editor on the GA4 property (C); the container must be one where the run publishes, with that client's deliverable dir (A, B); whether a build on Buffalo's container is allowed if its live version drifted (B N4).
- `dest_ga` console import: B proposes an operator step (N5); A and C record it as unproven.

## Points where slots differ

K8-2 (B vs A, C), K8-3 (B vs A, C), K8-4 (three positions), K8-5 (C vs A, B), K8-6 (B only).
