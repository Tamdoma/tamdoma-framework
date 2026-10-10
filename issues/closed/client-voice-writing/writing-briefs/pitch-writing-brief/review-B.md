# Review B: pitch-writing-brief

Date: 2026-10-08. Phase: check.review. Verdict: **fix**.

Base: `b2a54c47402d645c0d639b1ea7a152385af49ea2`.
Reviewed head: `d22745ed338b17e7dc747e7b774faa5b4fdec019`.

Read brief, design, complete plan including IN1-IN4, implementation report, reference index, skills/hooks area entry points, affected skill and blueprint documentation, input-manifest path-class documentation, capture driver, replay tests, committed recordings and live proof artifacts. Debate is disabled, so positions-B/rebuttal-B do not exist. No peer review was read. Worktree was clean before and after verification. No AREA.md changes exist in the reviewed diff.

## Fixes

### F1: The real child context fails criterion 1, while the checker hides the failure

Location: `.claude/hooks/tests/client-voice-spine.test.ts:195-205,338-339`.

Real source: the committed accept recording's `transcript-child.jsonl:5`, a real child `skill_listing` attachment. The landing skill description delivered to the pitch child includes:

```text
- write-draft-landing-copy: Writes conversion-focused landing page copy using Joanna Wiebe's Copyhackers methodology.
Applies Voice of Customer (VOC) research, the Rule of One, PAS formula, and the 7 Sweeps
editing process to create copy that converts ad traffic into leads.
```

Consequence today: the pitch child still receives `Rule of One` and `PAS`. `pitchDispatchContext` removes every other skill's listing entry before scanning, so the blocking test passes despite that real exposure. This contradicts brief criterion 1 (the context of a real dispatch contains none of the retired names) and plan D10 (the child transcript contains neither the filename nor any retired name). The implementation report's L2 acknowledges exposure but cannot change those outcomes. The cause being owned by a sibling does not make this criterion pass.

Verification: decoded the real attachment and printed the landing entry. Scanning the complete recorded transcript found both names. The focused replay test nevertheless passed. This is representative recorded output, not a handcrafted failure.

Repair: check the whole delivered context, remove the retired material from what the real pitch child receives, and replace the recording through a real capture. Keep changes within this leaf's authority. If satisfying the outcome requires a sibling change or plan/design decision, hand that part to A rather than weakening the checker. Do not hand-edit recordings. Additional live capacity is an operator action below.

### F2: The documented recapture command is a shell pipeline

Location: `.claude/hooks/tests/fixtures/client-voice-spine/recordings/README.md:34`.

Real source: an operator following the README's “Run from a clean committed worktree” instruction and pasting:

```sh
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts --case accept|missing-prospect-noun|all
```

Consequence today: Bash launches an accept capture piped into commands named `missing-prospect-noun` and `all`. It does not select all cases and exits 127 on a normal machine. This breaks the recapture command required by D8/D12 and the recording maintenance contract.

Verification: ran the exact shell text with only `bun` replaced by a no-op shell function to avoid model use. Bash reported `missing-prospect-noun: command not found` and `all: command not found`, exit 127. No capture ran.

Repair: document an executable command such as `--case all`, then explain the individual supported values separately. This is a docs fix and needs no model run.

## Operator actions

### O1: Extend the scratch-consumer grant for the real recapture required by F1

Owner: operator. Action: approve at least one additional consumer in this leaf's `readiness.yaml` grant, increasing `grants[0].fixtures[0].count` from 6 to at least 7, with the same models, identity, scratch marker, cleanup and other bounds. The implementing seat can then run the repaired accept capture once after its code fix using the operator's existing Claude Code login.

Evidence: the implementation report lists six created consumers, 6 of 6, and readiness.yaml limits the grant to six. No additional model call was attempted in review because it would exceed that explicit bound. The observed blocker is exhausted authorized capacity, not a CLI authentication error. This action gates criterion 1. Repair all doable Fixes before the required operator-action stop. Do not treat this as a code Fix handed to A.

## Verification and criteria

