# Final-shape and leaf review B

## Part 1

F1. Taken 3a leaves the serialized idea/spec shape undefined. `check-homepage-directions.ts` currently types `DirectionEntry.kinds` and `ValidatedDirection.kinds` as string maps; `validateHomepageDirections` normalizes and denylist-checks those strings; `design-prep.ts` copies the map into the site spec. Different implementations could bypass existing duplicate-idea or name restrictions by comparing the new object instead of its idea text.
- Replacement: “Each `kinds[kind]` is `{idea: string, arrangement: 'one-column' | 'two-column' | 'grid' | 'stepped' | 'split'}`. Existing nonempty, normalized-duplicate and denied-token checks apply to `idea` alone, regardless of arrangement. Design prep passes that same map as the existing `kinds` spec field. Site-design and its repair counterpart read both members. No additional top-level spec key is needed.”

F2. Taken 3a and network-plan Repair mode do not define what may change when a spread violation names only a kind. Repair mode currently preserves ideas not named in violations. A kind-wide refusal without participating sites leaves the repair scope ambiguous.
- Replacement: “Missing/invalid arrangements identify site and kind. Spread failures identify the kind and its participating site ids. Repair may change arrangements for that kind on those sites. Preserve existing direction text and idea text unless a separate violation names that text. Upgrade legacy string ideas by retaining their text as `idea` and adding arrangement.”

F3. Taken 1a and writer criterion 1 omit the about template's explicit opening duty, although the stated decision removes every ordered move. `page-kind-about.md`, LLM Template, currently commands opening on what the reader came for using site_reason. Leaving it preserves the shared opening prescription.
- Replacement: “About also loses its opening-on-what-the-reader-came-for duty. Preserve grounding in editorial_identity and the existing prohibition on self-descriptive openings, without prescribing another opening move.”

F4. The closing-link wording can accidentally mandate a closing line or add a new about restriction. The current prohibition is inside home's required closing-line bullet; about instead requires dilutor links outside the footer.
- Replacement: “Home: if the page includes closing prose, place no client link there. No closing line is required. About retains its existing client-link and dilutor-link rules.”

## Part 2

L1. Add the F1 wire contract to kind-arrangement-spread design.md. Its current “spec emission of arrangements” plus “spec key constants” does not choose nested kinds versus a second map. Replace with F1's exact text and retain `check-design-instructions.ts` ownership for the arrangement rule agreement check. `checkSubroutines` currently checks only DIRECTION_SPREAD_RULE.
- Add: “The arrangement rule text is exported by the directions validator and checked against network-plan instructions alongside the existing lockup/pinning rule.”

L2. kind-arrangement-spread lacks an owned consumer fixture outside the design tests. `.claude/skills/_shared/scripts/check-site-design-network.test.ts`, package-repeat repair-routing case, creates string-valued directions and then invokes design prep. The new validation sends it to network-plan instead of producing the site repair handoffs it reads.
- Add to owned surfaces: “Framework fixture builders invoking design prep, including the package-text-repeat repair-routing fixture in `.claude/skills/_shared/scripts/check-site-design-network.test.ts`; migrate their directions to the new kind shape without changing recorded artifacts.”

L3. writer-move-duties design.md incorrectly names `verify.md` as a judge reading “covers its kind's duties.” That phrase exists in the page-kind Validation sections. `verify.md`, Judge, covers cross-site framing and factual exemptions, not duty coverage.
- Replace that consumer entry with: “Home/about page-kind Validation sections must refer to the remaining fidelity/authorship obligations and direction.section_intents without restoring removed moves. verify.md and the cross-site-copy rule remain unchanged.”

L4. Replace writer brief criterion 2's ending with: “Home retains the who-writes paragraph without a heading or fixed position, and prohibits client links in closing prose if present. About retains its existing link rules.” Add F3's sentence to criterion 1. This makes the criteria match the retained home-only prohibition and full opening-duty removal.
