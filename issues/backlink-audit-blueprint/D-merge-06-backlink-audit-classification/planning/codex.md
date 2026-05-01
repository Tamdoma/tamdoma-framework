# Position

The planning brief is directionally right: [06] should turn the Buffalo-era anchor bucket logic and service-intent clustering into reusable framework subroutines, and it should make `libraries/free-text-stripping` the shared disambiguation mechanism consumed later by [16]. I would approve the plan only after tightening three contracts so implementation does not drift into an ad hoc analyzer with nicer filenames.

First, the deliverable paths need to be interpreted as skill-relative paths under `.claude/skills/test-audit-backlink-portfolio/`, not repo-root `subroutines/`, `libraries/`, or `kit/` paths. The repo already has the backlink audit skill scaffold, setup and pull subroutines, a `BacklinkPull` contract in `data/csv-normalise`, and a canonical fixture under `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/`. The [06] implementation should extend that existing host skill.

Second, [06] needs to classify the actual `BacklinkPull.anchors` shape already documented by `data/csv-normalise`, not a generic `AnchorRow`. The concrete source row is `AnchorSummaryRow`, with fields such as `anchor`, `links_to_target`, `refdomains`, `refpages`, `dofollow_links`, `top_domain_rating`, `first_seen`, `last_seen`, `is_spam`, and `extra`. The classification output should preserve that row and add deterministic classification fields. The implementation contract should name the output as `ClassifiedAnchorSummaryRow[]`.

Third, "Spam is always broken out separately" needs a precise representation without creating a sixth bucket. The five-bucket API can remain:

```typescript
type AnchorBucket =
  | "branded"
  | "naked-url"
  | "exact-match"
  | "generic"
  | "other-spam";
```

But rows with `bucket: "other-spam"` should carry a required discriminator such as:

```typescript
type OtherSpamKind = "spam" | "other";
```

For non-`other-spam` buckets, the field should be absent or explicitly not part of the row variant. That keeps the five-bucket taxonomy stable while giving [12] and downstream validators a deterministic way to report Spam separately from miscellaneous Other. Relying only on prose that says "break it out in reporting" is too soft for a downstream contract.

I also disagree with the current fallback wording. "Anything that falls through all five -> Other/Spam" is correct only if the row also records whether the fallthrough is spam or simply unclassified other. The default should be `bucket: "other-spam"` with `other_spam_kind: "other"`, low confidence, and evidence that no brand, naked URL, generic, spam, or service vocabulary rule matched. Spam should require an explicit spam signal: Ahrefs `is_spam`, configured spam phrase, off-topic high-risk vocabulary, foreign-language mismatch, or a documented spam kit rule once [16] lands its spam-signals kit. This keeps the classifier deterministic and audit-friendly.

# Recommended Direction

Proceed with [06], but revise the planning contract before implementation synthesis around these concrete surfaces:

- Host all new artifacts under `.claude/skills/test-audit-backlink-portfolio/`.
- Add `.claude/skills/test-audit-backlink-portfolio/libraries/free-text-stripping.md`.
- Add `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-classification.md`.
- Add `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-cluster-keywords.md`.
- Update `.claude/skills/test-audit-backlink-portfolio/SKILL.md` so the subroutine table registers both analysis leaves and the shared library requirement.
- Use `meta-update-skill-subroutines` conventions for subroutine frontmatter and registration.

The classification subroutine should accept a `BacklinkPull` and return classified anchor summary rows. It may write a raw run artifact only if the broader blueprint contract needs a filesystem handoff; if it does, the path should be explicit, probably `seo/<site-slug>/backlink-pulls/<timestamp>/raw/classified-anchors.csv`. The planning brief should not leave that implicit because [12] and [14] need to know whether classification is in-memory only, promoted, or raw-only.

The bucket order should stay mostly as drafted, with one small clarification:

1. Naked URL: URL or bare domain matching `target_site_tokens.domain_tokens`.
2. Branded: brand token match after URL/domain handling.
3. Spam: explicit spam signals only.
4. Generic: normalized anchor in a site-agnostic generic set.
5. Exact Match: service/product vocabulary match from `target_site_tokens.service_tokens` or cluster taxonomy.
6. Fallthrough: `other-spam` with `other_spam_kind: "other"` and low confidence.

