# Design: schema-gate-default-base

## Binding decisions, verbatim

### Verify parsers (issues/chart/local-verify-parsers/forks/verify-parsers.md, `## Taken`; A's autopilot picks, not operator words)

**Q1 1a: `schema-producer-gate.ts` `resolveBase` selects by input presence: `--base <ref>` when supplied, otherwise non-empty `AKROGON_BASE`, otherwise `origin/HEAD` (git's remote default-branch symbolic ref; never local main, never the branch's own upstream). A selected input that does not resolve fails with its existing `GitCommandError` and full context; no other base is tried. With no supplied input and no `origin/HEAD`, the UsageError stays and names all three. Malformed arguments stay a UsageError. Evidence records `base_input` as the source used with base SHA, HEAD and merge base. Reason: a plain root-checkout run gets a fixed comparison target chosen by git, not local main; a stale fetch only widens the range, so it errs to red. This narrows the 2026-10-10 lock (merge-gate cheap-checks.md 2a, "with neither, it fails") for clones carrying `origin/HEAD`; its "no silent fallback to local main" and "resolved base recorded" parts hold. Rejected: 1b no change (cheap stays red on a bare run), branch upstream (a branch tracking its own pushed copy compares against itself, B), local main, HEAD, skipping or catching the error, moving the gate out of cheap. Standing dissent, B: any inferred base is a new comparison policy and the lock requires a supplied base.**

**Correction 2026-10-27 (A, adopting B leaf review F7):** `base_input` keeps its current meaning, the ref string compared against (for example `HEAD` for `--base HEAD`, `origin/HEAD` for the third source); a new evidence field `base_source` holds `--base`, `AKROGON_BASE` or `origin/HEAD`. (A,B)

### Locks carried

- Lock, merge-gate chart `issues/chart/merge-gate/forks/cheap-checks.md` Taken 2a (operator 2026-10-10), verbatim: "schema-producer-gate takes its base from AKROGON_BASE, or from an explicit `--base <ref>` for standalone runs. With neither, it fails and says which to supply. No silent fallback to local main. The resolved base is recorded in the gate's evidence." Foreclosed: 2b local main. This leaf narrows only "with neither, it fails" for clones carrying `origin/HEAD`; no local main, and the recorded base, hold.
- Operator values (INTAKE.md Source: operator 2026-10-27T19:03Z, verbatim): "Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality."

Excluded: Q2-Q5 (owned by spam-list-markdown, staged-run-argv, prose-sentence-split, sync-units-node-path).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: Criteria 1-4 are proven by the gate's own fixture suite (`admin-factory-update/test/schema-gate.fixtures.ts` style: temporary git repos, inherited `AKROGON_BASE` stripped), at the real CLI boundary. A temp repo gets `origin/HEAD` from a local bare remote clone or `git remote set-head`, no network. Criterion 1 carries the red-first proof: it fails before the change. A deliberate break (dropping the `origin/HEAD` source) turns criterion 1 red. The existing committed, indexed, worktree, untracked and applied-stack cases are kept; the existing missing-base case becomes criterion 4's no-`origin/HEAD` repo. No model or outside call, no live run, no machinery.

## Leaf architecture

Owned: `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts` (`resolveBase`, `USAGE`, the evidence `base_input`), its fixture suite.

- Consumers relied on, unchanged: `captureProducerSnapshot` resolves the selected base through `schema-version-check.ts` `resolveCommit` / `runGit` and computes `merge-base <base> HEAD`; passing `origin/HEAD` there needs no change. `package.json` `test:schema-version-bumps` keeps no argument. `issues/config.yaml` `test_changed` still asserts `AKROGON_BASE` for lifecycle runs (not edited; under `issues/`).
- Evidence: `ProducerSnapshot` / `ProducerGateResult` `baseline` gain `base_source`; `base_input` is unchanged, so the baseline-fields fixture case reading `base_input === "HEAD"` for `--base HEAD` keeps passing. (A,B)
- Open for the plan: any doc or skill text stating the two-source rule (for example admin-factory-update SKILL.md or the merge-gate contract text) that must state the three-source order.
- Held disagreement (B, fork Q1): B holds that any inferred base is a new comparison policy and the lock requires a supplied base. A's pick stands; the implementer follows the binding decision.