- Criterion 1: fails as F1. The pitch-specific library binding and quickref binding are removed, but the complete live child context is not free of retired names.
- Criterion 2: resolver tests cover outline and pitch-copy shared-business resolution and pitch-copy missing-key rejection. P2's saved transcript reports `MISSING_VOICE_SOURCE`, refuses the prospect as a substitute, and result.json records no files written.
- Criterion 3: frontmatter and prompts consistently identify the agency folder. Saved P1 tool calls read the agency voice and records, and its outline speaks as Northgate to the prospect. The accepted copy uses the same speaker and source ownership. The reported two-case model judgment is consistent with the saved clean and planted drafts. The removed free-text key is absent from the changed pitch contracts.
- Criterion 4: the real accept artifact names Northgate/Ellis with agency record paths and prospect entries with manifest IDs. The missing-noun recording halts for Dr. Marcus Feld with no copy output. The ownership checker covers the planned owner/path distinction.
- Criterion 5: recordings, runtime receipts and replay exist. The real child tier assertion passes at sonnet-5-5/high. Other owners remain explicitly todo rather than passed. This pitch stage is blocking.

Review rerun: installed using the printed setup under `flock`, then ran `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/handoff-resolver.test.ts`. Exit 0: **111 pass, 12 todo, 0 fail**, 490 assertions. Rerun reason: verify the changed acceptance checker and handoff tests while investigating F1. The result confirms the current checker misses the recorded criterion violation.

Reused implementation evidence for unchanged gates: typecheck exit 0, parity 23 pass, contracts exit 0, test_changed exit 0, selftest 2514 pass/14 todo/0 fail, and the post-path-class handoff/schema run 404 pass. Later commits change README/learnings only. No missing evidence or concern warranted repeating those full gates. The docs now describe agency ownership and manifest-only prospect sources consistently. F2 is the affected documentation defect.

Lesson review: the saved contaminated child transcript supports the lesson's test-read mechanism, and the final driver removes the spine test/fixtures. The clean final recording was recaptured after that change. No additional reusable Nit is held.

## Test-Change trailers

Checked against `/home/ivan/Work/infra/akrogon/src/test-files.ts`. The path rule covers tests, fixture scripts, fixture README and generated coverage markdown.

| Commit | Trailer path | Cited source and judgment |
|---|---|---|
| d593f7cb9 | `.claude/hooks/tests/context-loading-coverage.md` | D3 library removal. Regenerated row matches the new manifest. Valid. |
| c39558cfa | `.claude/hooks/tests/handoff-resolver.test.ts` | Added PCC-PITCH-002 cases, no old expectation changed. Valid. |
| 04f05dcdb | `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts` | Real output-directory and dirty-tree capture failures. Driver changes address those sources. Valid. |
| ca343f262 | `.claude/hooks/tests/client-voice-spine.test.ts` | Real landing listing exposure cited, but excluding it contradicts criterion 1. Invalid expectation change, covered by F1. |
| ca343f262 | `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts` | Real child read the replay test. Saved contaminated tool calls support removal from the consumer. Valid. |
| 66e074271 | `.claude/hooks/tests/fixtures/client-voice-spine/recordings/README.md` | Capture description follows the final driver. No assertion changed. Trailer valid, executable command defective as F2. |

All other commits in base..HEAD contain no Test-Change trailers. New test/recording files do not change old expectations. No review commits or code repairs were made.

## check.repair: 2026-10-08

Read both reviews for reviewed head `d22745ed338b17e7dc747e7b774faa5b4fdec019`. A has no Fixes. This pass repaired F2 and hands F1 to A. O1 remains open. Neither the plan nor the design was changed.

### Repaired

F2: commit `81440b7221ca7aef5bc29dc9cfd349cb86dd87f5` changes the README command to:

```sh
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts --case all
```

Single-case values are explained separately. Before: the documented command exited 127 with `missing-prospect-noun: command not found` and `all: command not found`. After: the revised command, run with only `bun` replaced by a no-op argument-printing shell function, exited 0 and passed `--case all` to one invocation. No model call ran. The commit ends with a Test-Change trailer citing F2's actual shell failure. No old test assertion changed.

### Handed to A

