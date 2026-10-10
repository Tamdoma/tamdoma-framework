# Implementation report: photo-intake-optimizer

Base: 495ef81382c71efdce5e5c8152909bef77c7bf7b
Head: 0eb294a65 (9 commits, see below)
Mode: inline fallback. Config says `implement: subagents`, but both wave-1
worker spawns (sa-1..sa-4) returned immediately claiming no filesystem/exec
tools, with zero worktree changes. Delegation is broken in this environment,
so A implemented all five units directly in the lane in plan wave order
(U1, U3, then U2, U4, U5). Worker worktrees were created and removed unused;
no worker commits exist.

## Commits

- 41ad4f5d8 U1 optimizer core + sharp dep + optimizer tests (C1, C2, C3-tree, C5-detect, C6)
- 1c700bb25 U3 write-gate narrow entry + cases (C7)
- 88b0ee499 U2 validator + checkpoint hunk + blueprint text + gate tests (C3-refusal, C4, C5-hold)
- 23f595adc U4 consumer doc switch + resolution tests (C8)
- 3c0f346e5 U5 media spine + stand-ins (C9)
- fa11195a2 fix: optimizer CLI without top-level await (require() of a TLA
  module throws under bun; broke 12 hook-syntax require checks transitively)
- a22478d63 test: re-record shape-inline trace at fa11195 (U4 changed a
  design-create-components subroutine, moving the pinned skill tree)
- 55d3b2029 fix: drop unused os import in validator test
- 0eb294a65 test: trailer-only citation commit for the re-recorded fixtures (phase-gate requirement)

## Changed files and reasons

- `package.json`, `bun.lock`: add `sharp ^0.35.4` (D11; one-line lock promotion).
- `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` (new, D1-D5):
  recipe, D3 naming, D4 gate, D5 stage-then-swap, logos byte-copy, map writer,
  classifier exports for the validator.
