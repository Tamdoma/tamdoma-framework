# Proxy audit, slot B

Slice: framework `.claude/skills/` for dev-build-astro, dev-render-satellite, dev-build-emdash, write-satellite-content, write-content, arch-*, design-*, plus issues #641 to #662. Paths below are relative to `.claude/skills/`. Nothing was edited.

Method: seven Haiku readers did the bulk reading. I spot-checked about 30 cited lines and all matched. The classification and verdict are mine. "Evidence" means an open issue or "none found".

## P: checks that break the rule

dev-build-astro (`scripts/` = `dev-build-astro/scripts/`):

- P1. `scripts/check-extracted-entries.js` `auditCoverage`, with `design-create-compositions/scripts/lib/candidate-binding.js` `checkBinding`. Decides that writer text is "bound" by matching whole writer lines against single stored values, and infers a prop's role from its name (`/href$/`, `/^action$/`, `text$|label$|title$`). Kind: text match plus shape pin. Evidence: #643, #644, #645 (517 findings on 194 correct units, data save blocked). Action: remove the line-match and name-inference parts. Keep "a required value is not blank" and "a link target resolves".
- P2. `scripts/lib/composition/section-contract.js` required fields, and strict mode in `scripts/verify-composition-coverage.js` (SECTION_FIELD_EMPTY, orphan key, `sections` wrapper, template entry markers, `lib/composition/image-prop-wiring.js`, `lib/composition/ts-extraction.js` UNVERIFIABLE). Decides page data is complete by one field-name layout. Kind: shape pin. Evidence: #658 (737 findings, 332 correct sections), #659 (about 350, G2 cannot pass). Action: remove the name pins. Keep "the composition names a component that exists".
- P3. `scripts/verify-astro-architecture.js` checks 8, 9, 10, 11, 12, 13, 17, 24 (`lib/architecture/rendering-checks.js`, `composition-checks.js`, `url-synthesis-check.js`). Decide model-written component code is right by literal source patterns: `.slice(0,`, `blocks[0]`, `.filter(b =>`, variable names `overflowHtml`, `contentAreaClasses`, `// plain-text`. Kind: text match on model code. Evidence: #647. Check 10 also fails code the framework prescribes (`libraries/content-separation-patterns.md`, the overflow pattern). Action: remove. The dist checks already cover the function.
- P4. Same verifier, checks 1, 2, 3, 4, 18, and `scripts/verify-astro-data-granularity.js` (file-name list, 200 KB JSON cap). Decide page structure by denied tags, import counts and file names. Kind: shape pin plus count. Evidence: #656 (checks 2 and 3 fail the framework's own 404). Action: remove, low confidence on check 1.
- P5. Check 7 (`structure-checks.js`, components at least 80% of mockup sections) and `subroutines/phases/whole-skill-default.md` "If any page < 50%: HALT". Kind: share. Evidence: none found. Action: recorded model choice.
- P6. `scripts/verify-mockup-fidelity.js` root tag, class tokens, one `data-section` per wrapper. Kind: shape pin. Evidence: #641 (12 errors, phase cannot close). Action: remove the one-root assumption, low confidence on the tag match.
- P7. `section-contract.js` hero H1 must not start with the eyebrow value, `lib/composition/alias-shadow.js` regex for `data.a || data.b`, `lib/composition/n1-source.js` identical body. Kind: text match. Evidence: none found. Action: remove.
- P8. `scripts/verify-consent-lifecycle.js` regexes on built script text. Kind: shape pin. Evidence: none found. Action: low confidence. `verify-script-execution.js` checks the same thing in a real run, so the text part can go.

Satellite and copy:

- P9. `design-satellite-homepage/scripts/check-homepage-directions.ts` spread rule (at least two values per axis, no value on more than two thirds of sites). Decides variety. Kind: share. Evidence: none found. Action: recorded model choice.
- P10. `write-satellite-content/scripts/content-weaver-contract.ts` `unknownProperNoun` (any run of two capitalized words outside an allowlist fails). Kind: text match on prose. Evidence: none found. Action: recorded model choice by the copy judge.
- P11. Same file, `assertNumberCoverage`, the `Source: [..](..), YYYY-MM-DD` line form, and the `"of "` form. Decides a claim is credited by sentence-split regex. Kind: text match plus shape pin. Evidence: none found. Action: low confidence. Keep "a binding record exists", drop the wording forms.
- P12. `write-satellite-content/scripts/verify-network.ts` COPY_RESIDUAL: halts until the operator answers each copy finding. Kind: per-item operator stop. Evidence: none found. Action: recorded model choice. The operator keeps only what the operator alone knows.
- P13. Bounds with no named source: `_shared/libraries/chrome-copy.ts` MAX_LABEL_LENGTH 22, `home-display-contract.ts` at most 3 lines, `network-text` WORD_FLOOR 4. Kind: count. Evidence: none found. Action: name the source or remove. Low confidence, the 22 may be a layout limit.
- P14. `_shared/scripts/pool-smell.ts` (phrase patterns `^top-[0-9]+`, repetition threshold 0.05), blocking in `arch-discover-providers/scripts/build-pools.ts`. Kind: text match plus share. Evidence: none found. Action: remove.

