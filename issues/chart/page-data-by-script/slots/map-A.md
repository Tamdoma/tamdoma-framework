# Opening map, slot A

Written blind, before reading map-B.md or map-C.md. Evidence on framework main 154753429c unless marked.

## 1. Release lag (spot checks; B and C carry the full per-seed list)

- Buffalo's installed release is 33ddfafc5 (2026-11-18). Cited paths changed since then for most seeds (git log 33ddfafc5..HEAD per cited path), so every seed is rechecked on main before a leaf cites it.
- Still present on main: #796 `userprompt-controls.ts` `checkpointDecision` regex `/^(A|APPROVE|APPROVED?)[.!]?$/i`; #813 `composition-page-map-resolver.js` regex `import\s+(\w+)\s+from`; #815 `data-extractor.ts` `stripHtmlComments` strips comments only; #812 `run-verification-gates.ts` prints "gates recorded" with nothing run; #807 `generate-status-pages.mjs` header "project-authored files are never rewritten"; #827 `site-capture.ts` `captureFinishedSite` reuse key still includes "the shared dist outputs".
- Likely changed on main: #830, `step-commit.ts` `renderHeldPrint` now groups by (reason, step, skill) (commit 053cbb7f3a, "grouped held print at the automatic points"), and `userprompt-controls.ts` calls it. Low confidence that the group count stays small; needs one measured case before a leaf, else close as delivered.

## 2. Systemic problems

