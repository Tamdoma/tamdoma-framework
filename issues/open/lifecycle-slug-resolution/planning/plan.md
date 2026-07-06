# Planning Brief

Imported seed: `issues/open/lifecycle-slug-resolution.md`
Issue root: `issues/open/lifecycle-slug-resolution/`
Status: Synthesized — awaiting operator approval to advance to implementation planning.

## User Intent Snapshot

Requested change: Add a topology-agnostic slug-only lookup to the lifecycle CLI so `bun issues/.scripts/lifecycle.ts` can resolve a bare slug to its phase whether it names a standalone issue root or a series leaf, and stop every wrong-topology guess from surfacing a raw ENOENT stack trace. *(settled)*

Outcome sought: Any lifecycle-consuming skill invoked with a bare slug derives the fresh phase in one deterministic command that reports phase plus resolved topology (kind, owning series, state-file path) as structured JSON, with typed single-sentence errors for not-found and ambiguous slugs. *(settled)*

Why this matters now: The crash-then-hunt sequence recurs on every slug-only invocation against a series leaf, in every lifecycle skill (merge, check, implement, consult, explain), and the recovery is paid in LLM turns reconstructing topology the state files already encode. *(settled)*

Constraints and exclusions: The resolver lands in the `init-issues` payload origin (`~/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`) and flows through the payload sync; control-root authority rules untouched; no change to phase semantics, transition rules, `state.yaml` schema, or series materialization; skill-text updates limited to naming the resolver as the canonical slug-only read. *(settled)*

Decision trigger: Met — command shape, error taxonomy, output shape, and skill-text scope are all settled; both consultants' positions, rebuttals, and one operator-requested deeper round are synthesized below.

## Observed Symptom

During a merge-issue run for a series leaf, the mandated fresh phase derivation began with `bun issues/.scripts/lifecycle.ts phase issue <slug>`. Because the slug named a series leaf (state lives in the series master `state.yaml`, not at `issues/open/<slug>/state.yaml`), `readIssuePhase` called `fs.readFileSync` on a nonexistent path and Bun surfaced a raw `ENOENT` stack trace with exit code 1. The workflow recovered only by manually hunting through commit history and folder listings to discover the owning series and re-issuing `phase series <series> <leaf>`. *(settled — confirmed against `issues/.scripts/lifecycle.ts:506-513`)*

## Expected Behavior

A slug-only lookup resolves deterministically without the caller pre-knowing topology: it finds the slug as a standalone issue root or as a leaf of exactly one series and reports phase plus resolved topology in the same structured JSON family the other subcommands emit. Failure modes are lifecycle-authored single-sentence CLI errors — "slug not found as issue or series leaf" or "slug is ambiguous across N candidates" — never an unhandled filesystem exception. *(settled)*

## Violated Intent / Broken Systemic Contract

The lifecycle module is the codebase's executable parser/writer law for issue state; skills delegate phase derivation to it as the canonical command. The skill texts instruct slug-only callers to run "the canonical lifecycle phase command … (or `phase series <series> <leaf>` for a series leaf)" — satisfiable only by already knowing whether the slug is a leaf, which is exactly what the lookup exists to provide. The canonical surface punishes its own documented calling convention with probe-by-crash. *(settled)*

## Scope

- `issues/.scripts/lifecycle.ts` (via payload origin): CLI dispatch for the new `resolve <slug>` subcommand, a slug-only candidate-discovery function delegating to the existing readers, and existence guards in both `readIssuePhase` and `readSeriesLeafPhase`. *(settled)*
- Marker-form input (`03s-<slug>`) accepted as an input alias: normalized once to the plain leaf slug via `markerSlugToLeaf` before candidate matching; the plain leaf identity is what gets searched and reported. *(settled — operator-locked acceptance, consultant-agreed normalize-once rule)*
- Embedded self-test block: resolver fixtures for standalone hit, leaf hit (plain and marker form), not-found, both ambiguity shapes, explicit-form shape stability, and `resolve` usage-error arity. *(settled)*
- Lifecycle-consuming skill texts — all five (merge-issue, check-issue, implement-issue, consult-issue, explain-issue) in **both** global mirrors, `~/.claude/skills/` and `~/.codex/skills/`: name `resolve <slug>` as the canonical slug-only fresh phase read. *(settled — operator-locked)*

