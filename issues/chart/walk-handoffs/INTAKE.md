# Intake: walk-handoffs

## Scope

An operator can't get the built-site Lens review link while an earlier phase waits, and three drafted deploy handoffs are refused by their own checks. The report holds no operator decision.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1041
- Operator: door message 2026-12-10, t4vv

## Source: operator door message 2026-12-10 (switch-on)

I just pulled another set of issues. You need to look at them, consolidate them, categorize them, and then you need to chart them out. When you're done, use Akrogon OOntext to start the pipeline. The watcher agent is in the w-framework tab. Use AGY Neon High as a slot B consultant, and also use Fable 5.2 Medium Effort as a slot C consultant. Full autopilot mode. Elegance, simplicity, and clarity. Be a systems thinker. Think about all the issues from the systems perspective. Can we use less code than needed, and can we actually remove redundant code that is causing these problems? Think about that first before cramming new code on. Look at all of the reinforcing and balancing loops, their targets, and all the signals. Look at how we can improve all of that.

## Source: Tamdoma/tamdoma-framework#1041

# Lens site-review round cannot open before the analytics phases: resolver refuses a direct dev-lens-connector site-review draft and no reorder lane exists

Source: Tamdoma/tamdoma-framework#1041
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1041

Origin repo: MDConsultingNY/facial-mania-med-spa

Unverified intake.

## Observation

On `local-business-website`, the current phase was `analytics-apply-preflight`, which waits on a GTM container ID the operator does not have yet. The operator asked for the built-site Lens review link first (phase `site-client-review`, `dev-lens-connector` route `site-review`).

- `dev-cf-workers-deploy` with `deploy_action: review_deploy` (direct mode, route `review-deploy`) resolved and ran: commit, push, Workers Build, widget and CSP probe all passed.
- The Lens step did not resolve. `handoff-resolver.ts draft dev-lens-connector --mode direct --workspace website ...` with overlay `route: "site-review"` exited 1 with:

```
walk handoff matches repairs phase "site-client-review" at the current slot or later; only a phase earlier than the current slot may be carried
```

`advance-phase.ts` accepts only `--from`, `--manifest` and `--gate-handoff`. `rewind-phase.ts` accepts only `--to`. No operator lane was found to run or defer a phase out of order.

Three smaller defects showed up in the same deploy flow:

1. Bring-up halted `INVALID_HANDOFF` because the resolver-drafted `bring_up` handoff carried `inputs.workspace`, which the `bring_up` schema branch rejects (`unevaluatedProperties: false`). It passed after the key was removed by hand. The same happened for `review_deploy`.
2. The resolver reported `affected_files` as `MISSING` for `review_deploy` when the overlay passed `affected_files: []`. Blueprint Phase 6r's first pass says to pass `affected_files: []`, and the schema allows an empty array.
3. The first prep run halted `INVALID_HANDOFF` for a missing `zone_id`. The prep schema requires the key (null allowed), but the `dev-cf-workers-deploy` SKILL.md manifest lists `zone_id` as optional, so the resolver did not ask for it.

## Location

