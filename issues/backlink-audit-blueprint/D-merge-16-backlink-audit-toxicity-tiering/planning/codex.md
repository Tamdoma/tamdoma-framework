# Position

Codex supports adding [16] as a separate four-tier toxicity-tiering subroutine, but the planning brief needs one important contract correction before implementation planning: [16] should be the canonical toxicity detector and CSV producer, not a standalone disavow authorization source.

The core issue is real. The existing framework has three adjacent concepts that can look similar from far away but serve different jobs:

- [06] classifies anchor summaries into public reporting buckets.
- [15] grades links against Ahrefs spam and quality fields.
- [11] renders disavow artifacts after detector-family corroboration.

[16] fills the missing middle: per-link, patent-cited toxicity tiering from target backlink rows. That belongs as its own detector because it classifies every link row into exactly one of Tier 0, Tier 1, Tier 2, or Tier 3 and produces a row-level CSV that downstream systems can consume. Folding it into [06] would overload the anchor-distribution classifier with disavow-oriented semantics. Folding it into [15] would make vendor spam signals the primary lens, which is the opposite of the methodology's patent-grounded intent.

The plan's tier taxonomy is directionally correct:

- Tier 0 is the residual clean class.
- Tier 1 is exact-match service keyword anchor text after target-owned URL/domain/brand stripping.
- Tier 2 is programmatic target-owned domain or brand plus service/location concatenation.
- Tier 3 is direct spam: Telegram injections, SEO-vendor blurbs, competitor-domain injections, and body-scrape sentinel patterns.

The evaluation order also mostly matches the needed invariant: hard spam first, shared free-text stripping second, then Tier 2 before Tier 1 so mixed brand/domain plus service anchors do not collapse into exact-match keyword rows.

The implementation surface should be adjusted to match the live repository layout. Existing skill subroutines are single markdown files under `.claude/skills/test-audit-backlink-portfolio/subroutines/...`, for example `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md` and `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-classification.md`. The plan should therefore target `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md`, not a new `subroutines/analysis/toxicity-tiering/SUBROUTINE.md` directory shape unless a broader subroutine-layout migration is explicitly in scope.

The same path correction applies to kits. The current patent reference and canonical fixture live under `.claude/skills/test-audit-backlink-portfolio/kit/...`, so the toxicity-rules and spam-signals kits should be planned there as `.claude/skills/test-audit-backlink-portfolio/kit/toxicity-rules/` and `.claude/skills/test-audit-backlink-portfolio/kit/spam-signals/`.

The live `analysis/disavow-tail-build` contract already says [16] Tier 1/2/3 rows enter the candidate pool but never render without a second detector from [15] or [08]. That is the safer framework contract and should win over any older wording in the planning brief that says anchor-pattern toxicity is sufficient on its own. [16] can remain the primary toxicity CSV and the primary detector-specific input to [11], but [11] must remain the renderer and consensus gate. This preserves the user's patent-grounded toxicity classification while avoiding over-disavow from a single anchor-pattern detector.

One more contract gap should be resolved in planning: the addendum log says [10]'s toxic-tail dimension will consume `toxic-links-summary.json`, but the main deliverables only define `raw/toxic-links.csv` and `manifest.toxicity_summary`. Either [16] must add a stable `raw/toxic-links-summary.json` artifact, or [10]'s future cleanup must consume `manifest.toxicity_summary`. I recommend adding the JSON summary artifact because [10] needs a fixed source and should not depend on parsing a mutable manifest block for one analysis dimension.

I could not find `issues/fixture-service.test-toxic-link-methodology_2026-04-29.md` or `.spec/workspaces/seo/logs/toxicity_report.py` in this worktree or the visible main checkout filesystem. I therefore grounded this position in the phase brief plus the live framework surfaces available through Git: free-text stripping, anchor classification, target resolution, Ahrefs spam signals, disavow-tail-build, and the patent reference index. The implementation plan should require those missing source artifacts to be restored or explicitly replaced by the canonical planning brief before execution begins.

# Recommended Direction

Proceed with [16], with these planning amendments:

