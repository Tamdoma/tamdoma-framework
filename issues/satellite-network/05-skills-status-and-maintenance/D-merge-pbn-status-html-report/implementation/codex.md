# Position

The implementation phase should not proceed from the current `implementation/plan.md` as written, because it is still a placeholder. The inherited `planning/plan.md` is substantive and framework-aligned; the implementation execution brief needs to be rewritten from that synthesized planning contract before the issue can become execution-ready.

My implementation position is: implement the synthesized planning path, but make the execution plan more precise about where code lives and what gets generated. `meta-create-skill` should generate the skill shell, `SKILL.md`, quickref stub, and 12 markdown subroutine procedure files. Runtime TypeScript should then be direct-authored under `.claude/skills/cast-pbn-status-report/scripts/` and invoked by the generated subroutine procedures, matching existing patterns such as `dev-cf-pages-deploy` and `test-audit-pbn-network`. Do not describe this as writing "TypeScript bodies" directly into `subroutines/*/*.md`.

The inherited planning decision to remove `prep/bootstrap-operator-ds` from Leaf 13 is correct. The skill-shape contract says subroutines are leaf executors and must not spawn `Task` or `Agent` against another skill. Leaf 13 should preflight the operator DS files and halt with `OPERATOR_DS_MISSING`; Leaf 17 owns sequencing Leaf 14 bootstrap before Leaf 13.

The inherited framework corrections should remain binding for implementation: 12 subroutines, `disable-model-invocation: true`, `context: fork`, no `Task` in `allowed-tools`, no client-side JavaScript, no network-config additions, canonical output at `seo/satellite-network/<network_id>/STATUS.html`, parser-backed post-render validation, and schemas bound to the foundation ledger/config contracts.

# Recommended Direction

Rewrite `implementation/plan.md` before execution. The implementation contract should be ordered like this:

1. Resolve the remaining workspace value (`seo` is the likely fit, but the implementation plan should record the final choice).
2. Use the normal framework invoke path for `meta-create-skill`: skill manifest, handoff resolver draft, verified handoff, Task invocation, generated artifact verification.
3. Generate `.claude/skills/cast-pbn-status-report/` with the 12-subroutine partition tree from planning.
4. Run `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` immediately after generation to catch scaffold issues before enrichment.
5. Direct-author contract files first: `data/network-state.schema.json`, `data/icons.json`, `data/risk-register-defaults.json`.
6. Direct-author runtime scripts under `scripts/`, using small modules for schema validation, state gathering, escaping, DS token conversion, render fragments, assembly/content hash, atomic write, and post-render validation.
7. Update generated subroutine markdown files to point at the relevant runtime script entrypoints and preserve the leaf-executor shape.
8. Build the fixture harness under `test/`, with the acceptance cases from planning, including frozen time, partial render, forbidden HTML surfaces, XSS probes, content-hash no-op, and state-vocabulary coverage.
9. Fill `kit/quickref.md` with operator-facing invocation, refresh semantics, troubleshooting, partial-render meaning, and visual smoke-test procedure.
10. Re-run framework verification plus the skill fixture harness.

I would also split runtime entrypoints cleanly:

- `scripts/run-per-network.ts` owns the full pipeline and write path.
- `scripts/run-dry-run.ts` renders and returns the HTML without writing.
- `scripts/preflight.ts` validates required network and DS inputs.
- `scripts/post-render.ts` parses and validates final HTML.
- Shared libraries live under `scripts/lib/` so renderers and tests use the same escaping, schema, state, hashing, and atomic-write logic.

# Risks

1. **Execution plan is currently non-executable.** The active implementation brief is still "Pending." If synthesis treats that as good enough, implementation will depend on scattered planning prose rather than one execution-grade contract.

2. **Subroutine/code ownership can drift.** The planning brief says to direct-author subroutine TypeScript bodies, but the framework shape is markdown subroutine procedures plus `scripts/*.ts` runtime code. Mixing those concepts risks scaffold churn and scanner failures.

3. **Workspace value is unresolved.** The planning synthesis explicitly rejects `development` and leaves `seo` versus another functional bucket open. Implementation should not generate a skill with a guessed workspace without recording the decision.

