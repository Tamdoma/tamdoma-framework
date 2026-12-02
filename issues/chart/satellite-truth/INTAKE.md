# Intake: satellite-truth

## Scope

Satellite checks tell the truth: provider sites and subdomains never become dilutors or links (#998, #999), a stale audit is refused when the TTL is omitted (#990), and an unarmed fetch trap fails the replay (#994).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#998
- GitHub: Tamdoma/tamdoma-framework#999
- GitHub: Tamdoma/tamdoma-framework#990
- GitHub: Tamdoma/tamdoma-framework#994
- Operator: 2026-12-02 door session message 2 (verbatim in issue-loops/INTAKE.md and below)

## Source: operator 2026-12-02 message 2

Okay, I need you to consolidate all the issues into categories and chart them out properly. Use slot B consultant, which is AGY Neon High Effort and Fable 5.2 Medium Effort. Full autopilot mode. Think about all of the problems as a systems engineer from a systems thinking perspective. Look at all of the reinforcing and balancing loops of the system and see if the system can be made simpler and more elegant to avoid these types of issues in the future.We're not trying to cram the code. We're trying to reduce the code if possible, first and reduce the complexity that is causing issues. If the complexity is not the reason for the cause of issues, then you are permitted to add more code. Discuss this with all of the consultants. After every chart, use Akrogon Next and notify the watcher (w-framework).

## Source: Tamdoma/tamdoma-framework#998

# Satellite dilutor-fit binds a ranked provider's own website as an eligible dilutor, so writers link competitor sites

Source: Tamdoma/tamdoma-framework#998
URL: https://github.com/Tamdoma/tamdoma-framework/issues/998

Origin repo: MDConsultingNY/new-beauty-company-aesthetics-academy

Unverified intake.

## Observation

In satellite network `nbco-academy-st-johns-fl-2026-12` (blueprint satellite-network-v2), `arch-discover-providers` `finalize/dilutor-fit` bound pages of ranked providers' own websites as eligible dilutors in `00-network/fit-judgments.json` / `dilutor-eligibility.json`. The ranked providers are 7 Jacksonville esthetics schools in `00-network/providers.json`, one of them the client. The bound URLs were on fscj.edu, fctc.edu, psijax.edu, beaveda.com, kckbbacademy.org, jacksonvillehealthbeautyschool.com and the client's nbcoaestheticsacademy.com. Writers then linked them from info pages on sites that are not review pages, for example site-2 `skills-and-knowledge-estheticians-use` and `esthetician-career-paths-after-graduation` linking `https://catalog.fscj.edu/programs/5101`.

## Location

`.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` (`--preview` / `--freeze`, `--pages plan`), consumed by network-plan and the satellite content lane.

## Reproduction

1. Run network-research on a local-education network whose citation pool includes the providers' own program pages (catalogs, program pages).
2. Run `dilutor-fit.ts --preview` and then `--freeze`.
3. Inspect `fit-judgments.json`: provider-website URLs are eligible for info pages.

Frequency: every network whose citation pool contains provider-site URLs.

## Expected behavior

A URL on any ranked provider's website domain, including the client's, is never an eligible dilutor.

## Urgency

Satellite pages link competitors and the client outside the planned client link, which works against the network's purpose. Operator workaround: hand-edit `fit-judgments.json` to drop provider hosts (139 links on 51 pages), refreeze, re-enter at `network-plan` and replan, then rewrite 18 pages.

## Suspected cause

`dilutor-fit.ts` and its imported `arch-plan-satellite-network/scripts/dilutor-contract.ts` contain no reference to `providers.json` or provider websites, so the fit never excludes provider domains. The only provider-site guard is `PROVIDER_WEBSITE_LINKED` at assembly (`write-satellite-content/scripts/content-weaver-contract.ts:1288`), which runs after the dilutors are already planned.
Whose view: agent.
Files read: `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` (imports and grep for provider/website), `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` (grep), `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:680-683,909,1288`. These are installed copies in a consumer project, not the framework source.
Not inspected: whether pool or citation building (`build-pools.ts`) is meant to filter provider sites upstream.
Related reports: none found (searched Tamdoma/tamdoma-framework, all states, "dilutor-fit provider", "PROVIDER_WEBSITE_LINKED", limit 8).

## Source: Tamdoma/tamdoma-framework#999

# PROVIDER_WEBSITE_LINKED misses links to a provider's subdomain (catalog.fscj.edu vs fscj.edu)

Source: Tamdoma/tamdoma-framework#999
URL: https://github.com/Tamdoma/tamdoma-framework/issues/999

Origin repo: MDConsultingNY/new-beauty-company-aesthetics-academy

Unverified intake.

## Observation

In satellite network `nbco-academy-st-johns-fl-2026-12`, `providers.json` lists FSCJ's website as `https://www.fscj.edu`. Two site-2 pages (`skills-and-knowledge-estheticians-use`, `esthetician-career-paths-after-graduation`) linked `https://catalog.fscj.edu/programs/5101`, and assembly and verify passed them with no `PROVIDER_WEBSITE_LINKED` finding. The briefs' `provider_context` did carry the FSCJ website.

## Location

`.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`: `urlHost` (line 680) and the `providerByWebsiteHost` check in `assertPageLinks` (lines 909 and 1288), run by `assemble-page.ts` and verify.

## Reproduction

Give a satellite page a dilutor or body link on a subdomain of a ranked provider's website (for example `catalog.<provider-domain>`), then assemble. Not provided beyond this one case.

## Expected behavior

A link whose host is the provider's website host or any subdomain of it raises `PROVIDER_WEBSITE_LINKED`.

## Urgency

Competitor links ship on satellite pages unnoticed. Operator workaround: withdraw the URL with `predeploy-dilutor-swap.ts`, then repair the pages by hand (see the related null-choice report).

## Suspected cause

`urlHost` lowercases and strips only a leading `www.`, and the check is an exact `Map.has(targetHost)` lookup, so `catalog.fscj.edu` never equals `fscj.edu`. The reporter first suspected that `www.` vs bare hosts also slipped through, but `urlHost` strips `www.` on both sides, so that part is contradicted by the code.
Whose view: agent.
Files read: `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:680-683,896-940,1280-1290`, `assemble-page.ts:658`, the site-2 brief's `provider_context`. These are installed copies in a consumer project, not the framework source.
Not inspected: other places that compare provider hosts (verify-network client host checks).
Related reports: Tamdoma/tamdoma-framework#998, the upstream cause that let provider-site URLs into eligibility. Searched Tamdoma/tamdoma-framework, all states, "PROVIDER_WEBSITE_LINKED", limit 8: none.

## Source: Tamdoma/tamdoma-framework#990

# admin-satellite-approve stale-audit refusal never fires on a valid config that omits strategy.audit_evidence_ttl_days (raw read gives NaN TTL)

Source: Tamdoma/tamdoma-framework#990
URL: https://github.com/Tamdoma/tamdoma-framework/issues/990

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-11-19-raw-config-read-skips-nested-schema-default.md

Unverified intake.

## Observation

`strategy.audit_evidence_ttl_days` is optional in `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json:222-226`, with `"default": 30`. It is not in `strategy.required` (`network_theme`, `site_type_distribution`, `authority_linking`, `approval_mode`). Both shipped configs, `examples/satellite-network-config.example.json` and `examples/satellite-network-config.local-qa.example.json`, omit it.

The config reader does not fill the default:

- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:350` compiles the schema with `new Ajv2020({ strict: false, allErrors: true })`, without `useDefaults`.
- `readSatelliteConfig` (`:398-412`) validates and returns the parsed JSON unchanged.
- The `SatelliteNetworkConfig` type at `:141-142` declares `strategy.audit_evidence_ttl_days: number` as non-optional, so callers see a number type for a field that can be absent.

`.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts:194-196` (`approveSatelliteGate`) reads the raw field:

```ts
const ttlMs = config.strategy.audit_evidence_ttl_days * 24 * 60 * 60 * 1000;
if (now - completedAt > ttlMs) {
  throw new Error(`SATELLITE_APPROVAL_STALE_AUDIT: ...`);
```

When the field is absent, `ttlMs` is `NaN`, the comparison is always false, and `SATELLITE_APPROVAL_STALE_AUDIT` never fires however old the audit is. `satelliteConfigSchemaDefault` (`satellite-ledger.ts:362`) resolves nested defaults and is used by `test-audit-satellite-network/scripts/audit-core.ts`. `resolve-gate.ts` does not call it, and it is the only non-test reader of the field.

## Location

`/admin-satellite-approve` gate approval: `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` `approveSatelliteGate`, reading config through `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` `readSatelliteConfig`.

## Reproduction

Not run in this pass. From the code: approve a network whose config omits `strategy.audit_evidence_ttl_days` (as both shipped examples do) and whose deploy readiness has `network_audit_completed_at` older than 30 days. The stale-audit refusal does not fire. Test fixtures (`.claude/hooks/tests/test-satellite-network-paths.ts:35`, `.claude/skills/admin-satellite-discard/test/fixture.ts:381`, `.claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts:473`) always set the field, so they do not exercise the absent case.

## Expected behavior

A config the schema accepts without the field is treated as having the schema's 30-day TTL, and an audit older than that is refused with `SATELLITE_APPROVAL_STALE_AUDIT`.

## Urgency

The stale-audit gate is silently off for any network whose config follows the shipped examples. An operator can approve satellite builds against audit evidence of any age. Known workaround: set `strategy.audit_evidence_ttl_days` explicitly in the network config.

## Suspected cause

Supported hypothesis: config readers parse raw JSON and validate with Ajv without `useDefaults`, so optional fields with schema defaults stay absent on valid configs. Each reader must resolve the default itself, and `resolve-gate.ts` does not. Contributing conditions: the TS type declares the field non-optional, which hides the absent case from the type checker, and every test fixture sets the field. The same mechanism earlier made the audit's `readConfig` halt `MISSING_INPUTS` on the absent field (attested-dilutor-sources review).

Whose view: agent, from the lesson history and the files read.

Files read: `satellite-ledger.ts:138-146, 345-415`, `resolve-gate.ts:180-200`, `satellite-network-config.schema.json:215-228` and `strategy.required`, both example configs (field absent), `learnings/history/2026-11-19-raw-config-read-skips-nested-schema-default.md`, and a repo grep for `audit_evidence_ttl_days` and `satelliteConfigSchemaDefault`.

Not inspected: whether a caller upstream of `approveSatelliteGate` fills the field before this read (none found by grep), and other optional-with-default config fields read raw elsewhere.

Related reports: Tamdoma/tamdoma-framework#521 (closed: discard fixtures hit `SATELLITE_APPROVAL_STALE_AUDIT` from a fixed audit timestamp past the TTL) is the same gate with a different defect. Searched Tamdoma/tamdoma-framework, all states: own reports created >= 2026-11-29 (limit 60), "audit_evidence_ttl_days", "resolve-gate stale audit", "schema default useDefaults" (limit 10 each).

## Source: Tamdoma/tamdoma-framework#994

# Satellite live-replay checkTrap passes when trap.log is missing, so a fetch trap that never armed scores the same as a clean run

Source: Tamdoma/tamdoma-framework#994
URL: https://github.com/Tamdoma/tamdoma-framework/issues/994

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-29-missing-guard-evidence-must-fail.md

Unverified intake.

## Observation

The satellite live-replay checker proves that no paid Anthropic API call was made by scanning `<evidence>/trap.log`. `checkTrap` (.claude/workflow/scripts/check-satellite-live-replay.ts:443-451) still runs `if (!fs.existsSync(trapLog)) return null`, and `null` means pass. A missing trap.log therefore scores the same as a trap that ran and saw no hits. `checkTrap` is still in the sync check list at :532, and with every check null the run prints `{"pass":true}` (:72, :539-541, :559).

The history names states that leave no trap.log while the trap is not armed: preload flag dropped, log path unset, or consumer built without the copy step. Per the history, the separate `api-key-in-env` check (`checkApiKey`, :453-) only partly covers the gap.

## Location

.claude/workflow/scripts/check-satellite-live-replay.ts `checkTrap`. Trap preload: .claude/workflow/scripts/lib/satellite-replay-fetch-trap.ts. Consumer setup that copies the preload and sets the log path: .claude/workflow/scripts/lib/satellite-replay-consumer.ts:205-236. Test: .claude/hooks/tests/check-satellite-live-replay.test.ts.

## Reproduction

1. Run a satellite live replay whose consumer bun processes do not load the trap preload (e.g. `trap_preload_flag` empty, as in the run-satellite-cadence-capture.test.ts:240 fixture, or `SATELLITE_REPLAY_TRAP_LOG` unset).
2. Run check-satellite-live-replay against the evidence dir.
3. No trap.log exists, and `checkTrap` returns pass.

Frequency: Not provided. Recorded as review-A Nit N3 on 2026-09-29. Not reproduced in this pass.

## Expected behavior

Not provided. Per the lesson, a check that proves a guard ran cleanly does not pass when the guard's evidence is absent.

## Urgency

The "zero paid API calls" proof can pass without proving anything. A driver regression that stops arming the trap would go unseen while real API calls stay possible, limited only by what `checkApiKey` catches. Known workaround: Not provided.

## Suspected cause

Main condition: `checkTrap` treats an absent evidence file as a clean result. Contributing condition: the trap preload appends to `SATELLITE_REPLAY_TRAP_LOG` only when a request to api.anthropic.com is caught (satellite-replay-fetch-trap.ts:23-28), and skips the write when the env var is unset (:25). Consumer setup sets the path but does not create the file (satellite-replay-consumer.ts:211, :218). So an armed trap with no hits and a trap that never loaded both leave no trap.log, and nothing on disk tells them apart. `readTrapHits` (satellite-replay-consumer.ts:396-397) reads a missing log as zero hits the same way.
Whose view: agent, building on the lesson history.
Files read: learnings/history/2026-09-29-missing-guard-evidence-must-fail.md; .claude/workflow/scripts/check-satellite-live-replay.ts:430-460, :520-545; .claude/workflow/scripts/lib/satellite-replay-fetch-trap.ts; .claude/workflow/scripts/lib/satellite-replay-consumer.ts:205-240, :390-400; grep of `trap.log`/`trap_preload_flag` across .claude/workflow and .claude/hooks.
Not inspected: whether run-satellite-live-replay.ts verifies that the preload is loaded in each session (e.g. through receipt argv or `BUN_OPTIONS`) before the checker runs. Such a check would narrow or disprove the "never armed goes unseen" claim. check-satellite-live-replay.test.ts was not read beyond its trap-log fixture writer (:372-374).
Related reports: none found (searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-29 limit 60, and "checkTrap trap.log", "live-replay trap", "fetch trap" limit 10 each).

## Agent findings

Shared opening map: issues/chart/issue-loops/slots/map-merged.md and the slot rebuttals beside it; dispositions in issues/chart/issue-loops/CHART.md `## Map`.
