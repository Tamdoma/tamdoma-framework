# Implementation report: check-defect-statements

Base: 4eb9edec683936980a17d0847b046959c891e41b (AKROGON_BASE, unchanged. Fetches at pass start and after wave 2 showed origin/main still at 4eb9edec6, so no refresh moved the branch.)
Initial implementation head: d6a0270eeffbc35b2de66cd39d44a5c89fa18715
Current repaired head: 58e84cfea1fe18cef770a4da7d8bdcbbf3cc390c
Mode: subagents. Wave 1 ran U1, U2 and U3 together, and wave 2 ran U4 and U5 together. A wrote this report (U6) and the session-lease statements.

## Commits

| Commit | Unit | Content |
|---|---|---|
| 26184ca0c | U5 test-file part (landed before the plan) | Comments above the repo-invariant test cases |
| 13deac020 | U1 | Header comments in 10 rule files |
| af1039bfa | U2 | Comments beside block sites in 4 hook files |
| 7d7c0b20c | U3 | Statements appended to 37 gate `description` strings |
| 64539519c | A | Comments at the `leaseAdmission` refusals in `pretool-skill.ts` |
| d7e3171bd | U4 | Comments beside 23 finding kinds and on the contracts-verify blocking collectors |
| d6a0270ee | U5 | Header comments in 6 repo-invariant scripts |

## Changed files and reasons

