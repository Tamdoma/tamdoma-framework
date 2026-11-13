# Brief: early-check

## What

Fresh satellite-network init checks every assigned hosting account's token and every new-mode planned domain with the purchase command's own reader, after the hosting accounts are assigned and before the labeled config, seeds or ledger are written, and stops on any problem with one list. The same check runs by hand as `.claude/skills/dev-cf-domain-purchase/scripts/check-domains.ts <handoff.json>`, which the dry-run route runs. One launch line loads the framework and project env files for every token reader from init to deploy. The test-only readiness report, its schema and the test-only helpers listed in the design go. Consumes from `purchase-command` (blocked-by): its exported domain-check reader and registrable step (expected currency as a parameter), its declared `network_root` input, and its purchase route launch lines. The operator approved these new stops under needs row N4 (domain-lane item, "yes", 2026-11-12, recorded in forks/signposts.md "Operator answers").

## Why

Tamdoma/tamdoma-framework#602: two fresh projects learned at phase 16, after hours of work, that no account token was set. #606: three planned names were already taken, found only at purchase, after the names were built and reviewed into sites. The inputs for both checks exist right after the hosting assignment in init (early-check Findings).

## Done-criteria

1. Fresh init over a fixture config with one assigned account's token unset exits non-zero naming every missing variable with its account label, sends no Registrar call, and leaves no labeled config, persona seeds or ledger; with every token set and one site's recorded reply taken, it exits non-zero naming that name and its reason and again leaves none of them; after the name is changed to a recorded available one, the same init completes on the same hosting accounts (B F1, C D2) (A,B,C).
2. A planned name the purchase lane's registrable step rejects (a reply tier other than `"standard"`, a missing price and a quoted currency other than USD, each a hand-written negative input) stops init the same way (C D3); a failed or unreadable reply is reported as "could not verify", never as taken.
3. `check-domains.ts` over an existing network reports the same problems for pending new-mode sites without a live purchase log, writes no site, ledger or config file, exits non-zero on any, and its taken-name line says no supported rename exists for an existing ledger (C D4, D L9).
4. Started by the launch line with the token unset in the shell, a token in the project `.env.local` is found and a token in no loaded file is reported missing; every markdown launch line of the six scripts the design lists carries that line.
5. No file under `.claude/` references `buildOperatorReadinessReport`, `operator-readiness.schema.json` or the deleted helpers; the dry-run route runs `check-domains.ts`; `secret-env-operator-setup.md` names `CF_<acct8>_API_TOKEN`, the files the launch line loads and the Registrar permission.
