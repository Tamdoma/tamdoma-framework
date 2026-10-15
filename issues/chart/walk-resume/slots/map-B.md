# Slot B independent map

Inspected current main `176e96f2d3a3c4de2fbebd2dcb2bc8d9224c8a77`, 2026-10-15. Paths below are relative to `/home/ivan/Work/infra/tamdoma/framework`. I read the 28 seeds, named chart destinations and their relevant locks, current implementation, lessons and reference index. I did not read A or C return files, edit the repository, or run provider mutations. “Yes” means the cited mechanism exists in current source, not that I reproduced the consumer incident. Sizes include the necessary writer/reader alignment and focused verification.

## Per-report findings

F232 — **Yes. Large.** `.claude/skills/dev-build-emdash/scripts/launch-core.ts:209` uses the configured Worker, `:217` changes its runtime, and `:484` resolves that Worker's existing identity before opening the gate. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2480` emits empty routes and `:2489` deploys. There is no separate live-adoption target here. Simplest safe supported adoption is a separate candidate Worker with its own config and resources, acceptance before an explicit domain cutover, and retained old production for bounded rollback. Do not implement this by changing the live config early. The seed's domain Access exposure and domain-detachment consequences are hypotheses requiring Cloudflare proof, not established incidents. The original emdash-cms runtime lock assumes extension before go-live and one Worker. This new lifecycle needs an explicit amendment, not an implicit reinterpretation.

F233 — **Yes. Medium.** `dev-build-emdash/scripts/build-seed.ts:263` reads only the framework kit block map. `scripts/lib/block-mapping.ts:159` derives block identity from the row and `:161` deduplicates it, while build-seed maps components at `:543`. Merely extending the list is insufficient if two section designs share a role. Fold into emdash-convert-fit. Use a validated project-owned map with explicit block identity and renderer mapping, rejecting collisions before writes. Decide whether additions alone meet the actual sites or whether same-role renderer variants must be represented. Do not offer an untyped passthrough that claims editability without a valid EmDash schema.

F234 — **Yes. Small.** `dev-cf-workers-deploy/scripts/deploy-core.ts:2351-2353` starts the local build with no explicit SITE environment, while `:2399` expects SITE on the remote build and `:2485` calls the local builder without the URL. Pass the configured EmDash site URL into this build and set SITE in the child environment. Keep the original stderr. The claimed causal link to “require is not defined” has not been reproduced here and does not justify rewriting unrelated build errors.

F235 — **Yes. Medium.** `dev-build-emdash/scripts/launch-core.ts:635` records bringup started before the call, and `:804-809` refuses recovery whenever that record exists without claim/import. The original chart's final handoff explicitly chose D6 “placeholder redeploy, gate close, rerun” (`issues/chart/emdash-cms/CHART.md`, final handoff paragraph). Repair that supported recovery sequence, proving the placeholder before removing Access. Persist/reuse the existing gate through retries. A started timestamp cannot prove either deployment or absence of deployment. Never fix this by deleting the evidence or permitting unconditional gate closure. “Gate open” here means an Access application remains installed, not that anonymous access is allowed.

F236 — **Yes. Medium.** `dev-cf-workers-deploy/scripts/deploy-core.ts:2523-2526` requires an earlier repo connection, and `:2531` audits existing triggers. Static bring-up creates its missing trigger at `:2638`. Reuse the existing connection/trigger establishment operations for a fresh candidate Worker, with the same identity and recorded resource ownership. Validate configuration before gate/resource mutation. This is needed for F232's candidate topology. It also exposes that configuration refusal currently occurs after `:2489` has already deployed.

F237 — **Yes. Small.** `deploy-core.ts:2551` probes `/` by default. `launch-core.ts:637` finishes bring-up before setup claim at `:672` and subsequent import. First boot should use the existing setup readiness check (`deploy-core.ts:2556`) and require content-route liveness after verified import. Do not globally replace normal liveness routes with the setup route, which would hide later content failures.

