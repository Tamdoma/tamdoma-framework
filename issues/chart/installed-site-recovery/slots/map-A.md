# Map A: installed-site-recovery

Written by A (door) before reading any peer map. Head `def6a2465a`.

## Seeds at head

- #661 reproduces. `validate-orchestrator-work.ts` `validateWritePath` honors a declared output window only when `caller.agentId` is a non-empty string; a main-session caller never has one. `dev-build-redirects/SKILL.md` has no `context: fork`, so its own window is never honored inline. The manual `review-and-plan` phase opens no window at all.
- #675 reproduces. `emit-map.ts` `emitRedirects` does `fs.writeFileSync(outputPath, rendered.content)` over the whole file. `build-redirect-inventory.ts` drops every non-200 row (`status !== "200"`), so URLs already redirecting never enter the map.
- #676 reproduces. `dev-build-astro/subroutines/phases/build-verify.md` lists `component_library_path`, `composition_maps_path`, `analytics_config_path`, `schema_recommendations_path` under `inputs.required`; `redirect-continuity/extension.yaml` `redirect-rebuild` reuses scope `build-verify`.
- #677 reproduces. `verification-gates.ts` `resolveGateDistRootUncached` returns `GATE_DIST_ROOT_FOREIGN_BUILD` when `.build-published.json` is missing. Only `setup.md` (new project) copies `pattern-build-origin.cjs` and `pattern-page-map-writer.cjs`. `run-factory-update.ts` refuses consumer paths by design (`reason: "consumer-path"`).
- #678 reproduces. `interaction-checkpoints.md` cites a missing "Full Phase Reset Protocol". `validate-phase-sequence.ts` still reads a `phase_reset` block that nothing writes. `hook-state-checkpoint.ts` refuses undeclared `--at` with `ENTRY_PHASE_NOT_DECLARED` and resets `selected_extension_ids` to `[]`.
- #680 reproduces. `record-residue-acceptance.ts` writes acceptance into hook state only. `posttool/skill-completion.ts` turns any `coverage: residue` log into `LOG_RESIDUE` without reading acceptance; only gate findings check `residueDisposition(...).status === 'accepted'`. So neither the hook nor `recheck-completion.ts` can close the phase.
- #684 reproduces. `shared-promotion.ts` `promoteSharedDeliverableForHandoff` returns an error for any existing shared root whose record is `null`, the same as an unreadable record. A matching record takes the replace branch.

## Root mechanisms

- M1 Phase evidence the site cannot have (#676, #677, composition-coverage `PAGE_MAP_MISSING`). Gates and required inputs assume a site built by the current website blueprints. 5a says the check runs only on evidence the site can have and otherwise names a recovery or records a skip.
- M2 Whole-file writer over a shared consumer file (#675). 5a says the writer owns a marked region and keeps foreign lines.
- M3 Stuck walk with no supported exit (#678, #680, #684). Each state is reachable, and the printed recovery cannot clear it.
- M4 Write authority bound to caller kind, not to the open window (#661). Point defect in the guard plus a manual phase with no owned output.

## Systems pass

- Stocks: consumer sites on older installs (about 40 client folders under `MDConsultingNY/`); five byte-equal kit helpers copied into each site's `website/`; required build-verify inputs; dead protocol text (`phase_reset`).
- Flows: each new gate adds a required input or record (inflow). `framework:update` moves framework paths and refuses consumer paths, so nothing flows into older sites (no outflow).
- Reinforcing loop: new gate, then older sites cannot pass, then the operator verifies by hand outside the walk, then no gate learns it, then the next gate adds another requirement.
- Missing balancing loop: nothing asks "can this site have this evidence" before dispatch, and a stuck state has no tested exit.
- Cut: the dead `phase_reset` reader and its docs; the design-chain inputs as required for a rebuild; copying kit helpers into every site, if the config can load them from the framework path (needs a probe of how consumer builds run).

## Forks, next first

1. F1 What does a gate do when the site cannot have its evidence (#676 #677)? Pick: inputs become optional; a gate whose bound input or record is absent is recorded as skipped with the recovery that would supply it, shown at close and never counted as passed. For the build record, add one recovery command that installs the kit helpers and config hook into an existing project. Rejected: require full artifacts (5b, locked out); fake a record (silent pass). Pitfall: skipped gates hide real failures on full sites. Removed by: skip only when the input path is absent from the project, never when a present input fails.
2. F2 Where does the emitter write (#675)? Pick: a marked region at the top of `_redirects` (first match wins on Cloudflare), foreign lines kept byte-for-byte, and the verifier checks emitted sources do not collide with foreign rules. Rejected: merge foreign lines into the map (rewrites client rules). Pitfall: duplicate source between region and foreign lines. Removed by: refusal naming both lines.
3. F3 One exit per stuck state (#678 #680 #684). Pick: completion reads accepted residue for log obligations (then `recheck-completion` closes); a promotion root with no `promotion.yaml` file is adopted through the existing replace branch, while an unparsable or foreign record still refuses; a rewind command moves the walk back to an earlier phase of the same blueprint and keeps extensions; delete the `phase_reset` reader and the dead doc lines.
4. F4 Who may write declared deliverables in the main session (#661)? Pick: the guard honors an open declared window for any caller; the manual phase writes its plan to an orchestrator-owned path the blueprint names.

## Leaf split (draft)

- gate-evidence-skip (#676 #677): `build-verify.md`, `verification-gates.ts`, a kit install command. Seeds as cases.
- redirect-region (#675): `emit-map.ts`, `emit-map.md`, the continuity verifier.
- walk-exits (#678 #680 #684): could split into three independent leaves; no dependency between them.
- main-window-writes (#661): `validate-orchestrator-work.ts`, `technical-seo-fix.md`.

No blocked-by found. Outside operations: none. Pre-existing key parts: `bun run hooks:verify`, the existing hook test runner, `recheck-completion.ts`.
