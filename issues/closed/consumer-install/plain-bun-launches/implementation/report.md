# Implementation report: plain-bun-launches

Base: `6e7e41f6e9f1cbe5d6d574daa5f4a2c8d8773c2e` (origin/main at refresh)
Committed head: `0fabbbd257799077db55cc93d19709e21f49b99b`

## Refreshes

- Opening: fetched origin, rebased leaf onto origin/main. Prior base `20396d3268c0f401df2a5dc9e7d02cd4274e2e05`, prior head `101fb2d7dccdc7df23e684df9d6083e6c4b2d815`; new base `6e7e41f6e9f1cbe5d6d574daa5f4a2c8d8773c2e`, new head `6c9bb64f5ac22a1512169a7e244c95efec2e23da`. No conflicts.
- Before verify: branch already up to date on `6e7e41f6e9`, head unchanged.

## Changed files

Commit `0fabbbd` (this pass; the two test files were changed in the planning commit `6c9bb64`):

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts`: `formatCheckpointApprovalCommand` prints plain `bun .claude/skills/<skill>/scripts/resolve-gate.ts<args>`; `frameworkRoot`, its comment and the env-file-flag sentence in the doc comment removed.
- `.claude/skills/_shared/libraries/hosting-ledger/cli.ts`: header is the project-root plain form; "run from any checkout" claim dropped (G4).
- `.claude/docs/secret-env-operator-setup.md`: Registrar Tokens section now states project-root `.env` then `.env.local`, later winning (criterion 4).
- Launch lines made plain `bun <script>` (criteria 1): `admin-satellite-approve/SKILL.md`, `arch-plan-satellite-network/SKILL.md`, `dev-cf-domain-purchase/subroutines/phases/dry-run-availability.md`, `per-network.md`, `per-site.md`, `dev-cf-pages-deploy/SKILL.md` and its `per-network.md`/`per-pitch.md`/`per-site.md`, `workspaces/seo/satellite-network/runbook.md` (approve command and hosting-ledger command).
- Beside sentences (G3): dry-run and domain `per-network` keep the named `CF_<acct8>_API_TOKEN` variables, reworded to the project `.env`/`.env.local`, later-file-wins/missing-skipped clauses deleted. `arch-plan-satellite-network` keeps the named ledger and Registrar variables the same way.
- `.claude/skills/dev-cf-domain-purchase/SKILL.md`: the Validation Checklist item requiring the three flags deleted.
- `.claude/skills/meta-create-blueprint/SKILL.md`: checklist item gains the G5 pass rule.
- `.claude/skills/meta-create-extension/subroutines/finalize/write-definition.md`: Step 4 runs `bun run contracts:verify` with the G5 pass rule (was the nonexistent `test-extension-verify-gates.ts`); last Validation item gains the same pass rule beside its no-edit constraint.

## Criterion proofs

1. Reading at head `0fabbbd`: `git grep -n -e '--env-file' -e '<framework>' -- .claude`, excluding the design Stays list (recordings, `hooks/tests/fixtures/` incl. ia-spine and fork-terminal-stop transcripts, `hosting-ledger/live.test.ts`, `admin-emdash-fleet/test/live-probe.ts`, `dev-cf-workers-deploy/test/live/` and its access-gate fixture, `prove-mockup-video.ts`), leaves one hit: `secret-env-operator-setup.md:120`, the 1Password `op run --env-file=.env` example. No client launch line and no `hook-state-checkpoint.ts` line remains.
2. Kept case in `check-domains.test.ts` (plain `bun`, `NODE_ENV` unset, G1), run at `0fabbbd`: green in the criteria run below. Deliberate break of the real token lookup (`readSecret` in `_shared/libraries/secret-env/index.ts` returning missing for the case's token): red on this case only, 7 pass 1 fail, excerpt: `plain bun from the project root loads .env.local ... got: 1 missing_token CF_ACCT_A_API_TOKEN (pool-a) sites site-1: env var CF_ACCT_A_API_TOKEN is unset or empty`. Break reverted before committing; log `check-break-criterion2-1796935509398-3728986.log`.
3. Kept case in `resolve-gate.test.ts` (printed command run as printed), run at `0fabbbd`: green below. Deliberate break of the formatter (emitted `resolve-gate-broken.ts`): red on this case only, 40 pass 1 fail, excerpt: `the printed command resolves the gate when run: error: Module not found ".claude/skills/admin-satellite-approve/scripts/resolve-gate-broken.ts"`. Break reverted; log `check-break-criterion3-1796935520578-3729498.log`.
4. Reading at head: `## Satellite Network Registrar Tokens` reads "Scripts run from the project root read keys from the project's `.env`, then `.env.local`, the later one winning." No other file is named in that order.
5. Reading at head: `meta-create-blueprint/SKILL.md:405` and `write-definition.md:58` (Step 4) and `:75` (last Validation item) each run `bun run contracts:verify` and count it passed when the output names nothing about the files just written; findings about the client's other skills do not fail the step. `contracts:verify` exists in `package.json`. The checker was not run in this tree, per plan criterion 5 (running it here proves the checker, not the skill text).

## Commands

- `akrogon run-check --name criteria-green -- bun test --isolate ./.claude/skills/dev-cf-domain-purchase/test/check-domains.test.ts ./.claude/hooks/tests/resolve-gate.test.ts` at `0fabbbd`: `49 pass, 0 fail`, `check criteria-green: 0`, log `implementation/check-criteria-green-1796935501537-3727296.log`.
- Break runs above, both through `akrogon run-check`, exit 1 with only the target case red.
- `akrogon verify` at `0fabbbd`: `verify leaf 0fabbbd257799077db55cc93d19709e21f49b99b: green` (setup and cheap checks exit 0; wall time 10.95s). Receipt is the verify pass the `check.review` move requires.

No command ran for minutes or longer. No slow or live run; no blocked checks.

## Known limitations

None beyond plan criterion 5's stated no-run for `contracts:verify`.
