# 2026-04 Opus 4.7 Hardening Audit

## Section 1 - Hook Rule Order

Verified from `.claude/hooks/infrastructure/enforcement/engine.ts`.

```text
handoff-schema:       20
phase-sequence:       21
library-injection:    22
manifest-enforcement: 23
context-embed:        24
spawn-gate:           40
```

Implication: Stage 3 integration tests must exercise the schema/contract band in this order. `spawn-gate` remains advisory and runs after the blocking schema/contract rules.

## Section 2 - Subroutine Contract Skill Reconciliation

Concrete dispatcher-capable target set on disk:

Standard contract targets:
- `arch-create-analytics-config`
- `arch-create-ia`
- `arch-create-wireframe`
- `arch-design-landing-wireframe`
- `cast-broadcast-framework-update`
- `design-create-components`
- `design-create-compositions`
- `design-create-design-system`
- `design-create-mockup`
- `meta-create-blueprint`
- `meta-create-skill`
- `meta-update-skill-subroutines`
- `test-audit-deliverable`
- `test-audit-technical-seo`
- `test-review-code`
- `test-verify`
- `write-content`
- `write-draft-landing-copy`

Variant contract target:
- `dev-build-astro`

Notes:
- `cast-broadcast-framework-update`, `design-create-design-system`, `test-verify`, and `write-draft-landing-copy` all expose dispatcher-capable subroutines on disk and are not unit-execution-only.
- Both reconciliation candidates from synthesis are real dispatcher skills on disk: `arch-create-analytics-config` and `meta-update-skill-subroutines`.
- Final outcome: 18 standard contract targets plus 1 `dev-build-astro` variant.

## Section 3 - Per-Skill Process Classification

Startup/context-loading steps that always run before targeted dispatch:

Standard startup rule:
- Run `Step 0` plus any `Step 0.x` startup/context-loading steps before subroutine dispatch.
- Skip unrelated post-dispatch phase sequencing once startup is complete.

Per-skill classification:

| Skill | Always-run startup/context-loading | Post-dispatch work that can be skipped on targeted dispatch |
|------|------------------------------------|-------------------------------------------------------------|
| `arch-create-analytics-config` | handoff load + input validation | phased planning/apply sequence |
| `arch-create-ia` | Step 0, Step 0.5, Step 1 | scope-specific mapping and deliverable writing |
| `arch-create-wireframe` | Step 0, Step 0.5, Step 1 | wireframing process and finalize |
| `arch-design-landing-wireframe` | Step 0, Step 1 | downstream conversion-structure sequence |
| `cast-broadcast-framework-update` | Step 0, environment/input validation | formatting, send, result handling |
| `design-create-components` | Step 0, Step 0.5, Step 0.7 | build/finalize rounds after targeted dispatch |
| `design-create-compositions` | Step 0, Step 0.5, Step 1 | planning/build/finalize rounds after targeted dispatch |
| `design-create-design-system` | Step 0, Step 0.5, Step 1 | token-definition/finalize sequence |
| `design-create-mockup` | Step 0 and startup context loading | variant/page build sequence after targeted dispatch |
| `dev-build-astro` | Step 0 and all Step 0.x startup gates | internal phase sequence when no targeted subroutine is requested |
| `meta-create-blueprint` | Step 0, input validation | blueprint generation sequence |
| `meta-create-skill` | Step 0, input validation | scaffold/build sequence |
| `meta-update-skill-subroutines` | Step 0, input validation | parse/validate/write/update sequence |
| `test-audit-deliverable` | Step 0, input validation | universal/category/finalize passes |
| `test-audit-technical-seo` | Step 0, input validation | planning/validation/finalize sequences |
| `test-review-code` | Step 0 | multi-pass review sequence |
| `test-verify` | Step 0, verification target load | selected verification contract |
| `write-content` | Step 0, Step 0.5, input validation | unit/batch/research/seo/conversion execution |
| `write-draft-landing-copy` | Step 0, input validation | copywriting/editing/finalize sequence |

Unit-execution-only skills that require explicit subroutines:
- `arch-create-wireframe`
- `design-create-components`
- `design-create-compositions`
- `design-create-mockup`
- `meta-create-skill`
- `test-audit-deliverable`
- `test-audit-technical-seo`
- `write-content`

## Section 4 - `dev-build-astro` Variant

Concrete variant contract:

- Without `handoff.subroutines`: run the full internal phase sequence documented by the skill. `parallel_mode: internal` remains authoritative for the mixed sequential/parallel flow.
- With `handoff.subroutines`: run `Step 0` and any `Step 0.x` startup/context-loading steps, then dispatch only to the requested subroutines in array order.
- Targeted dispatch does not grant permission to skip startup or invent alternate execution order.

