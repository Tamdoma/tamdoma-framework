# Review A: r2-list-cursor

Base: `d568b9e2e0` (origin/main at review). Reviewed head: `1f02b68105`. Diff: 3 files, +41/−17 — exactly the owned surfaces plan.md names, nothing else; no `issues/` files on the branch, no consumer files touched (`deploy-core.ts`, `emdash-profile.ts`, fleet scripts confirmed absent from the diff).

## Verdict: ready

No Fixes, no Nits.

## Judgment against the plan, brief and design

**D1 cursor loop — correct as implemented.** First request `/r2/buckets` bare; accumulation via `push` across iterations in one array; exit on `result_info?.cursor === undefined`; continuation `/r2/buckets?cursor=${encodeURIComponent(cursor)}`. No `per_page`, no repeated-cursor guard, no fallback — each exclusion matches the locked design text. The false single-page comment is deleted, not replaced. Dry-run behavior unchanged (the dry-run envelope carries no cursor, so the loop returns after one iteration, same as before). Error handling unchanged — page-2 failures take the same `haltRestFailure` path page 1 took before the change.

**D2 envelope reuse — correct and the smaller diff.** `CfResponse<T>` deleted, `CfEnvelope<T>` imported and used as the `request` return annotation; one home for the envelope shape. The shapes were structurally identical except `result_info`, so no call site moves.

**D3 `cursor?: string` on `CfResultInfo` — optional, non-breaking**; fleet `run-watch-install.ts` and the other `CfEnvelope` consumers are unaffected (confirmed in the typecheck lane).

**D4 consumers unchanged — verified**: the diff touches no consumer; the interface type `Promise<Array<{ name: string }>>` is unchanged, so their reliance on the full list is exactly what the fix delivers.

**D5 test shape — correct**: extends `emdash-profile.test.ts`, no `package.json` change needed, `/`+`+`-bearing cursor exercises percent-encoding through the exact-URL assertions.

**D6 exclusions respected**: no other single-page list in cf-rest was touched (`listWorkerScripts`, `listWorkerDomains`, `zoneByName`, `listEmailSendingSubdomains` all verified unchanged in the diff).

## Done-criteria proof review

- **Criterion 1**: proof command matches plan.md verbatim (`bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts`), run on the reviewed head `1f02b68105`, exit 0, 53 pass 0 fail (`check c1-r2-cursor-proof: 0 check-c1-r2-cursor-proof-1795886462544-1816857.log`). Red-on-main evidence present and matches the criterion's required shape: `check-red-r2-cursor-main` exit 1, received array missing the page-2 bucket — the #891 defect. The new behavior shows deliberate-break reds for all three conditions the criterion states (threading `?cursor=wrong`, aggregation overwrite, termination extra request), each discarded after recording — the termination violation correctly fails both the new two-page case and the existing single-page case, proving the single-page condition has a catching test.
- **Criterion 2**: proof command is the brief's verbatim `bun run framework:verify:cheap`, exit 0 on the reviewed head with `skills:typecheck` and `hooks:typecheck` lanes Done (`check c2-framework-verify-cheap: 0 check-c2-framework-verify-cheap-1795886495637-1819002.log`), confirmed a second time inside `akrogon verify`'s fresh-checkout cheap lane (`verify cheap: 0 check-cheap-1795886533134-1838832.log`, leaf receipt green on `1f02b68105`).
- The criterion-1 green runs correctly postdate the latest change to the test file (committed at planning, unchanged since; the only later event was the clean rebase, and the proof was rerun on the rebased head). No proof-command corrections to judge. No skipped or filtered tests: the diff adds one case and changes nothing else in the file.

## Test quality at the boundary

The test drives the real `listR2Buckets` through a stubbed `fetch` — the real HTTP boundary, no mocking of the unit under test. The stub's second page is reachable only through the documented `cursor` query parameter, so a wrong parameter name fails instead of mirroring a client mistake. Assertion exactness (`toEqual` on the whole calls array) catches dropped threading, mis-encoding, missing accumulation and extra requests — matching what the recorded violation demonstrations show. Nothing in the test decides pass/fail by model-written text, count or similarity.

## Test-Change trailer

`git log --format='%(trailers:key=Test-Change,valueonly,unfold)' origin/main..HEAD` emits exactly one single-line trailer naming the test file, what was added and that no existing expectation changed — correct per the trailer rule.

## AREA.md check

No `AREA.md` in the reviewed diff — the path-listing check does not apply.

## Docs

No documented behavior changed: the sweep of `docs/`, `.claude/README.md`, `.claude/guides/`, `.claude/skills/AREA.md`, `dev-cf-workers-deploy/SKILL.md` and `admin-emdash-fleet/SKILL.md` for `listR2Buckets`/`r2/buckets` finds no claim; the only false statement was the deleted code comment. One line recorded as required: no documented behavior changed.

## Checks

`akrogon verify` receipt green on the reviewed head: setup 0, cheap 0. No red retry or known-red judgment was needed anywhere in this leaf. No paid or live sessions — every proof is local and deterministic per signpost 5a, so no grant evidence to compare. No abandoned capture pairs (every run-check printed its `check` line; the one tool-timeout at planning was a land-hold wait whose rerun completed and is recorded in plan.md).

## Report accuracy

`implementation/report.md` matches the live evidence: refresh SHAs correct, wall time for the minutes-sized proof recorded (22.3s — plausible under the parallel lanes since the longest lane is the ~22s satellite fixture network, and independently confirmed by the verify receipt), limitations carried from plan.md, no unverified criteria. The report's claim that the pre-rebase green was superseded by the rebased-head rerun is accurate.
