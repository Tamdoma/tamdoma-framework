# pins.md — byte-stable text + live readers (write-content)

Leaf: write-content-contradictions. Base: e612d10ee. Path root: `.claude/skills/write-content/` unless noted.
Two lists: (a) text that must stay byte-stable because a live surface parses, greps, or prints it; (b) live test/code/doc readers that consume write-content files. Anything in a fix touching these must keep the pinned token intact or update the reader in the same change.

## (a) Byte-stable text

### Identity and frontmatter keys

- `SKILL.md:2` `name: write-content` — referenced by every reader in section (b), `write-batch/SKILL.md` `batch.parent`, orchestrator routes.
- `SKILL.md:4` `description:` line — surfaced to users by the skill loader (`Skill` listing); rewrite only deliberately.
- `SKILL.md:6-7` `model: claude-sonnet-5-5` / `effort: high` — pinned by `contracts-verify.ts:356,389`, `run-batch-lane-trace.ts:444`, `check-batch-lane-trace.test.ts:51`.
- `SKILL.md` frontmatter keys `unit_execution` (`allowed_prep`, `parallel_max`, `subroutine_path`, `batching.units_per_agent_per_round`), `routes`, `context_loading` (`mode`, `targets.full`, `targets.subroutines`), `libraries.required/optional` — parsed by `subroutine-registry.ts`, `skill-registry.ts` (:474-490), `scan-context-loading.ts`, `context-build.ts` (:224-234), `parallel-execution-mandate.test.ts` (:20-21,:201-209).
- `write-batch/SKILL.md:13-40` `batch:` block — `parent: write-content`, `units:` id map (16 `units/*` ids), `repairs:` (`missing_sections`, `violations`), `reads:` (`create/review/repair`) — parsed by `context-build.ts` and asserted by `batch-scripts.test.ts:40`, `batch-size-fit.test.ts`, `inject-context.test.ts`.
- Subroutine file frontmatter keys `inputs`/`outputs_written` — `subroutine-registry.ts:141` hard-requires `outputs_written`; `scan-skill-shape.ts` `subroutine_input_shape` check is blocking.

### Emitted-output tokens (format pins)

