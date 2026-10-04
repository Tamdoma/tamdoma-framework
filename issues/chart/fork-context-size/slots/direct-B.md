This round settles whether a Direct handoff must state its execution route. The blueprint fix leaves Direct mode exempt. That still lets an omitted field select a whole build for a small repair. I recommend explicit route selection for non-batch handoff skills that declare a routes map, including explicit `default` for the full outcome. No consumer history is rewritten.

### 1 · Must a Direct handoff name the route it intends to run?

Today, no blueprint and no route means `default` (`.claude/skills/_shared/scripts/inject-context.ts:104-110`). For `dev-build-astro`, that selects `phases/whole-skill-default`, while `apply-change` selects only `targeted/apply-change` (`.claude/skills/dev-build-astro/SKILL.md:338-357`). The distinction controls both loaded libraries and mandatory execution, not just prompt size (`inject-context.ts:149-179`; `dev-build-astro/SKILL.md:416-422`). A small objective does not authorize skipping a non-empty route.

Research: operator · `forks/direct-mode-route.md`, `forks/routeless-phases.md`, `forks/component-build-split.md`, `forks/scope.md`, read 2026-10-04 · Blueprint routing, the component split and host admission are taken, but Direct omission remains open. This question changes only that exemption. Better-than-training · inspected injector and skill routes above, plus [Claude Code skills documentation](https://code.claude.com/docs/en/skills#inject-dynamic-context), read 2026-10-04 · `!` output is inserted before the worker receives the skill body, so the caller must select the intended context before execution.

- **1a (recommended)** Require a non-empty declared `handoff.route` on every Direct invocation of a non-batch handoff skill with a routes map. Keep `route: default` valid. Enforce at admission and in injector route resolution, so standalone printing cannot silently retain the old behavior. The orchestrator chooses from the advertised routes and passes it through the resolver overlay. This removes implicit whole-skill dispatch without removing full outcomes. Cost: update affected docs, test fixtures and script-generated Direct handoffs. Old routeless handoffs need a reviewed route before replay.
- **1b** Keep the fallback. Document that omission explicitly requests the default route, and tell the orchestrator to use a narrow route for repairs. Existing callers continue working. Cost: missing route remains indistinguishable from intentional full execution, and instruction-only selection does not prevent the wrong mandatory plan.
- **1c** Require a route only when a skill has more than one route. Single-route callers retain omission. Cost: adding a second route changes the validity of existing Direct handoffs, and callers still learn two rules. This avoids some fixture edits but keeps an implicit choice.

Pitfalls avoided: 1a leaves positional skills, batch worker bodies and skills without routes maps outside the requirement. Batch uses its own body/library contract (`inject-context.ts:113-148,168-176`), so it must not be forced through ordinary route lookup. Existing unknown-route refusal remains (`.claude/hooks/validation/validate-handoff-schema.ts:1371-1377`). Admission, manifest selection and context printing must use the same selected route. Do not infer it from objective wording, old subroutine fields or `inputs.scope`.

Evidence from consumer history, read 2026-10-04:

I walked `/home/ivan/Work`, excluding `.git`, `node_modules`, `issues`, `vendor`, `dist`, `.next` and `.astro`, and excluded the framework itself. I parsed JSON below `.spec/**/handoffs`, excluding `*.log.json`. This includes ignored files, unlike the first `rg --files` scan. It is a filesystem inventory, not proof every saved handoff ran.

- 1,022 files examined. One could not be parsed: All American Carpet Cleaning's `2026-07-12T02-00-00Z__lens-client-review.json`.
- 234 parsed objects named a skill and had no truthy top-level blueprint. Only 160 explicitly said `mode: direct`. The other 74 used legacy modes or omitted mode, so they are not counted as current Direct invocations.
- Of those 160, 157 omitted route. Three stated one: All American Carpet Cleaning's September 22 component redesign (`targeted`), Astro implementation (`apply-change`), and final audit (`default`). The four-route count across all 234 includes a non-Direct `go-live` handoff.
- 70 of the 160 still carried top-level `subroutine` or `subroutines`. Another 87 had neither route nor either legacy selection field. These figures do not certify compatibility with today's schema.

| Direct skill | Saved handoffs |
|---|---:|
| admin-create-resume-state | 25 |
| dev-build-astro | 25 |
| write-content | 22 |
| admin-apply-framework-update | 14 |
| test-audit-deliverable | 12 |
| admin-design-mini-blueprint, dev-lens-connector | 11 each |
| design-create-components | 10 |
| test-verify | 5 |
| admin-activate-workspace, test-audit-technical-seo, arch-create-analytics-config | 3 each |
| admin-fetchmerge, test-audit-journey-strategy, test-content-quality, admin-project-status, design-create-mockup | 2 each |
| admin-select-extensions, design-create-design-system, dev-cf-workers-setup, dev-build-redirects, test-audit-design-impeccable, manual-design-presentation | 1 each |

Concrete cases distinguish historical execution from current resolution:

- Yale Pest: `/.spec/workspaces/website/orchestrator/handoffs/2026-04-01T12-00-00Z__fix-rendering-bugs.json:4-9` in `/home/ivan/Work/personal/Net Reach Consulting/Yale Pest` says Direct, no blueprint, and old singular `subroutine: targeted/apply-change`. Its corresponding `logs/development/dev-build-astro/2026-04-01-fix-rendering-bugs.md:2-7,14-34` records that targeted repair and template edits. It does not establish that the historical fork loaded today's default.
- D & R Maintenance: in `/home/ivan/Work/personal/Net Reach Consulting/D & R Maintenance & Office Cleaning/.spec/workspaces/website/`, `logs/development/dev-build-astro/2026-09-10-dr-maintenance-json-ld-schema.md:12-23` explicitly records the old non-empty `handoff.subroutines` and only `targeted/apply-change`. `logs/testing/test-audit-technical-seo/2026-09-10-dr-maintenance-meta-title-cap.md:3-8,15-22` records `planning/meta-tag-generation` and one title-row correction. Their named handoff JSON files are absent now. Neither log proves a routeless whole-default injection. The current SEO default is setup, crawl, planning and validation (`.claude/skills/test-audit-technical-seo/SKILL.md:277-282`), much broader than that repair.
- All American Carpet Cleaning: `/home/ivan/Work/personal/Net Reach Consulting/All American Carpet Cleaning/.spec/workspaces/website/orchestrator/handoffs/2026-09-22T02-00-00Z__redesign-cta-popup-build.json:4-10` already states `route: apply-change` for a bounded popup addition. This is the explicit selection 1a preserves.

Finding: the inspected repair logs establish narrow intent and narrow work under older selection contracts. I did not establish a historical fork that actually loaded today's whole-skill default for those repairs. The present code establishes that outcome for a routeless, non-batch handoff reaching the injector. Removing old `subroutines` without choosing a route is unsafe migration. Several historical envelopes are already rejected for removed fields (`validate-handoff-schema.ts:1242-1255`). No transcript-delivery claim is inferred from a saved JSON or completion log.

Who writes the handoff:

The orchestrator drafts through `handoff-resolver.ts`, adopts its report, verifies inputs and writes JSON (`.claude/workflow/orchestrator/invoke-contract.md:36-50,93-100`). The resolver passes `overlay.route` into the draft (`.claude/hooks/infrastructure/handoff-resolver.ts:495-503`); it does not choose an appropriate narrow route from the objective.

The docs conflict. `invoke-contract.md:50` says route selection is not a handoff field. `handoff-schema.md:72` calls it an optional override, `:106-111` gives Direct setup without a route, and `skill-shape-contract.md:101` explicitly permits Direct default fallback. Yet `delegation.md:31` points focused Astro work to `targeted`. All these locations need one consistent Direct rule, including how the caller chooses and supplies it. No new CLI flag is necessary because the existing overlay supports route.

Script writers also exist. `run-batch-lane-trace.ts:528-533` already writes an explicit Direct `prep` route. `run-effort-guard-live.ts:109-124` writes a routeless Direct synthetic worker handoff. Inspect its generated worker manifest before deciding whether it falls under 1a, rather than exempting all probes. The ordinary batch writer has its own handoff path (`.claude/skills/_shared/scripts/batch-lane.ts:180-198`).

Replay and test cost:

`inject-context.test.ts:87-94` currently expects omitted Direct route to print `phases/whole-skill-default`. Under 1a, intentional default tests must state `route: default`, and omission must fail for routed skills. This is a changed contract, not a reason to leave production fallback intact. The satellite live replay uses Blueprint handoffs (`.claude/workflow/scripts/run-satellite-live-replay.ts:1106-1107,1167-1168`); do not classify all replay scripts as Direct callers. Audit the actual handoff constructors, including lower-level resolver and injector fixtures. Archived consumer files stay untouched. A resumed run gets a newly reviewed handoff, not an automatic compatibility rewrite.

Missing forks: no extra fork is needed to decide omission. If an actual required Direct task has no suitable advertised route, its missing execution surface needs its own bounded question. Requiring a route does not itself invent that surface or make `default` an appropriate repair plan.

Reply `1a`, `1b`, `1c`, or a free-text answer.

Challenge check

The strongest case for retaining fallback is backward compatibility, especially for simple single-route skills and test callers. Explicit `default` preserves their outcome with a small caller edit. The historical repairs do not prove the current fallback caused a bad run, so this recommendation rests on inspected present dispatch semantics, not that accusation. Acceptance must show a narrow explicit route selects the corresponding context and execution entries, explicit default still selects the whole outcome, omission fails before launch for routed Direct skills, and positional/no-map/batch callers retain their own contracts. No source changes or consumer calls were made in this round.
