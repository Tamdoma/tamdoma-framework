# Design: sync-units-node-path

## Binding decisions, verbatim

### Verify parsers (issues/chart/local-verify-parsers/forks/verify-parsers.md, `## Taken`; A's autopilot picks, not operator words)

**Q5 5a: `batch-lane.ts sync` parses with the `yaml` package (new direct dependency), walks only root `units` items, binds each direct `status` scalar by node path and patches it and root `updated` by source range; counts from the same direct units; parse errors refused before any write; `--units` and `unitStatus` unchanged; unrelated bytes identical. Rejected: indent rule 5b (depends on `unit_id` being the first key), js-yaml load plus dump (rewrites formatting), deleting manifest status or sync.**

### Locks carried

- Operator values (INTAKE.md Source: operator 2026-10-27T19:03Z, verbatim): "Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality."

Excluded: Q1-Q4 (owned by schema-gate-default-base, spam-list-markdown, staged-run-argv, prose-sentence-split).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: Criteria are proven by the existing batch-lane fixture tests (`.claude/hooks/tests/batch-lane-fixtures.test.ts` style) over hand-written manifests and outcome stores, through the real `batch-lane.ts sync` CLI. Criterion 1 carries the red-first proof. A deliberate break (binding to the last `- unit_id:` seen) turns it red. Existing indent-0/2 and nested-metadata cases are kept. No model or outside call, no live run, no machinery.

## Leaf architecture

Owned: `.claude/skills/_shared/scripts/batch-lane.ts` (`sync`), `package.json` and `bun.lock` (adding `yaml` as a direct dependency), their tests.

- Consumers relied on, unchanged: `unit-outcomes.ts` `unitStatus` (the status authority), `selectUnits` (`--units` check over the parsed root units), `loadYaml` for other commands. Readers of manifest status are prose: `write-content/subroutines/finalize/sync-manifest.md` and recorded transcripts that run `sync`; their command line is unchanged.
- Edits apply from the end of the source toward the start so source ranges stay valid; line endings are preserved.
- Open for the plan: how `updated:` is handled when absent (today a missing `updated:` line is not added); keep today's behavior unless a reader needs otherwise.
- Excluded: js-yaml load plus dump; deleting manifest status or sync; the page-planner manifest contract.
