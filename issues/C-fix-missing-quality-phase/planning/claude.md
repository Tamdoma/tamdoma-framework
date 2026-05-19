# Position

The framework can certify a `write-content` run complete while every produced page leaks humanizer-contract violations behind all-green per-batch logs, because no blueprint phase actually invokes the contract or `paragraph-validation` against produced content. The fix the seed describes — a deterministic validator under `_shared/libraries/`, a new dedicated peer phase that wraps it and surfaces an operator checkpoint, blueprint updates everywhere `write-content` runs, and a `write-content/SKILL.md` validation contract binding — is the right shape. I take strong opinionated positions on the six forks the planning brief leaves open:

- **Fork A (skill name): `test-content-quality`.** The framework's `test-*` prefix means "deterministic verification". The current writer-phase verifier is already named `content-writing-verify` and uses `test-verify`. The new peer phase is a sibling verifier focused on a different surface — content quality, not IA coverage — so `test-content-quality` is the precise framework-vocabulary name. `test-quality-check` is too generic and bleeds into other quality concerns the framework already covers under separate skills (`test-audit-deliverable`, `test-audit-technical-seo`, `test-verify`). `test-humanizer-paragraph` accurately describes today's rule scope but freezes the skill to two rule families when this checker should grow into the deterministic-quality boundary for any future writer skill.
- **Fork B (validator path): one shared validator at `.claude/skills/_shared/libraries/humanizer-validator/`, with the paragraph rule added as an in-scope rule family alongside humanizer-contract.** The seed says "humanizer-contract rules expressible as regex/counts plus the paragraph-structure rule (>45w AND 2+ long sentences ≥21w)". One validator, one rule registry, one report. Splitting into `humanizer-validator/` + `paragraph-validator/` doubles the surface for the consumer (the new skill) without buying separation that matters: the paragraph rule shares the same markdown body parse, the same skip-marker semantics, and the same report shape. A single registry that the validator consumes (the same way `humanizer-contract/INDEX.md` is consumed for humanizer rules) keeps the durable shape simple. Name the library after its primary contract source (`humanizer-validator`) and add a `paragraph-structure` rule family to its registry; do not name it `content-quality-validator` because that overlaps semantically with the skill above it and creates a naming layer collision.
- **Fork C (validator implementation language): TypeScript run by Bun, in the same shape as `.claude/hooks/scripts/scan-skill-shape.ts` and the many `test-*` skill `scripts/verify-*.ts` files.** The framework is a TypeScript/Bun shop. Python is rejected for the same reason. The validator should be a `scripts/run-validator.ts` plus a `scripts/lib/` for rule modules, with YAML rule definitions in `kit/rules/` so non-engineers can tune the rule corpus without touching code. The `framework:verify` surface already runs Bun, so wiring fixture tests into CI costs nothing.
- **Fork D (rule scope): the 9 humanizer-contract pass-1 rules plus the paragraph-structure rule, all blocking. Advisory pass-2 rules emit as report-only `advisory[]` findings, never blocking, but visible in the operator report.** The seed says "patterns that require semantic judgment remain agent-driven and are out of scope for the deterministic check." Pass-2 advisory rules (filler-substitutions, voice-and-rhythm) are calibrated by the humanizer-contract itself as advisory; including them as non-blocking is faithful to the contract and gives the operator signal without expanding the blocking surface. Excluding them entirely loses signal the contract paid for.
- **Fork E (uncalibrated `density-capped` rules): emit as report-only with `references_caveat: true` until calibration ships in [13]; do not block.** The humanizer-contract's own `## Cumulative-signals caveat` argues the contract works on cumulative signals and thresholds are density-based "rather than binary"; blocking on an invented threshold would turn "a probabilistic checklist into a brittle banlist," which is exactly what the contract warns against. Operator can still see the violations and decide. When [13] lands, blocking flips on automatically because the rule frontmatter's threshold state moves out of `requires-calibration`.
- **Fork F (blueprint update mechanics): hand-edit every blueprint, and add a documented wire-up pattern to `.claude/workflow/patterns.md`.** The framework already hand-edits blueprints (every existing test-verify phase was hand-added). The number of blueprints is small (4–6) and stable. A shared `phases/*.yaml` fragment would be a new abstraction the framework does not currently use; introducing it in this issue is overreach. The pattern doc replaces tribal knowledge so the next person adding a writing blueprint inherits the convention without inventing it.

Forks G, H, and I in the planning brief are confirmations rather than real forks: G (report goes under `.spec/workspaces/<name>/deliverables/testing/content-quality/<project>/` matching every other `test-*` skill), H (inline safe-skip is per-violation, accept-all-and-advance is bulk and logged), and I (empty safe-skip reasons fail). I confirm each.

# Recommended Direction

**A. Build one deterministic validator under `_shared/libraries/humanizer-validator/`.**

