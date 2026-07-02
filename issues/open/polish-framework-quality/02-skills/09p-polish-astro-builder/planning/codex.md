# Position

Codex recommends a preservation-first polish plan for `dev-build-astro`: treat the leaf as a gate-contract stabilization job, not a general cleanup pass. The live skill is the framework's production Astro builder, and its `SKILL.md` advertises component-first architecture, route-scoped data, Svelte-only islands, blocking checkpoint gates, and post-execution architecture verification as core behavior `.claude/skills/dev-build-astro/SKILL.md`.

The planning brief is directionally right, but the implementation plan should correct two live-contract details before execution: the gate registry currently contains 11 blocking gates, not ten, and `verify-astro-architecture.js` is indexed as checks 1-25 with both `checkInlineUrlSynthesis` and `checkHeadSlotCarrier` exported `.claude/skills/dev-build-astro/verification-gates.json`; `.claude/docs/reference-index.md`; `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`. Those are not optional details because the quality protocol freezes machine-matched gate names, HALT codes, schema keys, file paths, and public verifier surfaces during polish `.claude/docs/quality-standards.md`.

The safest planning decision is to split behavior by existing verifier obligations. `verify-composition-coverage.js` should be decomposed around its real clusters: required section fields, canonical dataSource validation, image-prop predicates, N:1 `content_source` derived-key handling, TypeScript composition extraction, and report/CLI orchestration `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`. `verify-astro-architecture.js` should be decomposed around page/component architecture checks, markdown/rendering checks, CSS/font/motion/layout checks, route-source checks, the head-slot carrier, and CLI/report assembly while preserving both exported helpers from the current entrypoint `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`.

I would not treat JS-to-TS conversion as a blanket requirement for this leaf. It is authorized by the brief, but live `package.json` and `verification-gates.json` invoke `.js` scripts directly through Node and the frozen gate paths point at those `.js` entrypoints `package.json`; `.claude/skills/dev-build-astro/verification-gates.json`. If the execution plan keeps registry paths frozen, the conservative shape is: keep the CLI entrypoints as `.js`, extract same-scope CommonJS modules first, and only convert helper code to TypeScript where the runner path and test scripts are explicitly updated with parity proof.

# Recommended Direction

Use a three-lane plan.

Lane 1: Build the frozen-token and runner map before touching files. Inventory all gate ids, HALT strings, script paths, package `test:*` runners, verifier exports, kit contract sentences, and fixture corpora. This includes the 11 gate ids in `verification-gates.json`, the package runners for canonical data sources, section required fields, analytics-id, schema conformance, sitemap, nonindexable archetypes, image-prop wiring, and N:1 content source, plus the live exported helper names from the architecture verifier `.claude/skills/dev-build-astro/verification-gates.json`; `package.json`; `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`.

Lane 2: Decompose only inside `.claude/skills/dev-build-astro/`. Keep the existing verifier entrypoints as the compatibility shell, move clusters into sibling modules under `scripts/` or a `scripts/lib/` folder, and keep every external import/export path stable unless every importer is inside this leaf and updated in the same change `.claude/docs/quality-standards.md`. For `verify-composition-coverage.js`, the highest-value split is the N:1/custom-source and image-prop logic because those are contract-heavy and have dedicated fixture runners `.claude/skills/dev-build-astro/kit/contracts.md`; `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`; `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md`. For `verify-astro-architecture.js`, split the exported route/head-slot checks last so the public module surface stays obvious `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`.

Lane 3: Polish prose only where it reduces ambiguity without moving contract ownership. `SKILL.md`, phase subroutines, and contract-adjacent libraries should be edited to Part II quality, but the plan should freeze the N:1 Section C wording, `IMAGE_PROP_*` ownership text, `SECTION_FIELD_EMPTY` wording, gate ids, and HALT tokens because scripts and fixtures consume those strings `.claude/skills/dev-build-astro/kit/contracts.md`; `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`; `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md`; `.claude/docs/quality-standards.md`.

# Risks

The largest risk is accidental verifier behavior drift. The two biggest scripts are also the scripts with the densest contract surface, so a cosmetically tidy split can still change traversal order, warning/violation classification, duplicate handling, or CLI exit behavior if extraction is not staged behind fixture runs `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`; `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`.

The second risk is TS conversion churn. A direct rename of registered `.js` gates to `.ts` would collide with the frozen `verification-gates.json` paths and Node-based package scripts unless the plan explicitly changes those runner contracts and proves parity `package.json`; `.claude/skills/dev-build-astro/verification-gates.json`.

The third risk is prose over-normalization. Some awkward sentences are load-bearing because they are copied across kit contracts, phase prose, and verifier expectations. The execution plan should let the frozen-token map decide what can be rewritten, not the other way around `.claude/skills/dev-build-astro/kit/contracts.md`; `.claude/docs/quality-standards.md`.

# Simpler Alternative

