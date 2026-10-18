# Slot B blind fork map: emdash-launch

Baseline: `origin/main a050863d7548f06f3ac6194746bcd636867d5428`. The inspected launch, deploy, drill and kit sources match it. I did not read `forks-map-A.md`. No Cloudflare mutations, credentials, `.env*` or `.spec/orchestrator` were accessed. Disposable probes were removed.

Path abbreviations:

- **L** = `.claude/skills/dev-build-emdash/scripts/launch-core.ts`
- **D** = `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- **G** = `.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts`
- **C** = `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- **T** = `.claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts`
- **W** = `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts`
- **E** = installed `node_modules/emdash/src/astro`

## F1: stock, flow and late refusals

The stock is local deployment intent, launch/gate evidence, provider resources and the currently serving Worker version. The flow converts that intent into an Access-protected application, claims its administrator, imports content and removes the temporary gate. A local marker is evidence about that flow, not authority over the remote deployment. The following is the current order, not a proposed implementation.

| Step | Mutation and evidence | Refusals still ahead |
|---|---|---|
| 1 | Separate launch preflight rewrites deploy YAML to runtime `emdash` and review off, then writes `preflight.json` (`L:232-256`). | Full deploy schema is intentionally not enforced there (`L:76-80`), and prep generates the EmDash block later. |
| 2 | Launch creates evidence/handoff directories, checks account preflight and package pin, then writes `launch.json.preflight` (`L:490-502`). | Worker lookup and admin-email checks follow (`L:503-515`). A nonexistent Worker is not established by this path. |
| 3 | Open gate creates a service token, persists its ID, creates each Access app, persists each ID and verifies read-back (`L:519`; `G:187-205`). | Gate proof and destination/policy checks run after creation (`L:524-571`). “Open gate” means temporary Access protection exists, not anonymous access is allowed. |
| 4 | Write prep handoff, run prep, write prep completion (`L:607-611`). Prep generates the EmDash config and writes YAML (`D:2208-2227`). | Worker entry, build-script, upload-scope, hostname and schema checks occur inside prep (`D:2160-2185,2212`). These currently happen after Access creation. |
| 5 | Validate conversion receipt, stage/commit its written paths and tracked removals, write bring-up handoff, persist `bringup.startedAt` (`L:612-655`). | Receipt JSON, paths and package-path refusals are late. The package itself is not imported until much later. |
| 6 | Bring-up checks schema/account, then lists and allocates D1, KV and R2; persists IDs after the allocation group (`D:2938-2945,2773-2788,2595-2667`). | Local build, entry/bundle proofs and repo-wiring checks can still fail. D1 create is `D:2612`, KV `:2633`, R2 `:2649`. |
| 7 | Write Wrangler config, build, verify generated entry and bundle size, deploy Worker, put secrets (`D:2802-2813`). | Upload succeeds before remote resolution, Git commit/push verification, missing connection/trigger checks and liveness. |
| 8 | Resolve transport, commit Wrangler config, push production and verify remote commit (`D:2815-2840`). | EmDash then requires a previously recorded connection (`D:2841-2845`) and production trigger (`D:2699-2707`). **It creates neither today.** |
| 9 | Delete recorded preview trigger, set/read back production build variables, trigger build and poll it (`D:2708,2851-2866`). | Build outcome/commit, EMAIL binding, home-route liveness and setup reachability may refuse (`D:2863-2877`). |
| 10 | Record completed bring-up, claim setup/admin and token, verify admin identity/scopes, persist claim (`L:657-659,711-738`). | Users/seed/manifest guards follow (`L:740-774`). The claim driver mutates the remote account before returning and persists the token near its end (`setup-claim.playwright.ts:219,258-290`). |
| 11 | Import package, verify receipt, persist launch import and project import receipt (`L:777-785`). | Close guard still checks the saved verified receipt (`L:786-789`). Import verifies API content identities, not rendered home-route liveness (`scripts/import.ts:147,259-262`). |
| 12 | Delete Access apps/token, list-prove absence, persist gate closure; then probe setup refusal/admin-login redirect and write launch closure (`L:790-805`; `G:315-334`). | Post-close assertions can fail after Access has already been removed. |

