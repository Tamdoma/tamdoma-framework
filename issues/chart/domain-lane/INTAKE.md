# Intake: domain-lane

## Scope

A satellite network's domains are bought by one checked-in command that reads the live registrar replies and touches only the named sites, and the operator learns missing tokens and taken names at the first cheap point, not at phase 16 of 17.

Grouped by A on 2026-11-12 from the 30 reports pulled that day, after the consultants' signposts notes (issues/chart/form-delivery/slots/signposts-{B,C,D}.md); one of eleven charts of the 2026-11-12 full autopilot door session.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#582
- GitHub: Tamdoma/tamdoma-framework#613
- GitHub: Tamdoma/tamdoma-framework#602
- GitHub: Tamdoma/tamdoma-framework#606
- Operator: 2026-11-12, door pane t3k, `/chart-issues` arguments and one mid-turn message

## Source: operator 2026-11-12

Operator, 2026-11-12, door pane t3k, `/chart-issues` arguments, verbatim:

I just pulled a new set of issues. Use slot b (codex sol 6.1 high), slot c (pi, meta muse wonder full 1.0) and slot d (claude code fable 5.2 medium effort) as consultants. Your and their job is to think like systems thinkers and fix the underlying issues. Consolidate all issues, group them, and then do a full autopilot charting process (even the signposts). When you're done with each individual issue/epic, chart it and nudge the w-framework tab agent pane to start the process.

Operator, 2026-11-12, door pane t3k, mid-turn message, verbatim:

The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant.

## Source: Tamdoma/tamdoma-framework#582

# Domain purchase still reads every live Cloudflare domain-check reply as unavailable after #506 closed: parseAvailabilityResult and the registration poll unchanged in the current release

Source: Tamdoma/tamdoma-framework#582
URL: https://github.com/Tamdoma/tamdoma-framework/issues/582

Origin repo: MDConsultingNY/cosmediclasermd

Unverified intake.

## Observation

On 2026-11-07, network `annarbor-medspa-2026-q4` (blueprint `satellite-network-v2`, 10 sites, 10 hosting accounts) halted `PLANNED_DOMAIN_UNAVAILABLE` on every site's purchase. The planned domains were available. This is the defect from #506. That issue was closed on 2026-11-05 as "removed, domain purchase not tested for now", but `parseAvailabilityResult` in `tamdomasource/main` is unchanged. It still reads `result` as an array and accepts only numeric prices, while the live reply nests the list at `result.domains[]` and gives prices as decimal strings (`"11.17"`).

A second mismatch shows up once the parser is fixed. The registration-status poll reads `result.status`, but the live reply on these accounts carried `result.state`.

With the local patch below, all 10 domains registered at $11.17 each, the zones activated and the sites deployed. `bun run framework:update` now stops on this file as a local edit.

## Location

- `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts:243`: `parseAvailabilityResult`, called through `checkAvailabilityRequest`.
- The same file's `registerDomainRequest`: the `RegistrationStatusPayload` type and `const terminal = status.value.result?.status`.
- Blueprint `satellite-network-v2`, phase `per-site-domain-purchase` (`dev-cf-domain-purchase`, per-site route).

## Reproduction

1. Run a per-site domain purchase against a real hosting account with Registrar access.
2. The domain-check reply carries `result.domains[]` with string prices. `parseAvailabilityResult` returns `[]`, and the purchase halts `PLANNED_DOMAIN_UNAVAILABLE`.

Seen on 10 of 10 sites. The same patch was carried in at least one other consumer repo.

## Expected behavior

The parser returns one priced result per domain in the live reply. The registration poll recognizes the live terminal state.

## Urgency

Every satellite domain purchase is blocked without a local patch, and every framework update then stops on that patch. The workaround is the patch below, re-applied after each `--overwrite`.

## Suspected cause

Agent view. The response shapes in the code follow an older documented format. The live Cloudflare Registrar API returns `result.domains[]` with string prices and `result.state`. #506 was closed without a code change, so nothing has fixed it since.

Files read: `purchase-approval.ts` in this consumer's snapshot and in `tamdomasource/main` (via `git show`), plus `test/purchase-approval.test.ts`. All 32 tests pass with the patch, and `bun run hooks:typecheck` is clean. These are consumer copies, not the destination source.

