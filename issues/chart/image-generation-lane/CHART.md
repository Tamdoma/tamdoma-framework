# Chart: image-generation-lane

## Destination

An operator at the satellite photo gate can approve, for one run, an agent-written plan of selected pages; the framework then generates page-specific photos with GPT Image 2.5 Flare through the OpenAI Images API into the drop folders, records provenance per attempt, and feeds them through the existing placement lane, gate validation and rendered review. Ordinary `done`/`skip`/`keep` runs make no generation call. Delivers the remaining part of Tamdoma/tamdoma-framework#576 (the relevance check landed as photo-relevance-review).

Route: lifecycle

## Forks taken

- [Signposts](forks/signposts.md): 2026-11-08 session signposts with the 2026-11-09 correction, verbatim copy (original in ended-child-launches).
- [producer-shape](forks/producer-shape.md): Images API Bun CLI with gpt-image-2.5-flare-2026-09-08, per-run approved plan of selected pages inside the gate dispatch, agent-authored page subjects plus per-site direction and one fixed constraint block, resume by plan identity plus output hash; no conversion, retained entries kept, no live review criterion (A's pick 1a 2a 3a 4a, B8 applied).

## Open forks

none

## Fog

## Off route

- `codex exec` (ChatGPT login, gpt-image-2) route, official Go `openai` CLI, Batch API, stock retrieval, perceptual similarity scoring: not selected (producer-shape).
- Generation of inline and section-background photos as a default, and of named-place or landmark pages: not in this lane (producer-shape, B8).
- Computed dollar cost in provenance: usage tokens only (producer-shape, B7 dissent).
- 100-300 image throughput and the reviewer's catch rate on generated photos: not proven by charting; first consumer run.

## Pending steps

none

## Mode record

- mode 2026-11-09T09:03:32Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/bce7cb5d-3813-4e3a-9f53-83de348f8f34.jsonl: on full autopilot (signposts: A, the 2026-11-08 door session's record at issues/chart/ended-child-launches/forks/signposts.md, corrected 2026-11-09 by the operator's test approval); handed: #564 (pool-slug-repeat, next), #579 (parity-settle-wait), #576 (image-generation-lane); consultants B codex gpt-6.1-sol high t10b fw-slot-b (door-created; restart on chart entry); instructions operator door pane t3k 2026-11-08T12:22Z, verbatim: "w-framework herdr tab is the watcher so nudge it when you're done." Scope: when the autopilot pass ends, A sends one nudge to the watcher terminal t6
- mode 2026-11-09T09:17:20Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/bce7cb5d-3813-4e3a-9f53-83de348f8f34.jsonl: handover 2026-11-09T09:17:20Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/parity-settle-wait/door-reset.log: handed parity-settle-wait (#579; next), image-generation-lane (#576); pool-slug-repeat handed off 2026-11-09 (1 leaf: network-distinct-slugs #564); consultants B codex gpt-6.1-sol high t10s fw-slot-b (door-created; restart on chart entry); signposts issues/chart/ended-child-launches/forks/signposts.md (with the 2026-11-09 correction); instructions operator door pane t3k 2026-11-08T12:22Z, verbatim: "w-framework herdr tab is the watcher so nudge it when you're done." Scope: when the autopilot pass ends (every handed chart handed off, closed or waiting), A sends one nudge to the watcher terminal t6 naming the handed-off leaves and the waits; operator door pane t3k 2026-11-09, verbatim: "o2 - I approve all the tests immediately. Use slot b as a consultant." Scope: standing grant approval for this session's charting proofs (recorded per leaf grant with bounds) and slot B as consultant
- mode 2026-11-09T09:36:13Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/7fe29346-11d4-4350-9ece-79ad3d13e605.jsonl: handover 2026-11-09T09:36:13Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/image-generation-lane/door-reset.log: handed image-generation-lane (#576; next); pool-slug-repeat handed off 2026-11-09 (1 leaf: network-distinct-slugs #564); parity-settle-wait handed off 2026-11-09 (1 leaf: variant-parity-settle/scenario-settle-read #579); consultants B codex gpt-6.1-sol high t10v fw-slot-b (door-created; restart on chart entry); signposts issues/chart/ended-child-launches/forks/signposts.md (with the 2026-11-09 correction); instructions operator door pane t3k 2026-11-08T12:22Z, verbatim: "w-framework herdr tab is the watcher so nudge it when you're done." Scope: when the autopilot pass ends (every handed chart handed off, closed or waiting), A sends one nudge to the watcher terminal t6 naming the handed-off leaves and the waits; operator door pane t3k 2026-11-09, verbatim: "o2 - I approve all the tests immediately. Use slot b as a consultant." Scope: standing grant approval for this session's charting proofs (recorded per leaf grant with bounds) and slot B as consultant
- mode 2026-11-09T09:36:41Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/606770df-f6bf-4cdc-aada-cb429a537cfb.jsonl: continue autopilot (handover 2026-11-09T09:36:13Z)

## Autopilot

- breach: none
- switch-on: INTAKE.md "Source: operator door pane t3k 2026-11-09"
- consultant: B codex gpt-6.1-sol high (door-created, t10b, restarted as t10s in pool-slug-repeat)
- signposts: A — original at issues/chart/ended-child-launches/forks/signposts.md
- route: lifecycle
- consultant: B restarted as t115 on entry here 2026-11-09; map, rebuttal and final check collected, no drop
- wait: need N1 `OPENAI_API_KEY` in `/home/ivan/Work/personal/MDConsultingNY/Younger You Aesthetics/.env` (only `.env.example` exists; `.env` is gitignored), on an OpenAI API org with GPT Image 2.5 access — next: the operator's next message in door t3k resumes; A runs the presence check, records the leaf grant under the standing approval, runs P1 (free model read) and P2 (2 jobs, at most 4 generation attempts), drafts leaf photo-generate, B reviews, handoff
- main step: none
- friction: none
- recorded only: watcher t6 nudged 2026-11-09T09:53Z naming both handed-off leaves and this wait; flaky tests listed by `akrogon flaky` 2026-11-09 (verify font gate, capture-verify, recapture, join prep, root-state-guard; none in the handed list)
- mode 2026-11-13T12:14:55Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/84839503-9bed-4043-a402-caa8d4454841.jsonl: continue attended (operator 2026-11-13, verbatim "c2 - all recommended | c3 1a | c4 1a 2a 3a - loosen the themes, don't make it too strict | I created the API key"); signposts issues/chart/form-delivery/forks/signposts.md
- need N1 supplied 2026-11-13 ("I created the API key"); presence check `[]`; P1, P2, P3 run (forks/producer-shape.md Charting proofs; all 4 approved generation requests used)
- consultant: B t1pg, C t1ph, D t1pj restarted on entry 2026-11-13 (door-created; codex gpt-6.1-sol high, pi meta/muse-wonder-full-1.0 high, claude claude-fable-5-2 medium); leaf review collected from all three, no drop; corrections D1 to D10 in the draft design
- recorded only: destination check 2026-11-13 (`akrogon pull` 11 open issues): new seed #623 (renderer inline menu script) does not match this chart; `akrogon preflight` exit 0 at origin/main 1e99728e3e
- recorded only: handoff 2026-11-13 after operator "approve lifecycle"; presence check `[]`, `akrogon preflight` exit 0 at 1e99728e3e, `akrogon status` lists image-generation/photo-generate plan.synthesis; watcher t6 nudged 2026-11-13

Handed off 2026-11-13
