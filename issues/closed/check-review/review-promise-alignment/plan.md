# Plan: review-promise-alignment

Text-only leaf. Aligns what `write-review-copy`'s instructions claim `check-review-edit.ts check` proves with what `comparePage`/`compareLane` actually compare. No rule is dropped, no checker code changes, no new tests.

## Read-first

- `issues/open/check-review/review-promise-alignment/brief.md` and `design.md` (registered checkout, authoritative)
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` — `comparePage`/`compareLane` are the comparison contract every edited claim must match
- `.claude/skills/write-review-copy/kit/quickref.md`, `SKILL.md`, `subroutines/lanes/{website,landing,pitch,satellite}.md` — the owned files
- `.claude/skills/write-satellite-content/test/{direction-instructions,topic-fact-docs,reader-focused-copy}.test.ts` — the only tests that read these files' prose
- `issues/chart/review-metadata-suffix/slots/map-merged.md` — the G5/G7/G9/G10/G12 promises, verbatim (registered checkout)

## Comparison contract (checked at HEAD cafcde718c)

`comparePage` per lane:
- website: `frontmatter_changed` (whole frontmatter block string), `section_markers_changed` (`<!-- section: id -->` ids in order), `metadata_delimiter` (exactly one line equal to the delimiter), `approved_spans` changed (both marker forms)
- landing: `heading_changed` (`## ` lines in order), `page_title_changed` (`**Page Title:**` line or first line under `### Page Title`)
- pitch: `structureDiff` over the document minus `sections[].headline|body|narration`, `prose_field_empty`
- satellite-body: `link_sentinel_changed` (`[[BODY_LINK_HOST]]` count), `link_targets_changed` (deduplicated sorted set of every `bodyLinks` target — all body links, not only dilutor targets)
- satellite-page: `title_changed` (frontmatter `title` parsed value — equivalent YAML spelling passes)
- `compareLane`: `page_missing` for any page in the before record absent after

## Decisions

- D1 — `kit/quickref.md` "Keep the structure the lane names. `check-review-edit.ts check` proves it." is replaced by a per-lane list of what the check compares plus one sentence that the reviewer keeps every other rule on these pages by reading. Draft wording:

  > `- Keep the structure the lane names. \`check-review-edit.ts check\` compares exactly: website — frontmatter, section markers, one \`<!-- METADATA -->\` delimiter line, approved spans; landing — \`##\` headings and the page title; pitch — structure outside \`headline\`/\`body\`/\`narration\`, and no empty prose field; satellite — the \`[[BODY_LINK_HOST]]\` sentinel count, the set of body link targets, the page title's value; every lane — no page goes missing. Every other rule on these pages the reviewer keeps by reading. On a finding, fix your own edit. Never restore from the before record.`

  (Implementer may tighten wording; the per-lane compare set and the kept-by-reading sentence are locked.)

- D2 — `subroutines/lanes/satellite.md` step 1 "every dilutor link target" → "every body link target" (G10: `link_targets_changed` covers `bodyLinks` output, all body links).
- D3 — `subroutines/lanes/satellite.md` "Never edit the frontmatter `title`." → keeps the title rule but states it as the check sees it, e.g. "The frontmatter `title` keeps its value; equivalent YAML spellings pass." The SKILL.md global rule "Titles are never edited" stays unchanged and still governs (G12).
- D4 — `SKILL.md` checklist "Approved text and titles are byte-identical." → claims byte identity only for byte-compared items and names what is kept by rule. Draft wording:

  > `- [ ] Website approved spans are byte-identical, and approved text and titles everywhere keep their value — the check byte-compares website approved spans and compares the satellite title's parsed value; landing and pitch approved exact-wording lines and every other title rule are kept by review, not by the check.`

- D5 — `subroutines/lanes/website.md`, `landing.md`, `pitch.md`: no edit. `website.md` step 3's "Keep byte-identical" list is a reviewer rule stricter than the check and every listed item is in fact compared (frontmatter, markers and spans byte-wise; the delimiter as a count of exactly one exact line). The meta-mapping title rule lives in step 4 as a kept rule and never claims check coverage. None of the three files claims the check proves a rule it does not compare.
- D6 — No new tests. Every done-criterion is text state in these files; the diff against `comparePage`/`compareLane` plus the three existing content tests that read the files prove them (design: "no vanity test").
- D7 — B's dissent (wants a paid re-record grant) is not taken: no done-criterion rests on model behavior, the check and fixtures are unchanged, and no operator grant exists. Recorded review sessions stay valid input for `client-voice-spine.test.ts` stage 5, which replays their trees through the unchanged checker.

