# Judge verdict — reference-index-rows — round 3

round: 3
code_sha: c2ebc468e897c6d910d1de61e21f95dbda722035
merge_base: 97f9481eb31834b637a1dcd6d323b5b5d20361ef
last_code_commit: 760dd95ae7c1b0de159b3e43ea40c0a69092b4fe
branch: worktree-reference-index-rows
worktree: /home/ivan/Work/infra/akrogon-repos/framework/issues/worktrees/reference-index-rows
seat: framework-verifier-0, role=judge-verdict-round-3, attempt 1
reports judged: `.akrogon/reference-index-rows/judge/reports/judge-0.md` `## C3`, `.akrogon/reference-index-rows/judge/reports/judge-1.md` `## C3`

spend: total=6349180 tokens (input=132, cache-write=237661, cache-read=6059517, output=51870), harness=Claude Code, source field `message.usage` summed over the 66 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/9a60c68d-c8b6-4c2f-80bc-21f18fb2e841.jsonl`. The harness records no `costUSD` field for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `9a60c68d-c8b6-4c2f-80bc-21f18fb2e841`, role=judge-verdict-round-3, seat=framework-verifier-0, attempt 1, measured immediately before this verdict's commit.

## Finding ids

Ids are used below exactly as the hunter reports name them: judge-0 files
`F-framework-judge-0-14` through `-18`, judge-1 files `F-framework-judge-1-7` and `-8`. Seven blocks:
one defect block and six `CHECKED` blocks.

## Disposition of `CHECKED` blocks in this table

Round 2 marked its seven `CHECKED` blocks `accept`. The disposition column is not a truth label; it
is the repair router. `judge-proofs.ts:194-217` (`repairStatus`) requires, for every `accept` id, a
`- [x] <id> <40-hex commit> <note>` line in the round's `## Fixes` whose commit lies in
`verdict..head`, and `judge-stage.ts:126` ends the stage only when no row says `accept`. The
round-2 convention therefore cost a repair commit per confirmed premise: `0c73f046` carries seven
boilerplate no-change entries, one per accepted `CHECKED` block, fixing nothing. It also makes a
clean verdict unreachable in principle, because every round produces `CHECKED` blocks and each one
would demand another repair commit until the round cap.

So from this round on, a `CHECKED` block that survives verification takes `reject` in the routing
column, and its reason records that the check is upheld and routes no repair. `reject` here means
"no repair action", never "the check is false". Each such row below carries my own re-run of the
block's evidence. This changes no fact any block asserts; it stops the item spending a round per
confirmed premise.

## Randomly re-run evidence line

Selection was mechanical over the seven filed blocks:

```
$ bun -e 'const ids=["F-framework-judge-0-14","F-framework-judge-0-15","F-framework-judge-0-16","F-framework-judge-0-17","F-framework-judge-0-18","F-framework-judge-1-7","F-framework-judge-1-8"]; const i=Math.floor(Math.random()*ids.length); console.log("RANDOM_PICK_INDEX="+i+" ID="+ids[i]);'
RANDOM_PICK_INDEX=6 ID=F-framework-judge-1-8
```

Re-ran every evidence item of `F-framework-judge-1-8` in this worktree at `c934a85e`:

```
$ for p in <the three test paths>; do grep -cF "| \`$p\` |" .claude/docs/reference-index.md; done
1
1
1
current_row_probe_exit=0
$ same three counts against git show 587b98de:.claude/docs/reference-index.md
0
0
0
base_row_probe_exit=1
$ the two row-anchored Purpose greps
current_purpose_probe_exit=0
base_purpose_probe_exit=1
$ git --no-pager diff --name-only "$(git merge-base main HEAD)" -- . ':!.akrogon/reference-index-rows/'
.claude/docs/reference-index.md
pathset_exit=0
$ bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows
{
  "base_ref": "587b98de829152fa9d83c3fe458f8f9bc3c57859",
  "head_ref": "worktree-reference-index-rows",
  "rows": [],
  "unscriptable_reasons": []
}
drift_exit=0
```

The line reproduces item for item, including the `1,1,1` and `0,0,0` counts and the byte-identical
audit output. No block is voided for non-reproducing evidence.

## Verdict

