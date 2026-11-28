# Implementation report: photo-rule-judges-anatomy

Mode: serial-solo (every wave holds one unit). No workers.

## Base and head

- Planning base 90087820c2, test commit e7efd2e48e.
- Refresh at implement start: no change.
- Refresh before verify: base 90087820c2 -> 2ad6ddbc5e, head 69ecead063 -> a6cc40822d. Main touched none of this leaf's paths. Every criterion proof was rerun on a6cc40822d.
- Final: base 2ad6ddbc5eacc738c0a81ca3f639d03f1a50fb11, head 1b9f62b2b1 (empty trailer commit on a6cc40822d, same tree fd69b8fb48; `akrogon verify` reused receipt b713aa10).

## Commits (rebased SHAs)

1. 3d4496da93 test: criterion tests (planning).
2. 442eda358e test: drift the rule paragraph's version, not the first match (first test exception, `Test-Change:` cites check-c1-rule-1795570320779-768911.log).
3. 3982aecebb feat: rule 1.1.0 text, version in all copies, example version check, photo-carry prior at 1.1.0.
4. 36f21cddd2 test: re-record photo-carry (driver output, per-file `Test-Change:`).
5. fdd92fdb10 test: re-record nav-wrap (driver output, per-file `Test-Change:`).
6. a6cc40822d test: re-bind stub and distinct-15 to the 1.1.0 rubric (D8).
7. 1b9f62b2b1 test: trailer-only commit citing the four files the re-records added (the phase move refused without them).

## Changed files and reasons