1. Keep [16] as a target-only row-level detector that emits one tier per `BacklinkPull.links` row.
2. Put the subroutine at `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md` to match the current framework shape.
3. Put reusable kit material under `.claude/skills/test-audit-backlink-portfolio/kit/toxicity-rules/` and `.claude/skills/test-audit-backlink-portfolio/kit/spam-signals/`.
4. Treat [16]'s Tier 1/2/3 rows as disavow candidate observations, not render permission. [11] remains responsible for same-root, two-detector consensus.
5. Add `raw/toxic-links-summary.json` as a stable machine artifact alongside `raw/toxic-links.csv`, or explicitly revise the [10] cross-reference to consume `manifest.toxicity_summary`.
6. Keep `target_site_tokens` and `toxicity_window_days` in the per-target manifest. The live `prep/target-resolution.md` already has this shape and default-90 behavior, so [16] should consume it rather than invent a parallel config path.
7. Consume `.claude/skills/test-audit-backlink-portfolio/libraries/free-text-stripping.md` exactly as the shared stripping contract. The stripping order is URL forms, bare-domain tokens, brand tokens, whitespace collapse, lowercase.
8. Preserve the four-tier naming. Do not translate tiers into `low`, `medium`, `high`, or `critical`; those terms already mean something in [15].
9. Require patent citation keys to resolve through `.claude/skills/test-audit-backlink-portfolio/kit/patent-reference/INDEX.md`.
10. Require implementation verification against the canonical fixture and at least one non-core-service vocabulary swap to prove the site-specific manifest split works.

# Risks

Highest risk: the plan currently contains a contradiction around disavow authority. The main body says [16]'s anchor-pattern toxicity is sufficient on its own, while the later [15] addendum and the live [11] contract say no [16] row renders without a second detector. Leaving both statements in place will cause either over-disavow or implementation churn. Planning should explicitly choose the two-detector [11] gate.

Second risk: the planned subroutine path does not match the live framework layout. Existing analysis subroutines are markdown files with frontmatter, not nested `SUBROUTINE.md` directories. Implementing the planned directory shape would make registration, discovery, and test expectations drift from the rest of the skill.

Third risk: `toxic-links-summary.json` is mentioned only in the addendum log. If [10] is expected to consume it later, [16] must define and verify it now. Otherwise the framework will gain a dangling cross-issue dependency.

Fourth risk: the methodology source files are not present in the current worktree. The plan is specific enough to proceed through planning, but implementation should not claim it verified the legacy script's regex order unless the source artifact is restored or the plan formally becomes the authoritative replacement.

Fifth risk: Tier 3's "competitor-domain hit" rule could be misread as permission to run competitor toxicity. The plan should say this is only target backlink anchor/source text matching a target-manifest competitor-domain token. It must not dispatch the classifier over competitor pulls.

Sixth risk: the generic-anchor rule `anchor.length < 25` is too broad if applied before other evidence. The current evaluation order applies it late, after Tier 3, stripping, Tier 2, and Tier 1, so it is acceptable only if first-match-wins remains a hard contract.

# Simpler Alternative

The lowest-complexity version is a documentation-first detector contract, not a new runtime implementation with broad plumbing:

- Add the toxicity-tiering subroutine markdown file in the existing analysis-subroutine format.
- Add the two kit directories with tier rules, spam signals, and patent references.
- Define the `ToxicLinkRow` and summary shapes.
- Back-edit [11] only to consume `raw/toxic-links.csv` under its existing consensus gate.
- Back-edit [10] only after [16] defines the summary artifact.

Do not build new config machinery. `prep/target-resolution` already owns `target_site_tokens` and `toxicity_window_days`. Do not duplicate free-text stripping. Do not let [16] render disavow files. Do not add fifth or sixth tiers.

# Checklist

- [ ] Revise the planning brief so [16] is a detector/candidate source and [11] is the only disavow renderer.
- [ ] Replace any "Tier 1/2/3 is sufficient on its own" wording with the live [11] rule: same-root corroboration from at least two detector families is required before rendering.
- [ ] Normalize target paths to `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md`.
- [ ] Normalize kit paths to `.claude/skills/test-audit-backlink-portfolio/kit/toxicity-rules/` and `.claude/skills/test-audit-backlink-portfolio/kit/spam-signals/`.
- [ ] Keep tier labels as `Tier 0`, `Tier 1`, `Tier 2`, and `Tier 3`.
- [ ] Keep Tier 3 first in evaluation order.
- [ ] Keep Tier 2 before Tier 1 after free-text stripping.
- [ ] Require every in-window link to emit exactly one tier.
- [ ] Require off-window handling to emit Tier 0 or be excluded consistently; the plan should choose one explicit behavior for CSV completeness.
- [ ] Add or reject `raw/toxic-links-summary.json` explicitly; do not leave it only in [10]'s addendum.
- [ ] If adding `raw/toxic-links-summary.json`, define its fields: total in window, by tier, by cluster, by reason, and generated_at.
- [ ] Keep `manifest.toxicity_summary` aligned with the JSON summary if both exist.
- [ ] Confirm `prep/target-resolution` remains the owner of `target_site_tokens` and `toxicity_window_days`.
- [ ] Require missing `target_site_tokens` to halt, not fallback.
- [ ] Consume `.claude/skills/test-audit-backlink-portfolio/libraries/free-text-stripping.md` without duplicating the regex order.
- [ ] Require patent keys `us-8577893`, `us-8407231`, `us-7603345`, and `us-10235423` to resolve in the patent index.
- [ ] Keep Tier 0 as a residual class with no patent citation requirement.
- [ ] Clarify that competitor-domain token hits are target-link spam evidence, not competitor-pull analysis.
- [ ] Preserve sponsored/UGC stricter corroboration in [11].
- [ ] Verify fixture coverage for Tier 0, Tier 1, Tier 2, Tier 3, off-window rows, empty-window rows, missing token blocks, and vocabulary swapping.
- [ ] Restore or formally supersede the missing portable methodology/script artifacts before implementation verification claims parity with them.

