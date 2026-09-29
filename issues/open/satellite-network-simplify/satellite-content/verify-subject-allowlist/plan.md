# Plan: verify-subject-allowlist

## Context

content-verify rebuilds a site-level allowlist without page subjects while prep writes a per-page allowlist with them, so the gate flags title subjects assembly already allowed. Labelled run 18 gate-1 named 25 repairs: the planted fault plus 24 `unknown_proper_noun: paragraph-1: <Title Case Heading>` (e.g. `Custom Shower Systems And Body Sprays`). Fix: verify reuses prep's per-page allowlist builder, so the two cannot disagree. Minimal leaf per operator override 2026-09-29: only the verify allowlist fix and its tests, no adjacent cleanup.

## Read-first

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (checkPage scan, loadSite allowlist, repairBrief fallback)
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (`briefJson` allowlist line, `siteInputs` site allowlist)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`buildReviewProperNounAllowlist`, `extractPageSubjectEntities`)
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` (`unknownProperNoun` oracle)
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` (gate harness)
- `.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts` (real-prep harness for AC3)
- `issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md` (blocker #11, run-18 evidence)

## Acceptance criteria

- AC1: a page whose body names its own title subject passes content-verify with no `unknown_proper_noun` finding.
- AC2: a name absent from that page's allowlist still fails verify, and one page's subject does not pass on a sibling page.
- AC3: prep's brief allowlist and verify's allowlist for the same page are equal; a test asserts this on real prep output over the satellite fixture network.
- AC4: the write-satellite-content tests, `bun run test:satellite-fixture-network`, `bun run hooks:typecheck`, and `bun run framework:verify` pass.

## Decisions

- D1: one shared per-page allowlist builder in `content-weaver-contract.ts`: `buildPageProperNounAllowlist(siteAllowlist: string[], title: string, page: { city?: string; geo_scope?: string }): string[]`. It merges the site allowlist with `extractPageSubjectEntities(title, page)`, deduped, longest-first sorted (the exact ordering prep uses today). Both prep and verify call it. Interface kept simple per operator override (live-replay takes main's version at merge).
- D2: `prepare-briefs.ts` `briefJson` replaces its inline merge-sort with the D1 builder. No behavior change; existing prep tests stay green.
- D3: `verify-network.ts` `checkPage` builds the per-page allowlist via the D1 builder from `site.allowlist` (unchanged site-level build), the prep brief's `title` for that slug (fallback: page frontmatter `title`, then slug), and the sitemap page for that slug (`?? {}`, same lookup shape as prep). The per-page list feeds both the paragraph `unknownProperNoun` scan and the review-checks `ctx.allowlist`.
- D4: `loadSite` retains the sitemap pages it already parses for chrome roots as a slug-keyed map on `SiteCtx`. No new file reads.
- D5: the `repairBrief` missing-prep-brief fallback uses the same D1 builder (frontmatter title/slug + sitemap page) instead of the bare site allowlist. Same one-line call, no second rule.
- D6: tests: (a) builder unit tests in `content-weaver-contract.test.ts` (merge, dedup, longest-first order, blank-geo handling); (b) `verify-network.test.ts` end-to-end through the real gate: run-18 shape passes (Title Case title subject in paragraph-1), sibling subject fails on sibling, foreign noun fails everywhere; (c) prep/verify equality on real prep output reusing the `prepare-briefs-live-plan.test.ts` harness (seedRun + real producers + real prep): every written brief's `proper_noun_allowlist` deep-equals the D1 recomputation from verify's inputs for that page.
- D7: scope guard: no change to finding codes, the repair envelope, assembly, live-replay, or any doc. No adjacent cleanup.

## Needed interfaces

- `buildPageProperNounAllowlist(siteAllowlist, title, page)` in `content-weaver-contract.ts` (new, exported; D1 signature above). Only new interface.
- Reused as-is: `buildReviewProperNounAllowlist`, `extractPageSubjectEntities`, `unknownProperNoun`, `briefsOf`, `runReviewPageChecks`.

## Checklist

1. `content-weaver-contract.ts`: add D1 builder. Supports AC1/AC2/AC3.
2. `prepare-briefs.ts`: `briefJson` calls D1 builder. Supports AC3.
3. `verify-network.ts`: D4 sitemap map, D3 per-page allowlist in `checkPage`, D5 fallback. Supports AC1/AC2.
4. `content-weaver-contract.test.ts`: D6a builder unit tests. Supports AC3.
5. `verify-network.test.ts`: D6b gate end-to-end (title-subject pass, sibling isolation, foreign-noun fail). Supports AC1/AC2.
6. `prepare-briefs-live-plan.test.ts`: D6c equality on real prep output. Supports AC3.
7. Run AC4 suite: `bun test ./.claude/skills/write-satellite-content/test/`, `bun run test:satellite-fixture-network`, `bun run hooks:typecheck`, `bun run framework:verify`. Supports AC4.

No agent or human doc is affected: SKILL.md and the repair subroutines describe only the brief's allowlist and the finding code, whose semantics do not change.

## Verification

- `bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts ./.claude/skills/write-satellite-content/test/verify-network.test.ts ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts ./.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts`
- `bun run test:satellite-fixture-network`
- `bun run hooks:typecheck`
- `bun run framework:verify`
- Concrete scenario: a page titled `Custom Shower Systems And Body Sprays` whose paragraph-1 names that subject passes with zero findings; the same name in a sibling page's body still yields `unknown_proper_noun`.

## Open limitation

The builder covers Title Case runs in the page title plus sitemap `city`/`geo_scope`; a subject named only in body copy (never in the title) still flags `unknown_proper_noun`. Same boundary as subject-allowlist.

## Dependencies

None. subject-allowlist is merged.

## Credentials

None. The brief and design name no variable, so no `.env` check applies.
