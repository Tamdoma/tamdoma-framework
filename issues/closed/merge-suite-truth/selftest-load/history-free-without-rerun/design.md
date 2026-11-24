# Design: history-free-without-rerun

## Binding decisions, verbatim

### Signposts (forks/signposts.md), heading `## Taken`

A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a, 9a.

Reason: the operator asked for removal over addition, systems first, and no flaky or redundant tests. Each pick removes a copy, a second checker or a growth path. 1a and 3a remove the duplicate truths behind #860, #861 and #835. 4a removes misfiring hook layers. 5a adds the missing outflow to the test stock: tests flow in with every leaf and nothing flows out, so suite time and load-driven reds grow. 6a refuses to stack a fix on a cause another repo just removed. 7a keeps every commitment visible without changing what a run buys. 9a works the constraint every other leaf pays first.

Gives up: per-leaf full-suite feedback, migration of live networks, renewal-off safety by default, and fast handoff of merge-timeout fixes before HEAD is measured.

Drops A would make: none.

### verify-load (forks/verify-load.md), heading `## Taken`, A's pick under full autopilot (signposts: A), 2026-11-23

- **Q1: O1** (B, with C's minimal gate repo). One leaf deletes the nested test `test:satellite-content exits 0` in `verify-history-free.test.ts`, deletes `materializeFramework` and its checkout copies (the gate test runs on a scratch repo with one site commit and the marker, proven by P-gate), and deletes the two remaining history readers, `chrome-label-context.test.ts:144-145` and `writer-contract-context.test.ts:282-283` (base-versus-head proofs kept as permanent tests). Proof once in the leaf report: a grep of the suite's paths for history reads (`'show'`, `merge-base`, `AKROGON_BASE`, `origin/`) listing only scratch `git init` roots, and one scratch-consumer run of `bun run test:satellite-content`, neither kept. Before the leaf is cut, the door reads both deleted test bodies against their owning leaf briefs, so no assertion nothing else covers is lost. Reason: signpost 5a (the nested rerun goes) and the merge record: the nested copy is the top timing-out test at merge (157 s median, 266 s p90 against 300 s), while the direct run takes 28-55 s. Rejected: O2, A's own blind pick, defeated by that record. O3, git env tricks, which break scratch `git init` tests or do not hide the cwd `.git`. O4, a source-text pin on a removed cause.

- Correction 2026-11-23 after the final-shape checks (A's pick, one batch):
  - Q3 now: the test's hand-built consumer takes the caller's env, `env: { ...process.env }` at `backlink-capture-seeds.test.ts:24`, as `createReplayConsumer` builds it (`satellite-replay-consumer.ts` copies `process.env` and strips four keys, PATH kept). No spawn changes. Reason: the PATH-less env exists only in this test's cast `as ReplayConsumer`, so the whole class goes with that one illegal state, while spawn edits would chase every hop (`:196`, `build-slice-technical-pack.ts:65`, `:313`, `promote-deliverable.ts:37`). Proven by P-851-fix. Done-criterion proof: the P-851-fix command passes on the leaf's tree, bun only in a folder outside the default search path and that folder on PATH, the #851 reproduction (correction checks B and C, 2026-11-23: the P-851 command keeps bun off PATH and stays red after this change). Replaces the earlier Q3 O1 (spawn edits). B's earlier objection, that PATH defeats the test's empty env, is answered by the test's own comment: it proves a consumer without its fixture tree, and the env plays no part.
  - Q1 now also deletes `verify-history-free.test.ts:131-150`, the test of `materializeFramework`, and the door's pre-cut read covers every deleted test body (the nested rerun, the marker test, and the two history readers).

Exclusions: Q2 (lane limit) is Off route and this leaf changes no lane, cap or limit. Q3 belongs to seed-test-caller-env. Q4 is no change. Q5 seeds are the door's, filed through seed-issue. replay-consumer-cost belongs to replay-install-link.

### Standing design

/home/ivan/.akrogon/releases/14774a0ecf72de2e2b12c6bb0ae94e25f7b1098d/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the leaf deletes tests, so the deletion line governs. Each deletion is judged as one batch with its reason, recorded in the pre-cut read under verify-load `## Charting proofs`: the nested rerun duplicates the rest-b run, the marker test guards only the deleted helper, and the two base-versus-head tests hold a leaf-scope diff expectation that a consumer cannot run. No test is added. The schema-gate test stays as the proof of criterion 2 and changes only how its scratch repo is built. The one-time grep and scratch-consumer run of criterion 3 are report evidence, not kept tests. No machinery is built.

Operator decision, 2026-11-23, on review-B F1: the loss of the only recurring consumer-boundary check (the #690 history shape) is an accepted risk. It overrides the regression-retention line and the testing guide's cheaper-kept-test rule for this leaf only. No replacement check is added, and F1 needs no code change.

## Leaf architecture

- Owned surfaces: `.claude/hooks/tests/verify-history-free.test.ts`, `.claude/skills/write-satellite-content/test/chrome-label-context.test.ts`, `.claude/skills/write-satellite-content/test/writer-contract-context.test.ts`.
- The schema-gate test's scratch repo: `git init -b main`, one site commit, `refs/remotes/origin/main` at it, `refs/remotes/origin/HEAD` pointing to `origin/main`, and `.claude/installed-release` holding 40 zeros. The gate is `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts` (`GATE` in the test) (B,C). P-gate (verify-load `## Charting proofs`) ran it with that repo as cwd and observed exit 0 with `skipped: true` in all three cases. The marker on disk is enough: B's leaf review probe found the same skip with the marker committed or only on disk, reason `installed consumer: .claude/installed-release is a regular file and no base was supplied`, and with the marker absent the gate returns no `skipped` key or exits 1 `UsageError`, so `expectSkip` keeps its strength on the minimal repo (B).
- `consumerEnv`, `spawn`, `git`, `expectSkip` and `MARKER_REL` stay only if the gate test still uses them. `TEST_TIMEOUT` and `SUITE_TIMEOUT_MS` go with their uses (C).
- `package.json` is not changed: `framework:verify:rest-b` keeps its `test:satellite-content` run as the one run.
- Consumers that rely on the deleted helpers: none outside the file (`materializeFramework` and `buildConsumerScratch` are module-local).
- The `createLinkedRepo` import in the two satellite test files stays if other tests there use it. Open for the plan: list each import's remaining users after the deletions.