- TypeScript runner at `scripts/run-validator.ts`. Reads the rule registry from `kit/rules/INDEX.md` (mirroring the `humanizer-contract/INDEX.md` shape so the registry is one canonical document) plus per-rule YAML files. The paragraph-structure rule lives in the registry as its own rule family.
- Input: a markdown file path (or stdin), optional `--format json|yaml` (default `json`), optional `--rules <comma-separated-ids>` to scope which rules run.
- Behavior: parses the body between YAML frontmatter and `<!-- METADATA -->`. Splits into paragraphs on blank lines. Tokenizes sentences on terminal punctuation outside code spans. Applies regex/word-list rules from each rule's YAML definition. Honors `<!-- pv-skip: <reason> -->` immediately above a paragraph by skipping the next paragraph and recording `{ line, reason }` in `skipped[]`. Empty reasons (`<!-- pv-skip: -->`, `<!-- pv-skip:  -->`, missing colon, etc.) halt with exit code 2 and a structured error citing the offending line.
- Output: `{ result: "PASS" | "FAIL", file, violations: [{ line, paragraph_excerpt, rule, evidence }], advisory: [{ line, paragraph_excerpt, rule, evidence }], skipped: [{ line, reason }] }`. `paragraph_excerpt` is truncated at the first ~12 words (using `.split(/\s+/).slice(0, 12).join(' ') + '…'`).
- Exit codes: 0 = PASS, 1 = FAIL (at least one blocking violation), 2 = usage/parse/empty-skip-reason error.
- Pull humanizer rule regexes/word lists from the existing `humanizer-contract/rules/*` source files. Do not duplicate the rule corpus; consume it. If a rule's source file does not currently expose a machine-readable pattern, add one in this issue but only as a frontmatter addition that does not alter the prose definition — staying inside the seed's "Don't change humanizer-contract or paragraph-validation rule definitions" constraint.
- Tests: fixture corpus under `kit/fixtures/` with `known-pass/`, `known-fail/`, and `safe-skip/` directories. A skill-local verifier at `scripts/verify-validator-fixtures.ts` asserts per-fixture verdicts agree with on-disk `expected.json`. Wire into `framework:verify`.

**B. Build one new peer skill `.claude/skills/test-content-quality/`.**

- `SKILL.md` follows `skill-shape-contract.md`: `disable-model-invocation: true`, `context: fork`, `allowed-tools: [Read, Glob, Grep, Bash]`. Shape mirrors `test-verify` and `test-audit-deliverable`.
- Handoff inputs:
  - `phase_handoff_path` (required): the writer phase handoff that produced the deliverable.
  - `deliverable_dir` (required): the writer's output directory, iterated for `**/*.md` excluding `manifest.yaml`.
  - `rules` (optional): a subset of rule ids for scoped runs.
- Handoff outputs:
  - `log_path`: standard log path.
  - `deliverable_dir`: `.spec/workspaces/<name>/deliverables/testing/content-quality/<project>/`.
  - `report_path` (under that directory): `report.md` plus a sibling `report.json` for downstream consumers.
- Subroutine: `subroutines/validation/run-content-quality.md` wraps the validator over every produced page, aggregates findings, writes the file-grouped report, and emits PASS/FAIL.
- Aggregated report shape: summary block at top (total files, files with violations, total violations, violations by rule, total skipped paragraphs, advisory count). File-grouped sections sorted by file path. Within each file, violations sorted by line. Each violation rendered as `line: <n> | "<paragraph_excerpt>" | rule: <rule-id> (<evidence>)`.
- Halt codes: `MISSING_INPUT`, `INVALID_HANDOFF`, `EMPTY_SKIP_REASON`, `VALIDATOR_RUNTIME_FAIL`. Failed runs quarantine to `08-content-quality.failed.<ISO>/` consistent with the seed's halt-with-rename pattern from peer test skills.
- No automatic write-back. The skill never edits deliverable files. Fixes route through `_shared/subroutines/targeted/apply-change.md` handoffs to `write-content`.
- Surface as `test:content-quality` in `package.json` `scripts` so `bun run test:content-quality` runs the fixture suite locally and in CI.

**C. Wire the new peer phase into every blueprint with a writing phase.**

- Identify candidates exhaustively during implementation: at minimum `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, plus any `landing-pages/` or `pitch/` blueprints driving `write-content` or `write-draft-landing-copy` / `write-draft-pitch-copy`. Treat any future writing skill the same way.
- Phase position: immediately after the existing `content-writing-verify` (which keeps doing IA coverage) and immediately before the next downstream phase (typically `design-system`).
- Phase entry shape:
  ```yaml
  - name: content-quality-check
    skill: test-content-quality
    checkpoint: true
    subroutines:
      - validation/run-content-quality
  ```
- Update each blueprint's `### Phase Index` table, ASCII workflow diagram, "User Checkpoints" list, and "Skill Assignments" table to register the new peer phase.
- Document the wire-up pattern in `.claude/workflow/patterns.md` under a new "Writing Quality Check" section so future blueprints inherit it.

**D. Bind the new contract in `write-content/SKILL.md`.**

- Add a "## Validation Contract" block that names: the validator path, the new peer phase name, the safe-skip marker syntax (`<!-- pv-skip: <reason> -->`), and the routing of fixes through `targeted/apply-change`.
- Do not change the existing Step 8a invocation pattern under this issue. The sibling issue `P-draft-writing-not-humanized` owns draft-step changes.

**E. Synchronize `.claude/docs/reference-index.md`.**

- Register `.claude/skills/_shared/libraries/humanizer-validator/` under `## Shared` with related docs citing the new peer skill and the humanizer-contract.
- Register `.claude/skills/test-content-quality/` under `## Skills` with related docs citing the validator library, `humanizer-contract`, and `.claude/docs/validation.md`.
- Register any new shared report contract or schema under `## Shared` or `## Schemas` as appropriate.