- `<!-- section: {id} -->` and `<!-- METADATA -->` markers (contracts.md:284, :292; templates.md) — consumed by shared section-shape tooling; page readers split on them.
- `## SEO Principles Applied` heading + 12-row table shape (contracts.md:292, :473-500).
- `## Handoff Notes` / METADATA block fields (`created, skill, status, business, page_type, slug, route, target_location`) — contracts.md:269-277.
- Status vocabulary `pending | in_progress | complete | failed` (contracts.md:380-385) — parsed by batch-lane fit/sync and manifest enforcement.
- Failure reason template `reason: "Missing [field]"` (contracts.md:57; unit files' Step-1 checks).
- Halt codes `MISSING_INPUT: wireframes_path` etc. (extract-unit-specs.md:175, :133) — grepped as halt signals.
- Unit vocabularies: `unit_type` enum (contracts.md:370), legal `unit_id` `"privacy" | "terms" | "disclaimer"` (legal-page.md:88), commerce-functional ids `"cart","checkout","account","wishlist","order-tracking"` (:109), resource_type `"pillar"|"spoke"` (resource-page.md:135).
- `business_type` enum `[PLB, SAB, B2B, B2C, ECOMMERCE]` (SKILL.md:35) and `business_scope` enums — asserted consistent across unit frontmatter by the scan.

### Spec/manifest field names (cross-file contract tokens)

- Config keys `parallel_max`, `units_per_agent_per_round`, `total_batches`, `batch_id`, `batch_sequence`, `output_dir` (contracts.md:355-433; extract :727-815) — read live by `repairs-envelope.ts:42-50` (fallback `config.units_per_agent_per_round` else 8) and `batch-lane.ts:79` (`envelope.output_dir`).
- Spec fields `unit_spec_path`, `manifest_path`, `unit_id`, `path`, `output_path`, `spec_path`, `repair`, `sections`, `internal_links`, `resource_topic`, `seo.title/description/keywords`, `business.*`, `brand.*`, `team.people`, `location_details.*`, `legal_source(_path)`, `business_data_path`, `content_research_path`, `ia_path`, `wireframes_path` — declared in contracts.md spec schema and matched across extract/unit/subroutine inputs.
- `batch:` spec sub-object `{ batch_id, sequence }` (extract :760-777).

### Quoted prose strings that are effectively API

- templates.md skeleton files: 16 page templates with fixed section markers and `[…]` placeholders (`[Brand Name]`, `[Store/Brand Name]`, `[Value Proposition Headline]`); quoted question strings at templates.md:85, :89, :365, :455, :497, :708, :821.
- quickref.md:26-58 decision tree and :197-262 mini-templates (abbreviated but cited by units and R20).
- `kits` path token `kit/` + file names `contracts.md`, `templates.md`, `quickref.md` — referenced throughout SKILL.md, units, and `context-build` kit wiring.
- Library paths `libraries/humanizer-seo-reconciliation.md`, `libraries/press-release/INDEX.md`, `libraries/brand-voice/INDEX.md` etc. under `libraries:`/`context_loading` — each entry is resolved to a real file by `context-build.ts`; `batch.libraries` in write-batch points at `libraries/humanizer-seo-reconciliation.md`.
- Subroutine route strings `prep/extract-unit-specs`, `prep/init-manifest`, `research/competitor-analysis`, `research/entity-extraction`, `research/page-section-intelligence`, `seo/blueprint-application`, `structure/paragraph-validation`, `conversion/cta-vectorization`, `targeted/missing-sections`, `targeted/violations`, `finalize/sync-manifest`, `units/*` — resolved to `subroutines/<route>.md` by `subroutine-registry.ts:26-28` and `context-build.ts:270-279`.

## (b) Live readers of write-content files

| reader | what it reads | pins |
|---|---|---|
| `.claude/hooks/infrastructure/subroutine-registry.ts` | `subroutines/<id>.md` frontmatter | file existence by route id; `outputs_written` required (:141); `loadSubroutineInputs`/`resolveRouteEntries`/`resolveSubroutinePath` |
| `.claude/hooks/infrastructure/skill-registry.ts` | `SKILL.md` frontmatter | `routes` (:183-189,261), `context_loading.targets.subroutines` (:474-490) |
| `.claude/skills/_shared/scripts/context-build.ts` | `SKILL.md` `routes`/`context_loading`/`libraries`, `subroutines/**` files, kit files | has-subroutines-needs-routes gate (:167-169); per-subroutine library targets (:224-234); subroutine file lookup flat or nested SKILL.md (:270-279) |
| `.claude/skills/_shared/scripts/batch-lane.ts` | manifest + `_batch-assignments` envelope | `output_dir` (:79), `units[].path`, `config.units_per_agent_per_round`, batch ids |
| `.claude/skills/_shared/scripts/repairs-envelope.ts` | envelope `units_per_batch`/`config.units_per_agent_per_round` | fallback 8 (:42-50) — ties R1/R2 to real behavior |
| `.claude/skills/_shared/scripts/inject-context.ts` | write-batch handoff items `repair.kind` → `repairs` map → write-content `subroutines/targeted/*.md` | missing mapped file = non-zero exit (asserted inject-context.test.ts:552-565) |
| `.claude/hooks/scripts/scan-skill-shape.ts` (`bun run skills:scan`) | whole skill dir | `catalog_presence`+`surjection` (SKILL.md subroutine table vs subroutines/ files), `subroutine_input_shape` blocking (:30-152) |
| `.claude/hooks/tests/scan-context-loading.ts` (`hooks:verify-libraries`) | `libraries`/`context_loading` frontmatter | `library-mode-missing` gate (:236); every context_loading target's libraries validated |
| `.claude/hooks/tests/parallel-execution-mandate.test.ts` | `SKILL.md` `unit_execution` block | allowed_prep membership, parallel_max/units_per_agent_per_round, UNIT_EXECUTION_SKILLS catalog (:375-490) |
| `.claude/hooks/tests/manifest-enforcement.test.ts` | write-content SKILL frontmatter + `units/service-page` invocations | unit dispatch manifest gates (:409-539) |
| `.claude/hooks/tests/inject-context.test.ts:556` | real file `subroutines/targeted/violations.md` | byte-stable path pin |
| `.claude/hooks/tests/batch-scripts.test.ts:40` | write-batch `batch:` frontmatter | `parent: write-content`, unit ids, `repairs.violations: targeted/violations` |
| `.claude/hooks/tests/batch-size-fit.test.ts` / `context-paging-walk.test.ts` | `context-build` against skill frontmatter + write-batch `batch:` | slot paging over real unit/repair maps |
| `.claude/hooks/tests/context-embed.test.ts` | skillName `write-content`, `skillPath .claude/skills/write-content/SKILL.md` (:90-102) | dispatch embed contract |
| `.claude/hooks/tests/ensure-spec-exists.test.ts` | write-content SKILL frontmatter `batch:` shape (:179-180) | spec-exists gate contract |
| `.claude/hooks/tests/handoff-resolver.test.ts` | `getSkillInputs`, `loadSubroutineInputs` | `inputs` frontmatter shape (name/description/required) |
| `.claude/hooks/tests/handoff-fit.test.ts:98` | `batch.parent: write-content` | parent token |
| `.claude/hooks/tests/blueprint-phase-split.test.ts:40` | phase names `content-writing`/`content-writing-prep`/`content-writing-finalize`, `execSkill: write-batch`, `parentSkill: write-content` | phase-split contract |
| `.claude/hooks/tests/blueprint-resolution.test.ts` | `skill: write-content` fixtures (:152-312) | resolution fixtures |
| `.claude/hooks/tests/check-batch-lane-trace.test.ts:51` | `write-content` model/effort from frontmatter | SONNET pin |
| `.claude/workflow/scripts/contracts-verify.ts:356,389` | SKILL.md `model`/`effort` | `claude-sonnet-5-5` + `high` |
| `.claude/workflow/scripts/run-batch-lane-trace.ts:444` | `DECLARED_PIN_SKILLS = ['write-content','write-batch']` | model/effort declared pins |
| `.claude/workflow/scripts/run-context-acceptance.ts:668` | `writing/write-content/dr-maintenance` writer path | acceptance fixture |
| `.claude/workflow/orchestrator.md`, `patterns.md` | `write-content` name in workflow docs | doc-level references |

## Notes for fixers

- The two widest blast radii: (1) `batch:` unit-id map in write-batch must stay in 1:1 step with `units/*` files and SKILL.md catalog; (2) `config.units_per_agent_per_round` is read by three places (extract step 8, contracts schema, repairs-envelope fallback) — the R1/R2 fix must converge all of them plus `batch-lane` chunking semantics.
- `subroutines/targeted/violations.md` + `targeted/missing-sections.md` are the only subroutine files with a live-rename test; deleting or renaming them breaks `inject-context.test.ts` immediately.
- No reader consumes `internal_links`, `resource_topic`, `business_address`, etc. — spec-field drift rows (R41-R44, R50, R53) break writer output, not tooling.
