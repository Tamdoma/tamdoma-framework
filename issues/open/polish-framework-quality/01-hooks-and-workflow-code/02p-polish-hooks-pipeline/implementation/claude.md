# Position

The planning brief is a settled decision contract: execution order, four named dedup work items, three performance levers, one fixture-gated candidate, the preservation clause, and the benchmark/verification protocols are all decided. The implementation question is purely mechanical: how to execute those decisions so every edit is provably behavior-preserving and every acceptance claim is backed by an artifact produced at the moment the edit happened, not reconstructed at the end.

My position: run the leaf as eight ordered steps with a fixed per-file ritual, commit-per-unit discipline sized to blast radius (per file in `validation/`, per folder elsewhere), and three artifacts maintained continuously from step 0 — the parity ledger, the benchmark table, and the deferred-findings ledger. Performance levers execute inside their owning folder step, not as a separate late workstream, so each lever's parity proof rides the same commit as the folder's polish.

Live-surface facts this execution design rests on, verified this pass:

- There are exactly nine registered hook commands, each with a hard timeout ceiling: `userprompt-controls.ts` at 5s; `index.ts` for Write and Edit at 5s; `pretool-task.ts` for Task and Agent at 8s; `pretool-skill.ts` at 8s; `pretool-read.ts` at 3s; `pretool-bash-astro-init.ts` at 3s; `posttool-task.ts` for Task and Agent at 8s; `posttool-skill.ts` at 8s; `posttool-read.ts` at 3s (`.claude/settings.json`).
- Two hot-folder files are deliberately unregistered, and that non-registration is itself test-frozen: the runtime-overhead test asserts settings must NOT register `pretool-grep.ts` or `posttool-git-executor.ts` (`.claude/hooks/tests/test-hook-runtime-overhead.ts:183`). Hotness must therefore be classified per file by registration plus importer map, never by folder membership alone.
- The hooks tree carries an integrity registry: `checksums.json` holds a per-file hash for every hook source file and is regenerated with `bun .claude/hooks/scripts/generate-checksums.ts`; the hooks README documents regeneration as the required post-edit maintenance step (`.claude/hooks/README.md:204`). Every folder step that edits hook files must end by regenerating this registry or it goes stale in the same commit that claims parity.
- Gate containment: `hooks:verify` composes `hooks:typecheck` + `hooks:selftest` + `hooks:parity` + `hooks:verify-libraries` + `hooks:verify-mojibake` + `test:image-prop-wiring`, and `framework:verify` begins with `bun run hooks:verify` and itself runs `skills:scan` and `sections:scan` (`package.json`). So the cheap interleave loop is `hooks:typecheck` plus targeted test files; folder boundaries run `hooks:verify`; the full seven-gate sweep runs once at the end with `framework:verify` last, per the planning decision.
- A per-event overhead measurement already exists in the repo: `test-hook-runtime-overhead.ts` constructs representative hook payloads and asserts runtime bounds (`.claude/hooks/tests/test-hook-runtime-overhead.ts`). The benchmark harness must reuse its payload shapes so "representative stdin" means what the existing test already says it means, not a new invention.

# Recommended Direction

Execute as eight steps. Steps 1–6 map one-to-one onto the planning decision's order; each step ends with the interleaved gate loop, a parity-ledger update, and a checksum regeneration when hook sources changed.

**Step 0 — Workstream A (inventory, freeze, baselines).** Enumerate the 37 files plus `scripts/fixtures/`; build the importer/export map with scoped `rg -n "export |require\("` and mark externally imported names rename-frozen; resolve the real invokers of `pretool-grep.ts` and `posttool-git-executor.ts` before classifying them; write the frozen-token inventory to a literal-patterns file (`tokens.txt`, issue work product) so the token check is `git grep -nF -f tokens.txt` and its before/after diff must be empty; capture `skills:scan --json` and `sections:scan --json` outputs; run the seven gates green; record the baseline benchmark table. Also build a file→targeted-test map from the `hooks:selftest` chain so the interleave loop always runs the right tests (`package.json`).

**Benchmark harness.** One small Bun script kept as issue work product (never framework code, honoring the no-code-into-infrastructure non-goal): spawn each of the nine registered commands as a real `bun <entry>` process, N=15 runs per entry with payload shapes lifted from `test-hook-runtime-overhead.ts`, report per-entry medians. The table carries three columns per entry: before median, after median, and headroom against the registered timeout ceiling (3s/5s/8s per `.claude/settings.json`) — the ceiling column is the one that protects against the silent failure mode described under Risks.

