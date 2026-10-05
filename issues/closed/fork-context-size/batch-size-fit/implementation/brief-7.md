# brief-7: stage candidate assignments in both prep scripts + script-boundary fit proofs (F1/F3)

## 1. Goal

check.fix repair of review-B.md F1 (script half) and F3. Plan refs: D5, criteria 2/3/5. Two changes in one lane:

- **F1 (scripts):** `prepare-briefs.ts` and `prepare-rendered-review.ts` currently write the canonical `_batch-assignments.yaml`, then run `fitRegroup` which rewrites it, and leave the refused file behind on failure. Restage: write candidates to a sibling candidate file `<same-dir>/_batch-assignments.candidate.yaml`, run the fit/regroup loop on the candidate only, publish the accepted batches to the canonical path once (atomic rename or the script's existing atomic-write idiom), and on refusal remove the candidate while leaving any previously published `_batch-assignments.yaml` untouched.
- **F3 (proofs):** add the smallest executable script-boundary proofs that (a) an overflowing same-type pool is regrouped and accepted batches preserve partition/order/count, and (b) a terminal refusal publishes no assignments or handoffs and preserves a pre-existing canonical file. Record a deliberate break that turns each new proof red.

Measured overflow path (verified by A on this head): each `work.items` entry serializes the unit's `unit_id`/`path`/`spec_path`/`evidence_path`/`group`, all derived from `siteId` and `slug`. A `write-satellite-batch` page render is ~15,360 chars with one normal unit (~12.7KB/page headroom); a `test-rendered-satellite-batch` render is ~22,178 chars (~5.7KB/page headroom). Site ids of ~200 chars make each rendered-review item ~750B so a 10-unit batch overflows (~7.5KB > headroom) and halves (~3.75KB) fit; for write-satellite-batch use ~200-char site ids with ~230-char slugs (~1.7KB/item × 10 ≈ 17KB > headroom; ×5 fits). Verify your own measurements before fixing sizes; keep dir/file names under 255 chars.

## 2. Numbered acceptance criteria

1. On successful prep, the canonical `_batch-assignments.yaml` is byte-equivalent to the candidate that passed `fit` and is written once at publish time; no intermediate refused content ever lands on the canonical path. Both scripts keep every existing behavior: manifest/objective/brief writes, `NO_UNITS` short-circuit, create argv, round/log-dir handling, exit codes and stderr text (`fit` stderr verbatim then the halt/exit already in place).
2. `prepare-briefs` proof: a fixture network whose emitted items overflow one page (long site id + slug, same `group`) runs the real script to exit 0; published `_batch-assignments.yaml` has more batches than the naive chunking and every emitted handoff passes the real worker render; partition/order/cap invariants hold (each unit in exactly one batch, group order preserved, ≤10 per batch). Deliberate break recorded (e.g., regroup removed → `create`'s emit backstop refuses → nonzero exit).
3. `prepare-rendered-review` proof: same shape via the run-fixtures harness — enough long-id sites to overflow a 10-unit batch → regrouped assignments published and handoffs emitted; invariants asserted.
4. Refusal proof for both: drive `fitRegroup` (export it if needed — `import.meta.main` already gates both mains) against a candidate+manifest pair `fit` refuses (a manifest unit whose `unit_type` the worker's `batch.units` does not map is the cheapest real refusal). Assert: nonzero/PrepHalt outcome, candidate removed, a sentinel pre-existing canonical `_batch-assignments.yaml` byte-identical, no handoffs emitted. For `prepare-briefs` either keep the `process.exit` shape and spawn the exported function in a child `bun -e`, or refactor the refusal to a thrown error that `main`'s catch prints verbatim — externally identical stderr and exit code, your choice, smallest diff wins.
5. Criterion-2 claim supportable: after this lands, implementation report can state criterion 2 proven by the script-boundary proofs (worker names the new proof cases in its report).

## 3. Read-first list

- Review: `/home/ivan/Work/infra/tamdoma/framework/issues/open/fork-context-size/batch-size-fit/review-B.md` (F1, F3).
- `git show 64ea3a13b` (fixture-repair precedent), `git log --oneline f9fab1274..HEAD` for the leaf's commits, and `git show b405477d1` (B's buffered-output fix on the same lane).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `fitRegroup` (~line 549-593), manifest/assignments write (~line 693-736), `atomicWrite` (~line 95), `chunkBatches`, `renderManifest`.
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — existing subprocess harness to extend.
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — `fitRegroup` (~line 73-122), assignments write (~line 175-190), `PrepHalt`, `withCaptureStub` usage.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `stageReviewNetwork`/`prepare:true` path (~line 1849), `prepareRenderedReview` case (~line 2775); extend this harness.
- `.claude/hooks/tests/batch-size-fit.test.ts` — `writeTinyWorker`/`summariesFor` patterns for staged-manifest fit calls if needed.
- `ponytail.md`: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Files owned by this unit:
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts`
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`

`fit` CLI signature (unchanged): `batch-lane.ts fit <manifest> <assignments> <skill> [--objective <f>] [--log-dir <r>] [--phase <s>] [--id-prefix <s>] [--round <n>] [--batch-type <t>]` — pass the **candidate** path as `<assignments>`; `validatePartition` reads only that file, so the canonical file stays untouched. `fit` refusal lines arrive on stderr as `batch-lane: reason=<w> … batch=<id>` — the existing regex handles them.

Docs land in a sibling unit — do not touch `.md` files or `checksums.json`.

## 5. Do-not, reasons and exceptions

- Do not change `UNITS_PER_BATCH`, `chunkBatches` ordering, `create` argv, `objectiveText`, or the smell gate — the fix is staging order only; exception: none.
- Do not weaken the refusal branches (verbatim stderr, existing halt/PrepHalt behavior, 32-refusal cap) — they are the operator-facing contract.
- Do not modify `batch-lane.ts`/`batch-size-fit.ts` — B's fixes already landed; a defect there is a mismatch with evidence.
- Do not leave fixture residue: the real `.claude/skills/` tree and network dirs used by tests must be cleaned in `finally`/`afterAll`.
- Return a mismatch with evidence instead of expanding scope; exception is a revised brief from A.

Restated: only the four owned files change; batching arithmetic, CLI shapes, and refusal wording are frozen; no fixture residue.

## 6. Ordered steps

1. Read the review, both scripts, both test harnesses. Measure the real per-unit render sizes to calibrate site-id/slug lengths (a scratch script using `buildSlotRender`/`pageBodies` like `/tmp/measure2.ts`-style probes; record numbers). (criteria 2,3)
2. `prepare-briefs.ts`: repoint `fitRegroup` at the candidate path; remove the early canonical write; on success publish via `atomicWrite` + candidate removal; on refusal unlink candidate before the existing stderr-write/exit (or chosen thrown-error refactor). Export `fitRegroup` for the refusal test. (criterion 1)
3. `prepare-rendered-review.ts`: same restage — write candidate, fit/regroup it, `renameSync` candidate → canonical on success, `rmSync` candidate inside every refusal path before `PrepHalt`. Export `fitRegroup`. (criterion 1)
4. Add the `prepare-briefs` overflow test in `prepare-briefs.test.ts` (subprocess run, assertions per criterion 2) and the refusal test (child `bun -e` or caught error per criterion 4). (criteria 2,4)
5. Add the `prepare-rendered-review` overflow case to `run-fixtures.ts` and a refusal case exercising exported `fitRegroup` in-process. (criteria 3,4)
6. Run each deliberate break once, record the failing output, restore. Run the targeted commands below. (all)
7. Commit: split logically (e.g., scripts then tests, or per-skill); every commit that changes an existing test file needs `Test-Change: <exact path> <added cases; no existing expectation changed>` as the final trailer.

Size: 4 files, ~50 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`
- `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (prints case results; the suite target `test:audit-satellite-network` chains it with the test dir — run both halves: `bun run test:audit-satellite-network`)
- `AKROGON_BASE=f9fab127436ccd6c9fbec2f7ddbb5a8d225332d1 bun test --isolate ./.claude/hooks/tests/`

## 8. Done-when, evidence and report

All five criteria hold with pasted results; deliberate-break outputs recorded (command + observed failure); no other files changed; commit ids reported. Name the proof cases so A can cite them for criterion 2.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
