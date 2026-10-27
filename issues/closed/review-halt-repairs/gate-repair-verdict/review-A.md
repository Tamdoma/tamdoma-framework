# Review A: gate-repair-verdict

check.review, 2026-10-25. Base `472a63edb`, reviewed head `ec7ada8a1` (commits `9cfda9628` tests + `ec7ada8a1` product). Verdict: **ready**.

## Diff vs plan

Matches D1/D2 exactly:

- `rendered-variant-review.md` Step 8 and `composition-slot-audit.md` Step 3 now write `VALIDATION_FAIL: anti-ai-design-smell` (no `HALT:`) on a completed review with findings, with a fail-verdict note naming done status, complete coverage and the repairs lane; both `## HALT Conditions` lists drop the line and list `VALIDATION_FAIL` beside `VALIDATION_OK`. Kept HALTs intact: `MISSING_INPUT`, `VALIDATION_BLOCKED` (incl. `BROWSER_UNAVAILABLE`), `VARIANTS_CONVERGED`, `SITE_MEDIA_DERIVATIVE_MISSING`.
- `SKILL.md` Process step 9 and the shared HALT Conditions entry scoped `(default route only)`; `whole-skill-default.md` untouched.
- Repo-wide sweep confirms `HALT: VALIDATION_FAIL` remains only in `whole-skill-default.md`, the default-scoped SKILL.md line, and the new test's `REMOVED` constant (plus pre-existing fixtures/recordings outside scope).

D3 reader inventory re-verified live: `batch-lane.ts repair` reads `HALT:`/`status: failed`/log-facts; the new shape clears all three. `skill-completion.ts` matches HALT on worker terminal evidence only; a `VALIDATION_FAIL` body line does not match. `advance-phase.ts` binds `repairs.json` only; `checkedProgression` returns `repairs` for `repairs_with` phases. `parallel.md` never names `VALIDATION_FAIL` — no doc stale. Recordings/fixtures carrying the old line are not replayed through any HALT-refusing reader (media-intake-spine reads findings/repairs JSON, motion-probe reads verdict.json, variant-count-proofs reads evidence.json); leaving them verbatim is correct provenance, not a stale pointer.

## Criteria

- C1, C2, C5: `.claude/hooks/tests/gate-repair-verdict.test.ts` exercises the real `completeDispatchResult` boundary and real `gate-repairs.ts emit` + `batch-lane.ts repair` CLIs per route; kept-HALT refusals covered at both boundaries, including a `HALT: VARIANTS_CONVERGED` log → `GATE_LOG_HALTED`. Green on head: `check gate-repair-verdict: 0` (13 pass).
- C3: `check gate-repair-verdict-c3: 0` (101 pass, posttool-progression + phase-advance-decisions cover no-auto-advance, non-empty refusal, `repairs: []` close).
- C4: text pins, red-first at plan time, green on head.
- `akrogon verify` on `ec7ada8a1`: `verify cheap: 0`, `verify leaf ec7ada8a12ea022303881b3eb67cb97dc54ba063: green` (log `implementation/check-cheap-1792918703075-67770.log`).

## Docs and AREA.md

No `AREA.md` in the diff. Doc-behavior check: the only pages describing this gate's outcome lines are the three edited files; `parallel.md`'s `GATE_LOG_HALTED` text and `test-verify`'s Repairs epilogue describe behavior that did not change. No documented behavior outside the diff changed.

## Findings

No Fix, no Nit.

- Unmappable-finding fail runs now log `VALIDATION_FAIL` without writing `repairs.json`; `batch-lane repair` refuses on the missing bound receipt and `advance-phase` refuses the close — same blocked outcome, recorded in plan D3. By design.
- Old gate logs with `HALT: VALIDATION_FAIL` still refuse `GATE_LOG_HALTED` — accepted cost (D6).
- Test-Change trailer on `ec7ada8a1` correctly cites the pin correction (the planned fail-verdict prose is the real source the broad match contradicted).
- Model compliance with the new text is explicitly unproven per the design; all criteria judged at deterministic consumers. Stated in report.
