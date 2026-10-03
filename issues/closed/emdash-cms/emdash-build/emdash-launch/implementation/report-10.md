# Domain proof repair

Commit: `4a5e7c2b2eb2c1b46d9c694a407a4bc08d08afd8`, from `818d1d0b4d0d15cd15020465f0d102c010fec256`.

Changed files and reasons:
- `verify-go-live.ts`: the unsafe-domain findings gate now runs before appending the missing OAuth finding. An unlinked setup admin therefore permits crawl/cache/purge proofs, and every later return retains `GO_LIVE_OAUTH_UNLINKED`. No bypass flag or OAuth waiver.
- `go-live-checks.test.ts`: realistic unlinked-admin caller regressions prove the pinned crawler executes, cache observes crawl MISS then post-publish MISS/HIT, and marker plus revert run. A failing marker proof remains `GO_LIVE_PURGE`. A denied manifest still prevents all mutation proofs.
- `subroutines/launch/go-live-checks.md`: describes agent checks before human sign-in and the required full rerun afterward.

Tests run:
- `bun install --frozen-lockfile`: exit 0, 599 packages installed.
- Before repair, `AKROGON_BASE=e756948db7c46ca57e353214c46ecd2ec0225ef2 bun test ./.claude/skills/dev-build-emdash/test/go-live-checks.test.ts -t 'unlinked OAuth'`: 1 pass, 2 fail. The crawler never ran and the failed marker result was omitted. Evidence: `evidence/u10/emdash-u10-red.log`.
- After repair, `AKROGON_BASE=e756948db7c46ca57e353214c46ecd2ec0225ef2 bun test ./.claude/skills/dev-build-emdash/test/go-live-checks.test.ts`: exit 0, 29 pass, 0 fail, 165 assertions. Evidence: `evidence/u10/emdash-u10-green.log`. Proves brief criteria 1–4 through real `verifyGoLive` sequencing with existing injected external interfaces and real cache-purge publish helper.
- `bun run hooks:parity`: exit 0, 17 pass, 0 fail. Evidence: `evidence/u10/emdash-u10-hooks.log`.
- `bun run contracts:verify`: exit 0, `contracts: ok`. Existing unrelated backlink-portfolio warnings remain in `evidence/u10/emdash-u10-contracts.log`.
- `git diff --check`: exit 0.

Known limitations:
- The complete verifier intentionally remains non-zero while GitHub OAuth is unlinked. Human sign-in remains required for C6 full acceptance.
- Domain precondition failures intentionally stop agent mutation proofs. The OAuth detail read remains before that gate, as approved by the parent, while its finding is appended afterward.

Unverified criteria:
- Live C8 proof, final-head criterion proofs and final configured checks belong to the parent. This unit made no provider or live-site mutations and never opened env files.

Parent live invocation after the domain-creating deploy:

```bash
bun --env-file=<client-env-path> .claude/skills/dev-build-emdash/scripts/verify-go-live.ts --domain <fixture-domain> --project <fixture-project-path> --evidence-dir <live-evidence-dir> --deploy-config <fixture-deploy-yaml-path> --go-live-evidence <domain-deploy-evidence-json-path> --admin-user-id <setup-admin-id> --token-env EMDASH_TOKEN
```

Expected pre-human exit: 1, with `GO_LIVE_OAUTH_UNLINKED`. C8 agent proof is discharged only when `go-live-checks.json` has that finding alone, because each actual crawl/cache/marker/revert failure adds its own finding before the result returns. Preserve the generated fixture `dist-emdash/.crawl-manifest.json`, `.compare-report.json`, and `.build-origin.json` as domain crawl evidence. Record a bearer entry read-back and anonymous page read to confirm the original field is restored. Do not call the full verifier successful before human sign-in.