## Rebuttal Addendum

Claude and Codex agree on the main architecture: [16] should exist as its own four-tier, patent-cited, target-only toxicity detector; [06] remains the five-bucket anchor distribution; [15] remains the Ahrefs/vendor-signal grader; [11] remains the disavow artifact builder. We also agree on the tier vocabulary, the per-target manifest split, the 90-day default, the shared free-text stripping dependency, and the need for toxicity-rules and spam-signals kits.

The synthesis should keep that convergence and resolve four planning details.

First, Claude's position still treats the planned file layout as `subroutines/analysis/toxicity-tiering/SUBROUTINE.md` and `kit/...` paths. That matches the planning brief, but it does not match the live framework shape I found in Git. The existing skill assets live under `.claude/skills/test-audit-backlink-portfolio/`, and existing analysis subroutines are single markdown files such as `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md`, not nested `SUBROUTINE.md` directories. I do not object to a future layout migration, but [16] should not be the issue that silently introduces one. The merged plan should either use the existing single-file convention or explicitly include a broader registration/layout migration. The lower-risk answer is to use the existing convention.

Second, Claude says [16] drives disavow decisions and that [11] should adopt a tier-based rule, but the live [11] contract and the May 4 addendum both require two detector families before any rendered disavow line. This distinction matters. [16] should be the primary toxicity CSV source and should feed the candidate pool, but it must not become single-detector render authority. The merged plan should replace the older "anchor-pattern toxicity is sufficient on its own" wording with the safer consensus rule: Tier 1/2/3 enter [11]'s candidate pool, and [11] renders only after same-root corroboration by [15] or [08]. That preserves the portable methodology's classification value without letting one anchor-pattern detector over-disavow by itself.

Third, Claude proposes keeping `patent_citation_keys` in memory but out of `raw/toxic-links.csv`, with renderers resolving citations later from the in-memory shape. That is only safe if every consumer receives the in-memory `ToxicLinkRow[]`. The plan, however, makes `raw/toxic-links.csv` the canonical handoff to [11], and raw-run artifacts are the durable boundary between phases. The merged plan should make citation provenance durable. The simplest version is not necessarily adding a CSV column; [11] and [12] can resolve tier citation keys from `kit/toxicity-rules/INDEX.md` at read time. But the plan must say that explicitly and verify it. Otherwise the framework will promise patent provenance while handing downstream consumers a CSV that lacks the citation data and may not have the in-memory rows available.

Fourth, Claude's sponsored/UGC mitigation conflicts with the live [11] rule. Claude says [11] excludes a sponsored link via "[15]'s sponsored/UGC baseline override" when `SS<30`; [15]'s live contract does not use `SS<30` and deliberately omits vendor `spam_score_raw`. The actual rule is stricter and more precise: sponsored/UGC links with `is_spam !== true` may render only when the corroborating signal is [16] Tier 2/3 or [08] topicality; [16] Tier 1 alone is not enough. The merged plan should carry forward the live [11]/[15] language rather than reintroducing `SS<30`.

I also still want the synthesis to settle the `toxic-links-summary.json` gap. Claude lists `manifest.toxicity_summary`, but the planning addendum says [10] will consume `toxic-links-summary.json`. That artifact should either be added as `raw/toxic-links-summary.json` with a fixed schema or the [10] note should be corrected to consume `manifest.toxicity_summary`. I prefer the explicit JSON artifact because it is a stable analysis output and avoids making [10] parse a general manifest for one dimension.

Finally, Claude relies heavily on the portable methodology script being present and verbatim. I do not dispute that the issue is meant to encode that script, but I could not find the methodology document or `toxicity_report.py` in this worktree or visible main checkout filesystem. The synthesis should not block planning on that absence if the phase brief is accepted as canonical, but implementation verification should not claim parity with the Python script unless the source artifact is restored or the synthesized plan explicitly supersedes it.

## Addendum Log

- 2026-05-04: Codex rebuttal addendum written against Claude's independent planning position only.
- 2026-05-04: Codex independent planning position written from `planning/plan.md` and live framework context. `planning/claude.md` was not read.
- 2026-04-29: Placeholder file created during issue scaffolding. Awaiting Codex's initial independent pass.
