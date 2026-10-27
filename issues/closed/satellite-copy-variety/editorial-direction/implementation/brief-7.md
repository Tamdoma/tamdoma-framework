# Worker brief 7 — recorded client-voice-spine briefs gain the new fields

Worktree: `/home/ivan/.akrogon/worktrees/framework/editorial-direction-u7`
Unit: U7 (plan D8; criteria C2/C3 fixture parity)

## 1. Goal

The four recorded prep briefs in the client-voice-spine fixture gain the
`direction` and voice fields real `prepare-briefs.ts` now emits, so the
recorded-writer tests (verify-network's end-to-end case and the
client-voice-spine lane's (a) recording equality) stay true.

## 2. Acceptance criteria

1. `bun test ./.claude/hooks/tests/client-voice-spine.test.ts` passes end to end — in particular the (a) recorded-vs-produced brief equality and (b) voice-presence cases.
2. `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — the `recorded writer bodies assemble, finalize and verify clean` case passes (60/60 green file-wide).
3. `git diff` on each recorded brief shows ONLY added fields (`direction`, `tone_of_voice`, `temperament`, `writing_instructions`, `voice_seed`); no existing value changes.

## 3. Read-first

- `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/briefs/{home,about,contact,walking-back-after-a-knee-injury}.json` — the four recorded briefs.
- `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/seed/artifact/site-1/04-content/editorial-direction.json` — committed direction; `section_intents` keys `home`/`about`/`article`/`contact`.
- `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/seed/artifact/site-1/01-persona/persona.json` — source of `tone_of_voice`, `temperament`, `writing_instructions`, `voice_seed` (copy ONLY `sentence_length_band`, `formality`, `clause_depth_target` into the briefs' `voice_seed`).
- `.claude/hooks/tests/client-voice-spine.test.ts` — how recording and produced briefs are compared (parsed-object equality per the (a) test).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` `briefJson` — the exact emitted shape (direction slice = `{reader_purpose, required_facts, section_intents}`).

## 4. Change list

- Each recorded brief gains:
  - `direction`: `{ reader_purpose, required_facts }` copied verbatim from the seed direction file, plus `section_intents` = the file's array for that brief's `page_kind` (walking-back-after-a-knee-injury is `article`; check each brief's own `page_kind` field).
  - `tone_of_voice`, `temperament`, `writing_instructions`: verbatim from the seed persona.
  - `voice_seed`: `{ sentence_length_band, formality, clause_depth_target }` from the seed persona's `voice_seed` — no `signature_transitions`, `banned_transitions` or `sensory_preference` keys.
- Field placement: insert next to `editorial_identity` so key order reads like real prep output (precedence is irrelevant to JSON equality, but keep it tidy).

Commit message must carry `Test-Change:` trailers — one per changed file —
e.g. `Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/briefs/home.json implement U7: recorded brief gains the direction and voice fields prepare-briefs now emits; no existing expectation changed`.

Owned paths: the four `recording/briefs/*.json` files only.

## 5. Do-not

- Do not write or edit tests, scripts, the seed direction file, seed persona, or the `seed/artifact` tree (except nothing — seed tree stays untouched).
- Do not change any existing recorded field value.
- Return a mismatch with evidence instead of widening scope; the exception is a revised brief from A. These exclusions exist because recordings are the contract for real prep output and only the new emitted fields belong in them.

## 6. Steps

1. Read the seed direction, seed persona and one recorded brief.
2. Edit all four recorded briefs.
3. Diff-check that only the five fields were added.
4. Run the commands in section 7 until green.

Advisory size: 4 files, under ~15 turns (client-voice-spine replays a fixture network — expect ~1-3 min).

## 7. Commands

`akrogon run-check --name 'u7-voice' -- bun test ./.claude/hooks/tests/client-voice-spine.test.ts`
`akrogon run-check --name 'u7-verify' -- bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts`

## 8. Done-when, evidence, report

Section-2 criteria green, commit id with `Test-Change:` trailers, changed
files and reasons, run-check cite lines, limitations and unverified
criteria.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
