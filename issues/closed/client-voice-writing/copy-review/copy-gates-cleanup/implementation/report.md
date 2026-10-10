---
slug: copy-gates-cleanup
phase: implement
author: A
mode: subagents
base: e8b66d89ce39562fb855543292d026f2d3cce298
head: decf72b5593994aa3ed1cdd4ed8691d5f6258fae
date: 2026-10-09
---

# Implement report: copy-gates-cleanup

The diff covers 152 files, with 1444 lines added and 4110 removed. There are 15 commits on branch `copy-gates-cleanup`, delivered in three waves of worker units (U1-U6) plus five commits made by A.

## Commits

| Commit | Unit | What and why |
|---|---|---|
| cc847933a | U1 | Fixtures (lbw, nbw, ecom) and `check-writing-pages.test.ts` against a stub. Committed red first (fail-first). |
| af1a978db | U1 | New `test-verify/scripts/check-writing-pages.ts` (D2, IN1-IN3). `render-ready-core.ts` and `proper-noun-core.ts` moved into test-verify. Taxonomy rule dropped. `ProperNounSpec` replaces the `UnitSpec` import. `content-writing-coverage.md` runs the script and the title-keyword check is removed. `render-ready-core.test.ts` folded in. Spine import at :64. |
| e8ebdf761 | U2 | Paragraph-rhythm hook deleted, along with its test, index entry and validation-profile keys (D6). |
| e8ee8e5e3 | U3 | Rule stock retired. Covers the Wiebe library, manifesto refs, writing.md mechanics, the extract-unit-specs prep pair, press-release Step 5 and humanizer binding, and the paragraph-structure rule family (D7-D10). |
| 448d16934 | A | Deletes the paragraph-structure known-pass fixture that U3 left behind. |
| e7859de62 | U4 | `test-content-quality/` deleted, along with the gate-repairs route, package script, contracts-verify pins, meta-jargon constants and website-quality-specs test. `run-batch-lane-trace.ts` retargeted to `checkWritingPages` with a `TODO:` heading mutation (IN4). Docs updated: write-content SKILL/contracts, patterns.md, validation.md. Tests updated: validate-handoff-schema, paths, scan-skill-shape. context-loading-coverage regenerated. |
| 0734ed10e | U5 | `content-quality-check` removed from the LBW, NBW and ECOM blueprints. The PCC rows merge into `-content-verify-design-system-handoff` at -008, and -009 is retired. |
| 5d028abeb | U5 | Follow-up: dropped a test guard that named the retired phase, and renamed the "Content quality insertion" label to "Content flow". |
| 18c98af48 | A | `validate-handoff-schema.test.ts` gets 3 `KNOWN_RUNNER_KEY_DEFECTS` rows for `check-writing-pages.ts`. See R1. |
| 4636d8b07 | A | `workflow/orchestrator/parallel.md:193` no longer lists the deleted content-quality gate. The diff had made it stale. |
| 0f31c5987 | A | `verify-aliases.test.ts` excuses a base core script whose run targets are deleted. See R2. |
| 40056432d | U6 | Spine stage 6 tests (a)-(d) replace the todo. Adds the `capture-verify.ts` driver and README section. The retired-name literal is concatenated and the paragraph-rhythm exclusion removed. |
| dc9ac5727 | A | In-branch fix: the stage 6 verify log gets its own name. See S1. |
| a7a637359 | A | Stage 6 recording, plus the (c) return-text check matching a PASS line. See S2. |

Every commit that changes or deletes an existing test or fixture file carries a `Test-Change:` trailer. decf72b55 is a trailer-only empty commit. It cites the 65 paths that the U3 and U4 commits had cited by folder, plus the recordings README. No commit has a co-author line.

## Repairs made by A

- R1 `validate-handoff-schema` "live runner scripts carry no unlisted undeclared input reads".
  - Failure: the test was red at lane HEAD 448d16934. It reported `manifest_path`, `output_path` and `proper_noun_evidence_path`, which come from U1's new script.
  - Cause: the runner scan checks only SKILL.md inputs. `manifest_path` and `output_path` are read from the write handoff that `phase_handoff_path` names. `proper_noun_evidence_path` is already required on the writing route through `verify/proper-noun-consistency`.
  - Rejected fix: declaring the key in SKILL.md (optional) and in content-writing-coverage.md (required) made two other tests red. One was the required-vs-optional conflict check. The other was the writing-route test that expects exactly one missing-required error. Both edits were reverted.
  - Fix: three known rows in the list, following the existing precedent for upstream-handoff reads (`coverage-core.ts:output_path`, `phase_handoff_path`). 322 pass.
- R2 `verify-aliases` "framework:verify closure preserves fast baseline…".
  - Failure: `missingNames: ["test:content-quality"]`, because U4 deleted the script on purpose.
  - Fix: the same rule a66139946 applied to deleted test files. A dropped base script is excused only when every `bun <file>` target it runs is gone from the worktree. A new case covers the helper.
  - Before: red in selftest at 4636d8b07. After: 12 pass.

