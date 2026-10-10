# Plan: manifest-deterministic

Direct synthesis (debate: no). Brief and design agree; no conflict to escalate. Design wins rule not triggered.

## Decisions

- D1: Drop `_generated` from the `ChecksumData` interface and the written object in `generate-checksums.ts`. Keep `_version: "1.0.0"` and the `files` key/value shape. No version bump: no reader consumes the field (D8).
- D2: Sort `files` keys in byte order before writing. Current output is not sorted (`index.ts` sorts before `infrastructure/...` but is emitted later) and `readdirSync` order is filesystem-dependent, so sorting is what makes identical inputs give identical bytes on any machine.
- D3: No testability refactor of the generator. Criterion 2 shells the real generator twice over the live hooks tree and compares bytes. Criteria 1 and 3 use synthetic manifests plus real `git rebase` in `mkdtemp` scratch, following the `spawnSync('git', ...)` + local identity pattern in `shared-promotion.test.ts:140-145`.
- D4: Fail-first inside one test file. The legacy-format fixture (exact pre-change header bytes including the `"_generated"` line) must conflict on rebase; the new-format fixture (generator output shape without the field) must rebase clean; a same-entry change must still conflict. This is the before/after the standing design requires, reproducible after the change.
- D5: Full regen of the committed `checksums.json` with the changed generator, as the last hook-tree write. Surgical update cannot drop a top-level field plus reorder keys; lessons 2026-09-12 (regen after rebase) and 2026-10-07 (regen last) apply. Lesson 2026-09-26 stays valid guidance for other leaves.
- D6: Criterion-4 method. Enumerate solo merges since 2026-10-06 from (a) `solo: true` in `issues/open/**/state.yaml` (4 at base: declared-surfaces-contrast, lens-review-hub-publish, motion-coverage-probes, schema-machine-plan), (b) `## *solo merge*` and checksum-conflict sections in `review-B.md` / `review-A.md` / `implementation/report.md` under `issues/closed/`, (c) `issues/log.jsonl` merge-phase transitions. Classify each as manifest-timestamp, manifest-entry, or other-file from the recorded conflict text, re-running any quoted search verbatim. Leaves-per-verify = `"to":"merged"` log lines grouped by merge run (worker confirms the grouping key from one batched merge and states the exact command); holder `review-B.md` merge sections cross-check it. The `batch:` record does not survive in closed `state.yaml`, so it is not the measure.
- D7: No agent or human doc is affected. `AREA.md:27`, `README.md:49,202` describe regeneration, not the `_generated` field; grep shows no other live reference.
- D8: U1 re-checks consumers first with `grep -rn "hooks/checksums" .claude/ integrations/ package.json` plus an `_generated` grep. At planning the only hits are the generator itself, the two docs above, and `.spec/checksums.json` (a different file used by `checksum-utils.ts`). If a live reader of the `_generated` field is found, it keeps working and U1 reports back instead of proceeding silently.

## Read first

- `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/hooks/README.md` (regen note ~L202)
- `.claude/hooks/scripts/generate-checksums.ts`, `.claude/hooks/checksums.json` (head)
- `.claude/hooks/tests/shared-promotion.test.ts:140-145` (git-fixture pattern)
- `issues/chart/verify-speed/forks/verify-shape.md` (Taken 2a), `issues/chart/verify-speed/slots/map-C.md` (solo evidence method)
- `/home/ivan/Work/infra/akrogon/src/batch.ts:50-67` (`buildStack` drops a member to solo on any rebase conflict)
- `learnings/LESSONS.md`: 2026-09-14 walk-order, 2026-09-26 surgical-checksum, 2026-09-12 checksums-after-rebase, 2026-10-07 regen-last, 2026-09-13 bun-test-path (`./` prefix) and leaf-artifacts-authoritative-checkout, 2026-09-26 `--isolate`, 2026-09-30 git-fixture-temp-parent, 2026-09-28 quoted-grep

## Interfaces

None new. Changed artifact shape: `checksums.json` loses the top-level `_generated` key; `_version` and `files` unchanged. Generator invocation unchanged.

## Acceptance criteria