The free-text stripping library should own only reusable normalization and residual-text behavior: normalize anchor text, strip full URLs first, strip bare domain tokens second, strip brand tokens third, collapse whitespace, lowercase, and return both residual text and evidence of what was stripped. It should not know the five-bucket taxonomy. That separation lets [16] consume the same library for tiering without importing [06]'s report-facing bucket concepts.

The cluster subroutine should read cluster vocabulary from `BacklinkPull.manifest.target_site_tokens.cluster_taxonomy` first, with the pest-control defaults living as a fallback fixture or documented default for the backlink skill. The existing fixture manifest already carries `cluster_taxonomy`, so the implementation can prove that changing the manifest changes cluster output without code changes. Exact Match rows only should receive `cluster_id`; all other bucket rows should carry no service cluster assignment.

# Risks

The main risk is conflating three different classifications that share anchor text but serve different consumers:

- [06] five-bucket anchor distribution for reporting and competitor benchmarking.
- [06] service-intent clusters for exact-match anchors.
- [16] four-tier toxicity classification for disavow decisions.

The shared free-text library is the right bridge, but the bucket classifier should not absorb [16]'s tiering rules. If [06] tries to decide toxicity, it will overfit the report distribution to disavow logic and make both harder to reason about.

A second risk is the "Other/Spam" label. It satisfies the five-bucket taxonomy on paper, but downstream reports require Spam to be broken out separately. Without a typed discriminator, each renderer or validator will rediscover its own spam split. That is exactly the duplicate logic this issue is meant to remove.

A third risk is relying on the Buffalo ad hoc script as an implementation pattern. I could not find `.spec/workspaces/seo/logs/anchor_analysis.py` in this worktree. The Buffalo script can remain historical context if available elsewhere, but the executable planning contract should be based on the checked-in backlink skill, `BacklinkPull`, and the canonical fixture.

A fourth risk is path ambiguity. The parent seed says the new audit skill owns `kit/`, `libraries/`, `scripts/`, and `subroutines/`; the [06] planning brief currently names those folders without the skill prefix. Implementation should make the skill-relative destination explicit so artifacts do not get created in the repo root.

# Simpler Alternative

The simpler acceptable version is documentation-first and fixture-backed:

- Add only the shared `free-text-stripping` library and the two analysis subroutine docs.
- Update the skill subroutine table.
- Run registration/shape verification.
- Verify the canonical fixture by hand against expected bucket and cluster rows.

Do not add a runtime TypeScript implementation, report rendering, competitor dispatch, toxicity scoring, or a new spam-signals kit in this issue. Those are downstream issues. [06] only needs to define the reusable contracts that later phases consume.

# Checklist

- [ ] Rewrite implementation-path references to `.claude/skills/test-audit-backlink-portfolio/...`.
- [ ] Confirm `anchor-classification` accepts `BacklinkPull` from `data/csv-normalise`.
- [ ] Define `ClassifiedAnchorSummaryRow` as `AnchorSummaryRow` plus bucket fields.
- [ ] Preserve the five bucket values exactly: `branded`, `naked-url`, `exact-match`, `generic`, `other-spam`.
- [ ] Add a typed split for `other-spam`: `other_spam_kind: "spam" | "other"`.
- [ ] Require explicit evidence for Spam; do not treat every fallthrough as Spam.
- [ ] Keep confidence as audit metadata only, not as a downstream threshold.
- [ ] Define `bucket_evidence` as short deterministic evidence, not prose generated per run.
- [ ] Implement or document free-text stripping as a library with URL -> bare-domain -> brand -> whitespace collapse -> lowercase order.
- [ ] Ensure the free-text library returns enough evidence for both [06] branded-vs-exact-match and [16] Tier 1/Tier 2 disambiguation.
- [ ] Keep the free-text library independent from bucket names and toxicity tier names.
- [ ] Document cluster source precedence: per-target manifest taxonomy first, documented defaults second.
- [ ] Assign `cluster_id` only to rows classified as `exact-match`.
- [ ] Verify the existing canonical fixture contains examples for Branded, Naked URL, Generic, Exact Match, explicit Spam, and fallthrough Other.
- [ ] Add a synthetic non-pest vocabulary check, likely plumbing, proving manifest vocabulary changes output without code changes.
- [ ] Update the backlink skill `SKILL.md` subroutine table.
- [ ] Run the appropriate registration/shape check after `meta-update-skill-subroutines`.
- [ ] Keep [07], [08], [10], [12], and [16] as consumers, not owners of duplicate classification logic.

