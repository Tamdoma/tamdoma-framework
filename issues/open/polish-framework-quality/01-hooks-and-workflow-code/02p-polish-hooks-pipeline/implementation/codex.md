# Position

Codex's implementation position is that this phase should first synthesize the scaffolded implementation brief into an execution-grade plan by inheriting the planning decision verbatim where it is already settled, then implement only the six scoped hook folders with byte-for-byte behavior preservation. The current implementation brief is still placeholder text, while the sibling planning brief already contains the concrete order, gates, named candidate work items, and exclusions; implementation planning should not reopen those planning forks.

The execution boundary should stay exactly `.claude/hooks/{validation,pretool,posttool,userprompt,scripts,types}/**`. `.claude/hooks/index.ts` is a registered caller and benchmark entry point for Write/Edit hooks, but it is outside this leaf's edit boundary. `.claude/settings.json`

The hot-path classification from planning is correct for implementation: Write/Edit invoke `bun .claude/hooks/index.ts`, Task/Agent/Skill/Read/Bash use dedicated `pretool/` commands, Task/Agent/Skill/Read use `posttool/` commands, and UserPromptSubmit invokes `userprompt-controls.ts`. `.claude/settings.json`

The implementation plan should treat `types/` and `scripts/` as the rehearsal path before hot hook edits because `types/index.ts` and `types/contracts.ts` are shared contract surfaces, while both scanner scripts expose stable CLI, exit-code, JSON, elapsed-time, and fixture contracts. `.claude/hooks/types/index.ts`; `.claude/hooks/types/contracts.ts`; `.claude/hooks/scripts/scan-skill-shape.ts`; `.claude/hooks/scripts/scan-section-shape-alignment.ts`

The named dedup and performance items should be phrased as required attempts with parity proof, not guaranteed edits. The live code confirms behavior-bearing fallback YAML parsing, duplicated drain helpers, duplicate `escapeRegex` helpers, repeated path accessors, repeated state reads, module-level `loadKnownAgents()`, and regex allocation in `analyzeToolOutput`, but each of those can change observable behavior if merged carelessly. `.claude/hooks/validation/validate-yaml-frontmatter.ts`; `.claude/hooks/validation/validate-state-transition.ts`; `.claude/hooks/posttool/posttool-task.ts`; `.claude/hooks/validation/validate-spec-path.ts`; `.claude/hooks/posttool/posttool-core.ts`

# Recommended Direction

Synthesize the implementation plan around a guardrail-first execution lane:

- Start with contract inventory, frozen-token grep, importer/export mapping, scanner `--json` baseline captures, and process-spawn benchmark baselines.
- Apply low-risk polish to `types/` first, with zero export renames and type-only import hygiene.
- Use `scripts/` next as the parity rehearsal lane, preserving CLI usage strings, exit codes, JSON report keys, human markers, elapsed-time warnings, and fixture expectations.
- Move into hot hooks in order: `pretool/` plus `userprompt/`, then `posttool/`, then `validation/`.
- For each named dedup or performance lever, require a file-level parity note and either merge with evidence or defer with evidence.
- Run `hooks:typecheck` before targeted gates during folder work, then run the full sweep listed by the planning brief. `package.json`

The implementation synthesis should explicitly keep behavior-bearing quality violations out of scope. Fail-open branches, broad catches, fallback parsing, existing halt strings, warning strings, JSON keys, gate names, and CLI outputs are frozen for this leaf even when they conflict with the Operator Layer. `.claude/docs/quality-standards.md`

# Risks

- The largest implementation risk is accidental policy change. Several target files intentionally contain fallback or catch behavior that the quality rules would normally reject, but this issue is a behavior-preserving polish pass. `.claude/docs/quality-standards.md`; `.claude/hooks/validation/validate-state-transition.ts`
- The implementation brief is not yet execution-ready. If synthesis merely copies the placeholder sections forward, implementers will lack the file-order, parity, and defer-with-evidence rules already settled in planning.
- Parser consolidation is risky. `posttool-task.ts` already shares newline normalization with `frontmatter-utils`, but its field extraction is regex-based while `frontmatter-utils` parses YAML as objects, so adoption needs fixture proof before it can be treated as equivalent. `.claude/hooks/posttool/posttool-task.ts`; `.claude/hooks/infrastructure/frontmatter-utils.ts`
- Benchmark claims can become misleading if they do not spawn real hook entry points. The package scripts include broad hook gates, but the planning decision also needs dedicated per-entry-point process-spawn medians. `package.json`; `.claude/settings.json`
- Export churn is a regression risk because hook infrastructure and tests import shared hook types and validators by name. `.claude/hooks/types/index.ts`; `.claude/hooks/types/contracts.ts`

# Simpler Alternative

