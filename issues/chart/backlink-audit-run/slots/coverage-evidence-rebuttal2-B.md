# Coverage evidence second rebuttal, Slot B

Disagreements only. Read and measured locally on 2026-10-12. No outside calls.

## F1. C's replay does not establish that URL phrase matching identifies service-page purpose

**Keep agent judgment from title, H1 and URL together, with saved evidence and unresolved cases.** My proposed rule is not mechanical title/H1 phrase counting. B's D1 explicitly distinguishes service landing pages from forms, articles, company pages and broad service-area summaries. C's title-match inflation measures an option I did not propose. The service-area titles are evidence for why purpose judgment is needed, not evidence against using titles as review inputs.

A read-only replay against Robert's April `internal_all.csv` and June manifest taxonomy reproduces C's counts: AC 7, heating 17, water heaters 2, oil delivery 3, indoor air quality 5. The replay used consecutive lowercase path words with trailing-plural normalization, successful indexable HTML, canonical eligibility and section exclusions. It is a local measurement of the proposed matcher, not a production-function proof.

The three oil-delivery matches are:

| Path | Recorded title/H1 purpose | Phrase causing match |
|---|---|---|
| `/heating/oil-delivery/` | Automatic/Will-Call Oil Delivery; Heating Oil Delivery | oil delivery, heating oil |
| `/heating/oil-delivery/request-form/` | Oil Delivery Request Form | oil delivery, heating oil |
| `/heating/oil-to-gas-conversion/` | Oil-to-Gas Conversion; Affordable Oil-to-Gas Conversion | heating oil |

The last match joins the `heating` directory and the next segment's `oil` word. Its recorded purpose is conversion, not oil delivery. Thus the merged statement that the counts agree with a hand check is too strong. The utility-page question also does not alone flip oil delivery to one: removing the request form leaves the conversion page and the service page, still two under this matcher.

Restricting phrases to individual path segments removes that particular collision, but still does not distinguish the form from the service page or establish purpose for generically named URLs. Phrase matching may aid review. It should not replace the saved purpose decision. Count the dedicated delivery page and keep the form as supporting utility evidence. Review other service-purpose assignments rather than treating prefix membership as sufficient.

## F2. A qualifying observed zero does not by itself justify an add-page seed

**Keep counts informational. Add-page advice needs a separately evidenced gap.** Complete/rooted crawl provenance qualifies the scope of an observation. It does not establish that the target business needs a new dedicated page for that cluster, that an existing page cannot satisfy the intent, or that an excluded page should not be repaired instead.

C's own P1 admits that even a completed root crawl can miss orphan pages. P7 identifies default-taxonomy risk. P8 identifies a matching dead, redirected or noindex page for which an add-page recommendation could be the wrong action. These are reasons not to derive the build action from zero. Listing those pages separately helps a reviewer choose an action but does not make the unconditional zero-to-add rule valid.

All five measured Robert clusters have positive counts under C's rule. That replay supplies no qualifying-zero case demonstrating correct add-page advice. Today's `service-page-coverage.md:132-134` directly turns zero into an add seed, and `render-client-report.md:103` consumes it. Retaining that connection preserves an unsupported prescription route.

Allow the agent to recommend creation when the evidence supports an unmet service intent and creation is the appropriate remedy. The actionable evidence must accompany the recommendation. Zero alone may request that review. This is the distinction in B's D3, not a ban on making useful recommendations.

## F3. The agreed canonical wording overstates B's eligibility rule

The line “Only live, indexable, self-canonical HTML pages count” is tagged `(A,B,C)`. It must not mean that a nonempty self-canonical tag is mandatory. B's D1 calls for resolving duplicate/redirect evidence to distinct eligible canonical pages. C's actual counting rule also explicitly permits no canonical.

The technical ingest contract makes `Canonical Link Element 1` optional (`T/subroutines/validation/spider-findings-ingest.md:98`). Do not turn an absent self-canonical declaration into automatic proof that a successful indexable HTML page cannot count. Distinguish a recorded lack of canonical declaration from missing source facts or conflicting canonical evidence. The latter can require unresolved review. Robert's measured eligible rows happen to be self-canonical, so that replay does not settle the general missing-canonical rule.

Evidence paths: `RP = /home/ivan/Work/mutual/United Comfort Group/Robert B Payne`; raw export `RP/seo/robertbpayne-com/crawls/2026.04.20.04.38.43/raw/internal_all.csv`; taxonomy `RP/seo/robertbpayne-com/backlink-pulls/2026-06-08T12-52-52Z/manifest.json`. Backlink references are relative to `.claude/skills/test-audit-backlink-portfolio`; `T = .claude/skills/test-audit-technical-seo`. These are saved April page facts, not current availability checks.
