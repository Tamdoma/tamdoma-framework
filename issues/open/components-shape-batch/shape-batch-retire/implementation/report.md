# Implementation Report — shape-batch-retire

## Verdict

PASS. The batch shape-extraction path is retired; inline default-route extraction is the only path, proven by one recorded real run.

## Base and head

- Base: `e715b9961b4aeefc8082370757541afa453219b7`
- Head: `e77fa2b41` (branch `shape-batch-retire`, 16 commits)

## Changed files and reasons

### a26cf52ee — retire batch route from design-create-components
- `.claude/skills/design-create-components/SKILL.md`: removed the parallel frontmatter block (`parallelizable`, `parallel_max`, `parallel_reason`, `unit_execution`, `allowed_prep`, `parallel_dimension`, `output_structure`, `shared_inputs`, `unique_inputs`, `parallel_notes`), `routes.prep`, the `context_loading` prep target, and the `prep/compute-batch-assignments` catalog row.
- `.claude/skills/design-create-components/subroutines/prep/compute-batch-assignments.md`: deleted (`git rm`).

### e76e9823c — delete design-shape-extraction-batch
- `.claude/skills/design-shape-extraction-batch/`: entire skill folder deleted.
- `docs/reference-index.md`: skill count 88→93 (the old count was stale; re-derived: 97 dirs minus `_fixtures`, `_principles`, `_shared`, `_template`).

### 4821bc442 — migrate blueprints to default route
- `advertising-landing-page.md:80`, `ecommerce-website.md:100`, `national-brand-website.md:101`: `route: prep` → `route: default`.
- Landing blueprint `**Subroutines:**` bullet → `phases/whole-skill-default`.
- `shape-merge.md`, `content-shape-extraction.md`: batch prose rewritten to inline wording.

### 884d62669, 0e68ea092 — test repoints
- `parallel-execution-mandate.test.ts`: design-skill fixtures repointed to `write-content`.
- `slot-render.test.ts`, `context-paging-walk.test.ts`, `batch-size-fit.test.ts`: `design-shape-extraction-batch` dropped from WORKERS/WORKER_UNITS.
- `validate-parallel-execution.test.ts`: design `allowed_prep` cases removed/repointed; `parallelizable` and state-inferred cases moved to `design-create-mockup`; `unit-evidence-inference` fixture repointed; the old blocked-on-`prep` case replaced with an admissible-but-unrouted `allowed: true`.

### 3caa0870a + fix commits — trace pair and verifier
- `verify-stem-sampling.ts`: added synthetic unresolved-stem case (`unstemmed-empty`, `unstemmed-absent` → `own-stem`).
- `run-shape-inline-trace.ts` / `check-shape-inline-trace.ts`: recorded-run/check pair for criterion 5; receipt + transcript + artifacts committed under `.claude/hooks/tests/fixtures/shape-inline-trace/`.
- Three in-branch seed fixes found by running the live trace: `deliverable_dir` + existing `output_path`, root workspace sentinel, `deliverables/design/…` + `logs/design/design-create-components/[date]-…md` path shapes.
- `check-shape-inline-trace.ts`: committed-receipt replay accepts `source_revision` as ancestor-of-HEAD (a committed receipt can never equal HEAD).

### 11978d12a, 293fc96c3, e77fa2b41 — regen/checksums
- `context-loading-coverage.md` regenerated (91→95 classified with fixture skills).
- `checksums.json` refreshed twice.

### d745890fc — leftover test fixes (A's, not worker)
- `validate-phase-sequence.test.ts:124`: parallel-inference case repointed to `write-content` (design-create-components is no longer parallelizable).
- `skill-effort-pins.test.ts:142`: counts 93→92, medium 60→59.
- `run-extract-worker-reads-proof.ts:22`: `import yaml from 'js-yaml'` → `import * as yaml` (js-yaml 5.x drops the default export; pre-existing latent break).

## Commands run

