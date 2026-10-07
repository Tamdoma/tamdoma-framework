# Plan: gate-run-receipts

Debate off (`debate: "no"`); synthesized directly from brief + design, verified against the live checkout.

## Decisions

- **D1 — Run-directory rule.** One shared derivation, defined in `gate-repairs.ts` and imported by both readers: `gateReceiptDirs(handoff)` returns the ordered candidate list (the existing `repairsFileCandidates` content moved out of `advance-phase.ts`), with one change: the `dirname(outputs.log_path)` candidate becomes `dirname(outputs.log_path)/<handoff.id>` for gates with no declared receipt directory. `gateRunDir(handoff)` returns the producer's single bound dir: first non-empty declared dir (`outputs.run_dir`, `outputs.report_dir`, `<deliverable_dir>/_variant-review`), else `dirname(log_path)/<id>`. Handoff ids are `/^[A-Za-z0-9._-]+$/` validated; anything else fails `gate-repairs: invalid gate handoff id`. Ids look like `2026-09-18T00-00-00Z__mockups-impeccable-audit`, so this holds.
- **D2 — Producer derivation is code, not prose.** `gate-repairs.ts` gains a `run-dir <gate-handoff.json>` subcommand that parses the handoff and prints the repo-relative bound dir. test-verify's epilogue calls it, writes `<run_dir>/findings.json` and emits to `<run_dir>/repairs.json`. The agent never re-derives the path from prose.
- **D3 — Receipt fields.** The findings record gains `phase` (=`handoff.phase`), `scope` (`handoff.scope ?? null`), `artifact_revision` (`handoff.delta?.revision_id ?? null`). `emit` type-checks and passes them through verbatim when present (absent allowed — composition audit's fixtures and doc stay untouched; criterion 1 is enforced at test-verify by the D4 proof and unit tests). `route`, `blueprint`, `output_dir`, `verdict` unchanged. `repairs-envelope.ts` already passes unknown top-level keys through `raw`, so no change there.
- **D4 — Reader binding.** `advance-phase.ts` `checkGateRule` consumes `gateReceiptDirs` instead of its private `repairsFileCandidates`; an id-matching receipt in `<id>` binds, a foreign-id file anywhere is still skipped (existing `no repairs.json bound to gate handoff <id>` refusal). `batch-lane.ts repair` keeps `<repairs>` as an arg but refuses when `dirname(<repairs>)` is not in `gateReceiptDirs(<gate-handoff>)` — id mismatch stays `GATE_HANDOFF_ID_MISMATCH`; matching id in an unbound dir gets a new refusal line `GATE_RECEIPT_UNBOUND:<expected>`. A foreign-id receipt still fails `GATE_HANDOFF_ID_MISMATCH` as before (criterion 2 satisfied on both surfaces).
- **D5 — Backward-compat scan stays.** `advance-phase` still scans the minted `<deliverable_dir>/<phase>-<date>-<n>` dirs and the declared dirs bare, so content-quality (`report_dir`), variant review (`_variant-review`), composition audit (minted run dir) and the satellite verify-network gate (`report_dir` under `08-review`) resolve unchanged — criterion 4.
- **D6 — Tests.** Extend `.claude/hooks/tests/gate-repairs-adapter.test.ts` (emit passthrough, `run-dir` derivation, batch-lane bound-dir refusal + accept, two-runs-one-logs-folder coexistence) and `.claude/hooks/tests/phase-advance-replays.test.ts` (`writeRepairs` writes under `<dir>/<id>` where the fixture has only `log_path`; new close test proves the `<id>`-bound receipt closes while a bare-`<dir>` stale receipt does not). No test is deleted without its reason; the only behavior that changes shape is the fixed `<log_dir>` basename, which no current test pins (adapter tests already use per-doc filenames).
- **D7 — Criterion-5 live proof.** New recording script `.claude/workflow/scripts/run-gate-receipts-live.ts` on the `launchSkillSession` harness (model `claude-sonnet-4-5` at pinned effort, `skipPermissions: false`, cwd a `git-archive` consumer under `.temp/gate-run-receipts-live/<HEAD>/consumer` — the proof-34b pattern): seed a fixture `content-quality-check`-phase gate handoff (a `ROUTE_KINDS` key) in the consumer, pre-write a prior gate's receipt in the same logs folder, launch one real `test-verify` Skill dispatch with one seeded failing finding, then save receipt `{source_revision, date, model, argv, run_dir, files, transcript}` to `.claude/workflow/scripts/fixtures/gate-run-receipts/`. New checker `check-gate-run-receipts.ts` replays the recorded run dir through the real `batch-lane.ts repair` and `advance-phase.ts --gate-handoff` CLIs (advance replay via a fixture hook-state seeded from the recorded dispatch record, mirroring `phase-advance-replays` helpers) and asserts the prior receipt is byte-untouched plus every receipt field is filled. A `gate-receipts-live-replay.test.ts` in `.claude/hooks/tests/` runs the checker inside `hooks:selftest` — blocking — and compares a recorded hash of the epilogue section of test-verify SKILL.md so a later epilogue edit fails the replay until re-recorded.
- **D8 — Scope/phase on the envelope are evidence, not reader keys.** Readers still bind on `gate_handoff_id` + bound dir only. The brief's "refused" clause is the existing refusal codes; no new envelope validation gates the fields.
- **D9 — parallel.md text.** `:95` and `:181-185` describe where `repairs.json` lives and what `<gate-handoff>` binds; update both lines to name the per-run dir (`test-verify` routes into `<log_dir>/<handoff.id>/`, other gates unchanged) — single source of truth stays the code.

## Conflicts / notes for review

- Design lists `parallel.md:95,181-185` as owned surface; `:95` does not state a location so the edit is binding-description only. Brief "declared directory" + design "one path per gate run under the gate's declared output directory" — for test-verify the declared surface is `outputs.log_path`, so `<log_dir>/<id>` is the declared run dir. Composition audit's minted name is untouched (`allocate-run-dir.ts` is not an owned surface).
- `artifact_revision` semantics: `handoff.delta.revision_id` (null for full-scope runs). Recorded here so check-issue can confirm.

## Read-first paths

- `.claude/skills/_shared/scripts/gate-repairs.ts` — emit + route table + new shared derivation
- `.claude/skills/_shared/scripts/repairs-envelope.ts` — boundary parser, passthrough already works
- `.claude/skills/_shared/scripts/batch-lane.ts:344-419` — repair gate checks
- `.claude/workflow/scripts/advance-phase.ts:285-388` — `repairsFileCandidates` + `checkGateRule`
- `.claude/skills/test-verify/SKILL.md:210-241` — repairs epilogue
- `.claude/hooks/tests/gate-repairs-adapter.test.ts` — adapter/repair CLI harness to extend
- `.claude/hooks/tests/phase-advance-replays.test.ts` — admitted-record fixture harness
- `.claude/workflow/scripts/lib/session-trace.ts` — `launchSkillSession` recorder harness
- `.claude/workflow/scripts/check-satellite-live-replay.ts` + `.claude/hooks/tests/check-satellite-live-replay.test.ts` — record/replay pattern to mirror
- `.claude/workflow/orchestrator/parallel.md:95,181-185` — doc text
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveRepoPathField`/`repoRoot` for the shared module
- `learnings/history/2026-10-05-leaf-worktree-needs-bun-install.md` — run `bun install` in this worktree before checks

## Interfaces

```ts
// gate-repairs.ts (new exports)
export function gateRunDir(handoff: GateHandoffLike): string;        // absolute producer dir
export function gateReceiptDirs(handoff: GateHandoffLike): string[]; // ordered absolute candidates
// CLI: bun gate-repairs.ts run-dir <gate-handoff.json> -> prints repo-relative dir (leading '/')
```

```json
// findings.json additions (test-verify epilogue)
{ "phase": "<handoff.phase>", "scope": "<handoff.scope|null>", "artifact_revision": "<handoff.delta.revision_id|null>" }
```

Envelope gains `phase`, `scope`, `artifact_revision` verbatim. `GATE_RECEIPT_UNBOUND` refusal line joins `GATE_HANDOFF_ID_MISMATCH`, `GATE_LOG_MISSING`, `GATE_LOG_HALTED`.

## Waves

**Wave 1**

- **U1 — Shared derivation + producer.** `gate-repairs.ts` (`run-dir` subcommand, `gateRunDir`/`gateReceiptDirs`, emit passthrough of `phase`/`scope`/`artifact_revision`) and `.claude/skills/test-verify/SKILL.md` epilogue (`run-dir` call, `<run_dir>` paths, new fields). Owns the new receipt-field unit cases in `gate-repairs-adapter.test.ts`.
- **U2 — batch-lane binding.** `batch-lane.ts` bound-dir check (`GATE_RECEIPT_UNBOUND`) + `gateReceiptDirs` import. No test edits here — its cases live in U1's file to avoid the shared path.
- **U3 — advance-phase binding.** `advance-phase.ts` swap of `repairsFileCandidates` for the shared `gateReceiptDirs` incl. `<log_dir>/<id>` + `phase-advance-replays.test.ts` updates/new close test. Independent of U1/U2 at file level.

U1–U3 share `gate-repairs.ts` only through U1; U2/U3 depend on U1's exports → **U2 and U3 run in wave 2.** Correction applied: wave 1 = U1 only; wave 2 = U2 + U3 (disjoint files).

**Wave 2**

- **U2 — batch-lane** (above), plus its bound-dir refusal/accept tests appended in `gate-repairs-adapter.test.ts` (sequential after U1's edit — same file, so U2 lands after U1 within the wave boundary; run U2 and U3 concurrently, U2's test append serialized last).
- **U3 — advance-phase** (above).
- **U4 — docs.** `parallel.md:95,181-185` wording. Disjoint from all code files; same wave.

**Wave 3**

- **U5 — live record + replay.** `run-gate-receipts-live.ts`, `check-gate-run-receipts.ts`, `gate-receipts-live-replay.test.ts`, fixture dir `.claude/workflow/scripts/fixtures/gate-run-receipts/`. Depends on U1–U3 (records the shipped epilogue, replays through shipped readers). One live `claude` session — restart boundary: re-run the recorder only; the checker is deterministic.

Shared test resources: `.temp/` fixture roots are per-test unique; the live consumer is rebuilt per record run. No shared account/site.

## Verification map

| Criterion | Proof command | Failure caught | Size | Rerun trigger |
|---|---|---|---|---|
| 1 (two runs keep receipts, fields filled) | `bun test .claude/hooks/tests/gate-repairs-adapter.test.ts` (two-run coexistence + passthrough cases) + D7 replay check | overwrite regression, missing field | seconds | emit/run-dir/epilogue change |
| 2 (readers bind to bound dir; foreign refused) | same test file: `GATE_HANDOFF_ID_MISMATCH`/`GATE_RECEIPT_UNBOUND` cases; `phase-advance-replays.test.ts` stale-vs-bound close | cross-run reads | seconds | reader/derivation change |
| 3 (`repairs: []` accepted; halt writes nothing) | existing adapter halt/empty cases + advance close test | accept path regression | seconds | emit/reader change |
| 4 (other gates unchanged) | `phase-advance-replays.test.ts` existing report-dir cases + adapter routes loop | compat break | seconds | candidate-list change |
| 5 (real epilogue run, replayed) | record: `bun .claude/workflow/scripts/run-gate-receipts-live.ts` (hours-class session); replay: `bun test .claude/hooks/tests/gate-receipts-live-replay.test.ts` inside `bun run hooks:selftest` | epilogue drift, prior-receipt overwrite | replay seconds | epilogue section hash or reader change |
| leaf checks | `bun run hooks:parity && bun run contracts:verify` (test/test_changed) | contract/parity drift | seconds | any surface change |

Restart boundary: recording happens once after wave-2 lands; if implementation changes after a recording, re-record — the checker's epilogue hash forces it.

## Doc impact

- `.claude/workflow/orchestrator/parallel.md` — two line edits (D9).
- `.claude/skills/test-verify/SKILL.md` — epilogue rewrite (owned surface, also the changed prompt under test).
- No other agent or human doc names the fixed `<log_dir>` basenames.

## Blockers

None. `akrogon status gate-run-receipts` shows no `Missing:` lines; no credential is needed by the design.