**D1, move deterministic validation forward:** before the preflight config rewrite, validate available conversion receipt/package/seed inputs, intended Worker/URL/repo identity, build command/package pins, upload incompatibility and the complete *prospective* generated config. Before gate/resource creation, resolve read-only provider prerequisites, existing Worker identity and usable Builds token/provider binding. Reuse prep's actual checks rather than creating a second set. The known checks are at `L:612-635,750-774`, `D:2160-2185,2208-2212`, and `D:901-905`. A missing connection/trigger on a new launch should become planned allocation, not merely an earlier refusal. Keep post-mutation read-back, real build checks and claim/import checks where their inputs exist. Preparing the complete config in memory also avoids writing the intermediate schema-invalid state described at `L:76-80`.

## Q1: recovery and provider identity

**O1, marker only after upload: reject as the recovery fix.** It lets a known local failure close Access, but also treats a successful remote upload followed by a process crash as “no bringup.” Current recovery explicitly accepts absence of bringup (`L:823-827`). Moving the marker across `D:2809` cannot make upload and disk write atomic. There are further upload-success failures before `runBringUp` returns, so writing it after that whole call is worse (`D:2815-2877`). A post-upload receipt can improve diagnosis but cannot authorize gate removal alone.

**O2, locked D6 placeholder redeploy → prove → gate close → rerun: recommend.** The operator accepted this sequence in `issues/chart/emdash-cms/CHART.md:75`. Keep the uncertain/in-progress record. For an unclaimed or uncertain deployment, replace the candidate with a known inert Worker, prove the intended Worker version is serving and its setup endpoints cannot create an administrator, then use the existing recorded-ID close operation. Preserve D1/KV/R2 and recorded provider identities. Do not use a local build failure as proof that the remote Worker is safe.

**O3, retain Access and reconcile/resume in place:** possible alternative, but changes D6 and needs more than skipping `openGate`. Existing open records refuse (`G:181-185`); gate credentials are returned in memory and are not in the persisted record (`G:187-205`). A resumed session needs an explicit credential/proof contract and remote claim/import reconciliation. This is a larger choice, not an existing supported resume path.

Crash consequences for O2:

| Crash point | Required surviving behavior |
|---|---|
| Before app creation or between create and record | No upload has occurred yet. Reconcile any orphan token/app before retry. `G:187-205` has provider-create-to-record gaps, so the existing-record refusal does not prove every crash is leak-free. |
| During allocation/build, before upload | Preserve IDs and uncertain intent. Access stays until the existing Worker is positively safe or the placeholder is proven. |
| Upload succeeded, completion evidence missing | Treat deployment as uncertain and keep protection. Placeholder recovery covers this exact gap. |
| During placeholder upload/proof | Keep Access. An unsuccessful proof cannot permit close. |
| Placeholder proven, close partially complete | The serving application is inert. Retry `closeGate` against recorded IDs; it tolerates absent resources and verifies remaining apps/token (`G:315-334`). |
| Setup claimed, claim record absent | Placeholder makes gate removal safe, but does **not** undo the D1 administrator. Rerun must reconcile the actual claim and persisted credentials. Current skip requires a saved claim (`L:665-689`), otherwise setup must say `start` (`L:693-709`), so placeholder alone does not make this crash resumable. |
| Import completed, receipt write missing | Preserve data and reconcile import identity/result; do not silently treat it as an empty database. Current writes occur after the real import (`L:777-785`). |
| Gate closed, final launch record missing | Gate record/list evidence can prove closure independently of the last launch write (`G:330-334`; `L:790-805`). |

**F2, no currently wired, proven recovery placeholder found.** There is historical proof that a simple Worker can replace another version: `issues/chart/emdash-cms/forks/deploy-runtime.md:84-88` describes a scratchpad Worker returning 200/500 and two deployments on a throwaway custom domain. That is not a checked-in recovery artifact proving setup is absent. Current `recoverGateClose` only reads evidence, refuses or calls `closeGate` (`L:809-833`), and its route only invokes that command (`subroutines/launch/gate-close-recovery.md:32-38`). Do not claim D6 is implemented because the old deploy probe passed. The leaf must own the inert artifact and its real deployment/proof path.

