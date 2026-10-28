# Review A: design-attempt-identity

Base: `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c`. Reviewed head: `8d960a461` (3 commits: `5c743c5c6` red proofs, `f21a270c5` fixture schemas, `8d960a461` product).

## Diff reviewed

- `design-prep.ts` +49/-5: `siteHandoff` id gains `c<cycle>-r<revision>`; `planHandoff(generation)`; `planGeneration()` reads `network-plan.yaml` `generation` via `yaml.load`, raises while the candidate log path holds a DONE log; `logIsDone` mirrors pretool's DONE frontmatter sets resolved through `resolveRepoPathField`.
- `design-prep.test.ts` +254/-19: `directions` opt-out, per-call env on `run()`, new `attempt identities` describe with DONE-log seeds, pretool spawn fixture (stub skill, copied blueprint + schemas, seated state index 9) and two tests.

## Verification evidence

- `akrogon verify` receipt green on `8d960a461` (`verify cheap: 0 …/check-cheap-1793131323069-837739.log`).
- Criterion proofs as recorded in `implementation/report.md`: `c1-attempt-identity` 14/14, `c5-log-collision` 47/47. Plan's red evidence and both discarded violation edits recorded.

## Judgment

1. Binding fidelity: site id and plan generation match design Q2 + correction verbatim; the `while`-raise is the plan's recorded read of "matches no existing log" (D2), covering a DONE plan-2 — tested (plan-1+plan-2 DONE → plan-3 emitted, pretool exits 0).
2. DONE equivalence: `logIsDone` replicates pretool-skill.ts:49-50 exactly (`result` ∈ done/partial or `status` ∈ success/partial, case-insensitive, `isFrontmatterError` guard); same resolver as the guard, so test seeds and production reads agree. `.spec` design-logs absent in repo `.spec`, so `--root` runs without `TAMDOMA_TEST_SPEC_ROOT` resolve identically to production.
3. Idempotence: outstanding plan/site handoffs byte-identical on rerun (asserted); `isConsumed`/`pruneHandoffs` unchanged, `unit_id`/`unit_type`/spec fields unchanged (path authority is unit-path-authority's, excluded).
4. Consumers: grep confirms no parser of the old formats (`record-homepage-chain`/`run-satellite-live-replay` `/-(\d+)$/` still matches `-r<rev>`; `attempt_id` opaque; pretool reads only `outputs.log_path`); id length far under the 200 cap.
5. C5 unchanged guard: existing pretool log-collision tests green on the head (47 pass); blocking DONE-logs-without-owner case covered.
6. Tests: additive only — no existing expectation changed or deleted; the red-first proofs caught the exact shipped defect at base (plan-1 / `-site-1-1` emitted against DONE logs).
7. Docs: SKILL.md and subroutines describe flow, not id formats; none affected.

## Nits (non-blocking)

- N1. `planGeneration` trusts a `generation` that is a non-integer number (e.g. `1.5` → `plan-1.5`); only reachable through a hand-corrupted spec, and the emitted id is still collision-checked. No criterion names malformed-spec behavior.
- N2. Report omits wall time for C5 (plan sized it minutes); the run's kept log shows 3.48s, so verification evidence is complete — a formatting gap, not material to correctness.

## Verdict

`ready` — every done-criterion proved at the real boundary (real design-prep runs + real pretool admission + existing collision-block tests), no defect found.
