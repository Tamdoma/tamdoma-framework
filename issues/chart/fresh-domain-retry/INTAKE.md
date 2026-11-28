# Intake: fresh-domain-retry

## Scope

A first network deploy survives the short HTTP 5xx window of freshly attached domains in both liveness and url-smoke, while every URL must still answer 200.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#913
- GitHub: Tamdoma/tamdoma-framework#920
- Operator: door message 2026-11-28 (switch-on, /chart-issues args)

## Source: Tamdoma/tamdoma-framework#913

# dev-cf-pages-deploy liveness halts LIVENESS_HTTP_ERROR on the first HTTP 500 from a freshly attached domain, despite a 60-attempt budget

Source: Tamdoma/tamdoma-framework#913
URL: https://github.com/Tamdoma/tamdoma-framework/issues/913

Origin repo: MDConsultingNY/medspa-810

Unverified intake.

## Observation

Satellite network deploys halt with `LIVENESS_HTTP_ERROR` on the first non-200 reply from a custom domain right after it is attached, even though the liveness check is configured for 60 attempts with 30 s backoff.

Seen on 2 of 10 sites across two networks of project MedSpa 810 (framework release c0a508e251b3ebf560b1192cdd4d9c2acead81ab):

- `medspa810-burlington-ma-2026-11` (2026-11-24): sites 3-5 got transient HTTP 500s on one run.
- `medspa810-sudbury-ma-2026-11` (2026-11-25): site-1 `sudburyskinnotes.com`. Upload succeeded, domain attached, version `af5dde8e-6afc-44b4-b458-7e0efb5621c4`. Liveness got HTTP 500 from `https://sudburyskinnotes.com/` and the run ended `NETWORK_INCOMPLETE`. A plain `curl` about 2 minutes later returned 200. A rerun reconciled the pending attempt without a new upload and passed.

Also observed: after the halt the site stays `deploying` with `09-deploy/deploy_pending.json` kept, while SKILL.md line 207 says terminal deploy failures "roll `deploying` back to `domain_ready`".

## Location

`dev-cf-pages-deploy` network deploy (satellite-network-v2 `network-deploy` phase), `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` `checkLiveness`, called from `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` (lines 397, 489, 606, 800) and `scripts/shutdown-core.ts:222`.

## Reproduction

Run a satellite network deploy where a site's custom domain was just attached. The domain briefly answers HTTP 500, and liveness halts on attempt 1. Frequency: 2 of 10 sites in the two networks above. Rerunning after a few minutes passes.

## Expected behavior

Transient 5xx replies (at least 500, 502, 503 and 520-530) within the attempt budget are retried with backoff like a fetch error, halting only when the budget is spent.

## Urgency

Every network deploy with freshly attached domains can halt and need a manual rerun. Workaround: wait a few minutes and rerun the deploy, which reconciles the pending attempt without a new upload.

## Suspected cause

Supported hypothesis: in `checkLiveness` (`liveness/index.ts:152-217`), `attempts = liveness_check_attempts ?? 60` and backoff defaults to 30 s, but inside the loop `if (response.status !== 200) halt("LIVENESS_HTTP_ERROR", ...)` (line 201-202) throws a `DeployHalt`, and the catch block rethrows it (`if (error instanceof DeployHalt) throw error;`, line 213). So only fetch exceptions reach the backoff and retry, and any non-200 reply, including a transient 5xx, halts on attempt 1. The same rethrow applies to the content-type and title checks at lines 204-209.

On the `deploying` state: in `deploy-core.ts:620-630` the catch path calls `writeFailure` and `recordDeployFailure`, and skips the terminal dir rename when `run.pending !== null`. That suggests network mode keeps `deploy_pending.json` on purpose for later reconcile (the rerun did reconcile it), which conflicts with the SKILL.md line 207 wording. Which of the two is intended is not established.

Whose view: both (reporter identified the halt/rethrow, agent confirmed in the inspected source).

Files read: `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` (consumer copy of release c0a508e, a regular file, not a symlink, so not verified against the destination source), `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts:596-630` and grep hits, `.claude/skills/dev-cf-pages-deploy/SKILL.md:207`.

Not inspected: `recordDeployFailure` and `finishActivatedDeploy` bodies, the liveness tests in `test/subroutines/validation/liveness.test.ts`, and the halt evidence files from the two runs. A test showing a 5xx retried in the current upstream source would disprove this.

Related reports: Tamdoma/tamdoma-framework#881 (open, dilutor liveness retries a connection failure once after 50 ms; same transient-failure pattern but a different check in test-audit-satellite-network). Tamdoma/tamdoma-framework#608 (closed, network-deploy liveness DNS settle; different mechanism). Tamdoma/tamdoma-framework#237 (closed, EmDash bring-up LIVENESS_HTTP_ERROR 500 before content import; different cause). Searched Tamdoma/tamdoma-framework, state all: `--author @me created:>=2026-11-23` limit 30, `liveness LIVENESS_HTTP_ERROR` limit 10, `dev-cf-pages-deploy liveness` limit 10.

