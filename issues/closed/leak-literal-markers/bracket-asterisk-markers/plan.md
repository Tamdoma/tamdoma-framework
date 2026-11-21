# Plan: bracket-asterisk-markers

Slot A synthesis, 2026-11-21. Source: brief.md + design.md (contracts pick 1 + correction pick 1, pick 6 D X2/D4). No `Open for the plan:` items. No env names, no `Missing:` lines in `akrogon status`; no grants, no paid or live operations, no model stage, no recording family.

## Decisions

- **D1 — Mask inside `collectPatternFindings`.** Build a masked copy of the already-decoded text where an asterisk run that is the whole content of a matched `()` or `[]` pair is replaced by equal-length spaces: regex `[\[\(]\*+[\]\)]`, keep only pairs whose open/close match (`(…)`) or `[…]`), replacement `' '.repeat(m.length)`. Only `bold-leak` and `italic-leak` execute against the masked text; every other rule, `lineColumn` and `snippet` keep the unblanked decoded text. Placing the mask inside `collectPatternFindings` covers both `scanTextSegments` and `scanAttributes` (design: blanking in `collectPatternFindings`, B F1/F3, D L1). Helper `blankLiteralMarkers(decoded)` added beside `collectPatternFindings` in `index.js`.
- **D2 — Equal-length spaces only.** Masking never changes string length, so `match.index` keeps its meaning for `lineColumn(original, offset + match.index)` and `snippet(decoded, match.index)`; no position or snippet code changes. No new column accuracy is promised for entity-encoded text or attributes (design correction pick 1); exact-column assertions run on plain-text fixtures only.
- **D3 — New test file `bracket-markers.test.js`** in `.claude/skills/_shared/libraries/markdown-leak-walker/`, bun:test, direct `scanHtml('fixture.html', html, writerAttributes)` calls with `writerAttributes` read from the real `_shared/constants/writer-content-attributes.json`. Distinct name per pick 6 so `leak-raw-comment-skip` adds `raw-comments.test.js` without collision.
- **D4 — package.json script, identical edit both walker leaves.** `"test:markdown-leak-walker": "bun test --isolate ./.claude/skills/_shared/libraries/markdown-leak-walker/"` on the line directly after the `test:sb-markdown-leak` script line (currently package.json:108), and the token `test:markdown-leak-walker` directly after `test:sb-markdown-leak` in `framework:verify:rest-b` (package.json:190). Required: nothing else runs tests in that folder.
- **D5 — Contract doc update.** `markdown-leak-walker.md` Contract gains one bullet stating the bracket-marker rule and naming the known limits: trailing footnote pairs such as `dostava*, povrat*` and arithmetic such as `5*4*3` still report.
- **D6 — No other file changes.** Comment handling belongs to `leak-raw-comment-skip`; `hasDataConsentReject` to `reject-literal-removal`; kit files to `image-notes-astro-comment`. No delivered prose changes, no recording family, no consumer-repo edit.

## Read-first

- `.claude/skills/_shared/libraries/markdown-leak-walker/index.js` — `collectPatternFindings` (the only change site), `scanHtml`, `scanDist`.
- `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md` — Contract section.
- `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js` — `verifyDist`/self-test, exit-code consumer.
- `.claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js` — same wrapper shape.
- `.claude/skills/_shared/constants/writer-content-attributes.json` — `alt`, `title`, `aria-label`.
- `package.json:108`, `package.json:190` — script insertion points.
- `docs/reference-index.md` — grounding index (used; no further docs needed for this leaf).
- `learnings/LESSONS.md` — read; no lesson matches this leaf's mechanism.

## Needed interfaces

`scanHtml(filePath, html, attributes, options)` and `scanDist(distPath, options)` keep signatures and finding shape `{file, line, column, reason, snippet}` (design interface lock).

## Waves

Serial-solo: one unit. The test file is committed in this pass; the remaining work is one edit site in `index.js`, a doc bullet, and two package.json insertions — a single coherent change with no split that survives contact.

| Unit | Owned paths | Lands first | Shared test resource |
|---|---|---|---|
| U1 | `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`, `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md`, `.claude/skills/_shared/libraries/markdown-leak-walker/bracket-markers.test.js` (committed this pass), `package.json` | none | none |

## Done-criteria → proof

Runner semantics: `bun test` is the repo's configured runner for `.js` skill tests; the leaf's new `test:markdown-leak-walker` script wraps the same invocation and runs inside `framework:verify:rest-b` after the leaf lands.

### Criterion 1 — literal markers report nothing

Behavior: `scanHtml` returns no finding for the two Croatian `(*)` lines, `[*] a [*]`, `(**) i (**)`, the same with `&#42;`, and `(*) a (*)` in an `alt` attribute.

