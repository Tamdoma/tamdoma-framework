# Unit brief O3: objection pass on T2-U3 and T2-U4

## 1. Goal

Brief criterion A3: a second agent's objection to each delete, and to each all-keep batch, recorded with its answer. You are that second agent, not the auditor. Plan decision D7 of `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/plan.md`. Inputs: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/verdicts/t2-u3.md` and `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/verdicts/t2-u4.md`.

## 2. Acceptance criteria

1. Every verdict row with a delete code (`DUP`, `CAUGHT`, `TEXT`, `GONE`, `NOFAIL`) ends with ` | objection: <text> | answer: <text>` on the same line, both non-blank, no `|` inside the text.
2. Every file or runner section with no delete row has one line `- objection: <text> | answer: <text>` directly after its last verdict row, challenging its weakest `KEEP`.
3. Each objection names what you read or ran: file lines, `git log` evidence, the plant log (`akrogon log <path>`), or a rerun (run-check citation). "Agree" with no evidence is a defect.
4. Each answer cites evidence, or reverses the verdict: change that row's code to `KEEP`, put the objection's point in its reason, and keep the objection and answer fields saying it was reversed. A reversed row needs no plant.
5. You check these defect types in particular (each cost the sibling leaf a review Fix): `NOFAIL` on a case that is red or broken only because its harness drifted; a `DUP`/`CAUGHT` premise that is false on real inputs (different seed, config or code path); a risk-area delete whose candidate was not red under the plant; a `KEEP` on a case whose asserts are all text checks of source; a catcher in another unit's unprotected file.
6. You write nothing else. No test edits, no commits.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/audit-common.md`: codes, catcher rule, risk rule, record format.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/plan.md`: D4, D6, D7, D11.
- The verdict files, then the test files and product source behind each row you challenge.

## 4. Files and ownership

You own only the objection and answer fields (and reversals) in `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/verdicts/t2-u3.md` and `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/verdicts/t2-u4.md`. Wave 4. Worktree for reruns: `/home/ivan/.akrogon/worktrees/framework/hook-guard-test-audit-u12`, created at commit CREATED_AT.

## 5. Do-not, reasons and exceptions

- No edits except the fields above. Reason: evidence integrity. No exception.
- No `git stash` (shared stash), no commits, no kills by pattern (other leaves' runs), unattended commands only (no human answers), no agents. A `run-check` printing `waiting for … land` is another leaf's lock: wait it out.
- An objection you cannot settle by evidence is still recorded: the answer states the limit of the evidence. Never concur silently.
- If the Edit tool is blocked by a project hook, edit with a short python script or heredoc instead.
- Exception for all: a revised brief from A.

## 6. Ordered steps

1. Read each verdict file whole. Count delete rows and all-keep sections.
2. For each delete row: read the case, the product code, the plant logs and the catcher. Challenge thin evidence.
3. For each all-keep section: challenge the weakest keep.
4. Where a cheap check settles it, run it: `akrogon run-check --name o3-obj-<n> -- bun test --isolate ./<path> -t '<title>'`.
5. Write the fields. Run `python3 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/hgta-records.py <tempdir with only your files>`: no "without objection" errors may remain for your sections.
6. Report.

Advisory size: about 2 verdict files, under 40 turns.

## 7. Commands

- Reruns from your worktree, as in step 4. Never `akrogon verify` or the full suite.

## 8. Done-when, evidence and report

Changed files and reasons: <verdict files edited; counts of objections, challenges, reversals>
Tests run: <check citations or none>
Known limitations: <rows you could not assess and why>
Unverified criteria: <criterion and why, or none>

Plus the number of verdicts reversed per file.

## 9. Notes from A

- t2-u3.md marks 6 `paths` cases `GONE` for exports that still exist but have no caller (`resolveDeliverable`, `resolveInWorkspace`). `GONE` is defined as "tests a product part that no longer exists". Judge whether that holds. If it does not, the right outcome is `KEEP` or another code backed by evidence. Deleting the dead exports themselves is outside this leaf.
- t2-u3.md: the `skill-invocation-guard` plant restores a rule file deleted in 5627bf0424. Check whether the cases it backs still test live behavior, or whether they are really `GONE`.
- t2-u4.md marks two cases `TEXT` whose job is to keep a parameterized loop from being empty: `route maps select at least one wrapper…` (apply-change-routes) and `at least one skill declares unit_execution patterns` (unit-execution-lanes). If either is deleted and its loop later empties, the file passes while testing nothing. Judge whether `TEXT` fits these cases.
