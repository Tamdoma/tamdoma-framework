# Judge verdict — reference-index-rows — round 8

round: 8
code_sha: 0b2d76f2d0bc958aa98f36717b2cda086df9d6ed
branch: worktree-reference-index-rows
worktree: /home/ivan/Work/infra/akrogon-repos/framework/issues/worktrees/reference-index-rows
merge base with `main`: `97f9481eb31834b637a1dcd6d323b5b5d20361ef`
seat: framework-verifier-0, role=judge-verdict-round-8, attempt 1
reports judged: `.akrogon/reference-index-rows/judge/reports/judge-0.md` `## C8`, `.akrogon/reference-index-rows/judge/reports/judge-1.md` `## C8`
findings: 8 — 0 accept, 0 reject, 8 confirmed

`code_sha` is branch HEAD before this seat's own commits. The branch was rebased a second time since
round 7, so the round-7 `code_sha` `dfcef1bccbc38f761d640acd67437289deaeb9ce` is no longer an ancestor
of the branch; the on-branch anchor for this round's range is the round-7 verdict commit
`363b4aade58445802594c6ae75c207af8008fb31`. Every commit in `363b4aad..0b2d76f2` touches only
`.akrogon/reference-index-rows/`: `git --no-pager diff --name-only 363b4aad..HEAD -- . ':!.akrogon/reference-index-rows/'`
→ no output, `exit=0`, and the per-commit path listing over the ten commits names only
`judge/reports/judge-{0,1}.md`, `judge/round-{1,2,4,5,6}/repair.md`,
`judge/round-{1,2,3}/verdict.md`, `verification.md` and `qa/chunk-01.md`. No code, `docs/` or
`README.md` path moved. `git status --porcelain` is empty at the time of this ruling.

spend: total=5310127 tokens (input=110, cache-write=235168, cache-read=5025206, output=49643),
harness=Claude Code, source field `message.usage` summed over the 55 usage-bearing assistant messages
in the session transcript
`~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/fa0da4fa-8a9c-4cc1-a69a-29ceb8d6f2de.jsonl`.
The harness records no cost field for this session — `grep -c '"costUSD"' <transcript>` → `0` — so no
USD figure exists to report. Model `claude-opus-5[1m]`, session
`fa0da4fa-8a9c-4cc1-a69a-29ceb8d6f2de`, measured immediately before this artifact's commit.

## Randomly selected evidence line re-run

Selection was drawn over the eight finding ids in this round with
`printf '%s\n' <ids> | shuf -n1 --random-source=<(od -An -tu1 -N64 /dev/urandom)` →
`F-framework-judge-1-23`.

Its evidence line claims five direct test runs in this worktree ending `Results: 6 passed, 0 failed`,
`Results: 2 passed, 3 failed` on a Bun auto-install `js-yaml@5.4.1` error, `Results: 3 passed, 0
failed`, `Results: 6 passed, 0 failed` and `Results: 30 passed, 0 failed`, and a topology-matched
`cd issues/.scripts && bun run quality` ending `quality_exit=1` with one `Quality command failed` for
`step=architecture` carrying `ERROR: Can't open '.dependency-cruiser-known-violations.json'`,
`failure_count=1`, and unit/full selections `0/14` and `0/15`. Re-run by me at
`0b2d76f2d0bc958aa98f36717b2cda086df9d6ed`:

```
$ bun .claude/hooks/tests/test-satellite-token-output-contract.ts     → Results: 6 passed, 0 failed
$ bun .claude/hooks/tests/test-satellite-token-location-gate.ts       → Results: 2 passed, 3 failed
    Error: … expected "SyntaxError: Missing 'default' export in module
    '/home/ivan/.cache/.bun/install/cache/js-yaml@5.4.1@@@1/dist/js-yaml.mjs'." to include "--canonical-path"
$ bun .claude/hooks/tests/test-satellite-token-edge-registration.ts   → Results: 3 passed, 0 failed
$ bun .claude/hooks/tests/test-extension-selection-flow.ts            → Results: 6 passed, 0 failed
$ bun .claude/hooks/tests/test-merge-docs-scripts.ts                  → Results: 30 passed, 0 failed
$ cd issues/.scripts && bun run quality                               → quality_exit=1
    grep -c 'Quality command failed'                → 1
    "step":"architecture"                           → the only step in that line
    stderr: ERROR: Can't open '.dependency-cruiser-known-violations.json' for reading. Does it exist?
    targets=752  sourceFiles=745  resultFiles=745  selected=0/14  selected=0/15  completed=0 (×2)
    completed=33  outputs=33  resolvedProjectAndEntryFiles=745  sources=395
$ git restore issues/run/quality/ ; git status --porcelain            → empty
```

Every value in the line reproduces, and the eight green step counts match `verification.md:14` figure
for figure. I could not re-run the block's isolated-clone half — the clone command was declined in this
session — so I established its conclusion by a different discriminating route instead of taking the
seat's transcript on trust: `ls -d node_modules` → `No such file or directory` in this worktree, while
`package.json:106` and `bun.lock:115` both pin `js-yaml@4.1.1`. With no install present Bun resolves
`js-yaml` from its global auto-install cache at `5.4.1`, which is the exact module the failure names.
The item cannot be the cause: `git --no-pager diff --name-only 97f9481e HEAD -- package.json bun.lock '.claude/hooks/tests/*'`
→ no output, `exit=0`.

## Verdict

