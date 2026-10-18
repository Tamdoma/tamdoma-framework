# Design: cadence-capture

## Binding decisions, verbatim

### Ideation
Verbatim from [ideation](../../../../chart/satellite-current/forks/ideation.md) `## Taken`:

2026-10-18, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/satellite-current/slots/forks-merged.md) and [B rebuttal](../../../../chart/satellite-current/slots/forks-rebuttal-B.md).

1. Producer: the admin cadence entry dispatches the existing `write-satellite-publish-cadence` model skill (Sonnet 5.5 high), changing admin's tool allowance and its Skill prohibition. The skill saves a structured proposal. The engine validates and commits it. A missing production proposal fails. Canned output stays for tests only. No stub (A,B).
2. The proposal carries per-idea topical fit and authority rationale, replacing the approved-pool envelopes, and its audit records citation source and judgment provenance, not invented curation dates (B R2).
3. Update fit: the same producer judges dilutor fit for appended pages and swaps, and network-plan's append and swap paths consume it. Existing allocations stay. The current-body dilutor choice stays. This absorbs the satellite-plan-fit off-route referral (A,B).
4. Boundary: the engine derives domains from URLs, checks candidate membership, site and page identity and recency, and binds the proposal to its inputs. A declared `model_used` is not evidence (B F5, R3).
5. Recency keeps the "last suggested" meaning. Committed live-site proposals derive it from ledger update cycles (`opened_at`, slugs, `replace_url`). Handed-off sites record their suggestion identities and time in the existing ledger `drip_history` entry. Dry runs and runs without `--apply` never advance recency. No per-site history file (B R3, A).
6. Proof machinery: no bounded local capture runs the admin entry through proposal, append and swap without canned ideas. A prerequisite leaf adds it (B P3).
7. Rejected: a labelled stub (does not resolve #188), ideation inside admin (a second copy of the cadence writing rules), a per-site history file (A,B).

### Other satellite-current decisions
Excluded: owned by the sibling leaves cadence-inputs, cadence-ideation.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Launch: the admin entry is a real Opus 5.5 medium session (`.claude/skills/admin-satellite-publish-cadence/SKILL.md:11`), and the cadence model skill runs at Sonnet 5.5 high. Both start through `launchSkillSession` with `--dangerously-skip-permissions` (`.claude/workflow/scripts/lib/session-trace.ts:161`). The Opus 5.5 medium and Sonnet 5.5 high launches are recorded in `proofs`.
- No outside account, purchase, DNS or deploy. The consumer is disposable.
- Real good case: the new capture at this leaf's head. Synthetic, labelled: the live-equivalent step (no real deploy), the planted canned-ideas file and alias.
- Limit: no real purchase, DNS or deployment, so the capture does not prove live serving.

## Leaf architecture
Owned surfaces: `.claude/workflow/scripts/run-satellite-update-replay.ts` or a sibling script beside it, as the plan picks, the snapshot restore and live-equivalent step, reusing `restoreSnapshot` from `.claude/workflow/scripts/run-satellite-live-replay.ts`, `.claude/workflow/scripts/lib/phase-capture.ts:295` and `session-trace.ts:248`, and their tests.

Literal interfaces: `launchSkillSession`, `createReplayConsumer`, `restoreSnapshot`, the deployed snapshot (`.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts:22`), the existing update stages.

States and their consumers: recorded capture artifacts. Consumer: cadence-ideation.

Exclusions: product changes, removing canned ideas from existing replay modes, a new scheduler.

Dependencies: none.

Open for the plan: the declared stop boundary's name, and whether it extends the update replay or sits beside it.
