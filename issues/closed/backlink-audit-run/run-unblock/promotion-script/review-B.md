# Review B: promotion-script

Date: 2026-10-14
Phase: check.review (initial, blind)
Base: `6b835b104260d839fb762d6ccf6998a56e59a1f5`
Reviewed head: `48e2a92fb208004ca0d0b58f8f6cb7980f0bb424`
Verdict: **fix**

Read brief, design, plan and implementation report before the diff. Debate is off, so positions-B/rebuttal-B are absent as expected. No peer review read, no code edits or commits.

## Fixes

### F1: Destination verification accepts more than nine artifacts

Location: `.claude/skills/test-audit-backlink-portfolio/scripts/promote-deliverable.ts:94-122,137`.

The flip replaces mapped names but retains every other existing target entry. Post-verification checks missing mapped names and a short exclusion list, without checking the complete destination set. The summary reports the map length regardless of the actual count.

Criterion/check hit: brief criterion 1 requires exactly nine destination artifacts, and binding layout decision 2 explicitly keeps destination checks of exactly nine artifacts. This is a named acceptance outcome, not a claim that an arbitrary extra file has occurred in production. The supported re-promotion path with an existing destination violates that outcome when the target contains an additional analytical file. The existing test checks only a fresh destination, so it cannot detect this failure.

Observed at the real CLI on the recorded writer pipeline: seedRun -> rebuild-analysis-inputs.ts -> service-page-coverage.ts -> overlayAll plus recorded ledger -> check-analysis-completion.ts -> promote-deliverable.ts, all exit 0. Add `extra-report.json` to that promoted destination and repeat the real promotion. It exits 0, reports `artifact_count: 9`, and leaves these ten entries:

```text
classification.csv
cluster.csv
competitor-benchmark.csv
diff.json
extra-report.json
findings.json
link-grades.json
report-client.md
report-team.md
toxic-links-summary.json
```

Temporary workspace: `/var/tmp/akr-1000/6855/94d43df2/promotion-B-wJVRlt`, removed in finally. Scripts used the spine's no-network preload. The complete reproducible probe command is below. Require exact destination membership on success, preserving rollback on rejection. This concerns destination verification, not the intentionally removed unknown-source-file refusal.

### F2: Criterion 6 stops before the next consumer

Location: `.claude/hooks/tests/backlink-audit-spine.test.ts:356-365`; plan D7 and report Limitations.

The promotion test ends by checking filenames and parsing findings.json. It never invokes the next stage using the promoted output. Brief criterion 6 requires that promotion's output feeds the next stage, and the binding proof explicitly requires a second audit consuming the first pack. The report acknowledges that no second-audit replay was run. D7's assignment to a later leaf cannot change those locked requirements.

Source and consequence: the actual next-audit `analysis/diff-vs-prior-run` contract reads the canonical pack, including schema and toxic-tail evidence. Merely proving files exist cannot show that this reader accepts the pack. The live consumer contract still names `raw/toxic-links-summary.json`, while promotion intentionally produces the flat `toxic-links-summary.json`. This mismatch belongs to the later consumer leaf, but it makes the absent consumption proof material today. This review does not request changing that consumer's contract within this leaf.

Criterion 6 currently lacks the required consumer evidence/machinery. Record that gap explicitly and follow the check.repair missing-evidence-machinery rule. Completing a later leaf or revising a locked requirement is not something this review can assume.

### F3: Changed agent review instructions have no current Claude Code proof

Location: changed `subroutines/phases/whole-skill-review.md` and `subroutines/finalize/promote-deliverable.md`; unchanged spine recording `recordings/analysis-happy/meta.json` and capture driver.

Standing design requires one real Claude Code call of a changed agent stage through its consumer and checks, recorded with provenance and replayed by a blocking check. This leaf changes the review stage from inline promotion prose to invoking the script. The only spine recording is an analysis dispatch, revision `afd7369575438f4094c2c3702afcc8192fe7f531`, captured before the implementation. The capture driver dispatches analysis, and no recording changes exist in this diff. Direct script invocation in the new test bypasses the changed agent review stage.

Source and consequence: a real approved `scope=review` handoff goes through whole-skill-review and finalize/promote-deliverable. Script tests cannot prove this changed route calls the script, propagates refusal, and returns the summary to its consumer. The required current agent-stage evidence is absent, materially leaving this integration unverified. Provide the design-required recording/replay rather than claiming the old analysis recording covers review.

## Verification