- `.claude/hooks/validation/validate-photo-intake.ts` (new, D6-D8): currentness
  check, triage sync into the approval draft, hold evaluation.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts`: D9 hunk consulting
  the validator before the info-gathering gate clears in the four blueprints.
- `.claude/hooks/validation/business-write-gate.ts`: D10 narrow entry.
- Four blueprints: info-gathering optimizer step + approval precondition.
- Four consumer docs: managed tree + map resolution (D12).
- Five new test files + U3 cases in `business-write-process.test.ts` +
  five spine stand-in fixtures.
- `shape-inline-trace` fixtures: re-recorded (see below).

## Commands run with results

- `bun test --isolate ./.claude/hooks/tests/photo-intake-optimizer.test.ts`: 7 pass (C1, C2, C3-tree, C5-detect, C6, ignore, tamper). ~1s.
- `bun test --isolate ./.claude/hooks/tests/business-write-process.test.ts`: 12 pass (incl. 3 new U3 cases). ~1s.
- `bun test --isolate ./.claude/hooks/tests/validate-photo-intake.test.ts`: 8 pass (C4 x4 blueprints + stale variants + pass + empty, C3, C5 x3). ~1s.
- `bun test --isolate ./.claude/hooks/tests/photo-intake-resolve.test.ts`: 3 pass (C8). <1s.
- `bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts`: 2 pass (C9). <1s.
- Combined targeted run: 32 pass, 0 fail.
- `test_changed` (parity + contracts:verify with AKROGON_BASE): exit 0 (contracts: ok; backlink warnings pre-existing).
- `bun run hooks:selftest`: 2962 pass, 6 todo, 0 fail, 204 files, 118s wall.
- `bun run hooks:typecheck`: exit 0.
- `bun run skills:typecheck`: exit 0 (new optimizer file not in its hardcoded
  list, matching unit-outcomes.ts precedent; direct strict tsc on the file: clean).
- `bun run skills:scan`: 91 compliant, 0 failures.
- `bunx biome lint` on touched files: warnings/infos only (non-null assertions
  in tests, useTemplate/useLiteralKeys), no errors; matches repo norms.
- Deliberate-break red/green per unit: naming break (2 red), gate-prefix break
  (1 red), recipe-version break (1 red), doc-path break (1 red), spine break
  (1 red); all reverted to green.
- Re-record: `bun .claude/workflow/scripts/run-shape-inline-trace.ts` → run
  fa11195-20261009T015321Z, checker `{"pass":true}`; promoted to fixtures.
  The shallow-clone test fails until the refresh commit lands (recorded rev ==
  HEAD), then passes; verified 9/9 after commit.

## Done-criteria evidence

- C1: `photo-intake-optimizer.test.ts` "C1: recipe fidelity" (EXIF 60x40→40x60,
  4000px→1920, alpha channels 4, sRGB, no exif, hashes match, originals identical).
- C2: same file "C2" (distinct names, rerun-deep-equal maps).
- C3: same file "C3" (exact set after delete/rename, staging/prev recovery) +
  `validate-photo-intake.test.ts` "C3" (approval refuses unfinished, tree intact).
- C4: `validate-photo-intake.test.ts` "C4" x4 (missing/stale×4/pass/empty across blueprints).
- C5: `photo-intake-optimizer.test.ts` "C5-detect" + `validate-photo-intake.test.ts` "C5" x3 (hold, fix-loop, unsupported-only).
- C6: `photo-intake-optimizer.test.ts` "C6" (byte-identical logo, kind logo).
- C7: `business-write-process.test.ts` photo-intake cases, via `hooks:selftest`.
- C8: `photo-intake-resolve.test.ts` (managed-tree + map literals, no originals path, output_path rule).
- C9: `media-intake-spine.test.ts` (stage 1 real, stages 2-6 labelled), via `hooks:selftest`.

## Known limitations

- Spine stand-ins for stages 2-6 are provisional (plan open limitation); each
  owner replaces its own on landing.
- The D10 gate entry activates while the optimizer step's declared-output
  window is live; dispatch wiring that opens the window belongs to the
  orchestrator step definition, outside this leaf.
- Shared `business-data-discovery.md` category templates still point photo/logo
  structural discovery at `media/photos/`; out of this leaf's owned surfaces,
  left unchanged (whole-skill-default Step 0.5 category key kept as the lookup key).
- sharp pipelines hang when the script file lives outside the repo (observed
  with /tmp probes under bun); all tests and the CLI run from inside the repo.

## Unverified criteria

None. Every done-criterion has passing proof above.

## check.fix repair (2026-10-09, Handed to A: B-F1/B-F2/B-F3)

Before: e58b19f51 (B's A-F1/A-F2 repairs landed). After: 4250ac5f9.

- B-F1 completed-revision publication: test commit 689b838f9 (K1/K2/K3
  killer-copy boundaries; K2/K3 failed before the fix with the exact
  shapes B reported: no prev map, mixed live map present), fix commit
  b8f336498 (complete prev + restore-first + ordered move-away/move-in),
  plus K2a/K2b split and a deliberate move-order break (2 red, reverted).
- B-F2 source README: fix commit 6b75d1825 (`resolveMappedOutput` helper +
  functional README readability/resolution/inventory test, with a
  return-null deliberate break turning it red, reverted).
- B-F2/B-F3 docs: fix commit 8a374d7ca (README-from-source in both
  consumers, Step 2.6 managed-tree handoff value, discovery photo rows,
  resolve-test extension).
- Re-record: 4250ac5f9 (live run 8a374d7-20261009T021958Z, checker pass).
- Proof after repair: targeted 49/49 across 6 files; `hooks:selftest`
  2970 pass, 0 fail, 121.63s wall; test_changed (parity+contracts) exit 0;
  hooks:typecheck, optimizer strict tsc, skills:scan all exit 0.
- No plan/decision change: restoration semantics and integration scope are
  recorded as dated Implementation notes in plan.md.

## check.fix repair, second pass (2026-10-09, open: B-F1)

Before: 4250ac5f9. After: 950fa5e8c.

- B's re-check showed inter-rename kills still break live readability, so
  the staging/prev mechanism was replaced with prepare-then-switch:
  content-derived output names (temp plus atomic rename each), one atomic
  map rename as the revision switch, post-switch retirement cleanup, and
  temp-litter-only recovery. D3's tag formula changed to
  sha256(path + NUL + bytes); the design Taken (deterministic unique names
  per source path) is preserved.
- Test commit 20548cbae rewrote the K-suite: K1 (mid-prepare), K2
  (pre-switch), K3 (post-switch) assert B's exact read-back (old map plus
  old output hashes, or the complete new revision), K4 proves
  content-derived naming; C3 recovery planting follows temp litter.
- Fix commit 950fa5e8c carries the mechanism.
- Deliberate breaks: path-only tags turned K4 red; skipped cleanup turned
  C3/K1/K2/K3/K4 rerun-exactness red (5 fail); both reverted to green.
- Proof: targeted optimizer 13/13; `hooks:selftest` 2970 pass, 0 fail,
  117.10s wall; test_changed (parity+contracts) exit 0; hooks:typecheck
  and optimizer strict tsc exit 0. No skill docs touched: no re-record.

## check.fix repair, third pass (2026-10-09, open: B-F1 logos)

Before: d9d4c53e7 (B's F4 retirement-refusal repair landed). After: 4a6f71ced.

- Same-filename logo replacement staged new bytes during prepare, destroying
  old-hash readability pre-switch. Repair defers logo placement: prepare
  writes hidden temps (F4-exempt via the shared dotfile-filtering walker),
  the atomic map rename flips, then pending logos rename into exact names,
  then retirement cleanup. Old map plus old logo bytes stay readable until
  the switch; post-switch states refuse (hash mismatch or unlisted
  retired) until rerun completes. Byte-identical logo output preserved.
- Test commit 1129e9878 (K5 pre-switch, K6 post-switch; both failed before
  the fix with new-bytes-early), fix commit 4a6f71ced.
- Deliberate break (skipped post-switch renames) turned C6/K5/K6 red;
  reverted to green.
- Proof: optimizer 15/15; `hooks:selftest` 2973 pass, 0 fail, 122.80s
  wall; test_changed (parity+contracts) exit 0; hooks:typecheck and
  optimizer strict tsc exit 0. No skill docs touched: no re-record.

## check.fix repair, fourth pass (2026-10-09, open: B-F1 logos)

Before: 4a6f71ced. After: 10d8a639b.

- Deferred logo placement still split the revision (new map plus old logo
  bytes), so the fixed-name assumption itself was removed: brief C6 and the
  design Taken require byte-identity, matching hashes and deterministic
  unique names per source path — not exact filenames. Logos now publish
  under path-plus-content tags with the original extension and bytes,
  placed during prepare like photos; the single map rename covers every
  output and exact-name/post-switch machinery is gone.
- Test commit acbdb8cc2 (C6 content-named assertions, K6 complete-new
  pre-recovery; both failed before the fix), fix commit 10d8a639b.
- Deliberate break (exact-name logos) turned C6/K5/K6 red; reverted.
- Proof: optimizer 15/15; `hooks:selftest` 2973 pass, 0 fail, 118.69s
  wall; test_changed (parity+contracts) exit 0; hooks:typecheck and
  optimizer strict tsc exit 0. No skill docs touched: no re-record.