| Finding | Disposition | Reason | Evidence |
|---|---|---|---|
| F-framework-judge-0-14 | reject | The block's central premise is false. It asserts that the QA row's eight-heading set "is not a required-heading set anywhere in the lifecycle", that "the only eight-heading set the reconciler enforces is `CHUNK_COMPLETION_FIELDS`", and that "the check the reconciler actually gates on is measured by no committed artifact". `step-table.ts:67-72` exports `CHUNK_GOAL_HEADINGS`, a five-member `##` set over chunk files, wired at `step-table.ts:128-134` as the `plan-synthesis` proof rule (`kind: 'chunk-set'`, `headings: CHUNK_GOAL_HEADINGS`). That is the `##` chunk-heading gate, it sits in the same file eleven lines above the `CHUNK_COMPLETION_FIELDS` the block cites, and the QA row names all five of its members. The remaining three names are the other chunk sections the reconciler consumes: `packet.ts:183-201,166-167` reads `## Goal`, `## Read first`, `## Symbols to change`, `## Owned paths`, `## Must not change`, `## Verification`, `## Acceptance criteria` from the chunk text, and `dispatch.ts:270-272` reads `## Ownership`. The row's eight names are exactly that consumed set, not a set nobody defines. The proposed fix would be a regression: it would replace a true statement about the gated goal-half headings with a claim about the `###` completion fields, which the row never made and the QA seat did not measure. Residual, recorded and not routed: "required" is loose for `## Read first`, `## Symbols to change` and `## Ownership`, which are consumed but not gate-enforced. That is wording with no reachable consequence, so under the exclusion list it is a note, not a repair. The underlying state the block probed is sound and I reproduce it. | `sed -n '67,72p' /home/ivan/Work/infra/akrogon/issues/.scripts/reconciler/step-table.ts` → `export const CHUNK_GOAL_HEADINGS = [ '## Goal', '## Owned paths', '## Must not change', '## Verification', '## Acceptance criteria' ]`; `sed -n '128,134p'` of the same file → the `plan-synthesis` row's proof `{ kind: 'chunk-set', dir: '.akrogon/{slug}', headings: CHUNK_GOAL_HEADINGS, completion: CHUNK_COMPLETION_HEADING }`. My probe, importing the reconciler's own exports: `CHUNK_GOAL_HEADINGS` five members, `goal headings absent from QA row = 0/5`, each of the five `present in chunk-01.md: true`, `CHUNK_COMPLETION_FIELDS count = 8`, `completionHalf(chunk-01.md, CHUNK_COMPLETION_FIELDS) = {"status":"filled"}`, `probe_exit=0`. Consumed-set evidence: `grep -n "sectionBody\|bullets(" packet.ts` → `body(cursor.text, '## Goal')`, `'## Read first'`, `'## Symbols to change'`, `'## Owned paths'`, `'## Must not change'`, `bullets(cursor.text, '## Verification')`, `bullets(cursor.text, '## Acceptance criteria')`; `sed -n '270,272p' dispatch.ts` → `sectionBody(cursor.text.split(/^## Completion\b/m, 1)[0], '## Ownership')`. The block's own filed hashes match at `c934a85e`: `qa/chunk-01.md` `19750a4db234c0e2a392f02bee5c593aef86fb9e58eaf9edefb9e7f5f04f33b6`, `chunk-01.md` `d2ee2743b81c19d9df50c7c4d7b66eab2dcd5233097ee96cbb807049579e7b23`. Its attribution to `b8f410db` also reproduces, but the defect it charges does not exist. |
| F-framework-judge-0-15 | reject | `CHECKED` block upheld, no repair action; `reject` is the routing value, not a truth claim. Both round-2 accepted defect repairs land where the round-2 verdict routed them, and I re-ran the two filed acceptance checks myself rather than reading the repair proof. The block's `Result` is correctly bounded to those two checks and explicitly disclaims the fifth QA row, which is the right scoping given I reject the block that files it. | QA pin probe re-run by this seat: `revision: db7c1c596dc573ca18c321a0bc8b45032e06d260` at `qa/chunk-01.md:3`; `git rev-parse db7c1c59:.akrogon/reference-index-rows/chunk-01.md` and `git rev-parse HEAD:.akrogon/reference-index-rows/chunk-01.md` both `20e80e345b4cabb76ea4660b96f6203bcc0e6024`, MATCH. `grep -q 'design.md:56' verification.md && grep -q 'design.md:46' verification.md` → `correction_pointer_exit=0`. `git --no-pager log --oneline df2af312..HEAD -- .akrogon/reference-index-rows/chunk-01.md` → `db7c1c59` alone, so the pin resolves to the only change in the window. `git --no-pager diff df2af312 29693ce8 -- .akrogon/reference-index-rows/chunk-01.md` shows exactly one changed line, the proof cell gaining `judge/round-1/repair.md`. |
| F-framework-judge-0-16 | reject | `CHECKED` block upheld, no repair action. This is the strongest block of the round: it measures the half of A6 that rounds 1 and 2 left unmeasured, by mutating the index rather than arguing. I reproduced the mutation independently and the row proof discriminates in all three directions, so A6's "exactly one row" wording and the corrected `design.md:56` text recorded at `verification.md` are measured rather than asserted. | My own re-run: `awk 'NR==654{print;print;next}{print}' .claude/docs/reference-index.md > dup-index.md`; `grep -cF '\| \`.claude/hooks/tests/test-satellite-token-output-contract.ts\` \|' dup-index.md` → `2`; the contract row proof re-pointed at that copy → `dup_row_proof_exit=1`. Against the unmutated index the same command → `exit=0`; against `git show 587b98de:.claude/docs/reference-index.md` → `exit=1` on counts `0,0,0`. Zero, one and two rows are each distinguished. |
| F-framework-judge-0-17 | reject | `CHECKED` block upheld, no repair action, and it is the evidence behind this round's `Collateral: no`. The round-3 window changes no path outside the item folder and the item's four contract commands are still green. The block's second measurement of the qualifier claim is sound: `hooks:selftest` is an explicit `&&`-chained list of named paths, so glob discovery cannot falsify "not chained into `hooks:selftest`". | Re-run by this seat: `git --no-pager diff --name-only df2af312 29693ce8 -- . ':!.akrogon/'` → empty. `git --no-pager diff --check "$(git merge-base main HEAD)" HEAD` → `exit=0`. `bun .claude/hooks/tests/test-extension-selection-flow.ts` → `Results: 6 passed, 0 failed`. `bun .claude/hooks/tests/test-merge-docs-scripts.ts` → `Results: 30 passed, 0 failed`. `grep -o 'test-satellite-token-[a-z-]*' package.json` → no match, exit 1. `git status --porcelain` → empty. The four `## Verification` commands re-run green and the two discriminating ones red against the base index, as recorded under the random re-run above. |
| F-framework-judge-0-18 | reject | `CHECKED` block upheld, no repair action. The two creation-locked corrections appended to `verification.md` carry the round-1 text, both still have a live target in `design.md`, and both are true. The block's disclosure of the two non-substantive differences from the round-1 wording, a finding-id spelling and a supporting sentence replaced by the measuring command, is accurate and is the right level of care for a "verbatim" claim. Its self-filed note about the `:129-152` line range starting three lines above the function is correct and correctly not filed as a block. | My re-run: `sed -n '46p;56p' .akrogon/reference-index-rows/design.md` still prints the "four-column shape" sentence and the "fails on both a missing row and a spurious one" discharge, so both corrections still have a target. `sed -n '23,24p' .claude/docs/reference-index.md` → `\| Path \| Purpose \| Related Docs \|` and `\|---\|---\|---\|`, three columns. `sed -n '129,152p' issues/.scripts/reference-index-change-classifier.ts` → `rowForChange` ends `return entry.changeKind === 'renamed' ? renamedRow(...) : null`, with `added` and `deleted` handled above, so `modified` yields `null`. `sed -n '30,36p' .akrogon/reference-index-rows/judge/round-1/repair.md` against `verification.md` `## Corrections to creation-locked design lines`: the corrected-text quotes are identical. `verification.md` hash `3c7fa6095374d457a7b2b33e4e75bbbd721eb2d44de1a2dc8f4354a009d83b83`, matching the filed value. |
| F-framework-judge-1-7 | reject | `CHECKED` block upheld, no repair action. Independent second-seat confirmation that the repaired checkpoint routes a successor to current proof: the proof cell reaches both the revision-pinned QA report and the committed round-1 repair, and the corrections live in the verification record. Its own randomly selected re-run picked the `F-framework-judge-0-8` repair line and reproduced it, which is the same result I get. | Same pin probe as the `F-framework-judge-0-15` row, run once by this seat and cited for both: pinned and head `chunk-01.md` blobs both `20e80e345b4cabb76ea4660b96f6203bcc0e6024`, `exit=0`; `correction_pointer_exit=0`. `sed -n '74,78p' .akrogon/reference-index-rows/chunk-01.md` → the `### Verification state` table with the single row `Satellite token reference-index rows` PASS citing `qa/chunk-01.md` and `judge/round-1/repair.md`. The block's terminal revision `29693ce8` and last content mutation `db7c1c59` both reproduce from `git log -- chunk-01.md`. |
| F-framework-judge-1-8 | reject | `CHECKED` block upheld, no repair action. This was the randomly selected line and it reproduced item for item, including the exact counts. All seven brief done-criteria hold at `c934a85e`: three test rows present exactly once, both Purpose cells anchored on their own row keys, the implementation pathset is the index alone, and the audit is green as a no-regression check. The `Result` correctly claims no reachable behaviour outside item records. | See "Randomly re-run evidence line" above: `current_row_probe_exit=0` on counts `1,1,1`, `base_row_probe_exit=1` on counts `0,0,0`, `current_purpose_probe_exit=0`, `base_purpose_probe_exit=1`, `pathset_exit=0` listing `.claude/docs/reference-index.md` alone, `drift_exit=0` with `"rows": []` and `"unscriptable_reasons": []`. |

