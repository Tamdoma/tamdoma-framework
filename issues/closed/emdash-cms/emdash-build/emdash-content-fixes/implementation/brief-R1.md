# Brief R1: receipt soundness (proof outcome + item identity)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-content-fixes-uR1
Plan: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-build/emdash-content-fixes/plan.md (D1, D7-D8, IN2-IN3, repair IN7, IN9)
Reviews: `../review-A.md` (F1), `../review-B.md` (F1, F3). This brief repairs both; they share the receipt shape.

## 1. Goal

Failed served-page proofs must not become applied, passing receipts (A-F1/B-F1), and receipt identity must distinguish same-field fixes in different sections (B-F3). Unit owns the receipt path end to end.

## 2. Numbered acceptance criteria

1. `ServedPageCheck` gains `ok: boolean` recording the `proveServedPage` outcome. The apply CLI writes the receipt, then exits non-zero with `FIX_APPLY_FAILED` naming `dataPath|field` when any proof failed. The verifier rejects an applied item with `ok !== true` as `RECEIPT_PROOF_FAILED`.
2. Receipt identity is `dataPath|field|fieldPath` (`fieldPath` empty for code items). The apply CLI writes `fieldPath` on every emdash receipt row, applied and returned. The verifier keys plan-uniqueness, omission, and extra-item checks on the triple; a shared triple is still a duplicate.
3. Fail-first test: apply CLI against a stub origin that answers EmDash REST validly (GET entry, GET compare false, PUT, POST publish) but serves pages without the new text. The CLI exits non-zero, the receipt holds the applied item with `ok: false`, and the verifier rejects it with `RECEIPT_PROOF_FAILED`. Self-test gains the `ok:false` rejection case.
4. Real two-section test on the fixture: plan `intro.heading` + `story.heading` on home in one plan, apply via the real CLIs; both rows carry distinct `fieldPath`s, the receipt verifies, and the second item's expected same-entry `conflict` return is represented. Self-test gains the two-section pass case.
5. `spine.ts` writes `ok: true` in its `servedPageCheck` literal (it already throws unless proof passes); `spine.test.ts` asserts `ok` on receipt checks. All previously passing tests in the owned files still pass.

## 3. Read-first list

- Landed `.../scripts/run-content-fix-apply.ts` (proof block, receipt rows), `.../scripts/verify-content-fix-receipt.ts` (rule + self-test), `.../test/content-fix-flow.test.ts`
- Landed `.../scripts/spine.ts` `runContentFixes` receipt literal and `.../test/spine.test.ts` receipt assertions
- `../review-A.md` F1 and `../review-B.md` F1/F3 (repro evidence, required repair)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Must land first: none (lane HEAD has all units).
- Owns: `.claude/skills/dev-build-emdash/scripts/run-content-fix-apply.ts`, `.claude/skills/dev-build-emdash/scripts/verify-content-fix-receipt.ts`, `.claude/skills/dev-build-emdash/test/content-fix-flow.test.ts`, `.claude/skills/dev-build-emdash/scripts/spine.ts` (receipt literal only), `.claude/skills/dev-build-emdash/test/spine.test.ts` (receipt assertions only). Touch nothing else; R2 owns the library.
- `ServedPageCheck` is `{url, present, absent, cfCacheStatus, age, ok}`. Verifier: applied item requires `ok === true`, else `RECEIPT_PROOF_FAILED`. Applied items still require entryId, revAfterPublish, updatedAtOrRevisionId.
- Identity key everywhere in the verifier: `dataPath + "|" + field + "|" + (fieldPath ?? "")`. Plan items carry `fieldPath` for emdash rows (blocks or hero per IN8); code rows have none.
- CLI exit contract: receipt file is always written when planning input parses; exit 0 only when every applied item proved. Proof timeout stays 30 s.
- Stub for AC-3: `Bun.serve` answering the five REST shapes plus static page HTML; keep it in the flow test file.

## 5. Do-not, reasons and exceptions

- Do not edit the library, fixture helper, C1/lock/proof tests, or docs; R2 and landed units own them. Exception: none; mismatch back to A on a missing export.
- Do not add a fifth return reason or weaken any existing verifier rejection; the frozen reason union and C4 fail modes stay exact. Exception: none.
- Do not make proof entity-aware or otherwise change `proveServedPage` semantics; the finding requires outcome handling only, and escaping behavior is recorded as a known limitation. Exception: none.
- Do not change spine stage behavior beyond the receipt literal and its assertions. Exception: none.
- On any conflict with landed code or the plan, return a mismatch with evidence instead of changing scope; only a revised brief from A authorizes that change.
- Restated: owned receipt files only, frozen reasons and C4 modes, no proof-semantics change, spine literal only, mismatch back on conflict.

## 6. Ordered steps

0. `bun install` in the worktree, then read the section-3 files. Advisory size: 5 files, under 16 turns.
1. Write the AC-3 stub test and the AC-4 two-section test first, red.
2. Implement AC-1/AC-2 (CLI + verifier + self-test cases) to green.
3. Update the spine literal + assertions (AC-5); run the owned tests plus section-7 commands; paste results. Commit only the owned paths.

## 7. Commands

```bash
bun test ./.claude/skills/dev-build-emdash/test/content-fix-flow.test.ts
bun ./.claude/skills/dev-build-emdash/scripts/verify-content-fix-receipt.ts --self-test
export AKROGON_BASE=27827b928e2781cbdd8afd4a8c354464123a72a9
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run only these; A runs the full suite. (spine.test.ts is not rerun here: its full run needs the shared browser profile; A judges it at the lane.)

## 8. Done-when, evidence and report

Done when AC 1-5 hold, the section-7 commands pass, and only the owned paths are committed. Report the commit ID, paste command results with wall time, link each AC to its test, and fill these lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
