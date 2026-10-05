# /home/ivan/Work/infra/tamdoma/framework/issues/open/fork-context-size/analytics-early-install/brief.md
# Brief: analytics-early-install

## What
The website builds install the analytics site code in page-assembly-prep, right after layouts, using the IDs the operator put in the integrations file. apply-config becomes four route entries with written provider guards. The declined execute run writes a valid `gtm-container-import.json` from the operator's IDs through one narrow step, and the output gate checks that file. No analytics phase moves.

Consumes from component-build-split: the `layouts` subroutine and the 9a page-assembly-prep route, the `common-boilerplate.md:87` guard sentence, and the component-build route that receives the event markup rule.

## Why
The operator always creates the GA4 property and GTM container by hand and supplies both IDs (40a). Today dev-build-astro's analytics route is used by no phase, apply-config calls subroutines its route does not deliver, and no blueprint phase delivers the declined import step: `analytics-config` runs in plan mode, so write-deliverables Step 4 is skipped, and the `execute` route lists only `apply/execute-api-sequence`. D&R's import file came from direct-mode runs. The analytics-apply-output gate passes on declined without looking for the file.

## Done-criteria
1. page-assembly-prep runs the four analytics entries right after layouts. They create `Analytics.astro`, consent code, the BaseLayout `<head>` mount and `src/data/analytics.public.json` from the integrations file `/.spec/shared/business/integrations/google-analytics.yaml` (nested keys `gtm.container_public_id`, `ga4.measurement_id`). A missing key for the configured container type halts and names the file and key. Bound offer runs end as not applicable.
2. Each provider entry opens with a written guard on `container.type` that ends the step as not applicable and logs it. apply-config has no nested invocation and verifies installation after consent and the applicable provider.
3. The `execute` route delivers one new declined-import step and `_shared/mapping/goal-to-gtm`. The step reads `decision` and the IDs from `analytics-apply-branch.json` and goals, container type and Clarity from the plan's `analytics-config.yaml`. It rebuilds `gtm-desired-state.json` through goal-to-gtm and runs the serializer. It does not rerun decision subroutines or credential election, call fetch-docs, rewrite other plan files, or write `outputs.json`.
4. On `decision: declined` with container type `gtm`, gate `analytics-apply-output` requires `gtm-container-import.json` and runs `verify-gtm-import.js` on it. It passes on a declined GTM fixture with a valid import file and fails without one.
5. An own-test runs real regeneration plus the serializer: valid export envelope, the supplied IDs, no pending measurement placeholder, refusal on a missing ID, and enabled-Clarity input coverage.
6. component-build carries one event markup rule (`data-track-cta`, `data-cta-location`) read from `analytics_config_path`.
7. Analytics phase order is unchanged in all blueprints. `local-business-website.md:1445` names the operator's IDs and `analytics_apply.decision: declined` instead of parent account IDs. No preview-traffic handling is added.


# /home/ivan/Work/infra/tamdoma/framework/issues/open/fork-context-size/batch-size-fit/brief.md
# Brief: batch-size-fit

## What
Batch preparation sizes every batch with the real builder before writing assignments, regroups same-type units so each batch fits ten pages, and the publishing step refuses any batch that still does not fit. Repair chunking splits by size as well as count. A single unit too large to fit is refused with `unit-over-limit` and goes to the operator.

Consumes from paged-injection: the pure builder and its fit function.

## Why
A batch slot's context is its worker context plus every unit brief in the slot, so a large batch can exceed 280,000 at dispatch. Failing at start wastes a slot and stops the run. Batch briefs are runtime data, so the static check cannot cover them.

## Done-criteria
1. The size helper's page count for a proposed batch equals the pager's page count for that rendered slot.
2. Every subroutine that writes a batch assignments file uses the helper and writes only batches that fit, regrouping same-type units into more batches when one would overflow.
3. `emitHandoffs` (`batch-lane.ts:165`) refuses a batch that needs more than ten pages before publishing any handoff of that run, with the reason word and sizes.
4. Repair chunking in `batch-lane.ts` takes the largest fitting prefix in stable order, bounded by both size and the existing count limit.
5. A unit or shared handoff that alone exceeds the limit is refused with `unit-over-limit` or `handoff-over-limit`, naming the unit, and no batch containing it is published.
6. The batch-fit and slot-render stage runs in the spine (`bun run hooks:selftest`). (B)


