# Brief 13 — check.fix U13: member halts become per-member misfits (review-B F15)

## Assignment
Repair finding F15 in `review-B.md` ("check.review after second slot A repair"). Repro: selected Wheatfield has `LINK_LED_BODY` at `:31`; unselected Gasport's renamed marker halts the family first (Gasport sorts earlier); the extractor aborts at Gasport so Wheatfield is never derived; the review lane drops the unselected halt and exits 0 — a false clean on a broken selected page.

## Lane HEAD
`4fb3ca12cc` — contains B's F12 proof commit and all prior repairs.

## Root cause and repair shape
`extract-template-family.ts` `memberHalt`/`halt` calls inside the per-member loop (~lines 118-119, 446-516, 737) abort the whole process, so members sorted after the failing one never get an outcome. `check-review-edit.ts:451-458` then cannot establish completion for a selected member that never ran.

**Repair: member-scoped structural failures degrade to per-member misfits.** Inside the per-member loop only, the failures that currently `halt`/`memberHalt` (UNRESOLVED_CONTENT_SOURCE, CONTENT_AUTHORITY_*, CONSUMER_ID_*, N1_SOURCE_*) instead emit a `PAGE_DATA_MISFIT <CODE> <slug> <file>:<line> <section-or-- > <detail>` line (same located grammar the member misfits already use; keep the file:line anchoring U10 added — `sectionAnchor`), mark the member failed, and `continue` the loop. Members after it still derive; the family exits non-zero via the existing any-misfit rule. Family-wide failures OUTSIDE a member context (INVALID_INPUT on args/composition, COMPOSITION_IGNORED) keep hard `halt`.

In `check-review-edit.ts`: with the above, member failures already arrive as `PAGE_DATA_MISFIT` lines keyed by member slug — `misfitsByMember` attribution handles them. Keep the `MEMBER_HALT` parsing for robustness (a `HALT:` naming a member can still arrive, e.g. parseWriterSections' bare throw path U10 noted — a selected member's halt must still produce a located finding; an unselected member's bare halt still must NOT mask later selected results — verify the residual behavior and state it in your report). A selected page can only pass when the run actually produced its outcome — if after all lines a selected member shows no misfits AND no derived/checked outcome while the family run ended abnormally, do not exit 0 silently: emit a located finding for that member at its writer file anchor.

## Files you own
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts`
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts`
- `.claude/hooks/tests/check-review-edit-derivation.test.ts`
- `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/**` — only for expectation updates the misfit conversion legitimately changes (a fixture expecting `HALT:` for a member-scoped failure now expects the misfit line; update the string, not the meaning)

Do not touch derive/grammar/readers, `buffalo-snapshot.test.ts`, `expected-outcomes.yaml`.

## Tests (the durable proof B asks for)
- Fix `check-review-edit-derivation.test.ts:337` (the early-sibling case): it must not pass on an unchecked selected page. New case set:
  1. unselected halting sibling sorts FIRST, selected member has a real copy misfit → finding with its own location, exit 1;
  2. unselected halting sibling sorts first, selected member is clean → exit 0 only because the selected member was actually derived/checked;
  3. keep the late-sibling case (unselected halt after selected page) and the family-wide COMPOSITION_IGNORED finding.
- Fixture-side: if no existing fixture exercises a member-scoped halt with a following member, extend `fail-partial-write` (or a sibling) so a member-scoped structural failure is followed by a derivable member whose expected output still writes.

## Checks
- `bun run test:extract-template-family` — all fixtures + 28 snapshot/item tests green.
- `bun test ./.claude/hooks/tests/check-review-edit-derivation.test.ts` — green.
- `bun run hooks:typecheck`
- Spot-run the real repro shape: a member-scoped failure early + a misfit member later — both reported, non-zero exit, later member's line located.

## Constraints
- Minimum diff; `Test-Change:` trailers for every test/fixture path.
- `PAGE_DATA_MISFIT` line grammar unchanged; only the code/section/detail fields vary.
- Do not weaken or remove the located-file:line emission U10 added — reuse `sectionAnchor`/`declaredSources`.

## Report
Commit SHA(s), per-finding changes, check lines with exits, residual `HALT:` behaviors you found and their handling, mismatches. Write to `implementation/w13-report.md`.
