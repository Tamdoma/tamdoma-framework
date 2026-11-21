# Worker 4 Report: INDEX.md rule documentation (plan U4, D13)

## Summary

Rewrote `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md` to describe the landed U1-U3 behavior instead of the removed `_approved` rewrite. Worktree created at `bddfa46d1c31856b47ef218ae9e48b631b5b3f3b`.

Commit: `04407829f054aea6726a092c9c1d1ae324ae7be1`

## Changes (acceptance criteria map)

- Algorithm step 3: claims resolve verbatim; the page map records the file each page imports (assembled pages their `src/data/_approved/` mirror file, finalize status pages their `src/data/pages/` file). No `_approved` rewrite description remains.
- New step 8: word-stream rule — ≥2 words, ≥`MIN_PROSE_CHARS` letters and digits, letters/digits in reading order contiguous in the route stream, digit-flanked `.`/`,` kept (`25,5` never matches `255`), dropped/reordered words still miss, single-word/shorter values keep the exact match, mockup gate matcher unchanged.
- Copy Projection: `home` added to the archetype secondary-prose key list; `blocks[].headers[]`/`blocks[].columns[]` as structure; SectionImage `width`/`height`/`candidates[].*` as assets; whole-value link targets (`#`, `/`, `tel:`, `mailto:`, `http(s):`, no whitespace) as link under unclassified names; bound `action`/`…Action` lowercase-separator ids as structure; root `content` string as copy.
- Typed Payloads: ordered-list marker (`1.`, `1)`) strip; typed values split at blank lines after comment stripping; `Label: body` pairing extended to prose paragraphs.
- Tone/structure unchanged: same numbered steps and prose sections, no new sections, no changelog phrasing.

## Evidence

- `grep -n '_approved' INDEX.md`: one match, step 3 mirror-file claim wording only.
- Verified against landed code:
  - `route-pairing.ts`: `resolveDataFileClaims` joins `entry.data_file` verbatim; no `_approved` rewrite path exists.
  - `coverage-core.ts`: `matchParagraph` falls back to `wordStream` (≥2 words, letter/digit count ≥ `MIN_PROSE_CHARS`, substring of route stream); `wordStream` keeps digit-flanked `.`/`,`; `matchSentence` (mockup gate matcher) untouched.
  - `data-extractor.ts`: `SECONDARY_PROSE_KEYS` includes `home`; `TABLE_HEADER_PATH`, `SECTION_IMAGE_KEYS` (`width`/`height` plus `candidates[].*`/`treatment.*`), `LINK_VALUE_PATTERN`, `ACTION_ID_PATTERN` bound action ids, root `content` copy; typed values split on `/\n\s*\n/` after `stripHtmlComments`; heading + `^\d+[.)]\s+` marker strip; `labelBodyPair` applied to prose via `withLabelBodyPair`.
- Reference doc (Buffalo INDEX.md) wording copied for shared rules; step 8 extended with the digit-flank rule and Copy Projection with the bound action-id rule, both absent there.

## Files changed and reasons

- `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md` — owned file; documents landed U1-U3 rules.

## Tests run

- Doc-only change; no test command per brief. Self-check: `grep -n '_approved\|verbatim\|stream' INDEX.md` shows only the new wording; `grep -n 'rewrite\|fallback\|lacking' INDEX.md` shows no claim-resolution rewrite text.

## Known limitations

- None known.

## Unverified criteria

- None.