## Repair routing

No finding routes to repair. The single defect block filed this round is rejected on evidence, and
the six `CHECKED` blocks name no defect. This is a clean verdict.

## Final duty

### Reference index

`issues/config.yaml:5-15` declares `grounding.index: .claude/docs/reference-index.md` with
`indexed_scopes` `.claude/docs/`, `.claude/skills/`, `.claude/workflow/`, `.claude/hooks/`,
`.claude/schemas/`, `.claude/shared/`, `.claude/workspaces/` and `shared/`, and the repo carries
`issues/.scripts/audit-reference-index-drift.ts`, so the script path applies.

```
$ bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows
{
  "base_ref": "587b98de829152fa9d83c3fe458f8f9bc3c57859",
  "head_ref": "worktree-reference-index-rows",
  "rows": [],
  "unscriptable_reasons": []
}
exit 0
```

Zero rows, so no row is inline-repair eligible by key and no ambiguous row exists to rule on. Because
this branch's own accepted `CHECKED` blocks establish that the script is uninformative here, I ran
the drift check directly against the index as well:

```
$ git --no-pager diff --name-status --find-renames 587b98de HEAD -- .claude/docs/ .claude/skills/ .claude/workflow/ .claude/hooks/
M	.claude/docs/reference-index.md
```

