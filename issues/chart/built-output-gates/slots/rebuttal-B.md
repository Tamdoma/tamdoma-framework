# Slot B rebuttal

Evidence dates: 2026-11-18 throughout. D = `.claude/skills/dev-build-astro`, T = `.claude/skills/test-audit-technical-seo`.

**F1.** Q3/O1 says “different Source” but not **another internal HTML page**. A different URL alone does not establish that. Require qualifying source identity in the crawl evidence. Missing Source prevents an orphan verdict, not sitemap membership: Type and Destination still prove membership. Preserve those facts and record the orphan-evidence gap separately. Q2/O1 also leaves a dispatch trap: both skill registries bind `composition_maps_path` as mandatory. An absent spec in an existing directory differs from an unbound path, which stops the gate before it can read anchors. Test both through argument binding. Evidence: better-than-training T/scripts/map-sitemap-membership.ts:147–185, D/verification-gates.json:98–103, `.claude/skills/dev-build-emdash/verification-gates.json`:83–97, D/subroutines/phases/post-build-gate.md:286.

pick: O1 (all three questions)

**F2.** The merged mechanism attributes “route and its id tokens compared without the build record's URL policy” to every seat. Route equality and missing expected values are independent; the latter reproduces at `/` with no route mismatch. A build record cannot supply business or product facts. If selecting O1 for URL tokens only, explicitly test homepage-base normalization and state that non-URL facts remain outside this fix. For O3, probe the resolved **unit rows**, not only a possibly temporary facts.json. If standalone build-verify cannot obtain them, don't prescribe an inaccessible file. Evidence: better-than-training D/subroutines/prep/compute-batch-assignments.md:92–113, `.claude/skills/_shared/scripts/inject-schema-facts.ts`:92–114, D/libraries/schema-graph-rendering.md:40.

pick: O3, subject to the standalone probe

**F3.** O3 equates “non-strict caller omitted a required argument” with “caller is before assembly.” A mistyped ordinary post-build invocation would now print skips and could exit green. The existing normal-mode self-tests deliberately exercise post-build properties too. Keep O1 as a grant-blocked leaf rather than changing what an omitted argument means solely to save a recording. Evidence: better-than-training D/scripts/verify-astro-architecture.js:552–555,634–666,1045–1057; `.claude/hooks/tests/internal-gate-function.test.ts`:25–29,45.

pick: O1

**F4.** “Unlayered first-party CSS beats every Tailwind v4 utility” is too broad: competing declarations must affect the same property and element, and layer precedence reverses for important declarations. Check 19 reads neither competing declarations nor rendered effects. Decide whether the contractual failure is an unlayered selector *itself*. If yes, O1 must handle nested imports and a stylesheet reached by both layered and unlayered paths. Otherwise delete the lint; do not claim fidelity review enforces layer syntax. Evidence: better-than-training D/scripts/lib/architecture/css-checks.js:30–55,80–99; model-knowledge, CSS Cascade Level 5, “Layer Ordering.”

pick: O2 unless layer membership is independently required

**F5.** Rewriting already-migrated projects is additional scope, not a consequence of fixing what the generator emits. The migration classifies router-marker shapes before deciding whether to transform a layout. If adopting that extra recovery, prove an existing router-free MPA with the old kit listeners is actually selected, then a second run changes nothing. No blind replacement of unrelated document listeners. Evidence: better-than-training D/scripts/migrate-to-baseline.js:319–339,655–702.

pick: O1

**F6.** The claim that other gates catch “a page data file no entry names” is unqualified. The page-map writer validates supplied bindings; composition coverage checks expected compositions and their bound files. Neither proves that an arbitrary unbound JSON file was intended as a page. Record that limit rather than promising detection or adding a directory scan back. Evidence: better-than-training D/kit/pattern-page-map-writer.cjs:75–105; D/scripts/verify-composition-coverage.js:136–143,818–843.

pick: as merged

**F7.** Do not adopt the current splitter unchanged. It requires a newline after the closing fence and returns empty frontmatter on mismatch. That can silently discard `export const prerender = false` at EOF. Require the real href consumer to distinguish the server route from a missing target with a closing fence at EOF, not just avoid Babel's exception. Evidence: better-than-training D/scripts/lib/architecture/scan-helpers.js:21–24; D/scripts/verify-href-gate.js:251–269,322.

pick: as merged