- Workflow: website blueprint `local-business-website`, phases `analytics-apply-preflight` (current) and `site-client-review` (Phase 6r)
- `.claude/hooks/infrastructure/handoff-resolver.ts`: `deriveWalkRepairsIdentity` (~1097-1111), `hasValue` (139-144), workspace merge (~745-750)
- `.claude/hooks/infrastructure/handoff-route.ts`: `resolveWalkRepairsPhaseMatch` (121-145), `walkSlotRefusal` (149-151)
- `.claude/workspaces/website/blueprints/local-business-website.md`: phase list (~266-287) and Phase 6r text (~1327-1336)
- `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json`: `review_deploy` branch (~17-34), prep `required` (~42-60), `workspace` defined only in the prep branch (46, 65)
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`: `zone_id` under prep `optional` (~71-74)

## Reproduction

1. With the blueprint state at `analytics-apply-preflight`, draft `dev-lens-connector --mode direct --workspace website --project <p>` with overlay `{"route":"site-review","inputs":{"site_host":"<host>.workers.dev","built_dist_path":"website/dist/index.html","deployment_evidence_path":"<workers-review-deploy.json>"},"outputs":{"deliverable_dir":"/.spec/workspaces/website/deliverables/development/<p>/"}}`. The resolver throws the walk-slot refusal.
2. Draft `dev-cf-workers-deploy` for `deployment-bringup` with `--workspace website`, then dispatch. Preflight halts `INVALID_HANDOFF` on `inputs.workspace`.
3. Draft `dev-cf-workers-deploy --mode direct` with overlay `inputs.affected_files: []` and `deploy_action: review_deploy`. Resolver status is `MISSING` with `affected_files`.
4. Draft prep for `deployment-prep` without `zone_id` in the overlay. Resolver status is `RESOLVED`, and the skill then halts `INVALID_HANDOFF` for the missing `zone_id`.

Frequency: each occurred every time it was tried in this session.

## Expected behavior

The operator can get the built-site client-review link while an earlier phase waits on operator input, by an approved reorder or defer, or by a direct dispatch that is not carried as the later phase. Resolver-drafted deploy handoffs pass the deploy handoff schema without hand edits.

## Urgency

This blocks client review of a deployed preview until unrelated analytics inputs arrive. Workaround used, by operator decision: the Lens handoff was written by hand without the resolver. `register-site-host` and `open-site-round` then ran, round 1 opened, and the link is recorded in `site-review/session.json`. The later `site-client-review` phase still has to run in order and is expected to reuse that link. That reuse is unverified. For the small defects: delete `inputs.workspace` by hand, resolve with a placeholder `affected_files` and then set it to `[]`, and add `zone_id: null` to the prep overlay.

## Suspected cause

- **Main defect (phase order).** `deriveWalkRepairsIdentity` treats any direct draft whose (skill, route) matches a `repairs_with` phase as a walk handoff for that phase. It throws when the phase sits at the current slot or later. `site-client-review` has `repairs_with: dev-assemble-batch` and route `site-review`, so a direct Lens site-review dispatch always matches and is refused until analytics completes. No phase-control script offers an operator-approved skip, defer or reorder.
- **(1) `workspace` key.** The workspace merge sets `mergedInputs.workspace = input.workspace` whenever `--workspace` is passed. The deploy schema defines `workspace` only in the prep branch, and the other branches set `unevaluatedProperties: false`.
- **(2) Empty `affected_files`.** `hasValue` returns false for an empty array, so a required array input that is legitimately empty resolves as `MISSING`.
- **(3) `zone_id`.** The SKILL.md manifest (optional) and the handoff schema (required) disagree.

Whose view: both.

Files read: `handoff-resolver.ts` (the regions above), `handoff-route.ts`, `advance-phase.ts` header and flags, `rewind-phase.ts` flags, the blueprint phase list and Phase 6r, `deploy-handoff.schema.json` (`review_deploy` and prep branches), and the `dev-cf-workers-deploy` SKILL.md manifest and dispatch notes.

Not inspected: whether `site-client-review` reuses an existing `site-review/session.json` round when it later runs in order, whether another documented orchestrator lane covers out-of-order phases, and the go_live branch after the #949 fix.

Related reports: Tamdoma/tamdoma-framework#949 (closed). It has the same `inputs.workspace` mechanism, reported for `go_live`, and its body names "possibly other non-prep" branches. `bring_up` and `review_deploy` still fail this way. Searched Tamdoma/tamdoma-framework, all states: own reports since two days back (none), plus the queries "walk handoff slot", "phase out of order", "deploy-handoff workspace" and "affected_files empty" (limit 8 each). No other match by mechanism.

## Agent findings

From the session map (issues/chart/verify-signal/slots/map-merged.md and map-rebuttal-C.md, map-rebuttal-B.md there), not yet checked again:

- Agreed 7: zone_id stated the same in the manifest and the schema; inputs.workspace already fixed on main (C accepts: `receiverDeclaresWorkspace` writes the key only for the active variant, and the manifest declares `workspace` under prep only). "Delete the dead env flag" was #1038's, now in consumer-install.
- R10 phase order: A and C, a direct dispatch is never carried as a walk phase; B, keep the carry for earlier phases (d419ba6407, #816, added it) and delete only the `current-or-later` refusal, so those drafts stay direct.
- R11 empty lists: A, `hasValue` per schema; C, fix where MISSING is decided, because `hasValue` also orders the sources in `resolveImmediateEntry` and an empty list would then win over a filled one.