One changed indexed path, `modified`, and it carries its own index row. No added, deleted or renamed
indexed path exists in the range, so no row is owed and no code change is implied. Rulings on
ambiguous rows: none, because the row set is empty in both the scripted and the direct check.

### Documentation

Skipped, and the ruling is unchanged from rounds 1 and 2. The whole change is the grounding index
itself, restoring rows that describe already-merged behaviour and rewriting two stale Purpose cells
in place. It moves no agent- or user-facing contract, convention, routing, schema, guide or
subroutine.

```
$ git --no-pager diff --name-status 587b98de HEAD -- .claude/ docs/ README.md
M	.claude/docs/reference-index.md
```

No other `.claude/`, `docs/` or `README.md` passage is made untrue by the change, so no documentation
commit is warranted and none was made.

### Commits between the code SHA and this verdict

The code SHA ruled on is branch HEAD before this seat's commits,
`910fc0793651487ea58941e31fe4a201fef53764`. The last commit touching `.claude/` is
`e5401989cf95e0450b91fdf1e3c4b8ca9440ccdb`, and every commit after it writes only this item's own
folder. The transcript below was run before the rebase and names the pre-rebase revisions
`c934a85e` and `077180ff` for those two commits; `## Post-rebase revision mapping` gives the
on-branch equivalent of every revision it prints:

