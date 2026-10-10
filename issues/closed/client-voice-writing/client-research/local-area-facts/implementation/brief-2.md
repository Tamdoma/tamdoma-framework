# Brief 2: U2 review lane gets each page's assigned area facts

## 1. Goal

The website review lane of `write-review-copy` reads each page's assigned area facts and checks local outside numbers, dates and names against them. Business facts (addresses, credentials, prices, availability) are still checked only against business records. Plan decision D9. Criterion 7 (text side; the live proof comes later from A).

## 2. Acceptance criteria

1. In `.claude/skills/write-review-copy/subroutines/lanes/website.md` Input, the Facts line also names each unit's `inputs.area_facts[]`, read from the unit spec at the manifest row's `spec_path`.
2. Process (or Input) states:
   - A local outside number, date or name on a page is checked against that page's own assigned entries. A wrong one is corrected to the entry or removed.
   - An address, credential, price or service availability is checked against business records, never an area entry. The `## Edits` source cites the business record path.
   - A page with no `area_facts` key has no area entries, so its local claims are backed only by business records.
3. `kit/quickref.md` changes only if it lists website fact sources. Then it names the same addition in one line.
4. `bun test --isolate .claude/hooks/tests/review-copy-edit.test.ts` stays green. Run `grep -rn "lanes/website" .claude/hooks/tests` and keep any test that reads this file green.

## 3. Read first

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/skills/write-review-copy/subroutines/lanes/website.md` (30 lines), `.claude/skills/write-review-copy/SKILL.md:60-190`, `.claude/skills/write-review-copy/kit/quickref.md`
- `.claude/skills/write-content/subroutines/prep/init-manifest.md:95-115`: manifest `work.items[]` rows carry `spec_path`.

The spec field this lane reads, added by another unit: `inputs.area_facts: AreaFactRow[]`. Each row is one of:
- `{origin: research, id, place, type, statement, excerpt, context, url, retrieved, subject, qualifications: {place, time}}`
- `{origin: folder, place, text, source_path}`

It is present only on units whose sections use area content.

## 4. Change list and interfaces

Owned paths:
- `.claude/skills/write-review-copy/subroutines/lanes/website.md`
- `.claude/skills/write-review-copy/kit/quickref.md` (only where it lists website fact sources)

Prerequisites: none. No shared test resource. No script change. Proper-noun validation stays where it is.

## 5. Do-not, reasons and exceptions

- Don't add a script or change `check-review-edit.ts`. Reason: the plan adds no review script, and the lane exit is unchanged. Exception: none.
- Don't edit write-content, write-research-voc or any test file. Reason: other units own them. Exception: none.
- Don't name `facts/local.md` as a source for prices, addresses, credentials or availability. Reason: criterion 7 forbids it. Exception: none.
- Keep the change to a few lines. Don't restructure the lane. Reason: minimal diff. Exception: none.
- On a mismatch with the code (for example, the manifest has no `spec_path`), return it with evidence. Exception: a revised brief from A.

Restated: no new script (none planned). No other unit's files. Business facts never from area entries (criterion 7). Small diff. Mismatches go back to A unless A revises this brief.

## 6. Ordered steps

1. Edit `lanes/website.md` (criteria 1-2).
2. Check quickref and edit it only if needed (criterion 3).
3. Run the commands in section 7 (criterion 4).
4. Commit.

Advisory size: 1-2 files, under 10 turns.

## 7. Commands

Run `bun install --frozen-lockfile` in your worktree first. Then:

```bash
AKROGON_BASE=e8b66d89ce39562fb855543292d026f2d3cce298 sh -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'
bun test --isolate .claude/hooks/tests/review-copy-edit.test.ts
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold. Make one commit on your detached HEAD, with message `feat(writing): website review checks local claims against assigned area facts`. Add no co-author line. Return the SHA and the outputs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
