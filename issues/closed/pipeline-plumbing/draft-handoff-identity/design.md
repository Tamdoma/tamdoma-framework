# Design: draft-handoff-identity

## Binding decisions, verbatim

### plumbing-rules (issues/chart/pipeline-plumbing/forks/plumbing-rules.md)

#### Taken

A's picks under autopilot, 2026-10-28 (not operator words):

- Q1 (#450 #451): where does a drafted handoff get its project and workspace values?
- Q1 1a: project only from real sources (explicit `--project`, blueprint project binding, existing inputs.project_name); none → `[project]` stays unreplaced and the existing unresolved check refuses; scope and blueprint name are never a project. The resolver writes the supplied workspace into inputs; an existing different inputs.workspace is an error; nothing is written when no workspace was supplied. Keep binding precedence and STRATEGY_PATH_KEYS on the same source list. Reason: one producer carries true values to every reader. Rejected 1b, checkers guessing workspace: a second authority. Pitfall removed by done-criteria: explicit, existing, bound and missing project cases.

- Q7: six parallel leaves, no blocked-by: draft-handoff-identity (#450 #451), forms-empty-map (#454), context-page-cut (#457), blueprint-identity-progression (#459), ended-child-terminal (#466), slot-claim-liveness (#467). B agreed to combining #450/#451.

Ownership here: Q1. Excluded: every other Taken item, owned by its own leaf in issue pipeline-plumbing.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

- Bug fix: criteria 1 and 4 show red on the base and green after, through the resolver's and the handoff validator's existing tests invoking `draft` and the validator for real; no recorded model output, no outside call.
- Cheapest test at the real boundary: the resolver CLI/function and the validator, not unit tests of string substitution.
- A test never keeps a hand-copied list of placeholder keys; it drafts the real blueprint phase.

## Leaf architecture

Owned surfaces: `.claude/hooks/infrastructure/handoff-resolver.ts` (interpolatePattern, createDraftHandoff, the project source chain and the existing binding agreement check) and its tests.

Interfaces: interpolatePattern's project value comes from `input.project`, the bound project, or the existing handoff's `inputs.project_name` (via the same path draft already uses for `PROJECT_BOUND_KEYS`); `project_slug` derives from that value. With none, `[project]`/`[project_slug]` are left in place. `createDraftHandoff` sets `inputs.workspace` from the supplied workspace when the merged inputs lack it, and refuses when they hold a different value (same shape as the existing project binding agreement error).

State relied on: `resolveImmediateEntry` currently accepts nonempty phase-input paths without checking embedded project placeholders. This leaf adds unresolved-project reporting inside the resolver, using its existing report structure, so a dependent path cannot be marked RESOLVED while its project placeholder remains. The validator's declared-output placeholder check is unchanged and is not relied on to reject a templated analytics input; nothing on HEAD refuses a leftover `[project]` outside `STRATEGY_PATH_KEYS`. (A,B,C) Open for the plan: whether `STRATEGY_PATH_KEYS` re-interpolation uses the same source list. `interpolatePattern` keeps defaulting `[workspace]` to `global` inside interpolated path values when no workspace was supplied; the key `inputs.workspace` itself is never set from that default. (A,C) Open for the plan: callers that relied on scope-as-project (none found by A, B or C) found by grep.

Exclusions: no change to `substituteTemplateSegments`, the validator or deliverable-verification; no `project_binding` added to blueprints; no ambient workspace lookup in checkers.