```
$ git --no-pager log --name-only --format='%H %s' 077180ff..HEAD
c934a85e docs(reference-index-rows): judge hunt round 3 report
  .akrogon/reference-index-rows/judge/reports/judge-0.md
4b657b9c docs(reference-index-rows): add judge-1 round 3 report
  .akrogon/reference-index-rows/judge/reports/judge-1.md
29693ce8 Record accepted no-change checks in the repair proof
  .akrogon/reference-index-rows/judge/round-2/repair.md
0c73f046 docs(reference-index-rows): judge repair round 2 attempt 2 re-verification
  .akrogon/reference-index-rows/judge/round-2/repair.md
48bb6743 docs(reference-index-rows): judge repair round 2
  .akrogon/reference-index-rows/judge/round-2/repair.md
b8f410db repair(reference-index-rows): pin QA report to the repaired verification set
  .akrogon/reference-index-rows/qa/chunk-01.md
db7c1c59 repair(reference-index-rows): checkpoint proof cell and creation-locked design corrections
  .akrogon/reference-index-rows/chunk-01.md
  .akrogon/reference-index-rows/verification.md
a16789c6 docs(reference-index-rows): judge verdict round 2
  .akrogon/reference-index-rows/judge/round-2/verdict.md
f579310f docs(reference-index-rows): add judge-1 round 2 report
  .akrogon/reference-index-rows/judge/reports/judge-1.md
c6ed3302 docs(reference-index-rows): judge hunt round 2 report
  .akrogon/reference-index-rows/judge/reports/judge-0.md
df2af312 docs(reference-index-rows): judge repair round 1
  .akrogon/reference-index-rows/judge/round-1/repair.md
$ git --no-pager log -1 --format='%H %s' -- .claude/
077180ffd809e056fa5044c9574a76aadfa0bcfa repair(reference-index-rows): discriminating row proof, scoped A4 grep, row qualifiers, checkpoint corrections
```

No code commit exists after the code SHA, so no further hunt is owed on that ground. The only commit
this seat makes is this verdict artifact under `.akrogon/reference-index-rows/judge/round-3/`.
`git status --porcelain` was empty before it, `.evidence/` being gitignored.

## Verification coverage and unresolved gaps

The changed surface remains one file and five row edits. No path under `.claude/` moved since
`077180ff`, so the coverage established in round 2 still holds and was re-measured here rather than
carried: the three test rows and both Purpose cells by the row and anchored-grep probes, the
implementation pathset by the merge-base diff, the index consumers by the two hook tests
(`6 passed`, `30 passed`), and A6's duplicate half by the mutated-index run under
`F-framework-judge-0-16`. I executed rather than traced everywhere the path could be run, and used
static reading only for the reconciler heading sets and the classifier, which are not safely callable
against this item's live lifecycle state. Both seats' checkpoint audit windows chain without a gap
from `df2af312` and both name the fixed terminal revision `29693ce8` rather than `HEAD`; on this
branch those two revisions are `a7cc7edd` and `a6aed9a0`, per `## Post-rebase revision mapping`.

Two gaps stay open, both inherited and both unchanged by a window that touched no code:

1. **The location-gate test does not pass in this worktree.** `bun .claude/hooks/tests/test-satellite-token-location-gate.ts` fails on
   `SyntaxError: Missing 'default' export in module '.../js-yaml@5.4.1@@@1/dist/js-yaml.mjs'` before
   the verifier runs, while `package.json:106` and `bun.lock:115` pin major 4. Bun auto-install in a
   worktree with no `node_modules` resolves a wrong major. Not introduced here; the `:655` row's
   Purpose text is verified against the test source, not against a green run.
2. **The `quality.ts gate` `architecture` step stays red** on the inherited missing
   `.dependency-cruiser-known-violations.json` baseline recorded at `verification.md:9-28`, absent
   from both `main` and `HEAD`.

One item is recorded and closed rather than carried: judge-0's unproven concern that the seven
no-change `- [x]` entries at `judge/round-2/repair.md:22-28` name `0c73f046` while being written by
`29693ce8`, and that neither commit appears in that artifact's `repair_commits:` field. I read
`repairStatus` at `judge-proofs.ts:194-217`: it matches on the `- [x] <id> <commit>` line and
requires the commit to lie in `verdict..head`, and no consumer reads `repair_commits:` at all. Both
`0c73f046` and `29693ce8` are in the round-2 verdict's range, so the entries satisfy the gate and the
stale field is inert prose. The generating convention is retired by this round's disposition rule
above, so it cannot recur.

