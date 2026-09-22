# Brief 1: QA transition pool data fix

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/qa-transition-pools`. All paths below are relative to it.

## 1. Goal

Fix the QA voice-pool data per plan D1, D2, D3, D4: the 12 tainted `transitions.json` entries become neutral phrases of the same shape, and each of the four QA archetypes (`master_practitioner`, `patient_teacher`, `field_veteran`, `methodical_diagnostician`) ends with exactly 26 entries.

## 2. Numbered acceptance criteria

- B1.1: None of the three tainted phrases (`for a homeowner reading this, the safest distinction is`; `in field terms, the answer turns on`; `before choosing a fix, the evidence to check is`) appears in `transitions.json`. Replacements keep the source shape: `for <neutral audience> <reading verb> this, the safest distinction is`; `in <neutral> terms, the answer turns on`; `before <neutral choice verb> <neutral object>, the evidence to check is`. Verification: grep for the old phrases returns nothing; a 14-term vocab scan over the file returns zero hits.
- B1.2: Each QA archetype has exactly 26 entries that are 26 unique phrases, pairwise distinct across all four QA archetypes and disjoint from every legacy phrase. Verification: count and uniqueness script output.
- B1.3: No new signature phrase exactly equals any phrase in its archetype's `banned-transitions.json` pool or in `universal-bans.json`. Verification: exact-match intersection script returns empty.
- B1.4: `transitions.json` stays valid JSON with shape `{ _schema_version: '1.0.0', entries: [{ phrase, archetype_affinity }] }`, legacy entries byte-identical, and the existing skill suite still passes.

## 3. Read-first list

- `.claude/skills/arch-define-entity/data/voice-pools/transitions.json` (QA block near lines 1265-1421; inspect live structure first)
- `.claude/skills/arch-define-entity/data/voice-pools/banned-transitions.json` (disjointness reference)
- `.claude/skills/arch-define-entity/data/voice-pools/universal-bans.json` (exclusion set)
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts:371-375` (`pickMany` dedupes, so depth means unique phrases)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Existing pattern to copy: legacy archetype entries carry archetype-exclusive full phrases; new QA phrases follow that invariant.
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- Edit only `.claude/skills/arch-define-entity/data/voice-pools/transitions.json`: rewrite the 12 tainted entries as 12 distinct neutral phrases (3 per archetype, D2 shapes), add 18 new neutral entries per QA archetype (lead-in clause ending in a connective such as `is`, `on`, `with`, `to`; voice per archetype: master_practitioner decisive, patient_teacher guiding, field_veteran plainspoken, methodical_diagnostician procedural).
- 14-term vocab list (lowercase substring): `homeowner`, `contractor`, `technician`, `tradesman`, `crew`, `jobsite`, `in field terms`, `choosing a fix`, `install`, `repair call`, `service call`, `patient`, `clinic`, `treatment`. Watch substrings: `crew` inside `screw`, `install` inside `installation`, `clinic` inside `clinical`. Run the scan, do not eyeball.
- Live ground facts (re-verify, do not trust blindly): legacy archetypes hold 26 entries / 8 unique each with archetype-exclusive phrases; QA holds 8 entries / 8 unique shared identically across all four; per QA archetype sig∩ban=0, sig∩univ=0, ban∩univ=0.

## 5. Do-not, reasons and exceptions

- Do not touch `generate-persona.ts`, `archetypes.json`, `universal-bans.json` content, `banned-transitions.json`, or any test file: locked exclusions, this unit is data-only. Exception: none; a blocked exclusion returns a mismatch.
- Do not copy the legacy triplicated-8 row pattern for QA: `pickMany` dedupes, so duplicated rows would preserve the 7-from-8 overlap defect. Exception: none.
- Do not weaken any acceptance criterion or invent a narrower vocab list: the 14 terms are fixed in the design. Exception: a revised brief from B.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: no code, test, or other-pool edits (they belong to other units or are excluded); no duplicated QA rows (they defeat the fix); no criterion changes without a revised brief.

## 6. Ordered steps

1. `transitions.json` (B1.1 red): run the 14-term scan and per-archetype counts on the current file; paste the red evidence (expect 12 hits, 8 entries per QA archetype).
2. `transitions.json` (B1.1, B1.2, B1.3): rewrite the 12 entries and add the 72 entries.
3. `transitions.json` (B1.1-B1.4 green): rerun scan (zero hits), counts (26 each), uniqueness (26 unique each, QA-cross disjoint, legacy disjoint), exact-disjointness from banned plus universal (empty); run the section 7 commands.
- Advisory size: about 1 file and under 6 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Configured changed-test command (AKROGON_BASE supplied):

```sh
AKROGON_BASE=e75bc9a6147f0e7624f1b2f78bb826083c2672b3 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Targeted check derived from repo tools (the real red/green evidence for this data change; the configured command does not exercise skill data):

```sh
bun test ./.claude/skills/arch-define-entity/test/generate-persona.test.ts
```

Run both from the worktree. Do not run the full suite; B runs it after the final unit.

## 8. Done-when, evidence and report

Done when B1.1-B1.4 hold with pasted red then green scan/count output and both section 7 commands green. No end-to-end artifact beyond the edited JSON. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
