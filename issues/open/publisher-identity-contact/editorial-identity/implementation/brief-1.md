# Brief U1: identity pool, persona 1.1.0, generator draw

## 1. Goal

Implement plan D1, D2, D3, D15 (generator slice): the editorial identity pool file, persona schema 1.1.0, and the deterministic identity draw in `generate-persona.ts` with pure exports and unit tests.

## 2. Numbered acceptance criteria

- UC1 Pool file exists at `.claude/skills/arch-define-entity/data/editorial-identities.json` with shape `{_schema_version:"1.0.0", records: EditorialIdentity[20]}`, ids `ed-01`..`ed-20` unique, every text field nonblank. Verified by new unit tests.
- UC2 No pool record names a person, credential, date, headcount, staffing claim, or treatment claim. Verified by a unit test grepping for banned patterns (digits for dates/headcounts, credential words, treatment verbs) plus the worker's own read-through.
- UC3 `persona.schema.json` const is `1.1.0` with required `editorial_identity` (identity_id pattern `^ed-[0-9]{2}$`, four nonblank strings). A 1.1.0 persona validates; a persona missing the field fails.
- UC4 `generatePersona` accepts required handoff input `identity_blacklist: string[]`, validates entries against the pool, picks deterministically via `identitySeed = sha256(niche|geography|site_type|seed|canonicalIdentityBlacklist)` over records sorted by `identity_id` using the existing `hashIndex`/`pick` machinery with label `editorial-identity`, and writes the full record to `persona.editorial_identity`.
- UC5 Legacy draws unchanged: the existing `deterministicSeed` computation is untouched and the `generate-persona.test.ts` regression table (brand_archetype, temperament, persona_id) passes exact. Same inputs produce byte-identical personas including the same identity.
- UC6 Pure exports `selectEditorialIdentity(records, blacklist, seed)` and `assertIdentityPoolFits(poolSize, siteCount)` exist; empty eligible set halts `identity_pool_exhausted` with a message naming pool size and needed count. Unit tests cover both, including the halt message contents.

## 3. Read-first list

- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` (copy the `hashIndex`/`pick`/`canonicalBlacklist` pattern for the identity draw)
- `.claude/skills/arch-define-entity/data/persona.schema.json`
- `.claude/skills/arch-define-entity/test/generate-persona.test.ts` (regression table, handoff builders)
- Skill folder `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths (this unit only): `data/editorial-identities.json` (new), `data/persona.schema.json`, `scripts/generate-persona.ts`, `test/generate-persona.test.ts`, `test/select-identity.test.ts` (new, for UC1/UC2/UC6; worker may fold into generate-persona.test.ts instead).

Prerequisites landed: none. Consumed output: none. Shared test resource: none.

```ts
interface EditorialIdentity {
  identity_id: string; // ^ed-[0-9]{2}$
  site_reason: string;      // why the site exists, nonblank
  topic_focus: string;      // what it covers, nonblank
  research_method: string;  // how it researches, nonblank
  voice: string;            // narrator voice, nonblank
}
```

Pool records must read as coherent wholes (reason/focus/method/voice consistent with each other), varied across all 20, with no person name, credential, date, headcount, staffing claim, or treatment claim. Avoid digits entirely in record text to keep the ban test simple.

Handoff: `identity_blacklist` is required (like `archetype_blacklist`); unknown ids halt `invalid_identity_blacklist`. Existing test handoffs gain `identity_blacklist: []`.

## 5. Do-not, reasons and exceptions

- Do not touch `network-plan.ts`, brief/evidence schemas, or any `write-satellite-content` file: sibling units own them; overlapping edits break cherry-picks. Exception: none.
- Do not change the persona_id formula, business-name rendering, archetype selection, or voice-seed composition: brief criterion 2 requires legacy draws byte-identical. Exception: none.
- Do not weaken the regression table or schema tests to fit the code: D16 requires updates to new shapes, not weakened assertions. Exception: none.
- Do not change plan scope or an interface: return a mismatch with evidence to B instead. Exception: a revised brief from B authorizing the change.
- Restated: sibling files stay untouched so picks stay clean; legacy draws stay exact so peers stay valid; tests stay strict so regressions show; scope changes go back to B.

## 6. Ordered steps

1. UC1/UC2: author the 20-record pool file; add `test/select-identity.test.ts` asserting record count, unique ids, nonblank fields, and the content ban (red: file missing; green: pass). (~1 file, keep each record 1-2 sentences per field.)
2. UC3: update `persona.schema.json` to 1.1.0 with required `editorial_identity`; extend the new test to validate a 1.1.0 persona and reject one missing the field.
3. UC4/UC6: implement `identity_blacklist` validation, `identitySeed`, `selectEditorialIdentity`, `assertIdentityPoolFits`, and the persona write in `generate-persona.ts`; unit-test determinism, blacklist exclusion, and both halt messages.
4. UC5: update `generate-persona.test.ts` handoffs with `identity_blacklist: []`, assert `editorial_identity` present and deterministic; run the full file and confirm the regression table exact.
5. Run section 7 commands.

Advisory size: about 5 files and under 20 turns.

## 7. Commands

Run from the worktree root. Install once first: `bun install`.

- Targeted: `bun test ./claude/skills/arch-define-entity/test/generate-persona.test.ts ./claude/skills/arch-define-entity/test/select-identity.test.ts` (keep the `./` prefixes; adjust the second path if tests were folded into the first file).
- Changed-test: `export AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`.

## 8. Done-when, evidence and report

Done when UC1-UC6 pass, both commands in section 7 pass, and the worker commits only its owned paths on the detached worktree with message `editorial-identity u1: identity pool, persona 1.1.0, generator draw`. Return the commit id, pasted command results, and the four lines below. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
