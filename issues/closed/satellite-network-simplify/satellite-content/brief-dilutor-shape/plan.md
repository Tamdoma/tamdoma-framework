# Plan: brief-dilutor-shape

Direct synthesis. `debate: no`, so there are no positions or rebuttals to integrate. This plan resolves implementation choices from the brief, the locked design, and live surfaces only.

Concrete scenario (verified in the worktree): plan writes `04-content/dilutors.json` entries as `{url, title, source, verified_at}` (`arch-plan-satellite-network/scripts/link-allocator.ts:286-291`, `source: 'fresh'`, live `verified_at`). `prepare-briefs.ts` `briefJson` copies `inputs.dilutorsBySlug` verbatim into briefs. `page-brief.schema.json` allows only `{url, title}` per dilutor with `additionalProperties: false`. Prep never validates, so it exits 0; every worker then fails with `ASSEMBLY_BRIEF_SCHEMA_INVALID` at `assemble-page.ts`. Matches live-replay `report.md` blocker #2.

## Read first

- `docs/reference-index.md`, `.claude/skills/AREA.md`
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (`siteInputs`, `briefJson`, main write order)
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts:31-60` (schema loader pattern), `data/page-brief.schema.json` (dilutor items)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:64-67` (`Dilutor` is `{url, title}`)
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts:48-66,253-291` (plan `DilutorEntry` with provenance)
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` (`writeSite`, `writePools`, `runPrep` harness)
- `learnings/LESSONS.md` (bun-test-path-needs-dot-slash, manifest-variant-optional-undermodelled, leaf-artifacts-authoritative-checkout)

## Needed interfaces (all verified present in the worktree)

- `prepare-briefs.ts` main order: smell gate (no writes) → per-site loop pushing `briefWrites`/`ledgerOps` → ledger mutations → choice deletes → brief writes → manifest plus assignments → batch-lane create. Every brief goes through `briefJson(siteId, inputs, fields, update)`.
- `assemble-page.ts` loader: `new Ajv2020({ allErrors: true, strict: false })` plus `ajv.compile(JSON.parse(readFileSync(join(SKILL_DIR, 'data', 'page-brief.schema.json'), 'utf8')))`. Same pattern in `finalize-network.ts` and `verify-network.ts`.
- `link-allocator.ts allocateSiteLinks`: emits `DilutorsFile` pages as `{slug, dilutors: [{url, title, source: 'fresh', verified_at: now}]}`.
- `prepare-briefs.test.ts` harness: `makeRepo` tmp repo, `writeSite` plan inputs with empty dilutors, `writePools`, `runPrep` spawning real prep with `CLAUDE_PROJECT_DIR` plus `TAMDOMA_TEST_SPEC_ROOT`.
- Ajv error objects carry `instancePath`, `schemaPath`, `message`.

## Decisions

- D1 Projection at the read boundary. `siteInputs` types the plan file as it really is (`{url, title, source?, verified_at?}` per dilutor entry; optional so prep tolerates both stamped and unstamped input) and projects to `{url, title}` when building `dilutorsBySlug`. Downstream keeps the existing `{url, title}` type. Provenance never exists in prep memory past the boundary.
- D2 Validation inside `briefJson`, the single choke point for both fresh and cycle briefs. Build the brief object, validate against the compiled brief schema, halt on failure; stringify only on pass. Because all ledger mutations and file writes happen after the site loop, a halt here writes nothing: no brief, manifest, assignments, handoff, ledger mutation, or choice delete.
- D3 Same schema file and loader approach as `assemble-page.ts`, no shared module. Inline `new Ajv2020({ allErrors: true, strict: false })` plus compile of `SKILL_DIR/data/page-brief.schema.json` at module top, matching the established per-script pattern. No change to `assemble-page.ts` behavior, no second copy of the schema JSON.
- D4 Halt format names site, slug, and schema path: `PREP_BRIEF_SCHEMA_INVALID: <siteId>/<slug>: <instancePath> <message> (schema: <schemaPath>)`, using the first Ajv error. Thrown via the existing `halt` helper, so exit 1 with the typed message on stderr.
- D5 Forced-invalid test vector is an uppercase sitemap slug. Prep copies slugs verbatim and asserts nothing about them, so `sitePages` with slug `Bad-Slug` produces a brief failing the schema `slug` pattern. No new test hooks or fault-injection paths in the script.
- D6 Provenance test reuses the existing harness: after `writeSite`, overwrite `04-content/dilutors.json` with link-allocator-shaped entries (`source: 'fresh'`, fixed `verified_at`), run real prep, assert each emitted brief's dilutors carry exactly the keys `url` and `title` with values preserved, and assert each brief passes an Ajv compile of `page-brief.schema.json` with assemble-page's options.

## Acceptance criteria (from brief.md, condensed)

- AC1: briefs from provenance-stamped `dilutors.json` carry dilutors as exactly `{url, title}`.
- AC2: prep validates every brief against `page-brief.schema.json` before writing, loading the same schema file the same way `assemble-page.ts` does; failure halts with a typed error naming site, slug, and schema path, and writes nothing.
- AC3: tests cover the provenance fixture yielding schema-valid briefs, and a forced invalid brief halting with the named error and no write.
- AC4: content-prep output over plan's real provenance-stamped dilutors passes `assemble-page.ts` brief validation.
- AC5: write-satellite-content tests, `bun run test:satellite-fixture-network`, `bun run hooks:typecheck`, and `bun run framework:verify` pass.

## Ordered file and criterion checklist

1. `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`: D1 projection in `siteInputs`, D2-D4 validator plus halt in `briefJson`. Covers AC1, AC2.
2. `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`: D6 provenance test (exact-keys assertion plus Ajv validation of emitted briefs), D5 uppercase-slug halt test (exit 1, error names site/slug/schema path, no briefs dir, no manifest, no assignments, no handoffs, ledger byte-identical). Covers AC3, AC4.
3. Verification runs for AC5 (below).

## Agent docs affected

No agent or human doc is affected: no doc under `write-satellite-content` describes the brief dilutor shape; SKILL.md, kit, and `prep.md` mention dilutors only as file paths and flow steps.

## Open limitation

Prep validation covers only briefs prep writes. Briefs modified after prep (worker repair copies under `briefs/repairs/`) are still validated only at assembly.

## Verification

- `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`
- `bun test ./.claude/skills/write-satellite-content/test/`
- `bun run test:satellite-fixture-network`
- `bun run hooks:typecheck`
- `bun run framework:verify`
- AC4 check inside the D6 test: each emitted brief validated with Ajv `{allErrors: true, strict: false}` compiled from `data/page-brief.schema.json`, the same file and options `assemble-page.ts` uses.

No ordering dependency: none. No credentials: the design names no secret and no `.env` entries, so no env check applies.
