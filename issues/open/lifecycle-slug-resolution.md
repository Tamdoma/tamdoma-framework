# Seeded Issue

## User Intent Snapshot

The operator invokes issue-lifecycle skills with a bare slug — `/merge-issue lens-connector-skill` — and expects the workflow to locate the issue and derive its phase cleanly, whether the slug names a standalone issue root or a series leaf. Today the wrong topology guess produces a raw unhandled ENOENT stack trace on every series-leaf invocation, and the operator asked for a more elegant resolution path so the error stops appearing whenever the target happens to live inside a series.

## Observed Symptom

During a merge-issue run for a series leaf, the mandated fresh phase derivation began with the canonical command `bun issues/.scripts/lifecycle.ts phase issue <slug>`. Because the slug named a series leaf (its state lives in the series master `state.yaml`, not at `issues/open/<slug>/state.yaml`), `readIssuePhase` called `fs.readFileSync` on a path that does not exist and Bun surfaced a raw `ENOENT: no such file or directory` stack trace with exit code 1. The workflow only recovered because the LLM then manually hunted through commit history and folder listings to discover the owning series and re-issued `phase series <series> <leaf>`. This crash-then-hunt sequence recurs on every slug-only invocation against a series leaf, in every lifecycle-consuming skill.

## Expected Behavior

A slug-only lookup against the lifecycle CLI resolves deterministically without the caller pre-knowing topology: it finds the slug as a standalone issue root or as a leaf of exactly one series, and reports the phase together with the resolved topology (kind, owning series, state-file path) in the same structured JSON shape the other subcommands emit. Failure modes are typed CLI errors — "slug not found as issue or series leaf" or "slug is ambiguous across N series" — never an unhandled filesystem exception with a stack trace.

## Violated Intent

The lifecycle module is the codebase's executable parser/writer law for issue state; skills own prompt-native phase semantics but delegate phase derivation to `lifecycle.ts` as the canonical command. The merge-issue skill's canonical-input contract explicitly accepts "a slug-only or marker-only issue root" and instructs the fresh-read gate to run "the canonical lifecycle phase command … (or `phase series <series> <leaf>` for a series leaf)" — an instruction the caller can only satisfy by already knowing whether the slug is a leaf, which is exactly the information the lookup exists to provide. The result is probe-by-crash: the canonical surface punishes its own documented calling convention.

## Why This Is Systemic

- The lookup gap lives in the shared lifecycle CLI, not in any one skill: `runCli` dispatches only `phase issue <slug>` and `phase series <series> <leaf>`, and `readIssuePhase` reads the standalone state path unguarded, so any slug-only caller hits the same unhandled ENOENT.
- Every lifecycle-consuming skill (merge, check, implement, consult, explain) shares the slug-only entry convention and the same fresh-read mandate, so the failure reproduces across the whole skill family, not just merge-issue.
- The recovery cost is paid in LLM turns each time: archaeology through git history, directory listings, and SERIES.md to reconstruct topology that the state files already encode deterministically.
- Skills are forbidden from trusting cached or injected phase values, so they cannot avoid the probe by remembering topology from earlier turns; the fresh read must be self-sufficient.

## Broken Systemic Contract

The lifecycle CLI is the single canonical phase-derivation surface, yet its lookup API requires the caller to supply target topology (standalone vs series leaf plus the owning series) that only the lifecycle state files authoritatively know, and its behavior when the topology guess is wrong is an unhandled runtime exception rather than a typed resolution or a typed error. A canonical resolver must accept the identifier callers actually hold — the bare slug — and own the topology discovery itself.

## Scope Of The Problem

- `issues/.scripts/lifecycle.ts`: the CLI dispatch (`phase` subcommand family) and the read functions (`readIssuePhase` reads the state file unguarded; no slug-only search across series masters exists).
- Every issue-lifecycle skill that mandates the canonical fresh phase read from a slug-only invocation (merge-issue, check-issue, implement-issue, consult-issue, explain-issue) and today must guess-and-crash or hand-roll discovery.
- The skill texts that document the canonical phase command and should name the resolver as the slug-only entry point once it exists.

