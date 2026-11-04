# Report: rerun-subtree-publish

Serial-solo implement (one unit, one wave). Base `2b844bbd1f`, head `9299b25c6f`. Branch refresh before work: fetch + rebase `origin/main`, branch already current, base unchanged — no refresh recorded.

## Changes

- `.claude/hooks/infrastructure/shared-promotion.ts` — `CanonicalDeliverableRoots` gains `rel`/`localSubtreePath`/`sharedSubtreePath` from `deriveSharedDeliverableRoots` (D1); `localSubtreeHoldsOutput` predicate: `readdirSync` entry count, bookkeeping names excluded only when `rel === ''` (D2); `validatedPromotionRoots` returns null when the predicate holds so verification reads local files (D2); record-match branch: empty-`rel` record carry + stale-marker drop + shared-root removal then `ensureSharedPromotion`, nested `rel` stray scan → `rmSync` + `renameSync` + marker + `shared-promotion-complete` with `promoted: true` (D3, D4); `localEntriesOutsideRel` ancestor-walk stray collector (D3); exported `sharedRecordMatches` (D6); `ensureSharedPromotion` deletes a stale local `promoted-to.txt` before the whole-root rename — new gap found by T4: the T3a recheck state replays with the marker still local, and without the drop it lands at shared (violates "shared holds exactly the new files plus promotion.yaml"); `fs.rmSync` in the T3a branch alone could not reach it.
- `.claude/hooks/posttool/posttool-core.ts` — `shared-promotion-conflict` emits only when the shared root exists and `sharedRecordMatches` is false (D6); import updated.
- `.claude/hooks/tests/promotion-recheck.test.ts` — committed earlier this pass at `33c1d7c8d` with `Test-Change:` trailer: `buildFixture` gains `rel`/`tokenFile` options and 12 new cases; no existing expectation changed.

## Commands run

All through `akrogon run-check`, logs under `implementation/`:

- `check rerun-tests-impl: 1` — first implement run, T4 red: `marker never reaches shared`, `Expected false Received true` (the `ensureSharedPromotion` marker carry gap above).
- `check rerun-tests-impl2: 0` — 29 pass, 0 fail on `9299b25c6`.
- `check shared-promotion-suite: 0` — 9 pass, 0 fail on `9299b25c6`.
- `check hooks-typecheck: 0` — `tsc --noEmit -p tsconfig.hooks.json` clean on `9299b25c6`.
- `akrogon verify` — `verify leaf 9299b25c6ff51ac7f5edb4f0ed95a9e180ba59f9: green` (whole `checks` suite on fresh checkout).

## Criterion proofs (head `9299b25c6`)

Command for every criterion: `bun test --timeout=30000 ./.claude/hooks/tests/promotion-recheck.test.ts` (run-check `rerun-tests-impl2`, exit 0).

| Criterion | Proved by |
|-----------|-----------|
| 1 nested re-run replaces subtree | `a passing re-run replaces only its subtree in the shared root` — red on base (stale accept), green now |
| 2 second-site publish | `a first run for a second site publishes its subtree under the promoted root` — red on base (verification block), green now |
| 3a root-level replace | `a root-level re-run replaces every shared entry except the carried record` — red on base (stale.txt kept), green now |
| 3b cut-off after shared-root removal | `recheck finishes a root-level re-run cut off after the shared root was removed` — red on base + first impl run, green after the marker-drop fix |
| 3c record-less partial shared root | `a record-less partial shared root stays refused with the local payload kept` — green pin (unchanged refusal path) |
| 4 nested cut-off recheck | `recheck finishes a nested re-run cut off after shared subtree removal` — red on base, green now |
| 5a missing local file blocks, no record-mismatch claim | `a re-run missing a required file locally blocks without a record-mismatch claim` — red on base (silent stale accept), green now |
| 5b stray entry blocks naming it, nothing moved | `a local entry outside the deliverable subtree blocks naming it and moves nothing` — red on base, green now |
| 6a absent/empty/marker-only local takes repair | `a marker-only local root takes the repair path for a nested deliverable`, `an empty local subtree takes the repair path`, `a root-level local root holding only promotion.yaml takes the repair path` — green pins on the unchanged repair path; consumers-preserving repair also pinned by existing `recheck over a completed promotion keeps consumers entries unchanged` |
| 6b nested bookkeeping names count as payload | `a nested subtree holding bookkeeping filenames still counts as payload` — red on base, green now |
| 6c record-less/foreign refused | existing `bare shared root folder (no record) is never proof` and `shared root with a record naming another local root refuses`, plus 3c's record-less partial-root refusal |

Violation demos E1–E6 recorded in `plan.md` (temporary edits, discarded before the test commit). D5's record-less refusal is traced, not demoed: the replace code sits strictly after the `record === null` return, so no partial shared root reaches it by construction.

## Known limitations