F238 — **Yes, deliberately absent capability. Medium.** `integrations/formspark/provision-run.ts:208-216` reports recipient differences without applying them. `:110` compares live settings with the receipt through `settings.ts:62`. The formspark-api chart locks provision reruns to recorded settings and explicitly leaves existing-site migration outside scope. Add an explicit update operation for supported writable settings, using the existing client, read-back, and receipt writer. Keep provision's create/verify semantics. “Any field” must be narrowed to the provider's mutable fields, not every response property. Existing receipt drift needs an explicit desired-state decision, not automatic dashboard overwrite.

F239 — **Yes for missing placement, unproven for reported latency. Small to medium.** `deploy-core.ts:2293` and `admin-emdash-fleet/scripts/run-restore-drill.ts:213` create D1 without a location. Carry a project-owned location hint through both creation paths. Do not hardcode US placement for every site or infer it from the operator. Cloudflare documents request-local placement by default and that a hint is not a guarantee: https://developers.cloudflare.com/d1/configuration/data-location/ (checked today). Existing-database migration is separate from future allocation and must not be silently included. Coordinate the drill half with emdash-fleet-snapshot, not the unrelated unattended timer chart.

F240 — **Partly, with multiple distinct mechanisms. Medium to large in total.** `hooks/infrastructure/phase-actor.ts:469-475` trusts the persisted phase name/index and permits null entry time. `:707` selects by index. A version-change reconciliation command is needed, matching a unique named phase against the effective blueprint including extensions, with refusal for removed/ambiguous phases. Do not use arbitrary re-entry to disguise migration.

The gate path defect is still clear: `hooks/posttool/skill-completion.ts:970-975` keeps project_path raw, `:1003` sends it to the published-build reader, and `:1042-1043` sends other string bindings raw. Normalize declared path inputs through the existing repo-path resolver at the boundary, and validate required gate inputs before dispatch. Do not strip leading slashes from arbitrary strings or real OS paths indiscriminately.

Acceptance is not wholly missing: `hooks/infrastructure/enforcement/rules/verification-gate-failure.ts:36-38` and `:62-64` already admit accepted-current findings, and `residue-triage.ts:441-457` checks freshness. But `skill-completion.ts:278-307` turns a fresh failing gate run into failure evidence and skips completion, and the gate runner sets `failed = true` on failures without an acceptance decision (`:1393`, also script failures). Route completion through the same accepted-current disposition. A full pass already clears a gate's findings (`:1398`, `:1478`, `hook-state-tracking.ts:1370-1398`). The narrower unresolved case is a new failing run replacing an old binding error, not “no findings ever clear.” Replace the current finding set per gate/phase/run while retaining history. Consumer records are needed to explain accepted findings that still failed admission. The report's npm Bun shadowing and cwd-sensitive CSP check remain separate, low-confidence observations, not proven roots of these four mechanisms.

F241 — **Yes for missing lifecycle entry, host behavior needs proof. Medium.** `hooks/pretool/pretool-skill.ts:375-381` opens declared-output authority. A source search finds no other caller of `openDeclaredOutputAuthority`; its definition is `pretool/declared-output-window.ts:16`. Typed slash commands bypass this Skill pretool path. Do not infer a dispatch later from an arbitrary log write. Simplest option is to reject handoff-bearing user slash invocations before work and direct the agent to dispatch. Native support instead needs one validated, deduplicated registration/completion entry shared by both host invocation paths. Preserve skill-fork-lifecycle's per-worker completion lock. A real installed-host probe is needed before choosing a hook for early rejection or registration.

F242 — **Yes for metadata, partly for matching claim. Medium.** `render-paragraph-coverage/scripts/lib/data-extractor.ts:158-165` has a short skip-key list that excludes neither images nor treatment/source structures; `:168-184` recursively treats remaining strings/numbers as text. Replace structural metadata scanning with the existing content/schema-owned visible fields, retaining captions or other real prose. `coverage-core.ts:23-24` uses `matchSentence`, whose `mockup-paragraph-coverage/scripts/lib/matcher.ts:13` requires a normalized substring. The corpus already uses structured DOM text (`mockup-extractor.ts:11`), so separate elements alone do not prove failure. A missing colon or different text join is plausible. Prove an actual label/body fixture, then normalize the supported semantic split without accepting missing body text or arbitrary reordered fragments.

