# Opening map B

Blind review, 2026-10-19. Framework HEAD `c71f316ec937efa3739b8ac2e8ecf6f1863dc313`; inspected product files have no working-tree diff. Blepsis HEAD `bab86d5d6b22bbe6344d99d3f0b65e6fb4d54332`. No other slot's file read. Only this return written.

Evidence convention: repository `path:line` citations are **better-than-training**, inspected 2026-10-19, unless labelled otherwise. Reports in each chart's `INTAKE.md` are **operator-placed** evidence, not independently reproduced customer runs. Recommendations and proposed questions are B's inference. The brief settles chart order, lifecycle route, fixture substitutes for absent reporter projects, and pending outside-call grants. Standing design source: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`, read 2026-10-19. External documentation was checked 2026-10-19. No paid launch, provider mutation, or customer-account probe performed.

## C1 satellite-audit-blockers (#306–309)

**F1 verified in source.** `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:349` rejects the calibration placeholder still shipped in `.claude/workspaces/seo/satellite-network/examples/satellite-network-config.example.json:164`. Its sample default remains 5 (`:176`), while `audit-core.ts:365` requires every present kind. `:1300` applies SEO floors without an indexing-policy distinction. `:1683` casts optional `site.region`; `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts:80` dereferences it, although `:87` supplies the shared geography resolver. These verify mechanisms, not the claim that every network always fails.

**Q1 forks.** Numeric overlap default versus a real calibration phase: an arbitrary 0.3 can misclassify content, while calibration adds a prerequisite nobody currently owns. Ask what corpus establishes acceptable overlap. Fixed larger sample versus deriving the minimum from the sampler's actual required pages: fixed counts break when kinds grow. Ask whether configured size means minimum coverage or hard budget. Exempt all detected noindex pages versus only intentionally nonindexable kinds: broad exemption lets accidental noindex hide SEO defects. Preserve every other floor and reject unintended noindex separately. Region resolution is already settled by the shared helper.

**R1 lifetime/proof.** Test shipped config, six/seven-kind sites, intentional and accidental noindex, and inherited/overridden regions at the real audit boundary. A fresh local Lighthouse run must establish pinned-version scoring; [Chrome's indexing audit](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/) confirms noindex affects SEO, not that every score necessarily falls below 90. No provider-account operation is inherent.

**D1 shape/dependencies.** One network-build outcome with independently checkable repairs. Coordinate config/default changes with C3: editing config also changes identity seeds. Do not solve calibration by silently mutating an already-bound config.

## C2 completion-evidence-gate (#303, #305)

**F2 verified restriction.** `.claude/hooks/infrastructure/effort-evidence.ts:359` records every async Agent/background Bash launch; `.claude/hooks/scripts/recheck-completion.ts:245` rejects any such legacy transcript. `.claude/hooks/infrastructure/hook-state-tracking.ts:1189` requires handback for every auto-mode stop. Customer histories remain unavailable.

**D2 already settled, now challenged.** `issues/chart/dispatch-records/forks/terminal-evidence.md:52` explicitly excludes legacy async launches because a child outlived a successful handback. It is A's prior chart decision, not an operator decree. Do not remove that protection merely because #303 requests replay. [Anthropic's hooks reference](https://code.claude.com/docs/en/hooks#subagentstop) describes workers that use handback conditionally; it does not establish universal availability. The intake's binary-condition explanation remains unverified.

**Q2 forks.** For #303, permit correlated completed Bash notices before the worker's terminal evidence, or retain refusal and provide an honest supported recovery. Ask which record proves task identity, completion order, success/failure and no later resume. Extending this to Agent descendants is a different obligation. For #305, establish actual per-run capability or adopt a terminal-stop rule independent of mandatory handback. Absence of a call does not prove absence of the tool; a DONE log alone does not prove terminality. Keep effort, outputs, failure/HALT and exact-attempt checks.

**R2 lifetime/proof.** Fixtures must cover wrong worker/session/task, notification after stop, failed shell, live child, resumed worker and duplicate replay. Fresh Claude Skill-fork launches under the consuming settings/version need a paid grant and captured hooks/transcripts. Public docs cannot replace that proof.

**D3 shape/dependencies.** Two independently checkable leaves sharing one terminal-evidence contract and existing completer. Shared files alone do not order them. Revisit dispatch-records' decision explicitly; fixtures replace missing reporter repos, not live tool-contract proof.

## C3 satellite-config-evolution (#302, #304)

**F3 verified.** `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json:37` still says no upgrade exists at version 0.6.0. `:333` forbids extra drip keys and `:342` requires the new inline list. Commit `dda95eaaaa4512eff8916e4b188d5ec999dcb654` removed four keys without a version bump. `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:282` refuses invalid configs. `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:525` hashes config and `:532` checks the ledger; audit `identityBindingFor` at `audit-core.ts:1682` independently hashes it. `network-plan.ts:605` selects one client URL and `:916` passes it to every allocator. Schema site/override objects (`:875`, `:1105`) have no target field.

**Q3 forks.** Read old configs compatibly without rewriting hash-bound bytes, or migrate and regenerate/rebind the complete dependent artifact set. Compatibility must still enforce the old banned-domain policy; accepting old keys while ignoring their referenced policy is unsafe. Migration risks partial updates and changed deterministic draws. Ask which in-flight stages must resume without regeneration and where the legacy policy file comes from.

**Q4 fork.** Put the optional target on the site or existing override surface, with one precedence rule. Avoid two writable authorities. Ask whether targets may cross origin and whether this changes backlink routing only or schema/provider identity too. `.claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts:380` independently expands `client.primary_site`; audit origin comparisons at `audit-core.ts:1651` and `:1836` need explicit treatment.

**R3 proof/shape.** Split migration compatibility from per-site routing. Prove old fixture continuation with unchanged bindings, then a ten-site/five-target plan through link consumers. No outside call inherent. C1 shares config and audit files; C9 shares provider planning, but neither implies a mandatory dependency. Resolve migration semantics before introducing another schema change.

## C4 media-range-seek (#311)

**F4 present mechanism, runtime reproduction pending.** `.claude/skills/dev-cf-workers-deploy/kit/media-range.mjs:71` returns from `pull` after discarding one pre-window chunk without emitting anything; `:176` pipes into workerd's fixed-length stream. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1392` probes only `bytes=1-`. Existing local tests use an 8,208-byte asset (`test/media-range.test.ts:133`); the larger cancellation test requests the beginning (`:195`). Existing live machinery at `test/live/media-range-live.ts:190` already has bounded/open/suffix cases and a 624,577-byte fixture (`:40`). Inspect its preserved results before assuming no multi-chunk coverage exists.

