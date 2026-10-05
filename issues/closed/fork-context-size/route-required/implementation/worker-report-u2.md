# Worker Report — brief-2 (route-required U2+U3)

Commits on detached HEAD:
- `1499a2e11` feat(blueprints): name explicit routes on every routed phase
- `f16e4731d` docs(workflow): state route-required rule for routed skills

## Changed files and reasons

Content commit (`1499a2e11`):
- `.claude/skills/test-audit-design-impeccable/SKILL.md` — added `composition-slots` route -> `phases/composition-slot-audit`; Execution paragraph lists the route directly (branch sentence dropped); Subroutines table "use when" cells updated.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/whole-skill-default.md` — removed the "Phase Branch" block (superseded by the named route).
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` — frontmatter description now says `composition-slots` route; log line `Route: default (composition-maps-impeccable-audit: composition-slot-audit)` -> `Route: composition-slots`.
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` — `seo-spider-crawl` -> `route: crawl`.
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` — `network-research`/`network-build`/`network-deploy` -> `route: default`; `per-site-domain-purchase` -> `route: per-site`; prose "absent route: means the skill's default route" -> route-required wording.
- `.claude/workspaces/website/blueprints/local-business-website.md` — `information-architecture`, `wireframing`, `design-system`, `design-system-impeccable-audit`, `design-components`, `design-components-impeccable-audit`, `development-component-build` -> `route: default`; `lens-client-review` -> `route: site-review`; `composition-maps-impeccable-audit` -> `route: composition-slots`.
- `.claude/workspaces/website/blueprints/ecommerce-website.md` — `wireframing`, `design-system`, `design-system-impeccable-audit`, `design-components-impeccable-audit`, `development-component-build` -> `route: default`; `lens-client-review` -> `route: site-review`; `composition-maps-impeccable-audit` -> `route: composition-slots`.
- `.claude/workspaces/website/blueprints/national-brand-website.md` — same set as ecommerce.
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — `design-system`, `design-system-impeccable-audit`, `design-components-impeccable-audit`, `development-component-build` -> `route: default`; `lens-client-review` -> `route: site-review`; `composition-maps-impeccable-audit` -> `route: composition-slots`.
- `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md` — 17 unrouted `test-audit-journey-strategy` phases gained `route:` equal to their `scope:` (intake, harvest, recon, sweep, keywords, substrate, diffusion-curve, reach, relevance, relatability, manifesto, identity, nurture, crm, reliance, reality-pr, reality-audit); `report-verify` -> `route: report-coverage`.
- `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` — `deploy` -> `route: per-pitch`.
- `.claude/extensions/journey-strategy-buildout/extension.yaml` — `journey-strategy-distill` -> `route: distill` (manual `journey-strategy-audit-call` exempt).
- `.claude/workspaces/global/blueprints/_template.md` — `route: default` on `delegated-phase`, `route: <route-name>` on `next-phase-dispatch` and grouped-example `development-component-build`; Phase 1 dispatch bullet rewritten (delegation = named route with empty entry list, e.g. `default: []`; omission on routed skill = error); Phase 2 bullet notes mandatory ordered list.

Docs commit (`f16e4731d`):
- `.claude/workflow/orchestrator/invoke-contract.md` — :50 and :148 now state route-required (no implicit `default`).
- `.claude/workflow/orchestrator/handoff-schema.md` — `route` field row (Direct mode required on routed skills); :100 injector resolution chain drops `then default` and names the refusal cases; :162 removed-fields paragraph updated.
- `.claude/workflow/skill-shape-contract.md` — :88 discriminator, dispatch table rows (routeless phase = refused; Direct = `handoff.route` required), Direct Mode Preservation rewrite, :118 objective rule, :143, :149 field table, :164 Named Routes paragraph.
- `.claude/workflow/orchestrator/delegation.md` — :31 and :40 now say invoke `dev-build-astro` with `route: targeted`.
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — field card comment and Route Resolution section: `route` required for routed skills.
- `.claude/schemas/blueprint.schema.yaml` + `.claude/schemas/extension.schema.yaml` — `route` description: required when skill has routes map; no implicit `default`; explicit `default` allowed.
- `.claude/workflow/scripts/run-effort-guard-live.ts` — `handoffJson` gains `route: 'live-smoke'` (tolerated no-op scalar on batch fixture worker).

