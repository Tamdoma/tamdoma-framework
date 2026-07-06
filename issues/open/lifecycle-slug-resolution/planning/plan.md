# Planning Brief

Imported seed: `issues/open/lifecycle-slug-resolution.md`
Issue root: `issues/open/lifecycle-slug-resolution/`

## User Intent Snapshot

Requested change: Add a topology-agnostic slug-only lookup to the lifecycle CLI so `bun issues/.scripts/lifecycle.ts` can resolve a bare slug to its phase whether it names a standalone issue root or a series leaf, and stop every wrong-topology guess from surfacing a raw ENOENT stack trace. *(settled)*

Outcome sought: Any lifecycle-consuming skill invoked with a bare slug derives the fresh phase in one deterministic command that reports phase plus resolved topology (kind, owning series, state-file path) as structured JSON, with typed single-sentence errors for not-found and ambiguous slugs. *(settled)*

Why this matters now: The crash-then-hunt sequence recurs on every slug-only invocation against a series leaf, in every lifecycle skill (merge, check, implement, consult, explain), and the recovery is paid in LLM turns reconstructing topology the state files already encode. *(settled)*

Constraints and exclusions: The resolver lands in the `init-issues` payload origin (`~/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`) and flows through `sync-payload.ts`; control-root authority rules untouched; no change to phase semantics, transition rules, `state.yaml` schema, or series materialization; skill-text updates limited to naming the resolver as the canonical slug-only read. *(settled)*

Decision trigger: Planning is approved when the command shape, error taxonomy, output shape, and skill-text update scope are settled and both consultants' positions plus rebuttals are synthesized.

## Observed Symptom

During a merge-issue run for a series leaf, the mandated fresh phase derivation began with `bun issues/.scripts/lifecycle.ts phase issue <slug>`. Because the slug named a series leaf (state lives in the series master `state.yaml`, not at `issues/open/<slug>/state.yaml`), `readIssuePhase` called `fs.readFileSync` on a nonexistent path and Bun surfaced a raw `ENOENT` stack trace with exit code 1. The workflow recovered only by manually hunting through commit history and folder listings to discover the owning series and re-issuing `phase series <series> <leaf>`. *(settled — confirmed against `issues/.scripts/lifecycle.ts:506-513`, which reads the state file unguarded)*

## Expected Behavior

A slug-only lookup resolves deterministically without the caller pre-knowing topology: it finds the slug as a standalone issue root or as a leaf of exactly one series and reports phase plus resolved topology in the same structured JSON family the other subcommands emit. Failure modes are typed CLI errors — "slug not found as issue or series leaf" or "slug is ambiguous across N candidates" — never an unhandled filesystem exception. *(settled)*

## Violated Intent / Broken Systemic Contract

The lifecycle module is the codebase's executable parser/writer law for issue state; skills delegate phase derivation to it as the canonical command. The skill texts instruct slug-only callers to run "the canonical lifecycle phase command … (or `phase series <series> <leaf>` for a series leaf)" — satisfiable only by already knowing whether the slug is a leaf, which is exactly what the lookup exists to provide. The canonical surface punishes its own documented calling convention with probe-by-crash. *(settled)*

## Scope

- `issues/.scripts/lifecycle.ts` (via payload origin): CLI dispatch for the new `resolve <slug>` subcommand, a slug-only search function across the standalone root and every series master's `leaves` map, and an existence guard in `readIssuePhase`. *(settled — operator chose `resolve <slug>` over overloading `phase <slug>`)*
- The resolver accepts both the plain leaf slug and the marker-form folder name (`03s-<slug>`), normalizing marker input via the existing `markerSlugToLeaf` helper. *(settled — operator answer)*
- Embedded self-test block: resolver cases for standalone hit, series-leaf hit, not-found, ambiguous slug.
- Lifecycle-consuming skill texts — all five (merge-issue, check-issue, implement-issue, consult-issue, explain-issue) in **both** global mirrors, `~/.claude/skills/` and `~/.codex/skills/` (every issue skill exists as a mirrored pair; both copies must stay in sync): name `resolve <slug>` as the canonical slug-only fresh phase read. *(settled — operator answer)*

## Non-Goals

- No change to `transition`, `advance`, or any write path's calling convention.
- No change to `state.yaml` schema or series materialization.
- No worktree-authority changes; the resolver reads only control-root working-tree state via the existing `resolveControlRoot` pattern.
- The one-time manual recovery already performed in the observed merge run is not remediation scope.

## Deliverables

- Resolver subcommand in `lifecycle.ts` (payload origin + synced local copy) emitting superset-compatible JSON.
- Typed not-found and ambiguity errors; guarded `readIssuePhase`.
- Extended embedded self-tests covering the four resolver cases.
- Skill-text updates naming the resolver as the canonical slug-only read.

## Inputs Reviewed

- `issues/open/lifecycle-slug-resolution.md` (seed report)
- `issues/.scripts/lifecycle.ts` (live surface; confirmed byte-identical to payload origin)
- `issues/config.yaml`
- `.claude/docs/reference-index.md` (Issue Lifecycle section)
- `~/.claude/skills/init-issues/payload/` and `scripts/sync-payload.ts` (payload origin layout)

## Findings

