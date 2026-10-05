# Review A — substrate-verify-route (check.review, initial)

Base: `debdc6494c03d745c040ae63c22228400b524bb5` · Reviewed head: `df066a86c` (two commits: `f5a1abd0b` test-verify surface + `df066a86c` blueprint/docs). Debate off (`debate: no`); no positions/rebuttals to read.

## Diff judged

- `test-verify/SKILL.md`: `routes.substrate-coverage` added; `libraries.required` (2 shared libs); `context_loading` conditional covering all 15 `verify/*` tokens; table row. Matches D1/D2.
- `subroutines/verify/substrate-coverage.md` (new): checks A–G match locked X1 — July five checks (slot coverage, provenance, measured-data integrity, labeling discipline, fork-seed consumption) plus `source-choice.json`/`## Capabilities` carry (F) and six `diffusion_*` fields (G). Census stated, no exact-word mechanism, `diffusion-curve.md` explicitly out of scope. `inputs` mirrors `component-coverage.md`; `outputs: repairs` mirrors siblings.
- `inject-context.test.ts`: new case exercises blueprint-phase resolution (state `strategy/journey-strategy-audit`, handoff phase `r0-substrate-verify`, no route override) and asserts subroutine + both `## Library:` sections + no `verify/render-coverage` leak. Section-title assertions only, per design's no-exact-word rule.
- `context-loading-coverage.md`: regenerated; test-verify now `conditional` (2 libs, 15 targets).
- `journey-strategy-audit.md`: `route: substrate-coverage` on phase entry; :188 and :378 rewritten — registered route named, execution-time intent claim removed.
- `test-audit-journey-strategy/SKILL.md:262`: rewritten; checklist truth preserved (skill carries no verifier subroutines), stale untouched claim gone.

## Verification evidence (run on lane)

- `bun test ./.claude/hooks/tests/inject-context.test.ts` — 26 pass, 0 fail; new case green after both commits.
- `bun .claude/hooks/tests/scan-context-loading.ts` — exit 0, `PASS: 96 skills classified`.
- `bun run hooks:parity && bun run contracts:verify` — parity 17/17; `contracts: ok` (pre-existing backlink warnings unrelated).
- `bun run hooks:selftest` — 2045 pass, 0 fail (94.6s).
- `gate-repairs.ts` `ROUTE_KINDS` checked: `r0-substrate-verify` is not a repairs gate, so the repairs epilogue does not apply to this route; `outputs: repairs` declaration matches siblings and is inert here — consistent, not a defect.
- `context_loading` behavior check: other routes previously injected no libraries (no `libraries.required`); now they inject `always:[] + token:[]` — same empty set. No behavior change for existing routes.

## Doc/behavior page check

Opened `journey-strategy-audit.md` around the changed lines: both rewrites describe the delivered behavior (registered route, subroutine name). No other doc page claims execution-time intent resolution for `substrate-coverage` (grep confirms only sanctioned :310 promotion line remains). No AREA.md files in diff.

## Findings

### Nits

- N1 — `.claude/skills/test-verify/subroutines/verify/substrate-coverage.md` final line: `coverage_basis: scope=census; surface=<slots, quoted claims, figures, fork seeds, source-choice, Capabilities, diffusion fields across substrate + five upstream parts>; renditions=substrate.md`. The `surface=` value is written as an angle-bracket placeholder (echoing the template's `<what was searched>`) rather than the flat enumeration siblings use (e.g. `report-coverage`: `surface=report sections 3, 4, 11, 15`). Consequence today: a verifier model may emit the literal `<...>` form into the log, which reads as an unfilled template. Deferred as a Nit: the `coverage_basis` contract requires a non-empty declared line and this satisfies it; the enumeration content is present and correct; no check or consumer parses the brackets. Would promote to a Fix if a consumer/gate ever parses `surface=` tokens or if review convention requires flat form.

No operator actions. No missing-test Fix: done-criterion 3 has a real boundary test (injector CLI), and criteria 1/4 are structural config/doc verified by `hooks:verify-libraries` + grep, matching the plan's proof table.

## Verdict

`nits` — all four done-criteria proven on the lane; the only finding is a cosmetic template-placeholder in one documentation line.

## Re-check after check.fix — 2026-10-05

Prior reviewed head `df066a86c` is unchanged; the repair was environmental (`bun install` in the worktree), producing zero new diff to inspect. The failing merge check `bun run framework:verify` was rerun on the lane to terminal green: `framework:verify:core` Done in 1819.14s, zero `Exited with code` failures (log `/tmp/akrogon-1000/substrate-verify-rou-5f62d8adb2c9/leaf-framework-verify2.log`); the same command completed green on a detached `debdc6494` base checkout (`base-framework-verify.log`, core 1766.37s). One load-flake in the first leaf run (`join prep … UNCHANGED_OUTPUT_FAILED`, cf-workers-deploy, EPIPE under parallel verify runs) passed on isolated rerun (`leaf-cf-workers-deploy-rerun.log`, 346/0) and on the full rerun. N1 stands unchanged; no new findings. Verdict remains `nits`.
