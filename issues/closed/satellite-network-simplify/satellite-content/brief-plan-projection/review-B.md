# Review-B: brief-plan-projection (initial)

- Base: `91b6e14319e5c9b485363b918cdcb5d23d98bbf9`
- Reviewed head: `2496efa26433ba00149d8bd528673e0b2ad6dc5b`
- Diff: 4 files, branch clean, no `issues/` paths on branch.

## Decisions vs diff (plan D1-D8)

- D1 holds: `clientLinkFor` builds `client_link` field by field; the `...entry.client_link` spread is gone.
- D2 holds: input type carries optional `body_link_planning` in the producer shape; the drop is typechecked.
- D3 holds: both `buildUpdateBlock` call sites map ideas to exactly `{idea, outcome, planned_slug}`; remaining `...buildUpdateBlock` spreads are fresh objects, not plan objects.
- D4 holds: allowlist, banned tokens, and provider context unchanged in construction; report documents each projection.
- D5 holds: `briefJson` validation untouched; `Bad-Slug` case still green.
- D6 holds: new live-plan test runs real `init` + providers + pools + `network-plan.ts` over fixture inputs in a temp repo (env save/restore, network trap, temp cleanup), asserts defect preconditions first, then real prep exit 0 with every brief Ajv-valid and brief count equal to sitemap pages.
- D7 holds: `B1.1` unit test asserts exact `client_link` key sets with and without `qa_client_cta`.
- D8 holds: report carries the 13-field source-by-projection table.

## Criteria vs evidence

- AC1: red pre-fix (`PREP_BRIEF_SCHEMA_INVALID` on both the unit patch and the base-swap live run, the latter naming `site-1/valve-maintenance` exactly as live-replay run 9), green post-fix. Holds.
- AC2: audited every remaining `...` in `prepare-briefs.ts`; all are literals, fresh objects, or internal array ops. No brief field spreads a plan, ledger, or network object. Holds.
- AC3: live-plan test green (1142 expects); `test:content-prep-live-plan` runs by name and sits in `framework:verify:core` directly after `test:satellite-fixture-network` (confirmed in diff and in the verify log's chain line). Holds.
- AC4: prep-time validation intact, proven by the unchanged `Bad-Slug` halt case inside the 20/20 file run. Holds.
- AC5: touched scope fully green (rerun at reviewed head: 21/21 across both files; `hooks:typecheck` exit 0; `test:satellite-fixture-network` full pass; parity 17/17; `contracts: ok`). The two red suites are pre-existing in untouched files with base evidence: `phase-close.test.ts` 3 fails reproduced identical on a detached base worktree, and `framework:verify` blocked by `skills:typecheck` on base-identical `render-page.ts` (this leaf's files are not in that typecheck list) plus `lint` on hooks-infra files (this leaf's files: 0 lint errors). Read per the red-baseline rule. Holds.

## Design exclusions

No change to `page-brief.schema.json`, plan output, or live-replay code (none in diff); no paid API (the new test even runs under the runner's network trap). No `AREA.md` in diff. Opened `prep.md`: it claims nothing about brief field contents, so no documented behavior changed.

## Tests vs criteria

Real producer and real prep on both new tests; no mocks of the unit under test; no prose or wording assertions. Ponytail: minimal diff, reused `exec*` exports and existing harness patterns, no new dependency or abstraction.

## Findings

None. No Fix, no Nit.

## Verification evidence

- `bun test ./prepare-briefs.test.ts ./prepare-briefs-live-plan.test.ts` at reviewed head: 21 pass / 0 fail, 2159 expects.
- Spread audit via `grep -n "\.\.\."` on the fixed script: all remaining spreads clear.
- `git status` clean; `git diff base..HEAD --name-only` shows only the 4 intended files.

## Verdict

`ready`