One residual, recorded and not routed: `qa/chunk-01.md:22` calls all eight named headings "required"
when three of them, `## Read first`, `## Symbols to change` and `## Ownership`, are consumed by the
packet assembler and dispatcher but not gate-enforced. The five that `CHUNK_GOAL_HEADINGS` does
enforce are all named and all present. No consumer reads that sentence, so it is a wording note, not
a defect.

## Post-rebase revision mapping

Added in round 4 under `F-framework-judge-1-9`, and repinned in round 4 attempt 3 after a second
rebase. The item branch has been rebuilt twice since this verdict was written, so the merge base moved
from `587b98de` to `05de8ad0` and then to `97f9481e`, and each rebuild left the previous generation's
revisions unreachable from `worktree-reference-index-rows`. The header identity fields above name the
current generation. Quoted command transcripts and the `587b98de` base-index comparisons in the body
are left exactly as they were run: `587b98de`, `05de8ad0` and `97f9481e` are all still ancestors of
`HEAD`, and
`git rev-parse 587b98de:.claude/docs/reference-index.md 05de8ad0:… 97f9481e:… main:…` returns the same
blob `92636810d6cf54c5cfad2c9d8cfe7140b8628c64` four times, so those comparisons still resolve and
still discriminate.

Each row below is one commit in three generations sharing one stable patch id, from
`git --no-pager show <c> | git patch-id --stable`. Only the `On-branch now` column is reachable from
`HEAD`; the two superseded columns still resolve as objects (`git cat-file -t` → `commit`) so the
older text can be traced.

| Recorded here | Superseded (rebase 1) | On-branch now | Stable patch id |
|---|---|---|---|
| `c934a85e` | `910fc079` | `c2ebc468e897c6d910d1de61e21f95dbda722035` | `b01183f7005d0726e3cc90a739d2fa4738c64419` |
| `4b657b9c` | `35fc7b84` | `5c0cb8ade333aeff3b93a44d8a50fb59eb18b4a4` | `93b55275a15df0ad39c5cd6eecff0dba9b4e7a4a` |
| `29693ce8` | `a6aed9a0` | `1d48bea82194c5280b9206c981755cc0c5c3e986` | `7e9a807029760fb80233f8e85ad942e601f5d057` |
| `0c73f046` | `8da087f2` | `296abfa5d807b92c76cccb3c884cc8239086d1b1` | `705a35cac46e35673dcc70e5855ca36fe357a5b5` |
| `48bb6743` | `a3fee587` | `3dd8c4546419810e68732b42942dfe252f046904` | `a9a373fceb7aff5ba9afeec60728b771f420fe4f` |
| `b8f410db` | `33fbf061` | `9d5f188b5c708be80fc1f43ec4f84b3a670ffbbe` | `90b9bf27fa19e261b6bc03c9c0905056751909ce` |
| `db7c1c59` | `02ff389d` | `00f5fedc8d64435d1c90476853ee2085d6de1049` | `678c02833d582dcf3739634c7fd28f06e57188eb` |
| `a16789c6` | `e7ebe157` | `cc7360b2a75fe21b7cca3ba108e12b8b11db3946` | `9804b3f7f175ffc7de071d9d81712ef4cc328010` |
| `f579310f` | `1a8ea1ea` | `4b3fd8755b3a72bfc1c2cfd0fbb4ef21919379c9` | `a94d44aa439032bf2d601a35939c6338057a98b6` |
| `c6ed3302` | `ddfc62f4` | `77c7c9ba2e65074628dc0796eda19b0630ac970c` | `a1379cb8e32626eba12b3a9fa3add679fc54f746` |
| `df2af312` | `a7cc7edd` | `ab15f0e79f674514906d81a8a14f61e130459542` | `c68c65f94db2fe71936b7632c064c2561b5e3be9` |
| `077180ff` | `e5401989` | `760dd95ae7c1b0de159b3e43ea40c0a69092b4fe` | `f52d69c69abb9988145192b5466b6ca367fade46` |

No disposition, reason or evidence text in this verdict was changed.
