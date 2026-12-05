# Sub-brief: objection unit O1 — adversarial review of vn1.md + vn2.md (verify-network.test.ts both ranges)

Worktree for this unit: /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit-u7
Dependencies: `node_modules` is not installed in the worker worktree. For any `bun test` invocation symlink it first: `ln -s /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit/node_modules /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit-u7/node_modules` (read-only use; never mutate it).


Worktree: /home/ivan/.akrogon/worktrees/framework/satellite-content-test-audit-u7 Leaf: satellite-content-test-audit. Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-content-test-audit/plan.md` decisions D5, D6, D8 govern this unit.

## 1. Goal

You are the second agent the brief's A3 criterion requires. Challenge the verdict tables `vn1.md` and `vn2.md` written by the audit units. Per delete verdict in your covered tables record either a substantive challenge with evidence or a concurrence line stating what you verified; per all-keep file (zero delete verdicts) challenge the weakest keep. You write ONLY the `| objection: <text> | answer: <text>` fields on delete rows and the `- batch-objection:`/`- batch-answer:` lines on all-keep file sections, in the same tables (no copies). No deletions, no test edits, no product edits, no commits.

## 2. Numbered acceptance criteria

1. Every delete-verdict row (any code other than KEEP) in your covered tables carries non-blank `| objection:` and `| answer:` fields at the row's end.
2. Every all-keep file section carries `- batch-objection: <text>` and `- batch-answer: <text>` lines.
3. Rubber-stamping is a reviewable defect: each objection names what you read (file, lines, git log, plant log, or a re-run command). "I agree" without named evidence is invalid. A concurrence line states what you verified, e.g. which plant log you read and what it shows.
4. The objection is adversarial: attack the verdict's weakest point — wrong catcher claim, missing defect class the case alone covers, plant that doesn't exercise the case's real assertion, a TEXT verdict on a case whose text checks are load-bearing behavior pins, a NOFAIL verdict on a case that can fail through a path the auditor missed.
5. The ANSWER cites evidence — history row, plant output, or a fresh re-run — or REVERSES the verdict: edit the row's code to KEEP with the objection as the recorded reason (keep the original code visible as `(was <CODE>)`). Reversed verdicts need no plant. You write answers yourself as the answering seat of record: the answer is the resolution of your own challenge on the evidence.
6. D6 citation rules apply to your judgment: a DUP/CAUGHT row whose catcher violates the rules (cross-unit unprotected file other than verify-network cases, chained citation through another delete) is INVALID as written — object and reverse to KEEP with the note, unless the auditor's evidence shows an admissible catcher you can substitute in the row.
7. Protected files (`batch-sentinel-instruction.test.ts`, `direction-instructions.test.ts`) must carry only KEEP rows; any non-KEEP row there is a defect you reverse and report.
8. Table write targets are the ABSOLUTE paths under `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-content-test-audit/implementation/verdicts/` — edit them in place, never commit them.

## 3. Read-first list

- The plan — D5 (table format), D6 (catcher rules), D8 (objection pass).
- Your covered verdict tables.
- The audited test files themselves, the product sources behind contested verdicts, and the plant logs the rows cite (`akrogon log <path>` reads a cited log).
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

- Writes: only the objection/answer fields inside your covered tables.
- Owned: the objection fields of `vn1.md` and `vn2.md`. Other tables belong to sibling objection units — never touch them.
- Shared test resource: none. Re-runs (when needed) use `bun test --isolate ./<path>` in your worktree; plant reproductions use scratch root `/home/ivan/.akrogon/scratch-sat-content-audit-o1`.
- Chunks that must land first: the audit tables you cover (already complete when your wave starts).
- Creation commit: 900f89b48a3950f2c28d9615a5d6a5a4f547be9d

## 5. Do-not, reasons and exceptions

- Do NOT edit verdict rows' evidence fields (catcher, plant, reason) except when reversing a verdict per criterion 5/6: the auditor's evidence is the record under review; rewriting it corrupts the audit trail. Exception: a reversal per criterion 5, or an admissible-catcher substitution per criterion 6.
- Do NOT delete files or edit tests/product: execution belongs to X1/X2. Exception: none.
- Do NOT touch tables outside your coverage: double ownership corrupts the record. Exception: none.
- Do NOT run `akrogon verify` or lane commands. Exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing the change.
- Standing exclusion: never run any `git stash` subcommand — every worktree shares one stash; this unit commits nothing, so there is nothing to set aside.
- Standing exclusion: run every command unattended — no human waits, no poll/sleep loops, slow commands once in foreground with timeout above expected run time; re-express harness denials inside the same grant and identity, never around secrets/`.env`/grant rules; no permitted formulation ⇒ mismatch with denial verbatim; no env file paths on command lines. Reason: no human answers a seat's command and you read only this brief; there is no exception.
- These exclusions exist because the objection pass is only worth its independence, because execution without completed objections bypasses review, and because human-waiting commands never get answered; the only exceptions are the ones stated.

## 6. Ordered steps

1. Read the plan decisions and your tables. Count the delete rows and all-keep files; budget your depth accordingly: every delete row gets a real challenge, not a skim.
2. For each delete row: read the case, the catcher, the plant log. Verify the plant triplet exists and shows what the row claims (candidate red, catcher red, control green). Verify the catcher is admissible under D6 and terminal. Form your challenge; re-run a command when the evidence is thin.
3. Write `| objection:` and `| answer:` on the row, or reverse per criterion 5.
4. For each all-keep file: pick the weakest keep (the case most likely garbage) and challenge it the same way; write the batch lines.
5. Verify protected files carry only KEEP rows.
6. Fill the report lines.

Advisory size: the delete rows of two ~100-case tables plus all-keep files, under 90 turns; clearly beyond returns a mismatch with evidence.

## 7. Commands

- `akrogon log <path>` to read cited plant logs.
- `bun test --isolate ./<path>` re-runs where evidence is thin (through `akrogon run-check --name obj-o1-<n> --` when evidentiary).
- `git log`/`akrogon flaky` for history verification.

## 8. Done-when, evidence and report

Every delete row carries objection+answer, every all-keep file carries batch lines, reversals are recorded in-row, protected files are clean. Report back:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
