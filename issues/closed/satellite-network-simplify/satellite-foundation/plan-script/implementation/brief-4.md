# Brief 4: Schema mapper (#50.3, #50.1 emitter)

## 1. Goal

Implement plan D5. Checklist item 12. Acceptance A4-A5. Depends on brief-3's `hashIndex` export;
verify it exists and return a mismatch if the signature differs.

## 2. Numbered acceptance criteria

1. `schema-mapper.ts` renders every sitemap page from its `mapping.json` cell (`template_id` + flat
   token substitution) into `02-schema` output validating `schema.schema.json`, for all four site
   types and every page kind in the mapping.
2. `payload[0]['@type']` equals the cell's `top_entity` on every page; local_qa `topic_cluster` and
   `geo_cluster` lead with `CollectionPage` (#50.3). Test over all mapping cells.
3. The mapper enforces the purity gate inline: positive top-entity match, and refusal with the
   process.md codes when a `Review` or `Person` node would appear. No emitted page carries Review or
   Person. Tests for both gates.
4. `identityBindingHash(intake, personaId, geography, seedHex)` is the design block verbatim:
   `sha256(canonical_json(intake) + "|" + personaId + "|" + geoKey(geography) + "|" + seedHex)` with
   canonical JSON `null` when intake is absent (#50.1). Unit tests pin both the present and absent
   preimages with fixed vectors.
5. Seeded draws import `hashIndex` from `generate-persona.ts`; no second copy exists (grep proves it).
6. Unknown mapping cell (site_type/page_kind pair absent from `mapping.json`) halts `MAPPING_MISS`
   naming both values.

## 3. Read-first list

- `plan.md` D5 and the `renderSiteSchema` interface (`/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-foundation/plan-script/plan.md`)
- `design.md` "Identity binding hash" (same folder)
- `.claude/skills/arch-discover-page-schema/{mapping.json,process.md,entity-intake.md,slots.md,schema.schema.json}`
- `.claude/skills/arch-discover-page-schema/templates/` (template shapes)
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` (`hashIndex` import)
- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` (`geoKey`)
- `.claude/hooks/infrastructure/hash-canonical.ts`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- All worktree-relative paths resolve under `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`.

## 4. Change list and needed interfaces

Files: new `.claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts` (create the skill
dir with `scripts/` and `test/`; SKILL.md lands in brief-10); new tests in that `test/` dir.

```ts
export function identityBindingHash(intake: EntityIntake | null, personaId: string, geography: SiteGeography, seedHex: string): string;
export function renderSiteSchema(args: { siteType: SiteType; sitemap: Sitemap; persona: Persona; intake: EntityIntake | null; geography: SiteGeography; seedHex: string; siteBaseUrl: string }): SiteSchema;
```

Reuse `Persona`/`SiteType`/`SiteGeography` types from their owners; reuse the canonical-JSON helper
behind `stableJsonForHash`. `EntityIntake` is the config schema's entity_intake shape. Token sources
follow process.md "Producer-Bound Token Sources"; unresolved `content-weaver:*` slots stay as `$ref`
markers per `slots.md`.

## 5. Do-not, reasons and exceptions

- Do not edit `mapping.json`, templates, or any arch-discover-page-schema doc; brief-10 owns doc
  updates. Reason: this unit is a pure producer. Exception: none.
- Do not duplicate `hashIndex`, `geoKey`, or canonical JSON. Reason: DRY. Exception: none.
- Do not write anything under `issues/` in the worktree. Reason: the lifecycle refuses it. Exception: none.
- Do not alter plan/design scope; return a mismatch with evidence instead. Exception: a revised brief from B.
- Restated: schema sources stay read-only because this unit only produces; shared helpers stay shared
  because duplication drifts; `issues/` stays untouched because the lifecycle rejects it; scope changes
  come back as mismatches unless B revises this brief.

## 6. Ordered steps

1. `identityBindingHash` with fixed-vector tests first, red then green (criterion 4).
2. Cell renderer + `renderSiteSchema` with schema-validation tests per site type (criteria 1-2).
3. Purity gates + `MAPPING_MISS` tests (criteria 3, 6).
4. Grep for `hashIndex` copies (criterion 5); run section 7.

Advisory size: about 3 files, under 20 turns; work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run in `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/plan-script`:

```sh
export AKROGON_BASE=409eb0264bed608b81e73869399b78ee3724aa9e
bun run hooks:parity && bun run contracts:verify
bun test ./<new test files for this brief>
```

`bun test` paths need the `./` prefix. Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted red/green outputs and section 7 passes.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
