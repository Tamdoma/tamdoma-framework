# Position

The approved planning brief at `../planning/plan.md` settled all thirteen forks; execution surface is fixed and the implementation phase's job is to translate the synthesized decisions into a concrete ordered build plan that fits the host codebase's existing TypeScript/Bun, partitioned-subroutine, and fixture-harness conventions. The plan touches six distinct artifact families (one shared library, one new peer skill, three blueprints, one writer-skill SKILL.md binding, reference-index + patterns.md doc updates, and `package.json` wiring) plus three verifier scripts (fixture verifier, rule-consistency/drift verifier, end-to-end harness). The work decomposes cleanly into eleven ordered workstreams with explicit dependency ordering: validator library → validator runtime → fixture harness → drift verifier → new skill → package.json wiring → write-content binding → reference-index → patterns.md → blueprints → end-to-end dry-run.

The four implementation calls that need explicit positions (because the planning synthesis fixed the shape but not the build mechanics):

1. **Validator CLI shape: single-file in, single-file out per invocation; the skill aggregates.** A batch CLI tempts the validator to grow stateful concerns (aggregation, summary, file ordering) that belong at the skill level. Keep the validator stateless. The skill's `validation/run-content-quality` subroutine enumerates `**/*.md` under the writer's deliverable directory, shells out to the validator per file via Bash, and aggregates the per-file JSON outputs into the operator report. Bun process spawn is sub-100ms; 100 files is ~10s of overhead, acceptable for v1.
2. **Validator runtime uses the existing `sentence-splitter` and `js-yaml` dependencies already declared in `package.json`.** No new dependencies are added. `sentence-splitter` handles sentence tokenization for the paragraph-structure rule's "two or more long sentences ≥21 words" check. `js-yaml` parses both YAML frontmatter and the validator's `kit/rules/<rule-id>.yaml` adapter files. The markdown body parser is a hand-rolled scanner because the validator only needs three boundaries (YAML frontmatter end, `<!-- METADATA -->` marker, fenced code blocks).
3. **Drift verifier runs as a standalone `bun run validators:rule-consistency` script wired into `framework:verify`.** Three checks: (a) every validator adapter under `kit/rules/*.yaml` cites a `rule_id` that exists in `humanizer-contract/INDEX.md` or is the paragraph-structure rule; (b) every adapter's threshold matches the cited `humanizer-contract/rules/<rule-id>.md` rule file's `threshold.*` frontmatter; (c) every `humanizer-contract/INDEX.md` row's `severity` and `binds_to_pass` matches the underlying rule file's frontmatter. Halts non-zero on any drift. This is the durable consistency contract the planning synthesis required.
4. **Blueprint edits land in one commit per blueprint, in dependency order: library + skill first, package.json + reference-index + patterns.md + write-content binding second, blueprints last.** This minimizes the merge-conflict window against in-flight blueprint work and lets each commit be independently revertable if the orchestrator dry-run surfaces a regression. The `content-writing-execution: checkpoint: false` flip happens in the same commit as the `content-quality-check` phase insertion for each blueprint, atomically per file, so no blueprint is ever in a "two back-to-back checkpoints" intermediate state on disk.

The TypeScript/Bun module structure inside the validator library mirrors the `.claude/skills/test-audit-pbn-network/` precedent (`.claude/skills/test-audit-pbn-network/SKILL.md`): top-level `scripts/` for entry points, `kit/` for fixtures and rule adapters, no separate `libraries/` subfolder because the validator is itself the library. The new `test-content-quality` skill mirrors the same precedent's catalog-driven SKILL.md plus partitioned subroutines plus `test/run-fixtures.ts` shape; `package.json` gets a `test:content-quality` script that points at `test/run-fixtures.ts` exactly like the existing `test:audit-pbn-network` script (`package.json` line 20). The end-to-end verifier follows the existing `test-satellite-network-blueprint.ts` pattern (`.claude/workflow/scripts/test-satellite-network-blueprint.ts` — invoked from `framework:verify`).

# Recommended Direction

## Workstream 1: Validator library scaffold (`.claude/skills/_shared/libraries/humanizer-validator/`)

Files created:

```
.claude/skills/_shared/libraries/humanizer-validator/
├── SKILL.md                         # Heading: "Humanizer + Paragraph Structure Validator"; lists rule families
├── INDEX.md                         # Inventory of validator rule adapters; humanizer + paragraph-structure peers
├── scripts/
│   ├── run-validator.ts             # Single-file CLI entry point
│   ├── lib/
│   │   ├── markdown-body.ts         # Body extraction between frontmatter and <!-- METADATA -->
│   │   ├── paragraph-splitter.ts    # Paragraph + sentence segmentation with line tracking
│   │   ├── rule-loader.ts           # Loads kit/rules/*.yaml adapter files
│   │   ├── rule-runner.ts           # Per-rule execution; emits violations[] + skipped[]
│   │   ├── skip-marker.ts           # <!-- pv-skip: <reason> --> parser
│   │   └── report-emitter.ts        # JSON/YAML output formatter
│   ├── verify-validator-fixtures.ts # Runs validator against kit/fixtures and asserts verdicts
│   └── verify-rule-consistency.ts   # Drift verifier
├── kit/
│   ├── rules/                       # Validator's own adapter files (cite humanizer-contract)
│   │   ├── chatbot-artifacts.yaml
│   │   ├── knowledge-cutoff.yaml
│   │   ├── em-dash.yaml
│   │   ├── banned-words.yaml
│   │   ├── formulaic-sentences.yaml
│   │   ├── promotional-tone.yaml
│   │   ├── vague-attribution.yaml
│   │   ├── hedging.yaml
│   │   ├── formatting-tells.yaml
│   │   └── paragraph-structure.yaml
│   └── fixtures/
│       ├── known-pass/<rule-id>/    # One pass fixture per rule
│       ├── known-fail/<rule-id>/    # One fail fixture per rule
│       └── safe-skip/               # valid-skip/, empty-reason/, no-following-paragraph/
```

