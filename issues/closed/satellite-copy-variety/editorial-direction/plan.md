# Plan: editorial-direction

Synthesis, direct (debate: no). Sources: brief.md, design.md, live surfaces
under `.claude/skills/write-satellite-content/`, `.claude/shared/satellite-markdown/`,
`.claude/skills/arch-define-entity/` and the prep-caller test harnesses.
Design locks confirmed live: `check-chrome-set.ts` + `verification-gates.json`
is the gate pattern; `affectedSites(ledger, config)` is the affected-set
definition; `ArtifactLoadStop` is the loader-error pattern; `findBodyH1s` in
`.claude/shared/satellite-markdown/body-h1.ts` is the heading detector
(frozen renderers ship their own inline copy, so refactoring it touches no
bundle); `loadPersona` schema-validates every persona read (voice fields
always present on read); `repairBrief` spreads the stored prep brief into
page repair inputs; `prepare-briefs` writes briefs only for affected sites
already.

No env vars, grants or paid operations. `akrogon status editorial-direction`
shows no `Missing:` lines. Proofs use hand-written fixtures only (operator
lock: no model runs; standing-design records the committed direction file as
the labelled hand-written input).

## Decisions

D1 — Direction artifact: one file per site at
`<site>/04-content/editorial-direction.json`, shape
`{_schema_version:'1.0.0', site_id, reader_purpose, required_facts[],
section_intents: {kind: [ordered intent strings]}}`. Per-site files keep
existing snapshots authoritative (design outline-source). The module
`scripts/editorial-direction.ts` exports the schema object
(`DIRECTION_SCHEMA`), `DirectionDoc`, `parseDirection`/`loadDirection`
(artifact-contract `parseWithSchema`/`loadJsonArtifact`, `ArtifactLoadStop`
with code/field), `intentsFor(direction, kind)` and `normalizeFragment`
(lowercase, collapse whitespace, trim). Gate, prep and the instructions'
agreement test read this one module (standing-design shared-rule).

D2 — Gate `editorial-direction-complete` in `verification-gates.json`:
prep route, blocking, `scripts/check-editorial-direction.ts`,
args `['${network_config_path}','${network_root}','${network_id}']`, same
shape as `chrome-copy-complete`. Script mirrors `check-chrome-set.ts`:
config validation, `affectedSites` expected set, per site
`loadSitemap` + `loadDirection`, schema failures and missing files each
print one stdout line `DIRECTION_INVALID: site=<id> file=<rel> field=<f>
code=<code>` (missing file: `DIRECTION_MISSING`), one line per failure,
exit 1 on any. Coverage: every sitemap `page_kind` must appear in
`section_intents` with ≥1 intent; failure names `field=section_intents/<kind>`.
Collision: for each kind, compare `normalizeFragment`-mapped intent
sequences across affected sites; an equal pair prints one line naming both
sites and the kind.

D3 — Brief fields (`prepare-briefs.ts` + `data/page-brief.schema.json`):
`siteInputs` gains `direction: loadDirection(04-content/editorial-direction.json)`
so a missing/invalid file halts like every other artifact read.
`briefJson` emits `direction` (the page-kind slice:
`{reader_purpose, required_facts, section_intents: intents[kind]}`) and
flat `tone_of_voice`, `temperament`, `writing_instructions`,
`voice_seed: {sentence_length_band, formality, clause_depth_target}` —
signature/banned transitions and sensory_preference are never copied
(criterion 2). Brief `page_kind` values not in `section_intents`
(`dilutor_choice` only) omit `direction`; every other kind is a sitemap
kind so the file covers it. Schema: `direction`,
`tone_of_voice`, `temperament`, `writing_instructions` added to `required`
with strict property objects (no transition/sensory keys on `voice_seed`);
`dilutor_choice` repair briefs are never schema-validated (verify writes
them raw), so the `direction: intents[kind] === undefined` branch stays
unreachable for schema purposes.

