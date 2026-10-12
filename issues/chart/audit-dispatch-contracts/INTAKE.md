# Intake: audit-dispatch-contracts

## Scope
test-audit-technical-seo, test-audit-backlink-portfolio and meta-create-skill phase routes accept their documented handoffs, and their declared outputs resolve to exact per-run paths that output parity checks.

Settled without a fork (A,B): stop declaring the invocation envelope as a required `inputs.handoff` key in the 9 phase subroutines, and use the resolver's existing `[key]` placeholder syntax instead of `<angle>` placeholders. Never regain admission by widening a declared output to `/seo/` (see phase-lifecycle step-commit-ownership).

Grouping approved by operator 2026-10-12 ("1a"): seven charts from the 17 reports pulled 2026-10-12.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#216
- GitHub: Tamdoma/tamdoma-framework#222
- Operator: 2026-10-12 chart-issues door

## Source: Tamdoma/tamdoma-framework#216
# test-audit-technical-seo phase subroutines require a `handoff` input, so pretool-skill blocks every setup/crawl dispatch and technical-seo-audit cannot pass phase 1

Source: Tamdoma/tamdoma-framework#216
URL: https://github.com/Tamdoma/tamdoma-framework/issues/216

Unverified intake.

## Observation
Dispatching `test-audit-technical-seo` for the `technical-seo-audit` blueprint phase `seo-spider-preflight` (scope `setup`, route `setup`) is blocked by `pretool-skill`:

```
[tamdoma][BLOCK][handoff-schema-invalid] Handoff validation failed:
  - Missing required input: handoff (Validated handoff-v1 object with scope=setup.)
```

The route's phase subroutines declare `handoff` (type `object`) under `inputs.required`, and the validator treats it as a handoff input key:

- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md`
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md`
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-planning.md`
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-validation.md`
- `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md` (same declaration)

The same declaration is present on `tamdomasource/main` as of 2026-10-10. `bun run integration seo-spider doctor` and `seo-spider pull --url <target>` both succeed when run directly, so only the Skill-lane dispatch is blocked.

## Location
Consumer repo on release `99989318`. Blueprint `seo/technical-seo-audit`, phases `seo-spider-preflight` and `seo-spider-crawl`. Validator: `.claude/hooks/validation/validate-handoff-schema.ts` (`validateManifestInput`, subroutine manifest loading).

## Reproduction
1. Activate workspace `seo` and enter `technical-seo-audit` (`bun .claude/workflow/scripts/enter-blueprint.ts technical-seo-audit`).
2. Write a blueprint-mode handoff for skill `test-audit-technical-seo`, phase `seo-spider-preflight`, scope `setup`, inputs `{ "scope": "setup", "target_url": "https://example.com" }`.
3. Invoke `Skill(test-audit-technical-seo, <handoff path>)`.

Blocked every time (1 of 1 attempts).

## Expected behavior
Setup and crawl phases dispatch with the handoff fields the blueprint and SKILL.md declare, and the blueprint advances past phase 1.

## Urgency
The `technical-seo-audit` blueprint cannot progress past phase 1 through the framework lane, so no audit can run end to end. Workaround: run `seo-spider doctor` and `pull` by hand, or remove the `handoff` entry from those subroutine manifests locally (the next framework update overwrites that).

## Source: Tamdoma/tamdoma-framework#222
# test-audit-backlink-portfolio cannot be dispatched: phase subroutines require a `handoff` input and outputs_written use <angle-bracket> placeholders that output-parity never resolves

Source: Tamdoma/tamdoma-framework#222
URL: https://github.com/Tamdoma/tamdoma-framework/issues/222

Unverified intake.

## Observation
Dispatching `test-audit-backlink-portfolio` for the `backlink-portfolio-audit` blueprint is blocked by `pretool-skill` in two consecutive ways.

1. The same class as #216. The 4 phase subroutines declare `handoff` under `inputs.required`, so dispatch is blocked with:
   ```
   [tamdoma][BLOCK][handoff-schema-invalid] Handoff validation failed:
     - Missing required input: handoff (Validated handoff-v1 object with inputs.scope=setup and output paths.)
   ```
   Files:
   - `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md`
   - `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-pull.md`
   - `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md`
   - `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md`

2. The skill's `outputs_written` paths use angle-bracket placeholders, for example `seo/<site-slug>/backlink-pulls/<run_id>/`. The leaves also use `<timestamp>`, `<slug>` and `<run_root>`, across 17 files. `substituteTemplateSegments` in `.claude/hooks/infrastructure/subroutine-registry.ts` only fills `[key]` placeholders, so the literal `<site-slug>` path stays unresolved. An exact `deliverable_dir` is then rejected:
   ```
   [tamdoma][BLOCK][handoff-schema-invalid] Handoff validation failed:
     - output-parity-mismatch: outputs.deliverable_dir /seo/callbullseye-com/backlink-pulls/2026-10-10T21-00-00Z does not cover resolved route outputs_written candidates: test-audit-backlink-portfolio/phases/whole-skill-setup directory seo/<site-slug>/backlink-pulls/<run_id> (from seo/<site-slug>/backlink-pulls/<run_id>/); test-audit-backlink-portfolio/phases/whole-skill-setup file seo/<site-slug>/backlink-pulls/<run_id>/manifest.json (from seo/<site-slug>/backlink-pulls/<run_id>/manifest.json)
   ```
   Only a broad parent such as `deliverable_dir: /seo/` passes this check. Claude Code auto mode then denies that dispatch because it touches shared resources, since `/seo/` also holds other projects' files.

No other skill uses angle-bracket placeholders in `outputs_written`.

## Location
Consumer repo on release `99989318`, workspace `seo`. Blueprint `backlink-portfolio-audit`, phase `backlink-preflight`, scope `setup`, skill `test-audit-backlink-portfolio`. Validator: `.claude/hooks/validation/validate-handoff-schema.ts` (`validateSubroutineOutputParity`).

## Reproduction
1. Activate workspace `seo` and run `bun .claude/workflow/scripts/enter-blueprint.ts backlink-portfolio-audit`.
2. Write a blueprint-mode handoff for skill `test-audit-backlink-portfolio`, phase `backlink-preflight`, scope `setup`, inputs `{ "scope": "setup", "target_url": "https://example.com", "run_id": "<id>" }`, with `outputs.deliverable_dir` set to `/seo/example-com/backlink-pulls/<id>/`.
3. Invoke `Skill(test-audit-backlink-portfolio, <handoff path>)`. The `handoff` input block appears first. With that block removed locally, the output-parity block appears.

This happens every time.

## Expected behavior
The setup handoff with an exact per-run `deliverable_dir` passes validation, and the skill runs phase 1 without framework edits.

## Urgency
The blueprint cannot pass phase 1 without editing framework files. Local workaround: remove the `handoff` entry from the 4 phase files and rewrite their `outputs_written` paths to `[site_slug]` and `[run_id]`, passing `site_slug` and `run_id` in the handoff inputs.

## Source: operator 2026-10-12
46 new issues pulled. We need to consolidate and chart them out. Are they all new? When were they submitted? Use slot b consultant (active in this herdr tab already)

Slot b  wrote it now, so get it and consolidate

1a | 2a |

## Agent findings
Opening map by A and B at 23cd3d8c9, 2026-10-12: [map-merged](slots/map-merged.md), [map-A](slots/map-A.md), [map-B](slots/map-B.md).

#222's output-path defect is distinct from #216's input defect, both inside this one dispatch outcome (B). #222 completion owner is this chart.