F243 — **Partly. Small.** `test-verify/scripts/meta-plan-summary.js:5,66` delegates to `_shared/libraries/meta-slice/meta-mapping.js`. That module's `splitMarkdownRow` at `:9` splits every pipe, including escaped pipes. Its detail parser merges by normalized route (`:34-40`), so the specific “16 extra rows” is not proven by source alone. Repair the shared escaped-cell parser and give the recognized summary table authority over page membership, with detail blocks enriching matching rows only. Preserve any supported detail-only input format explicitly. Obtain the consumer mapping to establish whether route spelling or table identification caused duplication.

F244 — **No for the requested alternative diagnostic on current main.** `_shared/libraries/page-measure.mjs:23` defines the clone/install instructions and `:505` includes them when blepsis cannot spawn. `:488` separately names the managed-Chromium installation step. `finished-site-review/site-capture.ts:23` uses this adapter. Missing dependency installation remains expected by browser-core-path's PATH/external-tool lock, not an omitted package.json dependency. Close as covered after a narrow missing-blepsis diagnostic proof, or route a failing diagnostic back to that owner. Do not vendor blepsis or overlap live test-scratch/browser-socket-runtime. No code change is justified from the old-release report alone.

F245 — **Yes. Small to medium.** `dev-build-astro/subroutines/finalize/forms-declaration.md:22-25` unconditionally declares both outputs, but `:55` explicitly writes nothing for zero forms and `:79` leaves offers untouched without offer_slug. Make the output contract represent those permitted cases once and have parity and completion consume it. Preserve the existing zero-form/no-file behavior and single writer. Do not emit fake forms/offers files to satisfy verification. Since form_entries is discovered by reading a log, merely adding an offer_slug variant does not solve the zero-entry case.

F246 — **Yes. Small.** `csp/scripts/write-policy.ts:136-142` grants only the action origin, `:148-155` grants unpkg for both script and fetch, and baseline `:41-46` has no form-action self. Add the Botpoison API fetch contribution and same-origin form redirect contribution for declared forms. Fold into form-uploads' existing botpoison-csp fork, with the redirect addition explicitly recorded. The csp-authority chart already assigns Botpoison delivery to form-uploads. No new general CSP compiler or project-origin hardcoding is needed. Browser proof must include challenge and actual redirect, not just a header string.

F247 — **Yes. Small to medium.** `dev-build-astro/scripts/generate-status-pages.mjs:269-270` reads pre-existing page data, `:317` imports StatusPanel only if present, and `:330` otherwise emits inline content. Make the generator create/use the missing reusable component under the locked project-layout archetype, and name the actual data producer before generation. Do not weaken architecture Check 2. The comment-triggered head warning is a separate scanner detail that needs the generated fixture to confirm. This repairs the form-status-archetypes outcome, not a new status-page design fork.

F248 — **Yes for action marker, partly for shown-field complaint. Medium.** `design-create-compositions/scripts/lib/candidate-binding.js:859` always treats action literals as link targets and `:869-873` rejects a non-URL provider marker. Define a provider/form identity before provisioning and resolve it to a URL before final built-form verification. The smallest change may recognize the already-used marker at the pre-provision design stage only, with the build still required to contain the real endpoint. Never exempt “formspark” from final link/action validation. Separately `dev-build-astro/scripts/lib/composition/section-contract.js:135-147` checks every shown field at entry[field]. That is wrong for a sanctioned prop projection, but a declared shown subheadline which never renders is itself stale composition data. Inspect and correct the producer contract, then validate resolved props rather than blindly allowing missing fields. Do not label all reported SECTION_FIELD_EMPTY findings false positives.

F249 — **Partly, with a material contradiction. Medium pending source.** `integrations/lens/index.ts:12,32,40` registers pull but not pull-asset. However `integrations/lens/commands/pull-asset.ts` DOES NOT EXIST on this main. `rg --files integrations/lens` finds only commands/pull.ts for pull, and `git show 76b36b75f:integrations/lens/commands/pull-asset.ts` fails because that object is absent locally. Therefore the seed's proposed three-line registration would introduce a broken import. Obtain the consumer command or its accessible source commit, review it against the current Lens client and artifact scoping, then register and ship it. Do not classify as a ready one-line fix or fetch arbitrary consumer credentials to recreate it.