| Finding | Disposition | Reason | Evidence |
|---|---|---|---|
| F-framework-judge-0-44 | confirmed | The observation is accurate and it is nonblocking. Six identity fields in `round-{4,5,6,7}/verdict.md` are not branch-reachable after the second rebase, and the round-4 attempt-3 repair does read as a discharge of the verdict-widened `F-framework-judge-0-21` scope while measuring a five-file, thirteen-value subset of it — the round-5 verdict's own upheld sweep for the same scope had already covered `round-4/verdict.md`. I re-ran the sweep myself and it reproduces exactly. It stays nonblocking because the block's live half does not hold as stated, which I measured rather than argued: `cleanVerdictCurrent` fails on the round-7 verdict at its first gate, `head !== verdict.commit`, before the line-232 ancestry comparison is ever reached, and that first gate fails for the ordinary reason that two hunt reports landed after the round-7 verdict — a stale `code_sha` changes nothing there. `readLatestVerdict` reads only the highest round, which is this round-8 verdict once committed, and `readVerdict`'s `checkCommitRevision` gate passes for all six values because every one still resolves as a commit. So no engine check reads the six stale fields, no acceptance evidence rests on them, and the deliverable's contract is untouched. Under the judge policy this is a paperwork difference in earlier rounds' proof headers, recorded here rather than routed to a repair. Carried forward as an open gap below. | Sweep re-run by me at `0b2d76f2`, the hunter's own command over every committed judge artifact: `BAD round-4/verdict.md f49a7926…`, `BAD round-4/verdict.md e5401989…`, `BAD round-5/verdict.md 6f878f10…`, `BAD round-5/verdict.md e5401989…`, `BAD round-6/verdict.md 19099d98…`, `BAD round-7/verdict.md dfcef1bcc…`, plus `BAD qa/chunk-01.md e28f919c…` which is a blob, not a commit — `git rev-parse HEAD:.akrogon/reference-index-rows/chunk-01.md` → `e28f919c6ca6dd31687e80c1d5efb8a8b18f7a7c`, so six real values, not seven. `git cat-file -t` → `commit` for `f49a7926`, `6f878f10`, `19099d98`, `dfcef1bcc`, `e5401989`. Live half measured independently: `git -C /home/ivan/Work/infra/akrogon show f11844c72fe7fc723afa629685e40b991368fdd3:issues/.scripts/reconciler/judge-proofs.ts` → `227: export function cleanVerdictCurrent`, `229: if (head !== verdict.commit) return false;`, `230-231: readMergeBase(root, verdict.code, verdict.commit)`; `git rev-parse HEAD` → `0b2d76f2…` against `git --no-pager log -1 --format=%H -- …/round-7/verdict.md` → `363b4aad…`, unequal, so line 229 returns first. `git merge-base dfcef1bccbc38f761d640acd67437289deaeb9ce 363b4aad…` → `05de8ad0…`. Scope claim verified at source: `round-4/verdict.md:72` states the widened scope; `round-4/repair.md:78-80` declares rounds 4-7 out of it; `round-4/repair.md:86` says "measured across all five files … 13 distinct values"; `round-5/verdict.md:118-119` records the sweep "over judge/round-{1,2,3}/verdict.md, round-{1,2,4}/repair.md, round-4/verdict.md → identity fields=21 bad=0". |
| F-framework-judge-0-45 | confirmed | Accurate and nonblocking. The bullet's conclusion is false and I reproduced both halves of why: its grep cannot detect the read because `quality.ts` never spells the filename, and the census genuinely is read on `quality.ts:217` through `DEPENDENCY_CRUISER_SOFTENED_EDGE_CENSUS_PATH`. So `verification.md:24` is off by one line, not wrong when written, and the substantive claim it carries — the companion file is absent on the same terms as the missing baseline — holds. This is a wrong sentence in a round-5 repair aside, explicitly marked there as "not a round-5 finding", in review prose rather than in the deliverable or its acceptance evidence; the judge policy makes it nonblocking and forbids opening a round to perfect it. The contradiction it creates is settled here on the record rather than left standing: the round-7 verdict's account at `:125-131` is the correct one, this verdict repeats the measurement, and no seat reading the newest verdict is routed to rewrite a true attribution line. Carried forward as an open gap below. | Reproduced by me at `0b2d76f2`. `grep -n 'softened-edge-census' issues/.scripts/quality.ts` → no match, `exit=1`, the bullet's own command. The discriminating command: `grep -rn 'DEPENDENCY_CRUISER_SOFTENED_EDGE_CENSUS_PATH' issues/.scripts/` → `assert-dependency-cruiser-analysis.ts:82: export const DEPENDENCY_CRUISER_SOFTENED_EDGE_CENSUS_PATH = '.dependency-cruiser-softened-edge-census.json';`, `quality.ts:14`, `quality.ts:217`. `sed -n '213,219p' issues/.scripts/quality.ts` → `assertDependencyCruiserSoftenedEdgeCensus(` opens on 215, `outcome` on 216, `readDependencyCruiserSoftenedEdgeCensus(path.join(context.repoRoot, DEPENDENCY_CRUISER_SOFTENED_EDGE_CENSUS_PATH))` on 217. `sed -n '24p' .akrogon/reference-index-rows/verification.md` → the citation naming `quality.ts:216`. `sed -n '138,146p' …/round-5/repair.md` → the bullet ending "the citation was wrong when written … line 24 is untouched and goes to the next hunt round". Attribution as filed: `git --no-pager log --oneline -S 'the citation was wrong when written' -- …/round-5/repair.md` → `936d63b3` alone, and `git merge-base --is-ancestor 363b4aad 936d63b3` → `exit=0`. The stale pin the bullet's second command carries: `git merge-base --is-ancestor 0dedd832… HEAD` → `exit=1`. |
| F-framework-judge-0-46 | confirmed | The premise holds and I established it without replaying the seat's output. The two `## Red runs` bullets now name `4e7fef2c`, and `round-5/repair.md:81` records the round-5 attempt-3 seat running the gate twice with `HEAD` at exactly that commit and a clean tree, so the repin replaced the run record rather than relabelling an older run. The `revision:` field satisfies the `codeTreeListing` fingerprint comparison it exists for. The block's `Result` is correctly bounded: it disclaims executing the gate itself. I closed that bound by execution — my own run at this code SHA returned the same single-red-step signature and the same eight green counts, so the record describes a reproducible run and not a one-seat artifact. | `git --no-pager diff 0dedd832^ 0dedd832 \| git patch-id --stable` → `1d5eb253e1ff52b15810ace460275d05114c0c6e`; the same over `4e7fef2c` → `9602b757ec5090f492546ae8e6e5877f97bafc77`, so the repin is not a rebase remapping. `grep -o 'The gate was re-run at branch head.\{0,180\}' …/round-5/repair.md` → the sentence naming `4e7fef2c758993175cff86abf157e02a47927e2f` and a clean tree. Fingerprint: `git ls-tree --full-tree 4e7fef2c \| grep -v $'\t\.akrogon$'` equals the same listing at `HEAD` → `MATCH`. `git merge-base --is-ancestor 4e7fef2c HEAD` → `exit=0`. `verification.md:26` command 2 re-run: `git --no-pager diff --name-only 97f9481e… 4e7fef2c… -- . ':!.akrogon/'` → `.claude/docs/reference-index.md`. My own gate run and its restore are quoted in full in the selected-re-run section above. |
| F-framework-judge-0-47 | confirmed | The premise holds. I re-ran the whole contract set myself at this code SHA rather than at the block's window end, so the check covers the two hunt-report commits that landed after `fb63549e` as well. All four commands are green, both discriminating commands are red against both the creation base index `587b98de` and the current merge-base index `97f9481e`, the five contracted rows read as specified, the three-column shape holds, and both index-reading hook tests pass. The `Result` is correctly bounded to the diff range, the four commands, the five rows and the two hook tests, and disclaims the two inherited red surfaces. | V1 at `HEAD` counts `1 1 1`, `exit=0`; against `git show 587b98de:.claude/docs/reference-index.md` counts `0`, `exit=1`; against `git show 97f9481e:.claude/docs/reference-index.md` counts `0`, `exit=1`. V2 → `{"base_ref":"97f9481eb31834b637a1dcd6d323b5b5d20361ef","head_ref":"worktree-reference-index-rows","rows":[],"unscriptable_reasons":[]}`, `exit=0`. V3 `exit=0`. V4 `exit=0`. `sed -n '23,24p' .claude/docs/reference-index.md` → `\| Path \| Purpose \| Related Docs \|` then `\|---\|---\|---\|`; `sed -n '91,92p'` → the verifier row reading "Phase-scoped blocking verifier that checks canonical-path identity before schema validation" and the gate row naming `` `${output_path}/05-design-system/tokens.yaml` `` as the canonical anchor; `grep -n 'test-satellite-token-' .claude/docs/reference-index.md` → `654:`, `655:`, `656:`. Hook tests and `git status --porcelain` as quoted in the selected-re-run section. `git --no-pager diff --name-only 363b4aad..HEAD -- . ':!.akrogon/'` → empty. |
| F-framework-judge-0-48 | confirmed | The premise holds on its substance and I re-ran both halves. No `- [x]` fix row in any of the five repair files names an off-branch commit, and the QA report's two new pins resolve: `revision: 9383ab06` is an ancestor and its `chunk-01.md` blob equals the blob at `HEAD`. One correction to the block's own arithmetic, which I record rather than route: its text says "23 rows" while the per-file breakdown it gives sums to 31, and my independent count is 31 rows with 0 bad. The substantive claim — zero off-branch fix-row commits — is what the repair-delivery rule needs and it is exact; the tally is a paperwork slip inside a `CHECKED` block's evidence, nonblocking under the judge policy. | Ancestry sweep re-run by me at `0b2d76f2` over `round-{1,2,4,5,6}/repair.md`: `rows=31 bad=0`, no `BAD` line. Against the block's stated breakdown `8 + 10 + 4 + 4 + 5` = 31, so the breakdown is right and the headline "23" is the slip. `git rev-parse 9383ab06:.akrogon/reference-index-rows/chunk-01.md` → `e28f919c6ca6dd31687e80c1d5efb8a8b18f7a7c`; `git rev-parse HEAD:.akrogon/reference-index-rows/chunk-01.md` → the same; `git merge-base --is-ancestor 9383ab06 HEAD` → `exit=0`. `git --no-pager log --oneline -- .akrogon/reference-index-rows/chunk-01.md` → `9383ab06`, `00f5fedc`, `760dd95a`, `f251cff1`, `4b26e41f`, so `9383ab06` is the newest revision of that file and the pin resolves uniquely. |
| F-framework-judge-1-21 | confirmed | The premise holds within its stated scope and I re-measured it rather than reading the probe transcript. The QA pin and blob resolve, the round-1 through round-3 verdict identity fields carry no unreachable value, every current-generation SHA named in the repaired headers is an ancestor, the post-C7 non-item delta is empty, and the checkpoint blob is identical at both ends of the seat's window. One imprecision I record without routing: the window start `4fb5541c` this seat pins is itself no longer branch-reachable after the second rebase — `git merge-base --is-ancestor` → `exit=1` — so the checkpoint window is anchored off-branch, where the peer seat remapped its own start by patch id to the on-branch `6db63c5d`. It costs no coverage here: the commit still resolves so the diff runs, `chunk-01.md` last changed at `9383ab06` which precedes both windows, and the file is byte-identical at `fb63549e` and `HEAD`. Nonblocking paperwork under the judge policy. | `git rev-parse 9383ab06:….../chunk-01.md` and `git rev-parse HEAD:….../chunk-01.md` → `e28f919c…` twice; `git merge-base --is-ancestor 9383ab06 HEAD` → `exit=0`. My round-{1,2,3} slice of the full identity sweep printed no `BAD` line; the six `BAD` values all sit in `round-{4,5,6,7}/verdict.md`, outside this block's stated scope. `git --no-pager diff --name-only 2702675d..HEAD -- . ':!.akrogon/'` → no output, `exit=0`; `git merge-base --is-ancestor 2702675d… HEAD` → `exit=0`. Window-start check: `git cat-file -t 4fb5541c…` → `commit` but `git merge-base --is-ancestor 4fb5541c… HEAD` → `exit=1`. `git rev-parse fb63549e:….../chunk-01.md` → `e28f919c…`, equal to `HEAD`'s. |
| F-framework-judge-1-22 | confirmed | The premise holds. I re-ran all seven done-criteria myself at this code SHA against both unfixed base indexes and read the source the two Purpose cells describe, rather than accepting the block's probe output. A1-A3 hold with exactly one row each and `0 0 0` against both bases; A4 and A5 hold and match the code — the identity check does precede schema validation, and the gate does pass the named canonical anchor; A6's discriminating check is red against the base and green at `HEAD`; A7's pathset is `.claude/docs/reference-index.md` alone. The blame attribution reproduces to the commit. The `Result` is bounded to the locked five-edit scope and claims nothing beyond it. | V1/V2/V3/V4 as in the `F-framework-judge-0-47` row, with V1 red against both `587b98de` and `97f9481e`. Source trace: `sed -n '20,30p' .claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs` → `await assertSameFileIdentity(tokensPath, canonicalPath);` on line 25, `loadSatelliteTokens(yamlText, tokensPath);` on line 27, so identity precedes schema validation; `grep -n 'canonical-path' .claude/skills/design-create-design-system/verification-gates.json` → `11: … "--canonical-path", "${output_path}/05-design-system/tokens.yaml"`. Attribution: `git --no-pager blame -L 91,92 .claude/docs/reference-index.md` → `e3f284fb1` on both Purpose lines; `git --no-pager blame -L 654,656 --line-porcelain` → `760dd95ae7c1b0de159b3e43ea40c0a69092b4fe` on all three row lines. No post-C7 commit touches `.claude/`: `git --no-pager diff --name-only 363b4aad..HEAD -- . ':!.akrogon/'` → empty. |
| F-framework-judge-1-23 | confirmed | This round's randomly selected re-run, reproduced in full above. All five direct test results reproduce value for value at this code SHA, and the gate half reproduces under my own run in this worktree, including every one of the eight green step counts. The one part I could not replay — the isolated clone — I replaced with an independent discriminating check rather than trusting the transcript, and it reaches the same conclusion: the location-gate failure is an uninstalled-worktree artifact, since no `node_modules` exists here while the lockfile pins `js-yaml@4.1.1` and the failing module is the auto-install cache's `5.4.1`. The `Result` is correctly bounded to executable behaviour in the locked dependency environment and to the gate's inherited architecture failure, and it makes no delivery or downstream claim. | The re-run block above. Independent replacement for the clone half: `ls -d node_modules` → `No such file or directory`; `grep -n '"js-yaml"' package.json` → `106: "js-yaml": "^4.1.1",`; `grep -n 'js-yaml' bun.lock` → `115: "js-yaml": ["js-yaml@4.1.1", …]`; `git --no-pager diff --name-only 97f9481e HEAD -- package.json bun.lock '.claude/hooks/tests/*'` → no output, `exit=0`, so the item's diff touches neither the dependency set nor the tests. Inheritance of the gate's red step: `git cat-file -t HEAD:.dependency-cruiser-known-violations.json` → `fatal: path … does not exist`, and the same against `main`. |

## Verification coverage against changed surfaces

The range this round rules on, `363b4aade58445802594c6ae75c207af8008fb31..0b2d76f2d0bc958aa98f36717b2cda086df9d6ed`,
touches no path outside `.akrogon/reference-index-rows/`. Its ten commits are the eight post-rebase
repin and re-verification commits and the two round-8 hunt reports; I listed every commit's paths
individually and the union is `judge/reports/judge-{0,1}.md`, `judge/round-{1,2,4,5,6}/repair.md`,
`judge/round-{1,2,3}/verdict.md`, `verification.md` and `qa/chunk-01.md`. Both hunters declared window
ends short of this code SHA — judge-0 read to `fb63549e`, judge-1 to `fb63549e` — so I re-ran the whole
contract set at `0b2d76f2` myself rather than at either window end; the two commits past `fb63549e`
are the hunt reports and add nothing else.

The item's only implementation surface, `.claude/docs/reference-index.md`, is unchanged since the
round-1 repair. Its four contract commands are green above, both discriminating commands red against
both unfixed base indexes, both reachable index-reading hook tests pass, and all three named satellite
tests were run directly. The `quality.ts gate` was re-run by this seat at this code SHA and its
recorded signature reproduced, including all eight green step counts, with tracked artifacts restored
afterwards. No changed surface is unverified.

Hunter-authored repairs were verified independently at current HEAD under the system policy: the eight
repin commits in this window change only committed proof artifacts inside this item's folder, every
`- [x]` fix row across the five repair files names a branch-reachable commit (`rows=31 bad=0`), and the
gate record's repin to `4e7fef2c` is backed by a commit whose non-`.akrogon` tree is identical to
`HEAD`'s. Neither hunter report was edited by this seat, and no accepted finding was repaired during
this step — there are none.

## Reference index and documentation ruling

Reference index first. `issues/config.yaml:5-6` declares
`grounding.index: .claude/docs/reference-index.md` and `issues/.scripts/audit-reference-index-drift.ts`
is present, so the scripted path applied and no manual drift check was substituted.
`bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows` returned `exit=0`
with
`{"base_ref":"97f9481eb31834b637a1dcd6d323b5b5d20361ef","head_ref":"worktree-reference-index-rows","rows":[],"unscriptable_reasons":[]}`.
Zero rows: no changed indexed path between the merge base and head, therefore no inline-repair-eligible
row to union and no ambiguous row to rule on. The empty result is a no-regression check only, not proof
that the three rows exist; that is proved by the exactly-one-row check, which is red against both
`587b98de` and `97f9481e` and green at `HEAD`, as recorded in the `F-framework-judge-0-47` row. No row
needs a code change, so nothing here forces another hunt.

Documentation rule next. No documentation update is called for. The whole range under judgment changes
only this item's own proof text under `.akrogon/reference-index-rows/`, and none of it moves an agent-
or user-facing contract, convention, routing rule, schema, guide, subroutine, or an indexed file whose
linked docs could now be stale. The item's own delivered change, the five index edits, is itself the
index update, and the source it describes was re-read this round and still matches:
`verify-satellite-tokens.mjs:25` calls `assertSameFileIdentity` before `loadSatelliteTokens` on `:27`,
and `verification-gates.json:11` passes the named canonical anchor.

Commits after the code SHA: this verdict artifact alone, at
`.akrogon/reference-index-rows/judge/round-8/verdict.md`, inside this item's own folder. No `docs/`,
`README.md` or index edit was needed, so none was made, and no code path moved.

## Open verification gaps carried forward

1. The `js-yaml@5.4.1` Bun auto-install `SyntaxError` behind the direct run of
   `test-satellite-token-location-gate.ts`, and the missing
   `.dependency-cruiser-known-violations.json` baseline behind the red `quality.ts gate` `architecture`
   step. Both are inherited on the merge base as well as on the branch, both reproduce under this
   seat's own runs, neither is filed as a finding. The first is now measured to its cause rather than
   only disclosed: there is no `node_modules` in this worktree, so Bun resolves `js-yaml` from its
   global cache at `5.4.1` while `bun.lock:115` pins `4.1.1`. Carried from rounds 5, 6 and 7.
2. `design.md:46` and `:56` still carry the "four-column" error and the false discharge of the
   mandatory negative-and-edge-case line. Amending the creation-locked file still requires a ruling
   nobody has sought; the corrections remain recorded in `verification.md`
   `## Corrections to creation-locked design lines` with the `chunk-01.md:10` read-first pointer to
   them. Unchanged and still open.
3. New this round, from `F-framework-judge-0-44`, recorded rather than routed. Six identity fields in
   `round-{4,5,6,7}/verdict.md` are not branch-reachable after the second rebase:
   `round-4/verdict.md` `code_sha f49a7926…` and `last_code_commit e5401989…`, `round-5/verdict.md`
   `code_sha 6f878f10…` and `last_code_commit e5401989…`, `round-6/verdict.md` `code_sha 19099d98…`,
   `round-7/verdict.md` `code_sha dfcef1bcc…`. All six still resolve as commits, so no engine read
   fails on them, and `cleanVerdictCurrent` reads only the latest verdict, which this artifact
   replaces. Rounds 1-3 were repinned by `db3372c8` and are clean.
4. New this round, from `F-framework-judge-0-45`, recorded rather than routed and settled on this
   surface. `round-5/repair.md:140-146` concludes the `verification.md:24` citation "was wrong when
   written". It is not: the census is read on `quality.ts:217` through
   `DEPENDENCY_CRUISER_SOFTENED_EDGE_CENSUS_PATH`, so the citation is off by one line and its
   substantive claim holds. The correct account is the one in this verdict and in
   `round-7/verdict.md:125-131`; the round-5 aside is superseded and no seat should act on it to
   rewrite `verification.md:24`'s attribution.

## Routing

No finding was accepted, so no repair is routed and
`.akrogon/reference-index-rows/judge/round-8/repair.md` is not written. No finding was rejected. All
eight are confirmed: five are `CHECKED` premises that survived my own re-measurement, and three are
accurate observations in this item's proof text — a widened-scope discharge that measured a subset, a
false conclusion drawn from a grep that cannot discriminate, and two counting slips inside otherwise
sound blocks. None of them shows incorrect behaviour, violates the locked contract or a safety
invariant, or leaves the required acceptance unestablished. The judge policy makes those nonblocking,
and this verdict does not open another round to perfect them.

This is a clean verdict. The final duty ran in order in this worktree on this branch: reference index
first, then the documentation rule, both recorded above. No hunter report was edited, no accepted
finding was repaired during this step, and no lifecycle state was merged or mutated.
