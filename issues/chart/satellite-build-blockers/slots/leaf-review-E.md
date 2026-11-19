# Leaf review E: satellite-build-blockers

Checked 2026-11-18 at framework c16a8faeb4. Disagreements only.

## snapshot-page-reuse

No objection. Spot-checked at head: coverage predicate and fallback (`.claude/skills/_shared/scripts/site-draws.ts:698-702`, `:900-904`), the emitted-slug set exists inside the owned file so decision 2 needs no interface change (`site-draws.ts:442-449`, `appendedPages` at `:397-416`), and the named tests hold the properties the design reassigns (`.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts:1671`, `:1687`, `:1727`). No done-criterion names a test file, assertion or count.

## headed-launch-first

One factual error, in brief What 2 and design decision 2: both define an implicit launch as "any command other than `launch` with no running browser". That is false for blepsis 324776f. `quit` resolves through `findRunningBrowser` and returns `{running: false}` without launching (`/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs:863-868`, dispatched at `:3267`), and `stop` runs `stopDaemons` only (`cdp-core.mjs:3422`), both read 2026-11-18. Only commands that need a browser reach the launching `getWsUrl` path.

It matters inside this leaf: done-criterion 2 requires every statement in the connector doc about when blepsis starts a browser to match blepsis behavior, checked against `getWsUrl` and `launchBrowser`. An implementer who writes the binding sentence as written puts a false statement in the doc and fails criterion 2. Fix before handoff: "any command that needs a browser, other than `launch`, starts one headless when none is running". Everything else checked holds (doc lines `:39`, `:90-95`, `:147`, `:162`, `:187-191`, `:223` and the `checkConnectorDocMatchesAdapter` gate at `.claude/hooks/infrastructure/pack-registry.ts:340`, read 2026-11-18).

## probe-html-accept

No objection. Spot-checked at head: the two fetch sites match the design (`probe-source.ts:25`, `audit-core.ts:1143` in the loop from `:1136`), both skills already import from the named lib home, and the only runtime-default wording outside code is the identity test comment the design already owns (`.claude/skills/test-audit-satellite-network/test/dilutor-probe-identity.test.ts:2`, grep 2026-11-18). No done-criterion names a test file, assertion or count.