## Non-Goals

- No change to `transition`, `advance`, or any write path's calling convention.
- No change to `state.yaml` schema or series materialization.
- No worktree-authority changes; the resolver reads only control-root working-tree state via the existing `resolveControlRoot` pattern.
- No new error classes and no CLI catch/print presentation lane. A uniform stack-free presentation for all `runCli` errors is explicitly out of scope; if the operator wants it, it is a separate issue.
- The one-time manual recovery already performed in the observed merge run is not remediation scope.

## Deliverables

- `resolve <slug>` subcommand in `lifecycle.ts` (payload origin + synced local copy) emitting the existing `IssuePhaseRead | SeriesLeafPhaseRead` JSON shapes verbatim.
- Plain-`Error` single-sentence not-found and ambiguity errors; existence guards in both explicit readers.
- Extended embedded self-tests covering the eight resolver cases listed in Workstream B.
- Skill-text updates in ten enumerated files naming the resolver as the canonical slug-only read.

## Inputs Reviewed

- `issues/open/lifecycle-slug-resolution.md` (seed report)
- `issues/.scripts/lifecycle.ts` (live surface; confirmed byte-identical to payload origin)
- `issues/config.yaml`
- `.claude/docs/reference-index.md` (Issue Lifecycle section)
- `~/.claude/skills/init-issues/payload/` and the payload sync scripts (payload origin layout)
- `planning/claude.md` and `planning/codex.md`: both independent positions, both rebuttal addendums, plus one operator-requested deeper round on each side.

## Findings