Research and planning:

- P15. `arch-create-ia/scripts/ia-plan.ts` `cityBand`, `isThin`, `mergeProblems`. Decides which services merge by shared-page count (3, 1, 2) and calls a read thin below 3 competitors. `arch-research-keywords/data/settings.yaml` names the source as "the planner's pick". Kind: count. Evidence: #650 names this class (four paid captures spent on THIN_READ). Action: recorded model choice. A `model` band already exists.
- P16. `arch-create-wireframe/scripts/wireframe-evidence.ts` `countTopics`: a topic is "punished" and banned at 0 winners and a 0.6 share. Kind: share. Evidence: none found. Action: recorded model choice.
- P17. `arch-discover-providers/scripts/build-providers.ts` minimum 12 providers, `build-pools.ts` minimum 3 and 2 records, `topic-facts.ts` CAPTURE_MIN_CHARS 2000, `citationRejection` title substrings. Decide sufficiency and usability. Kind: count and text match. Evidence: none found. Action: recorded model choice, low confidence on the title list.
- P18. `candidate-binding.js` `broken-relation` (trailing-number prop names) and `arch-create-wireframe/scripts/verify-section-traceability.ts` literal `'local-area'` id. Kind: shape pin. Evidence: none found. Action: remove, low confidence.

## B: plain bugs in function checks (not this rule)

- B1. #642 hand-kept role list lacks `hero`. B2. #654 href-gate crash. B3. #655 and #660 schema-conformance lookups. B4. #662 and #646 nav-closure (one too strict, one fail-open). B5. #651 path compare. B6. #661 write guard. B7. #649 two contracts conflict.
- B8. #647 checks 16, 18, 19 run in the wrong phase or scope. B9. #657 check 23 requires the defect.
- B10. `verify-metadata-boundary.js` matches the headings anywhere in a line. B11. `dev-render-satellite/scripts/render-page.ts` RAW_TAG_RE also hits markdown autolinks. B12. `check-homepage-directions.ts` denylist includes `www` and `com`. B13. emdash `convert-fit.ts` refuses a text logo that `content-extraction.md` allows. All four were read from code, not run.
- Not about a gate: #648, #652, #653. #650 is the umbrella for P.

## Keep: function checks

- Kit-copy checks 14, 21, 22, 25 to 28 (literal text that runs as written). href-gate, first-paint, lighthouse floor, sitemap, script-execution, variant parity (real measurements).
- emdash `convert-fit.ts` findings: the converter is a script that needs one input form. Low confidence.
- Satellite site-package binding list and value enums (renderer contract). Exact-duplicate checks across sites. Client link count. Read cap of 10 (spend). The wireframe disclosure question (a business fact only the operator knows).

## Limits of this audit

- Every issue body starts "Unverified intake" and most were written from installed snapshots.
- All evidence comes from one ecommerce build (korvat). Counts differ between its runs (517 and 467).
- "Model-written" is mostly inferred from phase docs, not from run logs.
- Unread, outside my slice but called from it: `_shared/libraries/markdown-leak-walker` (lexeme denylist, likely a text match), `network-text`, `site-design.ts`, `test-verify/scripts/check-writing-pages.ts`.
- write-content has no script that checks written pages. Its "at least 3 internal links" lines are read only by the model.

## Verdict

1. Highest cost first: P1, P2, P3, P6, P15. The first four block one client build today at data save, G2, the pre-page gate and component build. Each one passes only by operator residue acceptance.
2. A chart is worth it. Size: 18 proxy groups, about 60 single checks. 6 groups have an open issue and 12 have none.
3. Leaves: about 6. Three fast ones for dev-build-astro (P1 with P18's binding part, P2, P3 with P4 and P6). One for research counts (P15, P16, P17). One for satellite copy (P9 to P14). One small one for P5, P7, P8.
4. Split by speed, not by destination. Everything lands in the framework repo. The three dev-build-astro leaves have refused output on record, so they need no fork. P13 needs the operator: only the operator can name a source for 22, 3 and 4.
5. The 13 bugs go as ordinary issues, outside this chart.
6. Touch-time removal is not enough here. A consumer build installs a framework snapshot and never passes through an akrogon leaf, so no seat ever touches the gate. The build's only exits are residue acceptance or a new issue. 17 of the 22 open issues came from one such build.
7. Smallest fix that keeps "no sweep": a consumer report that a gate refused correct output counts as the touch. Chart the 6 evidenced groups now. Leave the 12 unevidenced groups to that trigger.
