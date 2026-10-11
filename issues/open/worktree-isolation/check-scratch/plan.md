# Plan: check-scratch

Debate off (`debate: "no"`): synthesized directly from brief/design/live surfaces on 2026-10-10.

## Decisions

- **D1 — Sensor location and switch.** Extend `.claude/hooks/scripts/run-with-root-state-guard.ts` with a `--check-scratch` flag placed **after** the `--` separator, before the command (`bun …run-with-root-state-guard.ts -- --check-scratch bun test …`). Bun strips only the first `--`, so flags before it are eaten and flags after it reach `process.argv`. The sensor is flag-gated, not always-on, because `framework:verify`'s rest lanes run live-proof drivers and consumer writers that legitimately populate `.temp/`; done-criteria name `hooks:selftest` only. `hooks:selftest` becomes `bun .claude/hooks/scripts/run-with-root-state-guard.ts -- --check-scratch bun test --timeout=30000 --isolate ./.claude/hooks/tests`. `expandScriptFiles`/`bunTestPathArgs` in verify-aliases only expand `bun test` inside `framework:verify:core` coverage, which hooks selftest never feeds — no coverage is lost.
- **D2 — Sensor semantics.** At child cwd: run `git status --porcelain --ignored`, keep `!!` entries, and recursively list each ignored directory's real children (`readdirSync` `withFileTypes`, recurse directories only, never follow symlinks — proof P9: git collapses an ignored dir to one line, including `--ignored=matching`). The snapshot contains every ignored path plus every child path discovered. Violation = `after − before`, excluding `node_modules/` and `.pi-command-logs/` (see R3). A violation prints `[root-state-guard] new ignored entries at <cwd>:` plus every new path and exits 1 even when the child passed; it composes with the existing sentinel violation (both facts reported once). A snapshot failure (cwd outside a git worktree) yields an empty set and cannot fail the run.
- **D3 — Per-writer run root.** Every moved writer creates `mkdtempSync(join(os.tmpdir(), '<writer>-'))`, removes that root on normal exit (success or failure), and never shares a fixed folder. This follows the `publishRelease`/`setupPair` precedent (lesson: predictable tmpfiles are symlink-targetable). `os.tmpdir()` honors `TMPDIR`, so under akrogon check-env it resolves inside the per-run root automatically; by hand it lands in system temp.
- **D4 — Scratch-repo helper.** New `.claude/hooks/tests/harness/scratch-repo.ts`: `createScratchRepo(prefix)` → `mkdtemp` root + `git init -q` + symlink the real `.claude` dir, returns `{ root, cleanup() }` registering for `afterAll`. Used by the batch-lane test family and any writer whose child scripts resolve `.temp/` repo-relative: the child gets `cwd = scratch root` (and `CLAUDE_PROJECT_DIR` when needed), so its `.temp/` writes land outside the checkout while handoff path strings stay `.temp/…` per the consumer contract. `fixtures/size-fit/size-fit-copy.ts` already builds a git-inited `.claude` copy; it only needs its `mkdtemp` parent swapped to `os.tmpdir()`.
- **D5 — Kept artifacts are caller-named holders.** `check-slot-scratch-run.ts` and `check-effort-guard-live.ts` gain `--artifact <path>`; when absent the artifact goes to a `mkdtemp` under `os.tmpdir()` (kept evidence outside the checkout, per the operator's rule). `run-effort-guard-live.ts` defaults `--scratch-root` to a `mkdtemp` root (printed) and `--receipts` to `<scratch>/runs.json`; the checker's flags stay required since they consume the runner's output.
- **D6 — Hook capture routing.** `dispatch-costs.ts` honors `TAMDOMA_CAPTURE_DIR`: set → captures under `<dir>/hook-capture` and `<dir>/skill-response-capture`; unset → legacy `<repoRoot>/.temp/…` (kept-evidence holder). The flag-off default cannot pollute, so `hooks:selftest` stays clean; live-proof drivers keep working unchanged until their owning leaf updates them. `stop-excluded-worker.ts` (a capture reader) resolves `TAMDOMA_CAPTURE_DIR` with the same fallback. `session-trace.ts` and `run-effort-guard-live.ts` set `TAMDOMA_CAPTURE_DIR` to `<consumer|scratch>/.temp` for the sessions they spawn, preserving the consumer-side contract.
- **D7 — Consumer `.temp/` contract untouched.** `path-security.ts` prefixes/messages, `step-commit.ts` blocklist, `input-manifests.md`, the four excluded consumer-runtime scripts (`verify-token-contrast.ts:319`, `generate-satellite-tokens.ts:491`, `verify-variant-parity.ts:267`, `review-variants.mjs:50`), `integrations/` docs, and `.temp/` paths under a test's own mkdtemp/TEMP_ROOT stay exactly as they are. `dev-build-emdash/scripts/spine.ts:514` moves its link dir to `path.dirname(ctx.projectDir) + '/.temp'`: inside a test's run root it lands in the run root; in a real consumer it lands in the consumer's `.temp/` — contract preserved, checkout clean.
- **D8 — Writers first, sensor last.** Waves move every writer `hooks:selftest` can reach before the sensor turns on, minimizing the red window. The sensor then backstops writer number 45.

## Sibling-leaf boundaries (do not touch)

- `recording-consumers` owns every driver that builds a `.temp/proof-34b` consumer: `record-composition-spine.ts`, `run-*-proof.ts` glob members (`run-apply-change-proof`, `run-context-acceptance`, `run-shape-inline-trace`, `run-variant-count-proofs`, `check-variant-count-proofs`, …), and capture scripts under `fixtures/{composition-spine,csp-spine,declared-surfaces,finished-site-review,gate-route-binding,image-slot-assignment,motion-probe-judgment,schema-spine,video-intake,writer-proof}/scripts/`, plus `.claude/workflow/scripts/lib/context-acceptance-consumer.ts`. It also edits `run-with-root-state-guard.ts` (abandoned-lane sweep) — merge-conflict surface, kept additive on our side.
- `copyfile-install` owns installing tests (`--backend=copyfile`, `node_modules` fixtures); `root-influence` owns `detectRepoRoot` refusal semantics; the merge-gate chart owns `dev-build-emdash/test/launch-sequence.test.ts` and `route-cli.test.ts` repo-path mkdtemps (brief (A)).
- Root `.temp` sweep is operator step S4. `clean:scratch` stays.

## Read-first

- Leaf: `brief.md`, `design.md`, `readiness.yaml`
- Chart: `issues/chart/worktree-isolation/CHART.md`, `forks/proofs.md` (P9), `forks/outputs.md`
- `docs/reference-index.md`; `.claude/hooks/AREA.md`; `learnings/LESSONS.md` (2026-09-22 predictable-tmpfile, 2026-09-13 `./` prefix for `bun test`, 2026-09-26 `--isolate` ordering, 2026-10-08 isolate zombie stall)
- `.claude/hooks/scripts/run-with-root-state-guard.ts` + `run-with-root-state-guard.test.ts` + `hooks-verify-chain.test.ts` + `verify-aliases.test.ts`
- `package.json` scripts; `.gitignore`; `.claude/skills/_shared/libraries/repo-paths/index.ts` (`detectRepoRoot`, `REPO_ROOT_MARKERS`, `resolveInRepo`)
- `.claude/hooks/posttool/dispatch-costs.ts`, `.claude/workflow/scripts/lib/session-trace.ts`, `.claude/workflow/scripts/stop-excluded-worker.ts`
- `integrations/docs/integration-contract.md` (`.temp/integrations/` artifact surface — keep)

## Interfaces

1. `run-with-root-state-guard.ts -- --check-scratch <command> [args…]` — sensor on; exit 1 and name each new ignored entry even when the child exits 0.
2. `TAMDOMA_CAPTURE_DIR=<dir>` — hook-capture/skill-response-capture root for `dispatch-costs.ts`; unset preserves `<repo>/.temp`.
3. `createScratchRepo(prefix): { root: string; cleanup(): void }` — `.claude/hooks/tests/harness/scratch-repo.ts`.
4. `check-slot-scratch-run.ts --receipt <p> --child <p> [--artifact <p>]`; `check-effort-guard-live.ts --scratch-root <d> --receipts <p> [--artifact <p>]` (both flags required as today); `run-effort-guard-live.ts [--scratch-root <d>] [--receipts <p>]`.
5. `record-expectations.ts` positional `runRoot` default → `mkdtemp`, removed in `finally`.
6. Writer shape: `mkdtempSync(join(os.tmpdir(), '<name>-'))`, root removed at normal exit, kept artifacts only at caller-named paths.

## Checklist (waves, ≤3 each)

### Wave 1 — selftest-reachable writers (parallel)

**W1-A batch-lane family** — owns:
- `.claude/hooks/tests/harness/scratch-repo.ts` (new)
- `.claude/hooks/tests/fixtures/size-fit/size-fit-copy.ts` (mkdtemp parent → `os.tmpdir()`)
- `.claude/hooks/tests/batch-size-fit.test.ts:38` (fixtureRoot → scratch repo; `<copy>/.temp` stays, it is the copy's own root)
- `.claude/hooks/tests/batch-lane-fixtures.test.ts:26` (fixtureRoot → scratch repo; `cwd` follows)
- `.claude/hooks/tests/batch-lane-rewrite.test.ts:23`
- `.claude/hooks/tests/batch-scripts.test.ts:27`
- `.claude/hooks/tests/gate-repairs-adapter.test.ts:34`
- `.claude/hooks/tests/inject-schema-facts.test.ts:16`
- Depends on: nothing. Shared resource: none (each test its own mkdtemp; do not share `scratch-repo.ts` edits).

**W1-B spine/gate tests** — owns:
- `.claude/hooks/tests/csp-spine.test.ts:171-172` (scratchDir → mkdtemp) and `:310` (`csp-spine-tests` root → scratch repo)
- `.claude/hooks/tests/schema-spine.test.ts:66` (SCRATCH → scratch repo), `:304`
- `.claude/hooks/tests/verification-gates.test.ts:41`, `:703` (mkdtemp parent `process.cwd()/.temp` → `os.tmpdir()`)
- `.claude/hooks/tests/slot-render.test.ts:8`
- `.claude/hooks/tests/unit-outcome-consumers.test.ts:39`
- `.claude/hooks/tests/context7-connector.test.ts:121`
- `.claude/hooks/tests/foundation-split-acceptance.test.ts:38` (compRoot only; `TEMP_ROOT` already fine)
- `.claude/hooks/tests/apply-change-routes.test.ts:277` (mount `.temp/apply-change-proof` inside its own `mkdtemp` root and point the validator at that root via spawn `cwd`/`CLAUDE_PROJECT_DIR`, never the checkout)
- Depends on: nothing. Plain `mkdtemp` roots suffice here; where a spawned child resolves `.temp` repo-relative, run it with `cwd`/`CLAUDE_PROJECT_DIR` at the `mkdtemp` root (W1-A's `scratch-repo.ts` pattern, inlined — wave-parallel units cannot import it).

**W1-C remaining selftest writers + paired CLI** — owns:
- `.claude/hooks/tests/handoff-resolver.test.ts:52` (TEST_DIR → scratch repo root `.temp`)
- `.claude/hooks/tests/residue-triage.test.ts` (`.temp/residue-triage-tests` writes under `process.cwd()` → scratch repo)
- `.claude/hooks/tests/client-voice-spine.test.ts:958` (`root()/.temp/items-*` — verify `root()` is mkdtemp; move only if it resolves the checkout)
- `.claude/hooks/tests/website-rewrite.test.ts:222` (audit: `root()/.temp/replay` — same rule)
- `.claude/hooks/tests/check-slot-scratch-run.test.ts` + `.claude/workflow/scripts/check-slot-scratch-run.ts` (`--artifact` flag, D5) + `.claude/workflow/scripts/run-slot-scratch.ts` (receipt path `--receipt`/default mkdtemp — unlisted sibling of the inventoried checker)
- `.claude/hooks/tests/residue-gate-runner.test.ts` (verify `.temp` strings are data only; move writes if any hit the checkout)
- Depends on: nothing (plain `mkdtemp` roots; no import of W1-A's helper — duplicate the ~15-line pattern inline if a child needs a repo root).

### Wave 2 — sensor, capture route, script drivers (parallel)

**W2-A sensor** — owns:
- `.claude/hooks/scripts/run-with-root-state-guard.ts` (`--check-scratch`, D1-D2)
- `package.json` (`hooks:selftest` wrapper line; `test:renderer-expectations` drops `.temp/renderer-*` positionals)
- `.claude/hooks/tests/run-with-root-state-guard.test.ts` (sensor cases: planted ignored file fails naming it; pre-existing ignored entry not blamed; new child under pre-existing ignored dir fails; `node_modules/` and `.pi-command-logs/` excluded; child-exit-0 + violation still fails; non-git cwd cannot fail)
- Depends on: W1 writers (sensor reds until they land — acceptable mid-leaf, final verify governs).

**W2-B capture route + workflow scripts** — owns:
- `.claude/hooks/posttool/dispatch-costs.ts:21,:41` (`TAMDOMA_CAPTURE_DIR`, D6)
- `.claude/workflow/scripts/lib/session-trace.ts:82` (sets dir on spawned sessions → `<consumer>/.temp`)
- `.claude/workflow/scripts/run-effort-guard-live.ts:22-23` + `.claude/workflow/scripts/check-effort-guard-live.ts:21-23` (D5 flags; capture env on spawn)
- `.claude/workflow/scripts/stop-excluded-worker.ts:155,:165` (reader honors `TAMDOMA_CAPTURE_DIR`, same fallback)
- `.claude/workflow/scripts/run-batch-lane-trace.ts:39` (DEFAULT_RUN_ROOT → mkdtemp)
- Depends on: nothing.

**W2-C skill scripts + long tail audit** — owns:
- `.claude/skills/write-satellite-content/scripts/verify-network.ts:1266` (mkdtemp → `os.tmpdir()`, removed in finally)
- `.claude/skills/arch-create-analytics-config/scripts/verify-offer-tracking.ts:407` (outRoot → mkdtemp, removed)
- `.claude/skills/dev-render-satellite/test/record-expectations.ts:652` (default runRoot → mkdtemp; positional kept)
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/{site-fixture.ts:30,network-fixture.ts:89}` (mkdtemp under `os.tmpdir()`)
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/run-validator.ts:35` (stdin temp → mkdtemp, remove root)
- `.claude/skills/cast-draft-changelog/scripts/humanizer-wrapper.ts:23` (mkdtemp, remove root in finally)
- `.claude/skills/dev-build-emdash/scripts/spine.ts:514` (link dir parent → `dirname(ctx.projectDir)/.temp`, D7)
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts:55` (`fixtureDeliverableDir` → mkdtemp; `log_path` fixture string stays `.temp/` — consumer contract)
- Remaining `.claude/skills/**/test/` checkout `.temp` writers found by grep (`arch-*`, `cast-*`, `dev-*`, `test-*`, `write-*` suites: `declined-import`, `selftest-aggregation`, `arch-define-entity/*`, `arch-differentiate-satellite-anatomy/*`, `cast-draft-changelog`, `cast-satellite-status-report`, `dev-cf-domain-purchase`, `dev-cf-workers-deploy/deploy-core`, `dev-cf-workers-setup/setup-core`, `dev-render-satellite/{render-frozen-tight-list,run-render-sites,variant-geometry}`, `test-audit-satellite-network/{run-fixtures,fixture-reporting}`, `write-satellite-content/{batch-admission,batch-sentinel-instruction}`, `write-satellite-publish-cadence`, …): move each to a mkdtemp run root; keep `.temp/` path *strings* where they exercise the consumer contract.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-*.ts` defaults (`DEFAULT_EVIDENCE_ROOT`/`FAILURE_ROOT` under `ROOT/.temp` → `os.tmpdir()` mkdtemp, printed)
- `.claude/workflow/scripts/{record-mockup-bundle.ts:56,record-mockup-video.ts:84,record-satellite-write-stage.ts:55,check-gate-run-receipts.ts,check-apply-change-proof.ts:132,test-satellite-network-blueprint.ts:641}` — same move for their non-proof-34b defaults; consumer `.temp` reads stay.
- Docs audit: update script header comments naming removed `.temp` defaults; confirm no SKILL.md/AREA.md/docs text instructs checkout `.temp` scratch (`input-manifests.md`, `dev-lens-connector`, `integrations/` are contract docs — keep).
- Depends on: nothing.

## Acceptance evidence

- **W1-A/B/C**: each moved writer's test file gains a writer-route case: spawn/run the writer, assert (a) its scratch sits under `os.tmpdir()` in a unique root, (b) that root is absent after normal exit, (c) `git status --porcelain --ignored` gains no entry. Collision-critical writers (`batch-size-fit`, `site-fixture`, `network-fixture`) get a concurrent-pair case: two invocations, disjoint roots, neither sees/deletes the other's files. `bun test ./<file>` green.
- **W2-A**: sensor cases above green; a planted leftover (child writes `.temp/planted`) fails the wrapper naming `.temp/planted` even with child exit 0 — the deliberate break proving criterion 2.
- **W2-B/C**: `--artifact`/`--receipts`/`TAMDOMA_CAPTURE_DIR` routing proven by spawn cases into a named holder; failure-mode case: writer exits non-zero → artifact still at holder, run root gone.

## Verification map (done-criterion → proof)

1. Clean `hooks:selftest` → `git status --porcelain --ignored` before/after `bun run hooks:selftest` shows no new entries outside `node_modules`/`.pi-command-logs`. Catches any unmoved writer. Size: minutes. Rerun: any writer edit.
2. Planted leftover → wrapper case `bun .claude/hooks/scripts/run-with-root-state-guard.ts -- --check-scratch <child writing .temp/x>` exits 1 naming `.temp/x` though child exits 0. Catches sensor regression. Size: seconds. Rerun: wrapper edit.
3. Each moved writer's root under `os.tmpdir()`, absent after exit → per-writer route test (above). Catches fixed-name roots and missing cleanup. Size: seconds–minutes per file. Rerun: that file.
4. Concurrent isolation → two-run test on the collision-critical writers. Catches shared-folder deletion. Size: seconds. Rerun: fixture/writer edit.
5. Evidence at caller-named holder → `--artifact`/`--receipts`/`TAMDOMA_CAPTURE_DIR` spawn cases assert bytes land exactly at the named path and nowhere in the checkout. Catches holder regressions. Size: seconds. Rerun: CLI edits.
6. No `.temp`-scratch instruction → `grep -rn "\.temp"` over changed files + docs audit in W2-C: remaining hits are contract strings (path-security prefixes, `/.temp/` handoff fields, consumer `.temp`, mkdtemp-root `.temp`), never a checkout scratch instruction. Catches doc drift. Size: seconds. Rerun: docs/script edits.
7. Failure keeps artifact, drops root → spawn writer with a failing input; assert named holder exists, run root absent. Catches finally-ordering bugs. Size: seconds. Rerun: writer edits.
8. Leaf checks → `bun run hooks:selftest` (leaf `checks.test` via `akrogon` also runs `hooks:parity` + `contracts:verify`). `bun install --frozen-lockfile` first (lesson: missing deps poison baselines).

Restart boundaries (slow-run): inner loop is `bun test ./<file>` per touched file; full `hooks:selftest` is the outer gate, rerun after each unit lands; a sensor red names the exact entry → fix that writer and rerun only its file first.

## Notes and limitations

- **N1** `.pi-command-logs/` exclusion (R3): pi harness command logs appear inside the worktree while `hooks:selftest` runs, which would false-trip the sensor. Excluding it means a real writer could hide leftovers there — accepted, same class as `node_modules`.
- **N2** Merge coupling: `recording-consumers` edits `run-with-root-state-guard.ts` (lane sweep) and may set `TAMDOMA_CAPTURE_DIR` itself; our edits are additive, no ordering requirement (D6 preserves the legacy default).
- **N3** `framework:verify`'s sensor stays off by design; proof-34b and integration artifacts remain valid `.temp` residents until recording-consumers + S4 finish.
- **N4** Open scope edge: `client-voice-spine` capture scripts and `record-mockup-*`/`record-satellite-write-stage`/`check-*` drivers write `.temp` outside both inventories; they are moved here (defaults → `os.tmpdir()`, evidence still caller-named), not left for a phantom owner.
- **N5** Sensor never follows symlinks in ignored dirs (P9 only covered plain dirs); a symlink pointing outside the tree cannot loop or leave the checkout.
- No doc files (SKILL.md/AREA.md/`.claude/docs`) need changes; script header comments updated inline by their owning unit (W2-B/W2-C).

## Implementation notes

### 2026-10-11 — check.fix round 1 (review-B F2–F5)

- **Refined meaning of the kept set for live drivers.** `run-batch-lane-trace` and `run-effort-guard-live` record *absolute* consumer paths in receipts (`artifact_sha256` keys, `receipt.consumer`); their checkers re-read those paths. Deleting or relocating consumer state without rewriting receipts would break replay, so: for `run-batch-lane-trace` the run root IS the exported evidence (receipt + bound artifacts + transcripts); default-mkdtemp roots get printed at start and are removed when the run produces nothing (dirty-tree refusal, pre-receipt failure). For `run-effort-guard-live`, the runner exports each run's `.spec` state to `<receipts-dir>/consumers/<run>/.spec`, rewrites the recorded consumer path to the export, then deletes the scratch consumer; caller-given `--scratch-root` keeps its consumers (caller-named holder). `check-effort-guard-live` unchanged — it follows `receipt.consumer`.
- **Mockup recorders serialize on the consumer flock.** `acquireConsumerMutex` already exists in `lib/context-acceptance-consumer.ts`. `claude` trust is keyed to the consumer folder path, so per-run consumer roots are not attainable without operator config; holding the mutex for the whole run makes concurrent invocations wait rather than corrupt each other's `.temp/mockup-*` link, and exit cleanup now also removes the symlink itself.
- **Failure evidence exports into the evidence root.** Capture `failureDir()` becomes `<evidence-root>/failure-<case>-<stamp>` when the root is caller-named, and the default mkdtemp evidence root is kept on failure (printed) but removed on success. `variant-geometry.test.ts` copies `trace.zip`/`boxes.json` to a printed retained dir or drops them.

### 2026-10-11 — check.fix round 2 (B re-check F2/F4/F5; B repaired F6)

- **Batch-trace kept set pruned, not exported.** `check-batch-lane-trace` dereferences absolute receipt paths; `pruneConsumerToReceipt` removes every consumer file outside the receipt-bound set (artifact_sha256 keys + gates/handoffs/manifest/assignments/log paths the checker reads) after the receipt write — absolute paths stay valid, no rewriting, kept set is explicit and minimal. Child transcripts live in `~/.claude/projects`, untouched.
- **Pitch failure keeps the failure set, not the consumer.** `capture-stage-4-pitch` retains `failure.json` + `trap.log` + `.spec`/`.temp` per failed case, removes the rest of the consumer, prints kept dirs; `--evidence-root` added per sibling convention.
- **Geometry takes the caller route.** `TAMDOMA_CAPTURE_DIR` env names the retained-evidence parent; unset keeps the printed mkdtemp fallback.
- **F5 proofs completed.** Same-writer site/site and network/network overlap cases (the cross-pair case could not catch a shared-root regression inside one writer); route/absent cases for the remaining reachable inventory; live-only writers (captures, recorders, live success paths) mapped as code-inspection in the file header.
- **F6 (B's repair):** runner records `transcript_consumer` (original cwd) before repointing `consumer` to the `.spec` export; checker uses it for the Claude projects-slug lookup. Proven by `effort-guard-export.test.ts` — real runner receipts checkable after owned-root removal.

2026-10-10:
- `.claude/hooks/tests/harness/scratch-repo.ts` lands ahead of wave 1 as a lane commit so parallel units can import it without overlap; `tsconfig.hooks-tests-fixtures.json` gains an include entry (the strict fixture check lists files, no glob).
- `mkdtemp`-under-`os.tmpdir()` is the rule for framework scratch only; `.temp/` *strings* in handoff fixtures stay where the assertion proves the consumer contract (path-security prefixes, `/.temp/` path inputs); workers distinguish on read, not by blanket replace.
- A worker test asserting "no new ignored entries" snapshots `git status --porcelain --ignored` filtered to `!!` lines before and after its own run — it does not invoke the wrapper (that is W2-A's sensor).
