# U3 — Seed topic facts through the producer composition (plan D8, wave 1)

## 1. Goal

The Summit seed (`satellite-write/seed/`) gains a real `00-network/topic-facts.json` built by the same `buildTopicFactsFile` composition the producer runs — real captured CDC text, real binding hashes — so prep (U4) has facts to embed and the spine test (U5/A) has a real supply chain to assert. The builder script `capture-topic-facts.ts` is new fixture tooling; it runs once, and its outputs are committed.

## 2. Acceptance criteria

1. New `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-topic-facts.ts` (runnable: `bun <path>`), which:
   - Resolves `SEED_ROOT` from `../../../workflow/scripts/record-satellite-write-stage` (exported there) and `NETWORK_ID` likewise.
   - Computes the binding itself (the CLI `--freeze` path cannot run on the seed: `pages_sha256` binds `previewSiteDraws` and the seed's empty `page-records.json` fails the draw): `configHash` over the committed `seed/control/satellite-network-config.json` raw JSON; `pagesHash` over `SiteDrawResult`s reshaped from the committed `seed/artifact/site-1/03-ia/sitemap.json` (`{site_id: 'site-1', status: 'drawn', sitemap}` — `pagesHash` reads only `site_id` + `site.sitemap.pages` `slug`/`display_title`/`page_kind`); `citationsSha256` = `sha256(readFileSync(seed citations.json))` as `fitInput` does; `captures_sha256` = `capturesSha256(readCaptures(outputDir))`.
   - Writes `seed/artifact/00-network/citations.json` if absent: `_schema_version '1.0.0'`, `sources` naming both seed dilutor URLs, `citations` entries `{url, title, source_url, observed_at}` per the citations schema ($defs.citation; `observed_at` format `date`), the CDC entry (`https://www.cdc.gov/falls/`) carrying `publisher: 'Centers for Disease Control and Prevention'`; `publisher` is what prep and the writer will print verbatim.
   - Captures the CDC URL through the producer's own `runCapture({mode:'capture', url, publisher, outputDir}, stdout)` from `arch-discover-providers/scripts/topic-facts.ts` — the only network call, one anonymous GET, covered by the leaf grant. A capture landing `usable: false` fails loudly (throw with the record's status/chars); report it, never work around it.
   - Writes `seed/artifact/00-network/topic-facts-judgments.json`: `{pages: [{site_id:'site-1', slug:'walking-back-after-a-knee-injury', facts:[{excerpt, source_url:'https://www.cdc.gov/falls/'}]}]}` with `excerpt` copied verbatim from the committed capture's `text` (read it back, pick a stable sentence or two that names falls/older adults; `buildTopicFactsFile` verifies it verbatim so a wrong excerpt halts).
   - Calls `buildTopicFactsFile(judgments, input, now, NETWORK_ID)` with `input: BoundFactsInput` = `{networkId: NETWORK_ID, preview: <minimal DrawPreview — buildTopicFactsFile reads only binding/topic_pages/citations/captures; check the type and fill what the type requires>, binding: <the four hashes>, topic_pages: [{site_id:'site-1', slug:'walking-back-after-a-knee-injury', page_kind:'article', display_title:'Walking back after a knee injury'}], citations, captures}` then stamps `recording = {revision: <current repo HEAD sha>, captured_at: <now>, command: 'bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-topic-facts.ts'}`, re-validates via `parseTopicFacts`, and writes `seed/artifact/00-network/topic-facts.json` through `writeJsonFile`.
2. Committed artifacts: `citations.json`, `topic-facts-judgments.json`, `captures/<sha>.json` (the real CDC capture record), `topic-facts.json` under `seed/artifact/00-network/`; the script itself under `scripts/`.
3. `topic-facts.json` holds exactly one page entry — `site-1/walking-back-after-a-knee-injury`, `page_kind: 'article'` — whose facts carry `id` (16-hex), the verbatim excerpt, `source_url` the CDC URL, `publisher` the citation's publisher, `observed_at`/`capture_sha256` from the capture record; `binding` holds the four derived hashes; `recording` names the HEAD revision and the command.

## 3. Read-first

- `.claude/skills/arch-discover-providers/scripts/topic-facts.ts` — `BoundFactsInput`, `buildTopicFactsFile` (~398), `runCapture` (~554), `readCaptures`, `capturesSha256`, `normalizeCaptureText`, `FactsJudgments`, `parseTopicFacts`
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` — `configHash` (~94), `pagesHash` (~83), `fitInput` citations hash (~110)
- `.claude/skills/_shared/scripts/site-draws.ts` `SiteDrawResult`/`DrawPreview` (~93-116)
- `.claude/workflow/scripts/record-satellite-write-stage.ts` — `SEED_ROOT`, `NETWORK_ID`, `SITE_ID`
- Seed layout: `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/seed/{control,artifact}/`
- `.claude/skills/arch-discover-providers/schemas/{topic-facts,citations}.schema.json`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

- New script + four seed artifact files. Owned paths: `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-topic-facts.ts` and `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/seed/artifact/00-network/{citations.json,topic-facts-judgments.json,captures/,topic-facts.json}`. No shared test resource; wave-1 peers own code and docs; A (U5) replays the seed through the real spine test.

## 5. Do-not

- Do not fetch any URL besides the single CDC dilutor GET through `runCapture`; do not invent excerpt text — read it from the real capture.
- Do not edit existing seed files, the sitemap, or `record-satellite-write-stage.ts` (A updates `GRANT` in the U5 wave).
- Do not hand-write `topic-facts.json` content beyond stamping `recording`; `buildTopicFactsFile` composes and validates it.
- Do not edit tests. The spine test asserting on these files is already committed red.
- Reasons/exceptions restated: a capture problem or a `buildTopicFactsFile` halt is a mismatch/blocker reported to A verbatim, never patched around.

## 6. Ordered steps

1. Read the producer script's types; write `capture-topic-facts.ts` (AC 1).
2. Run it (`bun` on the script). On `TOPIC_FACTS_CAPTURE_FAILED` or a `usable:false` record, report verbatim and stop — that is the grant's blocker path.
3. Pick the excerpt from the committed capture's `text`, write judgments, rerun to completion; confirm `topic-facts.json` validates (the builder already re-validates) and shows the criteria shape.
4. Commit script + artifacts with `Test-Change` trailers for every touched path under `fixtures/` (the path rule matches the `fixtures` segment): one trailer per file.

Advisory size: ~5 files, ~15 turns.

## 7. Commands

```bash
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-topic-facts.ts
bun -e "const {loadTopicFacts}=await import('./.claude/skills/arch-discover-providers/scripts/topic-facts'); const f=loadTopicFacts('.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/seed/artifact/00-network/topic-facts.json'); console.log(JSON.stringify(f.pages.map(p=>[p.site_id,p.slug,p.facts.length])))"
```

## 8. Done-when and report

Script exits 0; committed `topic-facts.json` loads via `loadTopicFacts` and carries the criteria shape. Keep output only through `akrogon run-check --name u3-<label> --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-topic-facts/topic-facts-writing -- <cmd>` and cite its `check` line. Commit carries `Test-Change:` trailers naming each fixture path added and the reason (topic-facts-writing D8 seed facts).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
