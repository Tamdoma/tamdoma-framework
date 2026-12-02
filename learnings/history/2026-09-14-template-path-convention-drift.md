# Path convention move leaves authoring templates teaching the blocked form

## Case

`unit-specs-lane` moved `manifest_path_pattern`/`batch_assignments_pattern` under `unit-specs/` in three live skills and added a test asserting every skill's `unit_execution` patterns pass `decideSpecPath`. The skill-authoring surfaces were not in the change list: `meta-create-skill/kit/partitioned-skill-template.md:37-38` and `_template/SKILL.md:124-125` still teach `/.spec/[workspace]/context/[project]/manifest.yaml` and `.../_batch-assignments.yaml`, which `decideSpecPath` blocks.

## Evidence

`decideSpecPath` on `.spec/workspaces/website/context/architecture/site/manifest.yaml` returns `BLOCKED: Malformed structured context path`; the `unit-specs/` form is allowed. The new `unit-execution-lanes.test.ts` would fail on any skill generated from these templates. The plan's grep verification (`context/(architecture|testing)/[project]/(manifest|...)` under `.claude/skills`) could not match the templates' `[workspace]`-only form, so the staleness was invisible to the done criteria.

## Learning

When a path convention moves, grep the old pattern shape across authoring surfaces (templates, kit docs, schema defaults), not only live consumers. A narrower verification grep keyed to the new paths' exact prefix misses stale copies that use a different placeholder spelling.

Applied 2026-11-18 by 7e7c1333e9: authoring templates point at live unit_execution patterns instead of copying them

Applied 2026-12-01 by commit 7e7c1333e9: templates point at live skills instead of copying the path patterns, and .claude/hooks/tests/unit-execution-lanes.test.ts:92 checks those skills; the line was resurrected by commit 9d115ee2d9 and is removed again
