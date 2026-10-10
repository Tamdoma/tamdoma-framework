# Plan: lens-review-hub-publish

Synthesized by slot A from the locked design (`design.md`) and live surfaces. `debate: no` — no positions or rebuttals ran. The design's binding decisions are accepted verbatim. The selection-active-set dependency is merged and its reader, writer, guards and consumers are live on this worktree's base; this leaf owns only the route repair, the conformance check, publish-flow gaps, blueprint/orchestrator instruction updates, and the live proof.

## Decisions

- **D1 — Route revert (bug fix).** The four blueprints' mockup `lens-client-review` phase declares `route: default` (doctor → provision → publish), reverting e9e8fa5df's `site-review`: `.claude/workspaces/website/blueprints/local-business-website.md:94`, `national-brand-website.md:92`, `ecommerce-website.md:92`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:72`. The built-site `site-client-review` phases keep `site-review`; only the mockup phase changes.
- **D2 — Conformance check.** `contracts-verify.ts` gains a check over `routePhases` (already collected from every blueprint and extension manifest): a phase named `lens-client-review` assigned to `dev-lens-connector` whose declared route resolves to an entry list lacking `connectors/publish` produces a finding naming the blueprint file and phase. `loadRouteSkillInfo`/`RouteSkillInfo` is extended to keep each route's entry list, not just the keys, so the check resolves `default` → `[doctor, provision, publish]` correctly. A phase with no `route:` keeps failing via the existing `phase-route-missing` finding. Handoff-level same-phase `pull` and earlier-phase `resolve` overrides are unaffected: they are `route` keys on the dispatching handoff, not phase declarations, and `resolveRouteEntries` already honors them.
- **D3 — Interrupted mirror is unresolved.** `upload.ts` mirrors upload-then-prune: batch writes complete, then remoteBefore-only paths are deleted, then remote-set equality asserts. Any mid-run failure (batch error, prune error, equality mismatch) throws before or during prune, so the mirror is left unresolved and nothing is silently pruned. `publish.md` Step 3 states this explicitly: an interrupted upload reports `HALT: LENS_RUNNER_COMMAND_FAILED`, the mirror stays unresolved, and no remote prune is claimed.
- **D4 — Hub link stability.** The review link start URL is `https://<mockup_host>/<client_slug>/` — the gallery hub. `ensure-review-link.ts` reuse-or-create semantics keep one active link per start URL, so the link survives selection, pruning and refinement. No code change; the live proof asserts identical URLs across two publishes.
- **D5 — Relayed pick resolved against published record.** The orchestrator resolves the client's relayed pick against the active round's recorded publish set (`_lens-review/round-NNN/publish.json` paths + SHA-256 hashes, the same list staged under `_lens-publish/round-NNN/`), then writes it through `select-mockup.ts select <path> --words "<verbatim>"` (the single writer; the fields are otherwise guarded). A pick naming a path absent from the published set is refused before the writer runs. A failed annotation pull leaves the saved pick in place — the selection fields are independent of pull state. This is written into the checkpoint contract of all four blueprints (the local-business-website.md Selection machine text is canonical; the other three get matching wording).
- **D6 — Refine dispatch recheck.** Before dispatching `mockups-refine` the orchestrator re-reads `orchestrator/state.md`: `selected_artifact_path`/`selected_artifact_hash` must still match the pick saved at relay, and `chosen_variant_path` is derived from that record (round 1) or `final.html` (round N) — never from a caller-supplied path. Enforcement: `handoff-resolver.ts` `resolveChosenVariant` treats a caller-supplied value that differs from the recorded selection as a conflict (AMBIGUOUS result naming both paths), not an override; an equal value resolves identically. The existing page-assembly test asserting overlay-beats-selection is rewritten to assert the conflict refusal.
- **D7 — Fixture-verified publish semantics.** Selection-aware staging, gallery and evidence are already landed (selection-active-set). This leaf extends the connector fixture tests so criterion 2 is pinned here too: staged set and gallery equal the recorded selection's artifact and its local-asset closure, a stray `.html` in the mockups dir is never staged or linked, and `check-review-evidence.ts` hashes the staged bytes against the selection record.
- **D8 — Live proof on Lens Upload Verification.** One live run under the recorded grant (readiness.yaml): preflight asserts the project lists 0 files; `ensure-domain` creates the serving domain first (START_URL_NOT_ALLOWED otherwise); upload publishes a two-design set, then a one-design set; the second run records pruning of the excluded design's remote paths; `ensure-review-link` is called both times and returns the same hub URL; the hub lists one card after the second publish. Cleanup deletes every recorded written path by exact path, the created review link, and the created domain, then reads each back absent (list, served 404, link list, domain list). The interrupted-mirror case is proven in the fixture/test layer (upload failure mid-run leaves remoteBefore-only paths), not by injecting a live failure.

## Read-first

