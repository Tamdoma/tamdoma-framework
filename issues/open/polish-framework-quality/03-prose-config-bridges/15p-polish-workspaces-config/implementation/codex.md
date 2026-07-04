# Position

The implementation pass should not execute broad polish directly from the planning brief. It should first synthesize `implementation/plan.md` into an execution contract because the current implementation brief is still scaffold text while the lifecycle has advanced to `I-draft`.

My implementation position is to preserve the planning synthesis exactly but make the execution plan more operational: baseline and freeze first, prose edits second, code gates third, full verification last. This leaf touches machine-read workspace and schema surfaces, so the implementation contract needs explicit stop conditions before any edit can look "small enough" by eye.

The planning decision is correct to keep `.claude/docs/**` out of scope. The editable root-context surfaces for this leaf are root `CLAUDE.md`, root `README.md`, `.claude/README.md`, `package.json`, tsconfigs, `.claude/workspaces/**`, `.claude/schemas/**`, `.claude/shared/**`, and the named strays from the planning brief.

Two details need sharper implementation handling:

- Gate C1, the data-led draft-script dedup, should be a single isolated changeset with before/after CLI output capture. The three draft scripts share imports, argument parsing, markdown frontmatter helpers, file helpers, hashing, and browser-core prompt dispatch patterns, while the tests exercise the draft boundaries directly and are not wired into `framework:verify`; therefore the direct test commands must be required in the implementation plan. `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-draft.mjs`; `.claude/workspaces/seo/data-led-pr-campaign/scripts/journalist-pitch-draft.mjs`; `.claude/workspaces/seo/data-led-pr-campaign/scripts/research-article-draft.mjs`; `.claude/workspaces/seo/data-led-pr-campaign/tests/press-release-scripts.test.mjs`; `.claude/workspaces/seo/data-led-pr-campaign/tests/journalist-pitch-scripts.test.mjs`; `.claude/workspaces/seo/data-led-pr-campaign/tests/research-article-scripts.test.mjs`; `package.json`.
- Gate C2, the `phase-input-map.json` lazy cache, is safe to keep as an in-plan gate only if the plan records the static-within-process contract and tests it without changing assertions. The wrapper currently reads `.claude/workspaces/seo/satellite-network/phase-input-map.json` on every phase decision, the map has no writer in the consulted live surfaces, and the named wrapper and satellite blueprint tests cover skip/rerun behavior around input hashes rather than live map mutation. `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`; `.claude/workspaces/seo/satellite-network/phase-input-map.json`; `.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts`; `.claude/workflow/scripts/test-satellite-network-blueprint.ts`.

# Recommended Direction

Rewrite `implementation/plan.md` around four workstreams.

Workstream A should be the freeze pass. Build the path-freeze list from live grep evidence, capture the package script topology, capture blueprint frontmatter phase tables before edits, classify every touched schema as structure-frozen, and record per-schema hash/snapshot verdicts before adding description bytes. The package scripts are load-bearing because `hooks:selftest`, `hooks:verify`, `framework:verify`, and `test:satellite-network-blueprint` are explicitly wired in `package.json`. `package.json`.

Workstream B should handle prose and description polish only. Run it in this order: strays and guides, blueprint body narratives, schema descriptions, `.claude/shared/`, then root files. Blueprint frontmatter must stay byte-stable because the satellite verifier compares the normalized phase array to an order-sensitive expected list and rejects `pbn-init` / `network-init` appearances anywhere in the satellite blueprint body. `.claude/workflow/scripts/test-satellite-network-blueprint.ts`.

Workstream C should isolate the two code gates. Gate C1 extracts only package-local helpers in `data-led-pr-campaign`, runs the three direct package tests, and aborts if CLI outputs are not byte-identical. Gate C2 hoists the phase-input-map read behind a lazy module cache, runs `bun .claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts` and `bun run test:satellite-network-blueprint`, and aborts if either test needs assertion changes.

Workstream D should close with targeted checks followed by `bun run framework:verify`. The implementation plan should name the direct commands, not rely on "full suite" language, because the data-led package tests are not in `framework:verify` while the satellite verifier is. `package.json`; `.claude/workspaces/seo/data-led-pr-campaign/tests/press-release-scripts.test.mjs`; `.claude/workspaces/seo/data-led-pr-campaign/tests/journalist-pitch-scripts.test.mjs`; `.claude/workspaces/seo/data-led-pr-campaign/tests/research-article-scripts.test.mjs`.

# Risks

The main risk is accidental machine-contract drift hidden inside "prose polish." Schema description edits can affect validation messages, blueprint body edits can trip verifier needles, and root script edits can change fail-fast ordering. The implementation plan should therefore treat every changed family as needing a parity note, not just code files.

Gate C1 can accidentally become a refactor instead of polish if it normalizes behavior across three draft scripts whose domain checks differ. The shared helper must cover only identical mechanics; domain-specific validation stays in the original scripts.