Every edit is a comment, or text appended to a gate `description`. No condition, message, argument, assertion or JSON key changed (criterion 3).
- `.claude/hooks/infrastructure/enforcement/rules/{browser-path-policy,checkpoint-gate,context-embed,handoff-schema,manifest-enforcement,parallel-execution,pending-halt,phase-sequence,user-phase-gate,verification-gate-failure}.ts` (D2). The one deleted line is an old purpose sentence in `context-embed.ts`, now covered by the new statement.
- `.claude/hooks/pretool/{pretool-skill,pretool-read,pretool-bash-lease}.ts`, `.claude/hooks/index.ts` (D3)
- `.claude/skills/{dev-build-astro,dev-build-emdash,dev-create-pitch,arch-create-analytics-config,design-create-design-system}/verification-gates.json` (D4)
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts`, `.claude/workflow/scripts/contracts-verify.ts` (D5, D6)
- `.claude/hooks/scripts/{verify-bun-pin,scan-skill-shape,scan-section-shape-alignment}.ts`, `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts`, `.claude/skills/_shared/libraries/secret-env/scripts/{verify-secret-env,verify-secret-env-index}.ts` (D6)
- Four test files in 26184ca0c (D6). Each carries a `Test-Change` trailer.

Docs: none affected (plan).

## Checks and statements (criterion 1)

The full statement text lives at each location. Rows here are the statement in short form, prevented outcome first, then the accepted variation.

### 1. Enforcement rules (header comment, `.claude/hooks/infrastructure/enforcement/rules/`)

| Location | Prevents | Accepts |
|---|---|---|
| browser-path-policy.ts `browser-path-policy` | A spawn driving a browser through a browser/chrome/playwright/puppeteer/cdp-named skill instead of blepsis | `blepsis`, `claude-in-chrome` |
| checkpoint-gate.ts `checkpoint-stopped` | Any skill running after the operator chose Stop | Every spawn after RESUME |
| checkpoint-gate.ts invalid selection | Phase order judged against phases from an invalid extension selection | A selection that resolves |
| checkpoint-gate.ts `checkpoint-ambiguous` | A multi-phase skill matched to the wrong phase and slipping the gate | The same skill with phase or scope named |
| checkpoint-gate.ts `checkpoint-gate` | A later-slot skill running before operator approval | Spawns in the gated slot or earlier |
| context-embed.ts `context-not-embedded` | A unit shipping neutral-tone copy when brand voice was provided but not embedded | A context input the handoff did not provide |
| context-embed.ts `context-embed-spec-unreadable` | The embed check skipped on an unreadable unit spec | No unit_spec_path |
| handoff-schema.ts `argument-kind-invalid` | Running a skill whose argument kind is unknown | `argument-kind: positional` |
| handoff-schema.ts `handoff-missing` | A handoff skill starting without its inputs | The path as the Skill argument |
| handoff-schema.ts `handoff-invalid` | Running on a missing or non-JSON handoff | Any path resolving to JSON |
| handoff-schema.ts `handoff-schema-invalid` (whole validator) | Starting on a handoff that fails validate-handoff-schema | Warnings only |
| manifest-enforcement.ts `manifest-path-outside-spec` | A file outside .spec/ standing in as the manifest | A symlink whose real path is under .spec/ |
| manifest-enforcement.ts `manifest-not-found` / `-read-error` / `-parse-error` | Running against a missing, unreadable or malformed manifest | Extra top-level keys |
| manifest-enforcement.ts `unit-not-found` | Running a unit_id the manifest lacks | Any list position |
| manifest-enforcement.ts `unit-not-pending` | Re-running a done, running or failed unit | `pending` in any case |
| parallel-execution.ts (validator codes) | 10+ items in one sequential agent, or a batch skill skipping its parallel lane | A one-shot override |
| pending-halt.ts `pending-halt` | Later skills running without inputs a prior skill halted on | Every spawn once cleared |
| phase-sequence.ts (declaration) | A handoff naming an undeclared phase, or an invalid selection | Direct-mode handoffs |
| phase-sequence.ts (sequence) | A phase before earlier phases are done or skipped, outside a revision, or under contradictory reset | A return to an earlier phase |
| user-phase-gate.ts `user-phase-gate` | A skill producing operator-supplied user-phase inputs | The main session filling them |
| user-phase-gate.ts `extension-selection-invalid` | Skills running with an unresolvable phase actor | Unavailable phase state (fail-open) |
| verification-gate-failure.ts gate finding | Building on a phase whose gate failed | A re-run of the failed skill |
| verification-gate-failure.ts checker complaint | Spawns while a triaged complaint is unresolved | An accepted, current disposition |
| verification-gate-failure.ts `effort-failure` | Later spawns after a pinned skill ran at the wrong effort | Unverified effort entries |

### 2. Hook blocks outside the engine (comment above each refusal)

| Location | Prevents | Accepts |
|---|---|---|
| pretool-skill.ts:runAdmission effort guard | A skill launching under a model or effort other than its pin | An inline skill with no pin |
| pretool-skill.ts:runAdmission host version | A fork on a Claude Code version where ordered `!` context pages are unproven | Any stamp at or above 2.1.280 |
| pretool-skill.ts:runAdmission resume dispatch | Dispatch after compaction with a missing, stale or mismatched resume-state | admin-create-resume-state, or a dispatch once not awaiting resume |
| pretool-skill.ts:runAdmission retired dispatch | A handoff writing a retired design | The selected artifact, or paths outside the retired set |
| pretool-skill.ts:runAdmission log collision | Overwriting a finished run's log that posttool completes from | A log with any other result (retry) |
| pretool-skill.ts:runAdmission fail-closed catch | Launching unchecked when enforcement, state writing or output directory creation throws | An output directory outside the repo root, skipped with a warning |
| pretool-skill.ts:main invalid input | A framework Skill call skipping admission on unparsable stdin | Valid input |
| pretool-skill.ts:main fail-closed catch | Launching unchecked when registry, normalizing or lease admission throws | A swallowed lease refresh failure |
| pretool-skill.ts:leaseAdmission `owned-by-other` | Two sessions orchestrating one workspace and advancing the same phase state | Takeover after LEASE_IDLE_MS, and the owner's own dispatches |
| pretool-read.ts:main business read | A batch worker writing copy from a business file outside its source_paths | Main-session reads, and subagents with no live read window |
| pretool-read.ts:main large artifact | The orchestrator pulling a whole large deliverable into context | Files at or under the threshold, or TAMDOMA_ALLOW_ARTIFACT_READ=1 |
| pretool-bash-lease.ts:main selection writer | A fork recording a mockup selection, which retires the other variants | The main session, and a fork running any other command |
| index.ts:preWriteValidation fork scratch | One fork overwriting another fork's scratch files | Writes under its own agent folder or outside scratch |
| index.ts:preWriteValidation selection fields | An agent edit changing selection fields without the checked writer | Other fields, and a new state.md |
| index.ts:preWriteValidation orchestrator work | The main session hand-writing a skill deliverable, or a fork writing outside its outputs or writing binary | Writes under .spec/orchestrator/, .spec/patches/, .spec/config.md |
| index.ts:preWriteValidation progression tuple | An agent edit moving blueprint or phase fields past the progression writers | Other fields, and a new state.md |
| index.ts:preWriteValidation validator loop | A write landing past the first validator refusal | A profiled check made warn-only |
| index.ts hook invalid input | A Write/Edit skipping validation on unparsable stdin | Valid input |
| index.ts hook fail-closed catch | A Write/Edit landing unvalidated when setup or a validator throws | A swallowed lease refresh or exists probe |

### 3. Blocking gate entries (appended to `description`)

| Location | Statement |
|---|---|
| `.claude/skills/dev-build-astro/verification-gates.json #default-404` | Prevents a missing or meta-refresh 404 page that turns every bad URL into a redirect, and a 404 page that search engines index or that claims a canonical URL. Accepts robots tokens in any case and order, such as `NOINDEX, follow`. |
| `.claude/skills/dev-build-astro/verification-gates.json #composition-coverage` | Prevents approved sections or written data keys from silently dropping off a built page because no data file, section reference or binding carries them, plus disclaimer copy inside narrative fields and hero H1s that repeat the same entry's eyebrow label. Accepts metadata keys such as `meta`, `seo`, `slug` and `title` that no section renders. |
| `.claude/skills/dev-build-astro/verification-gates.json #data-granularity` | Prevents the site from shipping a JSON file over 200KB to visitors, and a central bundle such as `src/data/pages.json` that holds every page's content in one file instead of one file per route. Accepts index files under `src/data`, which only warn. |
| `.claude/skills/dev-build-astro/verification-gates.json #architecture-compliance` | Prevents source patterns that ship a broken page while the build still succeeds, such as `.slice(0, n)` truncating approved copy, an external font `@import url()` that Tailwind v4 drops silently, or a sitemap finalizer that differs from the framework pair. Accepts literal text in page files, which Check 5 reports as a warning only. |
| `.claude/skills/dev-build-astro/verification-gates.json #markdown-leak-dist` | Prevents visitors from seeing raw markdown such as `**bold**`, stray comment markers or authoring notes like TODO in published page text. Accepts the same tokens inside script, style, pre and code blocks, such as a code sample. |
| `.claude/skills/dev-build-astro/verification-gates.json #h1-meta-content` | Prevents an indexable page from shipping with no visible H1 or with several, so search engines get no single page heading. Accepts noindex routes with no H1, such as a thank-you page. |
| `.claude/skills/dev-build-astro/verification-gates.json #motion-coverage` | Prevents sections that shipped CSS hides for a reveal animation from staying invisible because no observer script ever adds the visible class. Accepts elements without `data-animate`, whose hidden states this check does not read. |
| `.claude/skills/dev-build-astro/verification-gates.json #sitemap-shape` | Prevents a sitemap or head tags that send search engines to URLs other than the built site's real addresses, such as a wrong host, a listed noindex page, or a canonical pointing at another path. Accepts a split sitemap or extra sitemap artifacts, which are review findings only. |
| `.claude/skills/dev-build-astro/verification-gates.json #page-map` | Prevents a `.page-map.json` that misses or invents routes, which makes render-coverage pairing and the EmDash crawl compare skip a page or check the wrong one. Accepts entries whose `data_file` or `template` is null. |
| `.claude/skills/dev-build-astro/verification-gates.json #archetype-intent` | Prevents a thank-you or form-error page from being indexed by search engines, or from vanishing from the build while the manifest still lists it. Accepts any robots content that contains noindex, such as `noindex, nofollow`. |
| `.claude/skills/dev-build-astro/verification-gates.json #nav-closure` | Prevents an indexable page that no navigation reaches, and a navigation link to a page the build never produced, which sends visitors to a 404. Accepts an orphan page listed with a reason in `.navigation-closure-intent.json`, and a project with no `_navigation-spec.json`, where closure is not asserted. |
| `.claude/skills/dev-build-astro/verification-gates.json #consent-lifecycle` | Prevents a site from granting analytics or ad storage before consent in consent-required regions, or from starting denied with no control that ever grants, so analytics records nothing. Accepts a build with no analytics output and no config. |
| `.claude/skills/dev-build-astro/verification-gates.json #analytics-id-presence` | Prevents a site going live with a placeholder ID, a malformed ID or the wrong provider's loader, so the configured analytics account receives no traffic. Accepts a build with no analytics config and no loader on any page. |
| `.claude/skills/dev-build-astro/verification-gates.json #schema-conformance` | Prevents a page from shipping JSON-LD that drops a planned entity, leaves a template token unfilled or references an @id the page never defines, so search engines read broken structured data. Accepts two ld+json blocks or an unbound @graph on one page, which are review findings only. |
| `.claude/skills/dev-build-astro/verification-gates.json #script-execution` | Prevents a site whose HTML carries a valid analytics ID but whose container never runs in a browser, for example because the loader request fails, so no data is recorded. Accepts a project with no analytics config or no declared container, which the gate reports as noop. |
| `.claude/skills/dev-build-emdash/verification-gates.json #default-404` | Prevents the EmDash site from answering bad URLs with a redirect stub, or with a 404 page that search engines index or that claims a canonical URL. Accepts robots tokens in any case and order, such as `NOINDEX, follow`. |
| `.claude/skills/dev-build-emdash/verification-gates.json #markdown-leak-dist` | Prevents visitors from seeing raw markdown such as `**bold**`, stray comment markers or authoring notes like TODO in published EmDash page text. Accepts the same tokens inside script, style, pre and code blocks, such as a code sample. |
| `.claude/skills/dev-build-emdash/verification-gates.json #h1-meta-content` | Prevents an indexable EmDash page from shipping with no visible H1 or with several, so search engines get no single page heading. Accepts noindex routes with no H1, such as a thank-you page. |
| `.claude/skills/dev-build-emdash/verification-gates.json #page-map` | Prevents a page map that misses or invents routes, which makes the crawl compare skip a page or compare the wrong one. Accepts entries whose `data_file` or `template` is null. |
| `.claude/skills/dev-build-emdash/verification-gates.json #archetype-intent` | Prevents a thank-you or form-error page from being indexed by search engines, or from vanishing from the crawl while the manifest still lists it. Accepts any robots content that contains noindex, such as `noindex, nofollow`. |
| `.claude/skills/dev-build-emdash/verification-gates.json #nav-closure` | Prevents an indexable page that no navigation reaches, and a navigation link to a page the crawl never found, which sends visitors to a 404. Accepts an orphan page listed with a reason in the closure intent, and a project with no `_navigation-spec.json`, where closure is not asserted. |
| `.claude/skills/dev-build-emdash/verification-gates.json #schema-conformance` | No recorded defect. See criterion 2 for the refusal and missing recommendations-path binding. |
| `.claude/skills/dev-build-emdash/verification-gates.json #consent-lifecycle` | Prevents a site from granting analytics or ad storage before consent in consent-required regions, or from starting denied with no control that ever grants, so analytics records nothing. Accepts a build with no analytics output and no config. |
| `.claude/skills/dev-build-emdash/verification-gates.json #analytics-id-presence` | Prevents a site going live with a placeholder ID, a malformed ID or the wrong provider's loader, so the configured analytics account receives no traffic. Accepts a build with no analytics config and no loader on any page. |
| `.claude/skills/dev-build-emdash/verification-gates.json #data-granularity` | Prevents the site from shipping a JSON file over 200KB to visitors, and a central bundle such as `src/data/pages.json` that holds every page's content in one file. Accepts index files under `src/data`, which only warn. |
| `.claude/skills/dev-build-emdash/verification-gates.json #sitemap-shape` | Prevents EmDash from serving its own per-collection sitemaps beside the kit's one flat sitemap.xml, and a sitemap whose per-collection URL count differs from the page-entry map, so search engines get duplicate or missing URLs. Accepts a split sitemap or extra sitemap artifacts, which are review findings only. |
| `.claude/skills/dev-build-emdash/verification-gates.json #motion-coverage` | Prevents sections that shipped CSS hides for a reveal animation from staying invisible because no observer script ever adds the visible class. Accepts elements without `data-animate`, whose hidden states this check does not read. |
| `.claude/skills/dev-build-emdash/verification-gates.json #script-execution` | Prevents a site whose HTML carries a valid analytics ID but whose container never runs in a browser, so no data is recorded. Accepts a project with no analytics config or no declared container, which returns noop without starting a server. |
| `.claude/skills/dev-build-emdash/verification-gates.json #emdash-seed` | Prevents a setup seed that EmDash accepts but cannot use, such as a block type with no renderer, which fails the page render, or select options as `{value,label}` objects, which break seed writes. Accepts a `site` collection with `routable: false` and `admin.quickCreate: false`. |
| `.claude/skills/dev-build-emdash/verification-gates.json #emdash-queries` | Prevents pages that keep serving stale menus or site settings after an editor publishes, because the route read them without tagging its cache, and unbounded listings or per-entry fetches inside loops. Accepts site settings read through `loadSiteSettings`, which returns its own cache hint. |
| `.claude/skills/dev-build-emdash/verification-gates.json #emdash-compare` | Prevents the EmDash site from going live when any route differs from the approved static build in text, headings, images, links, forms, scripts or head tags, or shows prose the static build never had. Accepts differences the normalizer removes, such as origin hosts, JSON-LD key order and collapsible whitespace. |
| `.claude/skills/dev-create-pitch/verification-gates.json #markdown-leak-dist-pitch` | Prevents the client from seeing raw markdown such as `**bold**`, stray comment markers or authoring notes like TODO in the published pitch page. Accepts the same tokens inside script, style, pre and code blocks. |
| `.claude/skills/dev-create-pitch/verification-gates.json #pitch-motion-mount` | Prevents a pitch page whose reveal sections never appear because no page or layout mounts the motion observer, and animation that ignores a viewer's reduced-motion setting. Accepts the observer mounted in either a page or a layout, and the motion.css import with or without `layer(components)`. |
| `.claude/skills/dev-create-pitch/verification-gates.json #pitch-motion-coverage` | Prevents pitch sections that shipped CSS hides for a reveal animation from staying invisible because no observer script ever adds the visible class. Accepts elements without `data-animate`, whose hidden states this check does not read. |
| `.claude/skills/arch-create-analytics-config/verification-gates.json #analytics-apply-output` | Prevents the phase from passing when the operator chose apply but the GTM container was never configured or published, so the site's container has no tags to fire. Accepts a declined GA4-direct run or an offer-import run with no outputs.json. |
| `.claude/skills/arch-create-analytics-config/verification-gates.json #offer-import-verify` | Prevents a GTM console import from deleting or changing tags, triggers or variables that existed before it, including another offer's, or from adding resources the import file never planned. Accepts differences in volatile fields such as IDs, fingerprints and container version. |
| `.claude/skills/design-create-design-system/verification-gates.json #satellite-tokens-schema` | Prevents image bootstrap from reading brand colors from a tokens.yaml other than the canonical 05-design-system file, or from one that fails the satellite token schema. Accepts a tokens path that is a symlink resolving to the canonical file. |
| `.claude/skills/design-create-design-system/verification-gates.json #token-contrast` | Prevents tokens.yaml from shipping a palette edited after its contrast stamp, or a declared background without a full set of body, heading, muted, link and inverse text colors. Accepts a light-only or dark-only theme, which checks just that one scheme. |