The `SKILL.md` follows the existing `humanizer-contract/SKILL.md` shape (mirrored-prose plus framework obligations) and the `INDEX.md` follows the existing `humanizer-contract/INDEX.md` two-table shape: a `## Rule Families` table at the top listing `humanizer` and `paragraph-structure` as peer families, then a per-rule row table beneath it.

Adapter file shape (`kit/rules/em-dash.yaml`):

```yaml
rule_id: em-dash
family: humanizer
contract_source: .claude/skills/_shared/libraries/humanizer-contract/rules/em-dash.md
severity: density-capped
binds_to_pass: 1
threshold:
  state: seeded
  per_thousand_words: 12
  per_paragraph: 2
pattern:
  type: character-density
  match: "—"  # em dash U+2014
  exceptions:
    - compound-date-range
```

The `contract_source` field is what the drift verifier checks. Threshold values are duplicated for runtime simplicity; the drift verifier guarantees they stay synchronized with the contract source.

The paragraph-structure adapter (`kit/rules/paragraph-structure.yaml`) has `family: paragraph-structure`, no `contract_source` (because the contract lives in `write-content/subroutines/structure/paragraph-validation.md`, which the synthesis declared off-limits for editing), and its own pattern shape:

```yaml
rule_id: paragraph-structure
family: paragraph-structure
contract_source: .claude/skills/write-content/subroutines/structure/paragraph-validation.md
severity: hard-fail
binds_to_pass: 1
threshold:
  state: seeded
  max_words_per_paragraph: 45
  long_sentence_word_threshold: 21
  max_long_sentences_per_paragraph: 1
```

## Workstream 2: Validator runtime (TypeScript/Bun)

`scripts/run-validator.ts` is a thin orchestrator:

```typescript
// scripts/run-validator.ts (sketch)
import { parseArgs } from "node:util";
import { extractBody } from "./lib/markdown-body";
import { splitParagraphs } from "./lib/paragraph-splitter";
import { loadRules } from "./lib/rule-loader";
import { runRules } from "./lib/rule-runner";
import { emitReport } from "./lib/report-emitter";

const { values, positionals } = parseArgs({
  options: {
    format: { type: "string", default: "json" },
    rules: { type: "string" },
    stdin: { type: "boolean" },
    quiet: { type: "boolean" }
  },
  allowPositionals: true
});

const filePath = values.stdin ? "<stdin>" : positionals[0];
const rules = loadRules(values.rules?.split(","));
const source = values.stdin ? await Bun.stdin.text() : await Bun.file(filePath).text();
const body = extractBody(source);            // strips frontmatter + metadata; tracks line offset
const paragraphs = splitParagraphs(body);    // returns Paragraph[] with line numbers
const { violations, advisory, skipped, halt } = runRules(rules, paragraphs);

if (halt) {
  emitReport({ result: "HALT", file: filePath, error: halt }, values.format);
  process.exit(2);
}

const report = { result: violations.length ? "FAIL" : "PASS", file: filePath, violations, advisory, skipped };
emitReport(report, values.format);
process.exit(report.result === "FAIL" ? 1 : 0);
```

Key behaviors locked in:

- **Body extraction (`markdown-body.ts`):** Find the closing `---` of YAML frontmatter; find the `<!-- METADATA -->` marker; return the slice between them with the line-offset of the first body line. If `<!-- METADATA -->` is absent, body extends to EOF. If frontmatter is absent, body starts at line 1.
- **Paragraph splitting (`paragraph-splitter.ts`):** Walk the body line-by-line tracking original line numbers. Maintain a "fenced code block" flag toggled by `` ``` ``. Outside fences: blank lines separate paragraphs; list items (`- `, `* `, `1. `) each become their own single-sentence paragraph (per the synthesis convention). Inside fences: skip entirely. Output `Paragraph[]` with `{ start_line, end_line, text, sentences }` where `sentences` comes from `sentence-splitter` (already a `package.json` dependency) with an abbreviation deny-list (`Inc.`, `Ltd.`, `e.g.`, `i.e.`, `Mr.`, `Dr.`, `vs.`).
- **Skip-marker handling (`skip-marker.ts`):** Detect `<!-- pv-skip: <reason> -->` on a standalone line immediately preceding a paragraph (no intervening non-blank lines). Trim the reason; empty reason → halt with `EMPTY_SKIP_REASON` and exit code 2. Skipped paragraphs record `{ line, reason }` in `skipped[]` and are excluded from rule evaluation. A skip marker without a following paragraph (e.g., end of file) is a halt with `EMPTY_SKIP_REASON` (same error class because the skip points at nothing).
- **Rule loading (`rule-loader.ts`):** Reads every `kit/rules/*.yaml`, optionally filtered by `--rules <ids>`. For each adapter with `severity: density-capped` and `binds_to_pass: 1`, verifies `threshold.state` is `seeded`. If a selected blocking density-capped rule has `state: requires-calibration`, halt before any rule runs with exit code 2 and a config-error message citing the offending rule (per the planning synthesis Fork 5).
- **Rule execution (`rule-runner.ts`):** For each rule, walk every paragraph, apply the rule's pattern, and emit `{ line, paragraph_excerpt, rule, evidence }` for each violation. The paragraph excerpt truncates at 12 words. Density-capped rules count matches per paragraph and per 1000 words across the file; a violation is recorded only when a threshold is exceeded. Pass-2 advisory rules are deferred to a follow-up issue per the planning synthesis (Fork 4); v1 ships none.
- **Report emission (`report-emitter.ts`):** Default `format: json`. `format: yaml` available via `--format yaml`. Sort `violations[]` by line ascending; group is not needed at the validator level because the file is the only group.

Exit codes (matching the synthesis Fork 5 + Fork 9):

- `0` = PASS (no blocking violations)
- `1` = FAIL (at least one blocking violation)
- `2` = config-error / parse-error / empty-skip-reason / usage-error (validator refused to produce a verdict)

## Workstream 3: Fixture corpus and fixture verifier

Per-rule fixture pairs under `kit/fixtures/known-pass/<rule-id>/` and `kit/fixtures/known-fail/<rule-id>/`. Each fixture is a single markdown file plus an `expected.json` carrying the expected validator output. The fixture verifier (`scripts/verify-validator-fixtures.ts`) loads every fixture, runs the validator, and asserts deep-equality with `expected.json` (modulo file-path field which is fixture-dependent).

Safe-skip fixtures under `kit/fixtures/safe-skip/`:

- `valid-skip/` — paragraph with violations preceded by a properly-reasoned skip marker. Expected: PASS with one `skipped[]` entry.
- `empty-reason/` — skip marker with empty reason. Expected: HALT with exit code 2 and `EMPTY_SKIP_REASON`.
- `no-following-paragraph/` — skip marker at end of file. Expected: HALT with exit code 2 and `EMPTY_SKIP_REASON` (same error class because the marker points at no paragraph).
- `whitespace-only-reason/` — skip marker reason is `  ` (whitespace). Expected: HALT (trim then check).

Edge-case fixtures:

- `metadata-boundary/` — file with violations inside `<!-- METADATA -->` block. Expected: PASS (validator does not read metadata).
- `fenced-code/` — file with em dashes inside ``` fences. Expected: PASS for em-dash rule.
- `list-paragraphs/` — file with list items that include long-sentence patterns. Expected: per-rule, list items each treated as single-sentence paragraphs.

The fixture verifier is wired into `framework:verify` (`package.json` script `validators:verify-fixtures` added; chained from `framework:verify`).

## Workstream 4: Drift verifier (`scripts/verify-rule-consistency.ts`)

Three sub-checks:

1. **Adapter → contract id mapping.** For every `kit/rules/*.yaml`, the `contract_source` path must exist on disk, the `rule_id` field in the adapter must match the cited rule file's `rule_id` frontmatter (or for `family: paragraph-structure`, must be the literal string `paragraph-structure`). Fail with structured error citing the adapter file and the missing/mismatched rule id.
2. **Threshold consistency.** For every adapter with `family: humanizer`, the `threshold` block must deep-equal the cited rule file's `threshold` frontmatter. Fail with structured diff citing the divergent keys.
3. **INDEX consistency.** Parse `humanizer-contract/INDEX.md`'s embedded YAML rule rows. For every row, verify the row's `severity` and `binds_to_pass` match the underlying `rules/<rule-id>.md` rule file's frontmatter. Fail when index metadata contradicts the rule file (the Doc/Code Tension the planning synthesis explicitly tracks).

Wired into `framework:verify` (`package.json` script `validators:rule-consistency` chained from `framework:verify`).

## Workstream 5: New peer skill (`.claude/skills/test-content-quality/`)

Files created:

```
.claude/skills/test-content-quality/
├── SKILL.md                                # Catalog-driven; mirrors test-audit-pbn-network shape
├── kit/
│   └── quickref.md                         # Per skill-shape-contract; one-page op cheat sheet
├── scripts/
│   ├── preflight.ts                        # Handoff validation and input checks
│   └── run-test-content-quality.ts         # Standalone CLI for local smoke testing
├── subroutines/
│   ├── phases/
│   │   └── whole-skill-default.md          # Local-planning fallback per skill-shape-contract
│   └── validation/
│       └── run-content-quality.md          # Main wrapper subroutine
└── test/
    ├── run-fixtures.ts                     # Fixture acceptance harness
    └── fixtures/
        ├── clean-deliverable/              # PASS case
        ├── humanizer-violations/           # FAIL case
        ├── paragraph-violations/           # FAIL case
        ├── mixed-with-safe-skip/           # PASS via per-violation override
        ├── empty-skip-reason/              # HALT EMPTY_SKIP_REASON
        └── uncalibrated-blocking-rule/     # HALT VALIDATOR_RUNTIME_FAIL
```

`SKILL.md` frontmatter (`.claude/workflow/skill-shape-contract.md`):

```yaml
---
name: test-content-quality
description: |
  Deterministic content-quality gate over write-content deliverables. Wraps
  humanizer-validator across every produced page, aggregates findings into a
  file-grouped operator report, and halts phase advancement on blocking
  violations. No automatic write-back; fixes route through targeted/apply-change.
version: "1.0.0"
_schema_version: "3.0.0"
model: opus
tools: Read, Glob, Grep, Bash
output-type: log
workspace: testing
context: fork
allowed-tools: [Read, Glob, Grep, Bash]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"
kit:
  quickref: kit/quickref.md
libraries:
  required: []
context_loading:
  mode: legacy_full
---
```

`## Subroutines` catalog (per `.claude/workflow/skill-shape-contract.md` requirements):

| id | purpose | use when | multi-fit | key inputs | key outputs |
|----|---------|----------|-----------|------------|-------------|
| `phases/whole-skill-default` | Run the default content-quality pass over a writer deliverable directory. | `handoff.subroutines` is empty and `handoff.inputs.deliverable_dir` is present. | ordered-only | `phase_handoff_path`, `deliverable_dir` | `report_path`, `log_path` |
| `validation/run-content-quality` | Run the validator across every produced page and emit the aggregated report. | Blueprint phase selects this target explicitly. | ordered-only | `phase_handoff_path`, `deliverable_dir`, `rules` (optional) | `report_path`, `log_path` |

`subroutines/validation/run-content-quality.md` body (sketch):

1. Read and validate the writer phase handoff JSON; halt with `INVALID_HANDOFF` if `deliverable_dir` is missing or non-existent.
2. Enumerate `**/*.md` under `deliverable_dir`, excluding `manifest.yaml`.
3. For each file, invoke `bun .claude/skills/_shared/libraries/humanizer-validator/scripts/run-validator.ts <file> --format json` via Bash. Capture exit code and stdout JSON.
4. Aggregate per-file results into a single in-memory report. Bucket by exit code: PASS files in one bucket, FAIL files in another, HALT exit-2 results escalate immediately.
5. Write `report.json` (machine-readable, all per-file results) and `report.md` (operator-facing, file-grouped, sorted) to the configured `deliverable_dir` output path under `.spec/workspaces/<name>/deliverables/testing/content-quality/<project>/`.
6. Halt with one of the four codes (`MISSING_INPUT`, `INVALID_HANDOFF`, `EMPTY_SKIP_REASON`, `VALIDATOR_RUNTIME_FAIL`) on the corresponding condition; otherwise emit PASS/FAIL based on aggregate.
7. On halt, quarantine the run directory to `08-content-quality.failed.<ISO>/` (peer convention from `test-audit-pbn-network` halt-rename).

`subroutines/phases/whole-skill-default.md`: identical body to `validation/run-content-quality.md`. The two-subroutine shape exists to satisfy the skill-shape contract's `whole-skill/default` requirement when `handoff.subroutines` is omitted; in practice the wire is the same. The catalog `purpose` differs so the local-planning instructions in `SKILL.md` know when to pick which target.

Aggregated `report.md` shape:

```markdown
# Content Quality Report
<workspace>/<project> · <ISO timestamp>

