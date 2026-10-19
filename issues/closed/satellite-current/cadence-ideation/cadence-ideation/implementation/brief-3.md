# Brief 3 — cadence-ideation U3: network-plan fit consumption (wave 2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/cadence-ideation-u3`

## 1. Goal

Make `network-plan.ts` consume the recorded `dilutor_fit` from `drip-proposal.json` for appended pages, bound by `suggestions_sha256`, while preserving the legacy digest draw when the file is absent. Plan decisions D8 + the 2026-10-18 Implementation notes in `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-current/cadence-ideation/cadence-ideation/plan.md`.

## 2. Acceptance criteria

1. `bun test ./.claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts` — all 4 cases pass, including the new "an appended page takes its dilutors from the bound proposal fit".
2. `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — unchanged expectations still pass (legacy cycles without a proposal file keep the digest draw).
3. `site-draws.ts`'s `dilutor_counts` preview mirrors the recorded-fit counts for appended pages when the bound proposal is present.

## 3. Read-first

- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (`:754` appended-page build, `:826-855` dilutor draw/swap)
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` (`:176-215` allocateDilutors, `:292-312` applyDilutorSwaps, `DilutorEntry`/`DilutorsFile` ~:46)
- `.claude/skills/_shared/scripts/site-draws.ts` (`:711-744` dilutor_counts)
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` (`networkProposalPath` — new U1 export)
- `.claude/hooks/infrastructure/hash-canonical.ts` (`sha256`, `stableJsonForHash`)
- The new case in `appended-page-records-e2e.test.ts` (the contract verbatim)
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owns:

- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` (only if consumption needs a helper)
- `.claude/skills/_shared/scripts/site-draws.ts`

Interface contract (verbatim):

- `networkProposalPath(networkId)` → `.spec/workspaces/seo/satellite-network/<id>/drip-proposal.json` (from `lib/network-paths.ts`; import it, do not rederive).
- Proposal site entry hash: `sha256(stableJsonForHash(siteEntry))` must equal the open cycle's `suggestions_sha256` for that `site_id`.
- `dilutor_fit` on a `new_article` idea: `[{url,title,source_url,rationale}]` with minItems 1. Written to `dilutors.json` as `{url,title,source:'fresh',verified_at:<run now>}` in proposal order.
- Lookup: `emittedPages` pages come from `draw.appended`; each `planned_slug` maps back to the `new_article` idea by `idea_id` (same source `emittedIdeas` already uses in `site-draws.ts`).
- Binding rule: proposal present → hash must match or fail `PROPOSAL_BINDING_MISMATCH`; absent → existing `allocateDilutors` path unchanged. This is the plan's recorded conditional-consumption semantics, not a fallback for error.
- `site-draws.ts` `dilutor_counts`: when the bound proposal is present, appended-page counts come from `dilutor_fit.length`, not `digestMod`.

## 5. Do-not

- No edits to `appended-page-records-e2e.test.ts`, `network-plan.test.ts`, or any `.test.ts`. A red existing test after your change returns as mismatch.
- Do not require `drip-proposal.json` unconditionally; cycles without it keep the digest draw.
- Do not touch the engine, schemas, fixtures, `run-satellite-*` scripts, docs, or `site-draws.ts` paths unrelated to `dilutor_counts`.
- No new error codes beyond `PROPOSAL_BINDING_MISMATCH`.
- Restating: consume the contract; anything outside it returns to A.

## 6. Ordered steps

1. Read `network-plan.ts` `state.swaps`/appended block and `site-draws.ts` `emittedIdeas`/`appendedPages` to find how appended pages map to ideas today.
2. Read `network-paths.ts` `networkProposalPath` on the current head (U1's work may already be cherry-picked; if absent, use the contract signature above and note it in the report).
3. Add a `readProposalForSite` (or equivalent) to `network-plan.ts`: resolve path, read JSON, verify per-site `suggestions_sha256`, return the site entry.
4. In the appended block: when a bound proposal is present, build each emitted page's `DilutorEntry` from that idea's `dilutor_fit` (order preserved, `verified_at`=now, `source:'fresh'`); else keep `allocateDilutors`. Fit URLs skip `usedUrls` dedup (proposal entries are already unique per site).
5. `site-draws.ts` `dilutor_counts`: bound proposal present → recorded fit lengths for appended pages.
6. Run both test files. Iterate.
7. `bun run hooks:typecheck` on touched paths.
8. Commit `feat(cadence-ideation): consume bound proposal dilutor_fit for appended pages`.

Advisory size: ~3 files, under 20 turns.

## 7. Commands

```
bun test ./.claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts
bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts
bun run hooks:typecheck
```

## 8. Done-when

- All 4 e2e cases pass, including the new bound-fit case.
- `network-plan.test.ts` passes with no changes.
- Commit landed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