F250 — **Yes. Small.** `.github/workflows/release-branch.yml:39` removes only issues from the snapshot index. The updater's protected set (`admin-factory-update/scripts/run-factory-update.ts:297-302`) does not exclude .github, and its owned set at `:325-340` includes release paths. Remove this specific internal workflow from snapshot publication, preserving consumer CI generally. Ensure already-installed copies are retired by normal update ownership, including a consumer that already deleted the file locally. Excluding every .github file from the updater would strand the existing copy and could remove useful shipped workflows from future ownership.

F251 — **Yes. Small to medium.** `dev-cf-workers-deploy/scripts/libraries/contracts.ts:101,269` requires string zone_id and `deploy-core.ts:401` copies it. Model no-zone explicitly in prep/persistence and require a real zone at the first operation that needs one, before DNS mutations. Reject new sentinels instead of inventing a long-lived sentinel normalization layer. A narrow migration for existing bad persisted values may be necessary. Fold into workers-deploy-run.

F252 — **Yes. Small.** `dev-build-astro/scripts/extract-template-family.ts:389-391` emits FAQ items without heading. `:301-305` strips emphasis before splitting only colon/em dash. Set FAQ heading and split a supported leading bold title before stripping markup. Verify actual structured output and rendered text with FAQ, bold lead-in, existing colon form and plain unsplit text. Keep the fix in extraction, not downstream components.

F253 — **Yes. One-line guidance fix.** `test-audit-technical-seo/libraries/schema-structured-data-guide.md:202` lists MedicalSpa. Opening https://schema.org/MedicalSpa returned 404 today. Remove the invalid example. Do not substitute MedicalClinic for every spa or automatically rewrite deployed client entities. Entity choice still follows the business facts. A broader live vocabulary validator would be a new feature outside this seed.

F254 — **Yes for header loss, mixed secondary observations. Medium.** `dev-cf-workers-deploy/scripts/deploy-core.ts:634-638` emits name/date/assets without the custom main, and `csp/scripts/write-policy.ts:380` overwrites all of _headers with a CSP-only block. Carry preview exclusion and security headers through one declared owner and preserve them across prep/review/go-live. Prefer supported host-scoped asset headers for static delivery rather than retaining arbitrary custom Worker code, but prove the actual review and Worker-generated response paths too. Cloudflare's header docs distinguish asset responses from Worker-generated responses: https://developers.cloudflare.com/workers/static-assets/headers/ (checked today). The output_dir complaint is already covered by workers-deploy-run's explicit off-route note: repo-relative meaning is locked, descriptions need alignment. YAML comments are a separate low-priority preservation request, not a cause of the SEO exposure and not a reason to redesign persistence in this chart.

F255 — **Yes, intentional old boundary now causing a new failure. Medium.** `run-factory-update.ts:755` uses null installedTree without marker, `:325-340` then owns only incoming files, and `:368-370` skips absent incoming paths. After marker installation, formerly unknown retired paths remain unknown. Do not delete every .claude file absent upstream. The prior first-adoption lock explicitly forbids trusting main history or operator-selected markers (`issues/chart/legacy-update-adoption/forks/first-adoption.md`, Carries and Taken). First prefer retirement of exact path/mode/blob tuples proven by the already-trusted published-release history. If the old files are only provable from main history, stop at a reported cleanup plan until the operator deliberately changes that trust boundary. Include a repair path for already-marker-stamped consumers, or the fix serves only future adopters.

F256 — **Yes. Small.** `hooks/pretool/pretool-skill.ts:228` calls the effort guard, `effort-guard.ts:97-98` rejects a null pin, `skill-registry.ts:451-457` returns null without both fields, and `workflow/scripts/contracts-verify.ts:386-387` rejects effort without context:fork. Fold into script-lane-effort, same defect as #192. Match the existing context:fork contract, not a new lane:script exemption. Keep missing pins blocked on forked workers and remove contradictory repair advice at pretool-skill.ts:71.

F257 — **Yes for omitted exports, partly for sufficiency of remedy. Medium.** `integrations/seo-spider/shared.ts:158-177` omits Images:All and content/pagination/JavaScript exports, and requests Security:All. Adding tab names alone cannot prove capture of per-URL headers or rendered JavaScript. Define the needed consumer data columns and crawl configuration, then prove them with the installed Screaming Frog version and same-run provenance. Preserve seo-crawl-evidence's approved-profile/run-binding locks. This extends audit input coverage beyond #218/#219, not a duplicate schema/PSI leaf. No live crawl or export-name proof was run for this map.