4. **Partial-render behavior is complex.** It touches gathering, per-site render boundaries, banner/header/risk output, post-render validation, and tests. It should be implemented as a first-class typed state in the normalized model, not as ad hoc catch blocks inside HTML string functions.

5. **Content-hash no-op can hide write bugs if tested only through mtime.** Tests should assert returned status, preserved file content, preserved mtime where supported, and a changed-input second run that does write.

6. **Schema versioning can become decorative.** `_state_model_version`, `_rules_version`, and DS token compatibility must be validated in code and covered by fixture tests that prove drift halts.

7. **HTML safety needs parser-backed enforcement.** String checks are not enough for forbidden elements, event attributes, `javascript:` URLs, or external resources. The implementation should use `parse5` or `node-html-parser`, both already present in `package.json`.

8. **Windows atomic-write behavior needs a real error path.** The `EBUSY` retry loop and `STATUS_HTML_LOCKED` halt should be in one atomic-write helper, with tests or a focused unit harness where practical.

# Simpler Alternative

The minimum execution-safe alternative is to stop after rewriting `implementation/plan.md` into a real execution contract and leave implementation for the next step. That would be preferable to executing from the current placeholder.

For the actual implementation, the simpler safe shape is one runtime pipeline script with shared helper modules, rather than one independent script per subroutine. The subroutine markdown files can remain thin procedural wrappers. This keeps the renderer DRY and avoids 12 slightly different implementations of input loading, escaping, logging, and halt formatting.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the synthesized `planning/plan.md` before marking this issue execution-ready.
- [ ] Record final workspace decision before composing the `meta-create-skill` handoff.
- [ ] Use the canonical invoke path: manifest load, handoff resolver draft, verified handoff, Task invocation, log read, artifact verification.
- [ ] Generate exactly 12 subroutines: `phases/per-network`, `phases/dry-run`, `prep/gather-network-state`, five `mapping/*`, two `finalize/*`, and two `validation/*`.
- [ ] Confirm generated `SKILL.md` has `_schema_version: "3.0.0"`, `context: fork`, `disable-model-invocation: true`, no `Task`/`Agent` in `allowed-tools`, and a proper subroutine catalog.
- [ ] Direct-author schema/data files before runtime code: `network-state.schema.json`, `icons.json`, `risk-register-defaults.json`.
- [ ] Put TypeScript runtime implementation under `scripts/` / `scripts/lib/`, not inside subroutine markdown files.
- [ ] Bind state vocabulary to `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` and config vocabulary to `pbn-network-config.schema.json`.
- [ ] Validate network config and ledger with Ajv plus `ajv-formats`.
- [ ] Implement no-JS HTML rendering and enforce no `<script>` in post-render validation.
- [ ] Implement content-hash short-circuit with frozen-time fixture coverage.
- [ ] Implement partial-render card state as typed data with banner/header/risk-register visibility.
- [ ] Implement parser-backed post-render checks for section ids, size, forbidden tags, forbidden attributes, forbidden URLs, and external resources.
- [ ] Implement fixture tests for state vocabulary, XSS probes, malformed per-site artifact partial render, malformed ledger halt, DS missing halt, DS token-version drift, content-hash no-op, concurrent writes, dry-run, and 50-site size.
- [ ] Fill `kit/quickref.md` after runtime behavior is locked.
- [ ] Run the skill fixture harness, `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`.

## Rebuttal Addendum

Claude's independent implementation position is mostly compatible with Codex's. It also reflects an important state change since my initial pass: `implementation/plan.md` is no longer a placeholder. The "rewrite the execution brief before execution" blocker from my independent position is now satisfied in substance. The remaining synthesis work is to refine the populated plan, not to build an implementation plan from scratch.

I agree with Claude on the main implementation direction:

- The 8-phase execution order is right: preflight, coordination, schemas/reference data, meta-create-skill scaffolding, scripts, subroutine procedure docs, fixture harness, quickref, final verification.
- The code placement is right: generated markdown subroutine procedures stay procedural, while runtime TypeScript lives under `scripts/` and shared helpers live in a central helper module.
- The diff envelope is right: one new skill folder plus a single `package.json` test script, no new dependencies, no framework infrastructure edits, and no edits to existing skills.
- The immediate `skills:scan --json` after meta-create-skill returns is a good addition. It catches template/scaffold shape problems before enrichment muddies the water.
- `post-render.ts` should be developed early against fixture HTML. That reduces the risk of discovering parser-vs-renderer incompatibilities only after every renderer is written.
- Context-specific escaping is necessary. `escapeHtml` alone is not enough for hrefs, ids, and comment metadata. `safeHref`, `escapeForIdAttribute`, and `escapeForHtmlComment` should be added to the shared helper surface.
- Renaming `_content_hash` to `_renderer_content_hash` is a good low-cost namespace improvement.
- Treating `partial_render_active` as render-time-only rather than a normal static rule is cleaner.
- The per-site partial-render boundary should catch only known data-malformity errors; unrecognized implementation errors should propagate. This is a very important correction.
- `ds_root_override` must be test-only and should halt if supplied outside the fixture harness.

I would narrow a few of Claude's additions for execution discipline.

First, the comment-injection example should not imply `site_id` itself is operator-controlled after validation. The ledger schema constrains `site_id` to `site-[1-9][0-9]*`, and preflight validates the ledger before render state is normalized. Still, `escapeForHtmlComment` belongs in the helper layer because other metadata values may become less constrained over time. Keep the helper and a focused fixture, but describe it as defense-in-depth around comment metadata, not as a currently reachable `site_id` exploit.

Second, `safeHref` should be stricter than Claude's proposed allowlist. For this report, generated anchors should be same-document fragments, and live URLs should be `http:` or `https:` only. I do not see a v1 need for `mailto:` in a status report. If an unsafe URL is found, render it as escaped text and record a non-fatal site-level warning in the normalized state or partial-render evidence, depending on which artifact supplied it.

Third, be careful with "all upstream leaves must acknowledge risk registration" as a Done Means gate. The implementation can file the coordination asks and seed the v1 risk rules it knows today. Blocking Leaf 13 completion on every upstream leaf acknowledging future risk-rule ownership turns this skill into a series governance checkpoint. The plan already has the better wording in places: filed and awaiting acknowledgment at leaf implementation time is acceptable unless a missing acknowledgment blocks a concrete rendered risk in v1.

Fourth, fixture count should stay purposeful. Claude's additional `FORBIDDEN_COMMENT_INJECTION` and `UNRECOGNIZED_EXCEPTION_PROPAGATES` fixtures are worth adding. I would not further split fixtures beyond what gives distinct halt-code or behavior coverage. The acceptance harness should be rich, but it should not become a second test framework.

Fifth, schema-to-TypeScript drift should be addressed in the implementation plan, but generated types are optional. If an existing local generator can produce types cheaply without new dependencies or framework edits, use it. Otherwise, keep the schema as the source of truth, manually mirror the minimal TypeScript interfaces in `render-core.ts`, and add a fixture that validates assembled state against `network-state.schema.json` before any renderer consumes it.

For synthesis, I would merge Claude's enrichments into the populated implementation brief with these small adjustments: keep all context-specific escaping helpers, early post-render development, immediate scanner pass, render-time-only partial-render risk, strict known-error boundary, and test-only DS override; narrow href schemes to fragments plus HTTP(S); treat broad risk-rule coordination as filed/awaiting rather than a universal blocker; and record that Codex's earlier placeholder-plan objection is resolved by the current `implementation/plan.md`.

## Addendum Log

- 2026-05-09: Initial independent implementation position written from `implementation/plan.md`, sibling `planning/plan.md`, framework skill-shape/invoke contracts, package dependencies, foundation schemas, and nearby skill patterns. Did not read `implementation/claude.md`.
- 2026-05-09: Rebuttal addendum written from `implementation/plan.md`, sibling `planning/plan.md`, Codex's independent implementation position, and Claude's independent implementation position only. Did not read or answer Claude's rebuttal addendum.
