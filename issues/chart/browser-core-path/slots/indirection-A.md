# indirection: slot A (2026-10-04)

## Evidence
- D11 (`issues/closed/browser-core-runtime/policy-segments/plan.md:17`) left `node "$ENTRY"` unclassified because the connector's pin-once pattern needed it. framework-link 5a rewrites the connector to `blepsis <op>`, so that reason is gone.
- Every variable-built `node` call in the framework is a browser-core call (`browser-automation.md:107-135`, `.claude/browser-core/SKILL.md:83-97`, `write-network-link-plan/kit/quickref.md:26-34`). All are rewritten or deleted by 5a.
- After 5a, `node "$B"` with B pointing at blepsis.mjs reaches the same tool as the allowed `blepsis` command. The old browser-core copies leave at cutover.
- policy-segments design.md:23 excludes proving arbitrary shell programs. Any script file (`bash run.sh`) bypasses a segment classifier anyway.

## Round
### 1 · Should the hook start blocking `node $VAR` calls it cannot resolve?
- **1a (recommended)** No. Keep them unclassified and document the limit. The bypass reaches only blepsis itself, and a classifier cannot close script-file bypasses.
- **1b** Block any `node` segment whose script path holds `$` or a backtick. Closes the spelling gap, but blocks unrelated tools in consumer projects (`node "$SCRIPT"`), which a browser policy should not do.
- **1c** Resolve simple same-command assignments (`B=…; node "$B"`). More parser for a gap that leads only to blepsis.