**Step 1 — `types/`.** Annotation and `import type` hygiene, zero renames; `types/index.ts` and `types/contracts.ts` have the widest fan-in, so the only permitted diff shapes are added annotations, `import type` conversions, and comment conformance.

**Step 2 — `scripts/`.** Full parity-workflow rehearsal on cold files: CLI usage strings, exit codes, JSON field names, human markers, elapsed-time warning behavior byte-identical; fixtures untouched; scanner `--json` re-capture diffed empty against the step-0 baseline after any scanner edit.

**Step 3 — `pretool/` + `userprompt/`.** Replace `any` with existing hook protocol types from `types/index.ts`; frozen control-token regexes untouched; `pretool-grep.ts` handled per its step-0 importer classification.

**Step 4 — `posttool/`.** The dedup-dense step. Shared `drainAndExitAllow` and the typed `readToolInputPath` accessor both home in `posttool/posttool-core.ts` — the existing shared module inside the folder, so no new file and no new placement location is needed (absence-of-new-primitive: the in-folder core module already covers "shared posttool helper"). Struct-param `emitBlueprintGitSignals`; module-const regex hoisting in `posttool-core.ts`; `frontmatter-utils` adoption in `readStateContext` only if the malformed/missing/ordinary-frontmatter fixture set proves byte-identical observable results — otherwise the single-read lever is still applied with the hand-rolled parser kept as-is (`.claude/hooks/posttool/posttool-task.ts:118`).

**Step 5 — `validation/`, file-by-file, commit-per-file.** Sub-order inside the folder: pure helper modules first (`freshness-predicates.ts`, `skill-naming.ts`), then validators smallest-to-largest, the four YAML-fallback files consecutively so the dedup lands as one reviewable cluster, `validate-handoff-schema.ts` last with the no-split default. Dedup mechanics: first byte-diff the four fallback copies against each other — if they have drifted apart, defer with that diff as the evidence (no single helper can preserve four divergent semantics); if identical, create the in-leaf helper following the existing precedent that `validation/` already hosts pure non-validator helper modules (`.claude/hooks/validation/freshness-predicates.ts`), with misparse-preserving fixtures (arrays, nested objects) run before and after. The two `escapeRegex` copies take the lowest-net-complexity home: export from `validate-spec-path.ts`, import in `validate-orchestrator-work.ts` — no new file, both files already load in the same per-event validation process so the import is free at runtime; the new export is recorded in the parity ledger as additive, not a rename. The `loadKnownAgents` lazy-init lever executes here (memoized accessor replacing the import-time call at `.claude/hooks/validation/validate-spec-path.ts:106`), dropped if any selftest depends on import-time failure surfacing; the single `state.md` read lever executes here too, threading one read through the parallel-execution path (`.claude/hooks/validation/validate-parallel-execution.ts:99`).

**Step 6 — re-measurement.** Re-run the benchmark harness; equal-or-better medians per entry point required, headroom column populated; `test-hook-runtime-overhead.ts` green.

**Step 7 — final sweep and artifacts.** Seven gates in the decided order (`hooks:typecheck` first, `framework:verify` last); frozen-token grep-diff empty; scanner `--json` captures match; parity ledger complete (one row per changed file: exports before/after, frozen tokens present, targeted tests run, behavior delta = none); deferred-findings ledger written with the seven planning-named entries; final `checksums.json` regeneration.

**Per-file ritual (constant across steps 1–5):** read the file fully → record pre-note (exports, frozen tokens, external importers) → edit for §§2–9 plus §11 where hot (`.claude/docs/quality-standards.md`) → `hooks:typecheck` → targeted tests from the file→test map → file-scoped frozen-token grep → parity-ledger row → commit.

# Risks

