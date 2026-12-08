# client-voice-spine-trim — implementation report

Base: `21d21e649f` (refreshed three times, every rebase clean with zero overlapping files). Head: `4f0680e9a5`. Reviewed head was `0419643973` on base `2aa27fdba9`; the check.fix handoff records prior reviewed base/head `2aa27fdba9`/`0419643973` and handed-off base/head `21d21e649f`/`4f0680e9a5`. Diff: 114 files, +3427 / −15471 lines, almost entirely data. No product code touched. No new test files. No new test framework.

## Checks (chronological, all under `implementation/`)

| check | result |
|---|---|
| impl-baseline-spine | exit 0 — 205 pass / 1890 expect / 0 skip |
| impl-baseline-readers | exit 0 — 32 reader files, baselines in /tmp/akr-baseline-before |
| impl-compacted-spine | exit 0 — identical 205/1890/0 after compaction |
| impl-compacted-readers | exit 0 — reconstruction-sensitive readers 133 pass |
| impl-final-spine | exit 0 — 193 pass / 1842 expect / 0 skip |
| impl-readers-after2 | exit 0 — all 32 readers identical exit and per-file pass/fail/expect counts vs baseline |
| impl-t4-bytecheck | exit 0 — T4-ALL-CLEAN |
| akrogon verify (pre-refresh) | leaf bd2d44857e61: green (setup + cheap) |
| impl-refresh-spine | exit 0 — 193 pass / 1842 expect on rebased head |
| impl-refresh-readers | exit 0 — all 32 readers exit 0 on rebased head |
| akrogon verify (final) | leaf 04196439738c: green (setup + cheap) |

`impl-readers-after` (first after-run) showed one expect-count diff in capture-failure-mode (41→25); root cause was the harness branching on the dirty worktree while deletions were staged, not a fixture effect — the clean-tree rerun `impl-readers-after2` is identical in every file.

## Done criteria

### T1 — kept outcomes hold the explicit verdict

All outcome classes kept with a concrete per-class reason and an explicit verdict today (193-case suite, exit 0, every existing negative case red-checked below). Red-proof matrix — each mutation applied, one focused run, then reverted with `git diff --quiet` clean evidence (check logs under `implementation/check-impl-red-*`):

| mutation | target outcome | run | result |
|---|---|---|---|
| strip voc frontmatter from research-after.md | spine-start validator (stage 1-2 input integrity) | impl-red-research | RED (1 fail), reverted clean |
| append one byte to s2 voc snapshot | byte identity local s2 | impl-red-byteidentity | RED, reverted clean |
| flip model to claude-haiku-5-5 in prep transcript | checkChildTier tier matrix | impl-red-tier | RED on happy lane only, reverted clean |
| rename first area_facts id in sports-injury.yaml s4 snapshot | allocation equality | impl-red-alloc2 | RED, reverted clean (first attempt targeted contact.yaml which legitimately has no area_facts — mutation no-op, rerun correctly) |
| inject `#` h1 into original/bodies/about.body.md | satellite page-kind subroutine outcome | impl-red-satellite3 | RED, reverted clean (earlier attempts edited the adapted copy and the file in place without hitting line-0 — both confirmed the adapted-copy path is not what the case reads, then the correct target proved red) |
| reinsert planted defect into review/website/after | review plant verdict | impl-red-review | RED on website lane, reverted clean |
| append stale line to review/satellite/diff.txt | adaptations freshness | impl-red-adaptations | RED, reverted clean |
| break one byte in recording/briefs/about.json | transform byte reproduction | impl-red-transform | RED, reverted clean |
| flip one unit disposition to pending in ecommerce good review/before store | sync verdict | impl-red-ecomsync2 | RED, reverted clean |
| blank one section body in landing-page.md | landing chain section-content outcome | impl-red-landing2 | RED, reverted clean |

In-test red proofs that already exist and continue to hold the negative half: proper-noun planted case (website prep), stage-6 prefix corruption plant, execution-missing halt verdict (stage 4 landing), all REVIEW_PLANTS instrument cases (pitch/satellite), ecommerce omit/contradict/equivalent/missing-record/missing-fact verdict cases, research empty/unusable, no-voc/unapproved/approved verdict cases, adjust-tone-lines rejection case (adaptations). Plan-time validator red proofs (check-plan-validator-red2/red5/red6) cover the T5 describe.

### T2 — spine suite went from 202 to 193 tests with an explicit kept set

