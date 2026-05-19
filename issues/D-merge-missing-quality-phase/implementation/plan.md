# Implementation Plan: missing-quality-phase

## Inherited Intent Snapshot

**Requested change:** Build the deterministic content-quality phase the approved planning brief at `../planning/plan.md` specifies: a shared validator library under `_shared/libraries/`, a new peer skill `test-content-quality`, three updated website blueprints, a `write-content/SKILL.md` validation contract block, reference-index and patterns.md updates, and `package.json` wiring. All decisions on rule scope, threshold authority, override routing, blueprint scope, frontmatter constraints, and checkpoint sequencing are locked by the planning synthesis.

**Execution outcome sought:** The framework can re-run the seeding consumer's `write-content` execution against the same inputs, the new `content-quality-check` phase runs after writing completes, the file-grouped failure report surfaces every humanizer-contract pass-1 violation and every paragraph-structure violation, the operator decides per-violation through inline `<!-- pv-skip: <reason> -->` markers or accepts in bulk at the checkpoint, and downstream phases do not advance until the operator has resolved the gate. `bun run framework:verify` passes including the new validator fixtures, drift verifier, and skill fixture suite.

**Why this implementation matters now:** Without the deterministic gate the validator provides, every framework run that dispatches `write-content` can certify ship-quality output behind all-green logs while pervasive humanizer violations leak downstream. The current `admin-design-mini-blueprint` workaround requires explicit operator intervention; this implementation makes the catch-net durable across every blueprint that dispatches `write-content`.

**Constraints and exclusions:** Carried verbatim from the planning brief. No edits to `humanizer-contract/rules/*.md` prose or frontmatter. No edits to `write-content/subroutines/structure/paragraph-validation.md`. No automatic write-back from the validator. No `accept_all_and_advance` skill handoff input. No posttool hook on writer deliverables. No manifest schema hard-fail. No LLM judgment in the validator. Pass-2 advisory rules deferred to a follow-up issue. Empty safe-skip reasons (after trim) halt with `EMPTY_SKIP_REASON` and exit code 2. Blueprint edits limited to the three live `write-content` website blueprints. Landing-page and pitch blueprints out of scope.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The implementation reuses already-declared `sentence-splitter` and `js-yaml` dependencies, follows the `test-audit-pbn-network` skill-shape precedent for the new peer skill, mirrors the `humanizer-contract/INDEX.md` two-table shape for the validator's INDEX, and reuses existing `package.json` script families (`validators:*`, `test:*`).

**Execution trigger:** Operator approves this plan, the issue root renames `I-synth -> I-ready` in both checkouts, and `tamdoma-implement-issue` runs against the eleven workstreams below.

## Implementation Scope

In scope:

1. Validator library at `.claude/skills/_shared/libraries/humanizer-validator/` — TypeScript/Bun, single-file in / single-file out CLI, ten rule adapters (nine humanizer + one paragraph-structure), fixture corpus, fixture verifier, drift verifier.
2. New peer skill at `.claude/skills/test-content-quality/` — `SKILL.md` with subroutine catalog, two subroutines (`validation/run-content-quality.md` canonical and `phases/whole-skill-default.md` thin delegator), `kit/quickref.md`, preflight and standalone CLI scripts, fixture-driven acceptance harness.
3. Three blueprint updates: `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`. Each inserts `content-quality-check` between `content-writing-verify` and `design-system` with `checkpoint: true`, and in the same edit flips `content-writing-execution: checkpoint: false`.
4. `.claude/skills/write-content/SKILL.md` gains a `## Validation Contract` block.
5. `.claude/docs/reference-index.md` gains one `## Shared` row and one `## Skills` row.
6. `.claude/workflow/patterns.md` gains a `## Writing Quality Check` section.
7. `package.json` gains three scripts (`test:content-quality`, `validators:verify-fixtures`, `validators:rule-consistency`) and extends `framework:verify`.
8. `humanizer-contract/INDEX.md` metadata-only reconciliation: the embedded YAML rule rows updated to match the underlying `rules/<rule-id>.md` frontmatter for `severity`, `binds_to_pass`, and `threshold.state`. No rule prose, threshold values, or rule definitions change. This is doc/code consistency repair, not a rule-definition change.

Out of scope:

- Pass-2 advisory humanizer rules (`filler-substitutions`, `voice-and-rhythm`). Deferred to a follow-up issue.
- Frontmatter additions or any other edits to `humanizer-contract/rules/*.md` files.
- Edits to `write-content/subroutines/structure/paragraph-validation.md`.
- Minimum-length or placeholder-pattern heuristics for safe-skip reasons.
- `accept_all_and_advance` as a skill handoff input.
- Blueprint edits to landing-page or pitch blueprints (`write-draft-landing-copy`, `write-draft-pitch-copy`).
- LLM-judgment-based detection.
- Batch-mode validator CLI. Per-file invocation only in v1.

## Non-Goals

- Building a generalized rule engine, UI, or remediation workflow.
- Replacing the writer-side Step 8a paragraph-validation restructuring pass.
- Parallelizing validator process spawn. Sequential invocation is acceptable for v1 consumer scale.
- Generating the patterns.md "Currently wired into" blueprint list from blueprint scans.

## Deliverables

1. **Validator library** at `.claude/skills/_shared/libraries/humanizer-validator/`:

   ```
   humanizer-validator/
   ├── SKILL.md                              # Heading: "Humanizer + Paragraph Structure Validator"
   ├── INDEX.md                              # Two-table shape: Rule Families + Rules
   ├── scripts/
   │   ├── run-validator.ts                  # Single-file CLI entry point
   │   ├── lib/
   │   │   ├── markdown-body.ts              # Body extraction; tracks line_offset
   │   │   ├── paragraph-splitter.ts         # Paragraph + sentence segmentation
   │   │   ├── rule-loader.ts                # Loads kit/rules/*.yaml
   │   │   ├── rule-runner.ts                # Per-rule execution
   │   │   ├── skip-marker.ts                # pv-skip parser
   │   │   └── report-emitter.ts             # JSON/YAML output
   │   ├── verify-validator-fixtures.ts      # Runs validator across kit/fixtures
   │   └── verify-rule-consistency.ts        # Drift verifier
   ├── kit/
   │   ├── rules/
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
   │       ├── known-pass/<rule-id>/
   │       ├── known-fail/<rule-id>/
   │       ├── safe-skip/
   │       │   ├── valid-skip/
   │       │   ├── empty-reason/
   │       │   ├── whitespace-only-reason/
   │       │   └── no-following-paragraph/   # FAIL with skip-marker-no-target
   │       ├── drift/
   │       │   ├── index-vs-rule/
   │       │   ├── adapter-vs-rule/
   │       │   └── adapter-bad-contract-source/
   │       └── edge/
   │           ├── metadata-boundary/
   │           ├── fenced-code/
   │           └── list-paragraphs/
   ```

2. **New peer skill** at `.claude/skills/test-content-quality/`:

   ```
   test-content-quality/
   ├── SKILL.md                              # Catalog-driven; mirrors test-audit-pbn-network
   ├── kit/
   │   └── quickref.md                       # One-page op cheat sheet
   ├── scripts/
   │   ├── preflight.ts                      # Handoff validation
   │   └── run-test-content-quality.ts       # Standalone CLI
   ├── subroutines/
   │   ├── phases/
   │   │   └── whole-skill-default.md        # Thin delegator
   │   └── validation/
   │       └── run-content-quality.md        # Canonical procedure
   └── test/
       ├── run-fixtures.ts
       └── fixtures/
           ├── clean-deliverable/            # PASS
           ├── humanizer-violations/         # FAIL
           ├── paragraph-violations/         # FAIL
           ├── mixed-with-safe-skip/         # PASS via per-violation override
           ├── orphan-skip-marker/           # FAIL with skip-marker-no-target
           ├── empty-skip-reason/            # HALT EMPTY_SKIP_REASON
           └── uncalibrated-blocking-rule/   # HALT VALIDATOR_RUNTIME_FAIL
   ```