- P1. Stored copies refreshed only by an agent. Template page data is agent-typed JSON (#826: 127 dev-extract-batch runs) frozen into `_approved` (`dev-build-astro/scripts/approved-page-data.js`), while a deterministic `extract-template-family.ts` exists unwired and drifted. Every defect in #806, #821, #823, #834, #817 is a guard failure of this layer. Same pattern for facts (#819 129 unit-spec copies), H1 (#832 three copies), status pages (#807 seeded once, never refreshed).
- P2. Page as unit where the template is the unit. One template defect is paid per page at extraction (#826), capture (#827 0 of 134 reused), findings (#828 92 of 106 repeats) and repair rounds (#829 six reviews). #804's locked per-template browser look is the cheap form of the same unit.
- P3. Contracts written twice and drifting: block keys (#821), status copy (#807), CSP inputs passed by callers (#810 font, #825 paths), wrapper the producer never writes (#824), Tailwind v3 guide on v4 (#811), parity checker assuming a frozen desktop dist (#809), one-content-authority rule (#818).
- P4. Checks whose verdict does not mean what it says: success with nothing checked (#812, #810 exit 0 narrower policy, #820 placeholder accepted), false failure (#813, #815, #809, #824 always red), stale on unrelated writes (#831 hashes the whole project), missing token (#814).
- P5. Mini-blueprint is a second execution path without the full path's plumbing: direct mode cannot route repairs (#816), placeholders never filled (#820), planner-known inputs drop required paths (#810 `font_delivery_path`), no stop rule or budget (#829).
- P6. Hook control plane misfires and costs: word-match approval (#796), caller effort recorded as fork evidence (#822), lost unit outcomes need an agent rerun (#834), held-file list in every prompt (#830).
- P7. Standalone: analytics apply port from the Buffalo reference implementation (#795).

## 3. Proposed charts (all destination framework)

1. page-data-by-script: #826 (owner), #821, #806, #823, #834, #817, #807. Outcome: template page data comes from writer markdown by script inside the build in one declared shape that every component reads through one reader; no agent extraction run and no `_approved` copy for template pages. Moot once it lands: #806, #821, #823, #834 for template pages. Overlap: writer-follows-spec (writer sections, #721) feeds its input.
2. review-by-template: #827, #828, #829, #804 (review side), #816. Outcome: a repair round reopens only routes whose rendered capture changed, reports one finding per class with its route list, never re-raises an answered decision, and stops at a stated limit. Overlap: browser-gate-cost (route-pass-reuse #793, site-review-rerecord waiting on N1).
3. template-thin-states: #797, #805, #818, #804 (render side). Outcome: geo pages have their own template, a collection section's 0 and 1 item states are defined once and shown as library specimens, a section may take writer framing plus canonical items. Overlap: place-pages, writer-follows-spec (#722).
4. one-home-facts: #819, #833, #832, #808. Outcome: an operator decision changing a fact edits its one home (business record or SEO plan) through one route, downstream copies are derived, and review-copy cannot write outside its folder. Depends on chart 1 for #832 (page data H1 source).
5. gate-and-contract-truth: #812, #813, #814, #815, #824, #831, #810, #825, #809, #811. Independent small leaves. #809, #810 (embed), #811 port the walk diff and wait on N3.
6. orchestration-path: #816 (if not taken by chart 2), #820, #796, #822, #830, #834 (custom pages only after chart 1). Outcome: one execution path for mini-blueprint phases and hooks that keep only hard guards.
7. analytics-port: #795.

Dependencies: chart 4 #832 after chart 1; chart 2's per-template review benefits from chart 3 but does not need it.

## 4. Forks per chart

Chart 1:
- F1.1 Page data shape: (a) one schema module that the extractor writes and the shared reader parses, components read only the reader; (b) script shape wins, components change; (c) component shape wins, script changes. Pitfall: a shape change breaks every recorded fixture that holds agent JSON; (a) lets fixtures be regenerated by script.
- F1.2 Where extraction runs: (a) a build-time script (prebuild step or Astro content loader) so `src/data` is never stored; (b) a separate phase writing `src/data`. (a) removes #823 entirely; (b) keeps a stale window.
- F1.3 Custom pages (11 of 134): (a) same script with per-page bindings; (b) keep agent extraction for custom pages only. (b) keeps the whole agent lane, outcome store and `_approved` for 8 percent of pages.
- F1.4 What replaces the composition fit check (#817): a writing-time binding check with file and line (the #826 decision's expected line) vs build-time refusal.
- Pitfall over lifetime: shipped sites reading `_approved` keep working only if new walks only (signpost 6a).

Chart 2:
- F2.1 Reuse key: (a) per-route rendered capture hash (`png_sha256` already stored); (b) DOM measure hash. Pitfall: pixel noise (fonts, animation) defeats (a) unless captures are deterministic.
- F2.2 Stop rule: (a) stop when a round leaves only low-severity findings and operator decisions, with a round cap; (b) a spend cap. Model-choice: severity is the reviewer's recorded choice, not a count.
- F2.3 Decision store (#828): (a) the answered decision edits its source record (signpost 1a) and the reviewer reads records; (b) one decisions file.

Chart 3:
- F3.1 Geo template: (a) a SERVICE-AREA stem with its own section list (BASE_STEMS.local already names it); (b) reuse location template.
- F3.2 Thin collection state: (a) a section with 0 items is omitted (conditional by content) and 1 item uses a declared compact form; (b) every section renders a placeholder.

Chart 5: per leaf, delete vs repair (#824 delete the check unless the producer can write the wrapper at no cost; #813 a real import parse instead of a regex).

Chart 6:
- F6.1 Mini-blueprint phases as blueprint-mode handoffs (one path) vs patch direct mode.
- F6.2 #796 approval: the agent records the approval with what it approves vs hook removal only.

## 5. Removals (candidates, to verify per chart)

- Agent extraction lane for template pages (`dev-extract-batch` runs, unit outcomes for those units, `_approved` snapshot for template pages).
- `checkpointDecision` word match and the A/B/C/D menu (#796 lock).
- `verify-content-specimen.js` if no producer writes `comp-rich-text` (#824).
- Unit-spec fact copies (#819) if prep can read the record.
- Seeded `STATUS_COPY` in `generate-status-pages.mjs` (#807).

## 6. Operator-only needs beyond the signposts

- Re-recording: removing agent extraction obsoletes recorded dev-extract-batch outputs used by spines (`.claude/hooks/tests/extract-template-family-spine.test.ts` and others); regeneration by script is free, but any spine replaying a model stage downstream of page data may need re-recording (N2). Low confidence until chart 1 inspects the fixtures.
- None new for keys.