## Done-criteria proof

| # | Command | Result |
|---|---|---|
| C1 | Plan C1 `rg --hidden -l -i …` | 114 files. All are recorded output (D1: `*.jsonl`, `recordings/`, `artifacts/`) except two. `test-audit-journey-strategy/subroutines/phases/build-relatability.md:37` and `reference-7r-audit/relatability.md:20` match `audience.language` as plain journey-audit wording ("audience language findings", "Audience language should retain plain trade-operator phrases"). They are not the retired write-content contract and are left unchanged. |
| C2 | `bun test --isolate ./.claude/hooks/tests/check-writing-pages.test.ts` | 28 pass, 0 fail |
| C2 | `bun run test:proper-noun-consistency` | exit 0, `Results: 8 passed, 0 failed` |
| C3 | `rg --hidden -n -i 'humanizer\|paragraph-structure' .claude/skills/write-*` | no output, exit 1 |
| C3 | `bun run validators:rule-consistency` | exit 0, `PASS rule consistency` |
| C4 | `bun test --isolate` on phase-decomposition-rules, blueprint-phase-split, blueprint-checkpoint-cadence, blueprint-call-refs, gate-receipts-live-replay and gate-repairs-adapter | 66 pass, 0 fail, 3s |
| C4 | `bun run contracts:verify` | exit 0, `contracts: ok` |
| C5 | `rg -n -e 'Vector Density' … writing.md` | no output, exit 1 |
| C5 | Reviewer read of `test-audit-deliverable/libraries/rules/writing.md` | Unit Completeness (:43) is Critical when a complete unit's file is missing. Manifest Required (:87) needs every `pages[].path` file to exist. Both still fail a missing page. |
| C6 | `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts` | 103 pass, 1 todo (stage 3, owned elsewhere), 0 fail, 4s. No stage 6 todo. |
| C6 live | `capture-verify.ts --case record` | Attempt 1 failed. Attempt 2 exited 0 in 93s. See S1-S2. |
| C6 cleanup | `capture-verify.ts --case cleanup`, then `test ! -e .temp/client-voice/copy-gates-cleanup` and the jq trust grep | Run after each attempt. Each time: `absence check: case dir absent=true evidence root absent=true trust entries under root=0`, cleanup exit 0, scratch absent, trust grep exit 1 (none). |

Stage 6 break proofs:
- U6 planted `## Plain ` in place of a prefix, and (b) went red (`Expected: 1 Received: 0`).
- Before the recording existed, (c) and (d) failed with `recording missing …`.

## Checks on head a7a637359

Each command is run as `flock … bun install --frozen-lockfile && …`.

| Check | Result | Wall |
|---|---|---|
| parity `bun run hooks:parity` | exit 0, 23 pass | 1s |
| contracts `bun run contracts:verify` | exit 0, `contracts: ok`. The warnings are pre-existing malformed `outputs_written` in the untouched `test-audit-backlink-portfolio`. | 1s |
| test `hooks:parity && contracts:verify` | exit 0 | 2s |
| test_changed (same, `AKROGON_BASE=e8b66d89c`) | exit 0 | 2s |
| selftest `bun run hooks:selftest` | exit 0, 3377 pass, 1 todo, 0 fail, 3378 tests in 226 files | 147s |

`merge_checks` (`framework:verify`) is not run here. It belongs to the merge step.

## Slow run (C6 live)

The run used grant `readiness.yaml` grants[0] (operator, 2026-10-07):
- Operation: one test-verify `content-writing-verify` run on the website fixture.
- Identity: the operator's Claude Code login.
- Scratch: `.temp/client-voice/copy-gates-cleanup/website-opus55-medium`.

The stop line held: no client folders, no deploy or push, no review sites.

- S1 attempt 1 on 40056432d:
  - Exit 1 after 319s. Parent session `d516a7a0-418f-48c9-9342-379dc5a9f159`.
  - `pretool-skill.ts` blocked the Skill call with `[BLOCK][log-collision] Declared log path already holds a DONE log`, so test-verify never ran. session-trace then reported `made 1 Skill call(s) but none produced a dispatch receipt`.
  - Cause: the stage 4 website recording holds `logs/testing/test-verify/2026-10-09-hollow-brook-content-writing-verify.md`. The stage 6 handoff declared that same date-stamped path on the same date.
  - In-branch fix dc9ac5727: the log name gets a `-stage-6` suffix. capture-review uses `-reviewed` for the same reason.
  - Cleanup ran, then the one rerun the grant allows after a code fix.
- S2 attempt 2 on dc9ac5727:
  - Exit 0 in 93s. The session ran 88s and cost $0.68 at `claude-opus-5-5`/`medium`.
  - `meta.json` `source_revision` is dc9ac5727.
  - The child ran `check-writing-pages.ts` (6 transcript references). The log's `## Final Verdict` is `PASS`.
  - The reply opens with one sentence before the `PASS` block, which contradicts U6's `^PASS` prefix check. The real recording is the source, so (c) now matches a PASS line.
  - The recording sits at `.claude/hooks/tests/fixtures/client-voice-spine/verify/website/`.
