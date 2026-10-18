# Brief 3: U-LOAD writer-owned loaders, one link-plan schema, expected work

## 1. Goal
Sitemap, persona, link plan and dilutors each load through one loader in the skill that owns their schema. The loader returns a typed value or stops with a named code, the file and the field. Every writer parses before it writes. The silent tolerances go. One link-plan schema remains. Verify and finalize reconcile planned work. Plan decisions D8, D9, D10, D11, D12, D17.

## 2. Numbered acceptance criteria
1. `_shared/libraries/artifact-contract.ts` holds:
   - `class ArtifactLoadStop extends Error {readonly code: string; readonly file: string; readonly field: string}`, with message `<CODE>: file=<path> field=<pointer>: <detail>`. The message never contains `HALT:` or `MISSING_INPUT`.
   - `loadJsonArtifact<T>(path, prefix: 'SITEMAP'|'PERSONA'|'LINK_PLAN'|'DILUTORS', parse: (value: unknown, path: string) => T): T`. It raises `<X>_MISSING` for an absent file, `<X>_UNREADABLE` for bad JSON, and `<X>_INVALID` from the parser.
2. One loader module per file. The planned test `artifact-contracts.test.ts` fixes the exact paths and names, so read it first:
   - `arch-differentiate-satellite-anatomy/scripts/sitemap-contract.ts`: `loadSitemap` and `parseSitemap`, wrapping the existing `validateSitemap`;
   - `arch-define-entity/scripts/persona-contract.ts`: `loadPersona` and `parsePersona`. Export `validatePersona` from `generate-persona.ts` for it.
   - `arch-plan-satellite-network/scripts/link-plan-contract.ts`: `loadLinkPlan`, `parseLinkPlan`, `loadDilutors`, `parseDilutors`, using the validators `link-allocator.ts` already compiles. The link plan uses the `arch-plan-satellite-network/schemas` copy, including the `allOf` rank rule. Dilutors keep `write-network-link-plan/dilutors.schema.json`, which is not moved.
   - Map schema errors to `<X>_INVALID` with the failing instance pointer as `field`.
3. Readers move to the loaders (D9). The sitemap reader commit comes first (file shapes 2a):
   - sitemap: `prepare-briefs.ts:241`, `verify-network.ts:330` (delete the catch at 328-342), `finalize-network.ts:179`, `network-plan.ts:291,783,806,898,413`, `photo-gate.ts:144`;
   - persona: `prepare-briefs.ts:244`, `verify-network.ts:317`, `network-plan.ts:290,859`, `generate-sitemap.ts:280`;
   - link plan: `prepare-briefs.ts:242`, `verify-network.ts:303`, `finalize-network.ts:387` (delete the null tolerance), `network-plan.ts:292,431`;
   - dilutors: `prepare-briefs.ts:243`, `finalize-network.ts:388`, `network-plan.ts:448`.
   - Line numbers are from base `07eda7897`. Locate each place by its read.
4. Writers parse before writing:
   - `network-plan.ts`, before staging sitemap, persona, link plan and dilutors, after its appends and swaps (about 1107-1142);
   - `finalize-network.ts:426`, before the dilutors rewrite, keeping its current serialization.
5. Expected work (D10):
   - Verify loads each affected site's sitemap, persona and link plan through the loaders first. It then reconciles the link plan's planned page slugs against the weave manifest pages and fails `VERIFY_PLANNED_PAGES_MISSING`, naming site and slugs. No affected sites still passes.
   - Finalize keeps the `:383` skip when a site has no selected work. It fails `FINALIZE_EVIDENCE_MISSING`, naming site and slug, when planned pages need evidence and the evidence map is empty.
   - Read `expected-work.test.ts` for the exact boundary and codes.
6. One link-plan schema (D11):
   - Delete `write-network-link-plan/link-plan.schema.json` and its four `examples/link-plan.example.*.json`.
   - Remove those four pairs from `write-network-link-plan/test/fixture.ts:345-348`. This is a test file, so it goes in its own commit with `Test-Change: .claude/skills/write-network-link-plan/test/fixture.ts design file shapes 2a keeps one link-plan schema; the four pairs validated the deleted copy`.
   - Remove the old path from `admin-satellite-network-decommission/scripts/link-resolution.ts:38` and the unused path in `run-fixture-network.ts:97`. Keep link-resolution's 0.1.0 branch parser.
7. Loader stop wording (D12): `write-satellite-content/SKILL.md:111` and `arch-plan-satellite-network/SKILL.md:63` say that a loader stop is a failed step reporting code, file and field with no operator question, and that `MISSING_INPUT` is only for absent handoff inputs.
8. Planned tests go green:
   - `arch-plan-satellite-network/test/artifact-contracts.test.ts` (17 cases);
   - `write-satellite-content/test/expected-work.test.ts` (6 cases).