Representative handoff shapes:

```json
{
  "$schema": "handoff-v1",
  "skill": "dev-build-astro",
  "mode": "blueprint",
  "inputs": {
    "output_path": ".",
    "project_name": "website"
  }
}
```

```json
{
  "$schema": "handoff-v1",
  "skill": "dev-build-astro",
  "mode": "blueprint",
  "subroutines": ["phases/page-assembly"],
  "inputs": {
    "output_path": ".",
    "project_name": "website",
    "composition_maps_path": "/.spec/workspaces/website/deliverables/design/compositions/project/",
    "component_library_path": "/.spec/workspaces/website/deliverables/design/components/project/_component-library.html",
    "writer_content_path": "/.spec/workspaces/website/deliverables/writing/pages/project/"
  }
}
```

## Section 5 - `skill-registry.ts selftest` Surface

Verified from `.claude/hooks/infrastructure/skill-registry.ts`.

`selftest` validates:
- registry build succeeds
- at least one manifest can be loaded when present
- unknown skill lookup returns `null`

`selftest` does not validate:
- that `legacy_full` `libraries.required[]` entries have `default_load: true`
- that required library files exist
- that library declarations are complete
- that subroutine contract wording is present in SKILL files

Reason Stage 2 keeps both gates:
- Gate A (`skill-registry.ts selftest`) validates registry/manifest loading shape.
- Gate B (`hooks:verify-libraries`) validates the context-loading contract, including `legacy_full` default-load requirements.

## Section 6 - `_shared/common-boilerplate.md` Inclusion Mechanism

Verified from `.claude/skills/_template/SKILL.md`.

Current mechanism:
- The template already references shared boilerplate by path and anchor using the `See: /.claude/skills/_shared/common-boilerplate.md#...` pattern.
- No inline duplication mechanism is required for the new No Fill-In Contract.

Implementation choice:
- Add new anchor sections in `_shared/common-boilerplate.md`.
- Add lightweight references from `_template/SKILL.md` and targeted skills rather than duplicating prose.

## Section 7 - Canonical Subroutine Path Resolver Location

Canonical resolver location:
- File: `.claude/hooks/validation/validate-handoff-schema.ts`
- Existing path pattern: `resolveInClaude('skills', skillName, 'subroutines', \`\${subroutineId}.md\`)`

Implementation implication:
- `subroutineFileExists(skillName, subroutineId)` should wrap this existing path pattern.
- No per-skill lookup table is needed for current repo shapes.

Known partition shapes already present on disk:
- `phases/*`
- `analytics/*`
- `targeted/*`
- `units/*`
- `batch/*`
- `finalize/*`
- `verify/*`

## Section 8 - Library Word Counts and Mojibake Decisions

Word counts for the 14-skill library migration set:

| Skill | Words |
|------|-------|
| `arch-create-analytics-config` | 1021 |
| `arch-create-ia` | 1053 |
| `arch-create-wireframe` | 940 |
| `arch-design-landing-wireframe` | 2487 |
| `cast-broadcast-framework-update` | 1171 |
| `design-create-design-system` | 2405 |
| `design-create-mockup` | 4170 |
| `dev-build-astro` | 11512 |
| `meta-create-blueprint` | 1971 |
| `meta-create-skill` | 2844 |
| `meta-update-skill-subroutines` | 1747 |
| `test-audit-deliverable` | 1557 |
| `test-audit-technical-seo` | 2915 |
| `write-draft-landing-copy` | 1698 |

No migration target crosses the 20k split threshold. `dev-build-astro` is the largest target but remains below that threshold.

Mojibake-affected markdown set identified before normalization:
- `.claude/workflow/orchestrator/input-manifest.md`
- `.claude/workflow/orchestrator/input-resolution.md`
- `.claude/workflow/orchestrator/interaction-checkpoints.md`
- `.claude/skills/design-create-components/kit/contracts.md`
- `.claude/skills/design-create-components/kit/quickref.md`
- `.claude/skills/design-create-components/SKILL.md`
- `.claude/skills/design-create-mockup/SKILL.md`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/meta-create-skill/kit/quickref.md`
- `.claude/skills/meta-create-skill/kit/skill-template.md`
- `.claude/skills/meta-create-skill/subroutines/semantic/description-generation.md`
- `.claude/skills/_template/SKILL.md`

Replacement policy used in this pass:
- mojibake arrows normalize to `->`
- mojibake em dashes normalize to `--`
- mojibake section references normalize to plain `Section`
- mojibake checklist glyphs normalize to ASCII tokens or plain text
- box-drawing mojibake normalizes to plain ASCII tree/flow text
