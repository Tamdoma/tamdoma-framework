Review baseline: `origin/main` at `3b36f3f04bd359b09adc3c771ef599ce94af12ac`. Source line references below use that revision.

### F1 [fresh-bringup, launch-recovery, cache-proof] Resource names make the grant and Access absence checks incorrect

Evidence: each draft's `readiness.yaml:14,27,39` scopes resources and Access absence by the project name, and its stop line excludes resources not named exactly that name (`fresh-bringup:50`, `launch-recovery:48`, `cache-proof:47`). Actual prep derives D1 `<worker>-emdash`, KV `<worker>-emdash-session` and R2 `<worker>-emdash-media` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:441-443`). Access uses `emdash-gate-worker-<workerTag>` and `emdash-gate-<workerTag>`, not the Worker name (`scripts/libraries/access-gate.ts:105,187`). The production trigger is named `Deploy production` (`deploy-core.ts:3172`). A project-prefix Access scan can therefore pass with both resources still present.

Exact fix: scope the grant to one recorded project inventory: its Worker name/tag, derived D1/KV/R2 names and IDs, repo identity, connection UUID, trigger UUID and gate app/token IDs. Check absence against those IDs and actual derived names, including resources created before a failed record write. Keep other projects excluded. In all three cleanup contracts, specify the connection check as a second DELETE of the same UUID returning HTTP 404 **and code 12022**, as proven in `issues/chart/emdash-launch/forks/launch-order.md:30`, and include that result in final absence evidence. A generic connection GET or project-prefix scan cannot prove it.

### F2 [launch-recovery; all three cleanup paths] Quiescence omits pending states and permits a read/delete race

Evidence: `launch-recovery-draft/launch-recovery/brief.md:5,15,18` checks only `queued` and `running`, with no required post-trigger-deletion builds read. The client also treats `initializing` and `stopped` without a terminal outcome as pending (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts:131-136`). A read while the trigger still exists can miss a build started before deletion. All three readiness cleanup lists delete the trigger and then proceed to Access/Worker deletion without draining existing builds (`readiness.yaml:23-29`). An outstanding build can replace the recovery placeholder or recreate a cleaned-up Worker.

Exact fix: require trigger deletion and an empty trigger read, then a complete builds read proving every relevant build terminal by outcome. Pending or unknown states keep Access in place. Reconfirm the placeholder's serving version after quiescence and before closing Access. Test `initializing`, `stopped` without outcome, and a build appearing between the first read and trigger deletion. Cleanup must likewise prove builds terminal before deleting the Worker and its gate. Use bounded polling and record unresolved cleanup as a blocker, without inventing an unproven cancellation call.

### F3 [cache-proof] Supplying Builds IDs does not make the existing launch usable

Evidence: `cache-proof-draft/cache-proof/design.md:44` declares no dependency and proposes pre-supplying the connection and trigger. But `deploy-core.ts:3050-3057` still checks content liveness before claim/import, and `launch-core.ts:775` imports later. The fresh-bringup brief itself documents this first-launch failure at `brief.md:11`. Pre-creating an enabled trigger also conflicts with launch-order Taken (`issues/chart/emdash-launch/forks/launch-order.md:16,21`).

Exact fix: make cache-proof depend on fresh-bringup in design and `state.yaml`, and use its real launch wiring and sensor order. Remove the pre-created-trigger workaround. Otherwise this proof leaf must independently repair or bypass behavior explicitly owned by fresh-bringup before it can measure caching.

### F4 [fresh-bringup] The required D1 location has no implementation prerequisite

Evidence: `fresh-bringup-draft/fresh-bringup/brief.md:8` requires location `enam`, and `readiness.yaml:44` specifies `d1 create --location enam`. Design excludes the D1 location change at line 37 but declares no dependency at line 39. At the reviewed baseline, allocation calls only `d1 create <name>` (`deploy-core.ts:2786`), and launch's prep handoff has no location field (`launch-core.ts:538-565`).

Exact fix: add d1-location as a dependency and give the live fixture its supported location input. Require the allocation evidence to show `enam`. Do not satisfy this by pre-creating D1 outside the first-launch allocation path.

### F5 [fresh-bringup, launch-recovery, cache-proof] The fresh fixture lacks a bounded Worker bootstrap step

Evidence: the fresh brief requires no static bring-up and `builds: {}` (`brief.md:14`), but launch requires an existing Worker tag before opening Access (`launch-core.ts:522,578-579`). Fresh readiness lists Worker reads at line 42 but no initial Worker upload. G4c established a minimal Worker first (`issues/chart/emdash-launch/forks/launch-order.md:27`). The real bring-up also uploads the Worker and writes configured Worker secrets (`deploy-core.ts:2989-2993`), operations omitted from the fresh grant's explicit list and inherited by the other two leaves.

Exact fix: specify the fixture bootstrap: upload an inert Worker under the one granted name, obtain its tag, then run launch with empty Builds IDs. The bootstrap must expose no setup/admin mutation route and create no trigger. Include that upload, the real EmDash uploads, and any configured secret writes in the bounded operation inventory, with existing credentials only and cleanup through the same Worker inventory. This is fixture setup, not a second product deployment path.

### F6 [cache-proof] The unrelated-page assertion needs a dependency-independent control

Evidence: `cache-proof-draft/cache-proof/brief.md:5,15` requires an unrelated page to remain HIT for every edit, including menu and settings edits. The binding design says every CMS route reads menus (`design.md:10`) and requires whole-dependency evaluation. A different page URL is still affected by an edit to its shared menu or settings, so correct purge can fail the current criterion.

Exact fix: define affected pages from the dependency set for each edit. For shared-menu/settings cases, use an explicit fixture control cached by Workers Caching that does not read those dependencies, and keep that control outside lifetime verdicts. For entry-specific edits, identify a CMS page with no dependency on the edited entry. Record the control's pre-edit HIT/age and observe it before natural expiry. Do not call expected shared-dependency invalidation a purge failure.

### F7 [fresh-bringup, launch-recovery, cache-proof] The proof inventory omits the EmDash operations the leaves will execute

Evidence: fresh readiness names setup, claim and import at line 46, while its proof list records provider operations and D1 location. Cache readiness adds all admin edits at line 42, but its proof list covers the minimal cache Worker and provider operations, not those writes. Recovery inherits the same launch operations. G4c expressly proves a minimal Worker, not an EmDash launch. Existing relevant records are available: `issues/chart/emdash-cms/forks/editor-access.md:59-64` proves gated passkey claim and admin-token creation, `verification.md:53-58` proves gated import, `verification.md:59-65` proves content CRUD/publish/schedule and menu/settings writes, `seo-surfaces.md:36-40` records settings behavior, and `landing-hub.md:51-60` records redirect operations and their limits.

Exact fix: bind the actual launch and P1 operations to those proof records, including authentication, method/path, required revision fields and response expectations. Identify the concrete offer/variant and redirect-change calls used by the fixture and cite their recorded proofs. If a required call has no proof, mark that prerequisite unresolved rather than claiming the minimal cache probe covers it. Keep the new measurements (purge timing, scheduled publication, SWR and route outcomes) distinct from proof that the mutation interface can be executed.