## Tests run

- `bun install` — 599 packages, ok (worktree had no node_modules).
- `AKROGON_BASE=11b0b9270bc47c82587ebdf49b9751a5c4e276e7 bun run hooks:parity` — 17 pass / 0 fail.
- `bun run contracts:verify` — `contracts: ok` (only pre-existing `malformed outputs_written` warnings; the route-presence finding kinds do not exist until wave-2 U4 lands).
- `bun run hooks:typecheck` — clean (covers the run-effort-guard-live.ts edit).
- js-yaml parse of every `.claude/workspaces/*/blueprints/*.md` frontmatter: every phase whose skill is non-batch and has a `routes:` map now carries `route:` naming a real key; all route values verified against the parsed `routes:` maps of the target skills. Remaining unrouted phases are all exempt: `manual`/`internal`, batch skills (`write-batch`, `design-variant-batch`, `design-compose-batch`, `dev-extract-batch`, `dev-assemble-batch`, `write-satellite-batch`, `test-rendered-satellite-batch`), and no-`routes:`-map skills (`blepsis`, `write-draft-pitch-copy`, `admin-project-status`).
- AC7 sweep: `grep -rnE "resolves the .default.|fallback.*default.*route|Absent means .default.|..."` over `.claude/docs/ .claude/workflow/ .claude/schemas/ .claude/workspaces/` — all owned files now state the one rule; no stale claims remain in owned scope.
- `grep -n` proofs: `route: crawl` technical-seo-audit.md:19; `route: composition-slots` at advertising:92, ecommerce:120, local-business:122, national-brand:120; `route: report-coverage` journey-strategy-audit.md:109; `composition-slots` SKILL.md:55/:70/:89; composition-slot-audit.md log line reads `Route: composition-slots`; run-effort-guard-live.ts:115 `route: 'live-smoke'`.

## Out-of-scope stale hits found by the AC7 sweep (reported, not touched)

- `.claude/docs/creating-components.md:234` — describes a `handoff.subroutines` field that the schema removed; stale beyond route claims (file not in owned list).
- `.claude/workflow/orchestrator/extension-composition.md:49` — "(the skill's `routes:` map; `default` when the phase carries no `route`)" (file not in owned list).
- `.claude/schemas/skill.schema.yaml:198` — routes description still says "absent means `default`" (file not in owned list).
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts:56,63,68,69` — inline phase fixtures missing `route` for `network-research`, `network-build`, `network-deploy`, and stale `route: 'default'` on `per-site-domain-purchase` (should be `per-site`) — mirrors the blueprint but is outside owned paths.
- `.claude/workflow/scripts/run-satellite-live-replay.ts:136` — comment "(default route)" for `network-research`; consistent with the new `route: default` but worth a look by that file's owner.

## Known limitations

- `contracts:verify` is green but does not yet emit `phase-route-missing`/`phase-route-unknown` findings; that check lands in wave-2 U4. Route correctness here is evidenced by the frontmatter parse + skill `routes:` cross-check, not by the contract checker.
- Runtime still tolerates omitted `route:` (inject-context `?? 'default'` fallbacks) until U1 lands; docs now describe the landed-rule end state, so docs and current runtime disagree transiently by design.
- `development-component-build` keeps `route: default` (207K whole-skill load) until component-build-split lands; preserved limitation.
- `_template.md` keeps the `<route-name>` placeholder on `hard-pinned-phase` and `next-phase-dispatch`; `delegated-phase` uses literal `default` as the delegation example.

## Unverified criteria

- None known. AC1-AC7 all satisfied; AC1 verified by parse (not by contracts-verify, which lacks the check until U4).
