# Review A: print-plan-dirty-tree

Base `048383df93`, reviewed head `089e6dee62`. Whole initial diff (3 files, +27/-5) judged blind against plan.md, design.md, brief done-criteria and the live checkout.

## Behavior and contracts

- `allowDirtySource?: boolean` added to `ReplayConsumerOptions` (satellite-replay-consumer.ts:48), default refuse; the only behavioral change is `options.allowDirtySource !== true` gating the `DirtyWorktreeError` throw (:186). Repo-wide grep: the option appears in exactly four places — declaration, gate, the print-plan call site (run-satellite-live-replay.ts:2437) and the new test. The ~40 other callers and capture scripts cannot pass it; default refusal intact.
- The other three driver call sites (replay :1578, trial :2192, record-snapshot :2336) are unchanged, verified in the diff.
- Header comment (run-satellite-live-replay.ts:23-28) names replay + trial modes as refusing (exit 2, provenance reason) and `--print-plan` as not refusing — criterion 3 satisfied; the `USAGE` const makes no dirty claim, so nothing else went stale. Docs check: grep for `dirty` across `docs/` and workflow docs is empty; the header is the only spec surface. No documented behavior changed outside this comment.
- No AREA.md touched; no `.env` interaction; `env_names` empty; no grants or paid launches (log count in `implementation/` matches the report's list, no unexplained paid activity).

## Criteria mapping

- C1: dirty-clone run of the unchanged print-plan test is green on `089e6dee62` (check-print-plan-dirty, 15.4s); `--fixture-root` conflict still exits 1 on the dirty tree (check-conflict-error). Only the refusal is bypassed.
- C2: replay mode exits 2 `dirty-worktree` (check-replay-refusal), `trial --record-snapshot` exits 2 with `consumer/` absent (check-snapshot-refusal, freshEvidenceDir creates the dir but the refusal precedes the build). The unchanged `dirty worktree throws` case proves the no-option direct call throws (check-refusal-case).
- C3: header text verified live (check-header-doc).
- `akrogon verify` receipt green on `089e6dee62`.

## Tests

- New case is additive at the real boundary (the exported function, scratch git repos, PATH shim — no mocks of the unit under test), shown red at plan time (check-allowdirty-red) and green on head. Asserts committed bytes (`package.json` equals `git show HEAD:`) and that the untracked dirty file is absent — it pins the archive provenance, not just the bypass.
- One Nit below; no missing-case blocking: criterion scenarios are all covered by a test or a recorded run.

## Findings

### Nits

- N1 `Test-Change:` trailer on `dc90acad5d` names the added case and reason but does not state that no existing expectation changed, as the implement-issue trailer convention asks. Concern: none today — the diff is purely additive and the phase guard accepted the trailer. Deferred because it cannot be fixed without history rewriting and has no consequence. Promotion evidence: a guard or reviewer that checks the wording itself.

No Fixes. No operator actions. No refresh needed during review (head was already on `origin/main`).

Verdict: nits.