# Risks

1. **Validator drift from `humanizer-contract/rules/*` prose.** If the validator's machine-readable patterns and the contract's prose ever diverge, the framework re-creates the same problem this issue fixes (one source of truth diverging from another). Mitigation: validator's rule modules import patterns from the contract's own files via frontmatter additions. A `scripts/verify-rule-consistency.ts` step fails when any contract file lacks a paired machine-readable section. A pre-merge check (in `framework:verify`) refuses to ship a divergence.
2. **`requires-calibration` rules emit too much noise as report-only entries, and operators learn to ignore them.** The cumulative-signals caveat is right that no single rule is dispositive; rendering 50 em-dash hits as a flat list creates fatigue. Mitigation: aggregate advisory/uncalibrated findings into per-rule density summaries at the top of each file's section (`em-dash: 47 hits across 12 paragraphs`), with the line-level detail collapsed by default in the markdown report.
3. **Empty safe-skip reasons can be added under time pressure to silence the gate.** The seed says empty reasons must fail. The risk is that operators use one-character reasons (`x`, `.`, `-`) as effective bypasses. Mitigation: validator requires a minimum reason length (e.g., ≥8 characters of non-whitespace) and emits an `advisory` finding when a reason looks placeholder-like (single character, common stop words, regex `^\s*(x|n\/a|tbd|fixme)\s*$`). The hard fail stays at empty-after-trim; the advisory surfaces sketchy reasons to the operator without blocking.
4. **Phase placement breaks long-running consumer projects mid-flight.** Existing projects sitting between `content-writing-execution` and `design-system` will not have the new phase recorded in their state files. Mitigation: state-machine handling for "unknown next phase" already exists in the orchestrator's verification path; document in the rollout notes that consumers re-run `admin-activate-workspace` after pulling this change to refresh their state file, and that the existing `admin-design-mini-blueprint` mechanism remains available as the operator's safety valve for in-flight projects until they refresh.
5. **The validator's sentence tokenizer is fragile on edge cases.** Quoted blocks, code fences, lists with terminal punctuation, and abbreviations (`Inc.`, `e.g.`) will all complicate sentence counting for the paragraph rule. Mitigation: ignore content inside fenced code blocks entirely; treat list items as separate paragraphs (single-sentence each by definition); use a conservative sentence-end regex tuned against the existing fixture corpus; do not aim for perfect — false negatives are acceptable, false positives are not, and `pv-skip` exists for the edge cases.
6. **`test-content-quality` may overlap conceptually with future `test-audit-deliverable` extensions.** `test-audit-deliverable` already validates deliverables against specifications and rule packs. Mitigation: scope `test-content-quality` to writing-deliverable quality only and route any non-writing deliverable quality to `test-audit-deliverable`. Document the boundary in both skills' `SKILL.md`. If a future issue collapses the two, the migration is straightforward because the rule registry and report shape are the same.
7. **Blueprint edits create merge conflicts with in-flight blueprint changes.** Every existing blueprint is touched. Mitigation: implement blueprint updates in one commit per blueprint and land them in dependency order (test-content-quality skill and validator first; SKILL.md binding second; blueprints last). Hold blueprint edits until immediately before merge to minimize the conflict window.

# Simpler Alternative

The simpler alternative is to make the new check a `test-verify` subroutine (`verify/content-quality-coverage`) instead of a new peer skill, and add it to the existing `content-writing-verify` phase's `subroutines:` array. That avoids a new skill, a new phase, every blueprint edit, the new `test:content-quality` script, and the reference-index entries for both library and skill.

I reject this alternative for the same reason the seed report rejects it. Three concrete reasons compound:

1. **Operator visibility.** The seed says "It is a peer phase with its own identity in the blueprint sequence so it is visible in state files, log directories, and checkpoint flows." Buried as a sub-bullet, the check loses its checkpoint identity and the operator failure report has to fight for room in a phase log that's already doing IA coverage. The whole reason this issue exists is that a check that's not visible doesn't get run; making it less visible inside `test-verify` reintroduces the original failure mode.
2. **Checkpoint authority.** `content-writing-verify` is `checkpoint: false` in every existing blueprint. The new check must be `checkpoint: true` so the operator can decide per-violation or bulk-accept. Flipping `content-writing-verify` to `checkpoint: true` would change behavior for the IA-coverage check it already owns and would slow down every consumer who depends on that phase being silent on pass.
3. **`test-verify` is "narrow cross-reference checks", not multi-rule deterministic validation.** Its `SKILL.md` says "for deterministic cross-references, not open-ended review". Wrapping a 10-rule registry plus aggregation plus safe-skip plus halt-with-rename behavior inside a `verify/*` subroutine is a category error that pollutes the `test-verify` contract.

There is a softer simpler alternative — keep the validator and the new phase, but skip the documented wire-up pattern in `.claude/workflow/patterns.md` and rely on the new peer phase's own `SKILL.md` to teach future blueprint authors. That saves one doc edit. I keep the pattern doc anyway because the framework's other reusable wire-up patterns (test-verify after lossy phases, phase decomposition rules) live in workflow docs, and dropping the pattern doc reproduces the original tribal-knowledge failure at the blueprint level.

# Checklist

### Validator library (`.claude/skills/_shared/libraries/humanizer-validator/`)

