# Design: route-required

## Binding decisions, verbatim

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/forks/routeless-phases.md`

### Answer
Operator 2026-10-04: "5a | 6a | 7a - make sure that all those are individual subroutines, too. That is too many steps for one thing. Or am I misunderstanding this? Eli, and explain to me. | 8a - this is a must. Also, eli explain: a route is just a set of subroutines that need to be loaded for that particular phase, right? I just need to upgrade my mental model |"
- Q5 5a: commit check in contracts-verify blueprint coverage, asserted from hooks/tests/contracts-verify.test.ts inside hooks:verify, covering raw blueprints, extensions, templates and composed phases. Handoff validation refuses a blueprint phase with no route before the fork starts, even when `handoff.route` is set. Silent `default` fallback removed from inject-context, subroutine-registry and validate-log-route; skill-shape-contract.md:88,100 and handoff-schema.md:162 updated. Direct mode and batch skills exempt. Explicit `route: default` allowed. Unknown routes error everywhere.
- Q6 6a: rows W2-W6, N1, N2, N5, N6, N7 as in slots/routeless-merged.md (After rebuttals). N3, N4 in Fog.
- Q7 7a plus operator addition: every job the whole-skill build does becomes its own subroutine. Existing: font-setup, plugin-dependency-setup, mockup-analysis, component-library-analysis, component-build, media-asset-integration, image-prop-wiring, team-data-integration, verification-gates, build-verify. To extract from whole-skill-default.md (move, no rewrite): Setup, Tailwind setup, Content Collections, Layouts, Islands. Then an ownership record assigns each subroutine to a blueprint phase (fresh, resumed, offer-scoped runs, one real run log as evidence), and routes are built from it. Until it lands, component-build keeps `default` (207K) and the parallel whole-build defect is recorded open. Owner phase per job is fork component-build-split.
- Q8 8a ("this is a must"): inserted extension phases move `subroutines:` to `route:`; the extension validator then rejects phase-level `subroutines:`. Contributions are fork 5.

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/slots/routeless-merged.md`

