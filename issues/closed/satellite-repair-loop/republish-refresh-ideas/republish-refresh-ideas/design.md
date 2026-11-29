# Design: republish-refresh-ideas

## Binding decisions, verbatim

### Operator refresh ideas (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-repair-loop/forks/operator-refresh.md, `## Taken` and chosen option)

- 1a (recommended) republish.ts takes repeatable refresh slugs, each with an operator angle, and appends `refresh` ideas to the entry it opens or already holds open; source_body_sha256 comes from the same body hash prepare-briefs checks. A runbook Rework row names the route: optional recorded-network citations and topic-facts refresh (existing steps), republish with refresh, then plain entry (no `--at`), the route cadence cycles already use.

A's pick under full autopilot, not operator words: 1a. Reason: signposts 1a and the operator's words: one option on an existing command, no new skill, no blueprint change. Rejected 1b: a second entry route for a walk that works. Rejected 1c: duplicates republish's checks. Standing dissent: none on 1a; C preferred adding content-prep (map-C.md Fork 6).

Pitfalls the option removes (from the fork's findings): the idea hash uses pageBodySha256 (a raw-file hash would be rejected as stale); an unknown slug or blank angle halts before any ledger write; a repeated run with the same slug and an existing pending refresh for it in the same entry halts instead of duplicating.

### Signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-repair-loop/forks/signposts.md, `## Taken`, items that apply)

- 1a; 3a (#923 is charted because it shows a repeated manual one-off script).
- Exclusion: new researched facts belong to the sibling chart satellite-sourced-names (#922 #925), which owns topic-facts and content-weaver-contract writes; this leaf only reads `pageBodySha256`.

/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation: mechanical CLI and ledger behavior, tested at the CLI function boundary in the existing republish tests plus one check through the real prepare-briefs idea check. No live run, no model.

## Leaf architecture

- Owned: `.claude/skills/admin-satellite-republish/scripts/republish.ts` (argument parsing, idea building, `republishSite` writing ideas on open, add and append placements), `.claude/hooks/tests/republish.test.ts`, `.claude/workspaces/seo/satellite-network/runbook.md` (Rework table and the Commands row that says republish writes no ideas) (C), `.claude/skills/admin-satellite-republish/SKILL.md` (every line stating "no ideas") (C).
- Reused: `deployedEntryPlacement`, `appendCycleIdeas` and `openUpdateCycle`/`addOpenCycleSite` (update-cycle.ts), `pageBodySha256` (write-satellite-content/scripts/content-weaver-contract.ts).
- Today the `append` placement returns `already_open` with no write; with refresh pairs it appends ideas to that entry. The body hash is `pageBodySha256(<site_root>/04-content/pages/<slug>.md)`, the same call `prepare-briefs.ts` makes (`pageHash`, checked 2026-11-28); a slug with no such page or absent from `04-content/weave-manifest.json` halts, matching prepare-briefs' `SOURCE_MISSING` test (`!pageExists || !manifest.has(slug)`) (C). Open for the plan: the idea_id rule and the `rationale` value.
- Exclusions: `satellite-network-v2.md` entry_phases (rejected 1b); topic-facts and citation sourcing (satellite-sourced-names).