- Recovery limit carried from the design (B R6): a cut-off inside the recursive removal of the shared root can leave a record-less partial shared root; it stays refused with the local payload and carried record kept for the operator — T5/3c proves the refusal and preservation, the fix adds no recovery state.
- `technical-seo-fix.md`'s per-site `promotion.yaml` consumer reads remain a recorded-only mismatch; out of scope, unchanged.
- The stray scan covers local-root entries outside `<rel>` at every ancestor level of `<rel>`; the criterion's exemption is only root-level `promotion.yaml`/`promoted-to.txt`, matching it.
- No doc changes: no agent or human doc makes claims this diff stales (handoff-schema's Shared-Owned Output section stays generically true; `.claude/hooks/AREA.md` lists no per-behavior claims).

No grants used, no env consumed, no paid or live launches.

## 2026-11-04 check.fix — merge rejection M1 + M2

Rebased leaf is `ba9cdca44d..28979edee` on base `f1e713afee`. Slot B had already repaired review A F1 (`37dd28dd28`); this round handled the `framework:verify` merge rejection.

### M1 — scanner scope collision (leaf-caused, scanner defect)

Reproduced exactly as B specified: `check m1-repro: 1 implementation/check-m1-repro-1793798119751-2082003.log` flagged `shared-promotion.ts:330/334/335` as checkout-write. Cause: `bindingClasses` bound `const`/`let` file-wide, so the leaf's `const localRootPath` judged the pre-existing helpers' parameters of the same name — the `2026-09-30-static-checker-scope-ownership` lesson. Fix: `fdf35be9b7` replaces the flat binding map with a lexical scope model (quote/comment/regex-aware scope walk, block-scoped bindings, parameters unbound, flat-map fallback on imbalance) plus two scanSource unit cases. `check m1-green: 0 implementation/check-m1-green-1793798595609-2127109.log` — 7/7 pass, zero findings across the 1350-file scan.

### M2 — transient ignored `seo/` during a parallel lane

Narrow repro passed in isolation (`check m2-repro: 0 implementation/check-m2-repro-1793798168415-2087878.log`), so the writer was searched. `seo/` shows `!!` because `/seo/` is in `.git/info/exclude`. Writers: `integrations/tests/seo-spider.test.ts` and `pagespeed.test.ts` write under `getSeoSiteArtifactRoot()` = `repoRoot()/seo/`; `beforeEach/afterEach` delete `seo/example-com`, leaving a transient ignored dir that a 78s `driver-failure-mode` status snapshot caught mid-life. Base evidence: on detached `f1e713afee` a poller saw `seo/example-com` appear during `seo-spider.test.ts` (then removed by its own cleanup) — defect predates the leaf. Fix `28979edee`: both files pin `CLAUDE_PROJECT_DIR` to a temp project root (copied seo manifest + approved profile); the committed-bytes upload assertion now compares file content, never the root path. Head probe: `seo/` never created across both files (`check m2-integrations2: 0 implementation/check-m2-integrations2-1793798907535-2172349.log`, 55 pass). Concurrent repro of the M2 shape — driver-failure-mode running beside both writers — `check m2-driver-concurrent: 0 implementation/check-m2-driver-concurrent-1793798979056-2193300.log`, 60 pass, no `seo/`.

The rejected command was `akrogon verify --attempt cd1e9ed6`; the attempt no longer maps to a merge-phase leaf, so the command itself runs at the next merge attempt. The failing lane command (`hooks:selftest`) under run-check is the `m2-driver-concurrent`/lane evidence above; leaf `akrogon verify` is green on `28979edee` (receipt aa49da73; trailer-only amend, identical tree).

### F2 repair — executed commands and provenance

Rejected merge attempt `cd1e9ed6` (receipt `229f3382-c721-403e-bb3e-cbde6a181056`): the rejected configured command was `bun run framework:verify` invoked by `akrogon verify --attempt cd1e9ed6`, run on base `f1e713afee933317098c3cc25ae49815dcc7286c`, tested head `37dd28dd28eb909858d98e1ce8028e58885ba11b`, inside verify worktree `/home/ivan/.akrogon/worktrees/framework/verify-229f3382-c721-403e-bb3e-cbde6a181056`. Failure output retained in `implementation/check-verify-1793797912963-1826683.log` (line 13650 `checkout gained entries: !! seo/`; line 19555 the failing driver test; line 19556 the failing inventory test).

Narrow commands, executed in this worktree on head `28979edee` unless stated:

- `check m1-repro: 1 implementation/check-m1-repro-1793798119751-2082003.log` — `akrogon run-check --name m1-repro -- bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/scratch-root-inventory.test.ts`, head `37dd28dd28` (pre-fix). Exit 1, flagged `shared-promotion.ts:330/334/335`.
- `check m1-green: 0 implementation/check-m1-green-1793798595609-2127109.log` — identical command on head `fdf35be9b7` (post-fix, uncommitted scanner diff present). Exit 0, 7 pass.
- `check m2-repro: 0 implementation/check-m2-repro-1793798168415-2087878.log` — `akrogon run-check --name m2-repro -- bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/driver-failure-mode.test.ts -t 'run-effort-guard-live: nonzero stub exits'`, head `37dd28dd28`. Exit 0 — the test passes alone; the race needs the concurrent writer.
- `check m2-integrations2: 0 implementation/check-m2-integrations2-1793798907535-2172349.log` — `akrogon run-check --name m2-integrations2 -- bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate ./integrations/tests/seo-spider.test.ts ./integrations/tests/pagespeed.test.ts`, head `28979edee` (uncommitted redirect present). Exit 0, 55 pass; checkout guard reported no writes. The preceding `m2-integrations` run (exit 1, `check-m2-integrations-1793798888935-2168241.log`) is the pre-adjustment upload-path assertion failure, superseded by this log.
- `check f2-m2-parallel: 0 implementation/check-f2-m2-parallel-1793799681986-2478695.log` — `akrogon run-check --name f2-m2-parallel -- bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --parallel=3 --parallel-delay=0 --isolate ./integrations/tests/seo-spider.test.ts ./integrations/tests/pagespeed.test.ts ./.claude/hooks/tests/driver-failure-mode.test.ts`, head `28979edee`. Exit 0, 60 pass, the M2 driver case green with both writers running as parallel workers. This supersedes `check m2-driver-concurrent` (`implementation/check-m2-driver-concurrent-1793798979056-2193300.log`): that command listed the three files under `--isolate` without `--parallel` (worker arrangement not reproduced) and piped Bun through `tail` ending in `echo FINAL`, so its recorded exit was the echo's, not Bun's. The corrected command keeps the same test cases, restores the parallel runner semantics, and lets Bun's real exit reach run-check directly.
- `check m2-base-writer: 0 implementation/check-m2-base-writer-1793799422439-2459388.log` — run-check argv, verbatim:

  `akrogon run-check --name m2-base-writer -- bash -c 'set -u; BASE_WT="$(mktemp -d)/base-wt"; git worktree add --detach "$BASE_WT" f1e713afee933317098c3cc25ae49815dcc7286c >/dev/null 2>&1; ln -s "<worktree>/node_modules" "$BASE_WT/node_modules"; rm -f /tmp/m2-base-saw.txt; (nohup bash -c "for i in $(seq 1 300000); do [ -d \"$BASE_WT/seo/example-com\" ] && echo \"SAW seo/example-com poll $i\" > /tmp/m2-base-saw.txt && break; done" >/dev/null 2>&1 &); cd "$BASE_WT" && bun test --timeout=30000 --isolate ./integrations/tests/seo-spider.test.ts 2>&1 | tail -5; sleep 2; cat /tmp/m2-base-saw.txt 2>/dev/null || echo "seo/example-com never observed"; ls -d "$BASE_WT/seo" 2>/dev/null || echo "seo absent after suite (cleanup removed it)"; git -C "<worktree>" worktree remove "$BASE_WT" --force'`

  Tested base `f1e713afee` in a detached worktree. Output: 31 pass, `SAW seo/example-com poll 15`, `seo` present at end — the writer and its transient dir exist on base; the leaf did not introduce them. Shell exits 0 when the script's last command succeeds; the observation line is the evidence, not the exit.
- `check m2-head-absent: 0 implementation/check-m2-head-absent-1793799431793-2460500.log` — run-check argv, verbatim:

  `akrogon run-check --name m2-head-absent -- bash -c 'set -u; HEAD_WT=<worktree>; rm -f /tmp/m2-head-saw.txt; (nohup bash -c "for i in $(seq 1 300000); do [ -d $HEAD_WT/seo ] && echo \"SAW seo poll $i\" > /tmp/m2-head-saw.txt && break; done" >/dev/null 2>&1 &); bun test --timeout=30000 --isolate ./integrations/tests/seo-spider.test.ts ./integrations/tests/pagespeed.test.ts 2>&1 | tail -5; sleep 2; cat /tmp/m2-head-saw.txt 2>/dev/null || echo \"seo never observed in checkout\"; ls -d $HEAD_WT/seo 2>/dev/null || echo \"seo absent after suite\"'`

  Tested head `28979edee` in this worktree. Output: 55 pass, `seo never observed in checkout`, `seo absent after suite`. Same status note as the base run: the observation lines carry the proof.

Every command above went through `akrogon run-check`; the `check-<name>-<ts>-<id>.log` files under `implementation/` hold the retained results and the observation lines. The earlier `capture-<name>-*` files B looked for are run-check's transient side captures, not retained leaf artifacts — the durable record is the check log plus the argv text above. Poller side files were `/tmp` scratch only (ephemeral, read-only observation); the observed result lines are inside the check logs.

Re-rerun of the full merge command happens at the next merge attempt; the leaf verification receipt `aa49da73-552e-42a9-a454-88ccfd71f5b7` is green for head `28979edee`'s tree.