### Rows
| # | Phase | Today | Route | New size | Loss risk | Slots |
|---|---|---|---|---|---|---|
| W1 | dev-build-astro development-component-build (4 blueprints) | default 207K | new `component-build` | 79-132K, set disputed | High: Layouts, Islands, Tailwind setup, Content Collections, Fidelity check, CSS preservation exist only in whole-skill-default (C L1, B F1) | A,B,C |
| W2 | dev-build-astro redirect-rebuild (extension) | default 207K | new `build-verify`: phases/build-verify | 47.8K | Low. Check sitemap note `whole-skill-default.md:1380-1383` (C) | A,B,C |
| W3 | test-audit-technical-seo seo-spider-crawl | default 65K | existing `crawl` | 50.3K | None | A,B,C |
| W4 | test-audit-technical-seo redirect-inventory-crawl (extension) | default 65K | new `redirect-inventory`: prep/redirect-inventory | 6.4K | B: none, one pull. C: may also need whole-skill-crawl (52K) | B,C |
| W5 | design-create-components design-components (local-business) | default 38K | same content, explicit full route | 38K | None. Single-fork there, the other blueprints batch | B,C |
| W6 | test-audit-design-impeccable 3 audits (4 blueprints) | default 15K | explicit route. Composition audit: B `composition-slots` route; C unsure | 15-16K | B: composition branches before the process; fix log `composition-slot-audit.md:126` and `SKILL.md:87` | B,C |
| N1 | test-verify redirect-continuity-verify (4 blueprints) | default 22K, render checks | existing `redirect-continuity` | 4.4K | Today runs the wrong checks | C |
| N2 | test-verify report-verify (journey) | default 22K | existing `report-coverage` | 4.8K | Wrong checks today | C |
| N3 | test-verify r0-substrate-verify (journey) | default 22K | none exists | - | No substrate verify subroutine. Fog | C |
| N4 | test-verify fixture-evidence-review | default 22K | `fixture-final` | 6.3K | Fixture only | B,C |
| N5 | test-audit-journey-strategy, 17 phases | default has no entries, phase doc not injected | existing routes named like the scope | 25.8-29.9K | Worker reads its phase doc only if it chooses to: the skippable step the destination forbids | C |
| N6 | dev-build-redirects proposal, review-and-freeze, emission | default 8K, all three | three new routes, one subroutine each | 4.2-5.2K | Each phase gets the other two phases' work | B,C |
| N7 | real subsets: arch-create-wireframe, arch-create-ia, design-create-design-system, dev-lens-connector, arch-discover-providers, dev-cf-pages-deploy, dev-render-satellite | default | name it explicitly | same | None | A,C |

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/slots/routeless-merged.md`

### After rebuttals
- W4 (B,C) prep/redirect-inventory alone, 6.4K. C withdrew the crawl add-on.
- W6 (B,C) composition audit gets its own `composition-slots` route (`whole-skill-default.md:48-50`), with log `:126` and `SKILL.md:87` fixes.
- N4 (B) unresolved: `fixture-final` is render coverage only and the review phase declares no subset.
- Y1 (B,C) rule lives in `contracts-verify.ts` blueprint coverage (finds every blueprint, raw extensions, templates, composed phases), asserted from `hooks/tests/contracts-verify.test.ts` so it runs inside `hooks:verify` (`contracts:verify` alone is outside it, `package.json:164`).
- Y2 (B,C) remove the silent fallback. It lives in `inject-context.ts:109`, `subroutine-registry.ts:160-162`, `validate-log-route.ts`, documented at `handoff-schema.md:162`. (C) refuse in the handoff validator (`validate-handoff-schema.ts:1375`, pretool, before the fork starts). (B) refuse even when `handoff.route` is set, so the override cannot bypass it. Direct mode and batch exempt, explicit `route: default` allowed. Unknown routes error everywhere.
- Y3/Y4 (B,C) W1 set is not a pick. (C) Ten subroutines reach a blueprint run only through the whole default: font-setup, plugin-dependency-setup, component-library-analysis, mockup-analysis, component-build, media-asset-integration, image-prop-wiring, team-data-integration, verification-gates, build-verify; plus sections with no subroutine: Setup, Tailwind setup, Content Collections, Layouts, Islands. (B) fidelity check exists in `verification-gates.md:128-137`. (B,C) W1 needs an ownership record (which phase must do each step on fresh, resumed and offer-scoped runs) before narrowing. (C) separate leaf, after the other rows; 207K fits 280K so delivery is not blocked; the parallel-whole-build defect stays open until then. (C) the test-verify foundation phase verifies, it does not build.
- W2 (C) no verification-gates in `build-verify` (would make it 163K).
- Y5 (B,C) inserted phases move `subroutines:` to `route:`, and the extension validator then rejects phase-level `subroutines:`. Contributions (Z1) stay open and blocking: do not delete them until a route carries that work.
- Fog (C): whether the orchestrator already sets `handoff.route` for N1, N2, N5. Decides live defect vs misleading blueprint.
- Fog settled (A): `handoff-resolver.ts:495-498` sets `draft.route` only from a user overlay. Blueprint dispatch carries no route, so N1, N2, N5 and the W rows are live defects. `skill-shape-contract.md:88,100` documents the default fallback as intended and must change with Y2.

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/forks/direct-mode-route.md`

### Answer (2026-10-04)