- `readIssuePhase` (`issues/.scripts/lifecycle.ts:506`) and `readSeriesLeafPhase` (`:515`) both read state files unguarded; the seed's ENOENT claim is confirmed. *(settled)*
- `runCli` (`:969-987`) dispatches only `phase issue <slug>` and `phase series <series> <leaf>`; no slug-only form exists. *(settled)*
- `discoverSeriesStates` (`:438-448`) already enumerates every series master under the active issues root by detecting a `series` key in top-level `state.yaml` files — the resolver's series-side search is a reuse of this existing primitive, not new discovery machinery. *(settled)*
- Series leaves are keyed by plain leaf slug in `state.yaml`; physical folders carry `<NN><mode>-` markers, and `markerSlugToLeaf` (`:314`) already normalizes marker slugs to leaf slugs. *(settled)*
- Overloading `phase <slug>` would shadow the reserved words `issue` and `series` in the dispatch at `:971`/`:979`; a slug literally named `issue` or `series` could then only be resolved via the explicit forms. *(settled — informs the command-shape fork)*
- The payload origin at `~/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts` is byte-identical to the local copy today, so the sync constraint is live and cheap to honor. *(settled)*

## Decision Framing

1. Command shape: **settled — `resolve <slug>`**, a new verb with no keyword shadowing; `phase issue` / `phase series` remain for explicitly qualified targets. *(operator-locked)*
2. Input forms: **settled — both** plain leaf slug and marker-form folder names (`03s-<slug>`), reusing `markerSlugToLeaf`. *(operator-locked)*
3. Skill-text update scope: **settled — all five lifecycle-consuming skills in both global mirrors** (`~/.claude/skills/` and `~/.codex/skills/`). *(operator-locked)*
4. Output `target` value for the leaf hit: reuse existing `"series"` shape vs seed's proposed `"series-leaf"`. *(consultant decision — superset compatibility argument to be made in positions)*

## Detailed Checklist

### Workstream A — Resolver in lifecycle.ts (payload origin)

- [ ] Add a slug-only resolution function that: normalizes marker-form input (`<NN><mode>-<slug>`) to the plain leaf slug via `markerSlugToLeaf`, checks `issues/open/<slug>/state.yaml` existence (standalone candidate), then scans `discoverSeriesStates` results for leaf-key matches (series-leaf candidates).
- [ ] Emit one JSON object superset-compatible with `readIssuePhase` / `readSeriesLeafPhase` outputs.
- [ ] Typed not-found error naming the slug and both surfaces searched.
- [ ] Typed ambiguity error enumerating all candidates and instructing use of the explicit two-argument form.
- [ ] Guard `readIssuePhase` with an existence check throwing the typed not-found error; keep the explicit subcommands' output shapes unchanged.
- [ ] CLI dispatch for `resolve <slug>` with a `Usage:` error for malformed invocations.

### Workstream B — Self-tests

- [ ] Standalone hit returns issue topology + phase.
- [ ] Series-leaf hit returns series topology + phase.
- [ ] Not-found throws the typed error (no ENOENT).
- [ ] Ambiguous slug (standalone + leaf, or leaf in two series) throws the enumerating error.
- [ ] Existing `phase issue` / `phase series` tests stay green and shapes unchanged.

### Workstream C — Sync and skill texts

- [ ] Land the change in the payload origin; run `sync-payload.ts` / `pull-init-issues-payload.ts` so the repo copy stays byte-identical; lifecycle self-tests pass in both.
- [ ] Update all five lifecycle-consuming skill texts (merge-issue, check-issue, implement-issue, consult-issue, explain-issue) to name `resolve <slug>` as the canonical slug-only fresh read, keeping explicit forms for qualified targets.
- [ ] Apply every skill-text edit to both mirrored copies — `~/.claude/skills/<skill>/SKILL.md` and `~/.codex/skills/<skill>/SKILL.md` — so the pairs differ only by their existing Claude↔Codex role swaps.

## Acceptance Criteria

- `bun issues/.scripts/lifecycle.ts resolve <slug>` (plain slug or marker form) returns structured JSON with topology and phase for both a standalone issue and a series leaf, with no prior topology knowledge required.
- A nonexistent slug and an ambiguous slug each produce a typed, single-sentence CLI error; no invocation of the `phase`/resolver family can emit an ENOENT stack trace.
- Existing `phase issue` and `phase series` invocations keep their current output shapes and tests.
- Lifecycle self-tests cover the four resolver cases and pass.
- All five lifecycle-consuming skill texts, in both `~/.claude/skills/` and `~/.codex/skills/` mirrors, name `resolve <slug>` as the canonical slug-only phase read.

## Done Means

An operator (or skill) holding only a bare slug gets phase plus topology from one command, and no lifecycle lookup path can crash with a raw filesystem exception.

## Grounding Anchors

- `issues/.scripts/lifecycle.ts`
- `issues/config.yaml`
- `.claude/docs/reference-index.md`
- `~/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`

## Doc/Code Tensions

- The merge-issue (and sibling) skill texts name `phase issue <slug>` / `phase series <series> <leaf>` as the canonical fresh read for slug-only invocations, but the live CLI offers no slug-only form and the wrong guess is an unhandled ENOENT — documented calling convention and executable surface disagree. Confirmed against `issues/.scripts/lifecycle.ts:969-987` and `:506-513`.
- Seed proposes `"target":"series-leaf"` in the resolver output, but the live `readSeriesLeafPhase` emits `"target":"series"` — the superset-compatibility claim needs one of the two values chosen deliberately.

## Addendum Log

- 2026-07-06: Brief seeded from `issues/open/lifecycle-slug-resolution.md` during consult-issue import.
- 2026-07-06: Planning grill round 1 — operator locked command shape (`resolve <slug>`), input forms (plain slug + marker form), and skill-text scope (all five skills, both `~/.claude` and `~/.codex` mirrors).