Not inspected: the raw registration-status payload is not attached. The `state` key was observed during the purchase run but not saved as a separate fixture.

Related reports: Tamdoma/tamdoma-framework#506 (closed: same parser defect, closed without a fix). Searched Tamdoma/tamdoma-framework, all states: "parseAvailabilityResult" (limit 10), "domain check result.domains price" (limit 10), open issues "domain purchase unavailable" (limit 10). Also checked the filing account's reports since 2026-11-07. None found open.

## Local patch (diff against tamdomasource/main)

```diff
diff --git a/.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts b/.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts
index 94651fda3..ba3e791df 100644
--- a/.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts
+++ b/.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts
@@ -240,21 +240,33 @@ export async function runRendererPurchase(options: RendererPurchaseOptions): Pro
   return { approval, outcomes };
 }
 
+// Cloudflare returns prices as decimal strings ("11.17"); an unreadable or
+// non-positive price yields null so the purchase halts as unpriced.
+const parsePrice = (value: unknown): number | null => {
+  const parsed: number = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : Number.NaN;
+  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
+};
+
+// The live domain-check payload nests the list at result.domains; the older
+// documented shape carries it at result directly.
 export function parseAvailabilityResult(payload: unknown): AvailabilityResult[] {
   const result = (payload as { result?: unknown }).result;
-  if (!Array.isArray(result)) return [];
-  return result.map((entry): AvailabilityResult => {
+  const entries: unknown = Array.isArray(result) ? result : (result as { domains?: unknown } | null)?.domains;
+  if (!Array.isArray(entries)) return [];
+  return entries.map((entry): AvailabilityResult => {
     const record = (entry ?? {}) as Record<string, unknown>;
     const pricing = (record.pricing ?? null) as { registration_cost?: unknown; renewal_cost?: unknown; currency?: unknown } | null;
+    const registrationCost: number | null = pricing === null ? null : parsePrice(pricing.registration_cost);
+    const renewalCost: number | null = pricing === null ? null : parsePrice(pricing.renewal_cost);
     return {
       name: String(record.name ?? ''),
       registrable: record.registrable === true,
       reason: typeof record.reason === 'string' ? record.reason : null,
       premium: record.tier === 'premium' || record.premium === true,
-      pricing: pricing === null ? null : {
-        registration_cost: typeof pricing.registration_cost === 'number' ? pricing.registration_cost : 0,
-        renewal_cost: typeof pricing.renewal_cost === 'number' ? pricing.renewal_cost : 0,
-        currency: typeof pricing.currency === 'string' ? pricing.currency : 'USD'
+      pricing: pricing === null || registrationCost === null || renewalCost === null || typeof pricing.currency !== 'string' ? null : {
+        registration_cost: registrationCost,
+        renewal_cost: renewalCost,
+        currency: pricing.currency
       }
     };
   });
@@ -272,7 +284,7 @@ export async function checkAvailabilityRequest(fetcher: FetchLike, token: string
 }
 
 interface RegistrationStatusPayload {
-  result?: { status?: unknown; workflow_id?: string | null; expires_at?: string | null };
+  result?: { state?: unknown; status?: unknown; workflow_id?: string | null; expires_at?: string | null };
 }
 
 // A-N1 (2026-09-28): no request-level idempotency key is wired. The
@@ -298,7 +310,9 @@ export async function registerDomainRequest(fetcher: FetchLike, token: string, a
     if (!status.ok) {
       return { ok: false, error: new DomainPurchaseHalt(cloudflareErrorToHaltCode(status.error), 'Registrar registration-status poll failed.', { account_id: account.account_id, domain: name, kind: status.error.kind }) };
     }
-    const terminal = status.value.result?.status;
+    // The live registration-status payload carries result.state; the older
+    // documented shape carries result.status.
+    const terminal = status.value.result?.state ?? status.value.result?.status;
     if (terminal === 'succeeded') return { ok: true, value: { terminal_status: 'succeeded', payload: status.value } };
     if (terminal === 'failed' || terminal === 'action_required' || terminal === 'blocked') {
       return { ok: false, error: new DomainPurchaseHalt('CF_REGISTRATION_REJECTED', 'Registrar registration reached a non-success terminal status.', { account_id: account.account_id, domain: name, terminal_status: String(terminal) }) };
```