Before: 205 pass / 1890 expect / 0 skip (includes the 3 T5 validator tests added at plan time on top of the original 202). After: 193 pass / 1842 expect / 0 skip. The case-level diff is exactly the D1 ledger: 4 pure transcript scans (website worker-context retired-name scan, satellite (c) ban-list scan, pitch retired-method scan, landing copy-execution formula-stock scan), 3 retiredNameHits instrument self-tests + the helper, 5 meta-shape cases (local capture metadata, spec-sections meta, unique-pages meta, review/website meta, stage-6 verify meta pin). One ledgered case kept under the escape clause: the ecommerce `meta.json...tier` case, whose tier half runs `tierCheck` per session — the same recording-integrity verdict class kept in every other lane; documented in plan.md implementation notes. `scripts.json` coverage case kept (structural coverage proof). All checkChildTier cases kept. adaptations file: all 4 cases kept, nothing dropped. No skips introduced (grep: zero test.skip/todo/if in both files; the one comment match is doc text). The wait-bucket warnings (record-design-step-timing, landing-composition, unit-path-authority) are inside the 34-file reader suite and passed unchanged.

### T3 — nothing left that no test reads

Corpus scan: every tracked `*.test.ts` + capture scripts + scoreboard + workflow scripts. Two unread capture-output trees found and deleted: `landing/research/` (260K — written by capture-landing.ts `--case research`, read by nothing; the landing chain replays landing/happy) and `research/*/artifacts/` (80K over four cases — capture-research.ts writes the tree, nothing reads it back). Deletion run: full 34-file reader suite before and after, identical exit codes and per-file pass/fail/expect counts. `local/rebuild/` kept: it is the input chain of the documented wireframe rebuild procedure (which exists to feed capture inputs), not test data. Static scan refined with the dynamic case enumerations (ECOM_CASES, RESEARCH_CASES, REVIEW_LANES) before any deletion. 26 files removed, each with its own Test-Change trailer.

### T4 — capture website inputs byte-identical

`git diff --quiet 4726897681 HEAD` over capture-website.ts itself, website/business, website/inputs (both wireframes/overrides.yaml copies included), ecommerce/{business,inputs,records,pages}, research/build/01-research/research-after.md: zero diff, logged green in impl-t4-bytecheck. Additionally every file under any `artifacts/` workspace tree (the input chain restoreWorkspace consumes for refine/repair/rewrite/spec-sections/unique-pages) is byte-unchanged — compaction touched only `transcript*.jsonl` files at session roots. Capture driver inputs (scripts/fixtures/wireframe.md, scripts/operator-values, landing-inputs) byte-clean.

### T5 — validator + stamp coverage

Committed describe `spine start: committed capture inputs pass their existing validators` (3 tests) runs at spine start: check-voc-research over all four committed research case outputs, check-local-facts over the committed s1 facts file, and the real prepare-briefs over the committed satellite seed on a fresh placement. Green in every suite run. Stamp audit (`/tmp/stamp-audit.py`, never committed): 38 meta.json/evidence.json/PROVENANCE.md files audited for model/date/commit/command facts.

```
GAP landing/execution-missing/meta.json: missing: model
```

One gap, verbatim. Explanation: execution-missing launches no session (`sessions: []`) — the copy-execution stage stops at MISSING before any model runs, so there is no model to record; the absence of the model fact is itself the recording's content. Not patched, per plan D10.

## Non-obvious findings

- Transcript compaction (wave 2) dropped entry types api-request-blob/api-request/api-request-shape/data-flow-records, non-`hook_` attachments and their rendered copies, bookkeeping keys (wireToolInputs, advisorModel, requestedModel, cwd, gitBranch, permissionMode, userType, version, isSidechain, isApiErrorMessage, apiMetrics, cacheControl), and thinking blocks; capped tool_result text at 2048 bytes with a numbered-lines reconstruction exemption (website-rewrite reconstructs pre-review pages from Read tool_result blocks and parses untruncated candidate JSON) and Write/Edit/MultiEdit payloads at 4096 bytes. 44.9 → 10.9 MB across 69 transcripts; zero files over 512 KB; suite output byte-identical before and after.
- `capture-failure-mode.test.ts` branches on worktree dirtiness — a reader-suite comparison run must happen on a clean tree or expect-count comparisons are meaningless for that file.
- The satellite h1 case reads `recording/original/bodies/`, not the adapted `recording/bodies/` copy.
- The duplicate sweep found no removable duplicates: every duplicated byte string is a copy inside a consumed chain (byte-identity proof material, capture-committed artifacts trees, review before/after inputs the cases compare against, or the byte-locked wireframes/overrides.yaml pair).
- validator map open question from the design, resolved at plan time (D6): voc-research → check-voc-research.ts, s1 facts → check-local-facts.ts, satellite seed → real prepare-briefs. Inputs with no existing validator (website/business shape beyond those two files, wireframes/page-plan inputs, landing-inputs, operator-values, pitch inputs, ecommerce inputs, review before-trees) are replay-internal by construction: the spine replays them through the real pipeline every run, which is a stronger check than any shape validator, so no new validation machinery was added.

