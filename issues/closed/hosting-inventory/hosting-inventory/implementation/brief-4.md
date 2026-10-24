# Brief 4 — docs (U7)

## 1. Goal

Update the two docs that describe hosting selection so they match the implemented ledger behavior. Plan decision D15.

## 2. Acceptance criteria

- `.claude/skills/arch-plan-satellite-network/SKILL.md` Route init paragraph: replace the pool-selection description (the paragraph beginning "A fresh ledger also freezes hosting...") with the implemented behavior: on a fresh ledger, init validates the config, checks every site's effective domain, resolves explicit `per_site_overrides[].overrides.cf_hosting_label` pins against the ledger accounts (unknown or disabled label halts `INVALID_HOSTING_LABEL`; two pins sharing one account halts), then makes one atomic D1 assign batch ordering pinned sites first; stored rows become `infrastructure.cf_hosting_pool` entries and labels merge into `per_site_overrides`; the labeled config is schema-validated, published atomically and hashed; the ledger records `hosting_network_key = <owner/repo>/<network_id>` from the consumer repo's origin. `INIT_HOSTING_POOL_EXHAUSTED` now means the ledger had no enabled account left; `INIT_HOSTING_ACCOUNT_COLLISION` is retained as a post-write safety check; a pin to a disabled account is `INVALID_HOSTING_LABEL`. Existing-ledger path unchanged.
- Add a line in Route init giving the env-file invocation for the real CLI: `bun --env-file=<framework>/.env .claude/skills/arch-plan-satellite-network/scripts/init.ts --config ... --control-root ... --artifact-root ...` and that the ledger env is required only on the fresh path.
- `.claude/workspaces/seo/satellite-network/runbook.md` paragraph ~:13 ("Network config: ... init freezes one distinct Cloudflare account per site ... `infrastructure.cf_hosting_pool` must hold at least ..."): replace the pool-must-hold claim with: init assigns accounts from the team hosting ledger (`tamdoma-hosting-ledger` D1) and writes `cf_hosting_pool`/labels itself; the ledger CLI is `bun --env-file=<framework>/.env .claude/skills/_shared/libraries/hosting-ledger/cli.ts <import-sheet <csv>|release <network_key> <site_id> --ref <evidence>|list [--network <network_key>]>`; `release legacy/<network_label> <website> --ref <evidence>` releases a sheet-imported row.
- No other doc touched. Keep the same sentence style as the surrounding text; no new sections.

## 3. Read-first list

- `.claude/skills/arch-plan-satellite-network/SKILL.md` (Route init paragraph ~:66-73)
- `.claude/workspaces/seo/satellite-network/runbook.md` (~:13)
- `.claude/skills/arch-plan-satellite-network/scripts/init.ts` (implemented behavior — check the landed code, not the plan)
- `.claude/skills/_shared/libraries/hosting-ledger/cli.ts` (the commands you document)
- `ponytail.md` in this skill folder

## 4. Change list and needed interfaces

- EDIT `SKILL.md` Route init paragraph only.
- EDIT `runbook.md` pool paragraph only.
- You own exactly these two paths.

## 5. Do-not, reasons and exceptions

- Do NOT edit code, tests, schemas or any other doc.
- Do NOT invent flags or commands — document what the landed `init.ts`/`cli.ts` actually do; verify against the code.
- Return a mismatch with evidence if the implemented behavior differs from this brief in a way that matters (the exception is a revised brief from A).

## 6. Ordered steps

~2 files, under 8 turns.

1. Read the landed `init.ts` fresh path + `cli.ts` usage.
2. Rewrite the two paragraphs.
3. No tests; docs only. Typecheck not applicable.

## 7. Commands

No test commands. `git diff --check` for whitespace if you like.

## 8. Done-when, evidence and report

Both paragraphs describe the landed behavior. Commit on HEAD with `git add -A && git commit -m "docs: hosting ledger in init route + runbook"`. Report the four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
