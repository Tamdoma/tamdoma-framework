# Design: cadence-ideation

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

### Drip inputs
Verbatim from [drip-inputs](../../../../chart/satellite-current/forks/drip-inputs.md) `## Taken`:

2026-10-18, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/satellite-current/slots/forks-merged.md) and [B rebuttal](../../../../chart/satellite-current/slots/forks-rebuttal-B.md).

1. Paths: the engine resolves config and ledger only through `network-paths.ts` by network id, matching init and the shared ledger readers (B R1, A). No `--network-config-path` or `--ledger-path`: a cadence-only override could commit to a ledger the next phase never reads. #214's flag request is superseded by this choice. Noncanonical consumer layouts need separate adoption evidence and are off route.
2. Domains derive from the ledger. Candidates come from the frozen research citations with their source fields. No provisioning step and no copied lists (A,B).
3. Bans: one policy list in the control config. `[]` is valid, a missing list still fails. Sibling exclusion derives from the ledger. Config changes respect the `config_hash` refusal (A,B).
4. Page inventory stays derived from sitemap and weave manifest. Missing expected published pages fail against the deployed snapshot. Valid empty work passes (B).
5. Schema and runbook drop the obsolete page-inventory fields and name the canonical files (B).
6. The approved-pool envelopes, their preflight rules and their uses at E:709 and E:919 are retired by cadence-ideation together with the producer that replaces them, never before (B R2).
7. Rejected: a provisioning step (second copies that go stale), explicit path flags (second authority), relabelling research `observed_at` as a curation date (B).

### Other satellite-current decisions
Excluded: owned by the sibling leaves cadence-inputs, cadence-capture.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Launch: the admin entry is a real Opus 5.5 medium session (`.claude/skills/admin-satellite-publish-cadence/SKILL.md:11`), and the cadence model skill runs at Sonnet 5.5 high. Both start through `launchSkillSession` with `--dangerously-skip-permissions` (`.claude/workflow/scripts/lib/session-trace.ts:161`). The Opus 5.5 medium and Sonnet 5.5 high launches are recorded in `proofs`.
- No outside account, purchase, DNS or deploy. The consumer is disposable.
- Real good case: the bounded capture from cadence-capture at this leaf's head.
- Criteria 1 and 2 are model-judged, so their suitable and off-topic citations are fixed before the run (standing design line 17).
- Synthetic, labelled: mismatched proposals, a recency repeat, a handed-off site.
- Replay: recordings join the existing satellite replay tests, re-recorded after this leaf's prompt changes.

## Leaf architecture
Owned surfaces: `.claude/skills/admin-satellite-publish-cadence/SKILL.md` (dispatch, tool allowance), `.claude/skills/write-satellite-publish-cadence/` (SKILL.md, subroutines, proposal schema, `data/drip-suggestions.schema.json`, `scripts/validate-schemas.ts`), `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` (proposal validation, envelope retirement at `:120`, `:139`, `:548-551`, `:709`, `:919`, recency at `:631`, `:639`), `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` append and swap at `:1122`, `:1131`, `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` `drip_history` (`:628`), the config schema's approved-pool path requirements and properties (`satellite-network-config.schema.json:343`, `:384`, `:388`), `.claude/workflow/scripts/run-satellite-update-replay.ts` approved-pool preflight (`:1669`) and affected config fixtures, recordings and replay tests (B F5).

Literal interfaces: ledger update cycles (`.claude/workspaces/seo/satellite-network/lib/update-cycle.ts:6-35`), the current-body dilutor choice (`.claude/skills/write-satellite-content/scripts/prepare-briefs.ts:478`, `subroutines/units/dilutor-choice.md:16`) left unchanged, existing allocations left unchanged.

States and their consumers: the proposal file (consumers: engine, network-plan), ledger cycles and `drip_history` identities (consumer: next cadence).

Exclusions: fresh-plan dilutor fit (satellite-plan-fit), a scheduler, consumer backfill, Cloudflare deploy.

Dependencies: cadence-inputs, cadence-capture.

Open for the plan: the proposal file name and location.
