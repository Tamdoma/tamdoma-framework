# Sub-brief U1: mockup publication-route conformance check (leaf lens-review-hub-publish, D2)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/lens-review-hub-publish-u1

## 1. Goal

Add a blueprint conformance check to `contracts:verify`: a mockup `lens-client-review` phase whose declared route does not resolve to an entry list containing `connectors/publish` fails verification naming the blueprint file and phase. Plan decision D2.

## 2. Numbered acceptance criteria

1. `runBlueprintCoverageChecks` emits a finding (kind `phase-mockup-route-missing-publish`) for every phase where `name === 'lens-client-review'`, `skill === 'dev-lens-connector'`, and the declared route's resolved entry list lacks `connectors/publish`. The finding names the blueprint path and phase name.
2. A phase declaring `route: default` passes (default maps to `[connectors/doctor, connectors/provision, connectors/publish]` in dev-lens-connector).
3. A phase declaring `route: pull` or `route: resolve` fails the new check — the route exists but lacks connectors/publish. Handoff-level `route:` overrides are unaffected (this check reads phase declarations only).
4. A phase with no `route:` still gets the existing `phase-route-missing` finding only (the new check does not double-report it).
5. Non-`lens-client-review` phases and non-`dev-lens-connector` skills are untouched.
6. Existing `contracts-verify.test.ts` expectations still pass.

## 3. Read-first

- `.claude/workflow/scripts/contracts-verify.ts` — `routePhaseRefs` (~630), `loadRouteSkillInfo`/`RouteSkillInfo` (~682), `checkPhaseRoutes` (~697), `runBlueprintCoverageChecks` (~950).
- `.claude/hooks/tests/contracts-verify.test.ts` — fixture-root pattern (`mkdtempSync`, writes fixture blueprints/skills, runs `verifyContracts`/`runBlueprintCoverageChecks` against the temp root).
- `.claude/hooks/infrastructure/subroutine-registry.ts:155-166` — `resolveRouteEntries` (route name → entry list); reuse or mirror its lookup.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- dev-lens-connector routes map for ground truth: `.claude/skills/dev-lens-connector/SKILL.md` frontmatter `routes:` — `default: [connectors/doctor, connectors/provision, connectors/publish]`, `site-review`, `pull`, `resolve`, `verify-closures`.

## 4. Change list and needed interfaces

- `.claude/workflow/scripts/contracts-verify.ts`: extend `RouteSkillInfo` so callers can resolve a route name to its subroutine entries (change `routes: Set<string>` to a `Map<string, string[]>` — record/keep the entry lists, which requires `loadRouteSkillInfo` to read each route's array from the skill frontmatter, not just its keys). `checkPhaseRoutes` still uses `info.routes` keys for its existing checks — adapt callers accordingly. Add `checkMockupPublicationRoute(root, phases, cache): CoverageFinding[]` and call it from `runBlueprintCoverageChecks` on the same `routePhases` collection (blueprints + extension manifests).
- Guard: only emit when the route resolved to a known route key (absent/unknown routes are already reported by `phase-route-missing`/`phase-route-unknown`). Emit kind `phase-mockup-route-missing-publish`, message naming phase and file, e.g. `Phase lens-client-review declares route "site-review" whose entries lack connectors/publish`.
- `.claude/hooks/tests/contracts-verify.test.ts`: extend fixture setup with a skill having the routes map (`default` with connectors/publish, `site-review` without, `pull` without) and fixture blueprint phases; add cases covering criteria 1–5.

Owned paths: `.claude/workflow/scripts/contracts-verify.ts`, `.claude/hooks/tests/contracts-verify.test.ts`. No shared test resource. No prerequisites.

## 5. Do-not, reasons and exceptions

- Do not touch `checkPhaseRoutes`' existing finding kinds or messages — other tests pin them.
- Do not change `resolveRouteEntries` or handoff-level override handling — handoff `route:` overrides are legal by contract (same-phase pull, earlier-phase resolve); the check is declaration-level only.
- Do not touch blueprint files — that is another unit (U4).
- Do not add config, options, or abstractions beyond the stated check.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

Reasons restated: the check must assert publish-route conformance without breaking legal handoff overrides, existing finding semantics, or unrelated phases.

## 6. Ordered steps

1. Read the listed code; write the failing fixture cases in `contracts-verify.test.ts` first (criteria 1–5): fixture blueprint phases `lens-client-review`/`dev-lens-connector` with route `site-review` → finding; `default` → clean; `pull` → finding; `site-client-review`/site-review phase → clean.
2. Implement the `RouteSkillInfo` extension + `checkMockupPublicationRoute` + wiring.
3. Run the changed-tests command; confirm new cases pass and no regressions.

Advisory size: 2 files, under 30 turns.

## 7. Commands

```bash
export AKROGON_BASE=e077b26b850e1f83bc53cf3be1a7e827193283c1
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/lens-review-hub-publish-u1
bun install
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/contracts-verify.test.ts
```

## 8. Done-when, evidence and report

All six criteria hold; new fixture cases pass; `contracts:verify` still exits 0 on the repo's real blueprints (note: the live blueprints currently declare `route: site-review` — if your new check makes real-repo `contracts:verify` fail, that is expected evidence the check works; report it explicitly with the finding output, and still commit). Commit your work on the worktree HEAD with a conventional message; a commit changing the existing test file needs a `Test-Change: .claude/hooks/tests/contracts-verify.test.ts <source and reason>` trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
