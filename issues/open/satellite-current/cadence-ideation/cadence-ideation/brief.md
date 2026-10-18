# Brief: cadence-ideation

## What
The admin cadence entry dispatches the `write-satellite-publish-cadence` model skill, which saves a structured proposal: new articles, refreshes, dilutor refreshes, and dilutor fit for appended pages and swaps, each with topical fit, authority rationale and source. The engine validates the proposal against its inputs and commits it, and network-plan's append and swap paths use its fit. The approved-pool envelopes and the hard-coded drafts leave the production path. Recency comes from ledger cycles and, for handed-off sites, the ledger `drip_history` entry (A,B).

## Why
Without canned files the engine emits fixed templates and an invented URL (`.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts:595-602`, `:660`, `:687`, `:715`), and no model runs on the live path because admin calls the engine over Bash and forbids Skill (`.claude/skills/admin-satellite-publish-cadence/SKILL.md:33`) (#188). Update-path dilutors are a hash-ordered slice with no fit judgment (`.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts:185`, `:204`), referred here by satellite-plan-fit.

## Done-criteria
1. A real cadence run from the normal admin entry produces a proposal with a suitable new article and refresh per due live site, and recorded fit for append and swap that the update plan uses.
2. A known suitable citation is accepted and a known off-topic citation is rejected for an appended page and for a swap.
3. A missing or mismatched proposal fails by name, with no template fallback. The normal entry runs with only canonical inputs, no approved-pool files or path keys. Canned ideas remain for existing test modes (B F1, F5).
4. The engine refuses a proposal whose domain, candidate, site, page or recency does not match its inputs, deriving domains from URLs.
5. A refresh suggested in a committed cycle, or recorded for a handed-off site, is not suggested again inside its cap. A dry run or a run without `--apply` does not advance recency.
6. The suggestion output still carries authority rationale, and the audit log carries citation source and judgment provenance, with no invented curation dates.
7. Normal verification replays the recorded cadence chain through its real local consumers, fails on missing or inconsistent evidence, and needs no live model at merge.