## Numbers

- Fixture total: 48.8 MB (base) → 13.7 MB tracked bytes (14.6 MB before the wave-4 deletions), inside the plan's under-15-25 MB target. 512 KB sweep: 0 files over.
- Suite: 13.81s baseline → 13.87s final (no speed goal; parallelization untouched).
- Expect-count deltas explained: 1890→1842 = 12 dropped cases worth of expects; every kept case's asserts unchanged.

## Not done (deliberate)

- No recording re-captured, no meta.json hand-patched, no freshness hash, no new stamp schema — per brief.
- local/rebuild/ kept (see T3).
- technical-SEO spine: out of scope, separate leaf.
- The dedupe-missing-transcripts future leaf gets a fixture 10.9 MB lighter in transcripts already.

## check.repair B — 2026-12-04: T1 stage-1 gate proof (F2)

Head: `04196439738c2d12b383c22565c30bf9fe646105`. Added the omitted D9 stage-1 deliberate-break proof without a lasting code or test change. Temporarily inserted `return { decision: 'allow' };` before `runEnforcement(invocation, { phase: 'pre', sessionId })` in `pretool-skill.ts`'s `runAdmission`, bypassing admission and declared-output authority creation. The original source bytes were restored in `finally`.

Both runs used the unchanged existing cases through `akrogon run-check` with `bun test --timeout=30000 --isolate ./.claude/hooks/tests/client-voice-spine.test.ts -t 'stage 1: research write gate'`. Broken gate: `check repair-b-stage1-red: 1 implementation/check-repair-b-stage1-red-1796413254226-805396.log`, both cases fail (declared write incorrectly denied, undeclared dispatch incorrectly allowed). Restored gate: `check repair-b-stage1-green: 0 implementation/check-repair-b-stage1-green-1796413263410-819410.log`, both cases pass. Same two cases and same 187 unrelated filtered cases in both commands. No assertion was changed.

`check repair-b-restored: 0 implementation/check-repair-b-restored-1796413286184-834013.log` confirms index/worktree match HEAD with no untracked files. Logs read back. F2 is closed. T5's validator ordering (F1) is still open and handed to A with its acceptance proof; the earlier T5 statement that the final describe runs at start is incorrect on this head. No merge readiness is claimed by this record.

## check.fix — review B F1 repair (2026-12-04)

F1 (validators executed after the replay stages): the validation now runs in one module-level IIFE in `client-voice-spine.test.ts` placed before every describe that replays a validated input. A tampered input throws during file evaluation: bun reports one unhandled error naming the validator and the input, and no stage test body executes. The three existing cases are kept as pins over the validation result (`captureInputValidation`), re-running nothing — visible suite evidence of which inputs the load-time validation covers, no parallel validation suite added. `ed07`'s seed read moved below the validation so no input read precedes it. Commit `4f0680e9a5` (pre-rebase `3e6c31f2ad`).

Evidence, all on the rebased head `4f0680e9a5` unless noted:

| run | result |
|---|---|
| fix-f1-spine-green (pre-rebase) | 193 pass / 0 fail / 1837 expect |
| fix-f1-tamper-voc (pre-rebase) | exit 1 — unhandled load error `check-voc-research build exit 1` / NO_FRONTMATTER, 0 pass, no stage test body executed; reverted, git-diff clean |
| fix-f1-tamper-facts (pre-rebase) | exit 1 — load error `check-local-facts s1 exit 1`, 0 pass; reverted clean |
| fix-f1-tamper-seed (pre-rebase) | exit 1 — load error `prepare-briefs on the committed satellite seed exit 1`, 0 pass; reverted clean |
| fix-f1-final-spine | 193 pass / 0 fail / 1837 expect on `4f0680e9a5` |
| fix-f1-rebased-tamper-voc | exit 1 — same loud load failure on the rebased head, 0 pass; reverted clean |
| akrogon verify | leaf 4f0680e9a5: green (setup + cheap) |

The pre-rebase tamper runs carry over per the rerun rule (main's intervening commits touch no file the validation or its inputs depend on — zero overlap confirmed), with the voc class additionally re-proven on the rebased head. Expect-count delta vs the reviewed head (1842 to 1837): the old test-body validators re-ran the checks inside the tests (8 expects); the pins assert the already-established result (3 expects). No assertion weakened: the load-time throw is strictly stronger — it fires before any test body, where the replaced assertions fired after all of them.

F2 was repaired by B in check.repair (stage-1 gate-break record in review-B.md; the repair added no branch-file change).
