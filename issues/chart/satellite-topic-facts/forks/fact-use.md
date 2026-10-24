# Fact use on the page

## Question

Q1. When a topic page states a fact from its supplied excerpts, how does the page credit the source: by naming the publisher in the prose with no new link, or by linking the fact's source URL in addition to the planned dilutor links?

Q2. How is a stated topic fact checked: the writer binds each used fact by id in the page evidence and assembly checks the bindings mechanically, with the existing content-review step judging each fact sentence against its bound excerpt; mechanical binding checks alone; or content review alone with no bindings?

Q3. What happens to a planned topic page that still has no accepted excerpt after the targeted search: the facts step halts naming the page (as dilutor allocation halts `INSUFFICIENT_AUTHORITIES`), or the page is written in today's check-or-ask form and counted in the build report?

### Carries

- Taken: [topic-fact-source](topic-fact-source.md) (A, autopilot): `arch-discover-providers` freezes `topic-facts.json` with per-page verbatim excerpts (`id`, `excerpt`, `source_url`, `publisher`, `observed_at`, `capture_sha256`, no claim field) for topic page kinds `blog_post`, `article`, `topic_hub`, `question_detail`, `topic_cluster`, `geo_cluster`; sources are frozen citations first, then targeted searches whose sources stay out of `citations.json`.
- Live surfaces: `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` `assertPageLinks` (`OUTBOUND_LINK_UNPLANNED`, dilutor exact-once), `assertNumberCoverage`, `buildPageProperNounAllowlist`, `runReviewPageChecks`; `assemble-page.ts` and `verify-network.ts` (both run the page checks); `prepare-briefs.ts` `briefJson`; `data/page-brief.schema.json`, `data/page-evidence.schema.json` `claim_bindings`; `predeploy-dilutor-swap.ts` (dilutor URLs can change after writing); `kit/quickref.md` Writing brief; blueprint `.claude/workspaces/seo/blueprints/satellite-network-v2.md` phase `content-review` (`write-review-copy` lane `satellite` maps claim bindings into the review); `.claude/skills/arch-discover-providers/subroutines/finalize/dilutor-fit.md` (`INSUFFICIENT_AUTHORITIES` precedent).
- Locks: writers stay offline; no invented facts; the existing provider-fact path for review pages is unchanged.
- Operator corrections: none.

## Findings

Notes: [A](../slots/fact-use-A.md), [B](../slots/fact-use-B.md), [merged](../slots/fact-use-merged.md), [B rebuttal](../slots/fact-use-rebuttal-B.md).

- better-than-training · `content-weaver-contract.ts` `assertPageLinks` enforces dilutor exact-once and rejects unplanned outbound targets; `buildPageProperNounAllowlist` is rebuilt in `verify-network.ts` `checkPage` as well as prep (A,B). Changed: credit by publisher name, names added at every construction site.
- better-than-training · `predeploy-dilutor-swap.ts` `main` swaps dilutor URLs by page fit, not by support for a sentence (A,B). Changed: facts bind to their own source, never to dilutor allocation.
- better-than-training · `data/page-evidence.schema.json` `$defs.claim_binding` requires provider fields and forbids extras; `resolveBinding` checks identity, not meaning; `assertNumberCoverage` scans only dossier numbers (A,B). Changed: a separate topic-binding collection, and no topic-number guard (B rebuttal: a number's presence proves no support).
- better-than-training · `write-review-copy/SKILL.md` Step 4 and `subroutines/lanes/satellite.md` map briefs, evidence and claim bindings into review and remove or narrow unsupported claims (B). Changed: meaning is judged there, not in a new stage.
- better-than-training · `verify-network.ts` `repairBrief` copies the prep brief but has a reconstruction branch without one (B). Changed: repair briefs must reload page facts.
- better-than-training · `dilutor-fit.md` Procedure: `INSUFFICIENT_AUTHORITIES` halts naming page, subject, need and candidates (A,B). Changed: the uncovered-page outcome follows it.

### Proofs

- Summit spine seed source capture: `https://www.cdc.gov/falls/` returns 200 with 5,717 text chars and `https://www.nia.nih.gov/health/exercise-and-physical-activity` returns a 405 bot-check page (2026-10-23T12:51Z, anonymous Bun `fetch`; details and limits in [topic-fact-source](topic-fact-source.md) Proofs). The seed's article page can take quotes from the CDC capture; the NIA source supplies none.
- Paid session launches (`record-satellite-write-stage.ts`, `meta-batch-slot-6` `claude-sonnet-5-5` high, recorded cost $0.51 on 2026-10-21; `capture-review.ts --case record`, `write-review-copy` `claude-opus-5-5` medium with a Sonnet parent, recorded cost $0.85): recorded costs from the committed recording metadata.
- Paid session launch, writer pin, 2026-10-23T13:00Z: `claude -p --output-format json --model claude-sonnet-5-5 --effort high "Reply with the single word READY." --dangerously-skip-permissions`, identity the operator's local Claude Code login, Claude Code 2.1.309, under the approved grant: is_error false, result READY, 3235 ms, $0.0807, model claude-sonnet-5-5, session d46be134-a9b7-4f49-b18e-e570c78d2a70. Cleanup: no resource created. Limits: proves the Sonnet 5.5 high launch flags on this host, not the recorder or output quality. The review pin (Opus 5.5 medium) is proven by the research-pin launch recorded in [topic-fact-source](topic-fact-source.md) Proofs.

## Taken

A's pick under autopilot, 2026-10-23: `1a 2a 3a`.

Q1 (1a): a page credits a stated topic fact by naming its publisher in the prose; no source link is added and the link plan, dilutor exact-once rule and outbound allowlist are unchanged. Publishers of the page's supplied facts join the page proper-noun allowlist at every construction site (prep, assembly, verify). Reason: no link-footprint change and no coupling to dilutor swaps. Rejected: linking each fact source (outbound-link contract change, dilutor duplicate collision); facts limited to allocated dilutors (targeted-search sources are never allocated). Cost accepted: readers cannot open the exact source from the credit.

Q2 (2a): page evidence gains a topic-binding collection separate from provider `claim_bindings`, each entry naming a fact id and the sentence or passage it supports. One shared check, called by assembly and by `verify-network.ts`, rejects an id not supplied to that page and a bound passage absent from the body. Briefs carry the page's full excerpt records; repair briefs reload them, never an empty set for a topic page. The `write-review-copy` satellite lane maps excerpts and topic bindings into review, judges every factual assertion against its excerpt, and updates bindings with its edits; repairs after content-review re-judge changed factual passages under the same rule. Quickref's Writing brief states the rule once: supplied excerpts (and the existing supplied facts and provider context) back facts, nothing else does. No topic-number guard. Reason: cheap mechanical identity checks plus the thinking review that already runs. Rejected: mechanical only (cannot judge meaning); review only (no id guard, no locator); topic-number guard (B: presence of a number proves no support).

Q3 (3a): after the targeted search, the facts step halts naming every uncovered site, page and title together, following `INSUFFICIENT_AUTHORITIES`, for the six topic page kinds only; the remedy is the existing halt repair route, with no automatic title change, page deletion or check-or-ask fallback. Rejected: check-or-ask plus a count (ships the reported defect).

Standing consultant dissent: none.
