# Intake: audit-prose-and-log

## Scope
Owns #88 and #90. #90 items 1 and 3 need no work (see findings). Two parallel leaves: prose-variance, comparison-log.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#88
- GitHub: Tamdoma/tamdoma-framework#90
- Operator: 2026-09-28 "go seeds, make sure that the fixes aren't already in, and consolidate them properly."

## Source: Tamdoma/tamdoma-framework#88
# checkLlmTic sentence-length variance merges nav and footer text into one run-on sentence, halting sites with ordinary footers

Source: Tamdoma/tamdoma-framework#88
URL: https://github.com/Tamdoma/tamdoma-framework/issues/88

Unverified intake.

## Observation
`checkLlmTic` in `test-audit-satellite-network/scripts/audit-core.ts` computes `sentence_length_variance` by stripping all tags from every page and splitting the whole text on `[.!?]`. Text in separate elements with no terminal punctuation (nav lists, footer link lists, headings, buttons, copyright lines) is concatenated into one "sentence". On one site the footer link list, a footer sentence and the copyright line formed a 165–187-word sentence on each of 20 pages, giving variance 1.11 (band 0.35–0.85) and halting `LLM_TIC_DETECTED`, although the body prose was fine. Two other sites measured 1.15 and 0.93 for the same reason.

Splitting at block boundaries alone is not enough: one-word nav labels then count as sentences and pushed three other sites above 0.85. What worked locally: split at block-level element boundaries and count only segments closed by `.`, `!` or `?`. All 10 sites then measured 0.46–0.60 with the thresholds unchanged. The fixture pages in `test/run-fixtures.ts` needed a second sentence, since they had passed only because link text merged into the sentence.

## Location
`test-audit-satellite-network`, `scripts/audit-core.ts` `checkLlmTic`; satellite-network phase `per-site-audit`.

## Reproduction
Audit any satellite site whose footer or header holds a list of links without punctuation. 3 of 10 sites in one network.

## Expected behavior
The variance measures prose sentences, not site chrome.

## Urgency
Halts the per-site audit on sites with ordinary footers. Workaround: local patch.

## Source: Tamdoma/tamdoma-framework#90
# test-audit-satellite-network: post-audit overwrites the execution log, network-mode halts write no log, and network mode demands an unused site_root

Source: Tamdoma/tamdoma-framework#90
URL: https://github.com/Tamdoma/tamdoma-framework/issues/90

Unverified intake.

## Observation
Three bookkeeping defects in `test-audit-satellite-network`:

1. **Per-site log overwritten.** The post-audit step writes the handoff `log_path` with only `{"mode": "per-site", "status": "post-audit-ok"}`, replacing the execution log. Observed on every site.
2. **No log on a network-mode halt.** A `network-comparison` run that halts (here `QA_BODY_LINK_PLAN_VIOLATION`) crashes without writing its log; the fork had to write it by hand from stderr.
3. **Network mode requires `site_root`.** The pretool handoff validator rejects a `mode: network-comparison` handoff without `inputs.site_root` ("Missing required input: site_root"), although network mode uses `payload_paths` and never reads `site_root`.

## Location
`test-audit-satellite-network` post-audit and network-comparison paths; handoff validation in `.claude/hooks/pretool/pretool-skill.ts` for this skill.

## Reproduction
1. Run any per-site audit and read its log afterwards.
2. Run a network comparison where one local_qa site's link plan breaks a placement rule.
3. Dispatch a network-comparison handoff without `site_root`.

## Expected behavior
The log keeps the execution record, a halted run still writes its log, and network mode does not require a per-site input.

## Urgency
Low; audit records are lost. Workaround: set `site_root` to the network root and read `deploy-readiness.json` instead of the log.

## Source: operator 2026-09-28
Round 1: "1a | 2a | 3a | 4 - When did this happen? Explain to me the issue that triggered this. I need to know and figure out why there would be a website that has no index at all. I'm asking because we have the landing pages workspace in the framework, which is built exclusively for landing pages. | 5a | 6 - But do we have any committing mechanism? How does it work? We need to commit fast and often. If you have something better, lease tell me and consult with B and C if needed. | 7a"

Round 2: "1a | 2a | 3a | 4a |"

## Agent findings
- #88: `audit-core.ts:840-846` strips the whole page and splits on `[.!?]`. v2 pages carry nav and footer link lists (`render-page.ts:107-112,168-184`). The reporter's local fix (split at block boundaries, count only segments closed by . ! ?) measured 0.46-0.60 on all 10 sites with thresholds unchanged (A, B, C).
- #90 item 1: `postAudit` (`audit-core.ts:1113-1115`) overwrites the log, but v2 never calls it (`render-sites.ts` has no post-audit call). Retires with v1 (C, A).
- #90 item 2: `runNetworkComparison` writes its log only on success (`audit-core.ts:643`). Early halts at `:603-613` leave none (A, B, C).
- #90 item 3: fixed. `preflight.md:12-19` and `audit-core.ts:344-353` require `site_root` only in per-site mode (B).