- [ ] Scaffold the library with `INDEX.md` (mirroring `humanizer-contract/INDEX.md` shape), `SKILL.md` (framework-owned shape, not the mirrored humanizer prose), `kit/rules/<rule-id>.yaml` per rule, `kit/fixtures/{known-pass,known-fail,safe-skip}/<rule-id>/`, and `scripts/run-validator.ts` + `scripts/lib/`.
- [ ] Implement rule modules for the 9 humanizer-contract pass-1 rules. Import regexes/word lists from `humanizer-contract/rules/<rule-id>.md` frontmatter; add minimal machine-readable frontmatter additions where missing without altering prose.
- [ ] Implement the paragraph-structure rule (≤45 words; no two long sentences ≥21 words in one paragraph; per the existing `paragraph-validation.md` checklist subset that is expressible as counts).
- [ ] Implement advisory rules (`filler-substitutions`, `voice-and-rhythm`) as report-only emitters. They produce `advisory[]` entries; they never set the validator's exit code to 1.
- [ ] Implement skip-marker handling: detect `<!-- pv-skip: <reason> -->` immediately above a paragraph. Skip the next paragraph. Record `{ line, reason }`. Empty reasons after trim halt with exit code 2 and a structured error message. Add an `advisory` for placeholder-like reasons (length < 8, common stop words).
- [ ] Implement frontmatter and metadata-boundary handling: parse only the body between YAML frontmatter and `<!-- METADATA -->`; ignore content inside fenced code blocks; treat list items as single-sentence paragraphs.
- [ ] Implement sentence tokenization conservatively: split on `[.!?]` followed by whitespace or end-of-string, with an abbreviation deny-list (`Inc.`, `Ltd.`, `e.g.`, `i.e.`, `Mr.`, `Dr.`, `vs.`, etc.) and code-span exclusion.
- [ ] Emit the output shape `{ result, file, violations[], advisory[], skipped[] }` per the recommended direction.
- [ ] Implement CLI flags: `--format json|yaml`, `--rules <ids>`, `--stdin`, `--quiet`. Exit codes 0/1/2 documented in `--help`.
- [ ] Build fixture corpus: every rule's `known-pass/` and `known-fail/` sample with paired `expected.json`. Cover safe-skip cases: valid skip, empty reason, reason-too-short, skip-with-no-following-paragraph.
- [ ] Build `scripts/verify-validator-fixtures.ts` that runs the validator against every fixture and asserts verdict equality with `expected.json`.
- [ ] Build `scripts/verify-rule-consistency.ts` that loads every `humanizer-contract/rules/*.md` and asserts a paired machine-readable section exists in the validator's `kit/rules/*.yaml`. Fails on drift.
- [ ] Wire both verifier scripts into `framework:verify` through new `package.json` script entries.

### New peer skill (`.claude/skills/test-content-quality/`)

- [ ] Scaffold the skill with `SKILL.md` per `skill-shape-contract.md`: `name: test-content-quality`, `version: "1.0.0"`, `_schema_version: "3.0.0"`, `output-type: log`, `workspace: testing`, `context: fork`, `disable-model-invocation: true`, `allowed-tools: [Read, Glob, Grep, Bash]`, `argument-hint: "[handoff-json-path]"`.
- [ ] Define handoff inputs (`phase_handoff_path` required; `deliverable_dir` required; `rules` optional). Define handoff outputs (`log_path`, `deliverable_dir`, `report_path`).
- [ ] Define `subroutines/validation/run-content-quality.md` as the canonical wrapper subroutine. It reads the writer phase handoff, enumerates `**/*.md` under the writer's deliverable directory (excluding `manifest.yaml`), shells out to the validator per file via Bash, aggregates results, writes `report.md` and `report.json`, and returns the PASS/FAIL verdict.
- [ ] Define `subroutines/phases/whole-skill-default.md` so the local-planning path runs the whole-skill route when `handoff.subroutines` is omitted.
- [ ] Implement aggregated report: summary block (total files, files with violations, total violations, violations by rule, total skipped paragraphs, advisory count); file-grouped sections sorted by file path; per-file violations sorted by line; per-file advisory section collapsed by default in markdown; per-file `skipped[]` listed at end with reasons.
- [ ] Implement halt codes (`MISSING_INPUT`, `INVALID_HANDOFF`, `EMPTY_SKIP_REASON`, `VALIDATOR_RUNTIME_FAIL`). Failed runs quarantine to `08-content-quality.failed.<ISO>/`. Halt envelope per `.claude/workflow/orchestrator/halt.md`.
- [ ] Implement no-automatic-write-back contract. Document in `SKILL.md` that fixes route through `targeted/apply-change` handoffs to `write-content`.
- [ ] Build `scripts/run-test-content-quality.ts` that supports CLI usage for fixture and smoke tests.
- [ ] Build fixture-driven acceptance harness at `test/run-fixtures.ts` covering: (a) clean deliverable directory (PASS), (b) deliverable with humanizer violations (FAIL), (c) deliverable with paragraph violations (FAIL), (d) deliverable with mixed violations and inline safe-skip markers (PASS), (e) deliverable with empty safe-skip reason (HALT with `EMPTY_SKIP_REASON`), (f) deliverable with only advisory findings (PASS).
- [ ] Wire the fixture suite into `framework:verify` via a new `test:content-quality` `package.json` script.

### Blueprint updates

