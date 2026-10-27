# Worker brief 3 — site_reason rewrites

Worktree: `/home/ivan/.akrogon/worktrees/framework/editorial-direction-u3`
Unit: U5 (plan decision D7; criterion C5)

## 1. Goal

Rewrite all 20 `site_reason` values in
`.claude/skills/arch-define-entity/data/editorial-identities.json` so the
shared "This site exists" frame is gone at the source. Every other field
of every record stays byte-identical.

## 2. Acceptance criteria

1. `bun test ./.claude/skills/arch-define-entity/test/select-identity.test.ts` passes end to end, including the appended `site_reason frames` describe:
   - no `site_reason` matches `/^this site\b/i`;
   - normalized (lowercase, non-alnum→space, collapse) first three words are unique across all 20 records.
2. Each rewrite keeps the record's original meaning — the reader benefit it already states, matching its `topic_focus`/`voice` — but opens on a distinct noun or verb phrase, not a shared first-three-words.
3. `identity_id`, `topic_focus`, `research_method`, `voice` and every other field and key are byte-identical; `git diff` on the file shows changes only inside `site_reason` string values.

## 3. Read-first

- `.claude/skills/arch-define-entity/data/editorial-identities.json` — the 20 records. Current reasons all start "This site exists …" (e.g. ed-01 'This site exists so readers can tell a routine concern from a serious one before they pay anyone.').
- `.claude/skills/arch-define-entity/test/select-identity.test.ts` — the appended `site_reason frames` describe plus the existing `selection_ids_pinned_across_rewrite` and banned-word tests your edit must keep green.
- `ponytail.md` in this skill folder.

## 4. Change list

- `.claude/skills/arch-define-entity/data/editorial-identities.json`: rewrite the `site_reason` string of all 20 records in place, keeping JSON shape, key order and formatting identical to the current file (same indent style; only the string contents change).

Rewrite guidance (all 20 must survive the uniqueness check):
- Lead with the concrete benefit, not the site's existence: e.g. ed-01 could become 'Readers need to tell a routine concern from a serious one before they pay anyone.' — but invent your own phrasing per record; do not reuse leading phrases across records.
- Keep each roughly its current length and keep its claim; the point is a different opening frame per record, mirroring how different editorial voices would actually phrase the reason.
- Vary openings across records: gerund/verb phrases, 'A reader…', 'Cost…', 'Local conditions…' etc. — the first-three-words check is the hard bound.

Owned paths: the identities JSON only.

## 5. Do-not

- Do not write or edit any test.
- Do not touch `.claude/hooks/tests/fixtures/client-voice-spine/...` — its seed copy of ed-07 is an invented fixture and stays as committed.
- Do not change any field besides `site_reason` string contents; ids and ordering are pinned by the existing tests and by persona seeds that reference `identity_id`.
- Return a mismatch with evidence instead of widening scope; the exception is a revised brief from A. These exclusions exist because identity selection is seeded by `identity_id` (replanning must reproduce the same pick) and the fixture seed is a deliberate hand-written input, not a copy to keep in sync.

## 6. Steps

1. Read the JSON and the test.
2. Rewrite all 20 strings.
3. Verify `git diff` shows only `site_reason` value changes.
4. Run the command in section 7 until green.

Advisory size: 1 file, under ~8 turns.

## 7. Commands

`akrogon run-check --name 'u3-frames' -- bun test ./.claude/skills/arch-define-entity/test/select-identity.test.ts`

## 8. Done-when, evidence, report

Criteria green, commit id returned with the report, changed files and
reasons, the run-check cite line, limitations and unverified criteria.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
