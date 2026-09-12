# Review B: handoff-contract-slim

Base: `a0a87fb8f3b5ea84efe91636503cd30ae62b98de` (main). Reviewed head: `2231240f`. Diff: 83 files, +1459/−1895.

## Verification evidence

- `bun run hooks:selftest` → exit 0 (B ran post-implementation)
- `bun run hooks:parity` → 34/34
- `bun run contracts:verify` → ok
- Read the full diff of: `validate-handoff-schema.ts`, `subroutine-registry.ts`, `handoff-route.ts`, `skill-registry.ts`, `phase-actor.ts`, `extension-registry.ts`, `shared-promotion.ts`, all touched enforcement rules, `pretool-skill/agent/bash-astro-init`, `declared-output-window`, `deliverable-verification`, `handoff-resolver`, `posttool-*`, `scan-skill-shape`, `blueprint.schema.yaml`, `handoff-schema.md`, `validate-handoff.ts`, lens schema + fixtures, `test-blueprint-output-declarations.ts`, `test-input-manifest-vocabulary.ts`, `test-handoff-schema-subroutine-contracts.ts` (coverage scan).
- Confirmed: envelope rejection errors, name-first phase binding, `phase-route-unknown`, equals-or-inside parity (`outputPathSatisfiesDeclaredPath` directory branch covers equality + containment), `deliverable_dir` forward-path provenance, `exitBlock(formatResult)` ×3, preflight script, `warnUnknownSubroutine`/`run_path`/`deliverable_path` reads deleted, `handoff_output_mode` gone, `getCanonicalSubroutines` fully removed (zero references).

## Findings

### F1 — Fix: undeclared `outputs_written` deletions in backlink-portfolio phases

`test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md` and `whole-skill-analysis.md` lost their `outputs_written` declarations (`seo/<site-slug>/backlink-pulls/<run_id>/` + `manifest.json`; `findings.json` + `report-team.md` + `report-client.md`). Sibling subroutines (`competitor-benchmark`, `diff-vs-prior-run`, `disavow-tail-build`, `whole-skill-review`) keep `seo/...` declarations, so the path shape is legal and the deletions were not forced — the parity test derives `deliverable_dir` from the first declared candidate and would have covered all of them. This silently removes declared-output coverage (provenance excuse + parity candidates) for two phases, is absent from report-3's changed-files list, and is inconsistent with the `AUTHORIZED_SKIPS` mechanism the same worker used for `backlink-promote`. Restore the declarations (or correct the paths if stale) — do not delete contract surface to make a test pass.

### F2 — Fix: `pretool-skill` mkdirs unvalidated paths before enforcement

`pretool-skill.ts` runs `fs.mkdirSync(resolveRepoPathField(target), {recursive:true})` on `outputs.deliverable_dir` and `dirname(log_path)` before `runEnforcement`. `resolveRepoPathField` does not clamp `..` traversal, so a handoff carrying `deliverable_dir: "../../outside"` creates a directory outside the repo before the validator's path-security check can block it — a filesystem mutation on unvalidated input, new in this diff. Guard: skip mkdir when the resolved path escapes the repo root (or create after enforcement passes; the validator no longer requires pre-existence).

### F3 — Fix: `extension.schema.yaml` still documents `subroutines:` for phases and contributions

`extension-registry.ts coercePhase` now parses `route` and drops `subroutines`, but `.claude/schemas/extension.schema.yaml` still declares `subroutines` (phase field + `contributions[].subroutines`). An extension author following the schema writes a field the registry silently ignores. Swap to `route` like `blueprint.schema.yaml`.

### N1 — Nit: doubled colon in `phase-route-unknown` message

`route ${route} is not declared in ${skill.name} routes: (declared: ...)` — cosmetic.

### N2 — Nit: stale `KNOWN_MANIFEST_DEFECTS` entries

`test-input-manifest-vocabulary.ts` still lists `test-audit-backlink-portfolio/phases/whole-skill-setup` and `whole-skill-analysis` after their manifest types were fixed in this diff.

### N3 — Nit: unrecorded incidental fixes

The `string[]`→`array`/`Record<>`→`object` type corrections in the two backlink files are legitimate but unrelated to this leaf and unrecorded in report-3.

## Verdict

`fix` — F1, F2, F3 are concrete defects introduced by this diff.