D4 — `repairBrief` in `verify-network.ts`: `SiteCtx` gains `persona:
Persona` and `direction: DirectionDoc | undefined` (loaded at the site
context build where `persona` already loads; `existsSync`-guarded so a
site built before this leaf still verifies). The prep-brief copy path
already carries everything (spread). The two fallback builders
(`page_unit` absent → dilutor_choice; page without a stored brief) add
`direction` (kind slice via `intentsFor`, omitted for `dilutor_choice` or
an absent file) and the four voice fields from `site.persona`.
`ITEM_KIND` gains `part_label_heading: 'paragraphs'` so the new finding
routes to the paragraphs worker.

D5 — Part-label check (`scripts/page-kind-parts.ts` + `body-h1.ts` +
`assemble-page.ts`): `PART_LABELS` = `Record<CanonicalPageKind,
{required: string[]; optional: string[]}>` filled from the 15 current
files' `required_sections`/`optional_sections` backtick lists — the one
definition the instructions' agreement test and assembly read (design
part-label-check). `body-h1.ts` extracts `findBodyHeadings(markdown)`
returning `{line, text, tag}`; `findBodyH1s` keeps its signature as the
`h1` filter (frozen renderers keep their bundled copy). `assemble-page.ts`
scans `findBodyHeadings(sessionBody)` right after the existing h1 loop:
any heading whose `normalizeFragment(text)` equals a normalized label of
`brief.page_kind` emits `addFinding('paragraphs', 0,
'part_label_heading: <text> at body line <n>')` and returns before hash
checks, same position as `body_h1`. Unknown kinds yield no labels → no
scan.

D6 — Page-kind docs: all 15 `page-kind-*.md` lose `Output structure`
numbered order, `Use this part order`, validation `in order`, `the
glossary` mandate and `sitemap order` child-listing. Each gains an
Inputs line for `direction.section_intents` (the site's ordered intents
for this kind steer the page's section plan; labels name coverage duties,
never headings) and keeps `required_sections`/`optional_sections` lists,
`body_link_host`, `dilutor_link_count`, sentinel rules and supplied-fact
limits. `topic_hub`/`topic_cluster` children list keeps "link every child
exactly once" without sitemap order; child differences come from supplied
facts only (design binding). Home/about replace the fixed opening part
with "open in the site's voice on what the reader came for; use
`site_reason`'s meaning, never open with the site describing itself".
`quickref.md` Writing brief gains the precedence line (direction →
editorial_identity → voice fields). `repair-paragraphs.md` gains the
`part_label_heading` item resolution and a line that repair prose follows
the brief's direction and voice fields. `prep.md` gains the direction
step before the script (write per affected site from sitemap kinds, peer
directions and existing briefs read-only, then run
`check-editorial-direction.ts` and fix until clean). `batch/SKILL.md` and
`write-satellite-content/SKILL.md` name direction/voice where the brief is
described, only where they already name brief contents.

D7 — `editorial-identities.json` rewrite: all 20 `site_reason` values lose
the "This site exists …" frame; each keeps its reason, topic_focus and
voice meaning but opens on a distinct noun or verb phrase, never a shared
first-three-words. Other fields (`identity_id`, `topic_focus`,
`research_method`, `voice`) stay byte-identical so selection ids and
banned-word tests are undisturbed. The client-voice-spine seed's custom
ed-07 record is untouched (invented fixture, already non-"This site").

