# Design: topic-facts-writing

## Binding decisions, verbatim

### Fact use on the page (A's pick under autopilot, 2026-10-23: `1a 2a 3a`)

Q1 (1a): a page credits a stated topic fact by naming its publisher in the prose; no source link is added and the link plan, dilutor exact-once rule and outbound allowlist are unchanged. Publishers of the page's supplied facts join the page proper-noun allowlist at every construction site (prep, assembly, verify). Reason: no link-footprint change and no coupling to dilutor swaps. Rejected: linking each fact source (outbound-link contract change, dilutor duplicate collision); facts limited to allocated dilutors (targeted-search sources are never allocated). Cost accepted: readers cannot open the exact source from the credit.

Q2 (2a): page evidence gains a topic-binding collection separate from provider `claim_bindings`, each entry naming a fact id and the sentence or passage it supports. One shared check, called by assembly and by `verify-network.ts`, rejects an id not supplied to that page and a bound passage absent from the body. Briefs carry the page's full excerpt records; repair briefs reload them, never an empty set for a topic page. The `write-review-copy` satellite lane maps excerpts and topic bindings into review, judges every factual assertion against its excerpt, and updates bindings with its edits; repairs after content-review re-judge changed factual passages under the same rule. Quickref's Writing brief states the rule once: supplied excerpts (and the existing supplied facts and provider context) back facts, nothing else does. No topic-number guard. Reason: cheap mechanical identity checks plus the thinking review that already runs. Rejected: mechanical only (cannot judge meaning); review only (no id guard, no locator); topic-number guard (B: presence of a number proves no support).

Excluded here, owned by `topic-facts-research`: Q3 (3a), the uncovered-page halt. A topic page reaching prep without facts is already refused upstream by that halt.

### Topic fact source (A's pick under autopilot, 2026-10-23: `1a 2a`), parts this leaf relies on

Q1 (1a), the record shape: a fact record holds `id`, `excerpt`, `source_url`, `publisher`, `observed_at`, `capture_sha256`, with no separate claim field; writers stay offline. Q2 (2a): new sources live in `topic-facts.json` and never enter `citations.json`, so dilutor eligibility is not re-judged. Capture, freeze and check are excluded here and owned by `topic-facts-research`.

### Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. How it applies here:

- The writer (`meta-batch-slot-6`, Sonnet 5.5 high) and the review (`write-review-copy`, Opus 5.5 medium) are model stages. Their proofs replay recordings from `record-satellite-write-stage.ts` and `capture-review.ts --case record --lanes satellite`, while prep, assembly, verify and the shared check run real. The quickref, brief schema, seed and review lane change are model-facing inputs, so both recordings are re-recorded once, never hand-patched, under this leaf's grant. They run one after the other because the review reads the writer recording's bodies.
- The writer and the checker share one rule. The quickref Writing brief states the rule the shared check enforces, and the review lane states the meaning rule it judges. Tests keep independent expected results.
- Criterion 7 is the model-judged check. It tests one known-acceptable fact sentence and one known-unacceptable planted overstatement and states what stays unproven.
- Chain spine: `bun test .claude/hooks/tests/client-voice-spine.test.ts`. This leaf owns the Prep (real), Writer (recorded), Assembly + verify (real) and Review (recorded) stages. Prep also runs real in `prepare-briefs-live-plan.test.ts` over the research leaf's fixture-network facts stage. An obsolete stand-in found for these stages, such as a hand-written brief field that the real prep now emits, is deleted.
- No new machinery. Both recorders and the spine test already exist. The planted overstatement uses the existing `review-plants.ts` pattern.
- Hand-written negative inputs (a wrong-page id, a missing passage, an unsupplied publisher, a linked fact source) stay in the owning code's own tests.

## Leaf architecture

Owned surfaces:

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` `briefJson` reads `00-network/topic-facts.json` and emits `topic_facts` (the page's full records) for topic pages, and nothing for other pages. It adds publishers to the page proper-noun allowlist inputs.
- `.claude/skills/write-satellite-content/data/page-brief.schema.json` gets `topic_facts`. `data/page-evidence.schema.json` gets `topic_bindings` of `{fact_id, passage}`, with additionalProperties false. `claim_bindings` is unchanged.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`:
  - gains one exported topic-binding check, called from `assemble-page.ts` and `verify-network.ts` `checkPage`;
  - `buildPageProperNounAllowlist` takes the supplied publishers;
  - `assertPageLinks` is unchanged.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`: `checkPage` passes publishers and runs the shared check. `repairBrief` reloads `topic_facts` on its copy branch and its reconstruction branch.
- The quickref Writing brief (`kit/quickref.md`) states the fact rule once.
- `.claude/skills/write-satellite-batch/SKILL.md` Work tells writer and repair units to emit and update `topic_bindings` beside `claim_bindings`, and to judge each changed fact passage against its excerpt. It refers to the quickref rule and does not copy it (A,B).
- `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` and the lane mapping in `write-review-copy` Step 4 map `topic_facts` and `topic_bindings`, judge each factual assertion against its excerpt, and update the bindings with edits.
- `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/seed/artifact/00-network/` gets `topic-facts.json` and `captures/`, the tree `record-satellite-write-stage.ts` `placeSeed` copies, with bindings matching the copied seed's config, pages and citations (A,B). It is built by `topic-facts.ts` from a real `https://www.cdc.gov/falls/` capture, with hand-picked excerpts as fixture input. NIA supplies none because it returns a bot-check page. The `satellite-write/recording` and `review/satellite` recordings are re-recorded with revision, date and command.

States and preconditions this changes:

- Brief shape. Consumers: `write-satellite-batch` and the writer slot read the brief, `assemble-page.ts` reads it for checks, and `verify-network.ts` `repairBrief` rebuilds it. Decision: every consumer that builds or copies a brief carries `topic_facts`. Open for the plan: whether any other brief builder exists beyond `briefJson` and `repairBrief`.
- Evidence shape. Consumers: `assemble-page.ts`, `verify-network.ts` `checkPage`, `capture-review.ts` (`satelliteFinalBodyHash` and lane mapping) and `write-review-copy` `check-review-edit`. Open for the plan: whether `check-review-edit` validates evidence fields and needs `topic_bindings` added.
- Proper-noun allowlist. It is constructed at prep, `assemble-page.ts` and `verify-network.ts` `checkPage`. Decision: all three take the publishers from the page's `topic_facts`.
- Repairs after content review (criterion 8). Decision: the repair worker (`write-satellite-batch` repair units from `verify-network.ts` `repairBrief`) judges changed fact passages against their excerpts under the quickref rule and updates bindings, then the shared check runs at assembly. No review rerun is added (A,B).
- `predeploy-dilutor-swap.ts` is unaffected because facts never bind to dilutor URLs. It is reusable as is, since its precondition (dilutor links only) is unchanged.

Exclusions: capture, freeze, check, the uncovered halt, the fixture-network facts stage and the pilot-trials snapshot belong to `topic-facts-research`. Provider facts and `claim_bindings` for review pages are unchanged. There is no topic-number guard. Re-preparing the `cvva-pbn-2026-q4` pages is a consumer operation.
