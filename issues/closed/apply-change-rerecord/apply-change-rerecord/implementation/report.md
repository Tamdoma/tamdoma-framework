# Implementation report: apply-change-rerecord

Serial-solo (every plan wave holds one unit). A implemented alone.

## Refreshes

- 2026-11-20: base b68bc3273 -> 3e5b444c8 (origin/main), head 2e61f15a2 -> 845ece1ab. No change on main touches the driver, checker, diff lib, shared skeleton, either skill or the completion hooks.

## Grant N1 count lines

Prior use from earlier artifacts: 0 (plan.md count lines empty, charting-proofs.md:12-13 launched none).

- N1 | case compositions | bound 2/case | used before: 0 | unit: session | outcome: DONE (driver exit 0), session d09ba38e-e1f3-4241-b54c-ab527d731491, wall 35.1s, cost unknown (consumer result file disposed)
- N1 | case write-content | bound 2/case | used before: 0 | unit: session | outcome: DONE (driver exit 0), session 611d812a-8d31-46fc-a1e7-4d1bd7e24dfe, wall 34.0s, cost unknown
- N1 | case write-content-no-change | bound 2/case | used before: 0 | unit: session | outcome: DONE (driver exit 0), session 5e594645-ca3c-4603-86a7-474cf9515630, wall 31.0s, cost unknown

No launch went past a bound. 3 of 6 sessions used.

## Base and head

Base 3e5b444c8 (origin/main). Committed head a54e04016 (an empty trailer-only commit on top of 440be4b3e, which ran every proof below).

## Commits

- 845ece1ab: criterion tests (planning commit 2e61f15a2, rebased).
- c320684b7: driver, diff rule and checker gain `write-content-no-change` (plan D1-D3).
  - `run-apply-change-proof.ts`: the new case's handoff, its target dir and the usage text.
  - `lib/apply-change-diff.ts`: the case is added to the union. The no-change case requires zero changed paths, and the other cases keep the one-path rule.
  - `check-apply-change-proof.ts`: `CASE_NAMES` gains the case, and the case error message lists the set.
- a54e04016: empty commit carrying the Test-Change trailers for the 5 added no-change recording files, which the phase move required.
- 440be4b3e: the three recordings, written whole by `check-apply-change-proof.ts --record` (D6). It carries one `Test-Change` trailer per re-recorded file. `handoff.json` and `changed-files.json` for the two old cases came out byte-identical, so they are unchanged.

## Proofs

All results below are on head 440be4b3e, or on the U1 commit where marked. The capture runs were on c320684b7, at consumer revision c320684.

| Criterion | Command | Result |
|---|---|---|
| U1 gate | `bun run hooks:typecheck` (c320684b7 tree) | exit 0, `/home/ivan/Work/infra/tamdoma/framework/issues/open/apply-change-rerecord/apply-change-rerecord/implementation/check-u1-typecheck-1795164251622-1495969.log` |
| U1 gate | `bun test --isolate ./.claude/hooks/tests/apply-change-proof.test.ts` | 2 pass, `/home/ivan/Work/infra/tamdoma/framework/issues/open/apply-change-rerecord/apply-change-rerecord/implementation/check-u1-proof-test-1795164251969-1496536.log` |
| capture | `bun .claude/workflow/scripts/run-apply-change-proof.ts --case compositions` | DONE, 35.1s, `/home/ivan/Work/infra/tamdoma/framework/issues/open/apply-change-rerecord/apply-change-rerecord/implementation/check-capture-compositions-1795164301451-1497912.log` |
| capture | `... --case write-content` | DONE, 34.0s, `/home/ivan/Work/infra/tamdoma/framework/issues/open/apply-change-rerecord/apply-change-rerecord/implementation/check-capture-write-content-1795164346282-1513084.log` |
| capture | `... --case write-content-no-change` | DONE, 31.0s, `/home/ivan/Work/infra/tamdoma/framework/issues/open/apply-change-rerecord/apply-change-rerecord/implementation/check-capture-no-change-1795164384043-1526868.log` |
| 4 gate | `bun .claude/workflow/scripts/check-apply-change-proof.ts --evidence-dir .temp/apply-change-proof/evidence --record` | PASS on all 3 cases, recorded 3, `/home/ivan/Work/infra/tamdoma/framework/issues/open/apply-change-rerecord/apply-change-rerecord/implementation/check-c4-checker-record-1795164388687-1530092.log` |
| 1, 2, 3 | `bun test --isolate ./.claude/hooks/tests/apply-change-recordings.test.ts` | 11 pass, 0 fail, `/home/ivan/Work/infra/tamdoma/framework/issues/open/apply-change-rerecord/apply-change-rerecord/implementation/check-c1-c3-recordings-1795164396168-1530677.log` |
| 4 | `bun test --isolate ./.claude/hooks/tests/apply-change-routes.test.ts` | 31 pass, 0 fail, `/home/ivan/Work/infra/tamdoma/framework/issues/open/apply-change-rerecord/apply-change-rerecord/implementation/check-c4-routes-1795164397941-1531085.log` |
| checks | `akrogon verify` | `verify leaf 440be4b3e...: green`, wall 26s |

