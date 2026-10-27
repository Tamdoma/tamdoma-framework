# Worker brief 5 — brief fields: schema, prepare-briefs, verify repair input

Worktree: `/home/ivan/.akrogon/worktrees/framework/editorial-direction-u5`
Unit: U4 (plan decisions D3, D4; criteria C2, C3, C7)

## 1. Goal

`prepare-briefs.ts` briefs carry the site's direction slice plus persona
voice fields; `page-brief.schema.json` requires them; `verify-network.ts`
repair-input fallbacks carry the same.

## 2. Acceptance criteria

1. `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` passes end to end, including the appended `editorial-direction brief fields` describe:
   - each prepared brief's `direction` equals `{reader_purpose, required_facts, section_intents}` sliced from `<site>/04-content/editorial-direction.json` for the brief's `page_kind`;
   - `tone_of_voice`, `temperament`, `writing_instructions` equal the persona's verbatim;
   - `voice_seed` equals exactly `{sentence_length_band, formality, clause_depth_target}` — signature/banned transitions and `sensory_preference` never appear anywhere in the brief JSON;
   - every brief still passes `validateBriefSchema`.
2. `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` passes end to end, including the appended `paragraphs repair carries the page direction` describe: the repair spec's `direction` deep-equals the prep brief's and the four voice fields equal the brief's.
3. `bun test ./.claude/skills/write-satellite-content/test/direction-gate.test.ts` — all 6 cases green, including the update-cycle case's `brief.direction.reader_purpose` containing `site-2` (the page-02 brief from a pending new_article idea).
4. `bun test ./.claude/skills/write-satellite-content/test/page-kind-brief-fields.test.ts` and `content-batch-schemas.test.ts` — no regressions (fixture updates for `baseBrief`/`VALID_BRIEF` are a sibling unit; if they fail purely on missing new fields, note it and continue — schema strictness is the fix, not a loosened schema).

## 3. Read-first

- `.claude/skills/write-satellite-content/scripts/editorial-direction.ts` — `DirectionDoc`, `loadDirection`, `intentsFor`, `parseDirection` (landed on the lane; already in this worktree).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `siteInputs` (~231: loads sitemap/linkPlan/dilutors/persona), `briefJson` (~860: emits `editorial_identity` at ~872, then `validateBriefSchema` at ~880), `PersonaDoc` interface (~181 — widen to carry `tone_of_voice`, `temperament`, `writing_instructions`, `voice_seed`, or type against `Persona` from `arch-define-entity/scripts/generate-persona.ts` via `loadPersona`).
- `.claude/skills/write-satellite-content/data/page-brief.schema.json` — `additionalProperties:false`, required list.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `SiteCtx` (~230, `persona` loads at ~344, `editorialIdentity: persona.editorial_identity` at ~381), `repairBrief` (~1246: the prep-brief copy path already spreads; the two fallback builders at ~1263/~1300 need the fields), `ITEM_KIND` (~122 — `part_label_heading: 'paragraphs'` already landed).
- The three test files' appended describes — the literal contract.

## 4. Change list and interfaces

- `prepare-briefs.ts`:
  - `SiteInputs` gains `direction: DirectionDoc`; `siteInputs` loads it via `loadDirection(join(siteRoot, '04-content', 'editorial-direction.json'))` — a missing/invalid file halts as an `ArtifactLoadStop` like every other artifact read.
  - Widen `PersonaDoc` (or use `Persona`) so `tone_of_voice`, `temperament`, `writing_instructions`, `voice_seed` are available.
  - `briefJson` emits:
    - `direction: { reader_purpose: inputs.direction.reader_purpose, required_facts: inputs.direction.required_facts, section_intents: intentsFor(inputs.direction, fields.page_kind) ?? [] }` — `?? []` covers a non-sitemap kind (a cycle `new_article` kind the file doesn't list); sitemap kinds are covered by the gate.
    - `tone_of_voice`, `temperament`, `writing_instructions` verbatim from persona.
    - `voice_seed: { sentence_length_band: persona.voice_seed.sentence_length_band, formality: persona.voice_seed.formality, clause_depth_target: persona.voice_seed.clause_depth_target }` — nothing else, ever.
- `data/page-brief.schema.json`: add `direction`, `tone_of_voice`, `temperament`, `writing_instructions`, `voice_seed` to `required` and `properties`. `direction`: object, `additionalProperties:false`, required `reader_purpose`/`required_facts`/`section_intents`; `section_intents` = `{type:'array', items:{type:'string'}}`. `voice_seed`: object, `additionalProperties:false`, required `sentence_length_band`/`formality`/`clause_depth_target` (`sentence_length_band` may mirror the persona schema's sub-schema or stay `{type:'object'}` — prefer mirroring the persona schema's band bounds if cheap).
- `verify-network.ts`:
  - `SiteCtx` gains `persona: Persona` and `direction: DirectionDoc | undefined`; the site context build (~344) sets `persona` and `direction: existsSync(directionFile) ? loadDirection(directionFile) : undefined` (`04-content/editorial-direction.json`) — an absent file is allowed (sites built before this leaf still verify).
  - `repairBrief` fallback builders (the `dilutor_choice` path ~1263 and the no-stored-brief path ~1300): emit `direction` — `{reader_purpose, required_facts, section_intents}` via `intentsFor(site.direction, kind)` when a direction exists, omitting the key for `dilutor_choice` or an absent file — plus `tone_of_voice`, `temperament`, `writing_instructions`, `voice_seed` (the same three-key band slice) from `site.persona`.
  - The prep-brief copy path needs nothing (spread already carries).

Owned paths: `prepare-briefs.ts`, `page-brief.schema.json`,
`verify-network.ts` (beyond the landed ITEM_KIND line). Nothing else.

## 5. Do-not

- Do not write or edit any test. The appended describes are committed and are the contract; a wrong or red test returns a mismatch.
- Do not copy `signature_transitions`, `banned_transitions` or `sensory_preference` into any brief or repair input — the tests grep the serialized JSON for the fixture's pool phrases.
- Do not change `ITEM_KIND` further or touch `assemble-page.ts`, `body-h1.ts`, docs or identity data.
- Return a mismatch with evidence instead of widening scope; the exception is a revised brief from A. These exclusions exist because sibling units and landed code own the named surfaces and the committed tests are the proofs.

## 6. Steps

1. Read `editorial-direction.ts`, the `siteInputs`/`briefJson`/`repairBrief` sites and the three test describes.
2. Edit `page-brief.schema.json`.
3. Edit `prepare-briefs.ts` (SiteInputs + briefJson).
4. Edit `verify-network.ts` (SiteCtx + fallbacks).
5. Run the commands in section 7 until green (prepare-briefs runs live-prep fixtures; expect ~1-2 min; verify-network takes minutes).

Advisory size: ~3 files, under ~25 turns.

## 7. Commands

`akrogon run-check --name 'u5-briefs' -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`
`akrogon run-check --name 'u5-verify' -- bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
`akrogon run-check --name 'u5-gate' -- bun test ./.claude/skills/write-satellite-content/test/direction-gate.test.ts`

## 8. Done-when, evidence, report

Section-2 criteria green, commit id returned with the report, changed
files and reasons, run-check cite lines, limitations and unverified
criteria.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
