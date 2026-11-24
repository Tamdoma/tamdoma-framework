# Review A: runner-names-unbound-route

Base: `79ddb36cf2` (`AKROGON_BASE`). Reviewed head: `fd67d4912a`.
Diff reviewed: `79ddb36cf2..fd67d4912a` — two commits (tests-first
`2a7ba24ec`, product `fd67d4912a`), two files.

## Evidence read

- `plan.md` D1–D9 and criterion map; `design.md` binding decisions and
  exclusions; `brief.md` done-criteria; `implementation/report.md`.
- Product diff and test diff in full (below); `verification-gates.ts`
  `resolveGateApplicability`/`gateBindingMatches` live source for the
  binding semantics the new branch selects on.
- Kept logs: `check-unbound-route-…8529` (t10a–d green), `check-suite-…6057`
  (27 pass), `check-cheap-…8093` (verify green receipt on `fd67d4912a`).

## Criterion check

- C1a unbound route: t10a spawns the real runner against a route-bound
  registry and an `apply-change` handoff; asserts the locked line, exit 0,
  no `gates recorded`, no gate ran. Catches the #812 false success. Pass.
- C1b phase-bound, no match: t10b rebinds PLAIN's registry to `phases:
  ['assemble']` with handoff `phase: 'build'`; asserts the phase line.
  Pass. Realistic: this is the dev-build-emdash shape at the same code path.
- C1c no registry file: t10c runs a registry-less fixture; asserts the
  registry line. Pass.
- C2 preserved output: t2 strengthened (`gates recorded`, `; executed:
  gate-a, gate-b`, no `nothing verified`) and t10d (already-recorded leg:
  `gates recorded`, no `; executed:`, no re-run). Both legs of the criterion
  covered. Pass.
- C3: suite green on the reviewed head, 27 pass 0 fail.

## Findings

### Fixes

None.

### Nits

- N1 — `registry` is a second `fs.existsSync` beside the one inside
  `resolveGateApplicability` (`unrecordedGates`, `run-verification-gates.ts`).
  A file deleted between the two reads could print the registry line for a
  skill that has one; today no reachable run hits that nanosecond window and
  the outcome differs only in which truthful line prints — both exit 0.
  Promotion evidence: a real run where the file vanishes mid-invocation, or
  a caller that mutates registries concurrently.
- N2 — Id-less enabled blocking gates now count as `applicable`, so a
  registry of only id-less gates still prints `gates recorded` with no
  records written (executor writes runs only under `gate.id`). Pre-existing
  executor semantic, not introduced here; no real registry carries an
  id-less gate today. Promotion evidence: a shipped registry with an id-less
  blocking gate.
- N3 — Registry carrying both `routes` and `phases` bindings on different
  gates, where the dispatch route resolves but binds nothing: the route
  line prints although phase-bound gates also applied to nothing. The line
  stays truthful (dispatch was route-bound); the ordering is the locked
  design (D3). Promotion evidence: a real registry mixing both binding
  families.

## Docs and index

- `.claude/hooks/AREA.md` names no changed claim (runner behavior described
  as a step, not output text); no documented behavior changed. Named paths
  all exist (verified by listing the file's Key files).
- Seven SKILL.md "run gates" lines instruct a step, not output text;
  unchanged and still correct on gateless routes (one run, exit 0).
- `docs/reference-index.md` pointers unchanged; no AREA.md in the diff.

## Tests vs criteria

- Tests committed red-first ahead of product code; red evidence recorded in
  `plan.md` with kept-log citations (all three showed `gates recorded` on
  the unmodified runner).
- `Test-Change:` trailer on `2a7ba24ec` names the changed file and cases;
  no existing expectation deleted. t2's added assertions pin output the
  criterion requires, run green on the same head as the product commit.
- No test mocks the unit under test; all new cases spawn the real runner
  process at the CLI boundary.

## Verdict

`nits` — three Nits recorded, no Fixes. All done-criteria proven on the
reviewed head; verify receipt green (`check-cheap` …8093).