- `.claude/workflow/scripts/contracts-verify.ts` — `routePhaseRefs`, `loadRouteSkillInfo`, `checkPhaseRoutes`, `runBlueprintCoverageChecks` (lines ~620–710, ~950–990).
- `.claude/hooks/tests/contracts-verify.test.ts` — fixture-root pattern for conformance findings.
- `.claude/hooks/infrastructure/subroutine-registry.ts:155-166` — `resolveRouteEntries` override semantics.
- `.claude/hooks/infrastructure/handoff-resolver.ts:386-481` — `confirmedChosenVariantPath`, `recordedSelectedArtifactPath`, `resolveChosenVariant`.
- `.claude/hooks/tests/handoff-resolver.test.ts:~1117-1150` — the overlay-beats-selection case to invert.
- `.claude/skills/_shared/scripts/active-set.ts` — the single active-set reader (consume, do not modify).
- `.claude/skills/dev-lens-connector/scripts/{stage-publish-set.ts,generate-gallery.ts,check-review-evidence.ts}` — active-set consumers and their fixture tests (`test/selection-publish.test.ts`, `test/selection-rendered.test.ts`, `scripts/verify-connector-fixtures.ts`).
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` — Steps 2.5/2.6/3/4 staging, evidence, upload, review link.
- `.claude/workflow/scripts/select-mockup.ts` — single selection writer; resolve+refuse happens in orchestrator instructions before this call.
- `integrations/lens/commands/{upload.ts,ensure-review-link.ts,ensure-domain.ts}` — mirror/prune/equality, link reuse, domain prerequisite.
- `.claude/workspaces/website/blueprints/local-business-website.md:91-95,820-900,1340-1350` — canonical checkpoint contract + Selection machine text to mirror into the other three blueprints.
- `integrations/lens/README.md` — "Mockup mirror upload" prefix-compatibility contract; env names.
- `issues/open/mockup-delivery/lens-mockup-delivery/lens-review-hub-publish/readiness.yaml` — grant bounds and cleanup contract for the live run.
- `learnings/LESSONS.md` — leaf worktree needs `bun install` before dependency-import tests (2026-10-05); Bun hidden-dir test paths need explicit `./` (2026-10-03); live evidence timestamps in UTC (2026-10-02).

## Interfaces

```text
// contracts-verify.ts (extended)
RouteSkillInfo { routes: Map<routeName, entries[]> }   // was Set<keys>
checkMockupPublicationRoute(root, routePhases, routeCache): CoverageFinding[]
  kind 'phase-mockup-route-missing-publish'  // names blueprint + phase
  emitted when: phase.name === 'lens-client-review' && phase.skill === 'dev-lens-connector'
    && resolvedEntries(phase.route) lacks 'connectors/publish'