- F1: removing retired material from the actual delivered context and replacing the contaminated recording requires a live run and coordination with the sibling-owned landing description. The skill assigns required live runs to A. Hand over the whole Fix so the checker, delivered context and fresh recording are repaired together. Restore whole-context verification rather than accepting the scoped scan. No partial test change was committed that would leave this branch deliberately red.

### Open operator action

O1 remains: the readiness grant still caps consumers at six and the implementation report accounts for all six. No seventh consumer was created and no model-use authorization was inferred from this repair prompt. A must resolve the grant action before the required recapture, and apply the operator-action stop after its doable repairs if O1 remains open. O1 is not a Fix handed to A.

### Proofs and checks

All five configured checks ran on repair head `81440b7221ca7aef5bc29dc9cfd349cb86dd87f5`, using their printed commands, each with its locked frozen-install step. `AKROGON_BASE` was the recorded base. No merge_checks ran.

| Check/proof | Result |
|---|---|
| parity | Exit 0, 23 pass |
| contracts | Exit 0, contracts ok, same existing malformed outputs_written warnings |
| test | Exit 0, parity and contracts pass |
| test_changed | Exit 0, parity and contracts pass |
| selftest | Exit 0, 2514 pass, 14 todo, 0 fail, 176 files, 100.89 seconds |
| `bun run hooks:typecheck` | Exit 0 |
| `bun run hooks:verify-libraries` | Exit 0, 95 skills classified, no generated diff |
| `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/handoff-resolver.test.ts -t pitch` | Exit 0, 13 pass, 110 filtered, 0 fail |
| Exact pitch-surface `brand_voice` grep from plan | No matches, exit 1 |
| README shell invocation after repair, capture stubbed | Exit 0, one invocation with `--case all` |

Logs ran under `$TMPDIR/pitch-check-repair-3a278ck8/` and are saved for the next seat in `implementation/check-repair-B/`. `results.json` records each exact command, saved log path, wall time and terminal status. The temporary log directory was removed after saving the evidence.

Criterion 1 still fails: a direct inspection of the whole accept recording still finds Rule of One and PAS. Current passing tests do not resolve F1. Criterion 2 handoff proof passed again, and unchanged P2 transcript/result still prove the no-voice setup halt with no writes. Criterion 3's unchanged P1 agency-voice output and two-case judgment remain the live evidence, and the removed-input grep passes. Criterion 4's owned accept entries and missing-prospect-noun halt pass replay again. Criterion 5's real child tier and blocking replay pass, and the full selftest is green. Live proofs were reused because this repair changed only the README command.

Grant absence read-back: `.temp/client-voice/pitch-writing-brief/` does not exist and the local trust store contains zero project keys under that path. No fixtures or resources were created in this pass. `git diff --check` passes and the worktree is clean. No additional Nit is held or reusable lesson added. Requested destination: check.fix, because F1 is handed to A while O1 stays open.

## Re-check: 2026-10-09

Verdict: **ready**. F1, F2 and O1 are resolved. No new blocking finding or Nit is held.

Prior reviewed head: `d22745ed338b17e7dc747e7b774faa5b4fdec019`. B's repair head: `81440b7221ca7aef5bc29dc9cfd349cb86dd87f5`. A rebased onto `b89a1559d6ee6b0c34d8561d5ec2932a230d7244`; the corresponding pre-F1-repair head is `bce4172d54fff3804ca67229f9198e0bcf4653f4`. Reviewed head: `93eed324df4da6e3f5f139f7ae62386db791193f`.

Scope: the F2 fix, rebased conflict resolutions affecting this leaf, and `bce4172d5..93eed324d` (whole-transcript checker and real accept recapture). The merged spine keeps main's research, satellite and landing cases, adds pitch cases, and removes only the pitch-lane todo. Coverage rows preserve both writers as no_libraries. Main's checksum deletion is retained. Pitch SKILL.md, quickref, subroutine and blueprint text is unchanged from the previous review, so earlier P1/P2 evidence still applies. No AREA.md changed in the repair. No documented behavior changed beyond restoring the documented whole-context acceptance check; the corrected README recapture command remains executable.

### Findings confirmed

