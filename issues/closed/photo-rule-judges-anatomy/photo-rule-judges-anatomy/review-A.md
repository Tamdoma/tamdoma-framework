# Review A: photo-rule-judges-anatomy (check.review)

- Base: 2ad6ddbc5eacc738c0a81ca3f639d03f1a50fb11
- Reviewed head: 1b9f62b2b12158e1c2a7907bb60bbeaae43ddef7 (tree fd69b8fb48)
- Verdict: **fix**

## Verification evidence

- `akrogon verify` green on this tree (receipt b713aa10, first run on a6cc40822d, same tree). No code changed since then, so no check was rerun.
- Criterion proofs on a6cc40822d (same tree): c1-rule-final, c1-check-final, c2-carry-verdicts-final, c2-fixtures-final, c3-replay-spine-final, c3-replay-proof-final, all exit 0 (logs under `implementation/`). c1-break exit 1 with the expected FAIL line.
- Rule text matches design 1a word for word, including "within the site's subject" and "physically possible condition" (X8, C 3.2). The drift check passing on head confirms both docs hold it verbatim at 1.1.0.
- The remaining `rule_version: '1.0.0'` literals (`all-kind-review.test.ts:318/364/378`, `photo-carry.test.ts:272/382`, `run-fixtures.ts:7178`, plus the deliberate 1.0.0 cases) are the ones plan D5 keeps and explains.
- Design exclusions hold: `photoKeyInputs`, `buildPhotoCarry`, `REVIEW_RECORD_SCHEMA_VERSION` and `photo-generate.ts` are unchanged. No new field, record or check on `shows`.
- Paid sessions: two (photo-carry 4bdcbbfc, nav-wrap 3ecc46fd). Plan budget was one per case. The first nav-wrap attempt stopped at `dirty-worktree` before any session. Matches the report.
- Criterion 4 (model-choice reading, plan Criterion 4): both transcripts carry the 1.1.0 clause and `version \`1.1.0\``. In photo-carry the reviewer opened both judged photos' bytes (`Read` on `beach-runner.webp` and `pipe-wrench.webp`). It recorded entry 1 as a fail ("a stick-figure runner on a sunny beach", with a `failure`) and entry 2 as a pass ("a red-handled tool fitted onto a grey pipe joint"). Neither photo has malformed anatomy, so the catch rate stays unproven, as the brief says. No recorded evidence contradicts the choices.
- No `AREA.md` is in the diff. No doc names `check-photo-relevance-rule.ts`. The changed behavior is documented in the two rule docs, which the diff updates.

## Fixes

### F1: the four recording READMEs state facts the new evidence contradicts

- Source: this leaf's own commits. The driver re-recorded photo-carry and nav-wrap (36f21cddd2, fdd92fdb10) and A re-bound stub and distinct-15 (a6cc40822d). The driver replaces every recording file except `README.md`, and no commit edited the READMEs.
- Consequence today:
  - All four READMEs say "This recording carries the current rubric's id, c3b6e4e18895dad26b9838b61fb03c225b0f9c43" (`photo-carry/recording/README.md:55`, `nav-wrap/recording/README.md:47`, `stub/recording/README.md:83`, `distinct-15/recording/README.md:83`). Every `evidence.json` now holds `0b816ac92941c206267c116f57a41d81f950f026`.
  - `nav-wrap/recording/README.md` says it was captured in "label-lines implement, 2026-11-12 UTC" and keeps a "Merge re-derivation (2026-11-13)" note about `re_derived`. The new `evidence.json` is dated 2026-11-25 and has no `re_derived`.
  - `photo-carry/recording/README.md` keeps the "Re-derivation (2026-11-13, label-lines)" note about a `re_derived` binding that the new evidence no longer has.
  - So a maintainer re-deriving or auditing these recordings reads the wrong rubric id and provenance.
- Gap: implement-issue requires updating "any doc the diff makes stale before review". The precedent re-binds updated all four READMEs (c7eed6702e touches each `recording/README.md`).
- Repair: in each README, replace the rubric-id sentence with 0b816ac929. For photo-carry and nav-wrap, state the 2026-11-25 1.1.0 capture and drop or mark the superseded re-derivation notes. For stub and distinct-15, add a re-derivation note naming this leaf. Each README is a `src/test-files.ts` path, so the commit needs a `Test-Change:` trailer per file.

### F2: criterion 3's named proof does not observe the replays, and no proof-command correction is recorded

- Source: the configured checks. `akrogon config` `checks` holds only `cheap`, which runs `bun run framework:verify:cheap`. That script list (package.json) contains none of `photo-carry.test.ts`, `unit-outcome-spine.test.ts` or `check-unit-outcome-proof.test.ts`. Brief criterion 3 says "Proof: the re-recorded fixtures replayed in the destination's checks", and the `cheap` run is green without replaying any recording.
- Consequence today: `implementation/report.md` maps criterion 3 to c3-replay-verify, c3-replay-spine-final and c3-replay-proof-final. Those are correct observations, but they replace the brief's named proof with no record. The plan-issue proof-command rule says a runner command written in a criterion counts as proof, and a replacement must record the old command, the new command, the reason and the equivalence-guard evidence in `implementation/report.md`.
- Gap: verification of criterion 3 against its stated proof (report gap material to verification).
- Repair: record the correction under criterion 3 in `implementation/report.md`.
  - Old: "the destination's checks".
  - New: the three c3 commands.
  - Reason: no configured check runs these tests.
  - Guard: the same recordings replay, and a deliberate break turns them red (plan `red-c3-prior-at-1.0.0` and `red-nav-wrap-break`).
  - The other route, adding a replay to `cheap`, widens the plan and is not required.

## Nits

- N1: the header comment of `check-photo-relevance-rule.ts` (lines 2-6) still describes failures as "missing the rule text or its version" and omits the new example-version refusal. Deferred because it is a comment and the behavior is tested. It becomes a Fix if a caller relies on the comment and misreads a FAIL line.
- N2: the `source_revision` values in the photo-carry and nav-wrap evidence and `re_derived.revision` in stub and distinct-15 name pre-rebase SHAs that will not be on main (report L2). The repo already accepts this: the earlier provenance SHAs 97d9a9ebb5 and ad28941923 are also not on main. It becomes a Fix if any tool resolves these SHAs.
- N3: `examplePhotoVersionFailures` casts `JSON.parse(block)` to `ExampleReview` with no schema. A malformed example block throws a raw `SyntaxError`/`TypeError` instead of a `FAIL rendered-satellite-review:` line. The CLI still exits non-zero, so the drift check still refuses. It becomes a Fix if a malformed block could exit 0.
- N4: the base red "stub case seeds byte-identical pre-launch inputs" (`check-unit-outcome-proof.test.ts`, red on 90087820c2) is filtered out of c3-replay-proof and not filed. It is in no configured check. It becomes a Fix if it turns out to be a proof this leaf depends on, which the name filter shows it is not.

## Operator actions

None.