```

```text
// handoff-resolver.ts resolveChosenVariant (extended)
recordedPath read whenever it exists; a confirmedPath (caller-supplied)
that differs produces resolution.conflict = { recorded, supplied } →
AMBIGUOUS field 'chosen_variant_path', reason 'chosen_variant_path_conflicts_with_selection'
```

```text
// select-mockup.ts (unchanged contract, orchestrator usage)
bun .claude/workflow/scripts/select-mockup.ts select <artifact-path> --words "<verbatim>" [--variants-dir <dir>]
// orchestrator resolves <artifact-path> against round-NNN/publish.json first; absent → refuse, no write
```

## Waves

`bun install` is a prerequisite in this worktree before any dependency-importing test (lesson 2026-10-05).

### Wave 1 (parallel, disjoint owned paths)

- **U1 — Conformance check [D2]**
  Owns: `.claude/workflow/scripts/contracts-verify.ts` (RouteSkillInfo entries, `checkMockupPublicationRoute`, wiring into `runBlueprintCoverageChecks`); `.claude/hooks/tests/contracts-verify.test.ts` (fixture cases: `route: site-review` on `lens-client-review` fails naming blueprint+phase; `route: default` passes; a handoff-route `pull`/`resolve` override case is irrelevant at declaration level — assert a phase declaring `route: pull` also fails, and non-mockup `dev-lens-connector` phases are untouched).
  No shared test resource. No prerequisite.
- **U2 — Resolver conflict refusal [D6]**
  Owns: `.claude/hooks/infrastructure/handoff-resolver.ts` (`resolveChosenVariant` conflict); `.claude/hooks/tests/handoff-resolver.test.ts` (rewrite overlay-beats-selection to conflict-refusal; add equal-path resolves case).
  No shared test resource. No prerequisite.
- **U3 — Connector fixture coverage + publish.md wording [D3, D7]**
  Owns: `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` and/or `test/selection-publish.test.ts` (stray-HTML exclusion, selection-only staging/gallery, evidence hash match); `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` (unresolved-interrupted-mirror sentence, stale wording cleanup: "all audited variants" → active set).
  No shared test resource. No prerequisite.

### Wave 2 (depends on Wave 1 interfaces being final)

- **U4 — Blueprint routes + checkpoint contracts [D1, D5, D6-doc]**
  Owns: `local-business-website.md` (route line; checkpoint contract recheck wording at ~832 and ~843; mirror into `national-brand-website.md`, `ecommerce-website.md`, `advertising-landing-page.md` route lines ~92/~92/~72 and their stale "relayed variant" checkpoint/refine-input text ~843/~825/~603 and ~1113, ~1275).
  Prerequisite: U1 — the check must accept the reverted declaration when `contracts:verify` runs inside this unit's verification.
- **U5 — Live Lens proof [D4, D8]**
  Owns: run evidence files under the leaf folder (`live-run-<date>/` transcript + recorded paths/ids); no repo files.
  Shared resource: retained Lens project Lens Upload Verification + framework `.env` keys (one live run at a time per grant bound).
  Prerequisite: none on Wave 1 for execution, but dispatch after U4 verification so a failure does not invalidate recorded evidence.

### Wave 3

- **U6 — Final verification + checksums**
  Owns: `.claude/hooks/checksums.json` regeneration if hook-tree files changed (contracts-verify.ts is a workflow script — check whether checksums cover it; regenerate only if the registry hashes it); rerun `bun run contracts:verify && bun run hooks:parity` and the touched fixture tests.
  Prerequisite: U1–U4 landed.

## Doc surface

- `.claude/workspaces/website/blueprints/{local-business,national-brand,ecommerce}-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — route declaration and checkpoint/refine-input contract wording.
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` — active-set wording, unresolved-interrupted-mirror rule.
- `.claude/skills/dev-lens-connector/SKILL.md` — relay/recheck flow line if the dispatch section names it (verify during implementation; add one line only if absent).
- No changes to `orchestrator/` docs beyond what blueprints carry (checkpoint contract lives in the blueprints).
- Hooks AREA/README — only if a validator/registry enumeration names the new check (verify during implementation).

## Acceptance criteria → proof map

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 route revert + conformance | `bun run contracts:verify`; baseline: current state must emit `phase-mockup-route-missing-publish` for all four blueprints before the revert, clean after. Fixture cases in `contracts-verify.test.ts` pin legal same-phase pull and earlier-phase resolve overrides | Reverted e9e8fa5df regression; a future blueprint pointing the mockup review at site-review | seconds | blueprint phase or check change |
| 2 selection-only staging/gallery | `bun test ./.claude/skills/dev-lens-connector/` fixture cases (selected artifact + assets staged; stray `*.html` excluded from set and gallery links) | Directory census leaking excluded designs into staging, gallery or evidence | seconds | staging/gallery/evidence change |
| 3 live mirror/prune/hub reuse + cleanup | Recorded live run: `bun run integration lens` list-preflight → upload set-of-2 → upload set-of-1 → `ensure-domain` → `ensure-review-link` twice (identical URL) → served GET with widget-tag stripped → DELETE recorded paths/link/domain → list+404 read-backs | Prune not removing excluded files; link drift across publishes; cleanup residue | minutes | upload/review-link/domain code or grant change |
| 4 interrupted mirror unresolved, nothing pruned | Fixture test forcing a mid-run upload failure: remoteBefore-only paths remain (no delete issued), command fails, reported as unresolved | Silent partial prune or claimed-clean mirror | seconds | upload mirror code change |
| 5 relayed pick via writer, resolved vs published set; failed pull keeps pick; unpublished pick refused | Blueprint contract is the enforcement surface; mechanical probe: selftest-style check that the recorded contract lines exist (grep anchors) plus `select-mockup.ts` refusal paths already covered by `selection-fields.test.ts` | Pick recorded without the writer; refine on an unpublished design | seconds | checkpoint-contract text or writer change |
| 6 recheck + derived chosen_variant_path, differing caller path refused | `bun test ./.claude/hooks/tests/handoff-resolver.test.ts` conflict case returns AMBIGUOUS naming both paths; equal case resolves | Caller-supplied path overriding the saved selection; annotations applied to the wrong design | seconds | resolver or selection-field change |

Leaf `checks` used: `test` (`bun run hooks:parity && bun run contracts:verify`) and `selftest` (`bun run hooks:selftest`) as configured, plus the criterion-bound commands above. No `merge_checks` beyond the brief. This is not a slow-run leaf: no restart boundaries apply.

## Notes

- Brief vs design: none material. Where the brief says "a blueprint conformance check asserts the mockup publication route includes connectors/publish", the implementation asserts the resolved entry list contains `connectors/publish` (D2) rather than the literal route name — `default` is the binding declaration, and any future route that includes publish satisfies the intent.
- Limitation (revised by check.fix round 1): the relay-pick resolution and refine-dispatch recheck remain orchestrator prose — choosing which pick exists is not a hook gate. The conflict refusal itself was widened past `resolveChosenVariant`'s page-assembly scope (review-A Fix 1): the generic draft pipeline now refuses any supplied `chosen_variant_path` conflicting with the recorded selection regardless of manifest membership (required, optional, or absent), with `final.html` basenames exempt for round-N refine canon. What remains prose is the pick-resolution step, not the refusal.
- Credential check: `akrogon status lens-review-hub-publish` shows no `Missing:` lines; `LENS_PROJECT_API_KEY_PROD`, `LENS_PARTNER_API_KEY_PROD`, `LENS_PROJECT_ID_PROD` are present per readiness.yaml. No human-only blocker.
