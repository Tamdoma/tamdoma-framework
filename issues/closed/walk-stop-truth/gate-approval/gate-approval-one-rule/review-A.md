# Review A — gate-approval-one-rule

Base: `889c3e2cb7fae6e482f129572d34971189d2a90b`. Reviewed head: `7156f925b7` (7 commits: test batch, U1 product, U2 hooks tests, U3 satellite tests/docs, stamp-arm fix, 2 trailer-only commits).

## Verification evidence

- `check c1-resolve-gate-full: 0` — 27 pass; unstamped approve and unstamped partial-reject refuse; stamped legs resolve; refusal prints a runnable command that resolves when spawned from the owner cwd.
- `check c2-intent-outcome: 0` — 12 pass; `recorded_intent.recorded_at` on the outcome, no `prompt_stamp`.
- `check c3c5-hook-state: 0` — 34 pass; unavailable phase context refuses; proofless approve is a used `@ts-expect-error` and refuses at run time.
- `check typecheck: 0`, `check hooks-tests-changed: 0` (244 pass), `check satellite-tests: 0` (22 pass), `akrogon verify`: `verify leaf 102a46781e: green` (the trailer-only commits `f8e695d1de`/`7156f925b7` change no code — the verified diff is identical).
- RESUME regression: U3's run showed `legacy partial reject preserves a stopped checkpoint until RESUME` red (`SATELLITE_RESOLVE_REFUSED` masking RESUME); lane fix `102a46781e` scopes the stamp arm to non-stopped persisted gates; rerun green.

## Findings

### Fixes

None.

### Nits

- **N1 — stale runbook prose.** `.claude/workspaces/seo/satellite-network/runbook.md` L90 says `/satellite-approve` "delegates to `resolveCheckpointGate({ action: 'approve' })`" and L34 lists "checkpoint gate open" as the approve condition; the leaf made approve require a proof (prompt stamp or recorded intent). Realistic source: a maintainer writing a new gate owner from this doc; consequence today: prose shorthand already elided `phase`/`owner` pre-leaf, so nothing paste-able broke — deferred as a Nit. Promotes to a Fix if the runbook's shorthand is treated as a literal contract or a new gate owner reproduces a proofless call.
- **N2 — plan doc checklist named nonexistent files.** plan.md's checklist listed `.claude/hooks/infrastructure/resolve-gate-design.md`, `.claude/hooks/phase-advance-design.md` and four skill `design.md` files — none exist in the tree. The worker updated the live docs carrying the behavior (both SKILL.md files, `phase-lifecycle.md`, `invoke-contract.md`, `interaction-checkpoints.md`), which satisfies "any doc the diff makes stale" in substance. Planning error, not an implementation gap; recorded for the next planner.
- **N3 — whole-`.claude` junction in `resolve-gate.test.ts`.** The temp root now symlinks the entire `.claude` to the source checkout, mirroring an installed project. Correct, but any future fixture write under `.claude/` would mutate the source checkout instead of the temp root — today all fixture writes go through `TAMDOMA_TEST_SPEC_ROOT`/`.spec` paths, verified clean working tree after runs.
- **N4 — `approveSatelliteGate` `nowIso` required.** Required-param-after-optional is TS1016, so `nowIso` became required rather than reordering params; all call sites updated, design-file signature updated. Documented deviation, acceptable; the alternative `proof?: GateApprovalProof` keeps the param optional but weakens the type gate the leaf exists to create.
- **N5 — `recorded_intent` is a bearer token.** Any in-repo caller can mint `{kind:'recorded_intent', recordedAt:'x'}` and approve an `awaiting_user` gate without a real recorded intent. Inside the leaf's trust boundary (a caller with repo access can already call any internal); the design names recorded_intent a first-class proof. Promotes if a path mints `recordedAt` without an intent record behind it.
- **N6 — unbound bindings print an arg-less command.** `formatCheckpointApprovalCommand` skips keys with no bound value; an `awaiting_user` owned gate on a snapshot whose blueprint bindings are unbound prints `bun .claude/skills/<skill>/scripts/resolve-gate.ts` with no `network_id` — the operator then gets the script's usage error, not a wrong resolution. No fixture reaches that state today; promote with a realistic unbound-gate source.
- **N7 — U1 worker report not retained.** The u1 worktree's `worker-report.md` was read and folded into `implementation/report.md` before worktree removal; u2/u3 reports kept as `implementation/report-u2.md`/`report-u3.md`. Record gap only.

## Judgment notes

- Every approve call site in the tree now carries a proof (grep-verified); the proof guard fires only on `awaiting_user`, the only live persisted status besides `stopped` (resolved gates are deleted), so no approvable path bypasses it.
- The stamp arm now fires for every non-stopped persisted state including `null`, preserving the stale-stamp refusal for resolved/absent gates while letting `stopped` fall to the RESUME check — verified by the RESUME test's green rerun.
- `clearPendingCheckpointFromStateContent` remains exported and used by other transition paths (L154, L679, L1336, L1695); only the legacy approve clear was deleted.
- Docs: the four live docs teach the stamp/recorded-intent semantics and the runnable command; no documented behavior contradicts the diff.
- No paid sessions used; `akrogon status` shows no Missing credentials; no AREA.md in the diff.
- Criterion 2's exclusion holds: the approved outcome carries `recorded_intent` without `prompt_stamp`; `skipped` keeps its pre-existing stamp copy.
- Trailer citations: worker commits used `path:` (colon) form which the citation guard cannot parse; A added the two allowed trailer-only commits carrying the space form for all touched test paths.

Verdict: `nits`