The simpler alternative is to synthesize an implementation plan that only records inventory, baselines, verification gates, and deferred findings, then postpones all deduplication and performance work to later leaves. That would reduce merge risk, but it would not satisfy the planning decision because the already-grounded duplicate and hot-path items are part of this leaf's acceptance bar.

# Checklist

- [ ] Rewrite `implementation/plan.md` from scaffold to execution contract by inheriting the planning synthesis without reopening settled planning choices.
- [ ] Preserve the six-folder edit boundary and record `.claude/hooks/index.ts` as caller/benchmark-only.
- [ ] Inventory scoped files and fixtures, then record hot, cold, and compile-time classifications.
- [ ] Capture frozen-token, export/import, scanner `--json`, and process-spawn benchmark baselines before edits.
- [ ] Polish `types/` first with no export renames.
- [ ] Polish `scripts/` second, preserving CLI, JSON, exit-code, elapsed-time warning, and fixture contracts.
- [ ] Polish `pretool/` and `userprompt/` before deeper `posttool/` and `validation/` edits.
- [ ] Attempt each named dedup and performance item with parity proof; otherwise defer it with evidence in the issue ledger.
- [ ] Treat `frontmatter-utils` adoption in `readStateContext` as fixture-gated, not assumed safe.
- [ ] Run `hooks:typecheck` before targeted checks while working, then run the full final gate sweep from the planning decision.

## Rebuttal Addendum

Claude's implementation position is directionally strong: it treats the planning brief as settled, adds useful step-0 artifacts, and makes benchmark headroom against the registered timeout ceilings visible instead of relying only on relative medians. The timeout detail is live and implementation-relevant because `.claude/settings.json` gives the registered hook commands 3s, 5s, or 8s ceilings, and timeout regressions can turn into effective fail-open behavior. `.claude/settings.json`

I would adopt Claude's per-file classification correction. The planning synthesis correctly labels folders as hot, cold, or compile-time, but implementation inventory should refine that to file-level registration and importer status because `pretool-grep.ts` and `posttool-git-executor.ts` are explicitly not registered in settings and the runtime-overhead test freezes that absence. `.claude/settings.json`; `.claude/hooks/tests/test-hook-runtime-overhead.ts`

The main correction is checksum scope. Claude is right that the hooks README documents `bun .claude/hooks/scripts/generate-checksums.ts` after hook edits, and the generator writes `.claude/hooks/checksums.json`. But `checksums.json` is outside this leaf's six-folder edit boundary, while the planning decision says `.claude/hooks/{validation,pretool,posttool,userprompt,scripts,types}/**` only. That means checksum regeneration should enter the implementation synthesis as an explicit narrow scope exception to approve, or as a deferred-finding/ledger item if the leaf refuses out-of-bound writes; it should not be smuggled in as an ordinary folder-step edit. `.claude/hooks/README.md`; `.claude/hooks/scripts/generate-checksums.ts`; `.claude/hooks/checksums.json`

The second correction is helper placement. `drainAndExitAllow` belongs in a posttool-local shared home because both current copies live in `posttool-task.ts` and `posttool-skill.ts`. A typed `readToolInputPath`, however, crosses `pretool-read.ts` and `posttool-read.ts`; pre-homing it in `posttool-core.ts` would create a pretool-to-posttool runtime dependency that the plan has not justified. The implementation plan should require the importer map to choose the lowest-coupling home, or defer that dedup with evidence, rather than naming `posttool-core.ts` up front. `.claude/hooks/posttool/posttool-task.ts`; `.claude/hooks/posttool/posttool-skill.ts`; `.claude/hooks/pretool/pretool-read.ts`; `.claude/hooks/posttool/posttool-read.ts`; `.claude/hooks/posttool/posttool-core.ts`

I would also soften "commit-per-file" from a required acceptance condition into implementation discipline. The durable artifact that matters for this consult plan is the parity ledger row per changed file, plus targeted verification and frozen-token checks; exact git commit granularity is workflow mechanics and should not become a new contract unless `implement-issue` chooses to use it. `package.json`; `.claude/docs/quality-standards.md`

Net: synthesize toward a merged implementation plan that keeps Claude's richer execution scaffolding - timeout headroom, issue-work-product benchmark harness, file-to-targeted-test map, file-level hotness, and continuous ledgers - while preserving Codex's boundary rule and defer-with-evidence posture for any dedup whose helper home or checksum update crosses the settled scope.

## Addendum Log

- Scaffold created at series materialization before implementation consultant passes.
- Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live codebase grounding only; peer implementation file was not read (2026-07-01).
- Codex rebuttal addendum written against Claude's independent implementation position, accepting the stronger execution artifacts while flagging checksum scope and cross-folder helper placement as synthesis decisions (2026-07-02).