If the synthesis wants the lowest-risk execution path, skip TS conversion and perform an in-place CommonJS decomposition of only the two oversized verifier entrypoints, followed by Part II prose polish and frozen-token scans. That still satisfies the leaf's quality objective while avoiding gate-runner migration as a second simultaneous problem `package.json`; `.claude/skills/dev-build-astro/verification-gates.json`.

# Checklist

- [ ] Correct the implementation brief's live-contract vocabulary to 11 registered blocking gates and architecture checks 1-25 with both exported helpers.
- [ ] Inventory gate ids, script paths, HALT strings, exported helper names, package runners, and fixture corpora before edits.
- [ ] Baseline the dev-build-astro runner family named in `package.json`, plus `bun run framework:verify` if the implementation touches framework-wide scan surfaces.
- [ ] Split `verify-composition-coverage.js` into same-scope modules for required fields, canonical dataSource, image-prop validation, N:1 derived keys, TS composition parsing, and CLI/report assembly.
- [ ] Split `verify-astro-architecture.js` into same-scope modules for file/page checks, content/rendering checks, CSS/font/motion/layout checks, route synthesis, head-slot carrier, and CLI/report assembly.
- [ ] Keep `.js` CLI entrypoints and registered gate paths stable unless the synthesis explicitly approves runner migration.
- [ ] Preserve `checkInlineUrlSynthesis` and `checkHeadSlotCarrier` exports from the architecture verifier entrypoint.
- [ ] Polish `SKILL.md`, phase subroutines, and kit prose against Part II without rewriting frozen contract strings.
- [ ] Run the dedicated fixture/self-test scripts after each cluster move rather than waiting for the full leaf to finish.
- [ ] End with frozen-token diff review, package runner pass, gate registry path check, and parity notes for every changed file.

## Rebuttal Addendum

Claude's position materially improves the planning surface and should be folded into synthesis. In particular, I agree with adding three details that my independent pass underweighted: the frozen map needs separate strength levels for gate ids, assertion-matched output fragments, and fixture files that carry expected text; `walkFiles` and component-map loading duplication are real within-leaf debt; and the `whole-skill-default.md` versus `verification-gates.md` verification prose drift is a behavior question, not a cleanup typo `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`; `.claude/skills/dev-build-astro/test/canonical-data-source-fixtures/`; `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`; `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`.

I would adjust Claude's plan in three places.

First, the shared utility extraction should be staged as an optional second step after the two giant verifier entrypoints have their first safe seams, not as the opening move. Claude is right that `walkFiles` appears in five scripts and component-map loading has multiple paths, but consolidating all of those immediately touches smaller gates that the brief did not name as prime decomposition targets `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`; `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`; `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js`; `.claude/skills/dev-build-astro/scripts/verify-metadata-boundary.js`; `.claude/skills/dev-build-astro/scripts/verify-astro-data-granularity.js`. The synthesis should say: extract a `scripts/lib/` helper only when the first consuming gate has a passing fixture runner, then migrate the remaining consumers one at a time. If Check 16/17/18 component-map tolerance differs, keep thin wrappers over one reader rather than forcing one semantic shape.

Second, I still would not make TS conversion a default for every newly split helper. Claude's narrower "split modules only" version is much safer than a blanket conversion, and I can support it when the `.js` CLI entrypoint remains stable and the package or gate runner does not need a path change `package.json`; `.claude/skills/dev-build-astro/verification-gates.json`. But the implementation plan should phrase TS as allowed per module after parity evidence, not as a required property of the split. That keeps the plan aligned with Part III: restructuring inside the boundary is allowed, but changing runtime behavior through stricter parsing, surfaced errors, or loader changes is not `.claude/docs/quality-standards.md`.

Third, Claude's template-comment warning is correct in spirit but should be stated precisely. The repo already has comments in `pattern-layout-template.astro`, so the issue is not "comments are forbidden"; the issue is that adding or editing comments in emitted templates is output drift unless the implementation proves generated template bytes are unchanged or intentionally equivalent `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`; `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`. Synthesis should preserve the simpler rule: do not touch kit emission templates unless a byte-identity proof is attached.

Where Claude and Codex clearly converge: the implementation brief must correct the live counts to 11 gates and architecture checks 1-25; preserve `checkInlineUrlSynthesis` and `checkHeadSlotCarrier`; decompose `verify-composition-coverage.js` around required fields, canonical dataSource, image-prop, N:1, TS-composition parsing, and CLI/report orchestration; decompose `verify-astro-architecture.js` around architecture check families while preserving check numbers and verdict text; run the package runner family and `hooks:verify` as inner-loop gates; and record silent catch/heuristic parser issues as deferred findings unless the operator explicitly approves behavior changes `.claude/docs/reference-index.md`; `.claude/skills/dev-build-astro/verification-gates.json`; `package.json`; `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`; `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`; `.claude/docs/quality-standards.md`.

## Addendum Log

- Codex independent planning position written from `planning/plan.md` and live codebase grounding only; peer consultant file not read.
- Codex rebuttal addendum written against Claude's independent planning position only; Claude rebuttal section not read.