**Q5 fork.** Continue reading inside one pull until emitting/closing versus replace the pump with another streaming primitive. Buffering the whole file invites Worker memory failures and contradicts the original streaming choice (`issues/chart/video-range/CHART.md:9`). Ask what actual ASSETS chunk boundaries and cancellation semantics caused the stall. Prefer the smallest demonstrated streaming repair. [Cloudflare's Streams guidance](https://developers.cloudflare.com/workers/runtime-apis/streams/) supports bounded-memory streaming; it does not by itself prove this root cause.

**R4 lifetime/proof.** A real workerd case must cross multiple chunks before the first returned byte, then assert exact bounded/open/suffix bytes and Content-Length, including EOF and cancellation. A small suffix fixture can remain entirely inside one chunk. Extend deployment verification so a broken mid-file reader cannot pass.

**D4 shape/operations.** One regression outcome including its deployment detector. Reuse existing local/live machinery. Live proof needs an approved disposable Worker deployed through real prep, review on/off where wrappers differ, authenticated deletion and absence verification. Earlier video-range grants are evidence, not automatically this chart's grant. No dependency on C5 despite shared Cloudflare identity.

## C5 fleet-watch-cron (#300)

**F5 verified surface, unverified cause.** `.claude/skills/admin-emdash-fleet/kit/fleet-watch/worker.ts:27` exports `buildSend`, `:120` exports `runWatch`, and `:161` supplies a default scheduled handler. `WatchEnv` at `:20` is type-only and disappears at runtime. `.claude/skills/admin-emdash-fleet/test/plan-watch.test.ts:4` imports helpers from the entry module. The intake's before/after deploy is first-hand operator-placed evidence, not a controlled causal proof. [Cloudflare's scheduled handler](https://developers.cloudflare.com/workers/runtime-apis/handlers/scheduled/) documents default-handler dispatch; it does not say every named function suppresses cron.

**Q6 fork.** Move reusable logic to a module with a default-only entry, or first repair another deployment/schedule defect if controlled comparison disproves the export hypothesis. Moving helpers removes an unnecessary runtime export surface cheaply, but could leave the actual scheduling fault. Ask for deployed bundle, effective entrypoint, compatibility date, trigger read-back and scheduled-event history for both revisions. Keep scheduling, delivery and alert deduplication as distinct observations.

**R5 lifetime/proof.** `.claude/skills/admin-emdash-fleet/scripts/run-watch-install.ts:22` schedules every ten minutes and `:25` already allows an hour of observation. [Cron changes may take 15 minutes to propagate](https://developers.cloudflare.com/workers/configuration/cron-triggers/). Manual invocation proves handler execution, not scheduled delivery. Compare controlled deployments, observe an actual cron, then prove one scoped alert and repeat deduplication. Preserve existing delivery semantics.

**D5 shape/operations.** One outcome. Live proof requires Worker, R2 fixture contents, approved sender/recipient and explicitly authorized test email, with cleanup of Worker, triggers, objects and any disposable bucket followed by authenticated absence reads. C4 shares credentials only. Existing install polling is useful machinery; do not invent a new runner or touch production alerts to reproduce.

## C6 blepsis-legacy-guard (#299)

**F6 verified at newer HEAD.** `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs:105` checks the selected destination's migration marker, `:114` accepts an existing destination, then `:115` checks the fixed global legacy directory even for an unrelated explicit override. `.claude/skills/dev-build-emdash/test/spine.test.ts:12` selects a potentially nonexistent `bc-sp` directory. Blepsis `README.md:43` documents this refusal as intended, so this is a contract correction, not merely a forgotten conditional. No legacy files were recreated in the user's home.

**Q7 fork.** Exempt an explicitly isolated runtime from unrelated legacy-state checks while retaining its own migration-marker check, or remove legacy refusal globally. The first preserves default-runtime migration protection; the second can silently abandon an old profile. Ask whether an override equal to the canonical destination still represents migration intent, and whether callers deliberately use overrides as migration destinations. Precreating the test directory bypasses the symptom but leaves every fresh-runtime caller exposed.

**R6 lifetime/proof.** Use isolated HOME/runtime subprocess fixtures for legacy profile, render entries, residue-only state, explicit fresh override, default destination and an unfinished selected migration. Assert legacy contents remain untouched. If successful browser launch is a criterion, use existing blepsis launch tests rather than treating a guard-only pass as launch proof. Installed package adoption must be checked separately from source repair.

**D6 shape/operations.** Prefer one blepsis leaf with framework spine confirmation; a framework leaf is needed only if a separate consumer change remains. No outside account operation is inherent. Keep real browser profiles intact. This is independent of the other nine charts and of the intake's unrelated workerd RPC failure. Blepsis unit/integration runtime and migration tests already exist under `tests/`.

## C7 custom-page-unit (#301)

**F7 verified producer/consumer gap.** `.claude/skills/arch-create-ia/kit/architecture-template-physical-location-business.md:39` emits a CUSTOM services hub. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:694` gives URL-specific mappings precedence but its table at `:696` has no remaining CUSTOM mapping. `:715` also enumerates output directories. The skill's unit dispatch table (`.claude/skills/write-content/SKILL.md:232`) lacks a custom unit. Correction to intake: `kit/contracts.md:67` currently declares `unit_type: string`, not an explicit enum.

**Q8 fork.** Add a scoped custom/hub unit, or map these pages to an existing unit whose contract actually fits. Reusing service-page can invent a service promise for an organizational hub; an unconstrained catch-all invites incoherent writing and masks unknown IA types. Ask what `/services/`, `/gallery/` and bespoke landing pages must contain and which existing spec fields describe that intent. Preserve URL-keyed About/Contact/legal precedence and keep CUSTOM composition layout distinct from IA TYPE: `arch-create-ia/SKILL.md:298` describes a separate composition vocabulary.

**R7 lifetime/proof.** Follow one hub from IA through prep, unit dispatch, manifest completion and downstream output discovery. Test that recognized core URLs retain their existing unit and unrelated unknown types still refuse. Derive sections from the existing wireframe/spec contract rather than inventing another structured inventory. Update actual dispatch/output consumers, not just the prose mapping row.

**D7 shape/operations.** One writing-coverage outcome, not an updater rewrite. A changed model-facing prep/unit contract needs a recorded real consumer run under standing design. If no valid recording or covering paid-launch grant exists, the door must list that need before handoff. No customer-account operation inherent. No dependency on the satellite charts.

## C8 formspark-key-refresh (#312)

**F8 verified.** `integrations/formspark/provision-run.ts:187` reads the current public key, but `:293` assigns it only to newly created entries. Existing ready entries can skip protection work at `:342`; pending entries become ready at `:350` without replacing their key. `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md:166` carries the receipt key downstream. The stale-key path exists for pending-to-ready as well as already-ready entries.

**Q9 fork.** Synchronize requested entries to the current key or refuse key drift with an actionable result. Synchronizing fixes stale output but cannot establish that the provider's secret matches; refusing prevents a silent claim but needs a supported recovery. Ask what `protection: ready` promises and which observation establishes pair matching. [Formspark's own instructions](https://documentation.formspark.io/setup/spam-protection.html) require the public key on the site and the corresponding secret in the dashboard. GET reporting `BOTPOISON` alone establishes provider selection, not the pair. Avoid claiming stronger verification than available.

**R8 lifetime/proof.** Cover ready and pending receipts, rerun idempotency, unrelated-entry preservation and actual generated form-key output. Decide when a key change invalidates prior protection evidence and what happens if subsequent provider work fails. Never rewrite unrelated forms or expose secret keys.

**D8 shape/operations.** One receipt-consistency outcome. Real proof needs one throwaway form and a known second key pair, a dashboard secret update prerequisite if no supported API can perform it, repeated provision through the current CLI and authenticated cleanup. If acceptance promises matched usable protection, include an authorized real challenge/submission and inspect its result, with quota/email effects stated. API scope alone does not authorize these effects. No dependency on C7's content writing.

## C9 citation-bot-check (#310)

**F9 verified.** `.claude/skills/arch-discover-providers/scripts/build-pools.ts:149` has only three bot-check tokens; `:156` lowercases the title and `:157` checks those substrings. Thus the reported 2xx title passes this rejection function. `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md:33` repeats the same incomplete rule. The original four URLs are absent, so their live behavior is not reproducible from intake.

**Q10 fork.** Add the observed title token within the existing rule, or change the rejection contract into a broader interstitial detector. Broader body/redirect/provider classification increases false positives and scope. Ask whether titles such as an article discussing browser checks should be accepted and whether provider-branded evidence is required. Recommend the bounded observed defect, with case-insensitive behavior matching current semantics. Do not promise all future CAPTCHA variants are detectable by title.

**R9 lifetime/proof.** Drive the real build CLI with a valid observations fixture containing the observed title and assert `POOLS_SOURCE_REJECTED`, then an ordinary citation succeeds. Include the chosen false-positive boundary explicitly. Writer instructions and checker must describe one rule; a duplicated token list needs an agreement check or a single authoritative reference under standing design. A check that only snapshots token spelling would not prove rejection behavior.

**D9 shape/operations.** One source-acceptance outcome. No account operation inherent. If the brief names `probe-source.ts --url`, prove that exact invocation against a controlled HTTP fixture before the build; it need not repeatedly fetch a third party's CAPTCHA. A fresh model-facing discovery proof needs a covering grant if required by the final criterion. C3 shares provider-planning surfaces but no current artifact or ordering dependency is established. Invalid frozen pools from old runs require an explicit operator decision before any re-freeze or regeneration.

## C10 declined-guide-publish (#296)

**F10 verified source gap.** `.claude/skills/arch-create-analytics-config/kit/templates/implementation-guide.md.j2:74` starts the general import sequence, which ends at preview (`:79`). Publish appears only in offer-specific prose (`:86`). `subroutines/output/write-deliverables.md:124` names this template; `subroutines/apply/declined-import.md:182` explicitly excludes rewriting the guide. Consequently the repair belongs in the guide producer/template, not a new API action in the declined branch.

**D10 settled scope.** `issues/chart/analytics-apply-declined/CHART.md:22` records operator choice 1b on 2026-10-17 to file this separately. Keep that split. [Google's publishing instructions](https://support.google.com/tagmanager/answer/6107163?hl=en-gb) establish that workspace changes require publication to activate.

**Q11 fork.** Specify a complete general manual import/confirm/preview/publish sequence and target public-ID check, or retain a separate client publication handoff. The latter preserves a human boundary but must name who publishes and when; otherwise the reported dead end remains. Ask which saved public-ID sink the client compares and whether unrelated workspace changes must be separated before publishing. Container API IDs and public `GTM-…` IDs are different values; `{container_id}` alone cannot establish a public-ID check.

**R10 lifetime/proof.** Check both ordinary and offer guides for meaningful instructions, actual ID substitution, correct order and absence of unresolved placeholders. Do not introduce API calls into the declined path. Because the guide is model-written, use the existing consumer output path and standing-design recording rule, not just a literal template-text assertion.

**D11 shape/operations.** One guide-delivery outcome. No live GTM mutation is inherent in editing instructions. If the contract additionally promises validated console behavior, list the required isolated container, publisher role and publication grant before promising that proof. Preserve offer-specific evidence separately. No dependency on the other nine charts.
