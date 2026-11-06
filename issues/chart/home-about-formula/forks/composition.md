# Composition formula

## Question

1. What leaves the writer contract? 1a (rec) delete the ordered move duties from `page-kind-home.md` and `page-kind-about.md` and keep every fidelity duty; 1b prose bans on the shared moves.
2. Where is body variety decided once the duties go? 2a declared per-kind `shapes` (opens, closes) from enumerated sets in `editorial-direction.json` with a spread gate; 2b (rec) schema unchanged, `prep.md` guidance stops intents restating duties and `reader_purpose` following one sentence pattern.
3. How is the about idea formula (#536 item 3) removed? 3a (rec) every `kinds` idea declares an `arrangement` from a small set under the existing directions spread rule; 3b network-plan guidance only.
4. Proof and existing networks. 4a (rec) contract change proved by deterministic checks and unchanged replays, no paid generation, no rewrite of existing networks or frozen fixtures; 4b fresh generation under a grant.

### Carries

- Signposts (forks/signposts.md, Taken): 3a, 4a, 5a, 6a.
- Intake #542, #536 item 3 (INTAKE.md). renderer-home-bindings Taken (display lines are a renderer binding). network-spread design-axes (lockup and pinning as enumerated, spread-checked, package-unchecked axes).

## Findings

Merged notes: slots/map-merged.md; rebuttals slots/map-rebuttal-B.md, slots/map-rebuttal-C.md.

- (A,B,C) The home and about Duties are ordered move lists; with 2-4 hubs they yield the worry opening, area inventory and open-this-first close (#542); about research_method becomes the "How each guide is made" list. Inspected 2026-11-04.
- (B,C) `check-editorial-direction.ts` refuses only an equal normalized intent sequence; one prep session writes every site's intents; fixture intents restate the duties (C).
- (B E6) `validateHomepageDirections` accepts paraphrases of one about composition; rule 4 is text distinctness only.
- (B,C) Recordings replay byte copies; instruction text moves no recording. (C) `client-voice-spine.test.ts` (a) requires the frozen Summit seed briefs to reproduce byte for byte; `page-brief.schema.json` `direction` forbids extra properties.
- (C) `cross-site-copy-rule.md` judge already covers recurring opening framing; unchanged under 3a.

## Taken

A's pick under full autopilot, 2026-11-04, not operator words.

- 1a. Home and about templates keep their fidelity duties (identity only from `editorial_identity` fields, the existing no-self-description opening rule, proper nouns, dilutor and client-link rules, disclaimer pointer, the closing client-link prohibition) and lose every ordered move: home's opening on what the reader came for, core-service summary, local-proof section, next step and closing line; about's scope, method, values, geography and calm-next-step ordering. Facts those duties carried stay reachable through `required_facts` and `section_intents`. The who-writes paragraph stays as a duty with no heading and no position (C: editorial transparency, the only named-author place; `headingRepeatFindings` already refuses a repeated verbatim heading). Rejected 1b (paraphrase survives a prose ban; the sameness-contracts part-list ban recurred). Standing dissent (B D3, D4): drop the who-writes duty and the self-description ban too. Reason for keeping: neither is the reported formula; signpost 6a and scope.
- 2b. `editorial-direction.json` schema, the brief schema and `check-editorial-direction.ts` are unchanged. `prep.md` Editorial direction says `section_intents` are this site's own editorial moves chosen from its purpose and evidence, never a restatement of the page kind's duties, and `reader_purpose` names this publication's purpose in its own words, not a sentence pattern shared with sibling sites. Reason: removing over adding; 2a adds a schema field in two places, a brief splice, a frozen-seed branch and a body-move catalog whose labels nothing checks against the body (B D1, C R2). Rejected 2a. Standing dissent (C): the one-session planner stays a second producer with only guidance. Accepted cost: convergent intents written in different words pass; the chart claims contract freedom, not proven output variety (B D5).
- 3a. Every `homepage-directions.json` `kinds` idea declares `arrangement` from `one-column`, `two-column`, `grid`, `stepped`, `split`, and for each page kind used by 3 or more sites the arrangement takes at least two values and no value covers more than two thirds of them, checked by `check-homepage-directions.ts` beside the existing rule-6 spread and stated in the generated rule text in `network-plan.md`. `design-prep.ts` passes the arrangement into the site spec as a declared key (never a `layout:` token); site-design reads it as the container arrangement for that kind. No package check (same accepted limit as nav treatment and lockup). Existing networks get the field through the existing plan repair at the next design prep. Reason: reuses the existing directions spread mechanism and its precedent instead of a new schema elsewhere; the "one large sentence, single column" move is a design move with no body cause (C). Rejected 3b (nothing can refuse paraphrased identical compositions, B E6). Standing dissent (B D2): arrangement labels without a package check are declared difference. Accepted cost: a package may ignore its declared arrangement.
- 4a. No paid generation and no grant; frozen recordings, the frozen Summit seed and existing client networks are untouched. Reason: 5a; no criterion needs a fresh model output. Rejected 4b.
- 6a split: two parallel leaves of one issue. Leaf writer-move-duties (1a, 2b) in write-satellite-content; leaf kind-arrangement-spread (3a) in design-satellite-homepage. No dependency.

Corrections after the final-shape check and leaf review (slots/final-and-leaf-B.md, slots/final-and-leaf-C.md), A's, 2026-11-04, restating 1a and 3a with no new mechanism:
- Home fidelity wording (C S1-S4): "Identity statements state only their `editorial_identity` field (`site_reason`, `topic_focus`, `research_method`, `voice`). The page never opens with the site describing itself."; "Local claims come only from the brief's supplied geography or `supplied_facts` evidence; invent no place, number or proof."; "Never place `[[BODY_LINK_HOST]]` in the page's final paragraph. Footer client links are renderer-owned and never authored."; "One editorial paragraph on who writes the site, anywhere in the body and under no heading of its own; named people only when present in `proper_noun_allowlist[]` or the brief's provider fact claims." No closing line is required.
- About also loses its opening-on-what-the-reader-came-for duty, keeps grounding in `editorial_identity` (naming `site_reason`) and the self-description ban, and keeps its existing link rules (B F3, F4).
- Duty consumers are each template's Validation line and `write-review-copy/subroutines/lanes/satellite.md` Page job, both valid after 1a; `verify.md` is not one (B L3, C S5).
- 3a shape: a sibling `arrangements` map keyed like `kinds` on each directions entry, `kinds` idea strings and their checks unchanged; `ValidatedDirection` gains `arrangements`; design prep writes `arrangements` into the spec beside `lockup`; `SITE_KEYS` adds it; site-design and its repair read it as the declared container arrangement for each kind (C S7, S10). Chosen over B F1's nested object: every string consumer stays unchanged, as lockup and pinning did.
- Rule text: an exported `ARRANGEMENT_SPREAD_RULE` (sites using the kind, not config sites), held verbatim in `network-plan.md` as rule 7 and checked by `check-design-instructions.ts` beside `DIRECTION_SPREAD_RULE`. Missing or invalid values name site and kind; spread failures name the kind and its participating sites (C S8, B F2).
- Repair: a violation that names only an `arrangements` value adds or replaces that value and keeps the entry's direction and idea text (C S9, B F2).
- Readers of `homepage-directions.json`: `design-prep.ts`, `check-homepage-directions.ts`, `check-design-instructions.ts`, `network-plan.md`, the skill's SKILL.md units table, and fixture builders that call design prep, including `_shared/scripts/check-site-design-network.test.ts`; framework fixtures carrying directions or specs (the hand-written chain directions and the derived chain seed design specs) gain arrangements (B L2, C S11, L4).