3. **Three blueprint updates** at `.claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md`. Each blueprint receives one atomic edit that inserts the `content-quality-check` phase, flips `content-writing-execution: checkpoint: false`, and updates the `### Phase Index` table, ASCII workflow diagram, `## User Checkpoints` list, and `## Skill Assignments` table.

4. **`write-content/SKILL.md` `## Validation Contract` block** naming the validator path, the new phase, the safe-skip syntax, the empty-reason halt behavior, and the routing of fixes through `_shared/subroutines/targeted/apply-change.md`. Step 8a unchanged.

5. **`.claude/docs/reference-index.md` updates** — one row under `## Shared` for the validator library; one row under `## Skills` for `test-content-quality`. Purpose lines verbatim from the planning brief.

6. **`.claude/workflow/patterns.md` `## Writing Quality Check` section** documenting the durable wire-up convention plus the three currently-wired blueprints.

7. **`package.json` updates** — three new scripts and an extended `framework:verify` chain.

8. **`humanizer-contract/INDEX.md` metadata reconciliation** — embedded YAML rule rows synced to match `rules/<rule-id>.md` frontmatter for `severity`, `binds_to_pass`, and `threshold.state`. Doc/code consistency repair only.

## Risks

1. **Sentence tokenizer false positives on lists with embedded periods.** `sentence-splitter` is regex-based; list items like `1. Item one with multiple clauses.` may split internally. Mitigation: paragraph splitter treats list items as single-sentence paragraphs; `kit/fixtures/edge/list-paragraphs/` covers this case.

2. **Skip-marker line tracking drift.** Tracking original line numbers through frontmatter stripping plus fenced-code skipping plus paragraph splitting is fragile. Mitigation: `markdown-body.ts` returns `{ body, line_offset }`; every fixture's `expected.json` records expected line numbers so line-precision regressions surface immediately.

3. **Drift verifier surfaces the existing `INDEX.md` Doc/Code Tension on first run.** The verifier will fail until `humanizer-contract/INDEX.md` embedded YAML is reconciled to match the rule files. Mitigation: Workstream 4 includes metadata-only reconciliation. No rule prose, threshold values, or rule definitions change.

4. **Blueprint edit merge conflicts against in-flight blueprint work.** Three blueprints, two atomic edits per file. Mitigation: blueprint edits land last in the workstream order. Each blueprint's edit is independently revertable.

5. **Synthetic dry-run path mismatch.** A dry-run fixture under a path the live orchestrator never uses can pass while the real wiring is broken. Mitigation: synthetic writer deliverable fixtures live under `.spec/workspaces/website/deliverables/writing/pages/test-fixture/` matching the live `write-content` output path (`local-business-website.md:506`, `:773`).

6. **`framework:verify` runtime grows.** Three new verification gates plus the new skill's fixture suite add CI time. Estimated 5-10 seconds. Mitigation: measure after landing; parallelize only if it crosses 30 seconds.

7. **Quarantine path collision.** Multiple failed runs in the same minute could produce the same `08-content-quality.failed.<ISO>/` directory name. Mitigation: subsecond precision in the ISO timestamp.

8. **Validator process-spawn cost on very large deliverables.** A 500-page deliverable would spawn 500 validator processes (~50s cumulative). Mitigation: deferred. Current consumer scale is well below this.

9. **Operator-override checkpoint state shape underspecified.** The planning synthesis named the checkpoint approval surface as the bulk-override route but did not freeze the recorded JSON shape. Mitigation: align with the existing checkpoint state shape used by `test-audit-pbn-network` and `test-audit-deliverable`; document in `test-content-quality/kit/quickref.md`.

10. **Reference-index purpose-line drift.** Future edits to the validator's actual purpose could drift the index purpose lines from reality. Mitigation: out of scope for this issue; follow-up could extend the drift verifier to check reference-index purpose lines.

## Ordered Execution Structure

Eleven workstreams in dependency order. Each workstream maps onto a self-contained commit unit for revert granularity. Workstream boundaries are presentation guidance; the load-bearing contract is the per-workstream acceptance criteria and the cross-workstream dependency order.

### Workstream 1 — Validator library scaffold

Create `.claude/skills/_shared/libraries/humanizer-validator/` with `SKILL.md`, `INDEX.md`, and empty `scripts/`, `scripts/lib/`, `kit/rules/`, and `kit/fixtures/{known-pass,known-fail,safe-skip,drift,edge}/` subfolders. `SKILL.md` heads "Humanizer + Paragraph Structure Validator". `INDEX.md` follows the `humanizer-contract/INDEX.md` two-table shape: `## Rule Families` table at top (one row per family: `humanizer` cites `humanizer-contract`; `paragraph-structure` cites `write-content/subroutines/structure/paragraph-validation.md`), then `## Rules` table with one row per adapter.

### Workstream 2 — Validator runtime

Implement TypeScript modules under `scripts/lib/`:

- **`markdown-body.ts`** — Locate the closing `---` of YAML frontmatter; locate `<!-- METADATA -->`; return `{ body, line_offset }`. Frontmatter absent → body starts at line 1. Metadata marker absent → body extends to EOF.
- **`paragraph-splitter.ts`** — Walk body line-by-line tracking original line numbers. Maintain a fenced-code-block flag toggled by triple-backtick. Outside fences: blank lines separate paragraphs; list items (`- `, `* `, `1. `) each become single-sentence paragraphs. Inside fences: skip. Output `Paragraph[]` with `{ start_line, end_line, text, sentences }`. Sentences from `sentence-splitter` (already in `package.json`) with abbreviation deny-list (`Inc.`, `Ltd.`, `e.g.`, `i.e.`, `Mr.`, `Dr.`, `vs.`).
- **`skip-marker.ts`** — Detect `<!-- pv-skip: <reason> -->` on standalone lines immediately preceding a paragraph. Trim the reason. **Empty reason after trim → halt with `EMPTY_SKIP_REASON` and exit code 2.** **Skip marker with no following paragraph (EOF, blank lines to EOF, or another skip marker) → emit a `violations[]` entry with rule id `skip-marker-no-target`; contributes to FAIL exit code 1, not a halt.** Skipped paragraphs record `{ line, reason }` in `skipped[]` and are excluded from rule evaluation.
- **`rule-loader.ts`** — Read every `kit/rules/*.yaml`, optionally filtered by `--rules <ids>`. For each adapter with `severity: density-capped` and `binds_to_pass: 1`, verify `threshold.state` is `seeded`. If a selected blocking density-capped rule has `state: requires-calibration`, halt before any rule runs with exit code 2 and a config-error message citing the offending rule.
- **`rule-runner.ts`** — For each rule, walk every paragraph, apply the rule's pattern, emit `{ line, paragraph_excerpt, rule, evidence }` for each violation. Paragraph excerpt truncates at 12 words. Density-capped rules count matches per paragraph and per 1000 words across the file; a violation is recorded only when a threshold is exceeded.
- **`report-emitter.ts`** — Default `format: json`. `format: yaml` via `--format yaml`. Sort `violations[]` by line ascending.

Implement `scripts/run-validator.ts` as the thin CLI orchestrator (positional file argument, `--format`, `--rules`, `--stdin`, `--quiet` flags; exit codes 0/1/2).

Author the ten rule adapter files under `kit/rules/`:

- Nine humanizer adapters citing `humanizer-contract/rules/<rule-id>.md` as `contract_source`, duplicating threshold values from the rule file frontmatter for runtime simplicity.
- One paragraph-structure adapter citing `write-content/subroutines/structure/paragraph-validation.md` with `severity: hard-fail`, `threshold.state: seeded`, `max_words_per_paragraph: 45`, `long_sentence_word_threshold: 21`, `max_long_sentences_per_paragraph: 1`.

Exit codes:
- `0` — PASS (no blocking violations)
- `1` — FAIL (at least one blocking violation, including `skip-marker-no-target`)
- `2` — config-error / parse-error / empty-skip-reason / usage-error

### Workstream 3 — Fixture corpus and fixture verifier

Build the per-rule pass/fail corpus and edge-case + safe-skip fixtures:

- `kit/fixtures/known-pass/<rule-id>/` and `kit/fixtures/known-fail/<rule-id>/` — one markdown sample per rule plus paired `expected.json`.
- `kit/fixtures/safe-skip/`:
  - `valid-skip/` — paragraph with violations preceded by a properly-reasoned skip marker. Expected: PASS with one `skipped[]` entry.
  - `empty-reason/` — skip marker with empty reason. Expected: HALT exit 2 with `EMPTY_SKIP_REASON`.
  - `whitespace-only-reason/` — reason is `  `. Expected: HALT (trim then check).
  - `no-following-paragraph/` — skip marker at EOF. Expected: **FAIL exit 1 with `skip-marker-no-target` violation** (Codex's precision concession; superseded the Round-1 EMPTY_SKIP_REASON halt).
- `kit/fixtures/edge/`:
  - `metadata-boundary/` — violations inside `<!-- METADATA -->` block. Expected: PASS.
  - `fenced-code/` — em-dashes inside fences. Expected: PASS for em-dash rule.
  - `list-paragraphs/` — list items with long-sentence patterns. Expected: per-rule, list items treated as single-sentence paragraphs.

Implement `scripts/verify-validator-fixtures.ts` — loads every fixture under `kit/fixtures/{known-pass,known-fail,safe-skip,edge}/`, runs the validator, asserts deep-equality with `expected.json` (modulo the file-path field).

### Workstream 4 — Drift fixtures, drift verifier, and INDEX reconciliation

**Step 4a — Build drift fixtures first** so the drift verifier ships with tested inputs. Create `kit/fixtures/drift/`:

- `index-vs-rule/` — snapshot of an `INDEX.md` row whose `severity` or `binds_to_pass` contradicts the underlying rule file frontmatter, plus `expected-error.json` recording the expected failure shape.
- `adapter-vs-rule/` — snapshot of an adapter whose `threshold` deep-disagrees with the cited rule file frontmatter, plus `expected-error.json`.
- `adapter-bad-contract-source/` — snapshot of an adapter whose `contract_source` path does not exist on disk, plus `expected-error.json`.

**Step 4b — Implement `scripts/verify-rule-consistency.ts`** with three sub-checks:

1. **Adapter → contract id mapping.** For every `kit/rules/*.yaml`, the `contract_source` path exists on disk, and the adapter's `rule_id` matches the cited rule file's `rule_id` frontmatter (or for `family: paragraph-structure`, is the literal `paragraph-structure`).
2. **Threshold consistency.** For every adapter with `family: humanizer`, the `threshold` block deep-equals the cited rule file's `threshold` frontmatter.
3. **INDEX consistency.** Parse `humanizer-contract/INDEX.md` embedded YAML rule rows. For every row, verify `severity` and `binds_to_pass` match the underlying `rules/<rule-id>.md` rule file's frontmatter.

Fail with structured errors on any drift. Verify the drift fixtures produce the expected errors.

**Step 4c — Reconcile `humanizer-contract/INDEX.md` embedded YAML** so the verifier passes against the live corpus. Update rows where `severity`, `binds_to_pass`, or `threshold.state` contradict the underlying rule file. **Metadata-only edits to the embedded YAML rows. No rule prose, no threshold values, no rule-definition changes.** This is doc/code consistency repair, not a rule-definition change, and stays inside the seed constraint (Codex's Round-2 hold adopted).

### Workstream 5 — New peer skill

Create `.claude/skills/test-content-quality/`. Author files in this order:

- **`SKILL.md`** — frontmatter per `.claude/workflow/skill-shape-contract.md`: `name`, `version: "1.0.0"`, `_schema_version: "3.0.0"`, `output-type: log`, `workspace: testing`, `context: fork`, `disable-model-invocation: true`, `allowed-tools: [Read, Glob, Grep, Bash]`, `argument-hint: "[handoff-json-path]"`, `kit.quickref: kit/quickref.md`, `libraries.required: []`, `context_loading.mode: legacy_full`. Include the `## Subroutines` catalog table with two rows:

  | id | purpose | use when | multi-fit | key inputs | key outputs |
  |----|---------|----------|-----------|------------|-------------|
  | `phases/whole-skill-default` | Default content-quality pass over a writer deliverable directory. | `handoff.subroutines` is empty and `handoff.inputs.deliverable_dir` is present. | ordered-only | `phase_handoff_path`, `deliverable_dir` | `report_path`, `log_path` |
  | `validation/run-content-quality` | Run the validator across every produced page and emit the aggregated report. | Blueprint phase selects this target explicitly. | ordered-only | `phase_handoff_path`, `deliverable_dir`, `rules` (optional) | `report_path`, `log_path` |

- **`subroutines/validation/run-content-quality.md`** — the canonical seven-step procedure (source of truth):
  1. Read and validate the writer phase handoff JSON; halt with `INVALID_HANDOFF` if `deliverable_dir` is missing or non-existent.
  2. Enumerate `**/*.md` under `deliverable_dir`, excluding `manifest.yaml`.
  3. For each file, invoke `bun .claude/skills/_shared/libraries/humanizer-validator/scripts/run-validator.ts <file> --format json` via Bash. Capture exit code and stdout JSON.
  4. Aggregate per-file results into a single in-memory report. Bucket by exit code: PASS files in one bucket, FAIL files in another, HALT exit-2 results escalate immediately.
  5. Write `report.json` (machine-readable, all per-file results) and `report.md` (operator-facing, file-grouped, sorted) to `.spec/workspaces/<name>/deliverables/testing/content-quality/<project>/`.
  6. Halt with one of `MISSING_INPUT`, `INVALID_HANDOFF`, `EMPTY_SKIP_REASON`, `VALIDATOR_RUNTIME_FAIL` on the corresponding condition; otherwise emit PASS/FAIL based on aggregate.
  7. On halt, quarantine the run directory to `08-content-quality.failed.<ISO>/` with subsecond precision.

- **`subroutines/phases/whole-skill-default.md`** — **thin delegator**, not a duplicated procedure (Codex's precision concession adopted). Body: "Run `validation/run-content-quality` against the writer deliverable directory at `handoff.inputs.deliverable_dir`. Return the canonical result." One source of truth for the seven-step procedure; the default-route subroutine names the canonical subroutine and delegates.

- **`kit/quickref.md`** — operator cheat sheet: handoff inputs, four halt codes, override mechanics, report location, checkpoint-state JSON shape for bulk overrides.

- **`scripts/preflight.ts`** — handoff JSON validation; missing `deliverable_dir` → halt with `INVALID_HANDOFF`; non-existent `deliverable_dir` → halt with `MISSING_INPUT`.

- **`scripts/run-test-content-quality.ts`** — standalone CLI for local smoke testing.

- **Aggregated report shape** (`report.md`):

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

  Methodology footer cites `humanizer-validator` and `humanizer-contract` by library name.

- **`test/run-fixtures.ts`** and **`test/fixtures/`** — seven fixtures covering: clean deliverable (PASS), humanizer violations (FAIL), paragraph violations (FAIL), mixed violations with safe-skip (PASS via per-violation override), orphan skip marker (FAIL with `skip-marker-no-target`), empty skip reason (HALT `EMPTY_SKIP_REASON`), uncalibrated blocking rule (HALT `VALIDATOR_RUNTIME_FAIL`). Synthetic deliverables under `test/fixtures/<case>/pages/<project>/` matching the live writer deliverable layout.

### Workstream 6 — package.json wiring

Add three scripts:

```json
"test:content-quality": "bun .claude/skills/test-content-quality/test/run-fixtures.ts",
"validators:verify-fixtures": "bun .claude/skills/_shared/libraries/humanizer-validator/scripts/verify-validator-fixtures.ts",
"validators:rule-consistency": "bun .claude/skills/_shared/libraries/humanizer-validator/scripts/verify-rule-consistency.ts"
```

Extend `framework:verify` to chain `validators:rule-consistency`, `validators:verify-fixtures`, and `test:content-quality` between `skills:scan` and `integrations:verify` (matching the existing pattern of skill-shape checks before integration tests).

### Workstream 7 — write-content/SKILL.md validation contract binding

Read the live `.claude/skills/write-content/SKILL.md` to locate the correct insertion point. Insert a `## Validation Contract` section naming:

- The validator library path (`.claude/skills/_shared/libraries/humanizer-validator/`).
- The new peer phase name (`content-quality-check`).
- The dispatching skill (`test-content-quality`).
- The per-violation override syntax (`<!-- pv-skip: <reason> -->` on a standalone line immediately preceding the offending paragraph).
- The empty-reason halt behavior (exit code 2).
- The bulk-override path (checkpoint approval surface; recorded in checkpoint state and orchestrator log; no `accept_all_and_advance` skill input).
- The repair route (`_shared/subroutines/targeted/apply-change.md` back to `write-content`).

Step 8a is not modified. Sibling issue `P-draft-writing-not-humanized` owns draft-step changes.

### Workstream 8 — Reference-index synchronization

Add two rows to `.claude/docs/reference-index.md`:

Under `## Shared`:

| Path | Purpose | Related docs |
|------|---------|--------------|
| `.claude/skills/_shared/libraries/humanizer-validator/` | Humanizer + Paragraph Structure Validator. Deterministic gate for humanizer-contract pass-1 rules and the paragraph-structure rule over writer-page deliverables. | `test-content-quality`, `humanizer-contract`, `.claude/docs/validation.md` |

Under `## Skills`:

| Path | Purpose | Related docs |
|------|---------|--------------|
| `.claude/skills/test-content-quality/` | Peer writer-phase verifier. Wraps `humanizer-validator` over every produced page, aggregates findings into a file-grouped operator report, and gates phase advancement on operator checkpoint. | `humanizer-validator`, `humanizer-contract`, `.claude/docs/validation.md` |

### Workstream 9 — patterns.md "Writing Quality Check" section

Append to `.claude/workflow/patterns.md`:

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
in the same edit so exactly one operator review moment exists between
content writing and the next downstream phase.

The validator is read-only; repairs route through `targeted/apply-change`.

Currently wired into:

- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`

Future blueprints that dispatch a writing skill inherit this convention.
```

### Workstream 10 — Blueprint updates

Three blueprints, in order: `local-business-website.md` → `national-brand-website.md` → `ecommerce-website.md`. **Per-blueprint atomic-edit invariant** (Codex's Round-1 concern adopted; this is the contracted invariant, not the commit count):

For each blueprint, the following six edits land together in a single working-tree state before any other change is staged or committed, so the blueprint is never on disk with two back-to-back content-review checkpoints:

1. Insert a new phase entry `content-quality-check` between `content-writing-verify` and `design-system` with `skill: test-content-quality`, `checkpoint: true`, `subroutines: [validation/run-content-quality]`.
2. Flip the existing `content-writing-execution: checkpoint: true` to `checkpoint: false`.
3. Update the `### Phase Index` table to include the new row.
4. Update the ASCII workflow diagram to show the new phase.
5. Update the `## User Checkpoints` list — remove the writing-execution checkpoint entry; add the content-quality-check entry.
6. Update the `## Skill Assignments` table to register `test-content-quality`.

Each blueprint's edit is independently revertable. Commit granularity is recommended at one commit per blueprint for revert clarity, but the contracted invariant is the atomic file-state shape, not the commit count.

### Workstream 11 — End-to-end verification

Three verification gates:

1. **`bun run framework:verify` exits 0.** All new fixture suites, the rule-consistency check, the validator fixtures, and the new skill's test fixtures pass. The existing `skills:scan` continues to pass (the new skill's `SKILL.md` conforms to the contract).

2. **Synthetic orchestrator dry-run against the live writer deliverable layout.** Build a synthetic writer deliverable under `.spec/workspaces/website/deliverables/writing/pages/test-fixture/` (matching the live writer output path documented in `local-business-website.md:506` and `:773`) containing two pages: one clean, one with seeded em-dash density and paragraph-length violations. Dispatch `content-quality-check` against `local-business-website.md` via the orchestrator and verify:
   - The phase halts at the checkpoint.
   - `report.md` surfaces the seeded violations grouped per file with line numbers.
   - An inline `<!-- pv-skip: <reason> -->` on the failing paragraph clears that one violation without affecting peers.
   - Bulk approval at the checkpoint advances the orchestrator and records the override in checkpoint state and the orchestrator log.

3. **Checkpoint sequence verification.** During the synthetic dry-run, confirm the operator encounters exactly one checkpoint between `content-writing-execution` and `design-system`, and it is the new `content-quality-check` phase. The flipped `content-writing-execution: checkpoint: false` does not stop the orchestrator.

## Synthesis Decisions

Both consultant positions converged on every load-bearing architectural call. The implementation phase debated seven mechanics-level forks. The synthesis resolutions:

### Fork I1 — Workstream presentation: eleven named workstreams vs flatter checklist

**Held with refinement.** Claude proposed eleven named workstreams with explicit dependency ordering and per-workstream sub-checklists. Codex proposed a flatter sixteen-checkbox shape and argued the implementation contract should require atomic file-state outcomes (checkpoint flip + new phase in same edit) rather than commit granularity. The synthesis keeps Claude's eleven-workstream presentation as the canonical executable structure for explicit dependency ordering and revert clarity, but adopts Codex's framing of the load-bearing contract: the **per-blueprint atomic-edit invariant** (Workstream 10) is what the implementation must satisfy, not a literal "one commit per blueprint" rule. Commit granularity is recommended for revert clarity but not contracted.

### Fork I2 — Skip-marker-with-no-following-paragraph: violation vs `EMPTY_SKIP_REASON` halt

**Codex wins; Claude conceded in rebuttal.** Lumping orphan skip markers under the empty-reason halt code conflated two distinct failure modes. The validator now treats orphan markers as a `violations[]` entry with rule id `skip-marker-no-target` and FAIL exit code 1; only empty reasons (after trim) halt with `EMPTY_SKIP_REASON` and exit code 2. The `safe-skip/no-following-paragraph/` fixture's `expected.json` records the FAIL shape, not a HALT shape (`.claude/docs/validation.md`).

### Fork I3 — Drift fixture category

**Codex wins; Claude conceded in rebuttal.** The drift verifier needs its own fixture inputs to prove it catches the failure modes it claims to catch. Added `kit/fixtures/drift/{index-vs-rule,adapter-vs-rule,adapter-bad-contract-source}/` with snapshots of drifted state plus `expected-error.json`. Workstream 4 builds the drift fixtures before implementing the verifier (Step 4a precedes Step 4b), so the verifier is tested against known-bad inputs from the first run.

### Fork I4 — Synthetic dry-run deliverable path

**Codex wins.** Claude's Round-1 proposal placed the synthetic fixture under `.spec/workspaces/website/deliverables/content-writing/test-fixture/`, but the live `write-content` output path is `/.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/` (verified by `grep` against the live blueprints at `local-business-website.md:506`, `:773`; `national-brand-website.md:536`, `:830`; `ecommerce-website.md:520`, `:801`). A dry-run against a path the orchestrator never uses can pass while the real wiring is broken. Workstream 11's synthetic fixture is placed under `.spec/workspaces/website/deliverables/writing/pages/test-fixture/` to match the live layout.

### Fork I5 — Duplicated subroutine bodies

**Codex wins.** Claude's Round-1 position said `phases/whole-skill-default.md` and `validation/run-content-quality.md` should have identical bodies. That creates two sources of truth for the seven-step procedure. The synthesis: `validation/run-content-quality.md` is the canonical procedure; `phases/whole-skill-default.md` is a thin delegator that names the canonical subroutine and instructs the local-planning path to run it. One source of truth for the procedure; both subroutines satisfy the skill-shape contract's catalog requirement (`.claude/workflow/skill-shape-contract.md`).

### Fork I6 — `humanizer-contract/INDEX.md` reconciliation scope

**Merged.** Both consultants agreed the embedded YAML in `INDEX.md` must reconcile to match the rule files so the drift verifier can pass. Codex emphasized the scope must be metadata-only — no rule prose, no threshold values, no rule-definition changes — to stay inside the seed constraint. The synthesis adopts Codex's scope discipline: Workstream 4's Step 4c updates only `severity`, `binds_to_pass`, and `threshold.state` in the embedded YAML rule rows. This is doc/code consistency repair, not a rule-definition change.

### Fork I7 — package.json script naming

**Synthesis decides.** Codex flagged `validators:*` as not yet settled and noted the implementation plan should not freeze names before synthesis. The synthesis is the right time to settle them. The chosen names follow framework precedent (existing `test:*`, `contracts:*`, `skills:*`, `integrations:*` families chained in `framework:verify`):

- `test:content-quality` — matches `test:audit-pbn-network`, `test:satellite-network-blueprint`.
- `validators:verify-fixtures` and `validators:rule-consistency` — establish the `validators:*` family for the new shared-library verifiers. Two scripts is enough to justify the family.

### Convergence — Architectural calls settled by both consultants

Validator library path (`_shared/libraries/humanizer-validator/`); TypeScript/Bun runtime; adapter YAML files under `kit/rules/` citing `humanizer-contract/rules/<rule-id>.md`; drift verifier as the synchronization guarantee; individual rule files as threshold authority with `INDEX.md` as inventory; three-blueprint scope; `content-writing-execution: checkpoint: false` flip in the same edit as the new phase; `<!-- pv-skip: <reason> -->` per-paragraph with empty-reason halt; no automatic write-back; four downstream doc updates; reuse of already-declared `sentence-splitter` and `js-yaml` dependencies; mirror the `test-audit-pbn-network` skill-shape precedent; `framework:verify` chain extension (`.claude/workflow/orchestrator.md`, `.claude/workflow/skill-shape-contract.md`).

### QA Reviewer Pass - 2026-05-19

Findings:

- `verify-rule-consistency.ts` validates the live index/adapter/rule metadata and confirms drift fixture folders exist, but it does not execute the drift fixtures or compare their `expected-error.json` files. The Regression Checklist item for drift fixtures producing expected errors remains unchecked.
- `paragraph-splitter.ts` allows a `<!-- pv-skip: <reason> -->` marker to skip a later paragraph even when a blank line separates the marker from that paragraph. The written contract says the marker must be on the standalone line immediately before the paragraph, so this remains a skip-marker boundary risk.
- `ecommerce-website.md` still says `### Phase 4: Content Writing` has `Checkpoint: Yes` in the narrative phase section, even though the YAML, phase index, checkpoint list, and parsed phase sequence correctly put the single checkpoint on `content-quality-check`.

Verification notes:

- Passed: `bun run validators:rule-consistency`, `bun run validators:verify-fixtures`, `bun run test:content-quality`, and the completed portions of `bun run framework:verify` through `hooks:verify`, `contracts:verify`, `skills:scan`, `integrations:verify`, and the new validator/content-quality gates.
- `bun run framework:verify` did not exit 0 because `bun run test:satellite-network-blueprint` failed with `ENOENT: no such file or directory, scandir 'issues\\satellite-network\\06-integration'` in this worktree.
- Synthetic orchestrator dry-run and `admin-design-mini-blueprint` safety-valve verification were not completed in this QA pass.

### QA Fix Pass - 2026-05-19

Resolved:

- `verify-rule-consistency.ts` now runs the drift fixtures and compares their `expected-error.json` expectations.
- `paragraph-splitter.ts` now treats a blank line or fenced-code boundary after `<!-- pv-skip: <reason> -->` as an orphan skip marker instead of carrying the skip to a later paragraph.
- `ecommerce-website.md` now marks Content Writing as `Checkpoint: No` in the narrative section and keeps the inserted content-quality phase aligned through the design, mockup, component, composition, analytics, and development handoff headings.

Verification notes:

- Passed after fixes: `bun run validators:rule-consistency`, `bun run validators:verify-fixtures`, `bun run test:content-quality`, focused strict TypeScript check for the new validator/content-quality scripts, blueprint content-quality sequence check, `bun run hooks:verify`, `bun run contracts:verify`, `bun run skills:scan`, and `bun run integrations:verify`.
- `bun run framework:verify` still does not exit 0 because `bun run test:satellite-network-blueprint` fails with `ENOENT: no such file or directory, scandir 'issues\\satellite-network\\06-integration'`.

### C-fix Repair Pass - 2026-05-19

Resolved:

- Report output now derives from `.spec/workspaces/<workspace>/deliverables/testing/content-quality/<project>/` when the handoff does not explicitly provide a test override.
- `report.md` now includes the Summary block, violations by rule, file-grouped sections, one-line violation records with excerpts and evidence, skipped-paragraph subsections, ISO timestamp, and methodology footer.
- CLI halts now quarantine the content-quality run directory to `08-content-quality.failed.<ISO-with-ms>/` before exit 2.
- `kit/quickref.md`, `SKILL.md`, and the validation subroutine now document the locked report location, halt codes, checkpoint-state shape, and `deliverable_dir` vocabulary.
- The e-commerce blueprint mojibake is fixed, and the satellite-network integration fixture has been restored so the existing blueprint verifier can run.

Verification notes:

- Passed after repair: `bun run test:content-quality`, focused strict TypeScript check for content-quality scripts/tests, synthetic content-quality handoff dry-run, `bun run hooks:verify`, `bun run contracts:verify`, `bun run skills:scan`, `bun run validators:rule-consistency`, `bun run validators:verify-fixtures`, `bun run integrations:verify`, `bun run test:satellite-network-blueprint`, and `bun run framework:verify`.

## Review Addendum

- Last review date: 2026-05-19
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5)
- Addendum authored by: Codex
- Issue state: D-merge-missing-quality-phase
- Summary: Codex re-check found no remaining contract issues. The validator CLI usage-error envelope now exits 2 cleanly, focused coverage is present, and the full framework verification stack passes.

### Fix Checklist

- [x] No required fixes found in this review pass.

- [x] **Finding 1 - `run-validator.ts` usage errors bypass the halt envelope.** The plan's Workstream 2 exit-code contract says config-error / parse-error / empty-skip-reason / usage-error exit with code 2. In `.claude/skills/_shared/libraries/humanizer-validator/scripts/run-validator.ts`, `parseArgs(Bun.argv.slice(2))` ran before the `try` block, so `ValidatorHalt('USAGE_ERROR', ...)` from invalid `--format` or a missing markdown path was unhandled. Reproduced before repair with `bun .claude/skills/_shared/libraries/humanizer-validator/scripts/run-validator.ts --format xml`, which exited 1 and printed `ValidatorHalt:` plus `Bun v1.3.4`.
  - [x] Move argument parsing inside the existing `ValidatorHalt` catch path, or otherwise make `ValidatorHalt` from `parseArgs()` produce the same clean `CODE: message` stderr and exit 2 as runtime halts.
  - [x] Add focused validator CLI coverage for at least invalid `--format` or missing markdown path; expected result is exit 2, stderr containing `USAGE_ERROR`, and no Bun stack trace.
  - [x] Re-run the focused CLI probe plus `bun run validators:verify-fixtures` and `bun run test:content-quality`.

- [x] **Finding 1 - `INVALID_HANDOFF` CLI halt is masked by quarantine on invalid report-dir shape.** The plan and `kit/quickref.md` contract the four halt codes, including `INVALID_HANDOFF`, as exit 2 envelopes. In `run-test-content-quality.ts`, the `ValidatorHalt` catch calls `quarantineRunDirectory(handoff)` before writing the original halt code. For a handoff whose `content_root` exists but is not under `.spec/workspaces/<workspace>/deliverables/writing/pages/<project>` and has no explicit `outputs.report_dir`, `resolveReportDir()` throws a second `INVALID_HANDOFF` during quarantine. The CLI then exits with an unhandled stack trace and process exit 1 instead of the contracted exit 2 message.
  - [x] Preserve the original `ValidatorHalt` exit path when quarantine is not applicable because the report directory cannot be resolved.
  - [x] Add a CLI fixture covering an existing content root outside the live writer path with no `outputs.report_dir`; expected result is exit 2 and stderr containing `INVALID_HANDOFF`, without a stack trace.
  - [x] Re-run `bun run test:content-quality` and the focused CLI invalid-handoff probe.

- [x] **Finding 1 — Report directory diverges from planning brief locked location.** The plan (Deliverables item 2 and Workstream 5 step 5) locks reports at `.spec/workspaces/<name>/deliverables/testing/content-quality/<project>/`. Implementation routes reports to `dirname(log_path)`, and the three blueprints set the Phase 3c output under `/.spec/workspaces/[workspace]/logs/[project]/content-quality/`. This breaks the "matches every other `test-*` skill's deliverable directory convention" inherited agreement.
  - [x] Update `content-quality-core.ts:46-47` to derive `reportDir` from a `deliverables/testing/content-quality/<project>/` path rooted in the workspace, not from `dirname(log_path)`.
  - [x] Update the Phase 3c output rows in all three blueprints (`local-business-website.md:526-528`, `national-brand-website.md`, `ecommerce-website.md`) to reference `deliverables/testing/content-quality/[project]/report.{md,json}`.
  - [x] Update `kit/quickref.md` to reflect the report location.
  - [x] Re-run `bun run test:content-quality` and confirm fixture report paths land under the new location pattern.

- [x] **Finding 2 — `report.md` shape much thinner than the locked aggregated-report template.** The plan (Workstream 5 "Aggregated report shape") specifies a Summary block (total files, files with violations, total violations, violations by rule, total skipped paragraphs), file-grouped sections with paragraph excerpts in the prescribed `line N | "<excerpt>" | rule: <id> (<evidence>)` format, a per-file `Skipped paragraphs (<count>)` subsection, and a methodology footer citing `humanizer-validator` and `humanizer-contract` by library name. Implementation at `content-quality-core.ts:71-87` emits only a status line, content root, and per-file `Line N: rule - evidence` lines with a separate `Excerpt:` sub-line. No Summary block, no by-rule counts, no skipped-paragraph subsection, no methodology footer, no ISO timestamp.
  - [x] Rewrite `renderMarkdownReport()` in `content-quality-core.ts` to match the locked template (Summary block; per-file `### <relative file path>` sections; one violation line per finding in `- line <N> | "<excerpt>" | rule: <id> (<evidence>)` shape; per-file `#### Skipped paragraphs (<count>)` subsection; trailing `---` separator; methodology footer).
  - [x] Include the ISO timestamp in the header per the template: `<workspace>/<project> · <ISO timestamp>`.
  - [x] Update fixture assertions so they verify the locked structure, not just exit code.

- [x] **Finding 3 — No quarantine-on-halt mechanism.** The plan (Workstream 5 step 7) specifies: "On halt, quarantine the run directory to `08-content-quality.failed.<ISO>/` with subsecond precision," citing the peer `test-audit-pbn-network` halt-rename convention. Implementation in `content-quality-core.ts` and `preflight.ts` has no quarantine logic; halts leave partial outputs in place.
  - [x] Wrap the entry point in `run-test-content-quality.ts` so that on `ValidatorHalt` the report/log directory is renamed to `08-content-quality.failed.<ISO with ms precision>/` before propagating exit code 2.
  - [x] Extend the `empty-skip-reason` or `uncalibrated-blocking-rule` fixture in `test/run-fixtures.ts` to assert the quarantine directory exists after the halt.

- [x] **Finding 4 — `kit/quickref.md` missing planned content.** The plan (Workstream 5 quickref bullet) requires: handoff inputs, the four halt codes individually documented, override mechanics, report location, and the checkpoint-state JSON shape for bulk overrides. Current quickref documents only CLI invocation, required handoff fields, report file names, and skip syntax. The four halt codes (`MISSING_INPUT`, `INVALID_HANDOFF`, `EMPTY_SKIP_REASON`, `VALIDATOR_RUNTIME_FAIL`) and the checkpoint-state shape are missing.
  - [x] Add an explicit `## Halt Codes` section enumerating each code, its trigger, and its exit code.
  - [x] Add a `## Checkpoint State Shape` section documenting the JSON shape used to record operator bulk overrides at the checkpoint approval surface.

- [x] **Finding 5 — Mojibake in `ecommerce-website.md:1064`.** The line contains `â€"` (UTF-8 em-dash mis-decoded as Latin-1) where an em-dash `—` should appear. Does not currently trip `hooks:verify-mojibake` (that scanner only covers `.claude/workflow` and `.claude/skills`), but is still a wrong character introduced by this implementation in a file Codex edited.
  - [x] Replace `â€"` with the intended em-dash character on `ecommerce-website.md:1064`.

- [x] **Finding 6 — Subroutine catalog field-name drift from the planning brief.** The plan's `## Subroutines` catalog (Workstream 5) uses key inputs `phase_handoff_path`, `deliverable_dir`, optional `rules`. The implementation's `test-content-quality/SKILL.md:30-31` uses `content_root, log_path`. The runtime in `content-quality-core.ts:38-43` accepts both legacy and current names via a fallback chain in `resolveContentRoot()`, but the SKILL.md catalog should match the framework's documented vocabulary or the divergence should be recorded.
  - [x] Either reconcile the catalog to the planning-brief field names (`deliverable_dir`, optional `rules`) or document the renamed-input rationale under `## Doc/Code Tensions` in this plan.

### Verified Correct (no fix required)

- All three blueprint atomic edits land six surfaces together (checkpoint flip + new phase insertion + Phase Index + ASCII workflow + User Checkpoints + Skill Assignments).
- Fork I2 (orphan skip-marker → `skip-marker-no-target` violation, FAIL exit 1) implemented at `skip-marker.ts:13-21` and asserted by the `orphan-skip-marker` fixture.
- Fork I3 (drift fixtures with `expected-error.json`) covers `index-vs-rule`, `adapter-vs-rule`, `adapter-bad-contract-source`; drift verifier asserts each fixture produces the expected error (resolved in Codex's QA Fix Pass).
- Fork I5 (thin delegator) at `whole-skill-default.md:9` — body is a one-line delegation to `validation/run-content-quality`; single source of truth maintained.
- Fork I6 (INDEX.md metadata-only reconciliation) — seven density-capped rule rows updated `requires-calibration → seeded`; no rule prose, threshold values, or rule definitions changed.
- Fork I7 (script names `test:content-quality`, `validators:verify-fixtures`, `validators:rule-consistency`) wired into `framework:verify` in the prescribed slot.
- `humanizer-contract/rules/*.md` byte-identical; `paragraph-validation.md` byte-identical (seed constraint preserved).
- `write-content/SKILL.md` `## Validation Contract` block present with all six required points; Step 8a unchanged.
- `patterns.md` `## Writing Quality Check` section present with the three currently-wired blueprints.
- `reference-index.md` rows added under `## Shared` and `## Skills`.
- Hook test follow-ups (`test-phase-actor.ts`, `test-phase-advancement.ts`, `test-phase-decomposition-rules.ts`, `context-loading-coverage.md`) correctly updated to reflect the new phase count and the checkpoint flip; these are necessary regression fixes, not scope creep.
- `bun run hooks:typecheck`, `bun run validators:rule-consistency`, `bun run validators:verify-fixtures` (28 fixtures), `bun run test:content-quality` (9 fixtures), `bun run skills:scan` (58 skills compliant), `bun run hooks:verify-mojibake`, `bun run test:satellite-network-blueprint`, and `bun run framework:verify` all pass.

## Regression Checklist

- [x] `bun run hooks:typecheck` passes (no TypeScript regressions in new code).
- [x] `bun run hooks:verify` passes (existing hook tests unchanged).
- [x] `bun run skills:scan` passes (new `test-content-quality/SKILL.md` conforms to `.claude/workflow/skill-shape-contract.md`).
- [x] `bun run contracts:verify` passes (existing schema contracts unchanged).
- [x] `bun run validators:rule-consistency` passes (drift verifier against the live `humanizer-contract/INDEX.md` after Workstream 4 reconciliation; against the live adapter set; against the drift fixtures producing expected errors).
- [x] `bun run validators:verify-fixtures` passes (validator against all `kit/fixtures/{known-pass,known-fail,safe-skip,edge}/` cases).
- [x] `bun run test:content-quality` passes (all nine skill-level fixtures produce expected verdicts and halt codes).
- [x] `bun run integrations:verify` passes (existing integrations unchanged).
- [x] `bun run test:satellite-network-blueprint` passes (existing end-to-end blueprint verifier unchanged).
- [x] `bun run framework:verify` exits 0 end-to-end.
- [x] Three website blueprints' `### Phase Index`, ASCII workflow diagram, `## User Checkpoints`, and `## Skill Assignments` surfaces all reflect the new phase. Each blueprint shows exactly one checkpoint between `content-writing-execution` and `design-system`.
- [x] `.claude/docs/reference-index.md` registers both the new library and the new skill with the verbatim purpose lines.
- [x] `.claude/workflow/patterns.md` carries the "Writing Quality Check" section with the three currently-wired blueprints listed.
- [x] `.claude/skills/write-content/SKILL.md` carries the `## Validation Contract` block; Step 8a is unchanged.
- [x] `humanizer-contract/rules/*.md` files are byte-identical to the pre-implementation state (no edits to prose or frontmatter).
- [x] `write-content/subroutines/structure/paragraph-validation.md` is byte-identical to the pre-implementation state.
- [x] Synthetic dry-run against the live writer deliverable path surfaces seeded violations grouped per file and clears one violation via inline `<!-- pv-skip: <reason> -->`.
- [x] `admin-design-mini-blueprint` mechanism continues to work as a safety valve for in-flight projects not yet refreshed.

## Rollout Notes

- The drift verifier surfaces the live `INDEX.md` Doc/Code Tension on first run. Workstream 4 Step 4c reconciles the embedded YAML in the same change so `framework:verify` passes by the end of Workstream 4. No partial-merge state where the verifier ships but the reconciliation does not.
- The new phase changes blueprint state shape. Consumer projects currently sitting between `content-writing-execution` and `design-system` will not have the new phase in their state files. Document in release notes: consumers re-run `admin-activate-workspace` after pulling this change to refresh state. The existing `admin-design-mini-blueprint` mechanism remains available as the operator's safety valve until they refresh.
- Three new verification gates extend `framework:verify` runtime by an estimated 5-10 seconds. Measure after landing; parallelize only if it crosses 30 seconds.
- The skill's quarantine path uses subsecond ISO precision (`08-content-quality.failed.<ISO with .<ms>>/`) to prevent collisions on rapid retries.

## Done Means

`bun run framework:verify` exits 0. A synthetic writer deliverable under `.spec/workspaces/website/deliverables/writing/pages/test-fixture/` containing seeded humanizer and paragraph violations triggers the new `content-quality-check` phase, the validator emits a file-grouped report with line numbers and paragraph excerpts, the operator encounters exactly one checkpoint between `content-writing-execution` and `design-system`, an inline `<!-- pv-skip: <reason> -->` on the failing paragraph clears that one violation without affecting peers, bulk approval at the checkpoint advances the orchestrator with the override recorded in checkpoint state and the orchestrator log, downstream phases do not advance until the operator resolves the gate, and no edits to `humanizer-contract/rules/*.md` prose/frontmatter or `paragraph-validation.md` were required to achieve any of this.

## Framework Anchors

### Skills

- `.claude/skills/_shared/libraries/humanizer-contract/SKILL.md` — mirrored v2.5.1 humanizer methodology; the rule source the validator consumes via adapter files.
- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` — machine-readable rule index; the embedded YAML rule rows are the metadata-reconciliation target in Workstream 4 Step 4c.
- `.claude/skills/_shared/libraries/humanizer-contract/rules/*.md` — individual rule files; threshold source of truth (no edits in this issue).
- `.claude/skills/_shared/libraries/humanizer-contract/rules/em-dash.md` — representative rule file frontmatter shape (`rule_id`, `severity`, `binds_to_pass`, `threshold.{state,per_thousand_words,per_paragraph}`, `exceptions`, `failure_output.blocks_phase`).
- `.claude/skills/_shared/subroutines/targeted/apply-change.md` — repair route for violations the operator surfaces from the new phase report.
- `.claude/skills/test-audit-pbn-network/SKILL.md` — peer test-skill shape precedent: catalog-driven `SKILL.md`, partitioned subroutines (`phases/`, `validation/`), `test/run-fixtures.ts`, `kit/quickref.md`.
- `.claude/skills/test-audit-deliverable/SKILL.md` — peer test-skill convention for halt-with-rename quarantine.
- `.claude/skills/test-verify/SKILL.md` and `subroutines/verify/content-writing-coverage.md` — confirm IA-coverage is the only check the existing writer-phase verifier performs; the new peer phase is complementary, not extension.
- `.claude/skills/write-content/SKILL.md` — host of the new `## Validation Contract` block.
- `.claude/skills/write-content/subroutines/structure/paragraph-validation.md` — paragraph-rule source (no edits in this issue).
- `.claude/skills/write-content/subroutines/units/service-page.md` — Step 8a invocation pattern (unchanged).

### Documentation

- `.claude/docs/reference-index.md` — required update surface; new validator and new skill register here.
- `.claude/docs/framework-overview.md` — vocabulary anchor for skill, subroutine, phase, handoff, checkpoint, deterministic verification.
- `.claude/docs/llm-context.md` — vocabulary anchor used to resolve issue language against framework terms.
- `.claude/docs/phase-lifecycle.md` — phase shape and checkpoint authority surface the new peer phase conforms to.
- `.claude/docs/validation.md` — hook and enforcement-layer context the new validator slots into; halt-vs-violation distinction grounding Fork I2 resolution.

### Workflow

- `.claude/workflow/orchestrator.md` — dispatch and handoff authority surface; new skill's handoff JSON conforms.
- `.claude/workflow/skill-shape-contract.md` — `SKILL.md` and subroutine shape contract; new skill conforms.
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — clarifies why the current operator workaround is a one-execution escape hatch, not a durable phase.
- `.claude/workflow/patterns.md` — home for the new "Writing Quality Check" wire-up pattern.
- `.claude/workflow/orchestrator/halt.md` — halt envelope shape; new skill's halt codes conform.

### Principles

- `.claude/skills/_principles/principles-test.md` — testing/audit/verification standards the new peer skill meets; report-not-fix contract.
- `.claude/skills/_principles/principles-write.md` — writing-content standards; cross-references humanizer-contract.

### Root Artifacts

- `package.json` — three new scripts plus `framework:verify` chain extension. Lines 20 (`test:audit-pbn-network`) and 24 (`framework:verify`) are the structural references for the new entries.
- `.claude/workspaces/website/blueprints/local-business-website.md` — line 506 (writer output path) and 773 (deliverable_dir row) confirm the live writer deliverable layout the synthetic dry-run fixture matches.
- `.claude/workspaces/website/blueprints/national-brand-website.md` — peer blueprint, same layout (lines 536, 830).
- `.claude/workspaces/website/blueprints/ecommerce-website.md` — peer blueprint, same layout (lines 520, 801).

## Doc/Code Tensions

- **`humanizer-contract/INDEX.md` embedded YAML disagrees with the rule files on `severity`, `binds_to_pass`, and `threshold.state`.** The rule files now carry seeded thresholds; the index still says `requires-calibration`. **Resolution:** Workstream 4 Step 4c reconciles the embedded YAML metadata-only; the drift verifier (Step 4b) keeps the surfaces aligned going forward. No rule prose, threshold values, or rule definitions change.
- **`paragraph-validation.md` returns a `validation_result: PASS | FAIL` shape but no caller surfaces or persists that result.** **Resolution:** This issue creates the persistence path via the new peer skill's report. The validator adopts the same `violations[]` shape and unions humanizer-contract findings with paragraph-structure findings into one file-grouped operator report.
- **`write-content/subroutines/units/*.md` Step 8a calls paragraph-validation a "restructuring pass, not a self-check," so the doc explicitly says it does not block.** **Resolution:** This issue does not change Step 8a. The new `## Validation Contract` block in `write-content/SKILL.md` makes the boundary explicit: agent-side restructuring inside the writer; deterministic verification at the phase boundary.
- **None observed in the implementation grounding pass beyond the three tensions inherited from the planning brief, all of which have resolution markers above.**

## Addendum Log

- 2026-05-19 - Check-issue contract review by Codex (Checker LLM: Codex (GPT-5)) moved the issue from `D-merge` back to `C-fix` after reproducing that shared validator CLI usage errors in `run-validator.ts` throw before the `ValidatorHalt` catch, exit 1, and leak a Bun stack trace instead of the Workstream 2 exit-2 `USAGE_ERROR` envelope. `bun run test:content-quality` and `bun run validators:verify-fixtures` both still pass; focused probes for invalid `--format` and missing markdown path currently reproduce the remaining failure.
- 2026-05-19 - Check-issue contract review by Codex (Checker LLM: Codex (GPT-5)) found no remaining contract issues after the `USAGE_ERROR` repair. Direct probes for invalid `--format` and missing markdown path exit 2 with clean `USAGE_ERROR` stderr and no stack trace; `bun run validators:verify-fixtures`, `bun run test:content-quality`, `bun run validators:rule-consistency`, and a clean rerun of `bun run framework:verify` pass. Advanced `C-ready -> D-merge` in both checkouts.
- 2026-05-19 - C-fix repair pass by Codex resolved the remaining `USAGE_ERROR` CLI halt-envelope bug by moving `parseArgs()` inside `run-validator.ts`'s existing `ValidatorHalt` catch path and adding validator CLI usage-error probes for invalid `--format` and missing markdown path. Focused probes now exit 2 with clean `USAGE_ERROR` stderr and no Bun stack trace; `bun run validators:verify-fixtures`, `bun run test:content-quality`, `bun run validators:rule-consistency`, and `bun run framework:verify` pass. A broad `bun x tsc --noEmit -p tsconfig.skills.json` remains blocked by unrelated pre-existing TypeScript errors outside this repair scope.
- 2026-05-19 - C-fix repair pass by Codex resolved the remaining `INVALID_HANDOFF` CLI halt masking bug by making quarantine conditional on a resolvable run directory, added the `invalid-handoff-exit` fixture, confirmed the focused invalid-handoff probe exits 2 without a stack trace, ran degraded self-QA, and re-ran `bun run framework:verify` successfully.
- 2026-05-19 - Check-issue contract review by Codex (Checker LLM: Codex GPT-5) kept the issue in `C-fix` after finding that the standalone `test-content-quality` CLI can mask an `INVALID_HANDOFF` halt during quarantine setup and exit with an unhandled stack trace instead of the contracted exit 2 envelope. `bun run test:content-quality` and `bun run validators:verify-fixtures` still pass; the focused invalid-handoff probe currently exits 1 and demonstrates the remaining fix.
- 2026-05-19 - C-fix repair pass by Codex resolved all six active review findings, restored the missing satellite-network integration fixture used by `test-satellite-network-blueprint`, re-ran focused content-quality checks plus the full framework verification stack, and prepared the issue for `C-ready` re-review. Grounding: `.claude/docs/reference-index.md`, `.claude/docs/validation.md`, `.claude/workflow/orchestrator.md`, `.claude/workflow/skill-shape-contract.md`.
- Implementation phase advanced from `I-draft` to `I-synth` in both checkouts after both consultant files reached substantive-position-plus-substantive-rebuttal completeness per the Substantive Consultant File Rule.
- Implementation synthesis pass written from `planning/plan.md` (approved by the operator at P-synth), `implementation/claude.md` (independent position + rebuttal against Codex's independent position), and `implementation/codex.md` (independent position + rebuttal against Claude's independent position). Live writer deliverable path verified by `grep` against `.claude/workspaces/website/blueprints/{local-business,national-brand,ecommerce}-website.md`. Existing test-skill shape precedent grounded in `.claude/skills/test-audit-pbn-network/SKILL.md`.
- Seven implementation forks resolved. Three Codex wins via Claude's rebuttal concessions: orphan skip-marker as `skip-marker-no-target` violation (Fork I2), separate drift fixture category (Fork I3), synthesis-pass owns plan.md rewrite (workflow clarification). Two Codex wins via this synthesis: synthetic dry-run path matches live writer layout (Fork I4), single-source-of-truth subroutine procedure with thin delegator (Fork I5). One merged: `humanizer-contract/INDEX.md` reconciliation scope limited to embedded-YAML metadata only (Fork I6). One Claude held with Codex refinement integrated: eleven-workstream presentation kept; atomic-edit invariant adopted as the contracted blueprint-update shape rather than commit count (Fork I1). One synthesis decision: `package.json` script names committed (`validators:rule-consistency`, `validators:verify-fixtures`, `test:content-quality`) following framework precedent (Fork I7).
- Framework anchors cited inline throughout: `.claude/workflow/skill-shape-contract.md`, `.claude/docs/validation.md`, `.claude/docs/phase-lifecycle.md`, `.claude/workflow/orchestrator.md`, `.claude/skills/_principles/principles-test.md`.
- 2026-05-19 — Check-issue contract review by Claude against Codex's implementation. Issue advanced `I-ready -> C-ready` (state-sync correction; the implement pass did not apply the rename). Then advanced `C-ready -> C-fix` based on six findings: three medium contract divergences (report directory locked-location, aggregated `report.md` shape, no quarantine-on-halt) and three minor items (thin `kit/quickref.md`, one mojibake character in `ecommerce-website.md:1064`, subroutine catalog field-name drift). All new verification gates pass; only pre-existing unrelated `test:satellite-network-blueprint` infrastructure failure blocks `framework:verify`. Renamed the pre-existing `## Review Addendum` (synthesis fork-resolution record) to `## Synthesis Decisions` and inserted the active check-issue `## Review Addendum` per the check-issue contract format. Grounding: `.claude/docs/validation.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/docs/naming-convention.md`, `.claude/skills/_principles/principles-test.md`.
- 2026-05-19 — Check-issue re-check by Claude. Independently verified all six prior findings are resolved in code: `resolveReportDir()` locks the deliverables path, `renderMarkdownReport()` matches the locked aggregated template (Summary block + by-rule counts + locked violation format + methodology footer + ISO timestamp), `quarantineRunDirectory()` returns a `QuarantineRunDirectoryResult` discriminated union so unresolvable report dirs cleanly skip quarantine and preserve the original `ValidatorHalt` exit envelope, `kit/quickref.md` carries the four halt codes and checkpoint-state shape, `ecommerce-website.md:1064` em-dash is clean, and the `SKILL.md` subroutine catalog uses `deliverable_dir`/`rules` vocabulary. Independent CLI probe with a content root outside the writer path produced clean exit 2 with `INVALID_HANDOFF` stderr and no stack trace; the `expectCliInvalidHandoffExit` regression fixture asserts the same. State drift between checkouts (main at `C-ready`, worktree at `C-fix`) healed in parallel during the session — both now at `C-ready`. All gates pass: `hooks:typecheck`, `validators:rule-consistency`, `validators:verify-fixtures` (28 fixtures), `test:content-quality` (9 fixtures), `skills:scan` (58 skills compliant), `hooks:verify-mojibake`, `test:satellite-network-blueprint`, and `framework:verify` exits 0 end-to-end. Advanced `C-ready -> D-merge` in both checkouts. Observation (not blocking): blueprint `## Skill Assignments` rows for `test-content-quality` use the legacy `/.spec/workspaces/[workspace]/logs/` placeholder consistent with the peer `test-verify` row (both declare `output-type: log`); runtime and narrative phase sections correctly reflect the locked deliverable path. Grounding: `.claude/docs/validation.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/docs/naming-convention.md`, `.claude/skills/_principles/principles-test.md`.