9. Existing suites stay green: `test:satellite-network-plan`, `test:satellite-anatomy`, `test:entity-identity`, `test:satellite-content`, `test:render-satellite`, `test:network-link-plan`, `test:satellite-network-decommission`.
   - D17: `verify-network.test.ts` and `finalize-network.test.ts` write schema-invalid sitemaps, empty dilutor lists and sometimes no persona, so they go red once the loaders are wired in.
   - Do not edit them. Return each red as a mismatch listing the test name, the fixture and the schema field. A fixes the fixtures under D17.

## 3. Read-first list
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/plan.md` (D8-D12, D17)
- The planned tests `.claude/skills/arch-plan-satellite-network/test/artifact-contracts.test.ts` and `.claude/skills/write-satellite-content/test/expected-work.test.ts` (read only)
- `generate-sitemap.ts` `validateSitemap` (682), `SitemapGenerationError` (174); `generate-persona.ts` `validatePersona` (625); `link-allocator.ts` 97-120, 212, 277
- `network-plan.ts` 150-160, 280-300, 400-460, 770-910, 1000-1170; `finalize-network.ts` 60-80, 170-190, 375-430; `verify-network.ts` 295-345, 1130-1225; `prepare-briefs.ts` 80-90, 235-250
- Cross-skill import precedent: `network-plan.ts:52`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
- Owned paths:
  - the new `_shared/libraries/artifact-contract.ts` and the three contract modules;
  - `generate-persona.ts` (export), `generate-sitemap.ts`, `network-plan.ts`, `link-allocator.ts` (export only if needed);
  - `prepare-briefs.ts`, `finalize-network.ts`, `verify-network.ts`, `dev-render-satellite/scripts/photo-gate.ts`;
  - `write-network-link-plan/` (the deletions and `test/fixture.ts`), `link-resolution.ts`, `run-fixture-network.ts`;
  - the two SKILL.md lines.
- Do not touch `write-satellite-content/subroutines/phases/prep.md` or create `verification-gates.json` (U-CHROME, next wave).
- Prerequisites: none. Shared test resource: none.

## 5. Do-not, reasons and exceptions
- Do not edit the planned tests or other existing tests. They are A's. Exception: `write-network-link-plan/test/fixture.ts` (criterion 6), in its own commit with the trailer given.
- Do not migrate readers outside the D9 list (`audit-core.ts`, `site-dist.ts`, `run-drip-cadence.ts`, `link-resolution.ts` parsing, `satellite-site-capture.ts`, `gather-network-state.ts`, `generate-satellite-tokens.ts`, `favicon-assign.ts`, `variant-assignment.ts`). The pilot covers the segment only (file shapes 2a).
- Do not change any file's shape or serialization. A `dilutors.json` shape change needs satellite-deploy-truth's agreement first.
- Do not add tolerance for unknown keys (file shapes 3a).
- Do not touch `validate-handoff-schema.ts`, `advance-phase.ts` or `skill-completion.ts`. They belong to other units.

Reasons and exceptions restated: tests are A's, except the one fixture commit. The scope is the segment only. No shape change without the other leaf. Schemas stay closed. Other units' paths stay untouched.

## 6. Ordered steps
1. `artifact-contract.ts` plus `sitemap-contract.ts`, and the sitemap readers and writer. Commit first (criteria 1-4, sitemap).
2. Persona, then link plan and dilutors, with their readers and writers (criteria 2-4).
3. Expected work in verify and finalize (criterion 5).
4. Schema deletion plus the `fixture.ts` commit (criterion 6).
5. The SKILL.md wording (criterion 7).
6. Run section 7. Return D17 reds as mismatches.

Advisory size: about 16 files and under 70 turns.

## 7. Commands
Through `akrogon run-check --name <label> -- <cmd>` from the worktree root:
- `bun test ./.claude/skills/arch-plan-satellite-network/test/artifact-contracts.test.ts ./.claude/skills/write-satellite-content/test/expected-work.test.ts`
- `bun run test:satellite-network-plan`, `bun run test:satellite-anatomy`, `bun run test:entity-identity`, `bun run test:satellite-content`, `bun run test:render-satellite`, `bun run test:network-link-plan`, `bun run test:satellite-network-decommission`
- `bun run skills:typecheck` and `bun run hooks:typecheck`

Install first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 8. Done-when, evidence and report
Done when criteria 1-8 hold, every command is green or its red is returned as a D17 mismatch with test name, fixture and field, and your commits sit on the detached HEAD with the sitemap commit first.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