### 4. contracts-verify finding kinds (comment beside each `CoverageFindingKind` member)

| Kind | Prevents | Accepts |
|---|---|---|
| missing-section | A blueprint with no Phase Contracts section | The section at any position |
| malformed-row | A broken table skipped silently | Backticked cells |
| unknown-phase | A row naming an undeclared phase | Non-phase targets for hook or script kinds |
| unclassified-phase | A phase in no table | No Blocking with a reason |
| overclassified-phase | A phase in two tables | Several rows in one table |
| unknown-enforced-by | A layer the matrix cannot verify | The six values |
| unknown-blocks-at-kind | An unlocatable block point | The six values |
| enforced-by-mismatch | A layer claiming to block where it never runs | Deliverable verification at a phase or checkpoint |
| evidence-not-on-disk | Moved or deleted evidence | A leading slash |
| evidence-predicate-fail | Wrong-layer evidence, or a script framework:verify no longer runs | Integration command scripts |
| non-canonical-canonical-evidence | Citing a non-owner file | The owner path with a leading slash |
| duplicate-failure-code | A failure code that cannot be traced to one contract | Distinct codes across blueprints |
| unresolved-source-artifact | A source path that does not exist | `-`/`-`, or a `handoff:` token on test-verify |
| unresolved-consumer-artifact | A consumer path that does not exist | `-`/`-`, or a `runtime:` token on test-verify |
| paired-artifact-mismatch | Half a boundary recorded | `-` on both sides |
| empty-artifact-cell | A blank cell passing as recorded | `-` |
| sibling-advisory-missing-issue-slug | An unfollowable sibling deferral | Non-sibling advisory rows |
| sibling-advisory-missing-promotion-criterion | A sibling advisory left advisory forever | "promotion criterion:" in any case |
| no-blocking-row-missing-reason | An empty No Blocking reason | Any non-blank reason |
| parallel-barrier-missing | A later phase starting after only one parallel sibling | A barrier on any later phase |
| phase-route-missing | A missing route that inject-context refuses at dispatch | Batch or route-less skills |
| phase-route-unknown | A route key context-build refuses at dispatch | Declared keys |
| phase-mockup-route-missing-publish | No mockup reaching the client review link (incident e9e8fa5df) | `default`, or a `pull`/`resolve` override |