Gate C2 changes read timing. I think the planning synthesis made the right call to keep it gated, but the implementation plan must make the static-map contract explicit so reviewers do not mistake it for a purely mechanical hoist.

# Simpler Alternative

If implementation synthesis wants the narrowest safe execution path, drop both code gates from main execution and perform only prose, schema-description, shared-asset, and root-file polish. That would still satisfy the behavior-preserving leaf intent with less risk, but it would leave the largest measured Part I duplication in the data-led scripts as a deferred finding.

I do not recommend the simpler alternative as the default because the planning synthesis already resolved both code items as in-plan gates with objective abort criteria, and the data-led tests give Gate C1 enough direct instrumentation.

# Checklist

- [ ] Replace the scaffolded `implementation/plan.md` with an execution-grade brief before any implementation work starts.
- [ ] Preserve the planning boundary: no `.claude/docs/**` edits in this leaf.
- [ ] Add Workstream A freeze artifacts: path-freeze list, package script topology, blueprint phase-table snapshot, schema structural freeze, per-schema hash/snapshot verdicts.
- [ ] Add Workstream B prose order: strays/guides, blueprint narratives, schema descriptions, `.claude/shared/`, root files last.
- [ ] Add Workstream C Gate C1 with exact files, direct test commands, byte-identical CLI-output requirement, and abort-to-deferred-finding path.
- [ ] Add Workstream C Gate C2 with the static-within-process `phase-input-map.json` contract, exact tests, and abort-to-deferred-finding path.
- [ ] Add Workstream D verification: targeted commands during work, direct data-led tests, `bun run test:satellite-network-blueprint`, `bun .claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts`, and final `bun run framework:verify`.
- [ ] Require parity notes per changed file family and explicit deferred findings for any skipped or aborted gate.

## Rebuttal Addendum

Claude's position is directionally right and should materially improve the implementation synthesis. I agree with the five-step shape: baseline and freeze first, prose second, schema descriptions third, code gates fourth, root/closeout last. I also agree that Gate C1 needs pre-change output capture, not just green tests, because the data-led tests run the draft scripts as subprocesses through `spawnSync` and therefore are the correct behavioral instrument for CLI parity. `.claude/workspaces/seo/data-led-pr-campaign/tests/press-release-scripts.test.mjs`; `.claude/workspaces/seo/data-led-pr-campaign/tests/journalist-pitch-scripts.test.mjs`; `.claude/workspaces/seo/data-led-pr-campaign/tests/research-article-scripts.test.mjs`.

I would adopt Claude's direct command for the data-led tests, `node --test .claude/workspaces/seo/data-led-pr-campaign/tests/`, because those tests are `node:test` files and are not named in `package.json` while `test:satellite-network-blueprint` is wired as a package script. `package.json`; `.claude/workspaces/seo/data-led-pr-campaign/tests/press-release-scripts.test.mjs`.

Two pieces should be narrowed before synthesis:

- The note about measuring the three `*-deliverables.mjs` siblings should stay diagnostic only. Gate C1 was planned around the three draft scripts; expanding the extraction into deliverables scripts during implementation would silently enlarge the gate from a targeted dedup into a broader package refactor. If the implementer notices the same boilerplate there, record it as a deferred finding unless the synthesized implementation plan explicitly names those files as in-scope.
- "Commit per lane" should not become an implementation requirement. Lane-sized verification is useful, but commit cadence belongs to the issue workflow and the operator's working tree, not to this execution plan. The safer contract is attributable verification after each lane and a final diff review, with no mandated intermediate commits.

I would also tune the "working note under the issue root" into a named evidence artifact or into the implementation plan's review/addendum area. The canonical consult files are `plan.md`, `codex.md`, and `claude.md`; an unnamed scratch note risks becoming invisible state. If synthesis wants a durable freeze artifact, name it explicitly and keep it under the issue root, not under `.claude/`.

With those adjustments, Claude's additions should be merged: pre-change CLI captures for C1, a baseline `bun run framework:verify`, immediate satellite verifier runs after both blueprint narrative edits and the C2 wrapper change, and exact abort criteria for both gates. Gate C2 still looks safe as a gated change because the wrapper currently reads `phase-input-map.json` through `loadPhaseInputMap()` and the consulted tests cover input-hash rerun behavior rather than live map mutation. `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`; `.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts`; `.claude/workflow/scripts/test-satellite-network-blueprint.ts`.

## Addendum Log

- Scaffold created at series materialization.
- Codex initial independent implementation position written from the scaffold implementation brief, synthesized planning brief, configured grounding docs, and live codebase surfaces only; peer implementation position was not read.
- Codex rebuttal addendum written against Claude's independent implementation position only; Claude's rebuttal addendum, if present, was not read.
