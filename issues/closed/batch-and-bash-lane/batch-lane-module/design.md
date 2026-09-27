# Design: batch-lane-module

## Binding decisions, verbatim

### Q17 helper-language (forks/helper-language.md)
Operator 2026-09-26: "17a". Taken: port the three helpers to one TypeScript module under bun, contract kept, sidecar kept in the port, fixtures cover write-batch, dev-extract-batch and design-variant-batch.
Reason: removes the #56 lane block, the awk YAML parse and warn-only unassigned units in one change (A, B, Fable). Foreclosed: trusting `bash <.claude script>` or a TS wrapper around the shell, which keeps the defects and reopens a shape the guard's tests block (write-lane-reachability.test.ts:975-976, 1039-1040).

### Q18 completion-authority (forks/completion-authority.md), the part this leaf owns
Operator 2026-09-26: "18a". Taken: three signals; every repairs_with gate writes the existing repairs envelope at its terminal verdict, bound to its run, empty only on acceptance; orchestrator and finalize instructions rewritten.
This leaf owns: sync records file presence as generated coverage only (`status: complete`, unchanged value, documented as coverage) (B). The repair command reads the existing envelope `{blueprint, output_dir, units_per_batch, repairs: [{unit_id, path, kind, items, plus the unit's input keys}]}` and emits repair units even when their file exists.

### Agreed core design CD2 and CD3 (CHART.md)
- CD2: one tested partition rule for create and repair. Explicit groups with a size cap, exact coverage, unique membership, collision-free outputs. Prep supplies grouped units in the standard `_batch-assignments.yaml`. No satellite IDs in shared code.
- CD3: handoff shape checked once at the boundary. A batch worker without work.items, an unmapped unit_type or repair kind, or missing per-mode reads halts with evidence. The unit's mode is normalized once at admission from the existing fields, repair first, then review_only, otherwise create. No new `mode` field. The parallel.md:150-157 inputs.units example is removed.

### Operator constraints
- 2026-09-25: "The machinery has to stay the way it is for the entire framework, so optimize around that. We're not moving over to api pricing."
- 2026-09-25 Q6: "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"

### Excluded here
- Gate adapters that write the repairs file, rendered-variant-review timing, and the orchestrator/finalize status wording: gate-repairs.
- #43 scanner crash: bash-scan-spans.
- Q19 "19a" and Q20 "20a": no guard policy change. The module passes the guard because it is a bun script under `.claude/`.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. No auth, secrets or user-visible flow. Tests drive the real module CLI and the real inject-context and guard functions on fixture files, with every rejection path tested (criteria 5-7). Non-browser verification is a real invocation of the module.

## Leaf architecture
- Owned: `.claude/skills/_shared/scripts/batch-lane.ts` (new), deletion of the three `.sh` helpers, `check-batch-reads.ts` (mode derivation), the injection boundary in `.claude/skills/_shared/scripts/inject-context.ts`, the caller docs listed in criterion 2, dev-extract-batch reads, write-content prep order and extract-unit-specs formula, `batch-scripts.test.ts` and new tests.
- Interfaces kept literally (B): create reads a manifest and `_batch-assignments.yaml` and writes handoffs with `work.items`, referencing the supplied assignments path in `inputs.batch_assignments_path`. Repair reads the envelope below, writes the sibling `<repairs>.batches.yaml` and references it. Both keep their `verified_inputs` lists. Handoffs name the real worker. Extra unit fields pass through unchanged. inject-context.ts:208-225 create-brief injection and review-only execution on existing outputs (make-batch-handoffs.sh:104-105) stay.
- CLI and data contract (both):
  - `bun .claude/skills/_shared/scripts/batch-lane.ts create <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>`: the nine arguments of make-batch-handoffs.sh:8-17, same meaning.
  - `bun .claude/skills/_shared/scripts/batch-lane.ts repair <repairs> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>`: the eight arguments of make-repair-handoffs.sh:7-10, same meaning. gate-repairs adds one argument for the gate run identity.
  - `bun .claude/skills/_shared/scripts/batch-lane.ts sync <manifest>`.
  - Output lines stay `<path> <unit-count>` per handoff.
  - Group: an optional string field `group` on a manifest unit and on a repair entry. It passes through into `work.items`. Absent means one implicit group. Satellites set it to the site id. No other workspace sets it.
  - Cap: `units_per_batch`, else `config.units_per_agent_per_round`, else 8, read from the manifest for create and from the envelope for repair (make-repair-handoffs.sh:77).
  - Example envelope, shared with gate-repairs and batch-lane-trace: `{blueprint: local-business-website, output_dir: pages, units_per_batch: 8, gate_handoff_id: <id>, repairs: [{unit_id: services-plumbing, path: service-pages/plumbing.md, kind: violations, items: [...], group: null, spec_path: ...}]}` produces one repair handoff with one `work.items` entry carrying `repair: {kind: violations, items: [...]}`.
- YAML is parsed with the in-repo `js-yaml` loader (frontmatter-utils.ts:11).
- Exclusions: no new workflow engine, no new `mode` field, no new status state machine, no removal of the sidecar, no satellite-specific code.
- Dependencies: none. (B) gate-repairs starts after this leaf. This leaf changes only commands and paths in parallel.md and write-content/subroutines/finalize/sync-manifest.md. gate-repairs then owns the coverage, outcome and acceptance wording and the repair invocation in those files.
