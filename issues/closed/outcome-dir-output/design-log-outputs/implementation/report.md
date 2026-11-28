# Implementation report: design-log-outputs

Serial-solo run (the plan's only wave holds one unit): A implemented the leaf itself, no workers, no sub-briefs.

## Base and head

- Base at implement: `6b79477e560d3ef254b143337c86b00dd302e840` (origin/main, refreshed at pass start: prior base `7addeb4788`, the planning branch rebased cleanly onto it, no conflicts; no interface the leaf touches changed in the delta).
- Committed head: `99f10a6cd3107cc6c4d2136d305e7fd90b1d7565`.

## Commits on the leaf branch

1. `d1b827dfcd` test(design-log-outputs): red-first proofs for the log-outputs script — the plan-time test commit (`log-outputs.test.ts` new, `package-log.test.ts` deleted with its reason), carried over the rebase.
2. `2763156f9c` test(design-log-outputs): correct the artifact-revision expectation — the one wrong-expectation correction under the implement-issue test exception, its own commit with the `Test-Change:` trailer citing the recorded red output (below).
3. `99f10a6cd3` feat(design-log-outputs): the log outputs come from log-outputs.ts — the implementation.

## Changed files and reasons

- `.claude/skills/design-satellite-homepage/scripts/log-outputs.ts` (new): the outputs producer. Prints the design directory's `manifest.json` first, then every `declaredFiles` entry joined to the design directory in the written `site_root` form (plan D1); refuses a missing or unparseable manifest exit 1 printing `<rule>: <manifest path>: <detail>` on stdout (plan D2); exits 2 on a wrong argument count. No filtering, no rebasing, one job.
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` `## Log`: rewritten to run `bun .claude/skills/design-satellite-homepage/scripts/log-outputs.ts <site_root>` after the final gate exits 0 and copy every printed line verbatim as the unit's `outputs`; the hand-listing instruction and the `<design dir path>/<declared file path>` expansion are gone (criterion 4).
- `.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md` `## Log`: same rewrite.
- `.claude/skills/design-satellite-homepage/test/log-outputs.test.ts`: plan-time test, one expectation corrected (below).
- `.claude/skills/design-satellite-homepage/test/package-log.test.ts`: deleted at plan time per the design's leaf architecture — criterion 3's proof proves the same result through the script lines.

Docs: the plan's doc checklist names exactly the two subroutine `## Log` sections, both rewritten; no other doc makes stale claims about log outputs (grep confirmed at planning), so no further doc edits.

## Implementation notes

- Test correction (its own commit `2763156f9c`, cited source the recorded red output `check-green-log-outputs-1795580954094-3641295.log`): the planned assertion expected the artifact-revision keys to equal exactly the printed line set. The real evaluator output shows `unitPathOf` slices the `output_dir`'s leading slash into the unit-path key while the printed lines are bare — both spellings resolve to the same bytes through `resolveDeclaredPath`, and `artifactRevisionFor` keys per as-written string, so the revision carries `"/" + lines[0]` beside the 15 printed lines, 16 keys. This is the consumer's existing union semantics, not a defect: the file is hashed once per spelling with identical bytes. The expectation now asserts exactly that set. No plan decision changed — plan D7's parenthetical ("the manifest line and the resolved unit path are the same string") was wrong on the key spelling in the same way and is corrected by this note for review.
- No model-choice reading, no locked-decision conflict, no grant or paid-run involvement.

## Commands run and proof results

| Command | Commit | Result |
|---|---|---|
| `bun test --isolate ./.claude/skills/design-satellite-homepage/test/log-outputs.test.ts` (run-check `green-log-outputs`, on the working tree before the implementation commit) | — | 2 pass 1 fail: the artifact-revision expectation was wrong — `check green-log-outputs: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/outcome-dir-output/design-log-outputs/implementation/check-green-log-outputs-1795580954094-3641295.log` |
| same, after the correction | — | 3 pass: `check green-log-outputs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/outcome-dir-output/design-log-outputs/implementation/check-green-log-outputs-1795581018740-3776866.log` |
| same, final proof on committed head (criteria 1–3) | `99f10a6cd3` | 3 pass, 31 expect() calls, 193ms: `check green-log-outputs-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/outcome-dir-output/design-log-outputs/implementation/check-green-log-outputs-final-1795581087849-3788202.log` |
| `bun test --isolate ./.claude/skills/design-satellite-homepage/test/` (targeted proofs for the touched prose and script surface) | `99f10a6cd3` | 158 pass 0 fail across 10 files, 36.5s wall time: `check targeted-design-instructions: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/outcome-dir-output/design-log-outputs/implementation/check-targeted-design-instructions-1795581077407-3779844.log` — the subroutine-reading tests (`design-instructions`, `vendored-skill`, `site-package-rules-context`, `repair-regressions`) all pass on the rewritten prose |
| `akrogon verify` (checks cheap receipt) | `99f10a6cd3` | `verify leaf 99f10a6cd3107cc6c4d2136d305e7fd90b1d7565: green` — `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/outcome-dir-output/design-log-outputs/implementation/check-cheap-1795581112117-3788449.log`, wall time ~2 minutes for the cheap stage inside verify |

## Done-criteria

1. Prints manifest.json first, each declaredFiles entry exactly once joined to the design directory, each line a regular file, no directory line — green in `check green-log-outputs-final: 0` (T1).
2. Missing or unparseable manifest exits non-zero naming the manifest path — green in the same run (T2, both modes).
3. A DONE log taking outputs from the script lines records the unit complete in the outcome store — green in the same run (T3, production bare repo-relative form, store record read and asserted).
4. Both `## Log` sections name the script command and neither asks for a hand list — for the reviewing seat to read; the rewrite is in commit `99f10a6cd3`.

## Limitations

- The rebase moved the branch before implementation; every proof cited above ran after it on the rebased tree or the committed head. The plan-time red recordings (`red-natural`, both mutations) predate the rebase, which is their purpose — they prove the tests fail without the behavior, independent of base.
- Criterion 4 has no mechanical proof by design (prose read by the reviewing seat).
- No unverified criteria; no advisory checks configured.