## Source: Tamdoma/tamdoma-framework#613

# dev-cf-domain-purchase per-site route still has no checked-in runner after #508, and the only renderer entry point (runRendererPurchase) buys every pending site, so each per-site worker hand-writes a billable one-site driver

Source: Tamdoma/tamdoma-framework#613
URL: https://github.com/Tamdoma/tamdoma-framework/issues/613

Origin repo: MDConsultingNY/good-vibe-medical

Unverified intake.

## Observation

On 2026-11-11, satellite-network-v2 phase `per-site-domain-purchase` (route `per-site`) bought 10 real domains for network `good-vibe-chester-nj-2026-11` through 10 forked `dev-cf-domain-purchase` dispatches, one per `site_id`. Every worker wrote its own temporary driver script in its scratchpad (for example `.../scratchpad/a3a650d62f09f5388/site7-purchase.ts`) and deleted it afterwards.

The site-1 worker reported: "I didn't call `runRendererPurchase` directly, because it would have bought every pending site in the network. Instead I ran the same library steps for site-1 only, using a temporary script."

All 10 purchases succeeded. The billable code path that actually ran differs from worker to worker and is not kept anywhere.

## Location

- `.claude/skills/dev-cf-domain-purchase/scripts/` (only `register-legacy-domain.ts`, the 0.3.0 lane)
- `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts`: `RendererPurchaseOptions` (lines 44-50) and `runRendererPurchase` (`for (const site of needing)` at line 205)
- `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-site.md`
- Blueprint `satellite-network-v2` phase `per-site-domain-purchase`, `route: per-site`

## Reproduction

1. Approve a 0.4.0 ledger network at `network-human-gate` with caps.
2. Dispatch `dev-cf-domain-purchase` with route `per-site` and `inputs.site_id`.
3. The route names no command. The worker either calls `runRendererPurchase`, which buys every pending site, or writes a one-site driver.

Seen on all 10 dispatches of this network. Also reported earlier in #508.

## Expected behavior

A per-site purchase dispatch runs a checked-in command that touches only the named `site_id`, as `dev-cf-pages-deploy` does with `scripts/run-network.ts`.

## Urgency

Medium to high, because it is a billable path. Nothing went wrong here, because each worker noticed the network-wide loop and narrowed it by hand. A worker that calls the library entry point on a per-site dispatch would register every pending domain in one go. Workaround: rely on each worker to write a correct one-site driver.

## Suspected cause

Supported hypothesis (agent): the renderer lane only has a network-wide library entry point, and no script.
- `RendererPurchaseOptions` takes `ledger`, `config`, `fetcher`, `resolveToken` and `deps`. There is no `site_id`.
- `runRendererPurchase` loops over every site from `sitesNeedingPurchase` and registers each pending new-mode site.
- `per-site.md` says to "run the same per-site core as `phases/per-network`" and names no command.
- The blueprint routes this phase to `per-site`.

#508 (closed 2026-11-05, comment: "delivered by operator 2026-11-05: removed, domain purchase not tested for now") reported the missing script for the per-network lane. The current release (framework update 2026-11-09 in this project) still ships no renderer purchase script.

Files read: the four Location paths. These are the project's vendored copies, not the destination source.

Not inspected: whether an unreleased upstream branch adds a runner. A checked-in renderer purchase script in the current release would disprove this.

Related reports: Tamdoma/tamdoma-framework#508 (closed, same missing entry point, reported on the per-network route), #582 (open, domain-check parser in the same library, separate defect). Searched Tamdoma/tamdoma-framework, all states: "per-site purchase runRendererPurchase" (limit 5) and own reports since 2026-11-09 (limit 40). No open covering report found.

## Source: Tamdoma/tamdoma-framework#602

# satellite-network-v2 first checks Cloudflare account tokens at per-site-domain-purchase (phase 16 of 17): fresh projects halt MISSING_ENV after all build and review work, and the operator is never asked earlier