- **F1 resolved:** `ee4496fc2` deletes the listing filter and its incorrect checker expectation. The acceptance check now passes the complete recorded child transcript to retiredNameHits. A recorded fail-before result on the old recording found PAS and Rule of One. `93eed324d` replaces accept with one real capture at `ee4496fc24e871d7c0912ec0ed4f1795a209a995`. The new transcript's landing listing uses the cleaned description. The whole-transcript check passes. The real child tier and dispatch assertions pass, and reviewed child tool calls contain no spine-test or recording read.
- **F2 resolved:** the rebased commit `bce4172d5` retains `--case all` as one executable command and explains individual case values separately.
- **O1 resolved:** readiness.yaml now authorizes seven consumers. The report accounts for the seventh accept consumer and confirms the preceding `/usr/bin/time` failure created no consumer. Review read-back confirms scratch absence and zero trust entries under the grant path. No review model calls or fixtures were created.

The new accept copy speaks as Northgate to Hollow Brook, uses the agency voice, cites separate agency/prospect records, and retains section copy, narration and markdownFields. Its owner/path replay passes. The old missing-prospect-noun recording remains valid evidence of the named-source halt. Its historical landing listing predates the repair and is not introduced by it. Criterion 1's clean real-dispatch proof is the fresh accept recording, as specified by the plan; the unchanged negative recording is not a new blocking finding.

### Verification

Ran the printed locked frozen-install setup, then `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/handoff-resolver.test.ts`: exit 0, **133 pass, 5 todo, 0 fail**, 665 assertions, 2.70 seconds. Rerun reason: checker code, recording and spine conflict resolution changed. The five todo entries belong to unmerged owners, not pitch. `git diff --check` passes and the worktree is clean.

Reused A's checks on this exact head: parity, contracts, test, test_changed and selftest all exit 0; selftest has 2810 pass, 10 todo, 0 fail. Typecheck and library scan pass. No further full-suite rerun is warranted after the focused proof passes. No merge_checks ran in review.

### Test-Change trailers on the rebased target range

Target: `b89a1559d6ee6b0c34d8561d5ec2932a230d7244`. Path-rule/source judgments from the original review remain applicable to equivalent rebased commits.

| Commit | Trailer path | Source and judgment |
|---|---|---|
| c19e7a7c6 | `.claude/hooks/tests/context-loading-coverage.md` | D3 binding removal, regenerated classification. Valid. |
| a5e699806 | `.claude/hooks/tests/handoff-resolver.test.ts` | Added pitch shared-business and missing-key cases without changing existing expectations. Valid. |
| 878754680 | `.claude/hooks/tests/client-voice-spine.test.ts` | Criterion 5, real pitch cases replace main's pitch todo. Existing owner cases retained. Valid new rebase trailer. |
| fc69c9b40 | `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts` | Real output-directory and dirty-tree capture failures. Valid. |
| 877cb9ed7 | `.claude/hooks/tests/client-voice-spine.test.ts` | Other-skill listing exclusion cited real exposure but contradicted criterion 1. Historical defect now removed by ee4496fc2. |
| 877cb9ed7 | `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts` | Recorded child read the replay test. Valid consumer cleanup change. |
| a8042e542 | `.claude/hooks/tests/fixtures/client-voice-spine/recordings/README.md` | Description follows the final capture driver, no expectation changed. Valid. |
| bce4172d5 | `.claude/hooks/tests/fixtures/client-voice-spine/recordings/README.md` | F2's observed shell pipeline failure, executable command repair. Valid. |
| ee4496fc2 | `.claude/hooks/tests/client-voice-spine.test.ts` | F1's real contaminated accept transcript and criterion 1 justify deleting the filter and incorrect test. Whole-context assertion catches the actual defect. Valid. |
| 93eed324d | `.claude/hooks/tests/fixtures/client-voice-spine/recordings/stage-4-pitch/accept` | One real recapture at ee4496fc2 replaces the recording that violated criterion 1. Metadata, receipts and transcript support the cited source. Valid. |

Other commits on the target range have no Test-Change trailers. No reusable Nit remains, so no learning file is added. Requested destination: merge.
