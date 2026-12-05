# Retired stops and tests

## Question

1. Effort evidence (X3): record only, or keep a pre-dispatch check?
2. Which completion and log-form stops stay?
3. What happens to the walk-control tests, the 5 `unit-outcome` transcripts and the 470 manifest PNGs?

### Carries

S1a, S5a, 4a with the operator's deterministic-code rule and the eleventh-message correction; 8a (a guard goes with its part). lean-tests cut-rule 1a and 2a (walk-control hook unit tests wait for this chart), fixtures 3a with the D3 correction (5 transcripts and 470 PNGs held until this chart).

## Findings

map-merged.md W3, W4, W14; map-rebuttal-C.md 4, 5, 10; -D.md W14; picks-final-check-B.md (smaller items), -C.md 1, -D.md P7.1.

## Taken

A's pick under semi-autopilot, 2026-12-05.

1. Effort: keep `effort-guard.ts` `evaluateDispatch` refusals only where the dispatch would run on a model other than the pinned one (`model-not-available`, `slot-worker-pin-mismatch`), because S5a leans keep on money and `model-not-available` was 1 of 1 right; effort-level mismatches (`effort-cap-below-pin`, `effort-override-mismatch`, `effort-pin-missing`) are recorded, not refused (D). Those two codes get a class in `scoreboard/class-table.ts` (B). The transcript scraper `effort-evidence.ts`, `effort-evidence-reconcile.ts`, `effort-preflight.ts`, `effort_failures`, `deferred_progressions`, `pending_inline_completions` and the per-dispatch host-version scan go (host floor moves to `AI_AGENT`, forks/binding.md 2). The record carries declared pins and observed values only when the host reports them, else `unknown`; the PreToolUse `effort` field is the orchestrator's, not the worker's (C4).
2. No completion stop. `validate-log-route.ts`, log-facts form checks, the 15-code verdict engine in `skill-completion.ts`, residue triage, `recheck-completion.ts`, `exit-refusal.ts`, `pretool-handback.ts`, `absent-child-proof.ts`, `agent-ledger.ts` and `transcript-position.ts` go. `log-facts.ts` `parseLogFacts` stays as a library for `unit-outcomes.ts` and `writeLogFacts` for `verify-network.ts` (C1, C); a script that reads a log fact validates it itself. A HALT is reported, never auto-closed (D). `validate-state-transition.ts` and `state-machine.json` go with the three texts that name the file (`orchestrator.md`, `AREA.md`, `docs/troubleshooting.md`) (B8). Hook-state keys written and never read go. B's capped worker-exit check is not kept (C5: today it checks only `outputs.log_path`, exits 0 with a block decision, and a HALT writes no deliverables).
3. Tests: each deleting leaf judges its part's tests case by case under lean-tests cut-rule 1a; a kept replay keeps its recorded input and asserts boundary outcomes (allow or deny with code, tuple, files written, record line). `check-unit-outcome-proof.test.ts`: the 5 transcripts go with the tier check; its independent cases (changed capture PNG rebinds the manifest hash and prior review; a case whose expected result contradicts its recording is refused) stay unless a named live test catches the same failure (D). The 470 PNGs stay: `unit-outcome-spine.test.ts`, `photo-carry.test.ts` and `rendered-review-case-labels.test.ts` read them outside walk control (C10); the fixtures 3a hold for them passes back to lean-tests with those readers named (pending step).