1. **Timeout ceilings are behavior.** `pretool-read.ts` and `pretool-bash-astro-init.ts` run under 3-second budgets (`.claude/settings.json`); a hook whose startup regresses past its ceiling gets killed and the event proceeds — a silent allow that no gate detects. This is why the benchmark table must report headroom against the ceiling, not only relative medians.
2. **Process-spawn benchmark noise.** Windows process start times are noisy; small-N medians can cross on noise alone. Mitigation: fixed N=15, same session, and interleaved A/B re-runs before believing any regression or claiming any win.
3. **The four YAML-fallback copies may have drifted.** They sit at different offsets in four files; merging non-identical copies silently changes at least one file's misparse semantics. Mitigation is built into step 5: byte-diff first, defer on drift.
4. **`validation/` last concentrates the widest blast radius at the point of most accumulated change.** Every Write/Edit event runs this chain. Mitigation: commit-per-file keeps the bisect window at one file, and the per-file ritual runs typecheck plus targeted tests before each commit.
5. **Stale integrity registry.** Editing hook sources without regenerating `checksums.json` leaves the documented registry contradicting the tree (`.claude/hooks/README.md:204`). Mitigation: regeneration is a fixed step-exit action.
6. **Wrong targeted test = false confidence.** The selftest chain is ~70 test files (`package.json`); picking the wrong subset in the interleave loop makes per-file green meaningless. Mitigation: the file→test map is a step-0 deliverable, built once and reviewed, not guessed per file.
7. **Unregistered hot-folder files.** `pretool-grep.ts` and `posttool-git-executor.ts` have no settings matcher and a test freezing that fact (`.claude/hooks/tests/test-hook-runtime-overhead.ts:183`); editing them on folder-level "hot" assumptions would misjudge both risk and benchmark coverage. Mitigation: step-0 importer resolution before any edit.

# Simpler Alternative

An annotation-and-comments-only pass: apply §2 type tightening, §9 comment conformance, and formatting across all six folders; defer all four dedups and all three levers wholesale. Rejected: the planning decision's merged wording — attempt with parity proof, otherwise defer with evidence — requires item-specific evidence for each deferral, and the redundant I/O behind the performance levers is already verified in the planning findings, so a blanket "too risky" deferral would contradict the decided plan rather than simplify it. The legitimate simplification inside the decided plan is the one I adopted: fold the performance workstream into the owning folder steps instead of running it as a separate late pass.

# Checklist

Step 0 — inventory and baselines:
- [ ] Enumerate 37 files + `scripts/fixtures/`; classify each file by registration and importer map (hot / cold / compile-time / unregistered-internal); resolve invokers of `pretool-grep.ts` and `posttool-git-executor.ts`.
- [ ] Importer/export map via scoped `rg`; externally imported names marked rename-frozen.
- [ ] `tokens.txt` frozen-token inventory written; baseline `git grep -nF -f tokens.txt` captured.
- [ ] `skills:scan --json` and `sections:scan --json` baselines captured.
- [ ] Seven gates green at baseline.
- [ ] Benchmark harness written as issue work product; payload shapes lifted from `test-hook-runtime-overhead.ts`; baseline medians + timeout headroom recorded for all nine registered entries.
- [ ] File→targeted-test map derived from the `hooks:selftest` chain.

Steps 1–5 — polish in decision order (per-file ritual throughout; parity-ledger row + commit per unit; `checksums.json` regenerated at each step exit):
- [ ] `types/`: annotations and `import type` only; zero renames.
- [ ] `scripts/`: CLI/JSON/exit-code/marker surfaces byte-identical; fixtures untouched; scanner `--json` re-capture diffs empty.
- [ ] `pretool/` + `userprompt/`: protocol types replace `any`; control-token regexes untouched.
- [ ] `posttool/`: `drainAndExitAllow` and `readToolInputPath` homed in `posttool-core.ts`; struct-param `emitBlueprintGitSignals`; regex hoisting; `frontmatter-utils` adoption only on fixture-proven parity, else single-read lever with hand-rolled parser retained.
- [ ] `validation/`: helpers first, validators smallest-to-largest, four YAML-fallback files consecutive (byte-diff gate before merge), `escapeRegex` export/import pair, `loadKnownAgents` memoization (drop on import-time-dependent test), single `state.md` read, `validate-handoff-schema.ts` last with no-split default.

Steps 6–7 — measurement and closure:
- [ ] Re-run benchmarks: equal-or-better medians, headroom recorded, `test-hook-runtime-overhead.ts` green.
- [ ] Seven gates green, `hooks:typecheck` first, `framework:verify` last.
- [ ] Frozen-token grep-diff empty; scanner `--json` captures match baselines.
- [ ] Parity ledger: one row per changed file; every named work item either merged with proof or deferred with item-specific evidence.
- [ ] Deferred-findings ledger: `index.ts:48` / `index.ts:245`, unlogged null state-machine load, tool-registry silent fallback, YAML misparse correction, default-export coupling, skill-prefix multi-site list, cross-leaf `escapeRegex` triple.
- [ ] Final `checksums.json` regeneration committed.