Operator: "20a | 21a". Asked first: "routes are what? A series of subroutines in order?" (yes: a named ordered list of subroutines in the skill's `routes:` map, delivered and run exactly).

- 20a: every handoff without `blueprint` to a non-batch skill with a `routes:` map must name `route`. `route: default` allowed when written. Missing route refused before launch at handoff validation and again in the injector. Fallback removed from `inject-context.ts:107`, `subroutine-registry.ts:160`, `validate-log-route.ts:176`. Direct detected by no `blueprint`, not by `mode`. Mini-blueprint plan validation requires `route` for such phases. The docs in direct-merged M4 state one rule. Callers in M6 add the field. Old handoffs are not migrated.
- 21a: the refusal lists each route with its subroutine names, read from `routes:`. No new field.
- Reason: a missing route silently selected the largest route (F2: two small analytics fixes got the 81K plan).

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/slots/direct-merged.md`

### Findings

- M1 (A,B,C) Before the slim contract (2026-09-12) Direct handoffs named work in `subroutines`. That field is now blocked. `route` replaces it and is optional, so omission selects `default`.
- M2 (A,C) After 2026-09-12: 11 Direct handoffs, 4 named a route, 7 did not. Two D&R analytics repairs (2026-09-18, "Targeted change to the dr-maintenance analytics deliverable") got `default` = the five-step plan (81,573 chars on the consumer copy) instead of `targeted` (50,369). (C) Both workers ignored the plan and read `targeted/apply-change.md` from disk themselves. One never saw the route text because it was persisted (#122). Right outcome by worker judgement, wrong delivered text.
- M3 (B,C) Older narrow dev-build-astro Direct repairs ("Fix 3 rendering bugs", "Run `bun run build`") would each get the 207K whole build today. (B) The inspected older logs ran narrow work under the old field, so no historical run is proven to have loaded today's default.
- M4 (B,C) Docs disagree: `invoke-contract.md:50` "Route selection is not a handoff field", `handoff-schema.md:72` optional override, `skill-shape-contract.md:101,111` Direct falls back to default, `delegation.md:31` says describe the change in `objective` and trust `targeted` without setting `route`, `mini-blueprint-plan.md:21,100` route optional, phases without it resolve `default`.
- M5 (B,C) Fallback code: `inject-context.ts:107`, `subroutine-registry.ts:160`, `validate-log-route.ts:176`. The resolver passes `overlay.route` (`handoff-resolver.ts:495-503`) and never picks one.
- M6 (B,C) Callers relying on fallback: `hooks/tests/inject-context.test.ts:87-108`, `run-effort-guard-live.ts:109-124`. `run-batch-lane-trace.ts` already sets `prep`. Satellite live replay is blueprint mode (5a).
- M7 (C) 39 of 43 routed skills describe no route in the body. Route names carry no purpose. Analytics `default` and `plan` are the same list.

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/forks/checks-acceptance.md`

### Round (2026-10-04)
Sources: slots/checks-request.md, checks-A.md, checks-B.md, checks-C.md, checks-merged.md (with After rebuttals), checks-rebuttal-B.md, checks-rebuttal-C.md.

Agreed (A,B,C), binding for the leaves:
- Live check inside `completeDispatch` (`skill-completion.ts:108-146`), fed by `agent_transcript_path` from SubagentStop (`subagentstop-skill.ts:54,84-92`). No new hook (L3). Held stops keep the path. It finds the child's initial user prompt by the proven transcript shape and dispatch identity and rejects missing or ambiguous evidence.
- Failure: run recorded failed with a reason word (shell disabled naming `disableSkillShellExecution`, persisted naming `bashOutputMaxChars` below 28,000 or a host change, pages differ, incomplete). Gates and progression skipped, orchestrator reports, no retry. Not through the warning-only catch. Bounded within the hook timeout, timeout never success.
- Static coverage in blocking `hooks:verify`: `contracts:verify` added to `hooks:verify:core` (missing today, `package.json:164`). Every route, blueprint × phase × attached extension binding and fixture batch case through the real pager, fit = at most 10 pages (line packing can fill ten pages under 280,000). Every handoff skill has exactly ten page lines in order. Live-check unit tests (good, persisted, literal `!`, missing page, swapped pages, mixed fingerprints). Hook tests for both PostToolUseFailure branches with slot occupancy, the 2.1.280 floor refusal, the 20a refusal. Per-fork tests for 9a-16a, 20a-25a, 27a, 29c. Batch briefs are runtime data: the static gate covers fixtures, 13a covers the rest, and the test says so.
- Acceptance on an installed Claude Code host with the framework installed, by the leaf, recording tokens, cache and time from transcripts. Scripted run/check pair (existing `run-`/`check-` trace pattern) for: near limit (~275K, answer only on the last page), over limit refused before launch, page failure after validation releasing the slot (scratch-only extra PreToolUse hook grows a fixture library), oversize handoff spanning pages, shell disabled, `bashOutputMaxChars` below 28,000. Near-limit and slot cases also on 2.1.280. By hand with the live check: heaviest real route with late-section work proven by output, heavy batch slot after regroup, fresh local-business project through the new `data-extraction-prep` route. Saved evidence reviewed independently.
- Permission runs launch without `--dangerously-skip-permissions` (all existing launchers pass it: `lib/session-trace.ts:114`, `run-effort-guard-live.ts:165`, `check-batch-lane-trace.test.ts:121`, `check-slot-scratch-run.test.ts:38`).
- No CI in this chart. Nothing runs tests automatically today (`release-branch.yml` runs none). The live check is the automatic regression check, the static gate runs by hand. CI goes Off route.
- Inline skills out of scope (destination names forked runs).

### Answer (2026-10-04)
Operator: "31a | 32a | 33a".
- 31a: each page prints one short line with page number, full-build length and full-build fingerprint (sha256), counted inside the page. The live check passes when ten lines appear in order 1-10, all name the same fingerprint and length, and the joined bodies match. No rebuild at completion. Replaces delivery 4a's "compares the delivered prompt to one fresh build". Reason: helpers edit injected `.spec` files during normal runs, so a rebuild gives false failures.
- 32a: the door proves near-280K arrival and page-command permissions under framework settings and hooks before handoff. Slot release after a page failure is a leaf done-criterion (hook test plus the scripted live case), per 12a.
- 33a: a route or case needing the tenth page (over 9 × 28,000 = 252,000) prints a warning with route and page count and still passes. Replaces delivery 3a's "fails ... near it".

### Door proofs (2026-10-04, 32a)
Record: slots/proof-C.md (run by C, request slots/proof-request.md). No `--dangerously-skip-permissions`. Total about $3.55.
- P1 near-280K arrival: pass on 2.1.289 and 2.1.280. 279,900-character first prompt, ten 31a fingerprint lines in order and equal, joined bodies hash-match, no `<persisted-output>`, worker reported the page-10 fact. Stand-in pager, print mode.
- P2 page commands under framework settings and hooks (2.1.289, byte-identical settings, real hooks): all ten ran, no denial, no framework hook saw or changed them (PreToolUse Bash does not fire on `!` lines). Effort guard and SubagentStop ran normally.
- P2 limit: the scratch workspace was untrusted, so `permissions.allow` was ignored. The page lines ran because the skill lists `Bash` in `allowed-tools`. With `allowed-tools: [Read]`, page 1 is refused with no fork, even with a settings or `--allowedTools` Bash allow.
- A verified: 11 skills with an inject line lack `Bash` in `allowed-tools`. 5 batch workers (run inside a slot that has Bash), `_template`, and 5 ordinary skills: admin-create-resume-state, admin-design-mini-blueprint, arch-discover-page-schema, dev-build-emdash, dev-build-redirects.
- Presented: Q34 (34a every skill with page lines lists `Bash` in `allowed-tools`, static check; 34b rely on settings allow and prove it in a trusted consumer).

### Answer, Q34 (2026-10-04)
Operator: "34b, I don't want to do it on a per skill basis, that's just crazy. They all need to be able to do it all the time."
- 34b: page-line permission comes from framework settings for every skill, not per-skill `allowed-tools`. The door proves it in a trusted consumer before handoff.

### Q35 (2026-10-04)
34b proof stopped: the scratch consumer under `.temp/` was untrusted, so settings allow rules were ignored (slots/proof-34b-C.md). Trust is per path, not inherited from the framework folder.
Operator: "35a". The operator accepts the trust dialog once at `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer` after C rebuilds it. Human-only prerequisite, owner: operator.

### 34b proof (2026-10-05)
Record: slots/proof-34b-2-C.md. Trusted consumer `.temp/proof-34b/consumer`, framework settings byte-identical, skill `allowed-tools: [Read]`, print mode, no skip flag. About $2.84.
- Framework settings today refuse page line 1, with and without `$(...)`: the blanket `"Bash"` allow does not cover `!` lines (R1, R3, 2.1.289).
- Adding `"Bash(bun:*)"` to `permissions.allow` passes: ten pages, 279,845-character prompt, fingerprints match, page-10 fact reported, on 2.1.289 (R2) and 2.1.280 (R4).
- Limits: only that rule text tried; deny rules not exercised; print mode only; positional probe skill (no handoff validation, slot claim or completion gates); each consumer must be trusted; 2.1.281-2.1.288 not run.

Binding shape (A, C proof, B final-shape check slots/perm-final-B.md):
- `"Bash(bun:*)"` in framework `.claude/settings.json` `permissions.allow`. Framework-owned and shipped by admin-factory-update (`test/replay-consumer.ts:436,561`). No per-skill `allowed-tools` change.
- Static check in hooks:verify: the rule is present and every page line starts with `bun `.
- A refused page line yields no child transcript, so its reason comes from the existing Skill failure path (`posttool-failure-skill.ts:58-81`), keeping the actual error text and releasing any claimed slot (B). The reason names the allow rule or trust only when the error shows it. Deny rules and hook refusals stay effective (B).
- Acceptance includes a real handoff skill and a slot with the shipped settings (B).

### Answer, Q36 (2026-10-05)
Operator: "36a". Acceptance runs reuse the trusted consumer path `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer`, rebuilt by the leaf as needed. No new trust step. Needs sheet: nothing else needed from the operator (no outside-account keys; acceptance creates no Google resources).

### Excluded here

- 7a and W1's split: owned by component-build-split. Until it lands this leaf writes an explicit `route: default` on `development-component-build` (7a: "Until it lands, component-build keeps `default`").
- 8a and the inserted-phase rows W2, W4, N1, N6, and N4: owned by extension-routes (25a gives N4 `invariant-adherence`, superseding the row's `fixture-final`). N3: owned by substrate-verify-route (24a).
- From checks: only the 20a refusal hook test and `contracts:verify` in `hooks:verify:core` belong here. Everything else is paged-injection, delivery-live-check, host-version-floor, batch-size-fit and context-acceptance.
- Old handoffs on disk are not migrated (20a).

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Cheapest sufficient test: `contracts-verify.test.ts` cases for each phase kind (raw blueprint, template, extension, composed), a hook test for the 20a refusal and the blueprint-phase refusal with `handoff.route` set, and injector tests for unknown and missing routes. Row fixes are proven by the same coverage passing on the real blueprints.
- Delete outdated expectations with their reason: tests that relied on the fallback (`inject-context.test.ts:87-108`) are changed to set `route`, not deleted.
- Repo-wide check allowed: criterion 1 cites `contracts:verify`, because the property "no phase anywhere lacks a route" is only proven by walking every blueprint.

## Leaf architecture

Owned surfaces:
- `.claude/workflow/scripts/contracts-verify.ts` blueprint coverage and `hooks/tests/contracts-verify.test.ts` (Y1). `package.json` `hooks:verify:core` gains `contracts:verify` (`:164`).
- Handoff validation `validate-handoff-schema.ts:1375` (pretool) and the injector for 5a and 20a refusals.
- `inject-context.ts:107-109`, `subroutine-registry.ts:160-162`, `validate-log-route.ts:176`.
- Blueprints under `workspaces/*/blueprints/` (including `_template.md`) and the skills gaining routes in rows W3, W5, W6, N2, N5, N7.
- Docs in direct M4, callers in direct M6 (`run-effort-guard-live.ts:109-124`).

Direct mode is detected by no `blueprint`, not by `mode`. Batch skills are exempt.

Exclusions: no new route purpose field (21a), no migration of old handoffs.

Line references were inspected at framework `89714d0ae`. origin/main was 26 commits ahead at handoff and none of those commits change the cited logic. If a line moved, find the same code by name.

Chart: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/CHART.md`. Peer leaf review: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/slots/leaf-review-B.md`, `leaf-review-C.md`. Tags (A), (B), (C) mark lines changed by that review.
