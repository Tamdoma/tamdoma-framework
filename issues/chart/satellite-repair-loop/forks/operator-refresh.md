# Operator refresh ideas (#923)

## Question

1. How does an operator ask for refresh rewrites of named live pages?
   - 1a (recommended) republish.ts takes repeatable refresh slugs, each with an operator angle, and appends `refresh` ideas to the entry it opens or already holds open; source_body_sha256 comes from the same body hash prepare-briefs checks. A runbook Rework row names the route: optional recorded-network citations and topic-facts refresh (existing steps), republish with refresh, then plain entry (no `--at`), the route cadence cycles already use.
   - 1b Same, plus `content-prep` added to the blueprint's entry_phases and entry at it.
   - 1c A new sibling skill.

### Carries

Signposts 3a (#923 charted: a repeated manual one-off script), 1a. Sibling chart satellite-sourced-names owns new researched facts (#922 #925) and the topic-facts and content-weaver-contract writes.

## Findings

Research: better-than-training · republish.ts:70-130 (idea-less entry, `already_open` early return), update-cycle.ts:6,216 (refresh kind, appendCycleIdeas), prepare-briefs.ts:449 (stale source hash rejects the idea), content-weaver-contract.ts pageBodySha256 (C), runbook.md:47,53,65-77 (rework routes, citations and topic-facts refresh order), admin-satellite-publish-cadence SKILL.md `## Parent entry` (plain entry lands on the first phase and walks through content-prep), satellite-network-v2.md:11, read 2026-11-28 · consumers and the walk exist; only the producer is missing · dropped the blueprint edit.

- 1a (A,B,C): reuses the placement check, appendCycleIdeas and the body hash prepare-briefs compares; appending into an open entry replaces the reporter's one-off script.
- 1b (C): B showed plain entry already reaches content-prep (map-rebuttal-B.md R6); a new entry phase adds an untested mid-walk entry.
- Pitfalls removed by the option: the idea hash uses pageBodySha256 (C pitfall 7, a raw-file hash would be rejected as stale); an unknown slug or blank angle halts before any ledger write; a repeated run with the same slug and an existing pending refresh for it in the same entry halts instead of duplicating (C).
- The angle alone adds no facts; the runbook row says so and points at the existing citations and topic-facts steps (B,C).
- Baseline: republish.test.ts 17 pass 0 fail at a1eaa34974, 2026-11-28.

## Taken

A's pick under full autopilot, not operator words: 1a.

- Reason: signposts 1a and the operator's words: one option on an existing command, no new skill, no blueprint change.
- Rejected 1b: a second entry route for a walk that works. Rejected 1c: duplicates republish's checks.
- Standing dissent: none on 1a; C preferred adding content-prep (map-C.md Fork 6).