- [ ] Enumerate every blueprint under `.claude/workspaces/*/blueprints/*.md`. Confirm which dispatch `write-content`, `write-draft-landing-copy`, `write-draft-pitch-copy`, or any other writing skill in scope.
- [ ] In each in-scope blueprint, insert a new phase entry named `content-quality-check` immediately after `content-writing-verify` (or the equivalent existing writer-phase verifier) and immediately before the next downstream phase. Use the exact YAML shape from the recommended direction.
- [ ] Update each blueprint's `### Phase Index` table to include the new phase row.
- [ ] Update each blueprint's ASCII workflow diagram to show the new phase between the writer verify slot and the next downstream phase.
- [ ] Update each blueprint's "User Checkpoints" numbered list to include the new operator checkpoint.
- [ ] Update each blueprint's "Skill Assignments" table to register `test-content-quality`.

### `write-content/SKILL.md` validation contract binding

- [ ] Add a new "## Validation Contract" section to `.claude/skills/write-content/SKILL.md` that names the validator library path, the new peer phase name, the safe-skip marker syntax (`<!-- pv-skip: <reason> -->`), the empty-reason-fails rule, and the routing of fixes through `_shared/subroutines/targeted/apply-change.md`.
- [ ] Do not modify the existing Step 8a paragraph-validation invocation. Cross-reference `P-draft-writing-not-humanized` as the sibling issue that owns draft-step changes.

### Reference index synchronization

- [ ] Add a row under `## Shared` in `.claude/docs/reference-index.md` for `.claude/skills/_shared/libraries/humanizer-validator/`. Purpose: "Deterministic humanizer-contract and paragraph-structure validator consumed by `test-content-quality`. Pass-1 humanizer rules + paragraph-structure rule are blocking; advisory pass-2 rules emit as report-only findings; uncalibrated `density-capped` rules route through the contract's `references_caveat` non-blocking path until calibration ships." Related docs: `test-content-quality`, `humanizer-contract`, `.claude/docs/validation.md`.
- [ ] Add a row under `## Skills` in `.claude/docs/reference-index.md` for `.claude/skills/test-content-quality/`. Purpose: "Peer writer-phase verifier that wraps `humanizer-validator` over every produced page, aggregates findings into a file-grouped operator report, and gates phase advancement on operator checkpoint." Related docs: `humanizer-validator`, `humanizer-contract`, `.claude/docs/validation.md`.

### Workflow patterns documentation

- [ ] Add a new "Writing Quality Check" section to `.claude/workflow/patterns.md` describing the durable wire-up: every blueprint that dispatches a writing skill includes a `content-quality-check` phase immediately after the writer's IA-coverage verify slot, before the next downstream phase. Include the YAML phase entry shape and the operator-checkpoint convention.

### End-to-end verification

- [ ] Run `bun run framework:verify` and confirm all new fixture suites, rule-consistency checks, and skill-shape scans pass.
- [ ] Dry-run a representative blueprint (`local-business-website.md`) through the orchestrator with a synthetic writer output that contains seeded humanizer and paragraph violations. Confirm the new phase fires, halts at the operator checkpoint, surfaces the aggregated report, and supports both inline safe-skip and accept-all-and-advance flows.
- [ ] Confirm the existing `admin-design-mini-blueprint` mechanism still works as a safety valve for in-flight consumer projects that have not yet refreshed their workspace state.

## Rebuttal Addendum

I write this rebuttal against Codex's independent planning position only. I have not read Codex's rebuttal addendum.

Codex and I converge on the durable shape: a new deterministic `test-content-quality` peer skill, a shared TypeScript/Bun validator under `_shared/libraries/`, hand-edited blueprint phase insertions, the `<!-- pv-skip: <reason> -->` semantics, parsing only the body between frontmatter and `<!-- METADATA -->`, and rejecting the `test-verify` subroutine alternative for the same three reasons. The remaining disagreements are six forks. I take each in order of consequence.

### Fork 1: Library name — `humanizer-validator` vs `content-quality-validator`

Codex names the shared library `content-quality-validator` to avoid making the paragraph-structure rule feel like a bolt-on. I keep `humanizer-validator`. Codex's reasoning is real, but the framework's existing naming convention for `_shared/libraries/` favors naming after the dominant contract source, not the union of contracts the consumer happens to run. The dominant contract here is `humanizer-contract` (`.claude/skills/_shared/libraries/humanizer-contract/`), which mirrors `github.com/blader/humanizer` MIT-licensed prose and supplies 29 of the validator's 30 documented rule signals. The paragraph-structure rule is a single rule family the validator hosts alongside humanizer.

Naming the library after the union creates a second forks problem. When the next deterministic rule family lands — link-density, alt-text validation, schema markup — `content-quality-validator` either expands by accretion until the name describes nothing specific, or fragments into a versioned successor. Naming the library after its primary contract source and letting the rule registry inside it grow keeps the convention stable.

The naming-layer-collision objection Codex raises runs in the opposite direction too. `test-content-quality` (the skill) and `content-quality-validator` (the library) would share the same prefix in two of the three top-level shared surfaces, while pointing at different abstraction layers. The reference-index would render "content-quality" twice with two different meanings.

Concession to Codex: the library's `SKILL.md` and `INDEX.md` must explicitly name the paragraph-structure rule family alongside humanizer-contract under `## Rule Families`, so the durable doc surface does not bury paragraph as a footnote. That captures Codex's "feels like a bolt-on" concern without renaming the library.