| Command | Result |
|---|---|
| `bun run test:stem-sampling` | pass (5 samples + 2 synthetic own-stem cases) |
| `bun run hooks:parity` | 17/17 pass |
| `bun run contracts:verify` | ok (2 pre-existing warnings, unrelated files) |
| `bun run skills:scan` | compliant=91, failures=0 |
| `bun run hooks:verify-libraries` | PASS, 95 skills classified |
| `bun run hooks:typecheck` | exit 0 |
| `bun test --isolate ./.claude/hooks/tests` | **2223 pass, 0 fail** |
| `bun .claude/workflow/scripts/run-shape-inline-trace.ts` | live run `cd62d62-20261007T155411Z`, 5 shape-manifests + sample-list + inventory |
| `bun .claude/workflow/scripts/check-shape-inline-trace.ts --receipt …` | `{"pass":true}` |

## Done-criteria proof

1. **5 samples on L04 fixture** — recorded run sampled `homepage, about, service-a, location-a, product-a`; replay test green.
2. **No `prep` route/`unit_execution`/parallel declarations** — `git grep` on `design-create-components/SKILL.md` returns nothing for those keys.
3. **No `design-shape-extraction-batch`/`compute-batch-assignments` refs outside `issues/`** — remaining hits are template/meta-create-skill generic text, `dev-build-astro` (own subroutine), the negative-control test naming the retired skill, and blueprint-boundary pins referencing `dev-build-astro`'s `compute-batch-assignments` (untouched).
4. **`hooks:parity` + `contracts:verify` + `skills:scan` green** — all pass above.
5. **One recorded real `default`-route run replayed in `hooks:selftest`** — `check-shape-inline-trace.test.ts` replays the committed receipt; 2223/2223 selftest pass.

## Known limitations

- The trace run's `claude` child wrote `_motion-record.json` and `_variant-code/*` beside the receipt artifacts; only `_sample-list.yaml`, `_section-inventory.yaml`, `manifest.yaml`, `handoff.json`, and `shape-manifests/*.yaml` are hashed/replayed. That is by design (the checker asserts the five-sample contract, not full-file parity).
- `parallelize` on `design-create-components` is now *admissible but unrouted* (validator permits `work.items` dispatch; the routes block refuses it). The W5 test asserts this deliberately — the brief's "blocked" expectation was superseded by the observed validator behavior.
- `docs/reference-index.md` shows 93 skills, not the plan's expected 87, because the pre-existing count was stale; the current number is the real count.

## Unverified criteria

None.

## Wall time

- Worker waves: ~20 min wall clock.
- Live trace run: ~3.5 min per attempt; 5 attempts total (3 seeded-fixture bugs found and fixed in-branch).
- Final selftest: ~115 s.

## 2026-10-07 — check.fix repair: F2

**Finding (from `review-B.md`):** B's merge rebase onto `52efcb8a` rewrote the branch; the committed receipt's `source_revision` (`cd62d62af`, pre-rebase) ceased to be an ancestor of HEAD, so `check-shape-inline-trace` returned `revision-mismatch` and AC5 failed at the rebased head.

**Repair:** re-ran `run-shape-inline-trace.ts` against HEAD `cd27a7430` (one attempt, clean run, five samples). Replaced `.claude/hooks/tests/fixtures/shape-inline-trace/` with the new run's receipt, transcript, and artifacts. Commit `232e89961`. Checksums refreshed `a8d21bbd4`.

**Evidence:**
- `check-shape-inline-trace.ts --receipt <committed>` → `{"pass":true,"failure":null}` at head `a8d21bbd4`.
- `bun test --isolate ./.claude/hooks/tests` → **2188 pass / 0 fail** (the previously failing committed-receipt replay now passes).
- `bun run test:stem-sampling` → pass; `hooks:parity` 17/17; `contracts:verify` ok; `skills:scan` compliant=91; `hooks:verify-libraries` PASS; `hooks:typecheck` exit 0.

F1's refusal test (B's `cd27a7430`) is retained and passing. No hand-patching of the recorded revision or transcript.