- Printed checks.verify proof reused: report records green run `81cc8da8-1773-45d5-a1a0-fa63dcc1318f`, log `implementation/check-verify-1791997590756-2603451.log`. Inspected its successful stage/test summaries. The report's proof head `22ee583527ca4d069623761d2ce0465744c1ed94` has identical code/test/helper/fixture/config inputs to reviewed HEAD. The subsequent commit changes only a commit trailer. No planned test or runner was skipped, filtered or disabled in the diff. Earlier failed runs do not replace this final green proof, and no new comparison record is claimed by B.
- Setup before the additional probes: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`, exit 0.
- Current focused run: `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts`, exit 0, 15 pass / 0 fail, 123 assertions.
- Current map proof: `bun run test:backlink-promotion-map`, exit 0, 4 pass / 0 fail, 12 assertions.
- F1 real CLI probe: exit 0 throughout, actual destination count 10 versus summary count 9. The proof preserves real upstream writer outputs and overlays only recorded agent outputs and ledger, as the existing spine does.
- Criteria 2-4 are covered by current passing source-refusal, rollback and identity-refusal cases. Criterion 5 has both map-check failure directions and live-tree green. Smoke helper and lane deletion are covered. Criterion 1's existing-target exactness and criterion 6's downstream consumption remain blocked as above.
- No AREA.md changes or lesson removals. Changed behavior docs opened: skill dispatch, whole-skill-review, finalize/promote-deliverable, blueprint handoffs, diff-vs-prior-run and docs/diff-resolution.md. New promotion docs describe the script/map but inherit the unfulfilled exact-destination claim in F1.

## F1 probe command

Run from the leaf worktree after the setup above:

```bash
bun -e '
import {mkdtempSync,writeFileSync,readdirSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {seedRun,overlayAll,overlayOutput,SITE} from "./.claude/hooks/tests/fixtures/backlink-audit-spine/replay.ts";
const root=mkdtempSync(join(tmpdir(),"promotion-B-"));
const scripts=resolve(".claude/skills/test-audit-backlink-portfolio/scripts");
const preload=resolve(".claude/hooks/tests/fixtures/backlink-audit-spine/scripts/no-network.ts");
const run=(script,args)=>{const r=Bun.spawnSync(["bun","--preload",preload,join(scripts,script),...args]); console.log(JSON.stringify({script,status:r.exitCode,stdout:r.stdout.toString().trim(),stderr:r.stderr.toString().trim()})); if(r.exitCode!==0) throw new Error(script+" failed");};
try {
const {runRoot,manifestPath}=seedRun(root);
run("rebuild-analysis-inputs.ts",["--manifest",manifestPath]);
run("service-page-coverage.ts",["--manifest",manifestPath,"--shared-pack-root",".temp/backlink-spine-capture/absent-pack"]);
overlayAll(runRoot,root);
for(const rel of ["unit-outcomes.json","unit-outcomes.json.lock"]) overlayOutput(runRoot,rel,root);
run("check-analysis-completion.ts",["--run-root",runRoot]);
run("promote-deliverable.ts",["--manifest",manifestPath]);
const target=join(root,".spec/shared/deliverables/seo/backlink-portfolio-audit",SITE);
writeFileSync(join(target,"extra-report.json"),"{}\n");
run("promote-deliverable.ts",["--manifest",manifestPath]);
console.log(JSON.stringify({destinationEntries:readdirSync(target).sort(),actualCount:readdirSync(target).length}));
} finally {rmSync(root,{recursive:true,force:true});}
'
```

## Test-Change trailers

Path classification checked against installed repository `src/test-files.ts`. Trailer list in base..HEAD, grouped by commit:

- `8fcf33bd7`: `.claude/hooks/tests/backlink-audit-spine.test.ts adds the four promotion-stage cases; no existing case or fixture changed`; `.claude/skills/test-audit-backlink-portfolio/test/promotion-map.test.ts is new with fixtures under test/fixtures/promotion-map/`. Adds proofs. No deletion/change of a pre-existing regression expectation.
- `79b20270e`: `.claude/hooks/tests/backlink-audit-spine.test.ts moves promotion out of the shared helper and asserts rollback restores promote-start state per Linux rename(2) semantics; no existing expectation changed`. Despite that last phrase, new frozen proof setup/expectations were corrected. Justified by brief criteria 2/3: refusal must precede any destination change and rollback must restore the state at promotion start, including the planted directory. The original helper itself promoted, contradicting the refusal scenario. Earlier existing spine cases remain intact.
- `8c93ec9b7`: `.claude/skills/test-audit-backlink-portfolio/test/promotion-map.test.ts expectation follows the fixture's run-root path; no existing expectation changed`; `.claude/skills/test-audit-backlink-portfolio/test/fixtures/promotion-map/unmapped-declared-output/subroutines/analysis/extra-report.json declares the output at the run root instead of analysis/`. The first does modify the new fixture expectation. Its source is plan D4's explicit analysis/** exclusion, which made the original fixture incompatible with criterion 5's unmapped-and-not-excluded outcome. The second cites a nonexistent path, corrected by the following trailer-only commit. Current tests after the correction are green.
- `48e2a92fb`: `.claude/skills/test-audit-backlink-portfolio/test/fixtures/promotion-map/unmapped-declared-output/subroutines/analysis/extra-report.md declares the unmapped output at the run root instead of analysis/ so the exclusion prefix cannot mask it`. Correct fixture path and same plan D4 source. No fixture bytes changed after the reported green proof.

No additional Nit or Operator action. No live mutation, credential or outside call was required for this review.

## 2026-10-14 check.repair

Handed-off head: `48e2a92fb208004ca0d0b58f8f6cb7980f0bb424`, unchanged from the reviewed head. Worktree clean. State is check.repair. Only review-B.md exists in the leaf; attempted read of review-A.md returned ENOENT. Read all three available Fixes and the report's unchanged criterion-6 limitation.

F2 remains missing evidence machinery: no next-stage consumer replay consumes the promoted pack, as brief criterion 6 and the binding second-audit proof require. Per check-issue's explicit check.repair rule, this is the stop's cause, rather than an item to repair or hand to A. F3's current agent-review recording also remains absent. F1 remains unrepaired because the evidence-machinery stop ends this pass.

No code or tests changed, no commits made, and no checks rerun. There is no repaired head to verify. Required phase command:

```bash
akrogon phase promotion-script failed --reason "criterion 6 red: missing next-stage consumer replay of the promoted pack; see review-B.md F2" --slot B
```


## 2026-10-14 check.review after D12 and implementation pass 2

Base: `6b835b104260d839fb762d6ccf6998a56e59a1f5`.
Prior reviewed head: `48e2a92fb208004ca0d0b58f8f6cb7980f0bb424`.
Reviewed head: `59a4b9d6af2778edbdea008b4ba347e77b5f52f3`.
Verdict: **fix** (F4 only).

Reviewed the changes since the prior head, the amended brief/design D12, plan's implementation-pass-2 note, current report and current printed config. No rebase or branch refresh is recorded. The skill was edited since the prior pass and was reread. No code edits or commits. No current peer review intentionally read or consulted. A broad evidence search incidentally returned one line from an older `implementation/review-A.md`; it was not used to reach this verdict.

### Earlier findings

- F1 resolved: `af3014c55` adds the red reproduction and `5c072f824` rejects unexpected destination names inside the rollback-protected flip. Report records red before the fix and green afterward. The current real CLI test refuses the extra entry and restores the destination tree. The HALT is documented in finalize/promote-deliverable.md.
- F2 resolved by the operator's D12 amendment, reflected in current brief criterion 6 and design: downstream second-audit consumption belongs to prior-pack-diff. This leaf's spine proves the four prior-read files at the canonical destination and deletes the old smoke file/lane. The older report sections and plan table retain historical wording, but the dated amendment and current brief define the accepted scope.
- F3 resolved: review-promote recording session `ca4c0c55-1887-4ee9-a5c5-242e3b53e7cf` captures one real Skill dispatch on route=review. The child transcript's injected content contains the changed whole-skill-review instructions, followed by a Read of finalize/promote-deliverable, a Bash call of the actual promotion script, its exit 0 JSON summary, destination listing, and written review log. It was captured against consumer revision `a3a7766777dca4b6390eca32ccf4f75beb0b0f68`, which includes the current promotion fix and review instructions. New spine replay compares all nine produced files with the real session's recorded pack. The report records absent-recording red before the capture. The trailer-only final commit changes no proof input.

### F4: Cheap promotion checks are reachable only through merge verification

Location: `package.json` scripts `framework:verify:cheap`, `framework:verify:fast`, `framework:verify:rest-b`; current `akrogon config` checks.cheap and merge_checks.verify.

Real source/check trace: every leaf now runs the printed checks.cheap command, which invokes `bun run framework:verify:cheap`. That script reaches neither `hooks:selftest` (owning the spine) nor `test:backlink-promotion-map`. Full `framework:verify`, used by merge_checks.verify, reaches both. Live script-graph listing:

```text
framework:verify:cheap -> hooks:selftest False
framework:verify:cheap -> test:backlink-promotion-map False
framework:verify -> hooks:selftest True
framework:verify -> test:backlink-promotion-map True
```

Consequence today: the normal pre-merge check path can pass without executing the new destination repair, current recorded review replay, or promotion-map drift check. B's manual green focused run proves this head, but leaves subsequent promotion edits unguarded by that check path. The repair adds a changed promotion script exercised by merge verification and new cheap replay cases while leaving them outside checks.cheap.

Check/gap hit: check-issue's explicit rule requires a cheap check of a changed merge-checked script to be routed through a command checks already runs when a script edit in the leaf can do so. Both focused commands take less than a second combined here. `package.json` is already an owned surface of this leaf, so wire the focused spine and promotion-map commands through framework:verify:cheap without adding the entire hooks:selftest suite. This is a doable script-wiring Fix, not an operator configuration action. Keep existing full verification paths.

### Current verification

- Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`, exit 0, no dependency changes.
- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts`: exit 0, 18 pass / 0 fail, 160 assertions, including F1 refusal/rollback and both review-recording cases.
- `bun run test:backlink-promotion-map`: exit 0, 4 pass / 0 fail, 12 assertions.
- Code/test/fixture/config tree matches the report's proof head `2ade7076e` exactly (`git diff --name-only 2ade7076e..HEAD` empty).
- Required printed checks.cheap command rerun because the report named its latest wrapper run verify instead of cheap. Run `64bdb47c-0c16-4246-b14a-406cb786cdcd`; terminal result recorded below.
- No AREA.md changes, deleted lessons or changed earlier test expectations in this repair. Current changed behavior documentation opened and compared with the implementation.

### New Test-Change trailers and judgments

All trailers since the prior reviewed head are listed verbatim below. `af3014c55` cites F1's real CLI reproduction and criterion-1 exact destination contract. `a3a776677` cites the standing recording rule plus D12. The `59a4b9d6a` trailer-only commit cites D12 for the new recording and driver paths. These additions are justified as a batch of new evidence, with no replacement/deletion of earlier recordings or assertions. The earlier base..48e2a92 trailers and judgments remain above.

- `af3014c554` Test-Change: .claude/hooks/tests/backlink-audit-spine.test.ts adds the F1 reproduction case; review-B F1 real-CLI probe (seeded run through promote-deliverable.ts with a planted extra destination file exits 0 leaving ten entries)
- `a3a7766777` Test-Change: .claude/hooks/tests/backlink-audit-spine.test.ts adds the two design-D12 review-recording replay cases; standing-design recording rule in design.md requires one real claude -p run of the changed review stage replayed by a blocking check
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/captures/posttool-toolu_01EzVYoegYvfn1pHMQm7xg7N.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/captures/pretool-toolu_01EzVYoegYvfn1pHMQm7xg7N.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/captures/subagentstop-a95c9ef23a4bceac9.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/handoff.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/clustered-anchors.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/competitor-benchmark.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/coverage-findings.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/diff.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/link-grades.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/shares.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/source-citation-client.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/source-citation-team.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/validation-pass-1-client.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/validation-pass-1-team.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/classification.csv design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/cluster.csv design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/competitor-benchmark.csv design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/disavow-cumulative.txt design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/disavow-tld-aggressive.txt design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/disavow.txt design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/findings.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/manifest.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/pass-2-note-client.md design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/pass-2-note-team.md design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/raw/anchors.csv design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/raw/backlinks.csv design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/raw/competitors/fixture-rival-test/anchors.csv design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/raw/competitors/fixture-rival-test/backlinks.csv design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/raw/competitors/fixture-rival-test/manifest.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/raw/competitors/fixture-rival-test/referring-domains.csv design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/raw/referring-domains.csv design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/raw/toxic-links.csv design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/raw/toxic-links-summary.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/report-client.md design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/report-team.md design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/unit-outcomes.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/unit-outcomes.json.lock design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/meta.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/classification.csv design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/cluster.csv design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/competitor-benchmark.csv design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/diff.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/findings.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/link-grades.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/report-client.md design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/report-team.md design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/toxic-links-summary.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/return.txt design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/review-log.md design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/session.json design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/transcript-child.jsonl design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed
- `59a4b9d6af` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-review.ts design D12: new review-route recording/driver for the changed agent stage; no existing expectation changed

No Nits or Operator actions in this pass. No live capture rerun was needed, and no outside mutation or credential access occurred.

Required checks.cheap terminal result: run `64bdb47c-0c16-4246-b14a-406cb786cdcd` completed with exit 0. All stages completed. This confirms the current command is green but does not resolve F4's missing promotion-test wiring.
Log: `implementation/check-cheap-1792002467482-797397.log`.

Phase result: `akrogon phase promotion-script check.repair --slot B --verdict fix` returned `moved check.repair`.


## 2026-10-14 check.repair: F4

Reviewed head: `59a4b9d6af2778edbdea008b4ba347e77b5f52f3`.
Repaired head: `4f47784e41dde953cd690539c1a8fbb0edaf7943`.
Commit: `4f47784e4` — fix(backlink): run promotion proofs in cheap verification.

F4 repaired in package.json only: added `test:backlink-audit-spine` running the existing focused spine file, and appended that lane plus the existing `test:backlink-promotion-map` to framework:verify:cheap. Existing full verification paths remain. No test assertions, fixtures, recordings or product code changed. Package.json does not match the test-file path rule, so no Test-Change trailer is required. This is a command-wiring fix, verified by before/after reachability and execution, with no added test machinery.

Before, on the reviewed head: the reachability command below exited 1 and printed both test paths as MISSING. After, with the committed package.json content: it exited 0 and printed both paths as reachable.

```bash
python - <<'PY'
import json
from pathlib import Path
scripts=json.loads(Path('package.json').read_text())['scripts']
def commands(name, seen):
 if name in seen:return []
 seen.add(name)
 command=scripts[name]
 return [command]+[child for token in command.split() if token in scripts for child in commands(token,seen)]
reachable=commands('framework:verify:cheap',set())
for path in ['.claude/hooks/tests/backlink-audit-spine.test.ts','.claude/skills/test-audit-backlink-portfolio/test/promotion-map.test.ts']:
 found=any(path in command for command in reachable)
 print(path, 'reachable' if found else 'MISSING')
if not all(any(path in command for command in reachable) for path in ['.claude/hooks/tests/backlink-audit-spine.test.ts','.claude/skills/test-audit-backlink-portfolio/test/promotion-map.test.ts']):
 raise SystemExit(1)
PY
```

Verification after the final edit, before the commit (commit made no further content changes):

```bash
akrogon run-check --name cheap -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify:cheap'\'''
```

Run `a3c907ba-d9be-45ba-8159-bbe3828a153f` completed with exit 0. Log: `implementation/check-cheap-1792002616953-877017.log`. It executed the existing map proof (4 pass / 0 fail) and existing spine proof (18 pass / 0 fail) through the repaired cheap command, including all criterion proofs affected by the package configuration change. These are planned proofs written by A, not new tests written by B. Other cheap stages passed. No akrogon verify or merge_checks run in this repair pass.

All current Fixes resolved. No Handed to A items, open operator actions or Nits. Worktree clean after the single F4 commit.
Phase result: `akrogon phase promotion-script merge --slot B` returned `moved merge`.

## 2026-10-14 merge: solo attempt 0330ca03-f48d-4b0f-b6c8-89466a69cdbf

Prior reviewed/repaired head: `4f47784e41dde953cd690539c1a8fbb0edaf7943`.
Old base: `6b835b104260d839fb762d6ccf6998a56e59a1f5`.
Fetched rebase target origin/main: `3008d9008bf73b20cba2d208b96dd3b945db2534`.
Resolved head: `e91cf977d4d0784fee58313acf4dfaf0f469b3ea`.

Rebased manually as requested by the solo prompt. Two package.json conflicts: preserved main's current rest-b lanes (including backlink-pack-selection and upstream removals) and replaced promotion-smoke with promotion-map; preserved main's cheap command (including the upstream hooks:parity removal) and appended the two F4 focused proof lanes. No test expectations or recordings changed. All other leaf commits replayed cleanly.

Computed and inspected `git range-diff --no-color 6b835b104260d839fb762d6ccf6998a56e59a1f5..4f47784e41dde953cd690539c1a8fbb0edaf7943 3008d9008bf73b20cba2d208b96dd3b945db2534..e91cf977d4d0784fee58313acf4dfaf0f469b3ea` before verification. Saved output: `implementation/merge-range-diff-0330ca03.txt`. The changed hunks are the described package command conflict resolutions. Re-removal helper beside installed akrogon returned `none`. Worktree clean.

### Rejected merge verification

Command: `akrogon verify --attempt 0330ca03-f48d-4b0f-b6c8-89466a69cdbf`.
Outer run: `94c07f3a-4817-4188-90d9-c547cbac4f71`, exit 1, complete terminal result `verify merge e91cf977d4d0784fee58313acf4dfaf0f469b3ea: red`.
Rebase target: `3008d9008bf73b20cba2d208b96dd3b945db2534`.
Tested head: `e91cf977d4d0784fee58313acf4dfaf0f469b3ea`.
Fresh verify checkout: `/home/ivan/.akrogon/worktrees/framework/verify-ee67e419-1b85-40aa-99d2-777e59c158da` (managed by verify).
Setup passed, log: `implementation/check-setup-1792002739222-976066.log`.
Failing merge command, exactly as configured:

```bash
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Child run: `af57967b-8629-4d48-9080-b49e334aefbd`, exit 1.
Log: `implementation/check-verify-1792002841643-976066.log`.
Fast stage failed; core stage did not run. Map checks pass. Spine: 17 pass / 1 fail in cheap and the same unit fails under hooks:selftest. Selftest: 3767 pass / 3 fail. These failures have direct causes in the leaf's additions, so the no-cause retry does not apply. No claim of a base defect. No push or merged --check attempted.

### F5: Current review recording replay fails in the fresh verification checkout

Unit: `backlink-audit-spine promotion stage > the promote script reproduces the recorded review session's pack byte-for-byte`.
Location: `.claude/hooks/tests/backlink-audit-spine.test.ts:481`.
Real source: the mandatory fresh-checkout merge verifier runs this leaf's replay case. Its first recorded-pack comparison differs for report-team.md; this is not a handcrafted input or a hypothetical failure.
Consequence/check: the required current D12 recording/replay proof fails on the final integrated head, so a green run in the original worktree is insufficient. Diagnose the differing bytes/path binding and preserve the real boundary proof. Any correction of the expectation belongs to A, not B at merge.
Log trace: lines 594-613 and 771-783.

```text
error: expect(received).toEqual(expected)
- "equal": true
+ "equal": false
  "file": "report-team.md"
at backlink-audit-spine.test.ts:481:10
```

### F6: Added cheap lanes conflict with the mandatory alias expectation

Unit: `verify-aliases > framework:verify:fast is cheap plus hooks:selftest, and cheap is exactly the baseline`.
Location: `.claude/hooks/tests/verify-aliases.test.ts:267`.
Real source: mandatory hooks:selftest reads the current package.json. F4's new promotion lanes make framework:verify:cheap differ from the literal fastBaseline expected by this test.
Consequence/check: full merge verification fails, despite the cheap command itself passing outside this integration check. Preserve F4's intended pre-merge promotion coverage and resolve the alias contract using the test-proof rules. If the old expectation is wrong, A must cite the accepted outcome it contradicts and correct it. B cannot change a test expectation at merge.
Log trace: lines 6828-6839.

```text
error: framework:verify:cheap body
Expected: ... test:backlink-toxicity-spam-kits
Received: ... test:backlink-toxicity-spam-kits test:backlink-promotion-map test:backlink-audit-spine
at verify-aliases.test.ts:267:5
```

### F7: Capture driver violates the fixture construction check

Unit: `fixture lane has no direct control-root spec construction`.
Location: `.claude/hooks/tests/hooks-selftest-hermeticity.test.ts:83`, matching new `fixtures/backlink-audit-spine/scripts/capture-review.ts:56`.
Real source: mandatory fixture-lane audit scans this leaf's new capture driver and flags PACK_REL's direct `path.join(".spec"` construction.
Consequence/check: the hermeticity check is red. Follow the repository's sanctioned consumer/fixture path construction rather than weakening the check. No assertion correction by B at merge.
Log trace: lines 5456-5470.

```text
error: live .spec construction found: [{"file":".claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-review.ts","line":56,"source":"path.join(\".spec\""}]
Expected: true
Received: false
at hooks-selftest-hermeticity.test.ts:83:97
```

Returning all three red units to A through check.fix under the merge skill's red-check ending, with the required rejected command/base/head evidence above. No test expectations, recordings or code repaired in this merge pass beyond the documented rebase resolutions. The completion owner's epic leaf briefs were gathered, but nothing completed and no broadcast is due.
Phase result: `akrogon phase promotion-script check.fix --slot B --attempt 0330ca03-f48d-4b0f-b6c8-89466a69cdbf` returned `moved check.fix`.

## 2026-10-14 check.review: repair after rejected merge 0330ca03

Prior reviewed merge head: `e91cf977d4d0784fee58313acf4dfaf0f469b3ea`.
Current base: `3008d9008bf73b20cba2d208b96dd3b945db2534`.
Reviewed repair head: `d2322bac515f879049fa371f6b7cebb405cccda3`.
Verdict: **fix**, F8 only.

Reviewed only e91cf977d..d2322bac5: the anchored capture pack path, alias baseline additions and refreshed real review recording. No branch refresh occurred in this repair, so no new range-diff is required. Current skill/config and prior merge rejection were used. No code edits or commits.

### Earlier red units

- F5 repair validated: review-promote input now exactly matches the union of current analysis-happy input/output, byte-for-byte, with no extra paths. Fresh real review session `deba0089-2c16-4b80-b350-ee924a2c4fe8` was captured at repair revision `8abfd226b50191f511fe536fd6a06dc7f62d6ff9`. The transcript shows the actual promotion CLI call; its pack is replayed with all original equality assertions intact. Spine case now green. This replaces stale evidence after the real upstream analysis recording changed in `267fd2bda`, rather than changing expected product behavior.
- F6 repair validated: fastBaseline includes the two legitimate F4 proof lanes. This expectation change cites the standing design and F4 requirement for cheap pre-merge proofs. Existing baseline lanes and closure/integration assertions remain. Alias tests pass.
- F7 repair validated: packAbs anchors construction to consumer.root, and path.relative supplies the same handoff-relative destination. All uses reference that shared function. Hermeticity test passes. No product behavior or documented destination changed.

### F8: Required rejected-command replay and report evidence are missing

Location: `implementation/report.md`, check.fix round 2 Proofs.

The preceding merge failed the full `bun run framework:verify` command. The current report gives focused tests and `akrogon run-check --name verify` on checks.cheap. Its referenced `check-verify-1792003355031-1514685.log` contains only framework:verify:cheap lanes. Naming that wrapper verify does not replay the rejected full command. The latest cheap log likewise proves cheap only. The report does not record the rejected command and arguments together with the rejected base/head and rerun base/head/result as required after a red merge ending.

Real source/consequence: mandatory full merge verification previously failed on this leaf's integrated repair head. Focused green tests do not establish that the full command now completes, including stages that did not run after the earlier fast-stage failure. This is a material verification/report gap introduced by this repair handoff, not a new product defect or a demand for new proof machinery.

Check/gap hit: check-issue's re-check rule explicitly requires the check.fix report to carry replay evidence after a red merge ending and treats missing evidence as a Fix. Run the same full rejected command through the allowed verification entry point and record its command/arguments, rejected base `3008d9008bf73b20cba2d208b96dd3b945db2534` / head `e91cf977d4d0784fee58313acf4dfaf0f469b3ea`, rerun base/head and terminal result with logs. A's check.fix after a red merge is the skill-authorized pass to replay that merge command. Existing verifier machinery is present; this finding is not a missing-machinery stop.

Rejected configured command, retained from the merge review:

```bash
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

### Current verification

- Setup under the install lock succeeded, with no dependency changes.
- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests/hooks-selftest-hermeticity.test.ts ./.claude/hooks/tests/verify-aliases.test.ts`: exit 0, 41 pass / 0 fail, 235 assertions on the current head. This confirms the three targeted repairs, without replacing the missing full replay.
- Current required cheap evidence reused from `implementation/check-cheap-1792003354261-1514983.log` and the report's latest green cheap run. These runs follow the current fixture/test/helper edits. No tests were skipped, filtered or disabled.
- Fresh recording inputs were compared to the actual current upstream recording files with Python: changed/missing paths `[]`, extra paths `[]`.
- No AREA.md changes or lesson removals. No documented product behavior changed in the repair.

### Repair Test-Change trailers

The new trailers are listed below. `8abfd226b`'s expectation extension is justified by F4's accepted required wiring, and its driver change by the observed F7 fixture audit. `d2322bac5`'s recording replacements are judged as one fresh-capture batch against the actual changed upstream analysis recording and D12. Original byte-equality assertions and past regression tests remain intact. Earlier trailer lists above cover the rest of the leaf.

- `8abfd226b5` Test-Change: .claude/hooks/tests/verify-aliases.test.ts extends fastBaseline with the two promotion lanes; source is the standing-design rule that every leaf proof must be reachable from a blocking check plus review-B F4 requiring these proofs before merge
- `8abfd226b5` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-review.ts anchors pack construction under consumer.root per the fixture hermeticity check in hooks-selftest-hermeticity.test.ts
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/captures/posttool-toolu_01EzVYoegYvfn1pHMQm7xg7N.json re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/captures/posttool-toolu_01TJvfzVyNtfeufogsm6APP9.json re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/captures/pretool-toolu_01TJvfzVyNtfeufogsm6APP9.json re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/captures/subagentstop-a703c0b6536183f84.json re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/captures/subagentstop-a95c9ef23a4bceac9.json re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/competitor-benchmark.json re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/coverage-findings.json re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/link-grades.json re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/source-citation-client.json re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/source-citation-team.json re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/validation-pass-1-client.json re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/validation-pass-1-team.json re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/competitor-benchmark.csv re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/disavow-tld-aggressive.txt re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/disavow.txt re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/findings.json re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/manifest.json re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/pass-2-note-client.md re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/pass-2-note-team.md re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/raw/toxic-links-summary.json re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/report-client.md re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/report-team.md re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/meta.json re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/competitor-benchmark.csv re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/findings.json re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/link-grades.json re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/report-client.md re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/report-team.md re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/toxic-links-summary.json re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/return.txt re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/review-log.md re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/session.json re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch
- `d2322bac51` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/transcript-child.jsonl re-recorded under design D12 after the analysis-happy re-capture (267fd2bda); captured session ca4c0c55 was superseded by a new real claude -p review dispatch

No Nits or Operator actions. No full merge-check rerun by B during this review.
Phase result: `akrogon phase promotion-script check.repair --slot B --verdict fix` returned `moved check.repair`.

## 2026-10-14 check.repair: F8 handoff

Current head: `d2322bac515f879049fa371f6b7cebb405cccda3`, unchanged from the latest re-check. Worktree clean. Read the latest reviewed Fix and report: F8 remains the only open Fix, and the report still records only cheap verification after the rejected full merge command.

### Handed to A

- F8 — the check-issue rule reserves the replay of a merge_checks command outside merge to A's check.fix pass after a red merge ending. B's check.repair expressly does not run merge_checks or akrogon verify. A must replay the rejected full verification command through the permitted entry point and record command/arguments, rejected base/head, rerun base/head, terminal result and logs in implementation/report.md. This existing-runner verification gap is not missing proof machinery and requires no new test expectation or live authorization.

No other doable Fix remains. F1-F7 were already resolved and verified. No code/test/report changes or commits, no repeated tests, no Operator actions or Nits. Passing focused/cheap evidence from the preceding re-check is retained because inputs are unchanged.

Phase result: `akrogon phase promotion-script check.fix --slot B` returned `moved check.fix`.


## 2026-10-14 merge: solo attempt 280c513c-93ad-4282-a142-78720c91dd10

Prior reviewed head: `d2322bac515f879049fa371f6b7cebb405cccda3`.
Old base: `3008d9008bf73b20cba2d208b96dd3b945db2534`.
Fetched rebase target: `57d386df7adc1dcc994a1d56724d46b30faac393` (origin/main).
Resolved head: `5edecf6396fd41414a71f97c899ef06c91859cd6`.

Solo rebase conflicts resolved in package.json and verify-aliases.test.ts by retaining both true sides: kept main's current rest-b lane (disavow-tail moved to cheap), replaced promotion-smoke with promotion-map, kept both upstream disavow cheap lanes, and appended both promotion cheap lanes. The alias baseline retains both disavow and promotion entries. No test expectation was corrected beyond merging the existing true additions. All other changes are clean replay/context changes.

Computed and inspected `git range-diff --no-color 3008d9008bf73b20cba2d208b96dd3b945db2534..d2322bac515f879049fa371f6b7cebb405cccda3 57d386df7adc1dcc994a1d56724d46b30faac393..5edecf6396fd41414a71f97c899ef06c91859cd6` before checks; saved to `implementation/merge-range-diff-280c513c.txt`. Re-removal helper returned `none`. Worktree clean.

The operator has restarted this leaf directly in merge with a new attempt after the previous incomplete replay. Prior incomplete/base logs are not accepted as green evidence or a base-defect classification. This attempt runs fresh full verification under the current merge receipt gate.

### Rejected verification for attempt 280c513c

Command: `akrogon verify --attempt 280c513c-93ad-4282-a142-78720c91dd10`.
Outer run: `e868103e-3369-4e27-b245-9ec4a5d1a4c5`, completed with exit 1.
Rebase target: `57d386df7adc1dcc994a1d56724d46b30faac393`.
Tested head: `5edecf6396fd41414a71f97c899ef06c91859cd6`.
Fresh checkout: `/home/ivan/.akrogon/worktrees/framework/verify-128a496b-dd3a-4513-badf-288920d6d9e7`, managed by verify.
Setup passed: `implementation/check-setup-1792009010614-1827943.log`.
Failing configured command, including arguments:

```bash
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Child run: `aea4845b-86da-4926-8a0b-8938e6122851`, exit 1.
Log: `implementation/check-verify-1792009116922-1827943.log`.
Terminal result: `verify merge 5edecf6396fd41414a71f97c899ef06c91859cd6: red`.
Fast stage red, core stage not run. Both cheap's focused spine and hooks:selftest fail on the same four promotion cases. Selftest: 3714 pass / 4 fail. No unrelated failing unit or timeout was observed. The failure directly involves this leaf's promotion proof helper, so no no-cause retry or base run applies.

### F9: Promotion spine skips the newly integrated real disavow writer

Location: `.claude/hooks/tests/backlink-audit-spine.test.ts`, `seededRunThroughCompletion`, `spineThroughOverlay`, and upstream `spineThroughDisavow`; replay.ts `DETERMINISTIC_OWNED`.

Real source: the mandatory fresh-checkout merge verifier runs this leaf's promotion cases on the integrated audit spine. Main now reruns build-disavow.ts as the real writer of `raw/toxic-links-summary.json`; replay.ts correctly excludes this deterministic-owned output from overlayAll. The promotion helper still calls spineThroughOverlay, stopping before spineThroughDisavow invokes that writer. It proceeds through completion with no toxic summary file, then the real promotion CLI refuses its missing mapped source.

Observed output at the happy case, line 434:

```text
Expected: "0: "
Received: "1: HALT: missing-source-artifact: raw/toxic-links-summary.json"
```

Other failing units (all in backlink-audit-spine promotion stage):

- `a failure after a destination change restores the prior pack` — first promotion exits 1 rather than 0, line 476.
- `a destination entry outside the promoted nine refuses and restores the pack` — first promotion exits 1 rather than 0.
- `the promote script reproduces the recorded review session's pack byte-for-byte` — promotion exits 1 rather than 0.

Consequence/criteria: the integrated real writer output does not reach this leaf's promotion stage, so criteria 1/3/6 and the required current spine proof are not green. Preserve the real writer chain and mapped bytes rather than restoring a fabricated or overlaid copy of its output. The recording/replay must remain valid after the actual upstream stage runs. This needs the proof helper's integration repaired; a simple re-record alone cannot make a skipped writer run. No test expectations corrected by B at merge.

Returning the failed full command and F9 to A's check.fix under the merge skill's red-check ending. No product/test/recording edits in this merge pass beyond the documented rebase conflict resolutions. No push, merged --check or broadcast attempted.
Phase result: `akrogon phase promotion-script check.fix --slot B --attempt 280c513c-93ad-4282-a142-78720c91dd10` returned `moved check.fix`.


## 2026-10-14 check.review: F9 repair after merge attempt 280c513c

Prior reviewed merge head: `5edecf6396fd41414a71f97c899ef06c91859cd6`.
Base: `57d386df7adc1dcc994a1d56724d46b30faac393`.
Reviewed repair head: `b80224fc1d061d421f3792b564912a521db6aa47`.
Verdict: **fix**, F8 remains open for the latest rejected merge.

Read current report and repaired test/recording diff. The skill was edited since the prior review and was reread. No new branch refresh is recorded, so review scope is 5edecf639..b80224fc1 and no new range-diff is required. Worktree clean, no code edits or commits, no peer review consulted.

### F9 resolved

seededRunThroughCompletion now invokes spineThroughDisavow, preserving the real upstream builder and creating raw/toxic-links-summary.json before promotion. The original nine-file source-byte and run-tree assertions remain. The new review recording comes from real Claude Code session `0c84865e-a3e1-42f3-9382-fcf408566cfe`, captured at repaired revision `4a38bade58b8120efd2eab8d3cefb1c4864bba38`. It contains the current integrated input paths, including the source-topicality builder input. The current spine tests reproduce its pack and all four previously failed promotion cases are green. The previous merge supplies fail-before evidence at the actual promotion CLI.

The new TIME_VARYING_OWNED.includes(dest) branch uses destination names whereas the upstream list contains the raw/ source path. On the current real input it remains false and exact byte comparison still passes: the summary carries a deterministic generated_at from the run's recorded pull time. Therefore this edit does not weaken the currently executed assertion or introduce a demonstrated failing outcome. No additional Fix is claimed for the unused normalization branch.

### F8: Required full rejected-command replay is still absent

The latest report's check.fix round 4 records spine/map and checks.cheap only. Latest logs `implementation/check-cheap-1792009423974-2336985.log` and `implementation/check-cheap-1792009470472-2389720.log` are cheap runs. Neither replays the full merge command rejected at attempt 280c513c. The report also lacks that exact command/arguments and a completed full replay's base/head/result.

This is the same F8 verification obligation, applied to the latest rejected merge. It is material because the rejected full command did not reach core after its fast stage failed. The current targeted proof validates F9, but does not prove that full command now completes. The explicit check-issue re-check rule after a red merge ending requires this evidence. Existing machinery is present, so this is a missing replay/report, not a missing-machinery stop. No new product Fix or scope expansion is introduced.

Required evidence references: rejected base `57d386df7adc1dcc994a1d56724d46b30faac393`, rejected head `5edecf6396fd41414a71f97c899ef06c91859cd6`, rejected log `implementation/check-verify-1792009116922-1827943.log`; rerun base/head and terminal result/logs must accompany replay of the exact full configured command already quoted in the merge entry above. A's check.fix after the red merge owns this replay under the skill's runner rule. A cheap command named verify is not the full replay.

### Verification and documentation

Current required checks.cheap evidence reused from `implementation/check-cheap-1792009470472-2389720.log`: all stages complete green, spine 19 pass / 0 fail, map 4 pass / 0 fail, after the current test/helper/recording changes. Earlier log `check-cheap-1792009423974-2336985.log` corroborates the same cases. No skipped, filtered or disabled planned proof. No need to rerun these unchanged green inputs during this review. No full merge_checks run by B.

No AREA.md or lesson changes. No documented product behavior changed: this repair restores the test's real-writer chain. Old recording data was replaced as a fresh real-session batch, justified by the changed upstream integrated writer and D12, with no handcrafted expected pack or removed regression test.

### New Test-Change trailers

`4a38bade5` cites the actual F9 refusal to justify calling the missing upstream writer. The timestamp-normalization addition is currently inactive as explained above. `b80224fc1` cites D12 and the same integrated-spine source for the fresh recording batch. Exact trailers follow; earlier entries cover the rest of base..HEAD.

- `4a38bade58` Test-Change: .claude/hooks/tests/backlink-audit-spine.test.ts routes seededRunThroughCompletion through spineThroughDisavow and applies the TIME_VARYING_OWNED comparison; source is merge attempt 280c513c's fresh-checkout red 'HALT: missing-source-artifact: raw/toxic-links-summary.json' on the integrated upstream writer
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/captures/posttool-toolu_01Ghobigoh3DADQPh4Kh3MKF.json re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/captures/posttool-toolu_01TJvfzVyNtfeufogsm6APP9.json re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/captures/pretool-toolu_01Ghobigoh3DADQPh4Kh3MKF.json re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/captures/subagentstop-a703c0b6536183f84.json re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/captures/subagentstop-abc3fe0568be35109.json re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/competitor-benchmark.json re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/link-grades.json re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/source-citation-client.json re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/source-citation-team.json re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/source-topicality-findings.json re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/validation-pass-1-client.json re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/analysis/validation-pass-1-team.json re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/competitor-benchmark.csv re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/disavow-cumulative.txt re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/disavow-tld-aggressive.txt re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/disavow.txt re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/findings.json re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/manifest.json re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/pass-2-note-client.md re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/pass-2-note-team.md re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/raw/toxic-links-summary.json re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/report-client.md re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/input/report-team.md re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/meta.json re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/competitor-benchmark.csv re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/findings.json re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/link-grades.json re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/report-client.md re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/report-team.md re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/pack/toxic-links-summary.json re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/return.txt re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/review-log.md re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/session.json re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)
- `b80224fc1d` Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/review-promote/transcript-child.jsonl re-recorded under design D12 on the integrated disavow spine (merge attempt 280c513c F9)

No Nits or Operator actions held.

Phase result: `akrogon phase promotion-script check.repair --slot B --verdict fix` returned `moved check.repair`.


## 2026-10-14 check.repair: F8 after F9 resolution

Head: `b80224fc1d061d421f3792b564912a521db6aa47`, unchanged from the latest re-check. Worktree clean. F9 is resolved. F8 is the only open Fix; report still records only cheap verification following rejected merge attempt 280c513c.

### Handed to A

- F8 — check-issue explicitly reserves replay of a merge_checks command outside merge to A's check.fix after a red merge ending; B's check.repair runs neither akrogon verify nor merge_checks. Replay the exact full command rejected at attempt 280c513c and record command/arguments, rejected base/head, rerun base/head, terminal result and exact log path in implementation/report.md. Rejected base: `57d386df7adc1dcc994a1d56724d46b30faac393`; rejected head: `5edecf6396fd41414a71f97c899ef06c91859cd6`; current repair head: `b80224fc1d061d421f3792b564912a521db6aa47`. The full rejected command and log are in this review's merge-attempt entry. A cheap run, even named verify, does not resolve this finding.

No other doable Fix, open Operator action or Nit. Existing full verifier machinery is available, so no missing-machinery failed stop applies. No code/report/test edits or commits. No tests repeated because the current green focused/cheap inputs are unchanged.

Phase result: `akrogon phase promotion-script check.fix --slot B` returned `moved check.fix`.


## 2026-10-14 check.review: F8 replay evidence handoff

Base: `57d386df7adc1dcc994a1d56724d46b30faac393`.
Reviewed head: `b80224fc1d061d421f3792b564912a521db6aa47`.
Prior reviewed head: identical. Verdict: **ready for merge verification**.

No code, test, helper, fixture or runner diff since the prior review. Inspected the report's new check.fix round 5 and actual full replay log `implementation/check-verify-1792010041702-2539327.log` (run `53bf46f8-12c1-4e1a-879d-2a4be76d25ae`). No new Test-Change trailers or branch refresh, so no new range-diff. No code edits or commits by B.

F8's missing replay/report evidence is resolved: the report now quotes the rejected configured command and arguments, identifies rejected base/head and rerun base/head, names the log and explicitly reports an incomplete result. The exact rejected command was replayed on the repair head. Earlier wording demanding a completed green full replay during this review was stricter than the re-check requirement to confirm recorded replay evidence; the full green receipt remains the independent merge requirement.

The incomplete replay is NOT accepted as green full verification. The log ends during core after rest-b's completion, without a final core/overall exit. No (fail) line occurs, but absence of a failed unit does not establish command success. Merge must obtain a complete green `akrogon verify --attempt <current-attempt>` receipt before merged --check or push. No base-defect classification or comparison exemption is used.

Inspected current proof evidence: replay log has spine 19/19 and promotion-map 4/4 green through cheap; the four previously rejected promotion cases are also green under hooks:selftest, whose summary is 0 fail and Done in 93.44s. F1-F7/F9 remain resolved. Config still requires checks.cheap, with the unchanged current green proof in `implementation/check-cheap-1792009470472-2389720.log`. Full framework:verify remains merge_checks.verify. That current cheap evidence and the targeted completed outcomes are reused because code/config/proof inputs are unchanged.

No new defect introduced by the evidence-only repair. No documented behavior, AREA pointer, lesson or existing expectation changed. No Nits or Operator actions held, no new lessons to record. No tests unnecessarily repeated and no full check run by B during review.

Phase result: `akrogon phase promotion-script merge --slot B --verdict ready` returned `moved merge`.


## 2026-10-14 merge: solo attempt ea61c04e-c556-42db-bee3-721b269ed6d5

Prior reviewed head: `b80224fc1d061d421f3792b564912a521db6aa47`.
Old base: `57d386df7adc1dcc994a1d56724d46b30faac393`.
Fetched origin/main rebase target: `f691fef86da154b2d7141c51382b2f2bcce6cb34`.
Resolved head: `05aec02358ff44da87f4c12898381efc194ff6e2`.

One package.json conflict resolved: preserved main's current rest-a/rest-b lanes and upstream removals, replacing only promotion-smoke with promotion-map in rest-b. All other commits replayed cleanly, retaining F9's real writer chain and current recording. No test expectation or recording changed by B.

Computed and inspected `git range-diff --no-color 57d386df7adc1dcc994a1d56724d46b30faac393..b80224fc1d061d421f3792b564912a521db6aa47 f691fef86da154b2d7141c51382b2f2bcce6cb34..05aec02358ff44da87f4c12898381efc194ff6e2` before verification; saved to `implementation/merge-range-diff-ea61c04e.txt`. Re-removal helper returned `none`. Worktree clean. Earlier incomplete replay is not reused as green verification. This new attempt requires a complete fresh merge receipt.


Full merge verification succeeded on `05aec02358ff44da87f4c12898381efc194ff6e2`:

- Command: `akrogon verify --attempt ea61c04e-c556-42db-bee3-721b269ed6d5`.
- Outer run `099fa099-ceaf-4d61-a445-974f9103b1f0`, completed exit 0.
- Configured merge check child run `ba2fbb4c-e7d0-4190-b381-06dafeae737f`, completed exit 0; setup log `implementation/check-setup-1792010577591-203188.log`, full check log `implementation/check-verify-1792010916120-203188.log`.
- Terminal result: `verify merge 05aec02358ff44da87f4c12898381efc194ff6e2: green`. Both fast and core completed. This complete fresh run supplies the green receipt absent from the earlier interrupted replay.
- `akrogon phase promotion-script merged --slot B --check --attempt ea61c04e-c556-42db-bee3-721b269ed6d5` returned `ok`, validating the green receipt and pushed-range trailers.

All completion-owner epic leaf briefs gathered before final merged call. Worktree clean. No advisory failure, new Nit, operator action or code repair in this merge attempt beyond the recorded rebase conflict resolution.


Final merge command: `akrogon phase promotion-script merged --slot B --attempt ea61c04e-c556-42db-bee3-721b269ed6d5`, completed exit 0.
Observed output:

```text
moved merged
deployed f691fef86da1..05aec02358ff
```

Tested head `05aec02358ff44da87f4c12898381efc194ff6e2` landed on main. No issue complete or epic complete line was emitted, so no broadcast-issue run is due. Worktree/branch cleanup remains command-owned.
