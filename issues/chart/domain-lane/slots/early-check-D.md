# Fork early-check, blind notes, slot D

Read 2026-11-12 at HEAD 1ade05db39. `S` = `.claude/skills/dev-cf-domain-purchase`. No Cloudflare call, no `.env` read. Evidence codes:
- E1 tier 1, Cloudflare OpenAPI `openapi.yaml` (cloudflare/api-schemas), domain-check description: authoritative, not cached, "read-only ... does not create, modify, or reserve any domains", maximum 20 domains per request, pricing only for registrable names. Read 2026-11-12.
- E2 tier 1, https://developers.cloudflare.com/registrar/registrar-api/ (updated 2026-09-16): token needs "Registrar write permissions", plus a default payment method, a default registrant contact and the accepted agreement. Read 2026-11-12.
- E3 tier 2, code at HEAD via my reader agent's quotes: `arch-plan-satellite-network/scripts/init.ts:225` (existing ledger returns before assignment), `:245-250`, `:278`, `:317-324`, `:365`; `network-plan.ts:1264-1269`, `:1490`. `SKILL.md` Route init read by me.
- E4 tier 3, intake #602 (2 of 2 fresh projects halted `MISSING_ENV` at phase 16) and #606 (3 taken names on 2 networks), unverified reports.

## Q1 Where it runs

Pick: a new blueprint phase right after `foundation-init`, running a second checked-in script in the purchase skill, `S/scripts/check-domains.ts <handoff.json>`, with the same handoff shape and the same invocation as `purchase-domains.ts`.
Reason:
- Init does its account work only on the fresh path. An existing ledger returns early (E3 `:225`). The normal flow is halt, operator adds tokens, rerun. A check inside the fresh path would be skipped on that rerun.
- Init is documented to run with `--env-file=<framework>/.env` (Route init). The purchase command runs from the project and resolves `CF_<acct8>_API_TOKEN` from the project's environment (#602 workaround: project `.env.local`). A check inside init would test a different environment than the one that pays. Signpost 7a asks for the same code as the late step, and that includes how the token is found.
- The name is not baked anywhere until `network-plan` writes `siteBaseUrl` (E3 `:1490`), so right after init is the last free point.
- A standalone command is also the tool for every later moment: after a rename, before the gate, for in-flight networks. No extra hooks needed.
Cost: one blueprint row and its contract row, one more dispatch per network. Networks already past phase 1 never run it and can run the command by hand.

Rejected:
- End of `init.ts`. Skipped on rerun, tests the wrong environment, and puts Registrar calls inside a script whose job is the ledger.
- Also on plan re-entry. `network-plan` does no network calls today (E3, grep-level), and a replan already refuses a config name that differs from the ledger (E3 `:1264-1269`). A rename is an explicit act, and the text of that act should name the command. The purchase command's own check right before paying stays as the backstop.
- A recheck at the gate. Adds network calls to approval for a rare event.

Pitfalls:
- The check passes early and the name is taken weeks later. Not removable, only bounded: the purchase command rechecks before the POST and halts with no charge.
- The phase halts and the operator has no stated way to change a planned name once the ledger exists. See open question 2.

## Q2 What it checks, with which identity

Pick: for every site in the purchase command's own work set (`sitesNeedingPurchase`, not in a ready state), under its own assigned account (`assignedHostingAccounts`):
1. Resolve the token with the shared `resolveSecret`. Collect every missing variable and report them all in one halt, with the account label and site ids.
2. `new` sites: one domain-check per account with that account's names, through the purchase command's parser and the same "registrable, not premium, priced" test. Report name, price and currency per site, and the network total.
3. `existing` sites: the same zone read the purchase command uses (`adoptExistingZone`), result reported.
No caps test (caps do not exist before the gate), no approval read, no log or ledger write. The result goes to the phase log only.
Reason: one free call per account proves four things with the paying code path: the token is present, it is accepted, the account can use the Registrar API, and the name is free. It also reads the live reply early, so an API shape change halts `CF_REPLY_UNREADABLE` at phase 2 instead of phase 16.
Cost: about ten free calls per network. The "registrable, priced" test must be callable without caps, which splits `assertPlannedDomainPurchasable` into two steps.

Rejected:
- Presence only. Leaves #606, and a present but wrong or revoked token still fails at phase 16.
- One shared token for all names. Availability is the same from any account (E1), but it proves nothing about the nine other tokens.
- A result file for the gate to read. A second record of a dated observation. Add it only if the gate is changed to show prices (open question 3).