## Recommended Direction

Add a topology-agnostic resolver to the lifecycle module and make it the documented slug-only entry point:

1. **`phase <slug>` (or `resolve <slug>`) subcommand.** Given only a slug, search the control root: first the standalone issue root (`state.yaml` presence, not a blind read), then every series master's `leaves` map. Emit one JSON object such as `{"target":"issue"|"series-leaf","slug":…,"series":…|null,"phase":…,"stateFilePath":…}` — superset-compatible with the existing `phase issue` / `phase series` outputs so downstream parsing stays uniform.
2. **Typed errors for the two non-happy paths.** Not found anywhere → a `Usage`-style thrown CLI error naming the slug and both surfaces searched; found in multiple series (or as both standalone and leaf) → an ambiguity error enumerating the candidates and instructing the caller to use the explicit two-argument form. No code path may surface a raw ENOENT.
3. **Guard the existing reads.** `readIssuePhase` should test state-file existence and throw the same typed not-found error instead of letting `fs.readFileSync` escape; the explicit subcommands keep their current shapes.
4. **Point the skills at it.** Update the lifecycle-consuming skill texts so the canonical fresh-read instruction for slug-only invocations is the resolver command, keeping `phase issue` / `phase series` for explicitly qualified targets.
5. **Self-tests.** Extend the module's embedded test block with resolver cases: standalone hit, series-leaf hit, not-found, and ambiguous-slug.

## Acceptance Criteria

- `bun issues/.scripts/lifecycle.ts <resolver> <slug>` returns structured JSON with topology and phase for both a standalone issue and a series leaf, with no prior topology knowledge required.
- A nonexistent slug and an ambiguous slug each produce a typed, single-sentence CLI error; no invocation of the `phase`/resolver family can emit an ENOENT stack trace.
- Existing `phase issue` and `phase series` invocations keep their current output shapes and tests.
- Lifecycle self-tests cover the four resolver cases and pass.
- The lifecycle-consuming skill texts name the resolver as the canonical slug-only phase read.

## Constraints And Exclusions

- `issues/.scripts/` is a stamped payload synced byte-identically from the global `init-issues` skill origin (`~/.claude/skills/init-issues/` via `sync-payload.ts`); the resolver must land in the payload origin and flow through the sync, never as a local-only divergence.
- The control-root authority rules are untouched: the resolver reads only control-root working-tree state, and worktree `state.yaml` snapshots remain inert.
- No change to lifecycle phase semantics, transition rules, `state.yaml` schema, or series materialization; this is a lookup-surface addition only.
- The one-time recovery already performed in the observed merge run (manual series discovery) is incidental evidence, not remediation scope.
- Skill-text updates are limited to naming the resolver as the canonical slug-only read; no other skill-behavior changes ride along.

## Sanitized Evidence Summary

During a merge run targeting a series leaf by bare slug, the canonical phase-derivation command assumed standalone topology, attempted to read a state file that only exists for standalone issues, and crashed with an unhandled filesystem exception; the workflow recovered only by manually reconstructing series membership from commit history and directory listings before re-issuing the explicitly qualified series-leaf form. The state files contained everything needed to resolve the slug deterministically — the canonical surface simply offers no slug-only lookup.

## Grounding Anchors

- `issues/.scripts/lifecycle.ts`
- `issues/config.yaml`
- `.claude/docs/reference-index.md`

## Doc/Code Tensions

- The merge-issue skill text names `bun issues/.scripts/lifecycle.ts phase issue <slug>` (or `phase series <series> <leaf>` for a series leaf) as the canonical fresh phase read for a slug-only invocation, but the live CLI offers no way to know which form applies without external topology knowledge, and the wrong guess is an unhandled ENOENT rather than a typed error — the documented calling convention and the executable surface disagree.
- None otherwise observed.