## Summary
- Total files: <N>
- Files with violations: <K>
- Total violations: <V>
- Violations by rule:
  - em-dash: <count>
  - banned-words: <count>
  - paragraph-structure: <count>
  - ...
- Total skipped paragraphs: <S>

## Failures by file

### <relative file path>

- line <N> | "<paragraph excerpt>" | rule: em-dash (per_paragraph: 3 > cap 2)
- line <M> | "<paragraph excerpt>" | rule: paragraph-structure (78 words, 2 long sentences)

#### Skipped paragraphs (<count>)
- line <P>: <reason>

---

(repeat per file)
```

The methodology footer cites `humanizer-validator` and `humanizer-contract` by their library names.

## Workstream 6: package.json wiring

Three new scripts added:

```json
"test:content-quality": "bun .claude/skills/test-content-quality/test/run-fixtures.ts",
"validators:verify-fixtures": "bun .claude/skills/_shared/libraries/humanizer-validator/scripts/verify-validator-fixtures.ts",
"validators:rule-consistency": "bun .claude/skills/_shared/libraries/humanizer-validator/scripts/verify-rule-consistency.ts",
```

`framework:verify` chain extended:

```json
"framework:verify": "bun run hooks:verify && bun .claude/hooks/tests/test-workspace-paths.ts && bun run contracts:verify && bun run skills:scan && bun run validators:rule-consistency && bun run validators:verify-fixtures && bun run test:content-quality && bun run integrations:verify && bun run test:satellite-network-blueprint",
```

The new verifiers slot between `skills:scan` and `integrations:verify`, matching the existing pattern of skill-shape checks before integration tests.

## Workstream 7: `write-content/SKILL.md` validation contract binding

A new section under `.claude/skills/write-content/SKILL.md`, inserted after the existing validation guidance (placement determined by reading the live SKILL.md during implementation):

```markdown
## Validation Contract

Production-blocking validation for `write-content` deliverables runs in the
peer phase `content-quality-check`, dispatched by skill
`.claude/skills/test-content-quality/`. The phase wraps the validator at
`.claude/skills/_shared/libraries/humanizer-validator/` over every produced
page (`**/*.md` under the writer's deliverable directory, excluding
`manifest.yaml`) and emits a file-grouped operator report.

The validator parses only the body between YAML frontmatter and the
`<!-- METADATA -->` marker. Fenced code blocks are excluded.

Operator overrides:

- **Per-violation:** add `<!-- pv-skip: <reason> -->` on a standalone line
  immediately preceding the offending paragraph in the markdown source.
  Empty reasons (after trim) cause the validator to halt with exit code 2.
- **Bulk:** approve the `content-quality-check` checkpoint with known
  failures. The override and rationale are recorded in checkpoint state
  and the orchestrator log. No `accept_all_and_advance` skill input exists.

Repairs route through `.claude/skills/_shared/subroutines/targeted/apply-change.md`
back to `write-content`. The validator never writes to deliverables.
```

Step 8a is not modified; sibling issue `P-draft-writing-not-humanized` owns draft-step changes.

## Workstream 8: Reference-index synchronization

Two rows added to `.claude/docs/reference-index.md`:

Under `## Shared`:

| Path | Purpose | Related docs |
|------|---------|--------------|
| `.claude/skills/_shared/libraries/humanizer-validator/` | Humanizer + Paragraph Structure Validator. Deterministic gate for humanizer-contract pass-1 rules and the paragraph-structure rule over writer-page deliverables. | `test-content-quality`, `humanizer-contract`, `.claude/docs/validation.md` |

Under `## Skills`:

| Path | Purpose | Related docs |
|------|---------|--------------|
| `.claude/skills/test-content-quality/` | Peer writer-phase verifier. Wraps `humanizer-validator` over every produced page, aggregates findings into a file-grouped operator report, and gates phase advancement on operator checkpoint. | `humanizer-validator`, `humanizer-contract`, `.claude/docs/validation.md` |

## Workstream 9: `patterns.md` "Writing Quality Check" section

A new section appended to `.claude/workflow/patterns.md`:

```markdown
## Writing Quality Check

Every blueprint that dispatches a writing skill (currently `write-content`)
should include a deterministic content-quality phase immediately after the
writer's IA-coverage verify slot and immediately before the next downstream
phase.

YAML phase entry shape:

    - name: content-quality-check
      skill: test-content-quality
      checkpoint: true
      subroutines:
        - validation/run-content-quality

The writer execution phase's `checkpoint: true` must flip to `checkpoint: false`
in the same commit so exactly one operator review moment exists between
content writing and the next downstream phase.

The validator is read-only; repairs route through `targeted/apply-change`.

Currently wired into:

- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`