D8 — `assemble-page.test.ts` `baseBrief` gains `direction`/`tone_of_voice`/
`temperament`/`writing_instructions`/`voice_seed` so every existing
fixture brief stays schema-valid under D3. `content-batch-schemas.test.ts`
`VALID_BRIEF` gains the same; the recorded `client-voice-spine` briefs
gain `direction` (the committed seed file's slice) + voice fields via a
deterministic post-impl regeneration note in the worker brief — the (a)
equality test compares parsed objects, so the recorded files must hold the
new fields exactly.

## Read-first paths

- `.claude/skills/write-satellite-content/scripts/check-chrome-set.ts` +
  `verification-gates.json` — gate shape to mirror.
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`
  (`siteInputs`, `briefJson`, `validateBriefSchema`) and
  `data/page-brief.schema.json`.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
  (`repairBrief` ~1246, `ITEM_KIND` ~122).
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts`
  (findings ~375) + `.claude/shared/satellite-markdown/body-h1.ts`.
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-*.md`,
  `phases/prep.md`, `kit/quickref.md`, `targeted/repair-paragraphs.md`.
- `.claude/skills/arch-define-entity/data/editorial-identities.json` +
  `test/select-identity.test.ts`.
- `.claude/skills/_shared/libraries/artifact-contract.ts` (`ArtifactLoadStop`,
  `loadJsonArtifact`, `parseWithSchema`).
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts`
  (`affectedSites`).
- `.claude/hooks/tests/client-voice-spine.test.ts` (recording comparison).
- `learnings/LESSONS.md` — seed-fed-blacklist-replan (draw under original
  config order — identity pool rewrite keeps id assignments so no re-draw).

## Interfaces

- `scripts/editorial-direction.ts`: `DIRECTION_SCHEMA`,
  `DirectionDoc {_schema_version, site_id, reader_purpose, required_facts,
  section_intents}`, `loadDirection(file)`, `parseDirection(value, file)`,
  `intentsFor(direction, kind): string[] | undefined`,
  `normalizeFragment(text): string`.
- `scripts/page-kind-parts.ts`: `PART_LABELS: Record<CanonicalPageKind,
  {required: string[]; optional: string[]}>`, `partLabelsFor(kind)`.
- `body-h1.ts`: `findBodyHeadings(markdown): {line, text, tag}[]`;
  `findBodyH1s` unchanged signature.
- `prepare-briefs.ts`: `SiteInputs.direction: DirectionDoc`.
- Finding codes: gate `DIRECTION_MISSING`/`DIRECTION_INVALID`; assembly
  `part_label_heading` (kind `paragraphs`).

## Ordered checklist — waves (subagents mode, ≤3 per wave)

Wave 1 (parallel):
- U1 `scripts/editorial-direction.ts` + `scripts/check-editorial-direction.ts`
  + `verification-gates.json` entry (D1, D2). Proof: `direction-gate.test.ts`.
- U2 `scripts/page-kind-parts.ts` + `body-h1.ts` refactor +
  `assemble-page.ts` part-label finding (D5). Proof: `assemble-page.test.ts`
  new cases.
- U5 `editorial-identities.json` rewrite (D7). Proof: `select-identity.test.ts`
  new `site_reason frames` case + existing banned-word/pinning cases.

Wave 2 (parallel, after wave 1):
- U3 docs: 15 `page-kind-*.md` + `prep.md` + `quickref.md` +
  `repair-paragraphs.md` + SKILL.md touch-ups (D6). Depends on U2 (the
  agreement test imports `PART_LABELS` and `DIRECTION_SCHEMA` from U1).
  Proof: `direction-instructions.test.ts`.
- U4 `data/page-brief.schema.json` + `prepare-briefs.ts` (`siteInputs`,
  `briefJson`) + `verify-network.ts` (`SiteCtx`, `repairBrief` fallback
  builders, `ITEM_KIND`) (D3, D4). Depends on U1's loader/type. Proofs: appended
  `prepare-briefs.test.ts` criterion-2 case, appended `verify-network.test.ts`
  criterion-3 case.
- U6 `assemble-page.test.ts` `baseBrief` field additions +
  `content-batch-schemas.test.ts` `VALID_BRIEF` additions (D8). Writes
  against the U4 shape fixed in this plan; proof lands when U4 merges.

Wave 3 (serial, after wave 2):
- U7 recorded `client-voice-spine` brief updates: edit the four
  `fixtures/client-voice-spine/satellite-write/recording/briefs/*.json`
  deterministically — insert `direction` (the committed seed file's slice
  for each slug's kind) plus `tone_of_voice`, `temperament`,
  `writing_instructions`, `voice_seed` (from `seed/.../persona.json`,
  band/formality/clause_depth only). `git diff` must show only the new
  fields; then the satellite-lane (a)/(b) tests pass.
- U8 e2e/harness reconciliation sweep: rerun every touched test file,
  plus the e2e files seeded in the planning commit, fixing only
  seed/shape mismatches (never weakening assertions).

Serial-solo does not apply: waves 1 and 2 hold ≥2 independent units, so the
run is delegated regardless of config.

## Acceptance criteria → proof

C1 (gate pass/missing-kind/collision lines): `direction-gate.test.ts` —
new file, currently fails (script absent). Command:
`akrogon run-check --name 'direction-gate' -- bun test ./.claude/skills/write-satellite-content/test/direction-gate.test.ts`. Size: seconds. Rerun on: gate script, schema module, verification-gates.json.

C2 (brief fields, no transition pools): appended case in
`prepare-briefs.test.ts` — red until U4 lands. Command:
`akrogon run-check --name 'direction-briefs' -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`. Size: ~1-2 min. Rerun on: prepare-briefs.ts, schema.

C3 (repair input carries direction): appended case in
`verify-network.test.ts` — red until U4 lands. Command:
`akrogon run-check --name 'direction-repair' -- bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts`. Size: minutes. Rerun on: verify-network.ts.

C4 (docs keep coverage, drop order): `direction-instructions.test.ts` —
red until U3 lands. Command:
`akrogon run-check --name 'direction-docs' -- bun test ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts`. Size: seconds. Rerun on: subroutine docs, page-kind-parts.ts, editorial-direction.ts.

C5 (site_reason frames): appended `site_reason frames` case in
`select-identity.test.ts` — red until U5 lands. Command:
`akrogon run-check --name 'identity-frames' -- bun test ./.claude/skills/arch-define-entity/test/select-identity.test.ts`. Size: seconds. Rerun on: editorial-identities.json.

C6 (part-label refusal + shared definition): appended cases in
`assemble-page.test.ts` plus the agreement test in
`direction-instructions.test.ts` — red until U2 lands. Command:
`akrogon run-check --name 'part-label' -- bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts`. Size: minutes (file also runs live prep). Rerun on: assemble-page.ts, page-kind-parts.ts, body-h1.ts.

C7 (update-cycle read-only built site): `direction-gate.test.ts` cycle
case — gate exits 0 for the open site only and real prep leaves the
deployed site's stored briefs byte-identical. Command: same as C1. Rerun
on: gate, prepare-briefs.ts.

Full gate: `akrogon run-check --name 'cheap' -- <printed cheap command>`
at implement end (`akrogon verify` covers it for the phase move).

## Failure modes

- `dilutor_choice` repair briefs omit `direction` (kind absent from the
  file). They are never schema-validated — verify writes them raw — so
  `required: direction` stays honest for every brief prep emits.
- Persona fixtures already carry voice fields (schema 1.1.0), so
  `siteInputs` needs no fallback; a malformed persona halts in
  `loadPersona` before direction code runs.
- Frozen renderers bundle their own body-h1 copy; the shared module
  refactor never touches `renderers/`.
- `verify-network.test.ts` repair briefs come from hand-written
  `writeBrief` fixtures — seeded with the new fields in the planning
  commit, so the repair input inherits them via the copy path.
- `livePrepRun`/e2e seeds write directions per produced sitemap — if a
  site's sitemap lacks a kind the direction expects, `writeDirectionForSite`
  covers exactly the used kinds, so no mismatch.

## Open limitation

Whether a real prep session writes directions that differ in substance and
whether writers follow them stays unproven until the operator's live run
(standing-design's recorded-output rule; named in the design's
interpretation).

## Dependencies

None. `contact-route`, `site-nav-routes`, `network-copy-review` and
`all-kind-design-review` are sibling leaves; this leaf touches none of
their owned surfaces (contact naming, nav/composition, rendered part
headings stay with them).

## Implementation notes (2026-10-26)

- 2026-10-26 check.repair B: keep legacy brief fields optional at the assembly schema boundary without rewriting stored briefs (design: "Existing snapshots stay authoritative"), and refuse uncovered pending-idea page kinds in prep and repair inputs (brief criteria 1–3).

- The design's open point "which validator enforces part order" resolved at
  implementation: no script enforces it. Grepping verify-network.ts,
  assemble-page.ts, finalize-network.ts and shared/satellite-markdown for
  order checks returns no part-order logic — the prescriptions were
  instruction-only, so the change is doc-only under D6 with no code
  unenforcement needed.