**F3, rerun reuse is uneven:** D1 reuses an existing recorded UUID or discovers by configured name; KV does the equivalent; R2 discovers by name (`D:2595-2657`). These reduce duplicate allocation but do not prove exact ownership or concurrent-create safety. EmDash reuses connection/trigger IDs only because it currently refuses their absence (`D:2841-2854`). Static bring-up provides the narrower reusable wiring flow: connection, token selection, production trigger, immediate persistence (`D:2978-2998`). Do not copy its preview-trigger creation into EmDash (`D:3000`). Connection is PUT (`C:209-228`), trigger creation is POST (`C:282-290`); neither the method name nor a persisted-ID check proves provider idempotence after response loss. Access does not reuse an open gate; it refuses it. New gates after proven close are intentional replacements, not duplicates (`G:181-205`).

**F4, a later build can invalidate placeholder safety.** Production triggers watch the production branch (`D:2984-2996`), while bring-up pushes and explicitly triggers builds (`D:2828-2839,2860`). Recovery must establish that queued/in-flight builds cannot replace the inert Worker after Access removal. Name and prove that build/deployment condition before handoff. A single placeholder HTTP 200 cannot prove it. This concern is specific to recovery on the same Worker, not authorization to change the live-adoption cutover design.

## Q2: D1 location

**O4, globally required `worker.emdash.location`:** makes intent explicit but breaks every previously valid EmDash config that lacks it, including the upgrade fixtures (`dev-build-emdash/test/fixtures/upgrade/deploy.yaml:22-31`, `deploy-keep-enabled.yaml:22-31`) and builders in `dev-cf-workers-deploy/test/emdash-profile.test.ts:208`, `test/deploy-core.test.ts:6463`, `admin-emdash-fleet/test/fleet.test.ts:58`. The current closed object has no location property (`dev-cf-workers-deploy/data/project-deploy.schema.json:54-83`). Existing consumer configs were not inspected, so do not claim a measured fleet count.

**O5, optional field with omitted flag:** compatible, but every omitted new allocation keeps the reported geographic problem. It also makes a missing recorded hint indistinguishable from an intentional automatic placement unless that is explicitly chosen.

**O6, optional in stored legacy config, required before a new allocation: recommend.** Preserve reads/reuse of existing IDs, require explicit location for a new D1 and every restore-drill D1, and refuse missing intent before mutations. No inferred continent, default or migration of an existing database. This avoids turning unrelated operations on old configs into validation failures while fixing new allocations. It is a policy decision to record in this fork.

The intended hint must survive the full writer path, not only the create command: launch's prep handoff (`L:580-605`), prep's reconstructed EmDash object (`D:439-461`), type/schema and owned config projection (`scripts/libraries/contracts.ts:32-41,185-187`). Store it with the site's deployment intent and pass it to `D:2612` and through drill input/main (`T:42-53,464-485`) to `T:339`. Record the requested hint in allocation/drill evidence. Merely adding it to YAML today fails the closed schema and prep would not carry it forward.

There is **no location recording today**: the backup manifest stores D1 ID but no hint/observed region (`admin-emdash-fleet/scripts/libraries/contracts.ts:18-36`; `scripts/backup-site.ts:182`), and the REST list type exposes only UUID/name (`C:315-317`). Decide which promise the drill makes. Smallest scope: use the site's recorded location intent, passed from `siteContext`, and call this “same requested hint.” If “the backup's original placement” is required, capture that evidence in the backup manifest and define older-manifest handling as well. A UUID alone cannot supply that promise.