Source: Tamdoma/tamdoma-framework#602
URL: https://github.com/Tamdoma/tamdoma-framework/issues/602

Origin repo: MDConsultingNY/good-vibe-medical

Unverified intake.

## Observation

On a fresh project, satellite-network-v2 runs from foundation-init through network-human-gate without ever checking or asking for the per-account Cloudflare tokens (`CF_<acct8>_API_TOKEN`). The first signal is a `MISSING_ENV` halt at per-site-domain-purchase (phase 16 of 17), after content, photo, design, build and rendered review are already done.

This happened on two networks in a row:
- `cny-cosmetic-syracuse-2026-11` (2026-11-10): `HALT: MISSING_ENV: CF_81B94F33_API_TOKEN`. The readiness report was `needs_operator_setup` with all 5 pool token env vars unset.
- `good-vibe-chester-nj-2026-11` (2026-11-11): `SecretHalt: MISSING_ENV: CF_158C1B0D_API_TOKEN must be present in .env` on the first domain-check after the gate was approved. All 10 assigned accounts were missing their tokens.

The operator reports that the framework never prompted for these tokens at any earlier step.

## Location

- Blueprint `satellite-network-v2`: `foundation-init` (`arch-plan-satellite-network`, route `init`) through `per-site-domain-purchase` (`dev-cf-domain-purchase`, route `per-site`)
- `.claude/skills/arch-plan-satellite-network/scripts/init.ts` (hosting assignment, around line 305-322)
- `.claude/skills/dev-cf-domain-purchase/subroutines/validation/preflight.md` (line 31, operator readiness report)
- `.claude/docs/secret-env-operator-setup.md`

## Reproduction

1. In a new project folder with no Cloudflare token env vars in `.env` or `.env.local`, run satellite-network-v2 from `foundation-init`.
2. Continue through `network-human-gate` and approve with `/admin-satellite-approve`, passing caps.
3. At `per-site-domain-purchase` (or any domain-check), the run halts `MISSING_ENV` for the first assigned account.

Frequency: 2 of 2 fresh projects in the last two days. Linux, Bun 1.4.3. Not Windows-specific.

## Expected behavior

The operator learns which token env vars the assigned hosting accounts need, and that they are missing, at setup time instead of at phase 16 of 17.

## Urgency

Medium. No money is spent, because the halt comes before any billable call. But it stops the run at the last steps, after hours of work, and the halt text only points to `.env`. That leads operators to paste tokens into each project.

Workaround used in both projects: link the project's git-ignored `.env.local` to a shared token file kept outside the repo, `ln -s ~/.config/pbn/cloudflare.env <project>/.env.local`. Bun loads `.env.local` on its own. After that, the tokens resolved and Registrar domain-check succeeded for all 10 accounts. The shared-file location is this operator's own convention, not a framework one.

## Suspected cause

Suspected (agent and reporter): the token presence check exists, but only inside `dev-cf-domain-purchase` preflight. The early phases don't run it.
- `init.ts` assigns each site a hosting account and copies `account_id_env` and `api_token_env` into `cf_hosting_pool`. It never reads `process.env` for those names. The only matches for `api_token_env` there are the copy at line 321.
- `preflight.md` line 31 builds the operator readiness report (missing token env-var names, unset token env vars) "for every assigned hosting account". It is part of the purchase skill only.
- `secret-env-operator-setup.md` says secret transport is operator-owned and names `.env` as the Bun transport. Nothing in the blueprint tells the operator when to set it up, which is the contributing condition.

Files read: the four listed under Location, plus `.spec/schema.md` (satellite-network-v2 phase list). These are the project's vendored framework copies, not the destination source.

Not inspected: whether a newer upstream release adds an earlier readiness check, and whether `admin-satellite-approve` or `network-review-verify` consult token presence. An early-phase token check in the current release would disprove this.

Related reports: Tamdoma/tamdoma-framework#582 (domain-check reply parsing, a separate defect hit right after the tokens were fixed). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-09 (limit 30), "operator readiness token" (limit 8), "api_token_env init" (limit 8). No covering report found.

## Source: Tamdoma/tamdoma-framework#606