Per-criterion evidence:

1. Each of the 3 worker logs has `result: DONE` and `coverage: complete` frontmatter. The real pretool, receipt and SubagentStop chain gives `completion_outcome: passed` for each case.
2. The no-change `changed-files.json` is `{}`. Its log has an empty `## Affected Files` section and states that the sentence was already present.
3. Each first child prompt holds `## Shared subroutine: targeted/apply-change`, followed by `Step 6: Write the Standard Log`.
4. The existing replay test passes over 3 folders.

## Model output read

The compositions worker applied `alt` and noted in its log that `alt` is outside the composition contract's variant set (`base` or `image`). The objective asked for `alt`, and the diff rule requires exactly that prop. This is recorded and not judged here.

## Limitations

- Three passing runs do not prove the 3-in-6 skip rate is gone.
- Session costs are unknown. The consumer's `result-<session>.json` files were deleted with the consumer.
- The hook replay drives completion from the recorded transcript, with no SubagentHandback in it. The live completion in the consumer was not observed directly.

## 2026-11-20 check.fix (red merge, attempt 95035460)

- Prior reviewed base 3e5b444c8, head a54e04016. B's check.repair (F1 c2f9a24f6/81fcd35d5, F2 b7ec88c23/e0bebd605, typing 979ed8d21) handed off at base 3e5b444c8, head 979ed8d21.
- Rejected run: `akrogon verify --attempt 95035460-3fc7-4479-8cdb-02130978f607`, `bun run framework:verify` exit 1. Base 3e5b444c8, head 979ed8d21. Log `/home/ivan/Work/infra/tamdoma/framework/issues/open/apply-change-rerecord/apply-change-rerecord/implementation/check-verify-1795165869194-1600532.log`.
- Refresh: origin/main is still 3e5b444c8, so the branch did not move. New head is 1d8198d61.

### F3

- Recorded failure: `scratch-writer-isolation.test.ts` check-apply-change-proof case. The checker returned `required-cases-missing [write-content-no-change]` before the scratch mount, so the watch saw no `apply-change-proof-` root.
- Reproducing command: `bun test --isolate ./.claude/hooks/tests/scratch-writer-isolation.test.ts -t 'check-apply-change-proof.ts'`.
  - Red on 979ed8d21: 0 pass, 1 fail, `/home/ivan/Work/infra/tamdoma/framework/issues/open/apply-change-rerecord/apply-change-rerecord/implementation/check-fix-f3-red-1795166010267-1983246.log`.
- Repair 1d8198d61: the test setup stages one evidence folder per recordings case folder, instead of the hard-coded two. The checker's three-case requirement stays.
  - The commit carries a Test-Change trailer citing brief criterion 2 and the merge output.
  - This corrects one outdated fixture expectation that the leaf's own criterion contradicts.
- Rerun on 1d8198d61 with the same command and base 3e5b444c8: 1 pass, 0 fail, `/home/ivan/Work/infra/tamdoma/framework/issues/open/apply-change-rerecord/apply-change-rerecord/implementation/check-fix-f3-green-1795166031831-1984507.log`. `hooks:typecheck` exit 0, `/home/ivan/Work/infra/tamdoma/framework/issues/open/apply-change-rerecord/apply-change-rerecord/implementation/check-fix-f3-typecheck-1795166040406-1984660.log`.

### F4

- `bun run test:sb-hero-first-paint` on 1d8198d61 passed every gate case, including hidden-scroll-io. Exit 0, wall 76s, `/home/ivan/Work/infra/tamdoma/framework/issues/open/apply-change-rerecord/apply-change-rerecord/implementation/check-fix-f4-first-paint-1795166121999-1985320.log`.
- The leaf diff touches nothing that script reads. Marked `inconsistent`: red in merge run 91c23667, green on this rerun.

### Proof

- Criterion proofs are unchanged since B's green runs on e0bebd605 and 979ed8d21. The F3 test is not an input to any criterion proof.
- `akrogon verify` on 1d8198d61: green, wall 28s.
