# Write Satellite Content Quick Reference

## Modes

Pass a `handoff-v1` JSON file as `$ARGUMENTS` with a `mode` key:

- `prep`: write per-page briefs, the cumulative manifest and batch assignments for the network, then emit batch handoffs.
- `finalize`: sync batch statuses and write per-site manifests and refusal files from page evidence.
- `verify`: recheck finalized pages and write the gate-repairs envelope for the repair round.
- `display-copy`: write one site's `04-content/home-display.json` (headline and up to three display lines) under the display field claim rule.

## Batch lane and zero-API loop

No model calls run anywhere in the lane; the subscription session is the only writer. Prep emits handoffs for `write-satellite-batch` workers (batch cap 8, one site per batch). Each page unit: the worker writes the body to `bodies/<slug>.body.md` — dilutor links written directly as `[worded anchor](url)`, no placeholder tokens — and an evidence draft with `meta_description`, `claim_bindings` for every printed dossier number, anchor judgments and `anchor_judgments_body_sha256` to `evidence/<slug>.json`, then runs `assemble-page.ts <brief_path> <body_path>` until `ASSEMBLY_OK`. `dilutor_choice` units write a choice file and touch no page. Verify findings come back as `repair` units on the same loop.

## Refusal Policy

| `body_link_target_unsatisfied_policy` | Weaver behavior |
|---|---|
| `halt` | Record refusal evidence and halt with `BODY_LINK_REFUSAL_BLOCKED`. |
| `warn` | Record refusal evidence and continue. |
| `operator_override` | Record refusal evidence and halt until the orchestrator supplies explicit confirmation. |

`body_link_refusal_mode` is not a field. Relocation belongs to a new link-plan run with `excluded_slugs`.

Worked examples:

- `halt`: a body link planned on `contact` writes a refusal, finalizes halt evidence, and stops the site.
- `warn`: the same refusal is recorded and the site continues so audit can see the missing body placement.
- `operator_override`: the site stops and the orchestrator must record an explicit operator acceptance before resuming.

## Writing brief

- Direction comes from the brief's `direction`: `reader_purpose`, `required_facts`, and the page kind's `section_intents` steer what the page says. Precedence when inputs disagree: `direction` over `editorial_identity` (`site_reason`, `topic_focus`, `research_method`, `voice`) over the voice fields `tone_of_voice`, `temperament`, `writing_instructions`, and `voice_seed`. It is the publication's own voice, never the client's.
- Facts come only from the brief's `supplied_facts`, `provider_context` and `topic_facts` excerpt records. The page's own subject entities, `proper_noun_allowlist`, names in the `provider_context` fact claims and ranking label, the page's `dilutors` title runs, the recorded publishers of the page's dilutor URLs, and the site's region and network service-area names are allowed proper nouns.
- Anything those facts do not back is never stated as fact: no general claims about causes, risks, outcomes, costs, timelines or rules.
- Body copy talks to the reader about the topic; it never narrates the writer's drafting inputs, missing sources or drafting constraints. Source attribution, a ranking or review method the reader needs, and the about page's research coverage stay allowed.
- A point the facts do not back is left out rather than explained.
- A brief's `topic_facts` records carry each fact's excerpt and publisher; the writer may state a fact only in prose naming its publisher, never as a link, and records each stated fact in the evidence draft's `topic_bindings` as `{fact_id, passage}` with `passage` equal to the printed text.
- The page's job comes from its page-kind subroutine.
- The client link never sits in a paragraph where the publisher describes itself or its method, and copy never presents the client as the one provider the site reads or recommends.
- Sentences are plain and clear.
- There are no word counts and no banned-word lists.
- Never repeat another network site's authored sentence verbatim.
- No repeated framing: the same claim structured the same way, the same headings, openings or client-mention phrasing as another site.
- Write each page's headings, opening and client-mention passages in the site's own voice and facts.
- When the page quotes a verified source or must carry a required factual passage, record the sentence verbatim in the evidence draft's `quotations` (quotations) or bind it in `topic_bindings`/`claim_bindings` (factual passages).
- The category total may always appear inside the quoted label or criterion; anywhere else print it only as "of N"/"of the N", and in a sentence or under a heading naming a provider whose own figure equals N, that number needs the provider's source named in the sentence like any provider figure.

## Anchor judgments

After the body is final, the session judges every anchor and writes `anchor_judgments` plus `anchor_judgments_body_sha256` to the evidence; assembly, finalize and verify all reject a stale judgment hash or a changed link target.

## Voice Seed

`voice_seed` validates against `.claude/workspaces/seo/satellite-network/schemas/voice-seed.schema.json`. Changes to the persona content hash or voice-seed schema version are drift axes, not silent updates.

## Drift Acceptance

Resume checks drift per axis: persona, sitemap, link-plan, dilutors, model, and voice-seed schema. Accepted drift is written to `weave-manifest.json` as `drift_acceptances`.

## Audit Relationship

Leaf 9 consumes `weave-manifest.json`, `refusals.json`, page front matter, and page-kind anatomy. Each site plans exactly one client link at its assigned placement; the weaver must leave enough evidence for the audit to prove the body-positioned link landed where the plan placed it or to expose the miss.

## Leaf 11 Front Matter

Leaf 11 consumes `data/page-frontmatter.schema.json`. Page front matter does not include `placed_links`; the manifest owns placement evidence.

## Fallback

Normal v1 means all 15 canonical page kinds. If prompt tuning overruns, unsupported kinds halt with `UNSUPPORTED_PAGE_KIND` only after the unblocked subset covers one full sitemap for each live `site_type`: `partner_business`, `review_or_comparison`, `info_or_blog`, and `local_qa`.