# satellite-network-v2 first checks planned domain availability at per-site-domain-purchase (phase 16 of 17): a taken name forces a rebuild, re-review and re-approval after all build work

Source: Tamdoma/tamdoma-framework#606
URL: https://github.com/Tamdoma/tamdoma-framework/issues/606

Origin repo: MDConsultingNY/ankle-and-foot-surgery-llc

Unverified intake.

## Observation

On network `ankle-foot-elk-grove-il-2026-11` (2026-11-11), the first registrar availability check ran at `per-site-domain-purchase`, after content, photos, design, build, rendered review and the `network-human-gate` approval were done. The dry run found site-4's planned `footsurgeryexplained.com` taken (`registrable: false`, `reason: domain_unavailable`). The other nine names were registrable at 11.17 USD.

The planned name was already baked into `site-4/02-schema/schema.json` (109 occurrences), the built dist (canonicals, sitemap, robots.txt), the ledger `sites[].domain.name` and the ledger `purchase_approval`. Recovery took: changing the planned name (config `preferred_name`, ledger, schema.json), rebuilding site-4, a full rendered-review round and review gate, and re-running `/satellite-approve`.

The same happened on `sbb-greenwich-ct-2026-11` (2026-11-03): `secondlookskin.com` (site-6) and `smoothseason.com` (site-9) were found taken at the purchase dry run and replaced by `thesecondlookskin.com` and `thesmoothseason.com`, followed by a site-6/site-9 rebuild (build r9) and re-review.

## Location

- Blueprint `satellite-network-v2` phase order: `foundation-init -> ... -> network-human-gate -> per-site-domain-purchase -> network-deploy`
- `.claude/skills/dev-cf-domain-purchase/subroutines/phases/dry-run-availability.md` (the only non-billable availability check)
- `.claude/skills/arch-plan-satellite-network/scripts/init.ts` and `scripts/network-plan.ts` (no registrar availability check)

## Reproduction

1. Plan a satellite network whose config names a `mode: new` domain that is already registered.
2. Run the blueprint through `network-human-gate` and approve.
3. Run the `dry-run-availability` route or the purchase: the site halts `PLANNED_DOMAIN_UNAVAILABLE` only now.

Seen on 2 of the recent networks (3 names).

## Expected behavior

A taken planned name is reported before the name is baked into schema, dist and the approval, while changing it is still cheap.

## Urgency

Medium. Each taken name costs one site rebuild, one full rendered-review round, the review gate and a fresh approval. Workaround: change the planned domain, rebuild the site, re-review and re-approve.

## Suspected cause

Agent view: availability is only reachable through `dev-cf-domain-purchase`, which the blueprint runs after the human gate. `init.ts` validates the domain shape and assigns hosting accounts but never calls the registrar `domain-check`, and `network-plan.ts` bakes the base URL into `02-schema/schema.json`. The per-account tokens needed for the check are also first required at phase 16 (#602), so an early check is not possible today without that change.

Files read: `.claude/skills/dev-cf-domain-purchase/subroutines/phases/dry-run-availability.md`, `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-network.md`, `.claude/skills/arch-plan-satellite-network/SKILL.md`, `.spec/schema.md` (derived blueprint copy).

Not inspected: whether a non-billable check could run under one shared token before per-account tokens exist.

Related reports:
- Tamdoma/tamdoma-framework#602: tokens are first checked at the same late phase, a different missing check.
- Tamdoma/tamdoma-framework#592: stale hosts in JSON-LD after a planned-domain change, the follow-on cost of the same event.
- Searched Tamdoma/tamdoma-framework, all states, queries "domain availability", "planned domain taken", "change planned domain", "domain-check dry-run", limit 3 to 6.

## Agent findings

Opening map 2026-11-12, merged in slots/map-merged.md from slots/map-{A,B,C,D}.md. All four reports hold at HEAD 1ade05db39. The 0.4.0 purchase library has no production caller and writes no records; a string price reads as 0 and passes the caps; caps count one invocation only; a poll timeout is recorded as registered; the readiness report builder is test-only and reads a field the pool entry lacks. Planned names and assigned accounts both exist at the end of foundation-init.
