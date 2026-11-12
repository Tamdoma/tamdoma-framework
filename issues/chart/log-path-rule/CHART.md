# Chart: log-path-rule

## Destination

A handoff drafted by the resolver carries a canonical `outputs.log_path` built once from the registry (category from the skill's registry entry, the skill's own folder, workspace layout from the active workspace, `<UTC date>-<normalized handoff id>.md`), and dispatch refuses a `.spec/` `.md` log path that the worker's log Write would refuse, before the worker runs, naming the expected path (#594). One standalone issue, one leaf. Destination repo: framework.

Opening map (shared with dispatch-contract): issues/chart/dispatch-contract/slots/map-merged.md. Split by A at that map, 2026-11-12, split round 1a.

Route: lifecycle

## Forks taken

- [log-path-owner](forks/log-path-owner.md): builder in skill-registry.ts, resolver fills, dispatch runs `validateSpecPath` on `.spec/` `.md` log paths (needs N4), other skills' folders accepted, one leaf (A, autopilot)

## Open forks

none

## Fog

## Off route

- Skill docs naming alias log folders (`logs/design/mockup/`, `logs/testing/technical-seo/`, about 10 files): they pass the spec judge and fail nothing (log-path-owner Findings).
- `phase-actor.ts` category array and the copied map in `unit-execution-lanes.test.ts`: skill discovery and a test copy, no log-path failure.
- Running `decideSkillOutputPath` or a folder-equals-skill rule at dispatch: a new block on paths the write allows; no reported harm (log-path-owner Q1, Q3).
- Moving proof and replay scripts' own log paths to the builder: the dispatch judge covers them; not the reported outcome.
- The declared-output window lifting `decideSkillOutputPath` for log paths (D, QD1): a separate question, not raised by a report.

## Pending steps

none

## Mode record

- mode 2026-11-12T10:27:09Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/79cf386a-b1cd-4f04-ab64-ea8db09fa08c.jsonl: on full autopilot (operator words in INTAKE.md, Source: operator 2026-11-12; A answers the signposts and every fork; approvals stay the operator's); handed form-delivery, pinned-toolchain, review-records, domain-lane, dispatch-contract, deploy-lane, link-final-url, review-capture, redirect-continuity, ecommerce-keywords, client-offboarding; consultants B codex gpt-6.1-sol high, C pi meta/muse-wonder-full-1.0 high (effort A's choice, the operator named none), D claude claude-fable-5-2 medium, all door-created
- mode 2026-11-12T16:07:40Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/1eef7b68-aa92-4d2a-a7a0-c5f5580c6312.jsonl: handover 2026-11-12T16:07:40Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/log-path-rule/door-reset.log: handed form-delivery (waiting: N3, N4), photo-verdict (waiting: N1, N4), domain-lane (waiting: N2, N4, N6), log-path-rule, deploy-lane, link-final-url, review-capture, redirect-continuity, ecommerce-keywords, client-offboarding; next log-path-rule; consultants B t1fz, C t1g0, D t1g1; signposts issues/chart/form-delivery/forks/signposts.md; instructions: (operator 2026-11-12, mid-turn, whole session) "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."; (operator 2026-11-12, session start, every handed chart) "When you're done with each individual issue/epic, chart it and nudge the w-framework tab agent pane to start the process." (w-framework pane is hc t6); (operator 2026-11-12, by denying a Bash call, whole session) do not read .env files or Formspark tokens
- mode 2026-11-12T16:08:33Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/592625dd-64c0-46d0-99a9-84e9ad0328f1.jsonl: continue autopilot (handover 2026-11-12T16:07:40Z)
- mode 2026-11-12T16:29:54Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/592625dd-64c0-46d0-99a9-84e9ad0328f1.jsonl: handover 2026-11-12T16:29:54Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/deploy-lane/door-reset.log: handed form-delivery (waiting: N3, N4), photo-verdict (waiting: N1, N4), domain-lane (waiting: N2, N4, N6), log-path-rule (waiting: N4), deploy-lane, link-final-url, review-capture, redirect-continuity, ecommerce-keywords, client-offboarding; next deploy-lane; consultants B t1g6, C t1g7, D t1g8; signposts issues/chart/form-delivery/forks/signposts.md; instructions: (operator 2026-11-12, mid-turn, whole session) "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."; (operator 2026-11-12, session start, every handed chart) "When you're done with each individual issue/epic, chart it and nudge the w-framework tab agent pane to start the process." (w-framework pane is hc t6); (operator 2026-11-12, by denying a Bash call, whole session) do not read .env files or Formspark tokens

## Autopilot

- switch-on: INTAKE.md of dispatch-contract, Source: operator 2026-11-12
- signposts: A — original in issues/chart/form-delivery/forks/signposts.md
- route: lifecycle
- split: created by A at the dispatch-contract opening map, 2026-11-12, from expressly handed intake (autopilot.md: splitting handed intake at the map is A's); takes the place right after dispatch-contract in the session order
- consultant: B t1g6 codex gpt-6.1-sol high, C t1g7 pi meta/muse-wonder-full-1.0 high, D t1g8 claude claude-fable-5-2 medium, door-created, restarted 2026-11-12T16:11Z on entry to this chart; none lost
- pick: log-path-owner 1a 2a 3a 4a 5a (A, autopilot; final shape checked by B, C, D; clarifications recorded in the fork's Taken); standing dissent C: two leaves, producer first
- wait: N4 pending (dispatch-contract item: the resolver fill; late item 2026-11-12: the dispatch run of `validateSpecPath` on `.spec/` `.md` log paths, notice /home/ivan/.config/herdr-app-sessions/infra/akrogon-notices/framework.notice.e8542add-da3c-4ff3-81d2-c485fa365f5d.json) — next: on the operator's N4 answer, cut criteria 3 and 4 if the late item is refused, run the destination check, preflight and handoff review, then transfer the final drafts by name from slots/leaf-drafts/log-path-owner/ to issues/open/log-path-owner/ (state last) and nudge the w-framework pane (hc t6)
- friction: the leaf-review final drafts are kept in the chart (slots/leaf-drafts/log-path-owner/, presence check gaps [] on 2026-11-12) rather than the session scratchpad, because the handoff waits on N4 past this session
