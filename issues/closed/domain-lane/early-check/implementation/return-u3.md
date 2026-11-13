# U3 return report

## Commit

e323406b354a4be36c45052882649f95b89c958d (detached HEAD, one commit)

## Changed files and reasons

- .claude/skills/arch-plan-satellite-network/SKILL.md — init.ts launch line gains --env-file=.env --env-file=.env.local; env paragraph gains the CF_<acct8>_API_TOKEN sentence (criterion 1). network-plan.ts line untouched.
- .claude/skills/dev-cf-pages-deploy/SKILL.md — run-per-site.ts, run-network.ts, run-per-pitch.ts launch lines (176/184/192) each gain all three flags (criterion 2).
- .claude/skills/dev-cf-pages-deploy/subroutines/phases/per-network.md — run-network.ts launch line gains all three flags (criterion 3).
- .claude/skills/dev-cf-pages-deploy/subroutines/phases/per-site.md — run-per-site.ts launch line gains all three flags (criterion 3).
- .claude/skills/dev-cf-pages-deploy/subroutines/phases/per-pitch.md — run-per-pitch.ts launch line gains all three flags (criterion 3).
- .claude/docs/secret-env-operator-setup.md — new "Satellite Network Registrar Tokens" section between the Workers deploy account section and Local Development: names CF_<acct8>_API_TOKEN on infrastructure.cf_hosting_pool[].api_token_env, the three-file load order with later-wins/skipped-missing, and the Registrar read of /accounts/<id>/registrar/domain-check against the purchase token contract (criterion 4).

## Tests run

All through akrogon run-check:

- u3-init-line (exit 0): grep init.ts | grep env-file chain — 1 hit, line 73 carries all three flags.
- u3-deploy-lines (exit 1, expected): grep the four dev-cf-pages-deploy docs for bun launch lines of the three runners lacking the full flag chain — zero hits.
- u3-operator-doc (exit 0): CF_<acct8>_API_TOKEN, .env.local, Registrar all present in secret-env-operator-setup.md.
- u3-shutdown-untouched (exit 0): shutdown.md still names run-per-site.ts at lines 20 and 23; file left unmodified (not in the diff).

## Known limitations

- Brief section 4 assumed "the permission wording the doc already uses for the purchase lane," but secret-env-operator-setup.md has no purchase lane (checked HEAD and the U1 worktree). I used the purchase token contract wording from dev-cf-domain-purchase/kit/quickref.md line 23 ("Registrar Edit, Account Read, Billing Read, Zone Edit, and DNS Edit scopes") and framed the new section as sharing that contract.
- ponytail.md named in the read-first list does not exist in either skill folder.
- shutdown.md line 23 carries a bare `bun run-per-site.ts` launch line; per the brief it is recorded out of scope and left untouched. Flagged here as a line that looks like it wants the flags but is excluded.

## Unverified criteria

None.