### Fork 2: Threshold source of truth

Codex is right and I concede the substantive point. The seeded numeric thresholds today live in the individual rule files' frontmatter under `.claude/skills/_shared/libraries/humanizer-contract/rules/`, while `humanizer-contract/INDEX.md` still labels those same rules `requires-calibration`. My checklist already included `scripts/verify-rule-consistency.ts` for drift, but I framed the consumer relationship as the validator reading `humanizer-contract/INDEX.md` for rule inventory and the rule files for details. Codex's framing is sharper: the rule files are the threshold source of truth, `INDEX.md` is inventory and routing metadata, and the drift verifier in this issue closes the loop. I adopt this framing in the synthesis: the validator's rule loader reads each rule file's frontmatter for threshold, severity, and `binds_to_pass`, treats `INDEX.md` as inventory and routing only, and the rule-consistency verifier fails when an index row's metadata contradicts the underlying rule file (`.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`).

### Fork 3: Uncalibrated `density-capped` rules — preflight halt vs report-only

Codex would have the validator halt with a configuration error if a selected blocking `density-capped` rule lacks numeric thresholds. I said report-only with `references_caveat: true` until calibration lands in [13]. These positions are less in conflict than they first appear, and the merged path is clean.

For rules selected as blocking — listed in `binds_to_pass: 1` with `severity: density-capped` and a calibrated threshold — Codex's halt-on-missing-threshold is correct. A density-capped blocking rule that has no threshold is a configuration error, not a runtime finding; the validator should refuse to start, not silently degrade to report-only. I concede this fully.

For rules the contract itself labels `references_caveat` and that the framework explicitly chose to defer until calibration, my report-only behavior is correct. The contract's own `## Cumulative-signals caveat` warns that thresholds are density-based "rather than binary," and turning the contract into a "brittle banlist" is the failure mode the contract warns against. These rules emit as `advisory[]` entries; they never block; they never halt the validator.

The merged rule: blocking selection requires a calibrated threshold or the validator refuses to start; uncalibrated rules can only enter the pipeline as advisory. There is no third state where an uncalibrated rule both blocks and silently degrades (`.claude/docs/validation.md`).

### Fork 4: Pass-2 advisory rules in the production gate

Codex excludes pass-2 advisory rules (`filler-substitutions`, `voice-and-rhythm`) from the first production gate entirely. I include them as report-only `advisory[]` findings — never blocking, but visible in the operator report.

Codex's argument is conservative: ship the smallest blocking surface and grow from there. Mine is signal-preservation: the contract paid to define those rules, and dropping them entirely from the validator's first cut throws away signal the operator could use to make better calls at the checkpoint. The risk Codex flags — "operators learn to ignore advisory findings" — is real, and I addressed it in Risk 2 with per-rule density aggregation at the top of each file section (`em-dash: 47 hits across 12 paragraphs`) plus collapsed line-level detail in the markdown report. That mitigates fatigue without losing signal.

The deeper question: does the validator's first production gate need to be the validator's permanent rule set? No. The validator is built to grow, the rule registry is the extension point, and advisory inclusion in v1 is reversible. Excluding the advisory rules in v1 and adding them in v1.1 wastes one issue cycle to relitigate a decision the contract already made. I keep Claude's position: pass-2 advisory rules emit as `advisory[]` from v1, with per-rule aggregation to manage operator attention.

### Fork 5: Checkpoint duplication

Codex flags a concrete defect in my checklist. Existing website blueprints mark `content-writing-execution` as `checkpoint: true`, while `content-writing-verify` is `checkpoint: false`. My recommended direction makes the new `content-quality-check` phase `checkpoint: true`, which creates two checkpoints back-to-back if `content-writing-execution: checkpoint: true` stays. Codex is right that the planning brief must explicitly resolve this before blueprint edits land.

The intent in the seed is clear: the new quality checkpoint is where the operator sees the deterministic verdict on humanizer-contract and paragraph-structure violations. That is the only review moment that produces actionable per-violation decisions. The current `content-writing-execution: checkpoint: true` predates this issue and exists because nothing else gated content quality; it is the only operator stop between writing and the next downstream phase.

The cleanest fix: flip `content-writing-execution: checkpoint: false` and let `content-quality-check: checkpoint: true` own the operator review moment for the writer phase trio (execution → verify → quality-check). The operator's eyes land where the deterministic report lives, not before. The `content-writing-verify` IA-coverage check remains `checkpoint: false`. This is a one-line YAML flip per blueprint, and it preserves the one-review intent the existing blueprint design encoded (`.claude/docs/phase-lifecycle.md`).

I add this to the recommended direction in the synthesis: blueprint edits in this issue flip `content-writing-execution: checkpoint: false` in the same commit that inserts the new `content-quality-check: checkpoint: true` phase. The acceptance criteria gains an explicit check: "operator dry-run encounters exactly one checkpoint between `content-writing-execution` and `design-system`, and it is the new `content-quality-check` phase."

### Fork 6: Blueprint scope — `write-content` only vs all writing skills

Codex limits blueprint edits to the three live website blueprints that dispatch `write-content` (`local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`) and explicitly excludes `write-draft-landing-copy` and `write-draft-pitch-copy` blueprints. My recommended direction said treat any writing skill the same way.

