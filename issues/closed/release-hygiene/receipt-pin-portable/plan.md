# Plan: receipt-pin-portable

Scope (design Q2 only): the test `receipt epilogue_sha256 matches the epilogue recorded at source_revision` in `.claude/hooks/tests/gate-receipts-live-replay.test.ts` reports `(skip)` where the receipt's recorded `source_revision` object is absent, and runs unchanged where it is present. Q1 and Q3 belong to sibling leaves.

## Decisions

- D1. Presence probe is `git cat-file -e "<source_revision>:.claude/skills/test-verify/SKILL.md"` with `cwd: repoRoot` — the exact object the pin test reads, per design C R1. Nonzero exit (absent object, non-repo checkout, partial clone that cannot fetch) means skip. Skip and read cannot disagree because both use the same object spec taken from the same parsed `source_revision`.
- D2. Probe and receipt parse run once at module load: hoist `const receipt = JSON.parse(fs.readFileSync(receiptPath, 'utf8'))` to file scope (tests 1's provenance builder already reparses; unify on the hoisted parse) and `const epilogueSourceObjectPresent = spawnSync('git', ['cat-file', '-e', receipt.source_revision + ':.claude/skills/test-verify/SKILL.md'], { cwd: repoRoot, encoding: 'utf8' }).status === 0`. One git spawn per file load satisfies the design's "Open for the plan" question (bun runs each file in its own worker process under `--isolate --parallel`, so module load is the once-per-run point).
- D3. Wrap the pin test as `test.skipIf(!epilogueSourceObjectPresent)('receipt epilogue_sha256 matches the epilogue recorded at source_revision', ...)`. `skipIf` prints `(skip)` and never counts as pass or fail (verified: bun 1.4.4 prints `(skip) guarded case` with exit 0). Never an early `return`, per design.
- D4. The pin body is unchanged: `git show <source_revision>:.claude/skills/test-verify/SKILL.md`, extract `#### Repairs epilogue` through the next `### `, sha256, compare to `receipt.epilogue_sha256`. It must keep comparing to the recorded-revision hash, never the current file's hash — that is the B-F1 guard.
- D5. No committed regression test for the skip. The observable result is runtime-conditional (object present vs absent), so its proof is the criterion-1 scratch-repo run below; a committed test asserting "skip" cannot exist inside the same process. No new test file: owned surface is this one test, per design leaf architecture.
- D6. Criterion-3 proof replays the B-F1 move at runtime: patch the committed receipt's `epilogue_sha256` to the current epilogue hash computed in the same run (keeps the proof calendar-stable), run the file, restore. The pin fails and both replay tests stay green under the declared-drift sidecar. No `Test-Change` trailer needed: no committed test file changes except the pin's skip wrap, which lands as the leaf's own commit and does carry `Test-Change:` citing brief criterion 1.
- D7. No credential or env needs. `akrogon status` `Missing:` lines: none (`env_names: []`).
- D8. Observation, not scope: `efe5dad5e` (the recorded `source_revision`) is an unreachable commit in the framework object DB — present locally (`git cat-file` and `git show` succeed) but not an ancestor of `HEAD`/`origin/main`. The pin stays live in this checkout; a fresh `git clone` or GC drops the object and the pin then skips by design. Recorded for B's review; no action in this leaf.

## Read-first

- `.claude/hooks/tests/gate-receipts-live-replay.test.ts` — the owned test file.
- `.claude/workflow/scripts/check-gate-run-receipts.ts` — checker; `validateReceipt`/`declaredEpilogueDrift` define the sidecar semantics criterion 3 relies on (unchanged).
- `.claude/workflow/scripts/fixtures/gate-run-receipts/receipt.json` — `source_revision efe5dad5e…`, `epilogue_sha256 d1c34cc4…` (unchanged).
- `.claude/workflow/scripts/fixtures/gate-run-receipts/receipt.epilogue-drift.json` — declares `958d5c5c…` = current epilogue hash (unchanged).
- `.claude/workflow/scripts/run-gate-receipts-live.ts` — recording script; shares the epilogue extraction rule (unchanged).
- `.claude/hooks/AREA.md` — selftest entry (`bun run hooks:selftest`, `bun test --isolate --parallel` from repo root).
- `package.json` — `hooks:selftest`/`framework:verify` reach this file.
- `learnings/LESSONS.md` — 2026-09-30 git-fixture-temp-parent (scratch repos can inherit a parent `.git`), 2026-09-13 bun-test-path-needs-dot-slash (`bun test` needs `./` prefix on the file path), 2026-10-05 leaf-worktree-needs-bun-install.

## Needed interfaces

- `test.skipIf(flag)(name, fn)` — bun:test 1.4.4, verified: prints `(skip) <name>`, exit 0, `0 fail`.
- `spawnSync('git', ['cat-file', '-e', spec], { cwd: repoRoot })` — exit 0 iff the object spec resolves.
- `epilogueShaOf(text)` — existing in-file extraction helper, reused by the unchanged pin body.

## Checklist — serial-solo

One unit; the run is serial-solo (A implements, no workers).

- U1. `.claude/hooks/tests/gate-receipts-live-replay.test.ts` — hoist receipt parse and probe to module scope; wrap pin test in `test.skipIf(!epilogueSourceObjectPresent)`; leave pin body, provenance test, replay test unchanged. Commit carries `Test-Change: .claude/hooks/tests/gate-receipts-live-replay.test.ts — skip-wraps the source_revision pin where its object is absent (brief criterion 1); no existing expectation changed`.
- Docs: no agent or human doc names this test's behavior — `check-gate-run-receipts.ts` header comment and `.claude/hooks/AREA.md` describe the replay, not the pin's reach; design names the skip the intended behavior, so no doc is affected.

## Verification

### Criterion 1 — absent object: reported skipped, no failure from it

- Observation: `bun test` in a checkout where `git cat-file -e "<source_revision>:.claude/skills/test-verify/SKILL.md"` fails; pin line reports `(skip)`, file reports `0 fail`.
- Command: `git clone --quiet --depth 1 --branch receipt-pin-portable "file://$PWD" /tmp/rpp-clone && cd /tmp/rpp-clone && bun install --frozen-lockfile --backend=copyfile && akrogon run-check --name c1-absent-skip -- bun test ./.claude/hooks/tests/gate-receipts-live-replay.test.ts` — run the clone/install plainly, only `bun test` through `run-check`. Fresh empty dir per run (`/tmp`, not inside any git checkout: lesson 2026-09-30). `bun install` first per design C 460-P1 (uninstalled `js-yaml`/`yaml` fails unrelated imports, observed pre-install in this worktree).
- Pre-change red (recorded): identical run against the unchanged file gave `(fail) receipt epilogue_sha256…` — `git show`/`cat-file` exit 128, `2 pass 1 fail`. This is the #460 consumer failure.
- Size: minutes (clone ~1 min, install ~1 s, test ~1 s). Rerun trigger: rerun after the D2/D3 edit lands; consumer-surface regression if the file ever fails red in a depth-1 consumer.
- Checked conditions → cases:
  - D1/D3 "skip only when the read object is absent, never silently": the clone run is the case — `(skip)` printed, `0 fail`. Alternative failure (silent `return`) verified impossible: `skipIf` emits `(skip)`, verified live in bun 1.4.4.
  - Probe spec must equal read spec: traced — both derive from `receipt.source_revision + ':.claude/skills/test-verify/SKILL.md'`; a partial clone that lazily fetches the blob makes the probe succeed and the read succeed together.

### Criterion 2 — object present: committed receipt's captured hash accepted

- Observation: same `bun test` in this worktree (object present, verified `git cat-file -e` exit 0); pin runs and passes.
- Command: `akrogon run-check --name c2-pin-green -- bun test ./.claude/hooks/tests/gate-receipts-live-replay.test.ts` — already green at base: `check c2-pin-green: 0` (`3 pass 0 fail`, pin pass 6 ms).
- Size: seconds. Rerun trigger: rerun after the D2/D3 edit (proves the wrap did not weaken the present-path).
- Checked condition → case: "the pin must keep comparing the receipt hash to the recorded-revision hash, not the current file's" — violation shown red by the criterion-3 patch-run below: a receipt patched to the current hash fails `Expected: "d1c34cc4…" Received: "958d5c5c…"`. An undiscriminating check (e.g., comparing to the current epilogue) would have passed it.

### Criterion 3 — hand-patch rejected even with the declared sidecar

- Observation: with `receipt.json` patched to `epilogue_sha256` = current epilogue hash (the B-F1 move, `3ab005ff2`), the sidecar in place, the pin test is the only failure and the file's two replay tests stay green.
- Command: `akrogon run-check --name c3-handpatch-red -- sh -c '<patch epilogue_sha256 to current hash via bun -e; trap restore; bun test; assert (fail) pin line + exactly 1 fail + both replay tests pass>'` — the exact command used at planning, asserted red-for-the-pin:
  - log `check c3-handpatch-red: 0` → observed `(fail) receipt epilogue_sha256 matches the epilogue recorded at source_revision` (`Expected: "d1c34cc4…" Received: "958d5c5c…"`), `(pass)` on both replay tests under declared drift, `2 pass 1 fail`.
- Post-change expectation: identical output — the pin still fails inside a `skipIf` wrap when the object is present (skip flag false). Replays stay green because `declaredEpilogueDrift` accepts the patched receipt (`epilogue_sha256 === epilogueSectionSha()` → drift path skipped entirely).
- Size: seconds. Rerun trigger: this is the standing B-F1 regression check — rerun whenever the pin, the sidecar semantics, or the receipt changes. No model/outside stage; nothing to record or replay beyond the committed receipt already bound to its inputs.
- Checked condition → case: "rejected even with the declared drift sidecar in place" — the run above is the case; the sidecar is live in the fixture dir during the run (`declared_sha256 958d5c5c…` matches the patched value) and the pin still fails because it compares to the recorded-revision hash, which the sidecar cannot reach.

### Merge posture

- No `merge_checks` additions; `checks.cheap` does not reach this file (it is reached via `hooks:selftest` inside `framework:verify:core` / `hooks:verify`, which the merge lane runs). Criterion proofs above are the leaf's own commands.
- `bun install` is a prerequisite in any proof environment (design C 460-P1; observed).

## Test plan

- New committed tests: none — criterion 2 is proved by the existing pin test, criteria 1 and 3 by the runtime proofs above (design: proof runs in disposable scratch repos; no new runner).
- Planning reds recorded: criterion 1 red (`/tmp/rpp-clone`, `git cat-file`/`git show` exit 128 → `(fail)`, `2 pass 1 fail`); criterion 3 red (`check c3-handpatch-red` log, pin `(fail)` with `958d5c5c…` vs expected `d1c34cc4…`).