### 5. Repository-invariant checks in `cheap`

Contracts-verify collectors, with each refusal described below.

| Location | Statement |
|---|---|
| `.claude/workflow/scripts/contracts-verify.ts:collectHandoffInputDeclarations` | Prevents a subroutine declaring `handoff` in inputs.required, inputs.optional or a variant's required list, which asks the orchestrator for an inputs.handoff key that handoff validation refuses as a nested envelope. Accepts step text that reads handoff.inputs.* or handoff.outputs.* fields. |
| `.claude/workflow/scripts/contracts-verify.ts:collectLiveSingularSubroutineReferences` | Prevents a live doc or script under .claude selecting work from a singular subroutine field on the handoff or its inputs mirror, which the handoff no longer carries since selection moved to route, so the reader gets nothing. Accepts the plural word and the handoff.route field. |
| `.claude/workflow/scripts/contracts-verify.ts:checkLogFactsContractFreshness` | Prevents writers following a committed contract doc that no longer matches the renderer the log reader enforces. Accepts a renderer change committed together with the regenerated doc. |
| `.claude/workflow/scripts/contracts-verify.ts:verifyContractsDetailed` | The skill-dependencies staleness check prevents handoff drafting and handoff-resolver reading required inputs and canonical paths from a skill-dependencies.yaml that no longer matches the skills. Accepts a file that differs only in its generated # header or last_updated line. |
| `.claude/workflow/scripts/contracts-verify.ts:collectSkillFrontmatterFindings` | Frontmatter does not parse: prevents a SKILL.md whose model, effort, lane and routes no loader can read. Accepts any parseable block, even one with no optional keys. |
| `.claude/workflow/scripts/contracts-verify.ts:collectSkillFrontmatterFindings` | disable-model-invocation: prevents the harness refusing the orchestrator's Skill-tool call before any hook runs. Accepts the key absent. |
| `.claude/workflow/scripts/contracts-verify.ts:collectSkillFrontmatterFindings` | lane other than script or fork: prevents a lane value the orchestrator has no dispatch path for. Accepts lane absent, which means fork. |
| `.claude/workflow/scripts/contracts-verify.ts:collectSkillFrontmatterFindings` | lane: script outside SCRIPT_LANE_SKILLS: prevents an unaudited skill being run by the orchestrator as bare Bash calls with no worker. Accepts lane: fork on any skill. |
| `.claude/workflow/scripts/contracts-verify.ts:collectSkillFrontmatterFindings` | libraries.required without context_loading.mode conditional: prevents a skill injecting its whole library set into every route. Accepts an empty libraries.required list. |
| `.claude/workflow/scripts/contracts-verify.ts:collectSkillFrontmatterFindings` | effort without context: fork: prevents an inline effort pin the host never applies, so the skill runs at session effort while claiming otherwise. Accepts effort on a forked skill. |
| `.claude/workflow/scripts/contracts-verify.ts:collectSkillFrontmatterFindings` | forked skill with model but no effort: prevents a forked worker running on its pinned model at whatever effort the session has. Accepts an inline skill that pins model alone. |
| `.claude/workflow/scripts/contracts-verify.ts:checkVerificationGatesFile` | File does not parse: prevents advance-phase reading the skill as having no required gates, so its blocking gates are skipped at phase close. Accepts a file with no gates array. |
| `.claude/workflow/scripts/contracts-verify.ts:checkVerificationGatesFile` | Gate with both routes and phases/phase: prevents the GATE_BINDING_CONFLICT halt skill-completion raises at the end of a real run. Accepts a legacy gate with only phases or phase. |
| `.claude/workflow/scripts/contracts-verify.ts:checkVerificationGatesFile` | Malformed routes list: prevents a non-array value hitting the same GATE_BINDING_CONFLICT halt, and an empty list binding the gate to no route, so it never runs. Accepts a gate with no routes key. |
| `.claude/workflow/scripts/contracts-verify.ts:checkVerificationGatesFile` | Route not declared in the skill's routes map: prevents the GATE_ROUTE_UNDECLARED halt at completion, and a gate that no dispatch route can match. Accepts any declared route name. |
| `.claude/workflow/scripts/contracts-verify.ts:collectEffortOracleFindings` | missing-model / model-mismatch: prevents a skill running on the session's model or a tier the oracle does not assign. Accepts claude-sonnet-5-5 where the oracle names it for that skill. |
| `.claude/workflow/scripts/contracts-verify.ts:collectEffortOracleFindings` | missing-effort / effort-mismatch (forked skills): prevents a fork running at session effort or at a tier other than its decided one. Accepts an inline skill with no effort. |
| `.claude/workflow/scripts/contracts-verify.ts:collectEffortOracleFindings` | non-medium-without-basis: prevents a fork moving off medium with no operator decision or paired-check record. Accepts medium on an unlisted fork. |
| `.claude/workflow/scripts/contracts-verify.ts:collectEffortOracleFindings` | slot-worker-pin-mismatch: prevents a batch worker rendered in a slot whose model or effort differs from the worker's own, so it runs at the slot's tier. Accepts a worker whose pin equals its group's slots. |
| `.claude/workflow/scripts/contracts-verify.ts:collectEffortOracleFindings` | slot-group-pin-divergent: prevents one pool group mixing pins, so a worker's tier depends on which slot is free. Accepts groups pinned differently from each other. |
| `.claude/workflow/scripts/contracts-verify.ts:collectEffortOracleFindings` | worker-pin-matches-no-group: prevents a worker that no slot group can render at its pin. Accepts a pin matching any one group. |
| `.claude/workflow/scripts/contracts-verify.ts:collectEffortOracleFindings` | template-pin-mismatch: prevents new skills scaffolded from _template inheriting a non-default pin. Accepts a trailing # comment on the pin line. |
| `.claude/workflow/scripts/contracts-verify.ts:collectEffortOracleFindings` | stale-oracle-entry: prevents an oracle entry for a renamed or deleted skill, which leaves the renamed skill on default expectations. Accepts entries for skills that exist. |
| `.claude/workflow/scripts/contracts-verify.ts:collectEffortOracleFindings` | unknown-operator-basis: prevents an oracle pin edited away from the frozen operator list it cites. Accepts paired_check entries, which no list holds. |
| `.claude/workflow/scripts/contracts-verify.ts:collectEffortOracleFindings` | paired-check-record-missing / -empty: prevents a paired_check basis with no record behind it. Accepts any non-blank record file. |
| `.claude/workflow/scripts/contracts-verify.ts:collectVerificationGateFindings` | Applies the checkVerificationGatesFile refusal cases above to every skill, preventing a malformed binding from reaching completion unchecked. Accepts a skill with no gates file. |

