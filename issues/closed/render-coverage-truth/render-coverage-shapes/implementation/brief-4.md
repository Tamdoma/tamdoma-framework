# Sub-brief 4: INDEX.md rule documentation (plan U4, D13)

## 1. Goal

`INDEX.md` states each new rule and stops describing the removed `_approved` rewrite. Plan decision D13; brief criterion 8. This documents behavior U1-U3 already landed — read the landed code and write what it does.

## 2. Acceptance criteria

- Algorithm step 3 says claims resolve verbatim (page map records the file each page imports; assembled pages name their `_approved` mirror, status pages their `src/data/pages` file). No `_approved` rewrite description remains anywhere in the file.
- A new step (the reference uses step 8) states the word-stream rule: ≥2 words, ≥`MIN_PROSE_CHARS` letters and digits, letters/digits in reading order contiguous on the page, digit-flanked `.`/`,` kept, dropped/reordered words still miss, mockup gate unchanged.
- Copy Projection states: `home` in the archetype secondary-prose key list; table `blocks[].headers[]`/`blocks[].columns[]` as structure; SectionImage `width`/`height`/`candidates[].*` as assets; whole-value link targets (`#`, `/`, `tel:`, `mailto:`, `http(s):`, no whitespace) as link under unclassified names; root `content` string as copy; bound `action`/`…Action` lowercase-separator ids as structure.
- Typed Payloads states: ordered-list marker (`1.`, `1)`) strip; typed values split at blank lines after comment stripping; prose `Label: body` pairing.
- Tone and structure match the existing doc (numbered algorithm steps, prose sections); no new sections, no changelog phrasing.

## 3. Read-first list

- `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md` — the file you edit
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/{route-pairing,data-extractor,coverage-core}.ts` — landed code to describe
- Reference: `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md` — same doc with most of these edits; copy its wording for shared rules and extend where the corrected stream and action-id rule differ
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md` only.

Chunk prerequisite: U1-U3 landed (worker worktree will be created at the lane HEAD containing all three). Shared test resources: none. Worker worktree commit: filled at worktree creation.

## 5. Do-not, reasons and exceptions

- Do not edit any `.ts` file, fixture, or other doc — code is landed; a doc describing landed behavior is the task.
- Do not describe the stream as "fuzzy" or approximate; it is exact letters/digits in order.
- Never run any `git stash` subcommand — all worktrees share one stash and a pop can lift a sibling's edit. To check base behavior use a second worktree of the base. To set work aside, commit it, then `git reset --soft <creation commit>` before making your final single commit.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

Reasons restated: INDEX.md is the contract the skill's users read; stale rewrite text would teach removed behavior.

## 6. Ordered steps

1. Read `INDEX.md`, the landed libs, and the Buffalo INDEX diff.
2. Apply the doc edits (criteria 1-4).
3. Verify no remaining `_approved`-rewrite description (`grep -n _approved INDEX.md` should show only the mirror-file claim wording).
4. Commit only `INDEX.md` as one commit; return the commit id.

Advisory size: 1 file, under 6 turns.

## 7. Commands

- `grep -n '_approved\|verbatim\|stream' .claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md` — self-check the wording lands.
- No test command; doc-only.

## 8. Done-when, evidence and report

INDEX.md states the rules and no longer describes the rewrite; one commit holds the diff. Report commit id, files changed, evidence, limitations.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