# /home/ivan/Work/infra/tamdoma/framework/issues/open/fork-context-size/component-build-split/brief.md
# Brief: component-build-split

## What
dev-build-astro's whole-build jobs become individual subroutines, moved without rewording out of `whole-skill-default.md`. Each blueprint phase's route then lists only its own jobs in the 9a order. `verification-gates` splits into three gates plus a prohibitions library. `development-component-build` names `route: component-build` in every blueprint that has it.

## Why
`development-component-build` gets the 207K whole-skill default and is told to run the entire 18-phase build while `development-data-extraction` runs in parallel. Five jobs (Setup, Tailwind setup, Content Collections, Layouts, Islands) exist only inside that default, so no narrow route can carry them today.

## Done-criteria
1. New subroutines setup, tailwind-setup, content-collections, layouts, islands and content-rendering-helpers hold the text moved from the 9a line ranges of `whole-skill-default.md`. Layouts includes the moved mount lines `:763-764`. Tailwind no longer carries the font step or its `font-setup.md` pointer. `default` lists the new subroutines where the text was.
2. The routes data-extraction-prep, component-build, data-extraction-finalize, page-assembly-prep and page-assembly-finalize list exactly the 9a subroutines in 9a order. content-extraction-finalize is split into once-each steps. mockup-analysis appears only in `default`.
3. `verification-gates` is replaced by fidelity, pre-page and post-build gate subroutines, each with its own library list. The prohibitions become a library mapped to component-build and the page-assembly worker.
4. `development-component-build` names `route: component-build` in local-business, national-brand, ecommerce, advertising-landing-page and `_template.md`, replacing any explicit `route: default`.
5. `common-boilerplate.md:87` allows an entry to end itself through its own written guard and requires logging it. setup and `prep/offer-reservation` use that guard. tailwind-setup and layouts each carry one offer-run skip sentence restating `font-setup.md:61,63`. `SKILL.md:490-492` matches.
6. An ownership record in the skill assigns each subroutine to its blueprint phase for fresh, resumed and offer-scoped runs. Each row says whether it rests on the D&R run logs or on the skill text. (A,B,C)


# /home/ivan/Work/infra/tamdoma/framework/issues/open/fork-context-size/context-acceptance/brief.md
# Brief: context-acceptance

## What
Run the paged-context system on an installed Claude Code host in the trusted consumer `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer`, through a scripted run/check pair and a set of hand runs, recording tokens, cache use and time from transcripts.

Repair scope and final proof: a bug in another leaf's code is fixed in this branch only when no locked decision changes, no feature is added and no acceptance rule changes, each with a fail-first test in the owning code's tests. Every changed stage and its consumers rerun, and the final proof is valid at the final commit.

Consumes: the pager, size refusals and settings rule from paged-injection; the live check, its classifier and slot release from delivery-live-check; regrouped batch assignments from batch-size-fit; the data-extraction-prep and component-build routes from component-build-split.

## Why
Unit and static tests cannot prove host delivery, permission behavior under shipped settings, live slot release or that a worker uses late-page content. 12a and 32a require a live run of slot release.

## Done-criteria
1. A scripted run/check pair in the existing `run-`/`check-` trace pattern passes, launched without `--dangerously-skip-permissions`, for: a near-limit context of about 275,000 characters whose answer exists only on the last page; an over-limit context refused before launch; a page failure after validation that releases the slot, where a scratch-only extra PreToolUse hook on the `Skill` matcher waits until `pretool-skill.ts` has opened the declared-output authority for that handoff (`openDeclaredOutputAuthority`, `:333-340`, reached only after enforcement allows) and only then grows a fixture library, and the evidence shows validation pass, then growth, then the real page failure (B); an oversize handoff spanning pages; shell execution disabled, giving `shell-disabled`; and `bashOutputMaxChars` below 28,000, giving `persisted`. For those two cases the evidence is the child transcript, or the Skill failure record when the host starts no fork (C).
2. The normal, shell-disabled and low-`bashOutputMaxChars` runs are saved as host-delivery recordings with capture command, Claude Code version and date, replayed by delivery-live-check's classifier in the spine (`bun run hooks:selftest`), and any classifier fix they force is made in this branch under the repair scope above. (A,B,C)
3. The near-limit and slot-release cases also pass on Claude Code 2.1.280 for delivery and slot release. A model mismatch caused by that version's model list (`unrecognized_model`, C run R4) is recorded, not a failure (C).
4. By hand, with the live check passing: the heaviest real route with late-section work proven by its output, a heavy batch slot after regroup, a real handoff skill plus a batch slot under the shipped settings, and a fresh local-business site through the new data-extraction-prep route: a new empty site folder in the consumer, started at `development-data-extraction-prep` from a handoff the leaf writes, whose inputs are dev-build-astro's required website inputs (`SKILL.md:113-127`) resolved to copies of the D&R project's deliverables (C), passing when the Astro project is scaffolded, Tailwind, fonts and content collections are set once, shared data and `_content-batch-assignments.yaml` are written and the phase log is DONE (A, B,C asked for a named source).
5. Each run's saved evidence (transcript path, tokens, cache, time, result) is kept in a form a second agent can check without rerunning. The review itself is the issue's normal review step (C).