Repository-invariant scripts, one statement per refusal family.

| Location | Statement |
|---|---|
| `.claude/hooks/scripts/verify-bun-pin.ts` | BunPinPackageMissing and BunPinMissingRevisionHash prevent the cheap check running on whatever Bun is on PATH because node_modules/bun is absent or was installed from a plain release without the canary "+<revision>" suffix. Accepts any installed canary whose version has a non-empty suffix. |
| `.claude/hooks/scripts/verify-bun-pin.ts` | BunPinMismatch prevents a stale node_modules/bun from an older lockfile passing after package.json moved the pin. Accepts the pin and the installed base version being equal, whatever the pin value is. |
| `.claude/hooks/scripts/verify-bun-pin.ts` | BunRuntimeRevisionMismatch prevents the scripts running under a different Bun binary than the pinned package, even when the package itself matches. Accepts a full Bun.revision that starts with the shorter pinned prefix. |
| `.claude/hooks/scripts/scan-skill-shape.ts` | size: prevents a SKILL.md above 500 lines, or above its tracker line-budget, from being loaded whole on every   dispatch. Accepts an oversized skill whose Migration Status row allowlists it and whose line-budget it stays under. |
| `.claude/hooks/scripts/scan-skill-shape.ts` | catalog_presence, id_shape, surjection: prevent a partitioned skill whose ## Subroutines catalog is missing, has a   malformed <partition>/<name> id, or names ids that differ from the files under subroutines/, so a route names a   subroutine that does not exist. Accepts _shared/ subroutine files, which need no catalog row. |
| `.claude/hooks/scripts/scan-skill-shape.ts` | routes_field: prevents a partitioned skill without a routes: frontmatter map, which leaves the phase route no   declared subroutine set to select from. Accepts an unpartitioned skill without routes:. |
| `.claude/hooks/scripts/scan-skill-shape.ts` | plural_residue: prevents skill docs telling a writer to put handoff.subroutines or an inputs subroutines key in a   handoff, which validate-handoff-schema refuses (handoff-subroutines-removed, inputs-subroutines-removed) because   the phase route selects subroutines. Accepts the word subroutines in prose. |
| `.claude/hooks/scripts/scan-skill-shape.ts` | singular_residue: prevents docs still naming the older singular handoff field or a subroutine: key in a YAML or   JSON fence, which no current handoff carries. Accepts a subroutine: line in prose or in other fence languages. |
| `.claude/hooks/scripts/scan-skill-shape.ts` | leaf_static: prevents a leaf subroutine dispatching its own Agent( or declaring its own subroutines array.   Accepts a leaf that names other subroutines in prose. |
| `.claude/hooks/scripts/scan-skill-shape.ts` | subroutine_input_shape: prevents a subroutine inputs entry without key, type and description, which the handoff   validator needs to match and type-check handoff inputs. Accepts any non-empty strings and variant sections. |
| `.claude/hooks/scripts/scan-skill-shape.ts` | tracker orphans and scanner_errors: prevent a tracker row for a deleted skill, or a malformed tracker table,   from silently granting or losing a size allowlist. Accepts free text in the notes column. The report-only families block only for skills whose tracker row is migrated, so a migrated skill cannot regress. |
| `.claude/hooks/scripts/scan-section-shape-alignment.ts` | SECTION_SHAPE_UNDECLARED: prevents a composition section, content atom or fixture case with no shared section   role, so the writer, extractor and component have no agreed shape for it. Accepts a conditional section that is   absent. |
| `.claude/hooks/scripts/scan-section-shape-alignment.ts` | SECTION_SHAPE_MISMATCH: prevents writer markdown whose detected shape differs from its role's shape_kind, for   example bullets under a card-grid role, so the extractor projects fields the component does not read. Accepts   any markdown that detects as the role's shape_kind. |
| `.claude/hooks/scripts/scan-section-shape-alignment.ts` | COMPONENT_SHAPE_UNDECLARED: prevents a content-rendering component (comp-section-*, comp-block-*) without a   consumes_shape list of known roles, so nothing ties it to the props it renders. Accepts layout components   without consumes_shape. |
| `.claude/hooks/scripts/scan-section-shape-alignment.ts` | BLUEPRINT_ROW_MISSING: prevents a website or landing-page blueprint losing its section-shape-alignment Phase   Contracts row or upkeep gate, so this scan stops running for that blueprint. Accepts other text around the row. |
| `.claude/hooks/scripts/scan-section-shape-alignment.ts` | FIXTURE_EXPECTATION_MISMATCH: prevents a scanner change that stops a fixture's expected findings firing, or makes   new ones fire. Accepts findings in any order. |
| `.claude/hooks/scripts/scan-section-shape-alignment.ts` | LEGACY_FLAT_CONSUMER (report-only): reports a structured-role component template that still reads flat entry.*   fields. Accepts it without failing during migration. |
| `.claude/hooks/scripts/scan-section-shape-alignment.ts` | scanner_errors: prevent a missing contract, wrong 13-role vocabulary, missing fixture or unparsable JSON from   passing as a clean scan. Accepts unparsable composition fixtures, which are skipped. |
| `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts` | SchemaVersionBumpRequired prevents a branch changing the bytes of a schema under .claude/schemas/ (staged, unstaged or after a rename) while keeping its top-level version, so the old and new shapes ship under the same version. Accepts added and deleted schemas, renames with unchanged bytes, and any version change, not only a +1 bump. |
| `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts` | SchemaVersionError prevents a changed, added or deleted schema that is not a YAML object or lacks a string N.N.N top-level version, which would leave the bump comparison with nothing to compare. Accepts unchanged schemas, which are not read. |
| `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env.ts` | The missing-secret cases prevent an unset credential reaching a caller as an undefined value, so a request goes out without its key instead of halting with MISSING_ENV and the env var name plus the .env remediation. Accepts the same variable being set later in the process and then read normally. |
| `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env.ts` | The redact cases prevent a secret value that was read or registered from appearing verbatim in logged text. Accepts any surrounding text, which is kept unchanged around the <redacted> marker. |
| `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts` | env-example-drift prevents an operator copying .env.example and missing a credential that code resolves (resolveSecret literals, browser-pack secret_env, deploy accounts, framework defaults, integration profiles and settings), or keeping a key nothing reads any more. Accepts the keys in any order, with comments and blank lines between them. |
| `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts` | env-example-parse prevents a committed .env.example carrying a real value, a duplicate key or a malformed line. Accepts KEY= with an empty value only. |
| `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts` | consumer-coverage prevents a reader silently dropping names after a code change, which would make the drift check pass on a shrunken name set. Accepts readers finding more names than LIVE_COVERAGE_EXPECTATIONS lists. |
| `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts` | The per-source collect failures (unreadable registry, invalid deploy-accounts example, unparsable pack.yaml or source file) prevent a source being skipped and its names treated as absent. Accepts test files, which are excluded from the resolveSecret scan. |

Test cases (comment above the case, commit 26184ca0c):

| Test | Statement |
|---|---|
| `.claude/hooks/tests/backlink-audit-spine.test.ts`: meta.json records source, revision, date, model, effort and the capture command | Prevents the replay cases from standing on a recording nobody can trace to its capture command, revision, model and effort, so a hand-edited or wrong-tier recording can replace a real run. Accepts a re-capture at a newer revision or date. |
| `.claude/hooks/tests/backlink-audit-spine.test.ts`: the recorded session dispatched the audit skill once under its pinned tier | Prevents the replay from standing on a session that ran the audit skill at a tier other than its SKILL.md pin, or dispatched it more than once. Accepts a changed model or effort pin once the recording is re-captured under it. |
| `.claude/hooks/tests/backlink-audit-spine.test.ts`: the recorded transcript shows the deterministic entries were invoked | Prevents a recording in which the agent wrote the deterministic outputs by hand from passing as proof that the scripts ran. Accepts the script invocations in any order in the transcript. |
| `.claude/hooks/tests/backlink-audit-spine.test.ts`: recorded input covers the seeded run tree and output holds agent artifacts | Prevents a recording whose input lacks the seeded raw CSVs or whose output lacks the agent artifacts from feeding the replay cases, which would then replay nothing real. Accepts extra files in either tree. |
| `.claude/hooks/tests/backlink-audit-spine.test.ts`: input manifest is the pre-session seed and output holds the session-written manifest | Prevents a recording that stored the session-mutated manifest as its input, which would start every replay from post-run state. Accepts other keys the session adds to the output manifest. |
| `.claude/hooks/tests/backlink-audit-spine.test.ts`: the recorded review session dispatched the skill once, invoked the script and produced the mapped pack | Prevents the review-promote replay from standing on a recording that misses session files, skipped the promotion script or dispatched the skill more than once. Accepts a re-capture with a different session id or date. |
| `.claude/hooks/tests/backlink-audit-spine.test.ts`: analysis-second carries meta, session, handoff, transcript, prior pack and diff outputs | Prevents the second-audit replay from running on an incomplete recording (meta, session, handoff, transcript, prior pack or diff outputs missing). Accepts a re-capture at a newer revision. |
| `.claude/hooks/tests/backlink-audit-spine.test.ts`: the recorded prior pack is the promoted nine artifacts the diff reads | Prevents the diff replay from reading a prior pack other than the nine promoted artifacts, so the diff would compare against the wrong baseline. Accepts different values inside those nine artifacts. |
| `.claude/hooks/tests/backlink-audit-spine.test.ts`: the recorded transcript shows the diff script ran for real on the second audit | Prevents a second-audit recording where diff.json was written by hand from passing as proof that the diff script ran. Accepts other scripts in the same transcript. |
| `.claude/hooks/tests/backlink-audit-spine.test.ts`: the first-audit recording transcript shows the diff script and surge file too | Prevents a first-audit recording without the diff script run and its surge file, so the second audit would diff against a first run that never produced them. Accepts any surge-findings content. |
| `.claude/hooks/tests/backlink-audit-spine.test.ts`: the recording carries the site vocabulary before and after the session | Prevents the branded-matching replay from running without the site vocabulary the session read and wrote. Accepts changed vocabulary terms in the output file. |
| `.claude/hooks/tests/backlink-audit-spine.test.ts`: the recorded prior pack reports schema_version 1 and the session metadata is complete | Prevents the counting-change case from replaying on a recording whose prior pack is not schema_version 1 or whose session files are missing, so the counting change it guards is never exercised. Accepts a re-capture at a newer revision. |
| `.claude/hooks/tests/backlink-audit-spine.test.ts`: the recorded diff carries counting_changed and the real rerun reproduces it | Prevents a recorded diff that reads brand share as gained or lost across a counting change, and a script change that no longer reproduces the recorded counting_changed result. Accepts any counting_note wording that does not read as gain or loss. |
| `.claude/hooks/tests/backlink-audit-spine.test.ts`: the recorded reports render the disclosure with both numbers and no gained/lost reading | Prevents the team and client reports from presenting a counting change as a brand-share gain or loss, or dropping either number. Accepts either number rendered in any plausible format. |
| `.claude/hooks/tests/backlink-audit-spine.test.ts`: the agent-run comparison procedure is gone and the stage doc names the script | Prevents the stage doc from losing its pointer to diff-vs-prior-run.ts, which would send the agent back to the retired hand comparison. Accepts any wording around the script name. |
| `.claude/hooks/tests/backlink-audit-spine.test.ts`: the fixture-only verifier and its fixture tree are deleted | Prevents the retired fixture-only diff verifier and its fixture tree from returning and being read as live proof of the diff. Accepts diff tests anywhere else. |
| `.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts`: adoption: every .claude chromium.launch is wrapped, every playwright config tags launchOptions, the leaf is wired | Prevents a .claude browser launch or playwright lane that bypasses the browser owner, leaving untagged Chromium processes the owner cannot attribute or reap (record-mockup-bundle shipped this way), and the owner test dropping out of the cheap check. Accepts a launch through launchTestBrowser or a playwright config that reads launchOptionsEnv. |
| `.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts`: DOC_CONTRACTS loop | Prevents a forms doc or kit edit from dropping a literal the agent copies at run time (a source field, an upload placeholder, a page path, formsKeyEnvFor), so built offer forms lose fields or post wrong while every fixture case stays green. Accepts any surrounding wording that keeps each literal. |
| `.claude/skills/test-audit-backlink-portfolio/test/promotion-map.test.ts`: the live skill tree pairs every mapped source with a writer declaration | Prevents promoting a run-folder output no writer declares, or leaving a declared output neither mapped nor excluded, so the promoted pack silently gains or loses an artifact. Accepts a new mapped source once its writer declares it in outputs_written. |
| `.claude/skills/test-audit-backlink-portfolio/test/promotion-map.test.ts`: smoke-promotion.ts is deleted and its package lane replaced | Prevents the retired smoke-promotion lane from returning, or the map test from dropping out of rest-b so promotion runs unchecked at merge. Accepts other scripts added to rest-b. |

Python repository checks within the mixed verifiers (plan implementation note). Product-behavior assertions in those files remain outside this inventory.

| Location | Statement |
|---|---|
| `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py:assert_required_parity` | Prevents CSV prep and normalization docs from requesting different required columns, so an export accepted during prep fails normalization. Accepts the required-file bullets in either order, with unchanged column lists. |
| `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py:assert_row_counts` | Prevents the fixture index from advertising row or cluster counts its CSV files do not contain, so a reviewer mistakes the cases exercised. Accepts changed target row counts when the index is updated with them. |
| `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py:assert_test_tld_only` | Prevents committed fixture URLs from naming real sites that a replay or copied example could contact. Accepts any host ending in .test, including subdomains. |
| `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py:assert_cluster_taxonomy_determinism` | Prevents coverage and toxicity docs from losing the anchor-cluster-keywords owner reference, so agents independently assign conflicting clusters; also keeps the committed toxicity rows aligned with the shared taxonomy samples. Accepts other wording around the owner reference. |
| `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py:assert_endpoint_default_context_docs` | Prevents endpoint docs from losing target defaults, output paths or competitor context bindings, so an agent pulls the wrong site or overwrites target CSVs with competitor data. Accepts other wording around those bindings. |
| `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py:assert_bounded_api_contract_docs` | Prevents API docs from dropping cost preflight, competitor limits, ranking caps or ungraded traffic handling, so an agent spends unbounded quota or grades unavailable traffic. Accepts other wording around the required fields and commands. |
| `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py:assert_pull_phase_analysis_handoff_docs` | Prevents the pull phase from omitting its anchor classification, clustering or discovery handoffs, so analysis starts without target clustered anchors. Accepts any ordering of the required handoff references. |
| `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py:assert_benchmark_input_contract_docs` | Prevents benchmark instructions from losing the target_clustered_anchors input and BucketDistribution contract, so the benchmark uses a different target distribution. Accepts other wording around those fixed references. |
| `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py:assert_static_doc_hygiene` | Prevents live docs from forbidding competitor CSV inspection, promising the retired bare BacklinkPull return or cumulative_quota_cost field, or omitting the structured target vocabulary, so agents follow obsolete input contracts. Accepts other prose that preserves the current vocabulary. |
| `.claude/skills/test-audit-backlink-portfolio/scripts/verify-toxicity-and-spam-signals-kits.py:assert_root_index` | Prevents the root kit index from losing the toxicity-rules or spam-signals lookup, so an agent cannot find the rules it must apply. Accepts additional index rows. |
| `.claude/skills/test-audit-backlink-portfolio/scripts/verify-toxicity-and-spam-signals-kits.py:assert_patent_bindings` | Prevents a required patent key from being missing, duplicated or unbound to toxicity-tiering, so a toxicity finding has no unique supporting reference. Accepts additional unrelated patent keys. |
| `.claude/skills/test-audit-backlink-portfolio/scripts/verify-toxicity-and-spam-signals-kits.py:assert_toxicity_rules` | Prevents tier files and their index from disagreeing on IDs, citations, patent bindings or required parameters, or losing the evaluation order, so an agent applies a different tier rule than its cited one. Accepts extra frontmatter fields and extra prose outside the required sections. |
| `.claude/skills/test-audit-backlink-portfolio/scripts/verify-toxicity-and-spam-signals-kits.py:assert_spam_signals` | Prevents spam entries from losing provenance or disagreeing with their index, and their README from dropping the site-vocabulary ownership boundary, so agents cite untraceable signals or treat site tokens as kit constants. Accepts extra frontmatter fields. |
| `.claude/skills/test-audit-backlink-portfolio/scripts/verify-toxicity-and-spam-signals-kits.py:assert_subroutine_contract` | Prevents toxicity-tiering instructions from losing target-only scope, declared inputs, outputs, dependencies or builder references, or reintroducing vendor-score thresholds, so an agent classifies the wrong scope or writes incompatible artifacts. Accepts additional declared outputs and dependencies. |
| `.claude/skills/test-audit-backlink-portfolio/scripts/verify-toxicity-and-spam-signals-kits.py:assert_fixture_outputs` | Prevents committed toxicity CSV, summary and scenario declarations from contradicting each other or losing the tier, window, vocabulary and halt cases, so the replay claims coverage its seed no longer exercises. Accepts CSV rows in any order within equal tier and First seen sort keys. |
| `.claude/skills/test-audit-backlink-portfolio/scripts/verify-toxicity-and-spam-signals-kits.py:assert_citation_resolution` | Prevents a tier used by the committed toxicity CSV from lacking its indexed patent reference, or a required tier having no sample row, so citation replay cannot exercise that tier. Accepts multiple sample rows per tier. |
| `.claude/skills/test-audit-backlink-portfolio/scripts/verify-toxicity-and-spam-signals-kits.py:assert_skill_registration` | Prevents SKILL.md from dropping the toxicity subroutine, result types or output paths, so the agent never dispatches the analysis or cannot find its results. Accepts other wording around the required references. |

Out of scope: toolchain gates (`hooks:typecheck*`, `skills:typecheck`, `fingerprint:typecheck`, biome `lint`), product-behavior cases in the Python verifiers and `disavow-build.test.ts`, and non-blocking `subroutineWarnings`.

## No recorded defect (criterion 2)

| Location | What it refuses today |
|---|---|
| `.claude/skills/dev-build-emdash/verification-gates.json` `schema-conformance` | Only a missing, empty or foreign dist root. Its args carry no `--schema-recommendations-path`, so `verify-schema-conformance.js` `verifySchemaConformanceResult` returns 0 without reading any route. Its existing description ("one Schema.org graph block per indexable route") claims more than the script checks with these args. |
| `.claude/hooks/pretool/pretool-skill.ts:leaseAdmission` `unowned` refusal | Nothing reachable. `withLeaseAdmission` takes a free lease and only returns `owner` or `owned-by-other`, so this branch only closes the `LeaseResult` union. |

## Proof

| Criterion | Command | Commit | Result |
|---|---|---|---|
| 1, 2 | Review against this report (plan D8) | d6a0270ee | for review |
| 3a TS diff comment-only | `c3-comment-only` (plan command) | d6a0270ee | `check c3-comment-only: 0 .../implementation/check-c3-comment-only-1792159955219-2074436.log` |
| 3b gates differ only in description | `c3-gates-shape` (plan command, 5 files compared) | d6a0270ee | `check c3-gates-shape: 0 .../implementation/check-c3-gates-shape-1792159955381-2074786.log` |
| 3c gate files still load, plus cheap | `akrogon verify` | d6a0270ee | `verify cheap: 0 .../implementation/check-cheap-1792159988080-2080294.log`, `verify leaf d6a0270ee...: green`, wall time 30s |

Worker targeted runs, all exit 0: u1-typecheck, u1-comment-only, u2-typecheck, u2-comment-only, u3-gates-shape, u3-contracts, u4-typecheck, u4-contracts, u4-comment-only, u5-scripts, u5-comment-only. Logs are in `implementation/`. U2's first comment-only run exited 1 on an Edit-tool space drop in `pretool-bash-lease.ts`. The worker restored the space, and the rerun exited 0.

## Mismatches and notes

- U2 criterion 2: `pretool-read.ts` and `pretool-bash-lease.ts` allow the call on invalid input and on errors. Since they have no refusal there, they get no statement.
- U2 scope gap: `leaseAdmission` was outside U2's function list. A added its statements in 64539519c.
- The `index.ts` validator loop has one statement covering ten write validators. The individual validators' own refusals live in files outside the brief's places and are not stated here.
- The `collectLiveSingularSubroutineReferences` comment describes the retired field in words. Quoting it would make that check flag its own file.

## Known limitations

Statements are checked only by review, by design (check retirement 1b foreclosed). A later edit can drop one silently.

## Unverified criteria

None. B judged the completed statement inventory against the checks in check.repair. Current verification evidence is recorded below.

## check.repair 2026-10-16

B F1: added comment statements to 17 repository checks in the two mixed Python verifiers, including fixture integrity cases. Commit `58e84cfea1fe18cef770a4da7d8bdcbbf3cc390c`. The plan implementation note corrects the whole-file exclusion without changing a design decision.

A F1 / B F2: expanded this report with each gate, collector refusal, script refusal family and Python repository check's location and statement. The two no-recorded-defect entries remain. This is an authoritative leaf artifact update, outside the worktree code commit.

Before: gate IDs and collector/script case names stood in for their statements. After: each row carries the concrete prevented outcome and accepted variation, or points to its criterion 2 exception. B reviewed the source statements and completed rows. No decision, assertion, command or output changed. The two Python ASTs match the initial reviewed head.

- `check repair-python-final-ast: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/check-defect-statements/implementation/check-repair-python-final-ast-1792160436258-2357498.log`: AST equality against d6a0270ee for both changed Python files. Read back with `akrogon log`.
- `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/check-defect-statements/implementation/check-cheap-1792160462248-2357206.log`: `akrogon verify` on committed head 58e84cfea, green. Read back with `akrogon log`. Includes the two Python verifiers, gate loading through contracts-verify, and all planned cheap lanes.

## Merge integration

Rebased onto 866a435b4b99e8a2b037782dfb30bb3021aa2461, keeping main's ledger and output-directory behavior. Final tested head: 4e003b6752707a5c39257df6d6382316bf2a2e5e. Conflict resolution and range-diff are recorded in review-B.md. Full merge verification passed (`check-verify-1792160892086-2453834.log`).