Cloudflare documents that `--location` is a **hint**, not a placement guarantee; omitted placement is near the create request. Supported hints currently include `wnam`, `enam`, `weur`, `eeur`, `apac`, `oc`. Jurisdiction takes precedence when both are supplied. Do not promise an exact region or a latency improvement from command construction alone. [Cloudflare D1 data location](https://developers.cloudflare.com/d1/configuration/data-location/) (checked 2026-10-18).

**F5, drill ownership:** `emdash-fleet-snapshot` has already landed as `issues/closed/emdash-fleet-snapshot/backup-real-layouts/` (`state.yaml:2`, `brief.md` What). It owns by-name export/search and repo-subdirectory repairs, not the missing location field. Current drill create is **line 339**, not intake line 213. This chart owns the incremental location edit and must preserve the landed drill behavior/tests; there is no outstanding dependency on that closed leaf.

## F6: SITE is a real missing input, but the full build remains unproven locally

`buildEmdashProject` inherits the environment and supplies no SITE (`D:2670-2680`), while remote trigger variables use `emdash.site_url` (`D:2712-2724`). Pass that same validated value in the local child environment, overriding any unrelated parent SITE. Keep original build diagnostics. The kit config imports the CJS URL helper normally and invokes it (`kit/emdash/pattern-emdash-astro-config.mjs:21-33`); there is no bare `require` defect established in that `.mjs`.

**P1, disposable offline build attempt:** copied `dev-build-astro/test/emdash-kit/site` twice to a temporary directory, excluding `.env*`, dependencies and generated output. Used the repository's existing dependency tree via a link, a minimal nonsecret environment, telemetry disabled, and `unshare -Urn bun --no-env-file run build`. Both unset-SITE and explicit-SITE cases exited 1 before config evaluation: `Cannot find module '@astrojs/cloudflare'`. The fixture has no installed dependency tree and the repository tree cannot supply that adapter. Neither emitted `require is not defined` or `SITE_URL_MISSING`. This is a blocked reproduction, not disproof of the report or proof that SITE alone makes the build pass. No dependency installation or network access was attempted.

**P2, real URL helper:** invoking the checked-in `site-url.cjs` with empty explicit environment objects throws `SITE_URL_MISSING`; supplying SITE returns the exact URL. This isolates the missing input, not the reported build stack trace. The complete kit build still needs proof with its own pinned dependencies. Earlier live evidence does not close that gap: `issues/closed/emdash-cms/emdash-build/emdash-launch/implementation/report.md:302` says fixture preparation supplied SITE and a setup-page liveness route before import.

## F7: setup readiness and content liveness are different sensors

The default home route requires imported entries and throws when absent (`kit/emdash/pattern-emdash-home-route.astro:33-49`). Bring-up currently probes `/` before its setup check (`D:2870-2877`), and claim/import follow only after bring-up returns (`L:656,711,777`). Requiring home 200 at that point measures content that has not yet been imported.

Use setup readiness before claim, with the Access headers and correct origin; run configured public-content liveness **after verified import and before removing Access**. Keep route meaning intact instead of permanently rewriting `liveness_routes` to the setup URL. `assertEmdashSetupReachable` currently checks setup-page HTTP 200 and absence of SITE refusal (`D:2741-2759`), but follows redirects by default. A redirected Access/login page returning 200 is not setup proof. Preserve the claim step's authenticated setup-status check (`L:693-709`) and prove the setup response/target rather than accepting any final 200. Keep current post-close setup-complete and login checks (`L:792-800`); they do not replace content liveness.

The cheapest local chain uses real kit setup/import/rendering with recorded external deployment/gate boundaries. Deliberate defects: missing imported home entry must fail the post-import check; a gate/login redirect must not pass setup readiness. Outside success must remain bound to the deployed Worker/commit, imported package digest and the probed origin, not merely a successful build or JSON receipt (`D:2868`; `L:777-783`).

## Q3: CSP ownership on /_emdash

**F8, the “every response” premise is false.** Installed EmDash is 1.0.1 (`node_modules/emdash/package.json:3`). Its auth middleware sets production CSP on successful bearer-auth downstream responses and the normal auth-handling branch (`E/middleware/auth.ts:304-338`). Earlier returns bypass those assignments: public setup/auth/health/media APIs (`:100-128,196-222`), plugin paths (`:225-237`), setup HTML (`:240-250`), public paths (`:253-255`), invalid tokens and CSRF/scope errors (`:262-303`). Setup middleware precedes auth and can redirect first (`E/integration/index.ts:363-364`; `E/middleware/setup.ts:55,73,80`). The outer finalizer adds X-Frame-Options when CSP is absent, **not a CSP** (`E/middleware.ts:519-545`).

Some responses have a stricter, different core policy: uploaded media gets `sandbox; default-src 'none'` and additional constraints (`E/routes/api/media/file/[...key].ts:82-89`; `media/asset/[id]/[filename].ts:41`). The wrapper currently replaces that too (`W:61-69`). This is not only missing registry/storage allowances on admin HTML.

| Option | Consequence |
|---|---|
| **O7 / requested (a): skip site CSP on the exact EmDash namespace** | Preserve each upstream policy, including media sandboxing. Responses that core leaves without CSP remain without CSP: notably setup HTML and early API/error responses unless their route sets its own. Wrapper-created redirects/410s on that namespace can also bypass core (`W:78-91`). Do not claim blanket CSP coverage. |
| **O8 / requested (b): merge site and core directives** | Needs a real policy decision. Intersection/multiple CSP policies can still block admin resources; union can weaken a core policy, especially sandboxed media. There is no universally correct string concatenation. It creates a second owner for core's changing requirements (`E/middleware/csp.ts:81-100`). |
| **O9 / requested (c): keep replacement** | Keeps a CSP header everywhere but discards core's admin allowances/form restriction and media sandbox. The site-only policy is not equivalent to the policies it overwrites (`W:69`; the core sources above). Reject. |

**D2:** prefer O7, explicitly accepting preservation of core's missing-CSP cases rather than claiming they are covered. If all setup/error HTML must keep CSP, settle that additional requirement before handoff; do not silently add a fallback policy or copy core's builder into the kit. Match `/_emdash` and `/_emdash/…`, not arbitrary `/_emdash-other` prefixes, retaining public site CSP and preview noindex (`W:61-72`).

Extend `dev-build-astro/test/emdash-kit/worker-response.test.ts:204-220`, which currently asserts the replacement using a stub. Cover preserved normal-admin CSP, preserved media sandbox, an upstream response with no CSP, namespace boundaries and unchanged public headers/noindex. That proves wrapper behavior only. Add a real pinned-core production-mode response case for setup/admin/media/error paths and a real admin/media browser session before claiming the reported UI effect is fixed. The stub deliberately injects its own CSP (`:42`) and cannot prove core coverage. The production wrapper and generated fixture `site/src/worker.ts` must move together through the existing kit publication path.

## D3: proof gates and leaf split

No outside mutation is authorized by this map brief. Before handoff of outside-call-dependent behavior, obtain recorded real proof, not invented provider replies, under cross-chart R3 (`framework-update-clean/slots/sysmap-merged.md:104`). Needed identities are registry account label/account ID, designated disposable Worker/tag and workers.dev origin, GitHub owner/repo ID/provider installation, build-token identity, requested D1 hint and project-local pinned Wrangler. These fields already have owners (`scripts/libraries/contracts.ts:6-20`; `L:503-519`; `D:2984-2996`). Never record secret values.

- **P3:** fresh EmDash connection/production trigger creation and first build, without prior static bring-up; rerun/response-loss reconciliation must prove no extra trigger/connection. The existing static source is useful code, not proof of the fresh EmDash path (`D:2978-2998`; `C:209,282`).
- **P4:** same candidate Worker: deploy inert placeholder, prove no setup surface and no later build can replace it, remove Access, rerun while reusing application resources. Include upload-success-before-record and claim-success-before-record crashes. D6 plus `L:823-831` requires this proof.
- **P5:** real `d1 create --location` on a disposable database using the intended pinned CLI, record requested/observed placement and delete/read back absent. Reuse that recording in both create-boundary tests. The live drill's existing FTS/search behavior remains covered by its owning suite, not rerun merely for an argv assertion (`T:339`; closed backup-real-layouts brief).
- **P6:** production core admin/media responses and browser behavior with the kit wrapper. Local production runtime may prove headers, while an actual configured storage/registry origin is needed to claim those cross-origin operations work (`E/middleware/csp.ts:81-100`).

Proposed leaves:

- **L1 first-launch provisioning:** #234, #236, #237. Own prospective preflight, SITE, fresh production-only repo wiring, setup-before-import and content-after-import checks across launch/deploy. Local kit build is currently unproven (P1), fresh provider wiring needs P3. Do not require an earlier static launch or expand into custom-domain cutover.
- **L2 launch recovery:** #235 and D6. Own inert artifact, deployment/protection evidence, close/rerun and crash reconciliation including background builds. Land after or with L1 because both change the bring-up lifecycle and share IDs. P4 is required before calling recovery supported.
- **L3 D1 location:** #239. Own config/type/prep/handoff persistence, both create commands, drill input/evidence and compatibility cases. Settle O4/O5/O6 and requested-hint versus original-snapshot semantics first. Coordinate overlapping deploy-core edits with L1. No open dependency on fleet-snapshot, which is merged.
- **L4 admin CSP:** #274. Own kit wrapper/fixture/tests and the explicit core-coverage decision. Independent of L1–L3 and must amend the old header-parity expectation cited by `worker-response.test.ts:204-216`, not keep two conflicting tests.

`emdash-live-adoption` remains a consumer of working fresh launch and recovery, with its own domain cutover/rollback proof (`issues/chart/emdash-live-adoption/CHART.md:3-16`). None of these local probes proves that separate cutover.