## Source: Tamdoma/tamdoma-framework#920

# dev-cf-pages-deploy url-smoke halts URL_SMOKE_FAILED on transient HTTP 500s from freshly attached domains: each emitted URL gets one request with no retry

Source: Tamdoma/tamdoma-framework#920
URL: https://github.com/Tamdoma/tamdoma-framework/issues/920

Origin repo: MDConsultingNY/lily-oak-wellness-spa

Unverified intake.

## Observation

On satellite-network-v2 network `lily-oak-haverford-pa-2026-11` (framework release c0a508e251b3ebf560b1192cdd4d9c2acead81ab, 2026-11-25), the first `network-deploy` run ended:

```
NETWORK_INCOMPLETE: network deploy incomplete: site-1, site-2, site-3, site-4
```

Liveness passed on these four sites. The URL smoke after it then halted on HTTP 500 replies from the domains attached minutes earlier:

- site-1 `mainlineinjectablenotes.com`: `URL_SMOKE_FAILED: 3 emitted URL(s) failed`. `/` and two topic pages answered 500.
- site-2 `ardmorelaserjournal.com`: `URL_SMOKE_FAILED: 13 emitted URL(s) failed`. All 13 checked URLs answered 500, including `/`, `/contact` and `/about-the-editor`.
- site-3 `facialfieldguide.com`: 3 URLs failed, including `/`.
- site-4 `havertownrecoverynotes.com`: 1 URL failed, `/whole-body-cryotherapy-and-cold-therapy-for-recovery/frostbite-and-skin-injuries-from-cryotherapy-chambers`.

Sites 5 to 10 deployed on the same run. A few minutes later, `curl` returned 200 on 5 of the 20 failed URLs. A second run of the deploy passed all four sites with no other change. Afterwards all 253 sitemap URLs across the 10 sites answered 200.

## Location

`dev-cf-pages-deploy`, satellite-network-v2 `network-deploy` phase. `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts` `checkUrlSmoke`, called from `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` lines 398, 453, 492 and 609. Contract in `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke.md` ("Every URL must answer a direct `200` ... non-200 ... halts `URL_SMOKE_FAILED`").

## Reproduction

Run a satellite network deploy with sites whose Cloudflare domains were just registered and attached. Frequency: 4 of 10 sites on one run. Rerunning a few minutes later passes.

## Expected behavior

Not provided by the reporter. Every emitted URL still has to answer a direct 200 with a self-canonical. A brief 5xx window from a just-attached domain should not end the network deploy as a defect.

## Urgency

Medium. A first network deploy on newly bought domains halts NETWORK_INCOMPLETE and leaves sites in `deploying` until the operator reruns. Workaround: wait a few minutes and rerun the network deploy, which reconciles and passes.

## Suspected cause

Agent's view. `checkUrlSmoke` requests each emitted URL once (`response = await request(url)`). Any status other than 200 goes straight to `failures`, and any failure halts `URL_SMOKE_FAILED`. Address failover inside `request` handles only thrown connection errors, not 5xx replies. Liveness has an attempt budget, but a liveness pass is one reply from one URL. Other URLs on the same host, and even `/` again, can still answer 500 in the following seconds.

Files read: `subroutines/validation/url-smoke/index.ts` (lines 114-185), `subroutines/validation/url-smoke.md`, `scripts/deploy-core.ts` call sites. These are the consumer's vendored copy from release c0a508e25.

Not inspected: Cloudflare's side of the 500s, meaning which component answered and how long the window lasts. Response bodies were not kept.

Related reports: Tamdoma/tamdoma-framework#913, open. Same fresh-domain transient-500 window, but in `checkLiveness`. A fix there does not reach `checkUrlSmoke`. Tamdoma/tamdoma-framework#593, closed. URL_SMOKE_FAILED from a 307 on trailing-slash links, a different defect. Searched `url-smoke`, `checkUrlSmoke`, `smoke transient`, `deploy 500 new domain`, state all, limit 4-6.

## Source: operator door message 2026-11-28 (switch-on)

I just pulled a bunch of issues, seventy-two. You need to categorize them, consolidate them. Do it with the help of two helper consultant slots.Slot B will be Claude Fable 5.2 medium effort. Slot C will be AGY, Neon High Effort. Full Autopilot Mode. Lifecycle route. Think about all the issues from the systems perspective and consult with consultants. Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance. After you're done with a single chart, run akrogon next and nudge the w-framework watcher agent.

## Agent findings

Split of the 2026-11-28 pull (56 new reports, #883-#940) by A at the signposts; see issues/chart/local-landing-services/forks/signposts.md. 16 pulled reports already owned by earlier charts were skipped (#650 #677 #682 #723 #787 #789 #791 #795 #809 #810 #811 #848 #852 #855 #856 #858).