- `readIssuePhase` (`issues/.scripts/lifecycle.ts:506`) and `readSeriesLeafPhase` (`:515`) both read state files unguarded; the seed's ENOENT claim is confirmed. *(settled)*
- `runCli` (`:969-987`) dispatches only `phase issue <slug>` and `phase series <series> <leaf>`; no slug-only form exists. *(settled)*
- `discoverSeriesStates` (`:438-448`) already enumerates every series master under the active issues root — the resolver's series-side search reuses this primitive. *(settled)*
- Series leaves are keyed by plain leaf slug in `state.yaml`; physical folders carry `<NN><mode>-` markers, and `markerSlugToLeaf` (`:314`) already normalizes marker slugs to leaf slugs. *(settled)*
- Overloading `phase <slug>` would shadow the reserved words `issue` and `series` in the dispatch at `:971`/`:979`. *(settled — informed the operator's `resolve` choice)*
- The payload origin is byte-identical to the local copy today, so the sync constraint is live and cheap to honor. *(settled)*
- The lifecycle module has zero custom error classes, and existing `Usage:` errors already print with a Bun stack frame (verified live at the CLI during the rebuttal round). Any resolver-only clean-print lane would be a new, inconsistent CLI presentation pattern, not a restoration of existing behavior. *(settled — decisive for the error-presentation fork)*

## Judge Synthesis

Both consultants converged independently on the entire design core: `resolve <slug>` as an additive read-only verb; candidate discovery reusing `discoverSeriesStates`, `markerSlugToLeaf`, and `resolveControlRoot`; delegation to the existing readers so the output shapes are identical by construction; payload-origin-first landing; fixture-only self-tests; and all ten mirrored skill-text files. Both simpler alternatives were the same guard-only fallback, rejected for the same reason: it kills the stack trace but preserves the topology hunt.

Three points were debated and all three are now resolved:

1. **Error presentation (the only real fork).** Codex initially proposed a dedicated lookup-error class caught by a narrow CLI print/exit lane. Claude showed the module has no custom error classes and that existing `Usage:` errors already print stack frames, so a resolver-only clean lane would split the CLI into two presentation styles. In the deeper round Codex conceded and now prefers the minimal house-style path. **Resolved: plain `Error` throws with lifecycle-authored single-sentence messages; no error class, no catch lane. A uniform stack-free `runCli` presentation is a named possible follow-up issue, not part of this one.**
2. **Marker-form handling.** Claude initially searched both raw and normalized forms; Codex's normalize-once rule won on host-codebase grounds (markers are an execution convention, not an identity), and Claude conceded. Codex in turn accepted Claude's addition: a not-found error for marker-form input names both the original input and the normalized leaf slug that was searched. **Resolved: normalize once, search the plain leaf slug only, name both forms in the not-found message.**
3. **Ambiguity test enumeration.** Codex's two explicit fixtures (standalone-plus-leaf and leaf-in-two-series) exercise different candidate-collection branches; Claude endorsed them verbatim. **Resolved: both fixtures are individually required.**

Both sides also mutually adopted: guarding `readSeriesLeafPhase` alongside `readIssuePhase` (Claude's symmetry point, accepted by Codex), and enumerating the ten skill-text paths literally rather than as brace shorthand (Codex's execution point, accepted by Claude).

## Decision

Implement `resolve <slug>` as a thin candidate-discovery-plus-delegation layer inside `lifecycle.ts`, landed in the payload origin and synced:

1. `resolveSlug(execRoot, slug)`: resolve control root via `resolveControlRoot`; if the input matches the marker form (`/^\d{2}[ps]-/`), normalize once with `markerSlugToLeaf` and use only the normalized leaf slug; collect candidates from (a) an `issues/open/<slug>/state.yaml` existence probe and (b) every `discoverSeriesStates` result whose `leaves` map contains the slug. Exactly one candidate delegates to `readIssuePhase` or `readSeriesLeafPhase` and emits its JSON verbatim (`"target":"issue"` / `"target":"series"` — the seed's `"series-leaf"` value is rejected). Zero candidates throws a plain `Error` naming the slug (and the original marker input when normalization occurred) and both searched surfaces. Two or more candidates throws a plain `Error` enumerating every candidate as its explicit retry form.
2. Existence guards in both `readIssuePhase` and `readSeriesLeafPhase` throwing single-sentence errors naming the missing state path.
3. `resolve` CLI dispatch with the same strict arity and `Usage:` error style as the existing `phase` branches. Parse errors from `discoverSeriesStates` propagate unchanged — the lookup errors must not swallow them.
4. Self-tests per Workstream B; skill texts per Workstream C.

## Detailed Checklist

### Workstream A — Resolver in lifecycle.ts (payload origin)

- [ ] Add a pure normalization step: marker-form input (`/^\d{2}[ps]-/`) → plain leaf slug via `markerSlugToLeaf`; non-marker input passes through unchanged.
- [ ] Add `resolveSlug`: control-root resolution, standalone `state.yaml` existence probe, `discoverSeriesStates` leaf-key scan, candidate count dispatch.
- [ ] Single-candidate path delegates to `readIssuePhase` / `readSeriesLeafPhase`; output is byte-identical to the explicit forms.
- [ ] Not-found: plain `Error`, one sentence, naming the searched slug (plus the original marker input when normalization occurred) and both searched surfaces.
- [ ] Ambiguity: plain `Error`, one sentence plus candidate enumeration, each candidate rendered as its explicit retry form (`phase issue <slug>` / `phase series <series> <leaf>`).
- [ ] Do not catch or reclassify `discoverSeriesStates` parse errors; malformed top-level `state.yaml` stays a hard setup error.
- [ ] Existence guards in `readIssuePhase` and `readSeriesLeafPhase`; explicit subcommand output shapes unchanged.
- [ ] `resolve <slug>` CLI dispatch with strict arity and `Usage:` error in the existing style; no new error classes, no catch/print lane anywhere in `runCli`.

### Workstream B — Self-tests (embedded block, fixture-only)

- [ ] Standalone hit returns issue topology + phase.
- [ ] Series-leaf hit by plain slug returns series topology + phase.
- [ ] Series-leaf hit by marker form returns the same output as the plain-slug hit.
- [ ] Not-found throws the single-sentence error (no ENOENT); marker-form not-found names both input forms.
- [ ] Ambiguous standalone-plus-leaf throws the enumerating error.
- [ ] Ambiguous leaf-in-two-series throws the enumerating error.
- [ ] `resolve` with missing or extra arguments throws the `Usage:` error.
- [ ] Existing `phase issue` / `phase series` tests stay green with unchanged shapes; new fixtures must not mutate fixture repos shared with later assertions.

### Workstream C — Sync and skill texts

- [ ] Author the change in `~/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`; sync so `issues/.scripts/lifecycle.ts` stays byte-identical; `--self-test` green in both copies.
- [ ] Update the fresh-read mandate to name `resolve <slug>` as the canonical slug-only fresh phase read (explicit forms retained for qualified targets) in these ten files:
  - `~/.claude/skills/merge-issue/SKILL.md`
  - `~/.claude/skills/check-issue/SKILL.md`
  - `~/.claude/skills/implement-issue/SKILL.md`
  - `~/.claude/skills/consult-issue/SKILL.md`
  - `~/.claude/skills/explain-issue/SKILL.md`
  - `~/.codex/skills/merge-issue/SKILL.md`
  - `~/.codex/skills/check-issue/SKILL.md`
  - `~/.codex/skills/implement-issue/SKILL.md`
  - `~/.codex/skills/consult-issue/SKILL.md`
  - `~/.codex/skills/explain-issue/SKILL.md`
- [ ] Verify each mirror pair still differs only by its Claude↔Codex role swaps after editing.

## Acceptance Criteria

- `bun issues/.scripts/lifecycle.ts resolve <slug>` (plain slug or marker form) returns structured JSON with topology and phase for both a standalone issue and a series leaf, with no prior topology knowledge required, in the existing `IssuePhaseRead` / `SeriesLeafPhaseRead` shapes.
- A nonexistent slug and an ambiguous slug each produce a single-sentence lifecycle-authored CLI error; no invocation of the `phase`/`resolve` family can emit an ENOENT stack trace.
- Existing `phase issue` and `phase series` invocations keep their current output shapes and tests.
- Lifecycle self-tests cover all eight Workstream B cases and pass in both the payload origin and the synced repo copy.
- All ten skill-text files listed in Workstream C name `resolve <slug>` as the canonical slug-only phase read, and mirror pairs differ only by role swaps.

## Done Means

An operator (or skill) holding only a bare slug gets phase plus topology from one command, and no lifecycle lookup path can crash with a raw filesystem exception.

## Residual Risks

- `.claude/docs/llm-context.md` and `.claude/docs/framework-overview.md` were cited as vocabulary grounds only by Codex; Claude did not independently re-verify them this phase. The claims they back (markers ≠ identity; fixture-only verification lane) are low-risk but inherit to check phase as single-consultant-verified.
- The embedded self-test block is long and order-sensitive; fixture drift is the most likely implementation defect (named in Workstream B's final item).
- The ten-file skill-text diff is wide; a missed mirror re-instructs the crash for one runner (named explicitly in Workstream C).

## Grounding Anchors

- `issues/.scripts/lifecycle.ts`
- `issues/config.yaml`
- `.claude/docs/reference-index.md`
- `~/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`

## Doc/Code Tensions

- The merge-issue (and sibling) skill texts name `phase issue <slug>` / `phase series <series> <leaf>` as the canonical fresh read for slug-only invocations, but the live CLI offers no slug-only form and the wrong guess is an unhandled ENOENT — documented calling convention and executable surface disagree. Confirmed against `issues/.scripts/lifecycle.ts:969-987` and `:506-513`. This issue resolves the tension by adding the slug-only form and updating the skill texts.
- Seed proposed `"target":"series-leaf"` in the resolver output, but the live `readSeriesLeafPhase` emits `"target":"series"`. Resolved: both consultants independently chose the live `"series"` value; delegation makes shape identity automatic.
- Existing `Usage:` errors print with a Bun stack frame at the CLI (verified live), so "typed single-sentence error" in this plan means the thrown message text, not a stack-free presentation; stack-free presentation for the whole CLI is a possible separate issue.

## Addendum Log

- 2026-07-06: Brief seeded from `issues/open/lifecycle-slug-resolution.md` during consult-issue import.
- 2026-07-06: Planning grill round 1 — operator locked command shape (`resolve <slug>`), input forms (plain slug + marker form), and skill-text scope (all five skills, both `~/.claude` and `~/.codex` mirrors).
- 2026-07-06: Planning synthesis — both positions, both rebuttals, and one operator-requested deeper round merged; all forks resolved (house-style errors, normalize-once marker rule, dual ambiguity fixtures); brief rewritten as the decision contract.
