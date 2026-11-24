# Plan: one-gate-path

## Decisions

- **D1 — Skip only passed records** (`infrastructure/verification-gates.ts` `executeVerificationGates`): the per-gate skip test keeps `gateRunCurrent(run, input.attempt)` unchanged and adds `run.outcome?.kind === 'passed'`. A current failed or outcome-less record re-executes. `recordGateRun` keys by `{skill, gateId, phase, unitIds, session:opened_at}`, so the re-run overwrites the failed record in place; the runner and consumers always read the latest attempt-bound outcome. No change to `gateRunCurrent`, the consume path, or the record shape.
- **D2 — Runner reports failed records** (`scripts/run-verification-gates.ts` `main`): after `executeVerificationGates` and the existing `unrecordedGates` missing check, scan the same applicable set for a current record with `outcome.kind === 'failed'`; print `run-verification-gates: failed gates: <id>: <output>` per failed gate (id plus the full stored output) and exit 1. Missing-report order is unchanged: executor error, then missing, then failed, then the success line. A failed record can never coexist with a missing record in one pass because every failed gate re-executed and overwrote its record. Header comment `Exit:` line updated to state the failed-record exit.
- **D3 — Prose deletions** (`subroutines/phases/`): `post-build-gate.md` loses the "Gate list" numbered block (lines ~188-195), the whole "Manual checklist commands" grep block (~197-208), the whole "Subroutine checks" block (~210-216), the "Hook-Enforced Gates" section (~286-329), the "Content Specimen present" checklist item (~172), the specimen report-template line (~260), and `verify-astro-architecture.js` references inside the deleted Hook-Enforced section only. `whole-skill-default.md` loses the Phase 15 `verify-astro-data-granularity.js` command plus its PowerShell alternative block (~1175-1184), the Phase 18 "Run verification" `verify-astro-architecture.js` command, "Also run data granularity check" block, "Metadata boundary check" block, "Content specimen check" block, the "Content safety checks" block (markdown-leak command + 2 greps, ~1224-1236), and the report-template "Content Specimen" line (~1274). `build-verify.md` Step 3 loses the `verify-astro-data-granularity.js` bash command and its PowerShell alternative; the surrounding "Data Artifact Size Check" prose stays. `pre-page-gate.md`, `verify-variant-parity.ts`, and `verify-csp-freshness.ts` commands are untouched. The Validation line "Blocking behavior implemented (both manual checklist AND hook-enforced)" is rewritten to name the registry+runner only. Inline "Validation command: `grep -E ...`" lines at wsd:653/734 stay — they are not gate-form commands and are outside the deleted sections.
- **D4 — `metadata-boundary` registry entry**: appended last to `dev-build-astro/verification-gates.json` with `{id: "metadata-boundary", routes: ["default","build-verify","page-assembly-finalize"], blocking: true, script: "scripts/verify-metadata-boundary.js", args: ["${project_path}"], timeout_ms: 15000, artifacts: []}`. Routes = the three post-build routes where `post-build-gate.md`/`whole-skill-default.md` ran it by hand (the design's open question). `${project_path}` is declared path-typed by `post-build-gate.md`, `build-verify.md` and `whole-skill-default.md` frontmatter. No `${dist_root}` arg — the script reads `src/data/`, not built output.
- **D5 — `verify-content-specimen.js` deletion**: the script file, its three prose blocks (D3), the replay-test `subroutine` Set and its comment, and the `LIBRARY_HTML` `comp-rich-text`+`content-specimen` lines, `COMPONENT_MAP` entry, and fidelity `batch` entry in `run-internal-gate-function-proof.ts` are deleted. The recordings under `.claude/hooks/tests/fixtures/` are excluded by the criterion. `test-audit-deliverable/libraries/rules/design.md` "Content Specimen Present" is a different artifact and stays.
- **D6 — Self-test case deletion**: `verify-astro-architecture.js` loses the `doc-postbuild-command-carries-dist-root` case (the block that reads `whole-skill-default.md` for its `--dist-root` command line, ~1075-1090) — the command it read is deleted by D3.
- **D7 — Runner merge-order note**: `runner-names-unbound-route` rewrites `main`'s zero-gate/print tail. The failed-report block is added after the missing check, before the success line, so that leaf's changes merge without semantic conflict.
- **D8 — `phase-advance-replays.test.ts` expectation update**: the analytics-gate repair scenario's runner call now expects exit 1 (the gate still fails after rerun). Already committed as a test change red under the old exit semantics.

## Read-first paths

- `.claude/hooks/infrastructure/verification-gates.ts` — executor; skip test near `gateRunCurrent(run, input.attempt)` at ~line 545.
- `.claude/hooks/scripts/run-verification-gates.ts` — runner `main`, `unrecordedGates`.
- `.claude/hooks/infrastructure/residue-triage.ts` — `gateRunCurrent` definition (~line 523); unchanged.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `recordGateRun` + `gateRunKey` (~line 2287); run keys include `session:opened_at`.
- `.claude/skills/dev-build-astro/verification-gates.json` — registry (19 gates).
- `.claude/skills/dev-build-astro/SKILL.md` — routes map (`default`, `build-verify`, `page-assembly-finalize` all declared).
- `.claude/skills/dev-build-astro/subroutines/phases/{post-build-gate,whole-skill-default,build-verify,fidelity-gate,pre-page-gate}.md`.
- `.claude/hooks/tests/gate-runs-outside-hooks.test.ts` — fixture harness; `env()` passes extra env; new t11 test at end.
- `.claude/hooks/tests/one-gate-path.test.ts` — new criterion assertions.
- `.claude/hooks/tests/gate-route-binding-replay.test.ts` — deferred set edit.
- `.claude/hooks/tests/deferred-gates-enable.test.ts` — precedent for registry entry shape; unaffected.
- `.claude/hooks/tests/phase-advance-replays.test.ts` — runner status flip at ~line 891.
- `.claude/workflow/scripts/run-internal-gate-function-proof.ts` — specimen lines at ~252-264, 289, 704.
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` — `doc-postbuild-command-carries-dist-root` at ~1075.
- `.claude/hooks/AREA.md` — gate docs to update for the new exit rule (D2 consumer doc).

## Interfaces

- `GateRun.outcome?: { kind: 'passed' } | { kind: 'failed'; output: string }` — already typed in `hook-state-core.ts`.
- `executeVerificationGates({skillName, handoff, phase, attempt, dispatch?})` — unchanged signature; the skip predicate changes internally only.
- Runner stdout lines: `run-verification-gates: <skill> gates recorded for attempt <session>/<opened_at>` (existing), `run-verification-gates: gates still unrecorded for this attempt: <ids>` (existing), new `run-verification-gates: failed gates: <id>: <output>` per failed gate.
- `rg --hidden -l 'verify-content-specimen'` — `.claude/` is hidden; `--hidden` is required for the criterion-5 scan.

## Units and waves

### Wave 1

**U1 — Executor skip + runner report**
- Owns: `.claude/hooks/infrastructure/verification-gates.ts` (skip predicate + header comment), `.claude/hooks/scripts/run-verification-gates.ts` (`main` failed-report + `Exit:` doc line), `.claude/hooks/AREA.md` (one clause on the failed-record exit).
- Shared test resource: none (hook-state fixtures are per-test tempdirs).
- Prerequisite: none.

**U3 — Specimen check + arch self-test deletion**
- Owns: `dev-build-astro/scripts/verify-content-specimen.js` (delete), `dev-build-astro/scripts/verify-astro-architecture.js` (self-test case only), `.claude/workflow/scripts/run-internal-gate-function-proof.ts` (specimen lines only).
- Shared test resource: none.
- Prerequisite: none.

### Wave 2

**U2 — Prose, registry, replay-test edits**
- Owns: `subroutines/phases/post-build-gate.md`, `whole-skill-default.md`, `build-verify.md`, `fidelity-gate.md`, `dev-build-astro/verification-gates.json`, `.claude/hooks/tests/gate-route-binding-replay.test.ts` (deferred set + subroutine set + comments).
- Shared test resource: none.
- Prerequisite: U3. If the specimen/self-test deletions land after the doc deletions, the committed `test:sb-arch-source-checks` run reads the deleted `whole-skill-default.md` command line and fails on a landed head; landing U3 first keeps every intermediate head consistent.

## Verification

| Criterion | Mechanical behavior proven | Observation | Command | Size | Rerun trigger |
|---|---|---|---|---|---|
| C1 | A failed current record re-executes; a passed record is skipped | gate marker files: `gate-flaky` written on rerun; `gate-a` marker holds `sentinel` on the all-pass call; `gate_runs` count for `flaky-gate` stays 1 with `outcome.kind === 'passed'` | `bun test --timeout=120000 ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts` (t11) | seconds | any change to the skip predicate, `gateRunCurrent`, or `recordGateRun` key |
| C2 | Runner exits 1 and prints each failed gate's id and output; exits 0 on all-pass | run1 stdout contains `flaky-gate`, `flaky-gate2`, and `flaky gate broke`; run2 names `flaky-gate2` only; run3 exits 0 | same file, t11 + `phase-advance-replays.test.ts` runner-status expectation | seconds | any change to runner `main` report order or exit semantics |
| C3 | No registry gate script command or `grep` line in the three files; `pre-page-gate.md` keeps `verify-astro-architecture.js` | per-file `scripts/<basename>` lines `=== []`; `grep` lines `=== []` | `bun test ./.claude/hooks/tests/one-gate-path.test.ts` | seconds | any edit to the three prose files, the registry, or `pre-page-gate.md` |
| C4 | Blocking `metadata-boundary` entry on the three routes; truthful no-subject pass | registry entry shape assertion; real script exits 0 and prints `Nothing to check` on an empty project; live-list suite executes the stub under every route | `bun test ./.claude/hooks/tests/one-gate-path.test.ts` + `bun test ./.claude/hooks/tests/gate-route-binding-live-list.test.ts` | seconds | any edit to `verification-gates.json` or `verify-metadata-boundary.js` |
| C5 | `verify-content-specimen` absent outside fixtures; specimen prose gone; replay test, proof-script tests, and arch source-checks self-test pass | `rg --hidden -l` live list `=== []`; script file absent; `Specimen`/`comp-rich-text` absent from the three files | `bun test ./.claude/hooks/tests/one-gate-path.test.ts`; `bun test ./.claude/hooks/tests/gate-route-binding-replay.test.ts`; `bun test ./.claude/hooks/tests/internal-gate-function.test.ts ./.claude/hooks/tests/internal-gate-proof-resume.test.ts`; `bun run test:sb-arch-source-checks` | seconds | any specimen reference or script reintroduction |
| C6 | Variant parity and CSP freshness prose steps unchanged; `bun run hooks:verify` passes | `verify-variant-parity.ts` and `verify-csp-freshness.ts` strings present in `post-build-gate.md`; `pre-page-gate.md` diff-empty | `bun test ./.claude/hooks/tests/one-gate-path.test.ts` (C6 describe) + `bun run hooks:verify` | minutes (full hooks suite) | any edit to `post-build-gate.md` or `pre-page-gate.md` |

## Condition checks per decision (condition → case or traced reason)

- **D1 "skip only when passed, not on any current record"** — case: t11 run2 fixes the cause with no input drift (env flag, not a gate input) and asserts the marker file appears, which cannot happen under the old skip rule. Red at planning: `Expected: 1, Received: 0` on run1's status assertion plus `gates recorded ... executed: gate-a, flaky-gate, flaky-gate2` showing the failed records were already current and skipped in the old run's flow — check `red-t11` log.
- **D2 "exits 1 when any applicable current record failed, printing each failed id + output"** — case: t11 run1 asserts status 1 and both failed ids + output in stdout; run2 asserts only `flaky-gate2` remains named. Red at planning: `Received: 0` on run1 status — check `red-t11` log.
- **D2 "exits 0 when all passed"** — case: t11 run3 asserts status 0 after both gates pass, and existing t2 asserts 0 with `executed: gate-a, gate-b`. Reason the case is not redundant: the all-pass exit is reachable only after the failed-report block returns nothing.
- **D2 side condition "a still-missing gate reports unrecorded, not 'failed'"** — traced reason: the missing check runs before the failed report and exits 1 on `check.missing`; a gate with no current record is caught there, so the failed report cannot misname it.
- **D3 "the three files hold no command that runs a registry gate script"** — case: criterion-3 test reads the live registry basenames and asserts no `scripts/<basename>` line in any of the three files, so a command re-added under any heading fails. Red at planning: check `red-one-gate-path` log (post-build-gate.md and whole-skill-default.md offender lines).
- **D3 "no manual grep block"** — case: criterion-3 grep-line assertion across the three files. Red at planning: `grep -rl`/`grep -rn` offenders in `post-build-gate.md` and `whole-skill-default.md` — check `red-one-gate-path` log.
- **D3 boundary "pre-page-gate.md unchanged"** — case: criterion-3 test asserts `verify-astro-architecture.js` still present (a deletion fails it); the empty `git diff` on that file is the implementer's landed-state observation.
- **D3 boundary "variant parity and CSP freshness steps stay"** — case: criterion-6 test asserts both script names present in `post-build-gate.md`.
- **D4 "metadata-boundary runs as blocking on the prose routes"** — case: criterion-4 registry-shape assertion (id, routes, blocking, script, args) + live-list suite's `enabledScripts(route)` picks up the entry under `default`, `build-verify`, and `page-assembly-finalize` because its stub generator keys off the registry. Red at planning for the registry assertion: `metadata-boundary gate missing` — check `red-one-gate-path` log. Live-list is a regression coverage proof, not a new red.
- **D4 "Nothing to check line is the truthful no-subject pass"** — case: criterion-4 test spawns the real script on an empty tmp project and asserts exit 0 + `Nothing to check` in stdout. This assertion is green at base — it is a regression guard for the existing truthful line, recorded so review knows it was not claimed as new.
- **D4 condition "the entry does not bind `${dist_root}`"** — traced reason: `args: ["${project_path}"]` carries no dist placeholder; the script reads `src/data/`. A stray `${dist_root}` addition is caught by the registry-shape assertion (`args` must `toEqual` exactly).
- **D5 "rg verify-content-specimen finds nothing outside fixtures"** — case: criterion-5 test runs `rg --hidden -l` (`.claude/` is hidden, so `--hidden` is load-bearing) and asserts the filtered live list is empty plus the script file absent. Red at planning: live list named `verify-content-specimen.js`, the three md files, and the replay test — check `red-one-gate-path` log. The test's own literal is built by `join`, so it never self-matches.
- **D5 "specimen blocks deleted in the three named files"** — case: criterion-5 test asserts `Specimen`, `comp-rich-text`, and `verify-content-specimen` absent in `post-build-gate.md`, `whole-skill-default.md`, `fidelity-gate.md` — catches both the checklist item and the report-template line. Red at planning: `post-build-gate.md still carries a Specimen line` — check `red-one-gate-path` log.
- **D6 "the deleted self-test case"** — the assertion's proof is `bun run test:sb-arch-source-checks` passing without the case; the case body is removed in the same commit as the `whole-skill-default.md` command it reads (U3 lands before U2's doc edit, so no landed head reads a deleted doc line).
- **Replay-test edit (C5's "gate-route-binding-replay.test.ts passes")** — red at planning: with the registry entry planted and the deferred set reverted, `enabled route-bound gates ran exactly once each, in list order` fails `- Expected 1 / + Received 0` on `scripts/verify-metadata-boundary.js` — check `red-replay-nineth` log. The `subroutine` set deletion is proven by the same test's `no recorded verify command names a gate script absent from the list` still passing (the recording carries no metadata-boundary invocation).
- **`phase-advance-replays` runner-status flip** — red at planning: `Expected: 1, Received: 0` — check `red-phase-advance` log.

## Open limitation

The `phase-advance-replays` runner call previously expected exit 0 with a failed record; under D2 it correctly exits 1. No other consumer parses the runner's exit status as "all recorded regardless of outcome" — `recheck-completion` and `effort-evidence-reconcile` call `executeVerificationGates` directly and are unaffected. The live `run-internal-gate-function-proof.ts --record` driver remains out of scope for this leaf; its committed fixtures replay green.

## Credential check

`akrogon status one-gate-path` lists no `Missing:` env names; the design names no credentials. All planned proof commands are local `bun test`/`bun run`/`rg` invocations.

## Doc checklist

Agent docs touched (one line each):
- `.claude/hooks/AREA.md` — add the failed-record exit rule beside the consume contract line (U1).
- `.claude/hooks/scripts/run-verification-gates.ts` header — update the `Exit:` doc line (U1, code-adjacent doc).

Human docs touched (one line each):
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`, `whole-skill-default.md`, `build-verify.md`, `fidelity-gate.md` — hand-run gate commands, grep blocks, and specimen prose deleted per D3/D5 (U2).

No other doc is affected: `pre-page-gate.md`, `content-extraction.md`, `creating-components.md`, `_shared` conventions, and `meta-create-*` kit files carry no specimen or gate-command references under this leaf's scope. The `metadata-boundary` convention docs (`_shared/subroutines/conventions/deliverable-metadata-boundary.md`, `README.md` table row, `creating-components.md` pointer) document the `<!-- METADATA -->` delimiter the gate reads from `_shared/constants/metadata-boundary.json` — they stay: the gate joining the registry changes who runs the script, not the convention it checks.

## Implementation notes

Two committed spec edits landed during implementation, both required by
the leaf's own contract rather than new scope:

1. `one-gate-path.test.ts` criterion-5 rg filter (`7b91eea58e`): rg runs
   with `cwd=.claude` so emitted paths start `hooks/`, never
   `.claude/hooks/` — the fixtures exemption was unreachable and the
   committed red could never go green. Filter now matches the emitted
   relative form `hooks/tests/fixtures/` only.
2. `gate-input-sources.test.ts` (`4e116803f0`): the triage `unrun:` replay
   helper asserted runner exit 0 unconditionally; under the new contract a
   replayed failing gate exits 1. `expectedRunnerStatus` pins the two miss
   scenarios to 1.

Also: `whole-skill-default.md` Phase 18's CHECKPOINT GATE
`verify-astro-architecture.js` block was deleted by U2 — it is a
registry-script command line the criterion requires gone even though D3's
bullet list did not enumerate it.

- 2026-11-22 slot B repair restores the default route's automated pre-page check through the existing subroutine (design pre-page exclusion) and binds the metadata gate to its checked source tree (brief C4).

## Implementation notes — check.fix pass (2026-11-22)

### C5 proof-command correction (F4 handed to A)

- **Old command (insufficient, not wrong)**: `bun test
  ./.claude/hooks/tests/internal-gate-function.test.ts
  ./.claude/hooks/tests/internal-gate-proof-resume.test.ts`. It replays
  committed recordings: the first reruns verifiers on historical project
  trees, the second exercises manifest/resume helpers. Neither exercises
  the driver's revised `LIBRARY_HTML` / `COMPONENT_MAP` / fidelity
  `batch` together, so the criterion's changed-driver result had no
  current proof.
- **New command**: extract `LIBRARY_HTML` and `COMPONENT_MAP` from
  `run-internal-gate-function-proof.ts` (the lines `const LIBRARY_HTML`
  .. `const DESIGN_SYSTEM_JSON`), write both into `$TMPDIR` exactly as
  `stageFidelityInputs()` does, copy the committed
  `recordings/fidelity/project` tree, remove `RichText.astro` (the
  component the removed `comp-rich-text` batch entry produced), then run
  `bun .claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js
  <project> --mockup-path <project>/mockup.html --component-library-path
  $TMPDIR/_component-library.html --strict`.
- **Observed result (same as the old command set's claim)**: the
  specimen-free library plus the 2-entry map plus the 2-component batch
  still yields the driver's recorded verdict shape: verifier exit 0 with
  a `[FINDING]` marker (the class-order form-only finding), `verifyOk`
  semantics satisfied.
- **Equivalence guard evidence**: `check fix-f4-c5-driver-green: 0` —
  exit 0, `[FINDING]`, report shows `Library comp-* sections: 2`,
  `Component map: 2 entries` (i.e. the new constants, not the recorded
  fixture's 3-entry inputs). Deliberate break in the same run's log:
  removing `Services.astro` makes the verifier exit 1 with `[FAIL]`
  (`check fix-f4-c5-driver-break: 0` asserting the non-zero exit). The
  other C5 commands (`one-gate-path.test.ts`,
  `gate-route-binding-replay.test.ts`, `test:sb-arch-source-checks`)
  are unchanged and still run.
- **Reason it is a correction, not a new test**: it uses only existing
  repo surfaces (the driver's own constants, the committed recording,
  the shipped verifier) as one direct invocation chain; it launches no
  model session, so `grants: []` stays accurate.

### C5 proof-command correction, second round (F4 re-handed)

B's re-check of the first correction held that the reconstruction
exercised the verifier but not the driver's staging/handoff boundary: the
`batch` emitted into the real handoff was never observed resolving
against the emitted library and map.

- **New command**: import `run-internal-gate-function-proof.ts`
  (guarded by `import.meta.main`), `setProofConsumer(<tmp consumer>)`,
  `canonicalState()`, `stageFidelityInputs()`, then
  `writeHandoff(stage, fidelityHandoffInputs(stage), today)` — the same
  code `runStage` runs before `runSkillSession`. Read the emitted
  handoff's `inputs.batch` and assert every id resolves to a
  `COMPONENT_MAP` `components` key and an `id="comp-*"` root in
  `LIBRARY_HTML`. Required product surface: the five exports added in
  `63147a6970` — `runStage`'s call sites are byte-identical.
- **Observed result**: `check fix-f4-emission-green: 0` — emitted batch
  `['comp-section-hero','comp-section-services']` resolves fully
  (`bad: []`); the output-side verifier replay from the first round
  (`check fix-f4-c5-driver-green: 0`, exit 0 + `[FINDING]`) is kept.
- **Equivalence guard**: `check fix-f4-emission-break: 0` — restoring
  `comp-rich-text` in the emitted handoff makes the resolver report
  `UNRESOLVED_BATCH:comp-rich-text` and exit 1, so a batch/map/library
  linkage break fails the proof.