Future blueprints that dispatch a writing skill inherit this convention.
```

## Workstream 10: Blueprint updates

Three blueprints, one commit each, in dependency order: local-business → national-brand → ecommerce. Each commit:

1. Insert a new phase entry between `content-writing-verify` and `design-system`.
2. Flip the existing `content-writing-execution: checkpoint: true` to `checkpoint: false`.
3. Update the `### Phase Index` table to include the new row.
4. Update the ASCII workflow diagram to show the new phase.
5. Update the `## User Checkpoints` list (remove the writing-execution checkpoint entry; add the content-quality-check entry).
6. Update the `## Skill Assignments` table to register `test-content-quality`.

Each blueprint commit can be independently reverted; the patterns.md entry and the new skill are already on disk when these commits land, so the blueprints reference live surfaces.

## Workstream 11: End-to-end verification

Three verification gates:

1. **`bun run framework:verify` exits 0.** All new fixture suites, the rule-consistency check, the validator fixtures, and the new skill's test fixtures pass. The existing skills:scan continues to pass (the new skill's SKILL.md conforms to the contract).
2. **Synthetic orchestrator dry-run.** Build a synthetic writer deliverable directory under `.spec/workspaces/website/deliverables/content-writing/test-fixture/` containing two pages: one clean, one with seeded em-dash density and paragraph-length violations. Dispatch `content-quality-check` against `local-business-website.md` via the orchestrator and verify the phase halts at the checkpoint, the `report.md` surfaces the seeded violations grouped per file, and an inline `<!-- pv-skip: <reason> -->` on the failing paragraph clears that one violation without affecting peers.
3. **Checkpoint sequence verification.** During the synthetic dry-run, confirm the operator encounters exactly one checkpoint between `content-writing-execution` and `design-system`, and it is the new `content-quality-check` phase. The flipped `content-writing-execution: checkpoint: false` does not stop the orchestrator.

# Risks

1. **Sentence tokenizer false positives on lists with embedded periods.** `sentence-splitter` is regex-based; list items like `1. Item one with multiple clauses.` may split internally. The paragraph splitter compensates by treating each list item as a single-sentence paragraph (the synthesis convention), but list items containing colons followed by sentence-shaped fragments could still trip the long-sentence rule. Mitigation: include a `list-paragraphs/` fixture covering this case; calibrate against it. Document the convention in the validator SKILL.md.

2. **Skip-marker line tracking drift.** Tracking original line numbers through frontmatter stripping plus fenced-code skipping plus paragraph splitting is fragile. Off-by-one errors in line numbers will make operator overrides target the wrong paragraph. Mitigation: every fixture's `expected.json` records the expected line number; line-precision regressions surface immediately. The body extractor returns `{ body, line_offset }` rather than just `body` so downstream code can map back.

3. **Drift verifier surfaces an existing Doc/Code Tension that the planning synthesis already tracks.** When the drift verifier first runs, `humanizer-contract/INDEX.md` still says `requires-calibration` for the density-capped rules while the rule files say `seeded`. The verifier will fail. Mitigation: the implementation work includes reconciling `humanizer-contract/INDEX.md` to match the rule files in the same change, recorded under the Doc/Code Tensions section of the planning brief. The reconciliation is a metadata fix in the index's embedded YAML rows; no rule prose changes. This stays inside the seed constraint ("Don't change humanizer-contract or paragraph-validation rule definitions") because the index's embedded YAML is index metadata, not rule definition.

4. **Blueprint edit merge conflicts against in-flight blueprint work.** Three blueprints, two changes per file (phase insertion + checkpoint flip). Mitigation: land blueprint commits last in the workstream order, one commit per blueprint, after the new skill is on disk. Each blueprint commit is independently revertable. Hold blueprint commits until immediately before merge to minimize conflict window.

5. **`framework:verify` runtime grows.** Three new verification gates plus the new skill's fixture suite add to CI runtime. The fixture corpus is small (one fixture per rule plus six safe-skip fixtures plus six skill-level fixtures); estimated 5-10 seconds of additional CI time. Mitigation: parallelism within Bun is acceptable but not required for v1; measure after landing and parallelize only if it crosses the 30-second threshold.

6. **Quarantine path collision.** Multiple failed runs in the same minute could produce the same `08-content-quality.failed.<ISO>/` directory name. Mitigation: include subsecond precision in the ISO timestamp (`<ISO>` includes `.<ms>`), matching the existing peer test-skill convention.

7. **Validator process-spawn cost on very large deliverables.** A 500-page deliverable would spawn 500 validator processes. Cumulative cost: ~50 seconds. Mitigation: not addressed in v1. If real consumer deliverables exceed 200 files, a follow-up issue adds a `--files <glob>` batch mode to the validator. Current consumer scale is well below this.

8. **Operator overrides recorded in checkpoint state need to land somewhere reachable.** The synthesis declared bulk override happens at the checkpoint approval surface, recorded in checkpoint state and the orchestrator log. The exact JSON shape of the recorded override is not in the planning brief and must be defined during implementation. Mitigation: align with the existing checkpoint state shape used by peer test-skills' checkpoints (verify against `test-audit-pbn-network` and `test-audit-deliverable` patterns); document in the new skill's SKILL.md and `kit/quickref.md`.

9. **Reference-index purpose-line drift.** The planning synthesis specified the purpose lines for both reference-index rows. Future edits to the validator's actual purpose (e.g., adding a new rule family in a follow-up issue) could drift the index purpose from reality. Mitigation: the drift verifier could be extended in a follow-up to check reference-index purpose lines against `SKILL.md` lead sentences; out of scope for this issue but a clear extension point.

10. **The patterns.md "Currently wired into" list needs maintenance discipline.** Listing the three blueprints inside patterns.md creates a maintenance touch when a fourth blueprint is added. Mitigation: a follow-up issue could generate the list from blueprint scans; for v1, the list is hand-maintained and the small blueprint count makes drift unlikely.

# Simpler Alternative

The simplest acceptable alternative collapses Workstreams 1-4 (validator library + adapters + fixtures + drift verifier) into one shared `_shared/libraries/humanizer-validator/scripts/run-validator.ts` plus inline-in-script rule definitions, no separate `kit/rules/*.yaml` adapter files, no drift verifier. The 9 humanizer-contract rules plus the paragraph-structure rule are hardcoded as TypeScript constants in the script. The validator still emits the same JSON output, the same exit codes, the same skip-marker semantics, and the same fixture corpus.