Pitfalls:
- Token permission. The check is a read. The purchase needs write permission, a payment method, a contact and the agreement (E2), and only a paid call proves those. Removed as far as possible by naming them in the halt-free output as operator confirmations and in the setup doc. Do not claim the check proves them.
- A name the assigned account already owns reads as not registrable (E1 `domain_unavailable`). The report line for a taken name should say so, with the step: switch the site to `existing` if it is yours.
- Cloudflare is down or rate-limits. After the transport's retries the phase halts with the provider error, step: rerun. No bypass.

## Q3 Stop or report

Pick: stop for `new` sites when a token is missing, when the check call fails, or when the name is not registrable or unpriced. Report only for `existing` sites.
Reason:
- A taken name makes the build, review and approval of that site wasted work (E4 #606). Stopping costs one rerun.
- A missing token does not waste build work by itself, but without it the name cannot be checked, so the same risk is open. Report-only would repeat #602: nothing forces the operator to act until phase 16.
- An `existing` site keeps its name whatever the zone state is, and a zone in the wrong account or not yet active can be fixed any time before deploy without a rebuild. Blocking a build day on DNS propagation would be the kind of block the operator objected to on 2026-11-11.
Cost: this is a change to what blocks, so it is the operator's decision under N4. My recommendation is "as recommended" for the `new` case only.

Rejected:
- Report only (keeps both late halts), stop on everything including `existing` (blocks work that is not at risk), or a bypass flag (a configuration branch nobody asked for).

Pitfall: one bad site stops ten. Bounded: the halt lists every problem at once, so one operator pass fixes all of them.

## Q4 What it replaces

Pick: remove what the command makes redundant, in the same leaf.
- `S/subroutines/phases/dry-run-availability.md` and its route and mode entry. The command is that route with code.
- The readiness-report paragraph of `S/subroutines/validation/preflight.md`, `buildOperatorReadinessReport`, its types and `data/operator-readiness.schema.json`. Only tests call the function, and it reads `token_env`, a field the pool entry does not have.
- `S/subroutines/prep/check-availability.md`, `prefilterAvailability`, and the candidate generation set (`generateSlugCandidates`, `slugify`, `validateCandidateFormat`, `prep/generate-slug-candidates.md`). The 0.4.0 lane buys exactly the planned name.
- `buildSmokeTestGate`, `buildBrowserCoreAutomationPlan`, `aggregatePreflight`, `AccountSemaphore`. Test-only.
- The flags in `S/kit/quickref.md` that no script parses, and the matching cases in `test/run-fixtures.ts` and `test/traceability-matrix.md`.
What stays in `preflight.md`: a short list of operator confirmations the check cannot prove (payment method, contact, agreement, write permission).
Add: one section in `.claude/docs/secret-env-operator-setup.md` for `CF_<acct8>_API_TOKEN` (how the name is built, where it must be set, required permission). The doc does not mention these variables today.
Cost: a larger delete in one leaf. If A wants a smaller leaf, the delete can be its own leaf that depends on this one.

Rejected:
- Leave the dead helpers. They are the source of the false belief that readiness is checked (`SKILL.md:139` requires a report no code produces).
- Remove `account-status-report` and `rollback` too. They have no code either, but they describe other jobs, not this check. Out of this fork.

Pitfalls:
- `test/run-fixtures-meta.test.mjs` corrupts two runner cases and expects a failure. If either case is among those removed, the meta test breaks. Removed by checking which two before the delete.
- `.claude/workspaces/seo/.../form-integration.md:152` cites `domain-purchase-core.ts` for a posture that lives in `buildSmokeTestGate`. Update or drop that citation with the delete.

## Questions the fork does not ask

1. Which environment is the source of the account tokens: the framework `.env` that init is run with, or the project environment the purchase command loads? I did not verify how Bun combines `--env-file` with the project `.env`. The check and the purchase must be started the same way, and the setup doc must say which file.
2. What is the supported way to change a planned name right after init? The ledger exists, a config change then hits `CONFIG_HASH_MISMATCH` (Route init), and #606 describes hand edits to config, ledger and schema. The stop in Q3 needs that step named, or it is a halt with no way forward (signpost 7a).
3. Should the gate show the prices the check found? Today the operator sets caps without seeing any price. Small, but it changes what the operator sees, so it is theirs to decide.
4. Should the check run again in an update walk that adds sites with new names? The work set already covers them. It only needs the phase in that walk.

Most important: the check must be a separate command started exactly like the purchase command. Inside init it would be skipped on reruns and could read a different environment than the one that pays.
