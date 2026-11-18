# Review A: finalize-single-writer

Base `f6d78babaa`, reviewed head `dfc655671f`. Two commits: `4d744da6b1` (criterion tests, Test-Change trailers present) + `dfc655671f` (implementation). Serial-solo leaf, no workers.

## Verdict: nits

## Judgment against the plan and brief

- **D1 halt placement**: the preflight collects unstamped keep-set evidence (file-name keyed, `doc.generation !== undefined`) inside the same keep-set loop, then one `fail('EVIDENCE_UNSTAMPED: …')` fires before `loadSite`, `batchLaneMain(['sync'])` and every write. Verified: no write path is reachable between the keep-set loop and the halt. `assembleMain` import deleted; `captureStdio` retained only for `sync`. ✓
- **D2 groups**: manifest membership via `selectedPageSlugs` (page-path prefix excludes `dilutor_choice` and `review_only` choice units — dilutor units' `path` is `update-choices/…`, and `review_only` page units correctly stay manifest units); retained split by `existsSync` on brief+body, matching the removed loop's own test. ✓
- **D3 printed command**: all nine positionals resolved (`_content-manifest.yaml`, `_batch-assignments.yaml`, `content-handoffs/round-<N+1>` under `networkControlRoot`, `content-<network_id>`, round, `objective.md` inside the round dir, `rootSpecDir()/writing/logs/write-satellite-batch`, `content-writing`, `write-satellite-batch`) + `--units` = manifest `unit_id`s (`siteId/slug`, matching `unitFor`). Round mirrors `nextRound` in `prepare-briefs.ts`. ✓
- **D4/D5/D6/D7**: recovery text in `phases/finalize.md` (satellite lane; `init-manifest.md`/`parallel.md` are the write-content lane and untouched); `entry_phases` + Entry prose updated together; pin → subset property + explicit `content-writing` case; `SKILL.md:92` sentence now names `EVIDENCE_UNSTAMPED`. ✓
- **D8 stale-test rewrite**: the two stale tests (assembly-recovery `test.each`, `EVIDENCE_UNCOMMITTED`) pinned removed behavior and were replaced per standing design's literal rule; both new tests exercise the real `batch-lane.ts`, `assemble-page.ts` and `evaluateAttempt`/`unitStatus`, no mocks. ✓
- **Doc sweep**: grepped all `finalize`-adjacent docs for stale claims. `quickref.md:8,14`, `dilutor-choice.md:28`, `domain-routing.md`, `parallel.md` carry no claim about finalize assembling unstamped evidence. `runbook.md` mentions only the pre-existing entry list (N1 below). Old codes `EVIDENCE_UNCOMMITTED`/`ASSEMBLY_FINDINGS` survive nowhere except `learnings/history/2026-10-18-outcome-store-attempt-idempotent.md`, which is a dated history file and stays.
- **Criteria**: C1+3 proven by the recovery test (halt before any write via byte snapshot, printed rewrite run end-to-end through `evaluateAttempt`, rerun completes with `status: complete`); C2 by both retained cases; C4 by the new entry test + `test-satellite-network-blueprint.ts` green; C5 by the five named suites green. All logs present under `implementation/`.
- Edge checks done by hand: `generation: null` (schema-invalid evidence) still crashes the manifest build under `MANIFEST_SCHEMA_INVALID`, unchanged semantics; `--units` joined across sites is valid input; repeated halt with different unstamped sets prints the same `round-<N+1>` path, deterministic and consistent with `finalize.md`.

## Findings

- N1 — `runbook.md:116` enumerates declared `entry_phases` as `content-review, network-photo-gate, network-homepage-design, network-build, review-prep` and now also omits `content-writing`; it already omitted `network-plan` at base, so the list was never complete. No operator consequence today: recovery guidance lives in the printed halt and `finalize.md`, and `runbook.md:63` documents the generic `--at <phase>` form. Deferred per plan D5. Promote to Fix if a review cites an operator taking a wrong route from this list.
- N2 — `finalize.md`'s recovery text says the manifest-unit workers' "bodies and drafts are already on disk". For a manifest unit missing `briefs/<slug>.json` or `bodies/<slug>.body.md` the rewrite still dispatches but `validateBatchReads` or the worker fails the unit in-session instead of converging. Rare path (draft loss on a manifest unit), and the printed command still fails loudly rather than silently; accurate enough today. Promote to Fix if a live halt hits it.

## Evidence

- `check c1-halt-recovery: 0` — `check-c1-halt-recovery-1794959455340-2356304.log` (16 pass, incl. both new finalize tests; red-before `check-c1-halt-recovery-1794959321176-2205723.log`)
- `check c4-entry: 0` — `check-c4-entry-1794959458275-2358434.log` (7 pass; red-before `check-c4-entry-1794959324122-2209090.log`)
- `check c4-blueprint: 0` — `check-c4-blueprint-1794959459391-2358795.log`
- `check c5-satellite: 0` — `check-c5-satellite-1794959463712-2359770.log`
- `check c5-voice: 0` — `check-c5-voice-1794959483128-2364701.log` (188 pass)
- `check c5-expected: 0` — `check-c5-expected-1794959467631-2361034.log`
- `check c5-negative: 0` — `check-c5-negative-1794959468562-2362221.log`
- `verify cheap: 0` — `check-cheap-1794959520797-2377274.log`

No AREA.md in the diff; no grants or covered operations (`readiness.yaml` grants `[]`, env `[]`); count audit clean — every `check-<name>-*.log` above matches the report.