F258 — **Yes. Small to medium.** `landing-pages/blueprints/advertising-landing-page.md:14-17` begins with manual, non-checkpoint project-init. `admin-select-blueprint/SKILL.md:80` enters index zero by default. `hooks/posttool/posttool-core.ts:136` requires a matching phase skill, `hook-state-checkpoint.ts:217` arms only manual checkpoints, and `workflow/scripts/advance-phase.ts:749-753` requires a completed dispatch. Remove the pseudo execution phase if setup is already completed by initialization/selection, entering info-gathering directly. If project-init owns real remaining work, make that a real system completion operation instead. Do not broadly auto-complete every manual phase or add a generic skip bypass. Preserve explicit handling of consumers currently parked at project-init.

F259 — **Yes. Small to medium.** `write-draft-landing-copy/SKILL.md:21` requires wireframe_path and `:163,201` assumes a wireframe. The advertising blueprint explicitly makes copy prep produce sequencing instead (`advertising-landing-page.md:497,531,1355`). Give prep the actual upstream campaign/business inputs and execution the section sequence produced by prep. Align the routed input manifests and body instructions together. Do not add a fake wireframe producer or just make the field optional while leaving execution dependent on it.

## Proposed outcome ownership

G1 — Extend existing **script-lane-effort** with #256 and the matching admin-status symptom from #240. No new fork beyond its existing guard predicate, which prior non-fork effort semantics strongly constrain.

G2 — Extend existing **workers-deploy-run** with #251 and #254's static preview/security-header behavior plus output_dir documentation. Destination remains a safe prep-through-review deploy. Keep arbitrary custom Worker preservation and YAML comment round-tripping outside this outcome unless specifically chosen.

G3 — Extend existing **emdash-convert-fit** with #233. Conversion must preserve the site or refuse before writes, including role/renderer incompatibilities.

G4 — New **emdash-first-launch-recovery**, #234/#235/#237. Observable outcome: a converted site launches through protected setup and content import, or has a safe repeatable recovery. F235 restores locked recovery rather than reopening Access timing.

G5 — New **emdash-live-adoption**, #232/#236. Outcome: an already-live static site stays live while an independently prepared EmDash candidate is accepted and cut over. G4 and G3 block its final proof, not necessarily its independent implementation units.

G6 — New **emdash-database-location**, #239. Outcome: creation uses recorded audience placement consistently. Coordinate restore-drill edits with existing emdash-fleet-snapshot. Do not fold it into emdash-fleet-unattended, whose outcome is host/timer execution.

G7 — New **formspark-settings-update**, #238. This is outside the locked create/verify provision capability, not a defect requiring silent changes to provision.

G8 — Split #240 into **blueprint-update-reconcile** and **gate-completion-consistency**. The latter owns path binding, current finding replacement and accepted-current completion. Existing phase-lifecycle/split-phase-gates decisions remain binding. Separate deliverables are justified because safe state migration and gate completion can each be proven independently.

G9 — New **user-skill-entry**, #241. Either supported host entry or reliable refusal before work. It must reuse skill-fork-lifecycle completion, not build another completion pipeline.

G10 — New **render-text-coverage**, #242 plus the resolved-prop portion of #248 if confirmed as a framework defect. Outcome: real displayed content losses fail and metadata/projection differences do not. #252 is a separate extraction repair, though shared fixtures can exercise their chain.

G11 — New **meta-mapping-read**, #243. One correct plan row per declared page from the writer's supported mapping format.

G12 — #244 is **covered by locked browser-core-path work** on current main. Verify the specific diagnostic before closing. No install automation chart.

G13 — New **forms-declaration-output-contract**, #245. Zero-form and offer-bound runs verify exactly their applicable outputs. Preserve prior single-writer and no-empty-file behavior.

G14 — Fold #246 into **form-uploads/botpoison-csp**. If upload policy decisions delay it, hand off the independent form submission/CSP repair first under that destination without making uploads a prerequisite.