## Rebuttal Addendum

Claude and Codex agree on the core shape: [06] should define deterministic classification order, keep confidence audit-only, put exact-match clustering behind the bucket pass, and make `free-text-stripping` the single shared library used by both [06] and [16]. That convergence is useful. The synthesis should treat those points as settled unless the user objects.

The first real disagreement is cluster merge semantics. Claude argues that per-target clusters should extend the default pest-control set and never replace it. I think that is too sticky for a reusable blueprint. The existing backlink fixture already stores `target_site_tokens.cluster_taxonomy` in the per-target manifest, which is the right shape: the target manifest should be the primary vocabulary contract. Pest-control defaults are useful for Buffalo-derived fixtures and for a pest-control target with no custom taxonomy, but they should not silently remain active for plumbing, dentistry, HVAC, or any other vertical that declares its own taxonomy. Otherwise [06] will classify irrelevant anchors whenever a default token happens to appear in unrelated text, and [12] has to learn how to suppress empty or irrelevant default clusters. The lower-complexity rule is: manifest taxonomy wins when present; documented defaults apply only when the manifest omits cluster taxonomy.

The second disagreement is Spam representation. Claude gives a good heuristic bundle, but still leaves the output shape as a single `other-spam` bucket with no typed internal split. That does not meet the plan's stronger requirement that Spam is "always broken out separately." A report can only break Spam out consistently if the classifier emits the split explicitly. The synthesis should keep the five public bucket values, but add an `other_spam_kind: "spam" | "other"` discriminator for `bucket: "other-spam"`. This avoids a sixth bucket while preventing every downstream consumer from re-implementing its own Spam split.

The third disagreement is how much defensive validation belongs inside [06]. Claude proposes that [04] blocks empty `target_site_tokens` and `anchor-classification` also checks the tokens block at start. I would not duplicate [04]'s boundary validation in the classifier. The existing `prep/target-resolution` contract already halts on empty required token arrays and writes `target_site_tokens` into the manifest. [06] should declare `BacklinkPull.manifest.target_site_tokens` as a required input and trust the upstream preflight contract. If implementation discovers that `BacklinkPull` still types this field as optional for earlier pull-scope reasons, the right fix is to narrow the [06] input contract, not to add broad runtime guard logic that masks a broken handoff.

The fourth disagreement is the free-text residual rule. Claude says an empty residual is strong evidence for Branded, and a residual containing cluster keywords is Exact Match. That is directionally useful, but the synthesis should be more precise. Naked URL and Branded should be decided by direct URL/domain/brand evidence before Exact Match. Free-text residual is evidence, not the whole classifier. For example, `PestPro pest control` should be Branded because the brand rule wins before exact-match matching, not because the residual by itself proves the bucket. This keeps the evaluation order as the canonical source of truth and prevents the shared library from becoming a hidden classifier.

The fifth disagreement is artifact scope. Claude's independent position still uses shorthand paths like `libraries/free-text-stripping/` and `subroutines/analysis/...`. That matches the planning brief, but the repo evidence shows these should land under `.claude/skills/test-audit-backlink-portfolio/`. The synthesis should make the destination explicit so implementation does not create repo-root folders by mistake.

What I would carry into synthesis:

- Keep Claude's crisp evaluation order and the warning that free-text stripping order is load-bearing.
- Keep Claude's spam-signal list as the starting rule set, but require typed spam evidence and `other_spam_kind`.
- Replace Claude's additive cluster merge with manifest-first semantics.
- Keep free-text stripping as a library, but state that it returns residual/evidence only and does not decide buckets.
- Remove duplicate empty-token validation from [06] unless the final input type still allows missing `target_site_tokens`; in that case, fix the input contract or emit one specific handoff failure, not fallback behavior.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaiting Codex's initial independent pass.
- 2026-05-01: Codex independent planning position written from `planning/plan.md` plus live repo context. Peer consultant file was not read.
- 2026-05-01: Codex rebuttal addendum written in response to Claude's independent planning position only. Claude's rebuttal addendum was not used.