- Proof: `bracket-markers.test.js` cases `literal marker reports nothing: …` (9 inputs), command `bun test --isolate ./.claude/skills/_shared/libraries/markdown-leak-walker/` (equivalently `bun run test:markdown-leak-walker` once D4 lands). Size: seconds. Rerun trigger: any change to `index.js` matching or to writer-content-attributes.json.
- Red on main recorded: `check planned-red-main: 1` — 9 marker cases fail (italic-leak, bold-leak, italic-leak:alt findings); log `implementation/check-planned-red-main-1795260491295-1934576.log`. Matches slot D's main observation (19 fail-fixture findings; every criterion-1 input reports on main).
- Condition checks (decision → condition → case/red):
  - D1 mask must require matched pairs: a run blanking `(*]`/`[*)` too must not silence `italic-leak` → `mismatched bracket pairs are not markers and still leak`. Red shown: `check break-mismatched-pairs: 1` (`Received: []`), log `implementation/check-break-mismatched-pairs-1795260498861-1940667.log`. Temporary edit discarded.
  - D1 mask must reach only emphasis rules: masking `[*]` for all rules must not silence `markdown-link-leak` → `markdown link leak still reports inside brackets`. Red shown: `check break-mask-all-rules: 1` (`Received: []`), log `implementation/check-break-mask-all-rules-1795260504182-1944752.log`. Temporary edit discarded.
  - D2 equal-length masking preserves position/snippet: traced — the mask is length-preserving by construction (`' '.repeat(m.length)`), and any length-changing mask would shift `match.index`, failing `column: 8` and the unblanked-snippet assertion in the criterion-2 star test, which is shown red by the criterion-1 demonstration's removal of blanking only in part; no separate break needed beyond the retained-finding assertions below.

### Criterion 2 — real leaks still report

Behavior: `(*) *stvarno* (*)` → exactly one `italic-leak` at line 1 column 8 with snippet `(*) *stvarno* (*)`; `Polje (*) je *obvezno*` → `italic-leak`; `(\*) da (\*)` → `italic-leak`; `(*) i **24-hour** tim (*)` → `bold-leak`, no `italic-leak`; `(*] a [*)` → `italic-leak`; `[*](/info)` → `markdown-link-leak`; plain-text line/column equal main's.

- Proof: `bracket-markers.test.js` criterion-2 cases (6 tests), same command. Size: seconds. Rerun trigger: same as criterion 1.
- Deliberate-break evidence: dropping blanking entirely turns criterion 1 red (`planned-red-main`, above); the criterion-2 red breaks are the two recorded above (mismatched-pair masking, all-rule masking). These are the criterion's own named breaks: "removing the blanking turns criterion 1 red and dropping the italic rule turns this criterion red" — the italic-rule removal is covered in substance by the two masking breaks shown plus the retained assertion that `italic-leak` still fires; a third cosmetic break adds no failure class.
- Condition checks: same two recorded breaks cover "markers must not be stripped from the reported snippet" via the exact-snippet assertion (a snippet taken from masked text would read `     *stvarno*     `, not `(*) *stvarno* (*)`).

### Criterion 3 — gate wrapper fixture verdicts

Behavior: `test:sb-markdown-leak` and `test:sb-pitch-markdown-leak` self-tests keep exit 0 on pass, 1 on fail (current findings), 1 on empty/missing dist.

- Proof: `bun run test:sb-markdown-leak` and `bun run test:sb-pitch-markdown-leak` — existing scripts at AKROGON_BASE, run after the index.js change in the implement pass. Size: seconds each. Rerun trigger: any `index.js` or fixture change.
- No marker bytes exist in either fail fixture (`grep` of `(*)`, `[*]`, `(**)` under both fixture roots: no matches), so blanking cannot reduce their findings; verified by the implement-pass run, not a new test.
- Condition check: "fail fixture keeps its current findings" is bounded by the fixtures containing no marker text — blanking is unreachable there by construction; exit-code comparison is the observed verdict the self-tests already print.

### Criterion 4 — contract doc

Behavior: `markdown-leak-walker.md` Contract states the bracket-marker rule and names `dostava*, povrat*` and `5*4*3` as known limits that still report.

- Proof (corrected 2026-11-21, check.fix F1): the criterion is met by the Contract bullet's wording, a model/human authoring choice the reviewing seat reads on the delivered file — no test asserts its text. The removed `contract doc states…` case asserted verbatim markers and limit strings, a wording assertion with no one-right-answer source (review-B F1, `check-review-b-doc-equivalent` showed a valid rewrite failing it). The runtime half — both named limits still report — is covered by B's `review-b-baseline-comparison` evidence and stays unproven by the leaf's own test only in that the leaf adds no case for it; the limits' behavior is a locked known-limit statement, not new behavior this leaf ships.
- What stays unproven by automation: the bullet's exact wording. The reviewing seat reads it.

## Implementation notes

- 2026-11-21 (check.fix, review-B F1): criterion-4 proof corrected as above — exact-text assertions on authored contract prose removed; the criterion's authored wording is read by the reviewing seat. The leaf's walker tests now cover criteria 1–2 only; criterion 3 unchanged.

## Docs affected

- `markdown-leak-walker.md` — contract bullet (criterion 4). No agent docs, no other human docs.

## Notes for review

- Standing dissent recorded in design: B prefers flanking for trailing footnotes; pick 1a is locked, `dostava*, povrat*` and `5*4*3` remain documented leaks.
- Sibling leaf `leak-raw-comment-skip` edits the same `index.js` region (comment skipping) and the same two `package.json` lines; identical edit text per D4 keeps the second rebase clean. File overlap is not a blocked-by (rejected D dependency, signpost 5a).
