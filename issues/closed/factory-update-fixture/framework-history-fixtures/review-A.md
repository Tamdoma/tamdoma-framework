# Review A: framework-history-fixtures

Initial review, slot A, blind. Base `880da6e2331fb8b2ff81912cec406ff50b41a10b`, reviewed head `7a7d2959b76ee3a59217d0e249925b7cb72be39b` (three commits: test-first `9ca47811dd`, runner+drops `41750ca07f`, the move `7a7d2959b7`).

## What was inspected

The whole diff `origin/main...HEAD` (12 files: runner, release-build, harness, both proof test files, seven moved fixtures), against `brief.md`, `design.md` (locked verbatim decisions + correction), `plan.md` D1–D11, `implementation/report.md`, and the kept run-check logs. Live contracts: `publishFixtureRelease` inherits the new drop through `RELEASE_DROPS` (correct, as the design requires — moved fixtures publish consumer-shaped release trees), `transition-five`'s copied updater folder inherits it the same way (verified in the moved file), `spaced-checkout.test.ts` copies unmoved files only.

## Evidence assessment

- Criterion 1: `check c1-release-tree: 0` — release tree scan is direct and correct. `check c1-consumer: 0` — log shows 130 PASS lines across both shapes, exactly one `SKIP framework-history: folder absent` per shape (the release-strip `workflow-shape` SKIP line is distinct, as the design predicted), `58 passed, 0 skipped, 0 failed` and proofs exit 0 in both unfetched and fetched shapes, and the fetched shape verified `PRE_CHANGE_READER` resolving as `commit`. The proof observes what the criterion names at the real boundary. Pre-change red evidence exists (readiness leaf-review-B: unfetched proofs exit 1 on `cloneSharedFramework(dir, OLD_BASE)`; reproduced at planning in `check-plan-red-depth1-harness-proof: 1`).
- Criterion 2: `check c2-framework-suite: 0` — 65 passed, 0 skipped, 0 failed, all seven `PASS framework-history/<name>` lines. Note: in the framework layout the moved fixtures run last (top-level glob then folder glob), which the plan's D3 ordering names and no criterion constrains otherwise.
- Criterion 3: `check c3-depth1-suite: 0` — 58 passed, 7 skipped, 0 failed in a verified depth-1 clone; every moved fixture's SKIP line names its exact pinned commit, none FAIL. Pre-fix violation shown red at planning (`check-plan-red-depth1-history-read-count: 1`, plain `git ls-tree … not a tree object`).
- Deliberate break (standing design): recorded in report — counting the folder SKIP line turns the new uncounted-summary case red with the exact predicted output; reverted before commit, post-revert green. Satisfies the correction's proof.
- `akrogon verify` green on the committed head, receipt honestly reused after a trailer-only rewrite (same tree hash; the report records the rewrite and the reuse accurately).
- Test discipline: tests committed test-first with `Test-Change:` trailers; the moved-file citations cover both old and new paths after one rewrite iteration. No test deleted; the `fixture-harness-proof` OLD_BASE expectation change cites the real source (consumer/shallow checkouts the leaf makes the proofs run in) and keeps the object-sharing proof non-circular via a dangling object — sound.
- `run-fixtures.ts` stayed import-free; the folder line is uncounted per the correction (verified in diff: plain print after the loop, never enters `skips`); exit logic untouched.
- No credentials, no paid launches, no model-choice criteria — the review launches nothing.

## Findings

No Fixes. Criteria, design exclusions and decisions all hold against the diff; every done-criterion has a green real-boundary proof on the reviewed head.

### Nits

- N1 — the `run-fixtures.ts` header comment still opens "Runs every `*.fixtures.ts` file in this directory", not mentioning the `framework-history/` subfolder glob or the folder-absence SKIP line the file now implements. Reproduction: read lines 1-9 beside the entries construction at lines 20-35. Deferred because no behavior is wrong and nothing fails or misleads a check today; promotion evidence would be a consumer of this header (doc, proof copy logic, or maintainer-facing guide) making a decision that the incomplete sentence breaks.
- N2 — `existsSync(historyDir)` treats a plain file named `framework-history` as "present" and `readdirSync` would then throw an uncaught error before any fixture runs. Reproduction would be a handcrafted `touch test/framework-history` in a consumer, which is test-machinery input, not a realistic source: no writer (release, updater, fixture) creates a plain file at that path, so no Fix. Promotion evidence: a real consumer or framework checkout state that carries a plain file there.
- N3 — the depth-1 SKIP lines for moved fixtures appear after the synthetic fixtures in c3's output because the folder glob sorts after the top-level glob; the criterion does not constrain order and the named-commit assertions are unaffected. Recorded for completeness; no promotion path beyond a criterion change.

## Verdict

`nits` — no blocking findings; the three Nits above are deferred concerns with their promotion evidence named.
