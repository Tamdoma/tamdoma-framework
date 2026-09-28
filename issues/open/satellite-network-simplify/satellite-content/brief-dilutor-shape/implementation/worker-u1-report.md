# brief-1 unit report: dilutor projection plus brief validation at prep

Commit: 4abd4fd76f7ecabc38eff2f7140156c439b32785 (detached HEAD, 2 files)

## Red (before script change)

bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts

(fail) AC1.1 provenance-stamped dilutors project to {url, title} and every brief validates
  error: brief page-01: additionalProperties violations for "source" and "verified_at" on /dilutors/0 and /dilutors/1
(fail) AC1.3 an uppercase sitemap slug halts PREP_BRIEF_SCHEMA_INVALID and writes nothing
  Expected: 1, Received: 0 (prep exited 0)
17 pass, 2 fail

## Green (after script change)

Same command: 19 pass, 0 fail, 1009 expect() calls.

## Full skill dir

bun test ./.claude/skills/write-satellite-content/test/
123 pass, 3 fail, 126 tests.
The 3 failures are in phase-close.test.ts (content-writing / content-verify / prep closes),
all blocked by a pretool hook: [tamdoma][BLOCK][effort-pin-missing] skill frontmatter has no
model/effort pin. Verified pre-existing: identical 3 failures on the stashed base commit
(4 tests in phase-close.test.ts: 1 pass, 3 fail) with this unit's changes removed.

## Section 7 commands

export AKROGON_BASE=1c45ab409a3c3baa1203ea5a039e54eb2745f7f8
bun run hooks:parity -> 17 pass, 0 fail
bun run contracts:verify -> contracts: ok (warnings only, unrelated skill subroutine metadata)
bun run hooks:typecheck -> clean (tsc --noEmit -p tsconfig.hooks.json)

## Implementation notes

- DilutorsDoc types plan entries as {url, title, source?, verified_at?}; siteInputs projects
  to {url, title} when building dilutorsBySlug (plan D1).
- Module-top Ajv2020({allErrors: true, strict: false}) compile of
  SKILL_DIR/data/page-brief.schema.json, same loader as assemble-page.ts (plan D3).
- briefJson validates the built brief and halts via halt('BRIEF_SCHEMA_INVALID', ...) with
  first Ajv error's instancePath/message/schemaPath before stringify (plan D2, D4).
- Bad-Slug test vector needs no hooks: sitemap slug copied verbatim fails the schema slug
  pattern; halt inside the site loop precedes all writes (plan D5).
