# Brief: r2-list-cursor

## What

`listR2Buckets` in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` follows `result_info.cursor` until a page carries none and returns every bucket. `CfResultInfo` in `.claude/skills/_shared/libraries/cf-transport/index.ts` gains an optional `cursor`, cf-rest's response envelope carries `result_info`, and the false "single page" comment is deleted. Every caller (deploy-core bring-up and uploads bucket, emdash-profile, fleet run-setup, run-register, run-restore-drill) gets the full list with no change of its own.

## Why

On an account with more buckets than one page, a bucket past page 1 reads as missing: bring-up and setup try to create it again and halt (#891).

## Done-criteria

1. Over a synthetic two-page answer shaped like charting proof P1 (page 1 with `result_info.cursor`, page 2 without), `listR2Buckets` returns the buckets of both pages and requests page 2 with that cursor; a single page with no cursor makes one request. Proof: a case in the dev-cf-workers-deploy tests with a stubbed fetch, red on main. No recorded real response and no live capture is required (operator decision O2 "scrap it", 2026-11-29, relayed by watcher t1xw).
2. The repo type-checks with the new envelope field. Proof: `bun run framework:verify:cheap` (`skills:typecheck`, `hooks:typecheck`).