G15 — #247 is **repair of form-status-archetypes**. The promised generator should pass the architecture it is required to follow. Do not reopen project-layout selection.

G16 — New **form-intent-binding**, #248 action-marker portion. Outcome: a declared form passes design checks before provisioning and resolves to a real checked endpoint before build completion.

G17 — New **lens-pull-asset-shipping**, #249, held on missing source evidence. Not registration-only on this main.

G18 — New **consumer-release-boundary**, #250. Internal release automation never ships and already-installed copies retire normally.

G19 — New **template-content-projection**, #252. FAQ headings and supported bold lead-ins survive extraction.

G20 — New **schema-type-guidance**, #253. Small settled correction after source verification.

G21 — New **legacy-retired-file-cleanup**, #255. Trust-boundary fork must be explicit because the requested deletion exceeds what the markerless updater currently owns.

G22 — New **seo-audit-input-coverage**, #257. Preserve same-run evidence and truthful missing-data status from seo-crawl-evidence.

G23 — New **blueprint-initial-entry**, #258. Setup-complete blueprints can reach the first actual work phase without a fabricated dispatch.

G24 — New **landing-copy-inputs**, #259. Campaign inputs produce section sequencing, then copy execution consumes it. G23 blocks full fresh-walk proof, not all implementation.

## Material decisions for the operator

D1 — Live EmDash adoption: separate candidate plus explicit cutover (recommended), or in-place maintenance window. Candidate adds temporary resources and a rollback/retirement obligation but removes setup/import exposure from the live Worker. In-place is smaller but interruption and acceptance edits reach production. Existing one-Worker pre-go-live lock does not answer this new scenario.

D2 — Custom conversion: support project-owned schema/renderer mappings (recommended for the stated preserve-design goal), or refuse unsupported sites with a full fit report. Supporting mappings needs stable identities and collision rules across updates. Refusal is smaller but does not deliver the requested CMS for the reported site. Neither option may silently map every component sharing a role to the first renderer.

D3 — Legacy cleanup trust: use only exact known shipped tuples (recommended first), or expand the trusted ownership source to verified historical main commits. The first preserves current locks but may leave some old files needing an explicit cleanup review. The second can remove more legacy files but risks classifying project-owned/modified files as framework files. Do not let --overwrite decide ownership.

D4 — User slash skills: reliably refuse handoff-bearing user invocations before execution (smallest recommendation), or support native lifecycle entry. Refusal keeps one dispatch path but requires the agent's Skill permissions to work. Native support preserves user convenience but needs host-specific identity and duplicate-completion proof. Do not ship a late log-write rejection as the “refuse up front” option.

D5 — Existing form settings: explicit update with previewed desired changes (recommended), or make every provision rerun reapply desired input. Explicit update adds one command but avoids recipients changing during ordinary build verification. Reapply is convenient yet changes the locked idempotence meaning and can overwrite dashboard corrections. The current provision lock favors explicit update.

D6 — Deployment headers: declare and generate the required asset-host rules with preserved security headers (recommended for static sites), or preserve arbitrary custom Worker entry behavior. The latter protects more custom applications but greatly expands the deploy contract and clashes with review wrappers. The former must still prove Worker-generated/review responses because _headers does not cover those universally.

D7 — Database placement: explicit project hint applied to future allocations and drills (recommended), or inferred geographic defaults. Explicit is stable across operator machines and CI but requires a meaningful input. Inference saves an input but can place a multi-region or ambiguous business incorrectly. Existing database migration is an additional requested outcome, not implied by adding a creation hint.

Other proposed changes repair an existing contract and should not consume operator decision rounds unless new evidence changes their scope. In particular, empty declarations, SITE propagation, FAQ headings, invalid schema examples and context:fork effort semantics do not need preference questions.

## Lifetime pitfalls and what removes them

R1 — Fixing one writer while another reader still assumes the old shape recreates failures. Prove the real chain for forms declaration → parity → completion, composition → extraction → rendered coverage, and headers → prep → review → go-live. Lessons on scoped inventories and optional-route liveness apply directly.

R2 — Acceptances must neither disappear on an equivalent recheck nor excuse a different build. Bind findings and acceptance to stable evidence identity, use one accepted-current evaluation for admission and completion, and replace current findings only within the right gate/phase/run. Preserve audit history separately.