I reject this alternative for two reasons. First, hardcoding rules in TypeScript reproduces the exact failure mode this issue is fixing at one layer down: the validator's rule corpus would diverge silently from `humanizer-contract/rules/*.md` over time, because nothing forces synchronization. The drift verifier is the durable guarantee against that divergence. Second, the planning synthesis Fork 5 explicitly resolved threshold authority as "rule files are source of truth, INDEX.md is inventory, drift verifier closes the loop." Removing the adapter files removes the drift verifier's input surface and breaks the resolution. The alternative is two-thirds simpler in lines of code but loses the durability the synthesis paid for.

A milder simpler alternative defers the patterns.md "Currently wired into" maintenance discipline by removing the explicit blueprint list and instead pointing at a `git grep "skill: test-content-quality"` instruction. This trades one paragraph of doc for a recurring lookup. I lean toward keeping the explicit list because the blueprint count is small (three), drift over time is unlikely (the synthesis defers landing-page and pitch blueprints to a separate authorized issue), and a hand-maintained list is more discoverable than a grep instruction.

# Checklist

### Workstream 1: Validator library scaffold

- [ ] Create `.claude/skills/_shared/libraries/humanizer-validator/` directory tree per the structure in the Recommended Direction.
- [ ] Write `SKILL.md` heading "Humanizer + Paragraph Structure Validator" with two `## Rule Families` table rows: `humanizer` (cites `humanizer-contract`) and `paragraph-structure` (cites `write-content/subroutines/structure/paragraph-validation.md`).
- [ ] Write `INDEX.md` mirroring `humanizer-contract/INDEX.md` two-table shape: `## Rule Families` and `## Rules` (one row per adapter).
- [ ] Create empty `scripts/`, `scripts/lib/`, `kit/rules/`, `kit/fixtures/known-pass/`, `kit/fixtures/known-fail/`, `kit/fixtures/safe-skip/` subfolders.

### Workstream 2: Validator runtime

