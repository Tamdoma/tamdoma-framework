# Worker brief 1 — direction module + gate

Worktree: `/home/ivan/.akrogon/worktrees/framework/editorial-direction-u1`
Unit: U1 (plan decisions D1, D2; criteria C1, C7)

## 1. Goal

Create the shared editorial-direction schema module and the blocking prep
gate `editorial-direction-complete`. The module is the one definition the
gate, prepare-briefs (a later unit) and the instructions' agreement test
all read.

## 2. Acceptance criteria

1. `bun test ./.claude/skills/write-satellite-content/test/direction-gate.test.ts` passes end to end.
2. Gate script `scripts/check-editorial-direction.ts <config> <network_root> <network_id>`:
   - exits 0 when every affected site (per `affectedSites(ledger, config)`) has a direction covering each page kind its sitemap uses;
   - a kind missing from `section_intents` prints a `DIRECTION_INVALID` line naming the site and the kind, no line for a passing site;
   - two sites whose normalized intent sequence for a kind is equal prints a `DIRECTION_INVALID` line naming both sites and the kind;
   - a missing file prints a `DIRECTION_MISSING` line naming the site; a schema-invalid file prints a `DIRECTION_INVALID` line naming the failing field (test: `section_intents` when a kind's intent list is empty);
   - any failure → exit 1; usage error → exit 2.
3. `verification-gates.json` gains `{id:'editorial-direction-complete', routes:['prep'], blocking:true, script:'scripts/check-editorial-direction.ts', args:['${network_config_path}','${network_root}','${network_id}']}`.

## 3. Read-first

- `.claude/skills/write-satellite-content/scripts/check-chrome-set.ts` — the script to mirror (resolveRepoPathField, assertValidSatelliteConfig → HALT→line, readNetworkLedger, affectedSites, one line per failure, exit code).
- `.claude/skills/_shared/libraries/artifact-contract.ts` — `ArtifactLoadStop`, `loadJsonArtifact`, `parseWithSchema`, `schemaErrorField`.
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/sitemap-contract.ts` — `loadSitemap` (returns `Sitemap` with `pages[].page_kind`).
- `.claude/skills/write-satellite-content/test/direction-gate.test.ts` — the red test; read every assertion and its helpers (`makeRepo`, `writeSitemap`, `writeDirectionForSite`).
- `.claude/skills/write-satellite-content/test/direction-fixture.ts` — `DirectionDoc` fixture shape the schema must accept.
- `.claude/skills/write-satellite-content/verification-gates.json` — entry shape.
- `ponytail.md` in this skill folder.

## 4. Change list and interfaces

New `scripts/editorial-direction.ts` exporting:
- `DIRECTION_SCHEMA` — JSON-schema object (`ajv/dist/2020` shape like the sitemap/brief schemas; `properties` must be a plain object the test reads `Object.keys(DIRECTION_SCHEMA.properties)` on) with keys `_schema_version` (const `'1.0.0'`), `site_id` (string), `reader_purpose` (string, min length), `required_facts` (string[]), `section_intents` (object, `additionalProperties: {type:'array', items:{type:'string',minLength:1}, minItems:1}`, no other props). `required` = all five. `additionalProperties:false`.
- `DirectionDoc` type matching the schema.
- `parseDirection(value, file)` via `parseWithSchema` under prefix `'DIRECTION'` (add `'DIRECTION'` to `ArtifactPrefix` in artifact-contract.ts) → codes `DIRECTION_MISSING`/`DIRECTION_UNREADABLE`/`DIRECTION_INVALID` for free.
- `loadDirection(file)` via `loadJsonArtifact`.
- `intentsFor(direction, kind): string[] | undefined` → `direction.section_intents[kind]`.
- `normalizeFragment(text): string` → lowercase, strip non-alphanumeric to spaces (or punctuation-collapse), collapse whitespace, trim. Must satisfy: `' The Verdict '` → `'the verdict'`; uppercased + padded intents equal the originals.

New `scripts/check-editorial-direction.ts` mirroring `check-chrome-set.ts`:
- same `main(args)` usage contract (3 args, `resolveRepoPathField` on the first two, `readNetworkLedger(networkId)`).
- Expected sites: `affectedSites(ledger, config)`.
- Per affected site, in order: `loadSitemap(networkRoot/siteId/03-ia/sitemap.json)` (ArtifactLoadStop → failure line `code`/`field` from the stop), then `loadDirection(networkRoot/siteId/04-content/editorial-direction.json)` (ArtifactLoadStop → line carrying `error.code`, e.g. `DIRECTION_MISSING`, `DIRECTION_INVALID` + `field`).
- Coverage: every distinct `page_kind` across `sitemap.pages` must be a `section_intents` key. Missing kind → `DIRECTION_INVALID` line with `field=section_intents/<kind>` (must contain the site id and the kind string).
- Collision: per kind, map each site's `section_intents[kind]` through `normalizeFragment` and compare sequences; an equal pair across two sites → `DIRECTION_INVALID` line naming both site ids and the kind (e.g. `field=section_intents/article`). Compare in config/affected order so the line is deterministic.
- Line format: `<CODE>: site=<id>[ second site in collision lines] file=<rel> field=<f> code=<code>` — mirror the chrome line shape; the test only requires the code string, site id(s) and kind text to appear. One line per failure, all printed, then exit 1.
- Config validation failure → the HALT→`DIRECTION_INVALID: <detail>` line + exit 1 like the chrome gate.

`verification-gates.json`: append the entry above.

`artifact-contract.ts`: add `'DIRECTION'` to `ArtifactPrefix`.

Owned paths: the two new scripts, `verification-gates.json`,
`artifact-contract.ts` (the one-line union change). Nothing else.

## 5. Do-not

- Do not write or edit any test. The committed `direction-gate.test.ts` is the contract; a wrong or red test returns a mismatch.
- Do not touch `prepare-briefs.ts`, `verify-network.ts`, `assemble-page.ts`, `body-h1.ts`, page-kind docs or identity data — other units own those.
- Do not add fallbacks, retries or extra schema versions.
- Do not change existing loaders' prefixes or codes.
- Return a mismatch with evidence instead of widening scope; the exception is a revised brief from A. Every exclusion above exists because sibling units own the named files and the committed test is the proof.

## 6. Steps

1. Read check-chrome-set.ts, artifact-contract.ts, sitemap-contract.ts, the test file and the fixture.
2. Write `scripts/editorial-direction.ts`.
3. Add `'DIRECTION'` to `ArtifactPrefix`.
4. Write `scripts/check-editorial-direction.ts`.
5. Add the verification-gates entry.
6. Run the command in section 7 until green.

Advisory size: ~3 files plus the 2 one-line edits, under ~16 turns.

## 7. Commands

`akrogon run-check --name 'u1-gate' -- bun test ./.claude/skills/write-satellite-content/test/direction-gate.test.ts`

## 8. Done-when, evidence, report

All section-2 criteria green on the committed diff, commit id returned
with the report, changed files and reasons, test result pasted via the
run-check cite line, limitations and unverified criteria named.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