- `.claude/skills/_shared/libraries/satellite-review-records.ts`: `PHOTO_RELEVANCE_RULE_VERSION` 1.1.0. One new sentence in `PHOTO_RELEVANCE_RULE_TEXT` on physically possible anatomy and objects (D1).
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`, `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`: verbatim rule copy and version 1.1.0, plus the example JSON `rule_version` (D2).
- `.claude/skills/test-audit-satellite-network/scripts/check-photo-relevance-rule.ts`: `examplePhotoVersionFailures` parses the fenced json block holding `"photos"` and refuses a missing block, no verdicts, or a `rule_version` other than the constant (D3).
- `.../photo-carry/case/sites/site-1/08-review/prior-review.json`: prior verdict at 1.1.0 so entry 0 is still carried (D6).
- `.../rendered-review/photo-carry/recording/**`, `.../nav-wrap/recording/**`: written by `run-unit-outcome-proof.ts`. No hand edit.
- `.../rendered-review/stub/recording/evidence.json`, `.../distinct-15/recording/evidence.json`: `rubric_blob` -> 0b816ac929 and `re_derived` naming this leaf. No recorded output changed (D8). Both cases hold 0 `photos.json` files, every review has an empty `photos` array, and no transcript contains the rule text (checked on head).
- `.claude/skills/test-audit-satellite-network/test/photo-relevance-rule.test.ts`: one wrong expectation corrected (see Test changes).

## Test changes

- Expectation correction (exception 1), commit 442eda358e: "a drifted rule version is refused" replaced the first `1.1.0` per doc, which at 1.1.0 is the frontmatter version. Red output check-c1-rule-1795570320779-768911.log ("Expected: > 0, Received: 0"). It now drifts "version `<rule version>`" and asserts the replacement happened. A disabled paragraph-version check turns it red: check-c1-guard-break-1795570359443-867490.log (exit 1).
- No check, gate or test was removed.

## Proofs

Logs are under `implementation/`. All rows below ran on a6cc40822d unless noted.

| Label | Command | Result |
|---|---|---|
| c1-rule-final | `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/photo-relevance-rule.test.ts` | exit 0 (8 pass) |
| c1-check-final | `bun run test:photo-relevance-rule` | exit 0, `OK rendered-satellite-review`, `OK photo-gate` |
| c1-break (on 3982aecebb pre-rebase 423d42138e) | first example `rule_version` set to 0.0.0, then `bun run test:photo-relevance-rule` | exit 1, `FAIL rendered-satellite-review: ... example photo verdicts must carry rule_version 1.1.0, found 0.0.0, 1.1.0`. Restored, then c1-check-head exit 0 |
| c2-carry-verdicts-final | `bun test --isolate .../photo-carry.test.ts .../photo-verdicts.test.ts` | exit 0 (43 pass) |
| c2-fixtures-final | `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` | exit 0, 42 s |
| c3-replay-verify (on 69ecead063) | `bun test --isolate .../photo-carry.test.ts -t "recording"` | exit 0 (2 pass). Covered again on head by c2-carry-verdicts-final |
| c3-replay-spine-final | `bun test --isolate ./.claude/hooks/tests/unit-outcome-spine.test.ts` | exit 0 |
| c3-replay-proof-final | `bun test --isolate --timeout=60000 ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts -t "unit-outcome proof replay: rendered-review\|pins the current rubric\|nav-wrap recording fails"` | exit 0 (22 pass) |
| cheap (on 423d42138e) | configured `cheap` check | exit 0, 20 s |
| akrogon verify | `akrogon verify` | `verify leaf a6cc40822d...: green`, 23 s |

Before the re-record, c2-carry-verdicts on 423d42138e had one expected red: "photo-carry recording holds the carried verdict, one relevance fail and one broken-photo finding" (check-c2-carry-verdicts-1795570386553-872425.log). It passed after the re-record.

## Paid runs

Grant: readiness `grants[0]`, `by: standing`, 2026-11-23, 3b. No consumer-repo capture, no client photo, no hand-patched recording, no paid API call. The driver takes no session or minute budget, so each run was one session.

| Run | run-check | Started (UTC) | Wall | Session | Source revision | Result |
|---|---|---|---|---|---|---|
| photo-carry | rerecord-photo-carry, run 0e16a600 | 01:34:22 | 2m01s (evidence 119 s) | 4bdcbbfc-4633-4fab-850b-f223d380339b | 423d42138e | PASS |
| nav-wrap (attempt 1) | rerecord-nav-wrap | 01:36:35 | 0.27 s | none | - | exit 1 `dirty-worktree` before any session: the photo-carry recording was not yet committed. No launch |
| nav-wrap | rerecord-nav-wrap-2, run 245a311d | 01:37:05 | 1m18s (evidence 76 s) | 3ecc46fd-f523-4348-8fb7-0d3c72026095 | 2d5aa81536 | PASS |

Model: claude-opus-5-5, effort medium, for both. Cost: the driver records no cost field, and none was observed.

## Criteria to evidence

1. Rule 1.1.0 with the anatomy clause in every copy, and a differing example version refused: c1-rule-final, c1-check-final, c1-break.
2. A 1.0.0 verdict is re-judged, not carried, and `requirePhotoVerdicts` refuses it: c2-carry-verdicts-final ("a prior verdict keyed under rule 1.0.0 is judged again, not carried", "refuses a verdict recorded under rule 1.0.0"), c2-fixtures-final.
3. photo-carry and nav-wrap re-recorded at 1.1.0 from one real run each, replays pass: the paid runs above, c3-replay-verify, c3-replay-spine-final, c3-replay-proof-final. photo-carry: entry 0 carried at 1.1.0, entry 1 fails relevance ("a stick-figure runner on a sunny beach"), entry 2 passes relevance and has the broken-photo finding.
4. Model choice (model-choice reading, plan Criterion 4): no test holds an expected anatomy decision. For the reviewing seat: both transcripts (`photo-carry/recording/agent-aefcb97939071da7f.jsonl`, `nav-wrap/recording/agent-a5360d5990ce16e7c.jsonl`) each carry the clause and `version \`1.1.0\``. photo-carry's `shows`/`failure` are in `.../site-1/08-review/site-review.json`.

### Criterion 3 proof-command correction

The brief named the destination's checks. The configured `cheap` runner does not execute these replays. Slot B ran the three focused replay commands from plan criterion 3 on `1e626952427feb2d95f22e0eb048a214504ea8a6`. All passed. The exact commands, log paths, and deliberate stale-rule failure are recorded under [F2 in the Slot B repair](../review-B.md#f2-criterion-3-proof-command-correction).

## Limitations

- L1: catch rate on real malformed anatomy or objects is unproven. Fixtures are synthetic (N1) and no case holds a malformed photo.
- L2: `source_revision` in both new recordings and `re_derived.revision` in stub and distinct-15 name pre-rebase SHAs (423d42138e, 2d5aa81536, 674f98d508). The rebase moved the commits. The trees for those files are unchanged.
- L3: base red outside the leaf: `check-unit-outcome-proof.test.ts` "stub case seeds byte-identical pre-launch inputs" already fails on 90087820c2. Excluded from c3-replay-proof by name filter. It is not in `checks`, and `akrogon verify` is green.