The seed report's language is literal: "every blueprint with a `write-content` phase." Codex's narrow read matches the seed. My broader read pre-empts the same failure in pitch and landing flows but expands scope beyond what the user authorized. I concede the scope point: the implementation in this issue covers only the three `write-content` blueprints. In the same change, the implementation adds the new "Writing Quality Check" pattern entry to `.claude/workflow/patterns.md` so the next person adding a pitch or landing blueprint inherits the convention without inventing it. A separate follow-up issue can extend the pattern to `write-draft-landing-copy` and `write-draft-pitch-copy` once the user authorizes that expansion. This keeps Codex's scope discipline and preserves the durable convention.

### Net effect on Claude's recommended direction

I update the recommended direction for the synthesis to reflect:

1. Library named `humanizer-validator` (Claude's position holds). `SKILL.md` and `INDEX.md` explicitly name the paragraph-structure rule family under `## Rule Families` (Codex concession captured).
2. Rule files are the threshold source of truth; `INDEX.md` is inventory and routing; the drift verifier closes the loop (Codex's framing adopted).
3. Validator refuses to start when a blocking-selected `density-capped` rule lacks a calibrated threshold (Codex's halt-on-config-error adopted). Uncalibrated rules enter the pipeline as advisory only (Claude's position holds).
4. Pass-2 advisory rules emit as `advisory[]` from v1 with per-rule density aggregation to manage operator attention (Claude's position holds).
5. Blueprint edits flip `content-writing-execution: checkpoint: false` in the same commit that inserts `content-quality-check: checkpoint: true` (Codex's risk addressed, Claude's recommendation extended).
6. Blueprint scope limited to the three `write-content` blueprints (Codex's scope discipline adopted). Pattern doc covers durable convention for future writing-skill blueprints (Claude's pattern doc preserved).

None of the six resolutions changes the issue's durable shape. The validator, the new peer skill, the new phase, the `write-content/SKILL.md` validation contract binding, the reference-index entries, and the pattern doc all remain. The synthesis can move forward without escalation (`.claude/workflow/skill-shape-contract.md`).

### Round 2: Response to Codex's Rebuttal

The user authorized this second round explicitly. I write against Codex's rebuttal addendum.

Codex's rebuttal narrowed the surface meaningfully and pushed harder on points where I had given only partial concessions in Round 1. Most of the new pushback is well reasoned. I concede four of the seven new points, hold two with refinement, and treat one as already-agreed where Codex is restating.

**Concession 1 — Pass-2 advisory rules out of v1.** Codex is right that the seed report itself excludes "patterns that require semantic judgment" from the deterministic check, and `voice-and-rhythm` is explicitly a heuristic in the contract. Surfacing those rules in v1 — even as `advisory[]` — risks operator habituation to a noisy bottom shelf right next to the blocking surface. My per-rule density-aggregation mitigation in Round 1 reduces noise but does not change the underlying signal type. Defer pass-2 advisory rendering to a follow-up issue once the blocking surface is stable. v1 ships without advisory rules; the rule registry shape leaves room for advisory entries so no second registry redesign is needed when the follow-up lands (`.claude/docs/validation.md`).

**Concession 2 — No machine-readable frontmatter additions to `humanizer-contract/rules/*.md`.** Codex's reading of the seed constraint is the literal one: the rule files are the rule definitions, and frontmatter additions count as changes to those definitions. The validator-side adapter approach is cleaner and stays inside the seed's "don't change humanizer-contract or paragraph-validation rule definitions" constraint. The validator owns `kit/rules/<rule-id>.yaml` adapter files that cite the corresponding `humanizer-contract/rules/<rule-id>.md` file. The drift verifier confirms every validator adapter points at a known rule id in `humanizer-contract/INDEX.md` and fails when adapters and the contract diverge. Round 1's recommended direction is updated to remove the "frontmatter additions where missing" path; the adapter is the only writable surface in this issue.

**Concession 3 — Drop safe-skip reason heuristics from v1.** Codex is right on scope discipline. The user's constraint was specifically that empty reasons fail. Adding minimum-length thresholds and pattern matching for "lazy" reasons is a second policy layer on a marker designed to be simple and auditable. Risk 3's mitigation collapses to: validator fails empty reasons after trim, per the user's hard requirement. If abuse emerges in operation, a follow-up hardening issue with fixtures can add length or placeholder advisory then.

**Concession 4 — `accept_all_and_advance` belongs at the checkpoint, not in the skill handoff.** I treated this as confirmed in Round 1's Fork H, but Codex is right that the framework principle is sharper than my Round 1 treatment. The validator produces a deterministic PASS/FAIL based on the rule set; the operator's bulk-accept happens at the checkpoint approval surface, with the override and rationale recorded in checkpoint state and the orchestrator log. The skill handoff schema does not need an `accept_all_and_advance` input at all. The implementation drops this from the skill input contract; the operator's override authority lives only at the checkpoint, exactly as `.claude/docs/phase-lifecycle.md` defines it.

**Hold 1 — Library name remains `humanizer-validator`.** Codex's restated argument is that the gate is not humanizer-only and a `content-quality-validator` name matches the report the operator sees. Two reasons I still hold the name.

First, the framework convention for `_shared/libraries/` is to name libraries after their primary contract source, not after the union of contracts the consumer runs. The dominant contract is `humanizer-contract`, which supplies 29 of the validator's 30 documented rule signals. The paragraph-structure rule is one rule family in the registry. Renaming the library to reflect the union sets a precedent that future shared libraries must be named by aggregate consumer purpose, which expands what every future library encodes in its name.

Second, the reference-index would render "content-quality" twice in the same lookup table with two different abstraction layers (skill `test-content-quality` and library `content-quality-validator`). Codex calls this a "clean wrapper/library pairing." I call it a lookup collision the operator has to resolve. The wrapper/library pairing already exists in the framework without this collision: `test-verify` consumes various verifier libraries with distinct names, and nothing pairs name-for-name.

Refinement to address Codex's "report-mismatch" concern: the library's `SKILL.md` and `INDEX.md` open with the heading "Humanizer + Paragraph Structure Validator" as the durable doc surface. The operator's report header says "Content Quality Report" (the skill's surface), and the report cites the library by its actual name in the methodology footer. The mismatch Codex worries about resolves at the surface where the operator looks (skill-level report), not at the library name.

**Hold 2 — Skill subroutine count stays at two, per skill-shape contract.** Codex's "thin wrapper… one `validation/run-content-quality` subroutine" understates the skill-shape contract's requirements. The contract requires a whole-skill/default route when `handoff.subroutines` is omitted from the dispatch (`.claude/workflow/skill-shape-contract.md`). Round 1 specified two subroutines: `subroutines/validation/run-content-quality.md` (the selected-subroutine route) and `subroutines/phases/whole-skill-default.md` (the local-planning route). That is the minimum the skill-shape contract permits, not an expansion. The "thin wrapper" framing is consistent with the implementation, but the count is two, not one. No fork; just precision.

**Already-agreed (Codex restates, no new pressure):** Threshold source of truth (rule frontmatter is authority, `INDEX.md` is inventory, drift verifier closes the loop); halt-on-config-error for blocking-selected uncalibrated rules; blueprint scope limited to the three `write-content` website blueprints; TypeScript/Bun runtime; deterministic, read-only validator; fixes route through `_shared/subroutines/targeted/apply-change.md`.

**Net effect on the recommended direction after Round 2:**

1. Library named `humanizer-validator`; durable doc heading reads "Humanizer + Paragraph Structure Validator" (Round 2 refinement).
2. Validator's rule modules live as adapters under `kit/rules/<rule-id>.yaml` that cite the contract file; no edits to `humanizer-contract/rules/*.md` (Codex Round 2 concession adopted).
3. Pass-2 advisory rules deferred to a follow-up issue; v1 ships blocking surface only (Codex Round 2 concession adopted).
4. Safe-skip heuristics dropped; empty reasons fail per user requirement; no minimum-length or placeholder-like advisory (Codex Round 2 concession adopted).
5. `accept_all_and_advance` removed from skill handoff input shape; operator override happens at the checkpoint, recorded in checkpoint state and orchestrator log (Codex Round 2 concession adopted).
6. Skill structure: `SKILL.md` plus two subroutines (`validation/run-content-quality.md` and `phases/whole-skill-default.md`), the skill-shape contract minimum (Round 2 precision).
7. All Round 1 resolutions hold (Forks 2, 3, 5, 6, and the unchanged-from-Round-1 elements of Fork 1).

The synthesis surface narrows substantially. The remaining real fork is Fork 1 (library name); every other Round 1 fork has either resolved or collapsed to a one-line shape question.

## Addendum Log

- Independent planning position written from the imported portable seed report at `issues/P-draft-missing-quality-phase.md` (since deleted, content preserved in `planning/plan.md`) plus framework grounding through `.claude/docs/reference-index.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/workflow/orchestrator/mini-blueprint-plan.md`, `.claude/skills/write-content/SKILL.md`, `.claude/skills/write-content/subroutines/structure/paragraph-validation.md`, `.claude/skills/_shared/libraries/humanizer-contract/{INDEX,SKILL}.md`, `.claude/skills/test-verify/SKILL.md`, `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md`, and `.claude/workspaces/website/blueprints/local-business-website.md`. Forks A–F taken with explicit positions; forks G–I confirmed.
- Rebuttal addendum written against Codex's independent planning position only; Codex's rebuttal addendum was not read. Six forks addressed in order of consequence: library name, threshold source of truth, uncalibrated `density-capped` handling, pass-2 advisory inclusion, checkpoint duplication, blueprint scope. Two forks conceded to Codex (threshold source of truth, blueprint scope), two refined as merged (`density-capped` handling, checkpoint duplication), two held (library name, pass-2 advisory). Framework anchors cited inline: `.claude/skills/_shared/libraries/humanizer-contract/`, `.claude/docs/validation.md`, `.claude/docs/phase-lifecycle.md`, `.claude/workflow/skill-shape-contract.md`.
- Round 2 rebuttal written against Codex's rebuttal addendum at the user's explicit request for a deeper debate. Four concessions to Codex (pass-2 advisory deferred to follow-up, no frontmatter edits to humanizer-contract rule files, drop safe-skip reason heuristics, drop `accept_all_and_advance` from skill handoff), two holds with refinement (library name `humanizer-validator` with stronger durable doc heading; skill-shape minimum two subroutines), one already-agreed restatement (threshold source of truth, blueprint scope, halt-on-config-error). Remaining real fork narrows to library naming. Framework anchors cited inline: `.claude/docs/validation.md`, `.claude/docs/phase-lifecycle.md`, `.claude/workflow/skill-shape-contract.md`.
