# Design: gate-repairs

## Binding decisions, verbatim

### Q18 completion-authority (forks/completion-authority.md)
Operator 2026-09-26: "18a". Taken: three signals; every repairs_with gate writes the existing repairs envelope at its terminal verdict, bound to its run, empty only on acceptance; orchestrator and finalize instructions rewritten.
Reason (A, B, Fable; B D1): a gate-written repairs file makes the gate the only acceptance authority. HALT, missing evidence or a stale file means unresolved. Foreclosed: writing the file only on failure, because a leftover file from an earlier round would read as a live failure; a second terminal-state engine (reuse skill-completion.ts:96-125 for dispatch outcome).

### Q17 helper-language, the part this leaf relies on
Operator 2026-09-26: "17a". Taken: port the three helpers to one TypeScript module under bun, contract kept, sidecar kept in the port, fixtures cover write-batch, dev-extract-batch and design-variant-batch.

### Operator constraints
- 2026-09-25: "The machinery has to stay the way it is for the entire framework, so optimize around that. We're not moving over to api pricing."
- 2026-09-25 Q6: "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"

### Excluded here
- The module, partition rule and boundary check: batch-lane-module.
- Satellite repair diagnostics: satellite-network-simplify.
- dev-lens-connector site-client-review (local-business-website.md:218-223) keeps its own client-comment fix loop. It is not a pass/fail gate over batch units.
- Phase advance after acceptance: phase-completion. This leaf does not depend on a phase registry. Run identity is the gate handoff path passed to repair (B).
- Q19 "19a", Q20 "20a": no guard change.

## Mapping table (B)
Repair kinds come from each worker's `batch.repairs` map in its SKILL.md.

| Gate route | Blueprint phase | Repair worker | Kind | Finding mapped |
|---|---|---|---|---|
| test-verify content-writing-coverage | content-writing-verify | write-batch (SKILL.md:35-37) | `missing_sections`, `violations` | missing required section, other coverage violation |
| test-content-quality | content-quality-check | write-batch | `violations` | per-file quality violation |
| test-verify development foundation | development-foundation-verify | dev-extract-batch (SKILL.md:19-20) | `missing_fields` | empty or missing extracted field |
| test-verify development render | development-render-verify | dev-assemble-batch (SKILL.md:25-27) | `failing_checks` | failed render check |
| test-audit-design-impeccable rendered-variant-review | mockups-impeccable-audit | design-variant-batch (SKILL.md:20-22) | `functional`, `distinctness` | broken variant, variants not distinct |
| test-audit-design-impeccable composition audit | composition-maps-impeccable-audit | design-compose-batch (SKILL.md:19-20) | `missing_slots` | unfilled composition slot |

Any other finding on these routes is unmappable (criterion 3). `site_annotations` stays with dev-lens-connector.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. No secrets. (B) Two test layers, labeled: adapter tests on recorded structured findings (fast, in verify), and one real invocation per route (criterion 8) that proves the envelope is published and consumed. rendered-variant-review keeps its existing browser evidence path. This leaf changes only when and what it writes to repairs.

## Leaf architecture
- Owned: repairs output in test-verify, test-content-quality and test-audit-design-impeccable (gate scripts, subroutines and handoff contracts), the gate-run check and its added argument in `batch-lane.ts repair`, the coverage/outcome/acceptance wording and repair invocation in parallel.md (:83,96,170-174,206) and write-content/subroutines/finalize/sync-manifest.md, and tests.
- Interface: the envelope from batch-lane-module plus `gate_handoff_id`. Repair gets the gate handoff path as its added argument and reads that handoff's id and `outputs.log_path`.
- Exclusions: no new status file, no finalize acceptance decision, no change to what each gate judges.
- Dependency: blocked by batch-lane-module. (B) It starts after that leaf and edits parallel.md and the finalize doc after it.

## Envelope boundary
Added 2026-09-26 from satellite-network-simplify (B check), operator "Approved".

- (B) gate-repairs moves the envelope read out of `batch-lane.ts repair` into one exported parser, and every envelope reader uses it.

```ts
// .claude/skills/_shared/scripts/repairs-envelope.ts
export interface RepairEntry { unit_id: string; path: string; kind: string; items: unknown[]; group: string | null }  // other unit input keys pass through
export interface RepairsEnvelope { blueprint: string; output_dir: string; units_per_batch: number; gate_handoff_id: string; repairs: RepairEntry[] }
export function parseRepairsEnvelope(path: string): { envelope: RepairsEnvelope; raw: Record<string, unknown> };
// validates the required C3 fields and halts REPAIRS_ENVELOPE_INVALID naming the field; `raw` keeps every top-level key byte-for-byte
```

- Extension rule: the boundary validates only the required C3 fields. Any other top-level key is domain-owned evidence. It is passed through unchanged and never validated or rewritten by C3. The domain that writes it validates it (satellite-review `parseReviewEnvelope` for `review_results`). C3 carries no domain parser.
- A non-array `repairs`, a missing `gate_handoff_id` and an entry without `unit_id`, `path`, `kind` or `items` are rejected. Today's worktree coerces a non-array `repairs` to `[]` (batch-lane.ts:324 at 893681429), which reads as acceptance, so that coercion goes.
- C2 phase-advance reads the gate handoff's repairs file through `parseRepairsEnvelope` (phase-advance design.md:60). It already depends on gate-repairs, so no dependency changes.
