# Implementation report: landing-form-gate

## Commits (rebased onto `a39da5a759a39c4ed182fa89e2e91ae989cf55b5`)

- `6592d5beb2` — planned tests (planning commit replayed by the refresh rebase)
- `17ea4c19e8` — U1: delete `workspaceIsWebsite`, drop it from the three gate conditions (worker commit `76ed93915b`, cherry-picked)
- `3f29f9dece` — U2: four skill text sentences rescoped to non-dry-run static deploys (worker `acdea190d5`)
- `2625c2cbdf` — U3: `development-build-verify` phase + Phase Index row + `landing-forms-build-verify-handoff` (PCC-LAND-034) + `landing-page-render-handoff` re-point (worker `e041712916`)

## Changed files and reasons

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — removed `workspaceIsWebsite` and its three call-site operands; gate conditions now `!dryRun` (bring_up), `!dryRun && static` (review_deploy), `runtime === "static"` post-return (go_live).
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`, `subroutines/phases/bring-up.md`, `subroutines/phases/review-deploy.md`, `subroutines/phases/go-live.md` — each "website workspace" sentence restated without workspace scoping, ordering claims kept.
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — `development-build-verify` entry after `development-forms-declaration`, Phase Index row, contract row and re-point per `c2f542bcb8` precedent.

## Refresh records

- Rebase 1: base `8798ff9aaa` → `bd0c54cfd7`, head `346e701ee` → `a071fbd480` (test commit replayed, clean).
- Rebase 2 (post-landing): base `bd0c54cfd7` → `a39da5a759`, head `0e1f019191` → `2625c2cbdf` (four leaf commits replayed, clean).

## Worker wave

One wave of three detached worktrees (`landing-form-gate-u{1,2,3}` at `a071fbd480`), all returned green; commits cherry-picked serially, gate describe rerun after pick 1 (25/25), worktrees removed. Worker reports: `implementation/brief-{1,2,3}-report.md`.

## Done-criterion proofs (on head `2625c2cbdf`)

| Criterion | Command | Result |
|---|---|---|
| 1,2 | `akrogon run-check --name gate -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "form delivery gate"` | `check gate: 0 check-gate-1794604882379-809778.log` — 25/25: landing halts fire `FORM_DELIVERY_FAILED` with `verify` invoked, `events`/`spawnedCmds`/`deletedIds` empty; `dnsPreview` precedes `verify`; landing dry/unconfirmed and all emdash cases keep `calls: []` |
| 3 | `akrogon run-check --name c3 -- sh -c 'grep workspace deploy-core.ts \| grep "website workspace" <4 docs>'` | `check c3: 0 check-c3-1794604884966-818736.log` — no `workspace` in `deploy-core.ts`, no `website workspace` in the four docs |
| 4 | `akrogon run-check --name phase-split -- bun test ./.claude/hooks/tests/blueprint-phase-split.test.ts` | `check phase-split: 0 check-phase-split-1794604876753-809780.log` — 7/7 incl. case (g) |
| 4 | `akrogon run-check --name handoff-schema -- bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` | `check handoff-schema: 0 check-handoff-schema-1794604889007-818738.log` — 298/298 incl. shipped-phase dispatch sweep over the new phase |

`akrogon verify` on `2625c2cbdf`: **green** (includes `contracts:verify` over the re-pointed contract rows).

Wall time: gate ~6s; phase-split <1s; handoff-schema ~4s; verify ~35 min (full cheap suite, receipt green).

## Known limitations

- Design correction D G1 stands as recorded: a project whose `_headers` carries grants only an embed note supplies gets its previous header restored by build-verify and a `FORM_DELIVERY_FAILED` naming the directive/URL; remedy is the hand grant in `public/_headers`. No new mechanism (locked scope).
- Deployed output folder confirmed at plan (D5): landing `output_dir` resolves to `dist`, the root build-verify writes; no difference found in implementation.

## Unverified criteria

None.