## Interfaces

None new. The comparison contract above (check-review-edit.ts `comparePage`/`compareLane`) is the reference every edited claim must match.

## Waves

All units own disjoint files, share no test resource and have no ordering dependency — one wave of 3.

### Wave 1

- U1: `.claude/skills/write-review-copy/kit/quickref.md` — apply D1.
- U2: `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` — apply D2 and D3; keep `direction.section_intents`, `content-review`, `topic_facts`, `topic_bindings` lines byte-identical (content tests require them).
- U3: `.claude/skills/write-review-copy/SKILL.md` — apply D4. Step 4's approved-text and titles rules and every other checklist line stay byte-identical.

## Affected docs

The four owned files are the instruction docs themselves: quickref.md (U1), satellite.md (U2), SKILL.md (U3); website.md is read but unchanged. No other agent or human doc is affected — a repo-wide grep for `check-review-edit` outside the skill finds no other surface claiming its coverage.

## Verification

Each criterion's observation: real boundary = the file text the review agent reads; state before/after = base text vs leaf text; command = `git diff "$AKROGON_BASE"...HEAD` over the file plus the named greps/tests; size seconds; rerun trigger = any edit to that file.

1. **C1 — quickref names each lane's compare set and the kept-by-reading rule.** Proof: `git diff` on `kit/quickref.md` shows the old line replaced by the per-lane list matching the comparison contract above plus the kept-by-reading sentence; `bun test --isolate ./.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts` green (scans quickref for retired phrases). Product failure caught: the quickref over-promises check coverage, so a reviewer trusting "the check proves it" skips self-check on meta-mapping titles (G5) and landing/pitch approved lines (G7/G9).
2. **C2 — satellite.md names every body link target.** Proof: `git diff` on `subroutines/lanes/satellite.md` shows "every dilutor link target" → "every body link target"; `bun test --isolate ./.claude/skills/write-satellite-content/test/topic-fact-docs.test.ts ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts` green (lane keeps `topic_facts`/`topic_bindings`/`direction.section_intents`/`content-review`). Failure caught: reviewer guards only dilutor targets while the check fails on any body-target change (G10).
3. **C3 — byte-identity claimed only for byte-compared items; satellite title keeps its value.** Proof: `git diff` on `SKILL.md` shows the checklist line replaced per D4; `git diff` on `satellite.md` shows the title line states value-preservation per D3; `bun test --isolate ./.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts` green (scans SKILL.md and all lane files). Failure caught: text claims the check byte-compares the satellite title when equivalent YAML spelling legitimately passes (G12).
4. **C4 — every existing editing rule still present.** Proof: `git diff` touches only the four lines named in D1–D4; `grep -n "Approved text is never edited\|Titles are never edited\|never edit the page title in frontmatter or in the meta mapping\|quotes the exact-wording\|exact-wording lines" .claude/skills/write-review-copy/` still matches the rule lines in `SKILL.md`, `quickref.md`, `website.md`, `landing.md` and `pitch.md`. Failure caught: a rule silently dropped while correcting promises (meta-mapping titles, landing/pitch exact-wording lines lose their protection).

No criterion needs a command observing model behavior; none is a slow run. No credential, grant or `.env` value is involved. `check-review-edit-selection.test.ts` and `client-voice-spine.test.ts` exercise the unchanged checker — supporting evidence, not criterion proofs; implement-end checks cover them.

## Condition trace (per-criterion)

- C1 condition "names, for each lane, what the check compares": the D1 draft text is checked clause-by-clause against `comparePage` above — all 12 comparison items appear, none extra is claimed. A mismatch here is a wording defect, caught by reading the diff against the contract, not by a test (no test asserts this list; none is added per D6).
- C4 condition "every editing rule still in the text": traced by the diff's scope — any edit outside the four named lines shows in the diff and fails the proof; the grep names each rule line that must still match.
- No decision mutates state between calls, retries or iterations; nothing is timed or calendar-dependent.
