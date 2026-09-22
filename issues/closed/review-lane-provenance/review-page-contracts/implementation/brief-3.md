# Brief 3: writer dossier validator, post-weave checks, and dispatch threading

## 1. Goal

Implement the providers-dossier loader, the three deterministic post-weave checks, and dispatch threading with refusal records. Plan decisions D5, D6, D7.

## 2. Numbered acceptance criteria

1. `content-weaver-contract.ts` exports the dossier types and `loadProvidersDossier(path)`: a valid dossier (shape in section 4) loads; missing path throws `MISSING_INPUT`; malformed JSON/shape or any invariant break (client record missing, duplicate names case-insensitively, `order` not a duplicate-free permutation, `order[0]` != client, missing evidence entry, `order` != evidence sorted by value under direction, client value not strictly best) throws `PROVIDERS_SCHEMA_INVALID` naming the cause. Null rating/count loads fine.
2. `selectGeography(dossier, targetCity)` returns the matching geography and throws `PROVIDERS_SCHEMA_INVALID` when none matches.
3. `assertSourcedNumbers(body, geography)` throws `UNSOURCED_NUMBER` for a digit sequence outside URL substrings and `Source:` footnote lines that is not a dossier value of that geography (`String(google_rating.value)`, `String(google_review_count.value)`, `String(evidence.value)`, digit sequences inside that geography's `fact.claim` texts) with its `source_url` in the same sentence or in a `Source: <url>, <observed_at>` footnote; passes when every number is covered. Operates on the parsed body (frontmatter excluded via `parseMarkdownDocument`), with markdown link constructs stripped first.
4. `assertKnownProperNouns(body, allowlist)` + `buildReviewProperNounAllowlist(geography, persona)` (provider names, persona credentials/affiliations, dossier city names, `Google`): removes allowlist entries longest-first from the link-stripped body, throws `UNKNOWN_PROPER_NOUN` on any remaining two-or-more-word capitalized run; passes for allowlisted names and single-word capitals.
5. `assertMethodologyNote(body, criterion)` throws `METHODOLOGY_NOTE_MISSING` unless the body matches `/methodology/i` and contains the literal criterion substring.
6. `RefusalReason` gains `"unsourced_number" | "unknown_proper_noun" | "methodology_note_missing"`; `renderRefusals` untouched.
7. `per-site-dispatch.ts`: `PerSiteDispatchHandoff` gains `providers_path: string` and `target_city?: string`; loads the dossier once; selects geography by `target_city` (missing `target_city` with review pages throws `MISSING_INPUT`; review pages with inactive dossier or no matching geography throws `PROVIDERS_SCHEMA_INVALID`); after writing each `provider_review`/`topn_list`/`comparison` page runs the three checks on the written file bytes before manifest update; each failure becomes a refusal record and the run throws one aggregated error after manifest + refusals are written. Non-review pages with an inactive dossier behave exactly as before. The verbatim guard-call lines asserted by the dispatch source-shape test stay byte-identical and in order.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`RefusalReason`, `parseMarkdownDocument`, guard style)
- `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts` (handoff type, per-page loop, manifest write, guard calls)
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` (:560-700, handoff shape, verbatim assertions)
- This skill folder's `ponytail.md` (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- Open the reference index only on a gap in this list.

## 4. Change list and needed interfaces

- `scripts/content-weaver-contract.ts`: add section 2 functions. Dossier shape: `{_schema_version: "1.0.0", network_id: string, active: boolean, client: {name, website}, geographies: [{target_city, providers: [{name, website: Sourced<string>, city: Sourced<string>, google_rating: Sourced<number>|null, google_review_count: Sourced<number>|null, facts: [{claim, source_url, observed_at}]}], ranking: {criterion: string, direction: "desc"|"asc", evidence: [{provider, value, source_url, observed_at}], order: string[]}}]}` with `Sourced<T> = {value: T, source_url: string, observed_at: "YYYY-MM-DD"}`. When `active` is false, `geographies` is `[]` and nothing else is required. Sentence split on `.`/`!`/`?`/newline. Persona param of the allowlist builder reads `credentials`/`affiliations` arrays when present, tolerates their absence.
- `scripts/per-site-dispatch.ts`: edits per criterion 7 only.
- Update the two existing dispatch handoffs in `test/content-weaver-contract.test.ts` to include `providers_path` pointing at a temp inactive dossier (write it with `fs` in the test); nothing else in that file changes.
- No doc edits, no new committed test files (brief-6 owns those).

## 5. Do-not, reasons and exceptions

- Do not touch SKILL.md, subroutines, fixtures, map, or resolver (briefs 4-5 own them); reason: split ownership; exception: none.
- Do not change `renderRefusals`, `halt-handler.ts`, or any existing guard semantics; reason: union extension only per plan notes; exception: none.
- Do not weaken a matcher to make a case pass (e.g. exempting sentence-initial capitals or small numbers); reason: locked check semantics; return a mismatch with the failing case instead; exception: a revised brief from B.
- Do not leave scratch verification files behind; reason: clean tree for review; exception: none.
- Restated: code files only, no guard/render changes, no matcher weakening, no scratch leftovers, and any scope surprise is a mismatch return, unless B revises this brief.

## 6. Ordered steps

1. Write the dossier types + `loadProvidersDossier` + `selectGeography` (criteria 1-2); red/green via a scratch script in /tmp covering one valid, one missing-path, and three invariant-break dossiers; paste results.
2. Write the three asserts + allowlist builder (criteria 3-5); extend the scratch script with one fail + one pass case per check, including footnote-granted numbers, URL-embedded digits, single-word capitals, and link-stripped anchors; paste results.
3. Extend `RefusalReason`, thread dispatch per criterion 7; scratch-verify via temp handoffs: inactive + home passes; review page + bad replay body records a refusal and throws after manifest write; review page + clean body passes; paste results.
4. Update the two existing dispatch handoffs; run `bun test ./test/content-weaver-contract.test.ts` from the skill dir to confirm green; delete scratch files.
5. Run section 7 command.

Advisory size: about 3 files and under 24 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

From the worktree root only:

```bash
export AKROGON_BASE=92c08936e48657d5876b21bd13b4aef49ac3ebe9; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-7 hold with pasted scratch red/green runs, pasted existing-suite run, pasted section-7 output, and no scratch files left in the worktree. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