- [ ] Implement `scripts/lib/markdown-body.ts`: extract body between YAML frontmatter end and `<!-- METADATA -->` marker; return `{ body, line_offset }`.
- [ ] Implement `scripts/lib/paragraph-splitter.ts`: walk body line-by-line, toggle fenced-code-block flag on `` ``` ``, treat blank lines as paragraph separators, treat list items as single-sentence paragraphs, use `sentence-splitter` with the abbreviation deny-list inside non-list paragraphs.
- [ ] Implement `scripts/lib/skip-marker.ts`: regex-detect `<!-- pv-skip: <reason> -->` on a standalone line, trim reason, emit `EMPTY_SKIP_REASON` halt on empty/whitespace-only/no-following-paragraph cases.
- [ ] Implement `scripts/lib/rule-loader.ts`: load every `kit/rules/*.yaml`, optionally filter by `--rules`, halt with config-error if any blocking density-capped adapter has `threshold.state != seeded`.
- [ ] Implement `scripts/lib/rule-runner.ts`: per-rule execution, per-paragraph evaluation, density counting per paragraph + per 1000 words, emit `violations[]` with `{ line, paragraph_excerpt (12-word truncation), rule, evidence }`.
- [ ] Implement `scripts/lib/report-emitter.ts`: JSON default; YAML via `--format yaml`; sort `violations[]` by line.
- [ ] Implement `scripts/run-validator.ts` CLI: positional file argument, `--format`, `--rules`, `--stdin`, `--quiet` flags. Exit codes 0/1/2.
- [ ] Write each of the 9 humanizer rule adapters under `kit/rules/<rule-id>.yaml`. Cite the corresponding `humanizer-contract/rules/<rule-id>.md` in `contract_source`. Duplicate threshold values from the rule file frontmatter.
- [ ] Write the paragraph-structure adapter under `kit/rules/paragraph-structure.yaml`. Cite `write-content/subroutines/structure/paragraph-validation.md`.

### Workstream 3: Fixture corpus and fixture verifier

- [ ] Build `kit/fixtures/known-pass/<rule-id>/` with one passing markdown sample per rule plus `expected.json`.
- [ ] Build `kit/fixtures/known-fail/<rule-id>/` with one failing markdown sample per rule plus `expected.json`.
- [ ] Build `kit/fixtures/safe-skip/{valid-skip,empty-reason,no-following-paragraph,whitespace-only-reason}/` with fixtures and `expected.json`.
- [ ] Build `kit/fixtures/{metadata-boundary,fenced-code,list-paragraphs}/` edge cases.
- [ ] Implement `scripts/verify-validator-fixtures.ts`: load every fixture, run validator, deep-equal vs `expected.json` (ignoring file-path field). Exit non-zero on any mismatch.

### Workstream 4: Drift verifier

- [ ] Implement `scripts/verify-rule-consistency.ts` with three sub-checks: adapter → contract id mapping, threshold consistency, INDEX.md row consistency.
- [ ] Reconcile `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` embedded YAML rule rows to match the underlying `rules/<rule-id>.md` frontmatter. This is a metadata fix only; no rule prose changes. The Doc/Code Tension recorded in `planning/plan.md` is resolved by this step.

### Workstream 5: New peer skill

- [ ] Create `.claude/skills/test-content-quality/` directory tree.
- [ ] Write `SKILL.md` with the frontmatter, subroutine catalog, dispatch block, purpose, input, and process sections per the Recommended Direction.
- [ ] Write `kit/quickref.md` operator cheat sheet (handoff inputs, halt codes, override mechanics, report location).
- [ ] Write `subroutines/phases/whole-skill-default.md` for the local-planning fallback path.
- [ ] Write `subroutines/validation/run-content-quality.md` as the main wrapper subroutine with the 7-step body in the Recommended Direction.
- [ ] Implement `scripts/preflight.ts` (handoff validation, input file checks).
- [ ] Implement `scripts/run-test-content-quality.ts` (standalone CLI for smoke testing).
- [ ] Build `test/fixtures/{clean-deliverable,humanizer-violations,paragraph-violations,mixed-with-safe-skip,empty-skip-reason,uncalibrated-blocking-rule}/` with paired `expected.json`.
- [ ] Implement `test/run-fixtures.ts` acceptance harness asserting each fixture's expected verdict and halt code.

### Workstream 6: package.json wiring

- [ ] Add `test:content-quality` script pointing at `.claude/skills/test-content-quality/test/run-fixtures.ts`.
- [ ] Add `validators:verify-fixtures` script pointing at the validator's fixture verifier.
- [ ] Add `validators:rule-consistency` script pointing at the drift verifier.
- [ ] Extend `framework:verify` chain to run `validators:rule-consistency`, `validators:verify-fixtures`, and `test:content-quality` between `skills:scan` and `integrations:verify`.

### Workstream 7: write-content/SKILL.md validation contract

- [ ] Read the live `.claude/skills/write-content/SKILL.md` to locate the correct insertion point for the new `## Validation Contract` section.
- [ ] Insert the section text per the Recommended Direction.
- [ ] Verify the existing Step 8a paragraph-validation reference is unchanged.

### Workstream 8: Reference-index synchronization

- [ ] Add the validator-library row under `## Shared` in `.claude/docs/reference-index.md`.
- [ ] Add the test-content-quality row under `## Skills` in `.claude/docs/reference-index.md`.

### Workstream 9: patterns.md update

- [ ] Append the "Writing Quality Check" section to `.claude/workflow/patterns.md` per the Recommended Direction. Include the YAML phase entry shape and the three currently-wired blueprints.

### Workstream 10: Blueprint updates (three commits, one per blueprint, in order)

- [ ] **Commit A — `local-business-website.md`:**
  - [ ] Insert `content-quality-check` phase entry between `content-writing-verify` and `design-system`.
  - [ ] Flip `content-writing-execution: checkpoint: false`.
  - [ ] Update `### Phase Index` table.
  - [ ] Update ASCII workflow diagram.
  - [ ] Update `## User Checkpoints` list.
  - [ ] Update `## Skill Assignments` table.
- [ ] **Commit B — `national-brand-website.md`:** same six edits.
- [ ] **Commit C — `ecommerce-website.md`:** same six edits.

### Workstream 11: End-to-end verification

- [ ] Run `bun run framework:verify`. Confirm exit code 0.
- [ ] Build a synthetic writer deliverable under `.spec/workspaces/website/deliverables/content-writing/test-fixture/` with one clean page and one violation-seeded page.
- [ ] Dispatch `content-quality-check` against `local-business-website.md` via the orchestrator. Confirm the phase halts at the checkpoint, the report surfaces the seeded violations grouped per file with line numbers, an inline safe-skip clears one violation, and bulk approval at the checkpoint advances the orchestrator.
- [ ] Confirm exactly one operator checkpoint exists between `content-writing-execution` and `design-system`, and it is the new `content-quality-check` phase.
- [ ] Confirm the existing `admin-design-mini-blueprint` mechanism still works as a safety valve for any in-flight projects not yet refreshed.

## Rebuttal Addendum

I write this rebuttal against Codex's independent implementation position only. I have not read Codex's rebuttal addendum.

Both positions converge heavily because the planning synthesis fixed thirteen forks and left the implementation phase with mechanics only. Codex and I agree on every load-bearing call: validator library path and TypeScript/Bun runtime, adapter YAML files under `kit/rules/` citing humanizer-contract rule files, drift verifier as the synchronization guarantee, individual rule files as threshold authority with `INDEX.md` as inventory, three-blueprint scope, `content-writing-execution: checkpoint: false` flip in the same edit as the new phase, `<!-- pv-skip: <reason> -->` per-paragraph with empty-reason halt and exit code 2, no automatic write-back, and the four downstream doc updates (write-content SKILL.md binding, reference-index entries, patterns.md "Writing Quality Check" section, package.json wiring). We are in the same shape.

Three points in Codex's position sharpen mine. I concede each and update the recommended direction.

### Concession 1: Skip-marker-with-no-following-paragraph is a violation, not an `EMPTY_SKIP_REASON` halt

Codex flags a precision bug in my position. I lumped two distinct cases under one halt code:

- **Empty reason after trim** (`<!-- pv-skip: -->`, `<!-- pv-skip:  -->`): the operator wrote a skip marker without a reason. Per the planning synthesis Fork 9, this is a structural failure and must halt the validator with exit code 2 and a structured error citing the offending line.
- **Skip marker with no following paragraph** (e.g., skip marker at end of file, skip marker followed by another skip marker, skip marker followed by EOF after blank lines): the operator wrote a skip marker that points at nothing. This is not an empty-reason failure — the reason may be perfectly fine. It is a positional failure: the marker has no target.

Lumping these under a single `EMPTY_SKIP_REASON` halt code is misleading and makes operator error messages harder to interpret. Codex's framing — "report it as a structured violation rather than silently accepting it" — is sharper. The merged path: empty reasons remain `EMPTY_SKIP_REASON` halts with exit code 2; orphan skip markers (no following paragraph) emit a `violations[]` entry with rule id `skip-marker-no-target` and contribute to FAIL with exit code 1. The validator never silently accepts an orphan marker; the failure surface is just an ordinary blocking violation rather than a halt because the orphan is a finding about the document, not a refusal to validate it (`.claude/docs/validation.md`).

I update Workstream 2's skip-marker handling and Workstream 3's safe-skip fixtures: the `no-following-paragraph/` fixture's `expected.json` now shows a FAIL with a `skip-marker-no-target` violation rather than a HALT.

### Concession 2: Drift fixtures are a separate fixture category

My fixture corpus listed three categories (`known-pass/`, `known-fail/`, `safe-skip/`) plus three edge-case directories (`metadata-boundary/`, `fenced-code/`, `list-paragraphs/`). Codex's checklist names "drift fixtures" as a peer category I did not call out explicitly. The drift verifier needs its own fixture inputs to prove it catches the failure modes it claims to catch: intentionally-drifted `INDEX.md` row vs rule file, intentionally-drifted adapter threshold vs rule file, intentionally-broken adapter `contract_source` reference. Without those fixtures, the drift verifier is untested and could ship a false-PASS.

Concession adopted: add a `kit/fixtures/drift/` category with three subdirectories — `index-vs-rule/`, `adapter-vs-rule/`, `adapter-bad-contract-source/` — each holding a snapshot of the relevant files in their drifted state plus an `expected-error.json` recording the drift verifier's expected failure shape. Workstream 4's checklist gains the corresponding fixture-build step before the drift verifier implementation step, so the verifier is tested against known-bad inputs from the first run.

### Concession 3: `implementation/plan.md` rewrite is a workflow prerequisite, not an implementation step

Codex's first checklist item is: "Rewrite `implementation/plan.md` from placeholder scaffolding into an executable implementation plan before running implementation." My position acknowledged the file is a stub but treated the rewrite as inherent to the implementation synthesis pass that happens after both consultants have written positions and rebuttals. Codex is right to call this out as the first step: `tamdoma-implement-issue` reads the implementation `plan.md` as its execution contract, and if that file is still a placeholder when implementation runs, the implementer has no instructions.

The implementation synthesis pass will rewrite `implementation/plan.md` from these two positions plus the rebuttal addendums. That is the standard `tamdoma-consult-issue` synthesis flow. So Codex's checklist item is correctly placed as a workflow prerequisite that the consult-issue workflow already handles — it is not a hand-execution step the implementer performs. I clarify the framing rather than concede: when the issue advances from `I-draft -> I-synth` and synthesis runs, `implementation/plan.md` becomes the executable plan automatically; `tamdoma-implement-issue` should only run after that synthesis lands and the issue advances to `I-ready`.

### Hold: Eleven-workstream presentation is load-bearing for the implementer

Codex's checklist is flatter — sixteen top-level checkboxes, no per-workstream grouping. Mine has eleven named workstreams with sub-checklists. This is a presentation choice, not a content fork; both encode the same work. I keep the eleven-workstream shape because the implementer (whichever side runs `tamdoma-implement-issue`) benefits from explicit dependency ordering (validator library → runtime → fixtures → drift verifier → new skill → wiring → docs → blueprints → verification). The workstreams map one-to-one onto commit boundaries, which makes the merge-conflict mitigation in Risk 4 concrete: one workstream, one commit, one revert-unit. Codex's flatter checklist makes commit boundaries implicit; mine makes them explicit. No content cost to keeping the granularity.

### Already-agreed (Codex restates, no fork)

- Validator parses only the body between YAML frontmatter and `<!-- METADATA -->`; ignores fenced code blocks.
- Hard-fail rules, density-capped rules with calibrated thresholds, threshold preflight (halt-on-config-error for blocking-selected uncalibrated rules), paragraph count checks, stable exit codes 0/1/2.
- Adapter YAML files cite humanizer-contract rule files; drift verifier proves the copy stays consistent.
- Skill wrapper validates handoff inputs, enumerates page markdown files under the declared `deliverable_dir`, never searches the project for content directories (`.claude/workflow/orchestrator.md`).
- No edits to `write-draft-landing-copy`, `write-draft-pitch-copy`, or their blueprints in this issue.
- The wrapper reports, never fixes; testing skills produce findings and remediation evidence, not mutations (`.claude/skills/_principles/principles-test.md`).

### Net effect on Claude's recommended direction

1. Workstream 2 skip-marker handling: orphan markers emit a `violations[]` entry with rule id `skip-marker-no-target` and FAIL with exit code 1; only empty reasons (after trim) halt with `EMPTY_SKIP_REASON` and exit code 2 (Codex concession adopted).
2. Workstream 3 fixture corpus: new `kit/fixtures/drift/{index-vs-rule,adapter-vs-rule,adapter-bad-contract-source}/` directories added before the drift verifier implementation step in Workstream 4 (Codex concession adopted).
3. The `safe-skip/no-following-paragraph/` fixture's `expected.json` updates from a HALT shape to a FAIL shape with the new violation rule id (Codex concession adopted).
4. Workflow note: `implementation/plan.md` becomes executable during the implementation synthesis pass; `tamdoma-implement-issue` only runs after `I-synth -> I-ready` (Codex clarification adopted, position unchanged).
5. All Round 1 resolutions hold; eleven-workstream breakdown remains the canonical ordering for commit boundaries.

The synthesis can move forward. The substantive disagreements are mechanics-level only; the durable architecture is unanimous.

## Addendum Log

- Independent implementation position written from the approved planning synthesis at `../planning/plan.md`, the implementation phase stub at `implementation/plan.md`, and live framework grounding through `.claude/workflow/skill-shape-contract.md`, `.claude/skills/_shared/libraries/humanizer-contract/rules/em-dash.md` (representative rule file frontmatter shape), `.claude/skills/test-audit-pbn-network/SKILL.md` (test-skill shape precedent), and `package.json` (existing scripts and dependencies). Did not read `implementation/codex.md`. Eleven workstreams proposed with explicit dependency ordering and per-workstream sub-checklists; ten risks identified with mitigations; one simpler alternative rejected with cited reason and one softer simpler alternative noted.
- Rebuttal addendum written against Codex's independent implementation position only; Codex's rebuttal addendum was not read. Three concessions adopted: orphan skip-marker emits a `skip-marker-no-target` violation rather than an `EMPTY_SKIP_REASON` halt; `kit/fixtures/drift/` added as a separate fixture category with three subdirectories so the drift verifier has tested inputs; `implementation/plan.md` rewrite is a workflow prerequisite handled by the implementation synthesis pass, not a hand-execution step. Eleven-workstream presentation held as more useful for commit-boundary granularity. Framework anchors cited inline: `.claude/docs/validation.md`, `.claude/workflow/orchestrator.md`, `.claude/skills/_principles/principles-test.md`.
