# U2: neutral-reader rewrite of identity records and warm cells

## 1. Goal

Remove trade/home-services reader framing from the editorial identity pool and the four warm archetype cells (plan D1-D2, brief criterion 2). IDs, structure and every seed stay byte-identical; only prose changes. Leaf `neutral-identities`; you own only the two data files.

## 2. Acceptance criteria

1. `editorial-identities.json`: all 20 records keep `identity_id`, the four text fields and `_schema_version` unchanged in shape; no record's text names a niche-specific reader or niche-specific subject matter (no homeowner/renter/household/home systems, no plumbing/HVAC/roof/trade/job-site framing). Records keep their editorial lens (comparer, triage voice, numbers-first …) expressed niche-neutrally.
2. `archetypes.json`: exactly the four warm cells (lines ~368, 413, 458, 503 — master_practitioner, patient_teacher, field_veteran, methodical_diagnostician with `temperament: "warm"`) change `writing_instructions_template` so "help a homeowner understand what matters next" reads neutrally (e.g. "help a reader understand what matters next"); every other key and value in those cells — including `tone_of_voice_template`, all `*_seed` values and the stance phrase — is unchanged. The other 32 cells are untouched.
3. `bun test ./.claude/skills/arch-define-entity/test/ ` and `bun test --test-name-pattern="same seed" ./.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts` passes — the pins test proves identical persona draws (the fixture-seed test belongs to U1 and fails here by design).

## 3. Read-first list

- `.claude/skills/arch-define-entity/data/editorial-identities.json` — the 20 records.
- `.claude/skills/arch-define-entity/data/archetypes.json` — warm cells at lines 368, 413, 458, 503.
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` `renderTemplate` (:576-580) — `{niche}` and `{geography}` are interpolated at render time; niche specificity lives there, not in the record text.
- `.claude/skills/arch-define-entity/test/select-identity.test.ts` `BANNED_PATTERNS` — fields must stay free of digits, credentials, treatment/medical terms, staffing words and dates (existing test `pool_content_ban_uc2` enforces this).
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

- `editorial-identities.json`: rewrite `site_reason`, `topic_focus`, `research_method`, `voice` per record. Records needing real change (rest get a consistency pass): ed-01 ("homeowners", building/inspection), ed-05 ("a homeowner", building codes), ed-09 ("local weather", regional failure patterns), ed-10 ("renters and new owners", lease constraints), ed-12 ("household", "the space"), ed-13 (injury statistics, jobs requiring professionals), ed-15 (water/air damage), ed-17 ("homes age", "housing stock"), ed-20 (workmanship, contractor process). Keep each record's distinct angle; write for an unnamed reader. Do not introduce digits, credentials, staffing, medical or date words (BANNED_PATTERNS above).
- `archetypes.json`: the four warm cells' `writing_instructions_template` only. Example direction: "Favor step-by-step answers, reassuring context, and careful caveats that help a reader understand what matters next without making inflated claims, keep the <stance> stance visible, answer the user's likely follow-up, and make {geography} feel specific without overusing place names." Keep `{business_name}`/`{geography}` placeholders and each cell's distinct stance phrase.
- JSON must stay valid, 2-space indented, same key order, no trailing changes (end the file with a single newline like today).

## 5. Do-not, reasons and exceptions

- Do not touch `identity_id`s, record order, `_schema_version`, cell keys or seed numerics — criterion 1 pins identical draws; any structural change is a defect, not a choice.
- Do not edit the other 32 cells or any file outside these two; no renames, no formatting churn.
- Do not insert `{niche}` or new placeholders into record text — records are copied verbatim into briefs/personas (`prepare-briefs.ts` `editorial_identity`); `{niche}` only renders in cell templates.
- No banned-word-list additions anywhere; the brief forbids word-list proof.
- Return a mismatch with evidence rather than rewriting the pinned selection or adding fields.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Rewrite `archetypes.json` (4 small string edits).
3. Rewrite `editorial-identities.json` (20 records × 4 fields; edit in place).
4. `akrogon run-check --name u2-identity-tests -- bun test ./.claude/skills/arch-define-entity/test/` and `akrogon run-check --name u2-draw-pins -- bun test --test-name-pattern="same seed" ./.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts` — exit 0.
5. Commit `refactor(arch-define-entity): niche-neutral identity records and warm cells`.

Advisory: 2 files, ~15 turns.

## 7. Commands

- `akrogon run-check --name u2-identity-tests -- bun test ./.claude/skills/arch-define-entity/test/`
- `akrogon run-check --name u2-draw-pins -- bun test --test-name-pattern="same seed" ./.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts`

## 8. Done-when, evidence and report

Done when both commands exit 0, the diff shows only prose changes inside the two files, and you can paste the commit ID and both `check <name>: 0 <path>` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