## Rebuttal Addendum

Rebuttal against Codex's independent implementation position (its `# Position` through `# Checklist`; its rebuttal addendum was not read).

**Where Codex is right, verified live.** The two positions agree on everything the planning decision settled: the six-folder edit boundary with `.claude/hooks/index.ts` as caller/benchmark-only, the guardrail-first lane (inventory → baselines → types → scripts → pretool+userprompt → posttool → validation), the attempt-with-parity-proof-else-defer-with-evidence phrasing for the named items, and the fixture gate on `frontmatter-utils` adoption. Codex's caution on that last item is well grounded: `posttool-task.ts` really does already import `normalizeNewlines` from `frontmatter-utils`, so the shared-normalization claim is literal, and the remaining delta is exactly the regex-vs-`js-yaml` field extraction the fixtures must prove out (`.claude/hooks/posttool/posttool-task.ts:18`, `.claude/hooks/posttool/posttool-task.ts:118`). No fork exists on direction.

**Gap 1 — the integrity registry is missing from Codex's lane entirely.** The hooks tree carries `checksums.json`, and the documented post-edit maintenance step is regenerating it with `bun .claude/hooks/scripts/generate-checksums.ts` (`.claude/hooks/README.md:204`). Codex's checklist edits all six folders and never regenerates the registry, so every one of its commits would carry a registry contradicting the tree while claiming parity. Smallest fix: adopt regeneration as a fixed step-exit action wherever hook sources changed.

**Gap 2 — benchmarks without timeout headroom miss the one silent failure mode.** Codex requires process-spawn baselines and equal-or-better medians, but only as relative before/after numbers. The registered commands run under hard 3s/5s/8s ceilings, and a hook that regresses past its ceiling is killed with the event proceeding — a silent allow that no gate and no relative median detects (`.claude/settings.json`). Smallest fix: the benchmark table carries a headroom-against-ceiling column per entry, not just medians.

**Gap 3 — folder-level hotness misclassifies the two test-frozen unregistered files.** Codex classifies hot paths from the settings registration list alone. Two hot-folder files have no matcher, and that non-registration is itself frozen by assertion: the runtime-overhead test requires settings NOT to register `pretool-grep.ts` or `posttool-git-executor.ts` (`.claude/hooks/tests/test-hook-runtime-overhead.ts:183`). Editing those two on folder-level "hot" assumptions misjudges both risk and benchmark coverage. Smallest fix: per-file classification by registration plus importer map, with the two files' real invokers resolved in step 0 before any edit.

**Gap 4 — "targeted gates" is undefined without a file→test map.** Codex's interleave loop says run `hooks:typecheck` before targeted gates, but the `hooks:selftest` chain is roughly seventy test files (`package.json`); without a step-0 file→targeted-test map, "targeted" is guessed per file and a wrong guess makes per-file green meaningless. Smallest fix: derive the map once in step 0 as a reviewed deliverable.

**Gap 5 — no commit granularity or artifact timing.** Codex requires file-level parity notes but never says when they are written or how commits are sized. In `validation/` — twenty files on the Write/Edit hot path — folder-sized commits make any regression a twenty-file bisect. Smallest fix: commit-per-file in `validation/`, per-folder elsewhere, with the parity-ledger row written in the same commit as the edit rather than reconstructed at closure.

**Refinement, not a fork — gate containment.** Codex's "run the full sweep listed by the planning brief" after folder work is correct but coarser than the containment the scripts already encode: `hooks:verify` composes typecheck, selftest, parity, library and mojibake checks, and `framework:verify` begins with `bun run hooks:verify` (`package.json`). Folder boundaries should run `hooks:verify`; the seven-gate sweep runs once at the end, `framework:verify` last, per the planning decision — anything more re-runs contained gates without adding signal.

Net: no direction fork; synthesis should adopt Codex's guardrail-first framing and preservation emphasis, and graft in the five mechanics above (checksum regeneration, timeout headroom, per-file hotness, file→test map, commit/artifact discipline) from this file's `# Recommended Direction`.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- 2026-07-02: Independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live surfaces (`.claude/settings.json`, `package.json`, `test-hook-runtime-overhead.ts`, hooks folder listing, `checksums.json` consumers); peer consultant file not read.
- 2026-07-02: Rebuttal addendum written against Codex's independent implementation position; Codex's rebuttal addendum not read; key claims re-verified against `posttool-task.ts`, `README.md:204`, and `test-hook-runtime-overhead.ts:183`.