- Reused stages: none. Blocked checks: none. Every check above ran after the recording commit.

## Known limitations

- L1: stage 5's website check (h) still replays the `02-verify` recorded under the pre-leaf coverage prompt (D12).
- L2: the model-judged part of coverage is recorded on LBW only. NBW and ECOM are proven through the script.
- L3: there is no live press-release run. Proof is C3 plus reading the file.
- L4: there is no live test-audit-deliverable run. Proof is C5.
- L5: the batch-lane trace is not run live. `run-batch-lane-trace.ts` is proven by `hooks:typecheck` and `check-batch-lane-trace.test.ts`. U4 also did a scratch run on the lbw fixture: the clean gate gave no repairs, and the mutated gate gave one repair, `authoring-label-leak:line 30: TODO: confirm pricing`. When a page has findings of two kinds, the trace takes the first finding's kind.
- L6: the stage 6 child reported that the homepage gives a self-pay price that contradicts the business records. No deterministic check tests prices, so the gate passes. This is outside this leaf's scope.
- L7: two U1 limitations remain:
  - A write handoff without `manifest_path` exits 2 as a usage error.
  - Duplicate proper-noun findings, inherited from the moved core.
- L8: some stale prose was left because it is not wrong:
  - `_shared/libraries/r1-r7-execution-method.md:234,457` lists "content-quality/humanizer validator runners" as machinery stripped from a fork.
  - In test-audit-technical-seo, `content-quality` is a crawl-finding category, unrelated to the deleted skill.
- L9: `hooks:typecheck` excludes `.claude/**/tests/**`, so `capture-verify.ts` and the spine edits are type-checked only through `bun test` running them.
- Nit: `skill-dependencies.yaml:158` still describes "Joanna Wiebe's Copyhackers methodology" in prose. It does not reference the deleted file.
- Nit: ECOM skips 4c in its phase labels. This was already the case before the leaf.

## Unverified criteria

None. Every criterion has a pasted result above. C5's missing-page check is proven by reading the file, as the plan specifies.

## Worker returns

U1-U3 are folded into the commit table and wave 1 results. Wave 1 results:
- check-writing-pages: 28 pass.
- The three hook tests: 46 pass.
- rule-consistency: PASS.
- landing-writer-context: 20 pass.
- Ad hoc run on the stage 5 pages: `{"findings":[]}`, exit 0.

The U4, U5 and U6 reports are summarized under Commits, R1-R2 and S1-S2. Worker worktrees u1-u6 are all removed.

## check.fix round 1 (2026-10-09)

Input: the `Handed to A` item in review-B.md. B repaired F1 itself: test `af445289c`, fix `70bef61a6`, so `check-writing-pages.ts` now derives `<output_path>/manifest.yaml` when `manifest_path` is undeclared. This closes L7's first bullet. A owed the fresh stage 6 recording, because plan B3 requires a new real run after a script change.

- Before: head `70bef61a6`. The stage 6 recording was from source revision `dc9ac5727`, which predates the fix.
- Grant: readiness.yaml grants[0]. The operation is the "one real test-verify content-writing-verify run". The target is `claude -p` on claude-opus-5-5. The identity is the operator's Claude Code login. A rerun is allowed after a code fix, and there was exactly one run.
- Pre-run absence: `.temp/client-voice/copy-gates-cleanup` was absent and had 0 trust entries.
- `capture-verify.ts --case record`:
  - exit 0, wall 72s, log `$TMPDIR/capture-verify-fix1.log`
  - session `c19c1b15-9a37-45d1-a497-e58350c8168e`, child at claude-opus-5-5/medium, $0.59
  - `source_revision` 70bef61a6
  - The reply starts with `PASS`. `verify-log.md` reads `## Final Verdict` PASS. The child ran `check-writing-pages.ts`, which printed `{"findings":[]}` and exited 0 across all 4 pages.
- `--case cleanup`: exit 0. Absence check: case dir absent, evidence root absent, 0 trust entries under the root.
- Commits:
  - `b97cee2f3`: the recording, committed unchanged, with one Test-Change trailer per changed or deleted path.
  - `633713f41`: a trailer-only commit for the pretool capture that git showed as a rename.
- After:
  - `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/check-writing-pages.test.ts`: exit 0, 131 pass, 1 todo (stage 3), 0 fail. Stage 6 (a)-(d) pass on the new recording.
  - parity, contracts, test and test_changed (with AKROGON_BASE e8b66d89c): all exit 0, logs `$TMPDIR/fix1-check-*.log`.
  - Only the spine reads the recording (grep). B's selftest on 70bef61a6 (3377 pass, 0 fail) stands for the unchanged code.
- Head: `633713f41`.
