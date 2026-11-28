# Chart: one-mini-blueprint-skill

## Destination

The framework ships one mini-blueprint skill: typing `/admin-mini-blueprint <request>` plans the walk in that skill and the approved plan walks per the runbook; `admin-design-mini-blueprint` and every live reference to it are gone, and a consumer update removes the old folder.

Route: lifecycle

## Forks taken

- [Seed decision #937](forks/seed-937.md): taken at import, seed decision
- [Signposts](forks/signposts.md): original, A's picks
- [How the planner folds into admin-mini-blueprint](forks/fold-shape.md): A's pick

## Open forks

## Fog

## Off route

- Resuming a walk started before the update, and moving old planner logs under `.spec/**/logs/**/admin-design-mini-blueprint/`: signpost 5a, consumer history only.
- Rewriting recorded `*.jsonl` transcripts that name the old skill: signpost 4a; no test reads a skill listing from them (B map, `rg skill_listing` 0 hits outside jsonl).
- Consumer-only `admin-mini-blueprint/kit/quickref.md` in Tamdoma/yale-pest-control: the release ships no file at that path (fold-shape Q2), so nothing clashes; the consumer removes its own leftover.
- An interactive probe of the parent continuing on its own after a typed fork: the design does not depend on it (fold-shape named limit).

## Pending steps

none

## Mode record

- mode 2026-11-27T15:09:04Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/419ec034-5062-439e-8f17-7aba70813e5b.jsonl: on full autopilot; handed one-mini-blueprint-skill (Tamdoma/tamdoma-framework#937); consultants B agy/gemini-4-neon-high/high, C codex/gpt-6.2-sol/high (door-created)

## Autopilot

- switch-on: INTAKE.md `## Source: operator 2026-11-27 /chart-issues`
- route: lifecycle. The operator asked "Manual route" (the direct route); under Full autopilot the direct route is not offered (SKILL.md `## Direct route`), so the chart takes the lifecycle route. A's reading: the operator's "will also be your reviewer" for C is met by the leaf's review seat b, configured as codex gpt-6.2-sol high.
- signposts: A — original in this chart, forks/signposts.md
- seed decisions taken at import: #937
- consultant: B t47j (agy gemini-4-neon-high high), C t47k (codex gpt-6.2-sol high), door-created; no drops
- recorded only: 15 `akrogon flaky` entries, all outside the handed list; no failed leaves
- fork fold-shape: A's pick (Q1 a, Q2 fold, Q3 rename, Q4 delete) after rebuttals and the final-shape check; corrections C2 (B), C6 (C); probes P1 free, P2 and P3 paid under the standing grant, $0.0023 for P2
- leaf writing: B and C reviewed the drafts (slots/leaf-review-{B,C}.md); all ten findings taken and tagged in the leaf, C6 corrected in forks/fold-shape.md `## Taken`; no held disagreement
- handoff review, answered by A: tree issues/open/one-mini-blueprint-skill/fold-mini-blueprint-planner, repo framework, route lifecycle (direct refused under autopilot), grants none, paid launches in the leaf none, seats from machine config (a pi devin/swe-2-1-max high, b codex gpt-6.2-sol high), no `slots:` block; live-run line: none; pre-existing key parts: criterion 2 rests on contracts-verify `EFFORT_ORACLE`, criterion 3 on the write-path judges (proof P1), criterion 4 on `completeDispatchResult` (slot B probe, slots/leaf-review-B.md), consumer retirement on `planUpdate` (proof P4); approved
- destination check 2026-11-27: `akrogon pull` 70 seeds; 810, 848 and 936 name mini-blueprint walks with other outcomes, not imported. Finding: #810 cites `admin-design-mini-blueprint/SKILL.md:133`, text this leaf moves into `admin-mini-blueprint/SKILL.md`

Handed off 2026-11-27