# /home/ivan/Work/infra/tamdoma/framework/issues/open/fork-context-size/delivery-live-check/brief.md
# Brief: delivery-live-check

## What
When a forked handoff skill finishes, the completion path reads the child's first user prompt from its transcript and checks the ten page fingerprint lines. A run whose context did not arrive whole is recorded as failed with a reason word, and its gates and progression are skipped. A page line that fails before any fork starts is reported with its real error text, and any claimed batch slot is released.

Consumes from paged-injection: the fingerprint line format and the page constants it exports.

## Why
Paging can still fail on a host where shell execution is disabled, `bashOutputMaxChars` is below 28,000, or a host change persists output. Without a check the worker runs on partial context and nobody sees it (#122). Rebuilding the context at completion gives false failures because helpers edit `.spec` files during runs (31a).

## Done-criteria
1. A forked run whose child prompt holds ten fingerprint lines in order 1..10, all with the same sha256 and length, and whose joined page bodies match that length and hash, completes exactly as today.
2. The detection is written against the documented host shapes: the disabled-shell replacement from the Claude Code skills docs and the `<persisted-output>` marker seen in #122 (INTAKE). When the host starts no fork, the reason comes from the Skill failure record through criterion 5 (C). context-acceptance later records real runs of both settings and fixes this detection in its branch if the real shape differs. (A,C)
3. The host's disabled-shell output (the documented `[shell command execution disabled by policy]` replacement, or a literal unexpanded page line) gives `shell-disabled` naming `disableSkillShellExecution` (B). A persisted-output marker gives `persisted` naming `bashOutputMaxChars` below 28,000 or a host change. Pages whose fingerprints differ from each other give `pages-differ`. A missing page, wrong order or body mismatch under equal fingerprints gives `incomplete` (C).
4. On any of those failures, completion gates and phase progression are skipped, the orchestrator reports the reason, and nothing retries. A missing, ambiguous or unreadable transcript, or an error thrown inside the check, is a failure, never a pass, including through the SubagentStop catch (C), and the check finishes inside the hook timeout.
5. When a page line fails before the fork starts, including a host refusal from a settings deny rule (C), the Skill failure record keeps the actual error text, names the allow rule or workspace trust only when that text shows it, and a claimed batch slot is released. This holds for both PostToolUseFailure branches.
6. The live-check stage runs in the spine (`bun run hooks:selftest`) on hand-written inputs. (B)


# /home/ivan/Work/infra/tamdoma/framework/issues/open/fork-context-size/extension-routes/brief.md
# Brief: extension-routes

## What
Extension contributions carry `target_phase` and `inputs` only, and inserted extension phases name `route:` instead of `subroutines:`. The extension validator rejects either key where it no longer belongs. The redirect-continuity phases get the routes in rows W2, W4, N1 and N6, adding the new skill routes those rows name. The fixture extension's review phase names `route: invariant-adherence`.

## Why
Contribution `subroutines` are validated but never reach the fork (`extension-registry.ts:307`), and inserted phases that list `subroutines:` get the skill's whole default route. Both make the extension say one thing while the worker gets another.

## Done-criteria
1. The extension validator rejects a contribution carrying `subroutines` and an inserted phase carrying `subroutines:`, naming the extension, phase and key.
2. Every shipped extension, the fixture manifest and its consumer copies validate under the new rules: contributions carry `inputs` only and every inserted phase names `route:`.
3. The redirect-continuity phases resolve to the routes in rows W2, W4, N1 and N6 (After rebuttals): dev-build-astro gains `build-verify` (phases/build-verify only, no verification-gates), test-audit-technical-seo gains `redirect-inventory` (prep/redirect-inventory alone), dev-build-redirects gains one route per phase for proposal, review-and-freeze and emission, and `redirect-continuity-verify` names the existing `redirect-continuity` route.
4. The fixture's `fixture-evidence-review` phase names `route: invariant-adherence`, and the injector delivers that route to it, not render coverage.
5. `fixture-extension-proof/extension.md:64-71`, `extension-composition.md`, `docs/extensions.md` and meta-create-extension no longer offer contribution `subroutines` and claim only structural route resolution for inserted phases.
6. A contribution carrying `subroutines` is still rejected after the obsolete contribution-merge expectations are removed. (B)


# /home/ivan/Work/infra/tamdoma/framework/issues/open/fork-context-size/host-version-floor/brief.md
# Brief: host-version-floor

## What
Before a framework skill starts, the Skill pretool hook reads the running Claude Code version from the parent session transcript and refuses the skill when it is below the floor 2.1.280, with a reason naming both versions.

## Why
Paged injection is proven only from 2.1.280 on (scope 19a). Below it the fork could start with missing or persisted context. The floor exists today only inside the effort guard.

## Done-criteria
1. A Skill call whose parent transcript's latest version-stamped line is below 2.1.280 is refused before the worker starts, and the reason names the running version and 2.1.280.
2. A Skill call at 2.1.280 or any newer version passes this check.
3. Transcript lines without a version stamp (such as `queue-operation`, `last-prompt`) are skipped. A parent transcript with no version-stamped line at all is refused with a reason saying the running version could not be read. (A,B,C)
4. The floor is the single constant `HOST_VERSION_FLOOR` in `hooks/infrastructure/effort-guard.ts`, used by both the effort guard and this check. `claude --version` is not called.


# /home/ivan/Work/infra/tamdoma/framework/issues/open/fork-context-size/paged-injection/brief.md
# Brief: paged-injection

## What
The context injector builds one deterministic context per handoff and serves it as ten ordered pages of at most 28,000 characters each, so a forked handoff skill receives up to 280,000 characters inline. Every handoff skill carries ten page lines. A context that cannot fit is refused loudly, before dispatch and on every page. Framework settings allow the page lines for every skill.

## Why
One `!` line is capped at 30,000 characters by Claude Code, so larger contexts are persisted to a file and the fork silently works without its route text (#122). Paging delivers the full context inline (P1 proof: 279,900 characters on 2.1.289 and 2.1.280). Today's framework settings refuse page lines in a trusted consumer for skills that do not list `Bash` in `allowed-tools` (11 of 72, C); `"Bash(bun:*)"` fixes that for every skill (34b proof).

## Done-criteria
1. For any handoff skill, handoff and route, the injector's `--page N` output for N = 1..10, with each page's fingerprint line removed, joins in order to exactly the full build: no gap, overlap or reorder. Each page is at most 28,000 JavaScript-length characters including its fingerprint line, and cuts at a line break.
2. Each page ends with one fingerprint line naming its page number, the full-build length and the full-build sha256. A page past the end of the content prints only that line.
3. A context that needs more than ten pages, or holds one line longer than the page's usable payload (28,000 minus the fingerprint line and separators) (B), or whose handoff alone exceeds 280,000, is refused at handoff validation before dispatch and by every page line: exit 1, nothing on stdout, one stderr line with the reason word (`context-over-limit`, `line-over-page`, `handoff-over-limit`), skill, route or batch, size, pages_needed and max_pages=10.
4. A batch slot render is paged the same way: the slot's ten page lines print the ten pages of the rendered slot, and a worker with anything other than exactly ten ordered page lines is refused by name.
5. Every handoff SKILL.md has exactly ten page lines in order 1..10, each a strict injector call on bare `$ARGUMENTS` plus its page number, starting with `bun `. No other inject line remains.
6. Framework `.claude/settings.json` `permissions.allow` contains `"Bash(bun:*)"`, and the framework static check fails when the rule is missing or a page line does not start with `bun `.
7. The framework static check runs every route, every blueprint × phase × attached-extension binding and every fixture batch case through the real pager: more than ten pages fails naming the case, needing the tenth page prints a warning with route and page count and passes, and any injected source file line over the usable payload fails. (B)
8. `skill-shape-contract.md` states the ten-page, ordered, loud-abort contract and the Claude Code only sentence, the dead marker rule at `:79` is gone, and no "single `!` line" wording remains.
9. The build-and-page stage runs in the spine (`bun run hooks:selftest`) on a real skill and handoff, and the exported page constants and fingerprint format are the only copy. (B)

Not covered here (C): a handoff path matching a settings deny rule (`Bash(*secrets/*)`, `Bash(*credentials.json*)`) is refused by the host before any fork, and delivery-live-check criterion 5 reports it.


# /home/ivan/Work/infra/tamdoma/framework/issues/open/fork-context-size/route-required/brief.md
# Brief: route-required

## What
Every blueprint, template, extension and composed phase names `route:`, and every Direct handoff to a skill with a `routes:` map names `route`. Missing routes are refused before launch with the list of routes and their subroutines. The silent `default` fallback is removed everywhere. The routeless rows get their routes, and `contracts:verify` joins `hooks:verify:core`.

Consumes: `route: substrate-coverage` on `r0-substrate-verify` from substrate-verify-route, and `route:` on every inserted extension phase (rows W2, W4, N1, N6, and `invariant-adherence` on `fixture-evidence-review`) from extension-routes. Without them the new commit check fails on those phases.

## Why
A phase or Direct handoff with no route silently gets the skill's whole default (dev-build-astro 207K; two small analytics fixes got the 81K plan). Workers then run work owned by other phases, or the wrong checks (N1, N2).

## Done-criteria
1. `bun run contracts:verify` fails, naming file and phase, when any blueprint, template, raw extension or composed phase lacks `route:`, and passes on the repository. `hooks:verify:core` runs `contracts:verify`.
2. Handoff validation refuses a blueprint phase with no `route:` before the fork starts, even when the handoff sets `route`.
3. A handoff with no `blueprint` to a non-batch skill with a `routes:` map and no `route` is refused before launch by handoff validation and by the injector, listing each route with its subroutine names. `route: default` written explicitly is accepted. An unknown route errors everywhere. Mini-blueprint plan validation requires `route` for such phases.
4. The fallback to `default` is gone from `inject-context.ts`, `subroutine-registry.ts` and `validate-log-route.ts`.
5. Blueprint rows W3, W5, W6, N2, N5 and N7 resolve to the routes in the routeless rows (After rebuttals), with W6's composition audit on its own `composition-slots` route and the log fixes at `composition-slot-audit.md:126` and `SKILL.md:87`. `development-component-build` names `route: component-build` if component-build-split has landed, otherwise an explicit `route: default`.
6. The docs listed in direct M4 plus `skill-shape-contract.md:88,100` and `handoff-schema.md:162` state one rule, and the M6 callers set `route`.


# /home/ivan/Work/infra/tamdoma/framework/issues/open/fork-context-size/substrate-verify-route/brief.md
# Brief: substrate-verify-route

## What
test-verify gains a `substrate-coverage` route with one new subroutine `verify/substrate-coverage`, and the journey-strategy-audit phase `r0-substrate-verify` names it.

## Why
`r0-substrate-verify` has no route, so it gets test-verify's default render, image, meta and nav checks, which do not verify a substrate. The blueprint text says verification is resolved at execution time, which is the skippable step the destination forbids.

## Done-criteria
1. test-verify's `routes:` has `substrate-coverage: [verify/substrate-coverage]` with libraries `audience-concept-substrate.md` and `input-distillation.md`.
2. The subroutine checks the X1 list: slots, provenance, measured data, labeling, fork seeds, the producer's `source-choice.json` and `## Capabilities` carry, and the six diffusion fields, covering every quoted claim and figure, with no exact-word checks and no diffusion-curve output.
3. `r0-substrate-verify` in `journey-strategy-audit.md` names `route: substrate-coverage`, and the injector delivers that route to it.
4. `journey-strategy-audit.md:188,378` and `test-audit-journey-strategy/SKILL.md:262` no longer say verification intent is resolved at execution time.
