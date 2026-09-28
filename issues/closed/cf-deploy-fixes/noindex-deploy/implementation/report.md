# Implementation report: noindex-deploy

Base: `ead88a1771f93144035299920451266ebdd3d63d`
Head: `6f690a2daf31746cc5c478a5cc95cff45c7f9d67` (3 commits: fc9ed805f code+tests, 87a954bf2 docs, 6f690a2da B repair)

## Changed files and reasons

- `scripts/deploy-core.ts`: added exported `detectAllNoindexDist(distDir, phase)` (D1-D4); split `assertArtifactAuthority` into finalizer-pair + build-script asserts; prep skips only the pair check on all-noindex (D5); bring-up ternary at the `verifyDeployedSitemap` call site with verbatim call text (D8).
- `scripts/libraries/contracts.ts`: `finalizer_contract_version` optional, project config `4.0.0`, prep evidence `3.0.0` + `sitemap_skip` (D6/D7).
- `data/project-deploy.schema.json`, `data/deploy-log.schema.json`: matching schema changes (D6/D7).
- `test/deploy-core.test.ts`: 8 new tests + `writeDistPages` helper, version assertions updated (D9).
- `SKILL.md`, `subroutines/prep/emit-deploy-config.md`, `kit/quickref.md`: all-noindex exceptions, build-before-prep, seed `4.0.0` (D10).
- B repair on lane: robots meta `name` matched case-insensitively per D4 (worker shipped case-sensitive); one fixture page switched to `name="ROBOTS"` to lock it.

## Commands run with results

Lane full suite (after all picks + repair):

```text
$ bun run test:cf-workers-deploy
162 pass, 0 fail, 827 expect() calls — exit 0
$ bun run hooks:parity
17 pass, 0 fail — exit 0
$ bun run contracts:verify
contracts: ok (pre-existing warns in test-audit-backlink-portfolio only) — exit 0
```

Worker U1 changed tests (in worktree, since removed): skill file 161 pass + 1 fail claimed pre-existing; B re-ran the file in the lane after cherry-pick: 162 pass, 0 fail. The worker failure (`tsc` not on PATH in its worktree) does not reproduce in the lane and is worktree-env-specific, not a code defect. Worker U2: parity + contracts green.

New tests green: detector all-noindex / indexable / read-error halt; prep skip with stale pair; prep negative on indexable+empty dist; bring-up skip with 404 roots and zero sitemap fetches; bring-up `SITEMAP_MISSING` on indexable; dry-run precedence without dist read.

## Known limitations

- L1 (plan): prep skip needs the local build artifact before prep; without a dist, an all-noindex site still halts `SITEMAP_FINALIZER_STALE`. Documented in the prep subroutine.
- Read-error test uses `chmod 000`; would silently pass as root (env runs as uid 1000).

## Unverified criteria

None. Criteria 1-6 verified by the green runs above.
