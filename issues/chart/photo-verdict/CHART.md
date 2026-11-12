# Chart: photo-verdict

## Destination

A satellite photo whose judgment inputs are unchanged keeps its earlier rendered-review verdict, pass or fail, and the reviewer is not asked about it again: the inputs are the image bytes, the page address and kind, the photo's placement and section, the page's source text (and the home display record on the home page) and the photo rule. Any change to one of them gets a fresh verdict. A relevance failure is recorded once, in its verdict, and a photo stop names every failing photo of the round (#616). Destination repo: framework.

Opening map (shared with review-records): issues/chart/review-records/slots/map-merged.md. Split (A's pick under autopilot, round printed in A's terminal, 2026-11-12): one issue `photo-verdict`, one leaf `photo-verdict-carry`; the halt list (Q3) reads the verdict-only relevance record (Q2), so it is not a separate outcome. Rejected: a separate halt-list leaf (it would be rewritten when relevance moves out of findings).

Route: lifecycle

## Forks taken

- [reuse key](forks/reuse-key.md): one `input_key` over bytes, url and kind, placement and section, page source (plus home display on `/`), rule text and version; prep snapshots carried verdicts, the writer keeps them, verify checks them; relevance failure lives only in the verdict; the photo stop lists every failing photo

## Open forks

none

## Fog

## Off route

- The rule's "provenance context" phrase, which no record carries (B, D asked; no change recommended): a model-facing rule edit, recorded only.
- The home-page clause read two ways in 7 of the 10 flips ("not presented as a clinic" vs "not a spa or business setting"): reuse stops re-asking but does not settle the wording; a rule-text change is model-facing for writer and judge and re-judges every photo; recorded only.
- `PAGE_CONTENT_REPAIR_REQUIRED` naming only the first page (C): same round cost class, not in this chart's outcome; recorded only.

## Pending steps

none

## Mode record

- mode 2026-11-12T10:27:09Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/79cf386a-b1cd-4f04-ab64-ea8db09fa08c.jsonl: on full autopilot (operator words in INTAKE.md, Source: operator 2026-11-12; A answers the signposts and every fork; approvals stay the operator's); handed form-delivery, pinned-toolchain, review-records, domain-lane, dispatch-contract, deploy-lane, link-final-url, review-capture, redirect-continuity, ecommerce-keywords, client-offboarding; consultants B codex gpt-6.1-sol high, C pi meta/muse-wonder-full-1.0 high (effort A's choice, the operator named none), D claude claude-fable-5-2 medium, all door-created
- mode 2026-11-12T11:34:25Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e855482a-bfb9-4ba8-9b83-3171fc7b2f17.jsonl: continue autopilot (handover 2026-11-12T11:33:35Z)
- mode 2026-11-12T12:18:07Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/e855482a-bfb9-4ba8-9b83-3171fc7b2f17.jsonl: handover 2026-11-12T12:18:07Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-verdict/door-reset.log: handed form-delivery (waiting: N3, N4), photo-verdict, domain-lane, dispatch-contract, deploy-lane, link-final-url, review-capture, redirect-continuity, ecommerce-keywords, client-offboarding; next photo-verdict; consultants B t1dn, C t1dp, D t1dq; signposts issues/chart/form-delivery/forks/signposts.md; instructions: (operator 2026-11-12, mid-turn, whole session) "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."; (operator 2026-11-12, session start, every handed chart) "When you're done with each individual issue/epic, chart it and nudge the w-framework tab agent pane to start the process." (w-framework pane is hc t6); (operator 2026-11-12, by denying a Bash call, whole session) do not read .env files or Formspark tokens
- mode 2026-11-12T12:18:41Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/b044355e-7871-47d1-9479-dfdbda6b5292.jsonl: continue autopilot (handover 2026-11-12T12:18:07Z)
- mode 2026-11-12T12:48:27Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/b044355e-7871-47d1-9479-dfdbda6b5292.jsonl: handover 2026-11-12T12:48:27Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/domain-lane/door-reset.log: handed form-delivery (waiting: N3, N4), photo-verdict (waiting: N1, N4), domain-lane, dispatch-contract, deploy-lane, link-final-url, review-capture, redirect-continuity, ecommerce-keywords, client-offboarding; next domain-lane; consultants B t1f0, C t1f1, D t1f2; signposts issues/chart/form-delivery/forks/signposts.md; instructions: (operator 2026-11-12, mid-turn, whole session) "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."; (operator 2026-11-12, session start, every handed chart) "When you're done with each individual issue/epic, chart it and nudge the w-framework tab agent pane to start the process." (w-framework pane is hc t6); (operator 2026-11-12, by denying a Bash call, whole session) do not read .env files or Formspark tokens
- mode 2026-11-12T16:07:40Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/1eef7b68-aa92-4d2a-a7a0-c5f5580c6312.jsonl: handover 2026-11-12T16:07:40Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/log-path-rule/door-reset.log: handed form-delivery (waiting: N3, N4), photo-verdict (waiting: N1, N4), domain-lane (waiting: N2, N4, N6), log-path-rule, deploy-lane, link-final-url, review-capture, redirect-continuity, ecommerce-keywords, client-offboarding; next log-path-rule; consultants B t1fz, C t1g0, D t1g1; signposts issues/chart/form-delivery/forks/signposts.md; instructions: (operator 2026-11-12, mid-turn, whole session) "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."; (operator 2026-11-12, session start, every handed chart) "When you're done with each individual issue/epic, chart it and nudge the w-framework tab agent pane to start the process." (w-framework pane is hc t6); (operator 2026-11-12, by denying a Bash call, whole session) do not read .env files or Formspark tokens
- mode 2026-11-12T16:29:54Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/592625dd-64c0-46d0-99a9-84e9ad0328f1.jsonl: handover 2026-11-12T16:29:54Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/deploy-lane/door-reset.log: handed form-delivery (waiting: N3, N4), photo-verdict (waiting: N1, N4), domain-lane (waiting: N2, N4, N6), log-path-rule (waiting: N4), deploy-lane, link-final-url, review-capture, redirect-continuity, ecommerce-keywords, client-offboarding; next deploy-lane; consultants B t1g6, C t1g7, D t1g8; signposts issues/chart/form-delivery/forks/signposts.md; instructions: (operator 2026-11-12, mid-turn, whole session) "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."; (operator 2026-11-12, session start, every handed chart) "When you're done with each individual issue/epic, chart it and nudge the w-framework tab agent pane to start the process." (w-framework pane is hc t6); (operator 2026-11-12, by denying a Bash call, whole session) do not read .env files or Formspark tokens

## Autopilot

- switch-on: INTAKE.md of review-records, Source: operator 2026-11-12
- signposts: A — original in issues/chart/form-delivery/forks/signposts.md
- route: lifecycle
- split: created by A at the review-records opening map, 2026-11-12, from expressly handed intake (autopilot.md: splitting handed intake at the map is A's); takes review-records' place in the session order, right after it
- consultant: B t1f0 codex gpt-6.1-sol high, C t1f1 pi meta/muse-wonder-full-1.0 high, D t1f2 claude claude-fable-5-2 medium, restarted for this chart 2026-11-12; none lost
- wait: N4 pending (photo-verdict item: an unchanged photo under unchanged judgment inputs keeps its earlier verdict; the fix also moves relevance failures out of findings and changes the photo stop's list, same blocking condition); N1 pending (one paid `test-rendered-satellite-batch` review unit through `run-unit-outcome-proof.ts --kind rendered-review --case <new case>`, at most 1 invocation reaching a paid session, model pin claude-opus-5-5 medium per the runner; the whole fix needs it, there is no cut path) — next: on N1 approval run the charting observation of that launch under the leaf grant, then leaf drafts, leaf review exchange and handoff review
- friction: the final-shape check took four rounds; each round found a real defect rooted in one `photo` finding kind meaning two things, which shape 3 removed