- AC1: Synthetic reproduction on throwaway revisions shows two regenerations touching far-apart entries conflict only on the timestamp line before the change, and the same rebase applies cleanly after it.
- AC2: Running the generator twice over unchanged hook files produces byte-identical `checksums.json`.
- AC3: Two regenerations giving the same hook file different contents still conflict on that file's entry.
- AC4: The implementation report lists the cause of each solo merge found in `issues/` merge evidence since 2026-10-06 (manifest timestamp, manifest entry, other file) and states the leaves-per-verify measure the merge driver can read after landing.

Open limitation (preserved, not fixed): changes to the same or adjacent entries can still conflict in one hunk; other-file conflicts and red checks still split batches.

Credentials: the design names no credential variables, so there is no `Missing:` check to run.

## Units

### Wave 1

- U1 — generator change. Owns: `.claude/hooks/scripts/generate-checksums.ts` (edit only; no regen yet). Steps: D8 consumer re-check, then D1 + D2. Done when `hooks:typecheck` passes on the edited file. No shared test resource. Prerequisite: none.
- U4 — solo-cause evidence. Owns: `<leaf>/implementation/solo-causes.md` in the authoritative checkout (`/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-speed/manifest-deterministic/implementation/`), never the worktree `issues/` tree. Steps: D6 enumeration, classification table, leaves-per-verify measure with exact command. No shared test resource. Prerequisite: none.

### Wave 2

- U2 — test file. Owns: `.claude/hooks/tests/manifest-deterministic.test.ts` (name confirmed free). Depends on U1 (criterion-2 case shells the new generator). Cases: (a) legacy 12-entry fixture with `_generated`, branches change entries 1 and 12 → rebase conflicts, and the conflict hunk is the timestamp line only; (b) same entries, new-format fixture → clean rebase; (c) both branches change entry 5 → conflict kept; (d) run the real generator twice over the live tree → byte-identical file, no `_generated` key, `_version` still `1.0.0`. Scratch via `mkdtemp` under `os.tmpdir()` (outside any repo); delete in `afterEach`/`afterAll`. Done when `bun test --isolate ./.claude/hooks/tests/manifest-deterministic.test.ts` is green. Shared test resource: live `checksums.json` (double-run converges to identical bytes; file-level run only).

### Wave 3

- U3 — regen and gates. Owns: `.claude/hooks/checksums.json` (regen), `<leaf>/implementation/report.md` (final assembly embedding U4's table verbatim plus criteria 1-3 proof). Depends on U1, U2, U4. Steps: regen manifest with the changed generator after all hook-tree writes, then run every proof command below. Shared test resource: full suite runs.

## Verification

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| AC1, AC2, AC3 | `bun test --isolate ./.claude/hooks/tests/manifest-deterministic.test.ts` | timestamp line reintroduced; rebase behavior regressed; non-deterministic output | seconds | generator or test change |
| AC1, AC2, AC3 | `bun run hooks:selftest` (blocking `checks`) | new test breaks the suite or vice versa | minutes | any hook-tree change |
| suite gates | `bun run hooks:parity` (blocking `checks`) | enforcement drift from the regen | minutes | any hook-tree change |
| suite gates | `bun run contracts:verify` (blocking `checks`) | contract drift | minutes | any hook-tree change |
| U1 edit | `bun run hooks:typecheck` (covers `scripts/`, excludes `tests/`) | type error in the edited generator | seconds | generator change |
| AC4 | report table + quoted searches re-run verbatim (no automated command) | misattributed solo cause; unreadable measure | minutes (manual) | new merges before check |

No `merge_checks` (`framework:verify`) and no whole-suite run beyond the above: the brief does not name them.

## Implementation notes (2026-10-08)

- U2 proves fail-first for the behavior change despite landing after U1: with U1's edit stashed in its worktree, the byte-identical case must go red (timestamp differs); unstashed, green. Fixture-only cases (legacy conflict, clean rebase, same-entry conflict) pass on fixture bytes alone.
- U3's worker runs the changed-test command only and returns regen evidence; A runs all criterion proofs and every `checks` command after landing, and A assembles `implementation/report.md` (embedding U4's table verbatim).
- U4 makes no worktree change, so it commits nothing and returns its artifact path plus evidence instead of a commit ID.
