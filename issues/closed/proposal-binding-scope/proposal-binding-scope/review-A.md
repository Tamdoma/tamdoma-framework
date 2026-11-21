# Review A: proposal-binding-scope

- Base: caa15235b46560e62a407855ea92523a443b8b18 (AKROGON_BASE)
- Reviewed head: 90e0e072d77c83fdd838e49d6fb0123d1e827a2f
- Verdict: ready

## Diff against plan

- D1/D2: `readRecordedDilutorFits(networkId, openEntry)` binds only an open entry with a `new_article` idea (link-allocator.ts:197-212); both callers pass `openCycleSite(...)?.site` (network-plan.ts:1189, site-draws.ts:828-831). Matches.
- D3: consumers unchanged; an unbound site has no map entry, read as undefined at both readers. Matches.
- D4: the three comments state the new rule. D5: no writer, schema, `CycleSite` or proposal lifecycle change (diff touches 3 product files only). Matches the design exclusions.

## Scope check (is the rule complete?)

Traced every writer of open-entry ideas: `new_article` ideas come only from drip apply (run-drip-cadence.ts builds them from `entry.new_articles`). `republishSite` writes `ideas: []` (republish.ts), the swap writer appends `dilutor_refresh` only (dilutor-opener.ts:985 via `ideasFor`), `record-fixture-weave.ts:616-622` writes `ideas: []`. So every non-drip entry is unbound and every drip entry that can carry a recorded fit stays bound. No gap.

## Tests vs criteria

- C1: real `runPlan`, `preview: true` and direct `previewSiteDraws` over republish (`add`), swap (`recordSwapIdeas`, `add`) and drip entries; asserts the recorded fit lands. Red on main and red under skip-all (plan.md logs).
- C2: closed drip cycle, proposal kept, republish `new` cycle; preview and direct. Red on main.
- C3: edited bound entry refuses naming site-3 on both paths; deliberate break red (plan.md log).
- Proof ran on the reviewed head: `check-pbs-criteria-1795108945107-2547204.log` (3 pass), whole file 14 pass, caller suites 142 pass, `akrogon verify` green on 90e0e072d. No proof predates a later change to the test or its inputs.

## Docs

No documented behavior changed: no doc states the planner binding (grep for `suggestions_sha256` in `.claude/**/*.md` finds none); the `PROPOSAL_BINDING_MISMATCH` doc lines describe the engine's `input_binding` check, unchanged.

## Nits

- N1. Criterion 3's deliberate break turned the direct `previewSiteDraws` assertion red first, so the `runPlan --preview` half was not shown red on its own. Deferred: both paths call the one reader, so no caller can drop the check alone. Would promote if a caller gained its own binding logic.

## Fixes

None.