R3 — Retrying partially executed launch can leak gates/resources or expose setup. Record owned provider IDs, reuse them, and prove safe recovery including interruption between mutation and receipt. A timestamp alone is insufficient. Never close Access solely because the local build failed.

R4 — A preview noindex patch in a custom Worker disappears on config regeneration. Put the required policy in the declared generated deployment contract and prove every served response class. Do not append a manual headers file after each compiler run.

R5 — Blanket metadata skips or fuzzy text matching can hide real missing copy. Match supported visible-field/projection semantics and include a negative fixture with body text genuinely removed.

R6 — “Full” SEO export can still omit data when crawl settings never collected it. Test the consumer's actual columns and capability/profile state, carry run provenance, and keep missing distinct from clean. Export list membership alone is not evidence.

R7 — Files missing from the new release are not automatically framework-owned. Exact proven old ownership, preservation of local edits, previewed removal and already-adopted repair remove the dangerous delete-all shortcut.

R8 — Tests that run full generators or lifecycle hooks in this checkout can mutate unrelated tracked files or commits, as current lessons warn. Use isolated consumer fixtures for progression/updater tests and do not run live proof commands merely to classify these seeds.

## Delivery order and dependencies

A1 — First unblock workflow entry and update distribution: script-lane-effort, blueprint-initial-entry, gate-completion-consistency, consumer-release-boundary. Gate normalization/acceptance fixes unblock many current runs. Legacy cleanup begins with its trust decision and must not rush destructive work.

A2 — In parallel deliver small independent output fixes: template-content-projection, meta-mapping-read, schema-type-guidance, forms-declaration-output-contract, form-status generator repair and Botpoison CSP. They require no new cloud architecture. Browser #244 can be verified/closed without waiting for these.

A3 — Land landing-copy-inputs and form-intent-binding so resumed builds can actually proceed. User-skill-entry requires a host proof first. Blueprint-update-reconcile needs old-version fixtures and must not guess at ambiguous phase migrations.

A4 — Repair first EmDash launch before proving live adoption. Database placement should be chosen before allocating the new candidate. Fresh trigger establishment, conversion compatibility and safe launch/recovery are real dependencies of the cutover proof. Domain cutover and rollback need disposable provider proofs before client mutation.

A5 — Workers-deploy-run header/no-zone changes and settings-update can proceed independently, with provider/browser proofs scoped to their operations. SEO input coverage needs the installed crawler/profile evidence. Lens pull-asset waits on its missing implementation source, not on unrelated integration work.

## Explicit uncertainty and scope boundaries

U1 — #249 contradicts main: the claimed command is absent, not merely unregistered. Its cited commit is unavailable locally. This is the strongest reason not to classify every report as a trivial upstream port.

U2 — #240 is not evidence that all acceptance logic is absent. It exists and checks freshness. Consumer state and receipts are necessary to distinguish stale acceptance from a reader defect. Full-pass clearing also already exists.

U3 — #242 element splitting and #243 extra-row counts need the actual consumer inputs or minimal reproductions. Source proves metadata traversal and escaped-pipe splitting, not those exact reported totals.

U4 — #244's requested install instructions are already present. Missing blepsis, missing managed Chromium and the live socket-runtime leaf are different conditions.

U5 — #239's three-second latency and manual FTS/index migration are reporter evidence, not framework reproduction. A placement hint is not a guaranteed region. Existing live database migration stays out of a creation-only fix.

U6 — #232's Access/custom-domain and empty-routes consequences are planning hypotheses. Candidate topology avoids relying on them, but exact cutover and rollback behavior still requires proof. No live client migration was authorized or performed by this map.

U7 — #254 YAML comment preservation and #240 npm Bun/cwd-CSP observations should remain recorded as separate unverified intake details. Do not silently expand their parent fixes to include parser rewrites or package-manager changes.

U8 — Prior handed-off outcomes are not automatically open work. F235, F247 and the #240 gate semantics are contract repairs. F244 appears delivered. F238 and F255 request capabilities beyond prior explicit boundaries and cannot be dismissed as duplicates merely because related chart names exist.
