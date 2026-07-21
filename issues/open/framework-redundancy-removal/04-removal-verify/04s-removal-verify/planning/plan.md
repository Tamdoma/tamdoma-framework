# Planning Brief

Parent seed: `issues/open/framework-redundancy-removal.md`
Series: `issues/open/framework-redundancy-removal/`
Phase: `04-removal-verify`
Issue root: `issues/open/framework-redundancy-removal/04-removal-verify/04s-removal-verify/`

## User Intent Snapshot

Prove zero residue of all removed concepts and full framework health after the three removal leaves merge.

- Requested change: run a repo-wide verification sweep over every concept the series removed, fix blocking stragglers, and record the classified scan output as closure evidence.
- Outcome sought: durable proof that no contract surface re-teaches the removed concepts to future agents or grounded planning passes.
- Why this matters now: prior concept removals in this framework left stragglers because each contract surface is maintained independently.
- Constraints and exclusions: no new concept work; only verification and straggler sweeps of the three prior leaves.
- Execution/decision trigger: starts only after phases 01-03 have all merged (satisfied — all three sibling leaves are at `D-merge`).

## Observed Symptom

Prior concept removals in this framework have historically left stragglers in doc indexes, fixtures, and registries because each surface is maintained independently.

Expanded: the seed's own audit found the same defect repeated across independent contract layers (category registry, write-lane allowlist, startup runbook, command table, routing tables, template scaffold, hook special-cases, doc index), and found registries already drifting apart — evidence that per-surface maintenance does not converge without an explicit cross-surface verification gate.

## Expected Behavior

The Git candidate-set scan for every removed-concept term has zero matches not accounted for by an exact per-occurrence ledger entry, and the three public verification gates pass on the merged tree.

Expanded: every scan term's final run reconciles completely against the recorded exemption ledger; `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun run framework:verify` pass; the recorded scan output plus the ledger is attached to this issue as series closure evidence; any blocking straggler found is fixed inside this leaf, attributed to its source leaf, and the full scan set is re-run to a clean reconcile.

## Scope Of The Leaf

Read-only verification sweep plus any residual reference cleanup it uncovers, with the three public verification gates as the health check.

Named-surface inventory:

- Candidate file set: Git-tracked plus non-ignored untracked files, excluding `issues/` and Git internals, scanned as an enumerated (null-delimited) list. Not a raw filesystem walk — the ignore file intentionally excludes consumer runtime state (`.spec/`), dependencies, env files, local settings, and browser-core dev artifacts, none of which are contract surfaces. Root `CLAUDE.md` is tracked and stays in the candidate set despite the `**/CLAUDE.md` ignore rule.
- Scan terms: `learnings`, `corrections.md`, `COR-N`, `improvements.md`, category-shaped `improve` tokens (`improve-` prefix, `improvement` as a category token, `principles-improve`, `/.spec/improvement/`), `test-review-code`, `admin-review-handoff`, plus the exact retired skill folder names from leaf 03 as a belt-and-braces pass.
- Gates: `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run framework:verify` — the three registered public commands. Do not substitute their internals (`hooks:selftest`, `hooks:parity`, `contracts:verify`, and the rest already compose inside `hooks:verify:core` and `framework:verify:core`).
- Evidence artifact: recorded scan commands, exit statuses, per-term raw output, and the exemption ledger, attached to this leaf's implementation record.

## Non-Goals

- No new concept work, no new removals beyond blocking stragglers of leaves 01-03, no scope extension to skills or docs the prior leaves did not touch.
- No relitigating settled leaf decisions (patch archive location, sentinel destination, routing disposition, fixture baseline).
- No permanent residue-scanner script or new verification abstraction — this is a one-time integration proof; a reusable checker would add maintenance surface before recurrence demonstrates a need.
- No deletion of the legacy-migration lane or the negative-proof fixtures: `migratePatchArchive` and its test matrix, and the retired-prefix rejection cases, are the removal's own guard rails, not residue.

## Deliverables

- Executed scan set over the Git candidate set with recorded per-term output and exit statuses.
- The exemption ledger: one exact per-occurrence entry (file, term, class, one-line reason) for every non-blocking match.
- Blocking-straggler fixes, if any, each attributed to leaf 01, 02, or 03, followed by a full re-run of the complete scan set.
- Passing `hooks:typecheck`, `hooks:verify`, and `framework:verify` runs on the final tree.
- Closure evidence (scans plus ledger plus gate results) recorded in this leaf's implementation plan / addendum log.

## Inputs Reviewed

- Parent seed `issues/open/framework-redundancy-removal.md`.
- The three sibling leaf briefs (surface inventories double as attribution references for stragglers).
- Both planning consultant files with two rebuttal rounds (operator-requested round 2), ending in full convergence.
- Grounded live surfaces listed under `## Grounding Anchors`.

## Findings

- The materialization grounding pass already found surfaces the seed's per-leaf scopes missed (nine-file `improve` prefix footprint, `spawn-gate.ts` allowlist, extra fixture/tests, no learnings rows in `reference-index.md`) — confirming that this integration leaf must scan from terms, not from the seed's inventories.
- Live scans during consultation found the original "zero matches" criterion is already false today for two intentional reference classes: the legacy-tree migration lane (`migratePatchArchive` in `ensure-spec-exists.ts` plus four covering tests) that exists to migrate old `.spec/learnings/corrections.md` trees away, and negative-proof fixtures in `test-validate-mode-source.ts` that assert `improve-`-prefixed skill/agent/workspace-state names are rejected. Both are protections the earlier leaves deliberately shipped.
- All other terms scanned clean during consultation: `COR-N`, `improvements.md`, `principles-improve`, `/.spec/improvement/`, `test-review-code`, `admin-review-handoff`, and the retired skill names returned zero matches outside `issues/`; the configured grounding index carries no removed-concept rows.
- Scan terms need word-boundary care: `improve` appears as innocent prose (e.g. legacy snapshot fixtures, `naming-convention.md` verb synonyms); category scans must target identifiers, paths, prefix forms, and registry values, not the English word.
- The verification gate surface is the three public commands; `framework:verify:core` already composes `hooks:verify:core` (which itself runs `hooks:typecheck`, `hooks:selftest`, `hooks:parity`) plus `contracts:verify`, `docs:audit-drift`, the lifecycle self-test, and the wider framework checks.

## Recommended Direction

Run one deterministic classification sweep over the Git candidate set, reconcile every match against a closed three-class exemption ledger, fix only blocking stragglers, run the three public gates, and record the whole package as series closure evidence.

Reasoning: a term-driven cross-surface sweep is the only gate that catches surfaces every earlier inventory missed; the per-occurrence ledger makes the nonzero-but-intentional matches auditable instead of leaving the closure evidence reading as a failed criterion; recording commands and exit statuses makes the result reproducible by a future auditor.

## Judge Synthesis

Both consultants independently reached the same root conclusion from the same live evidence: the brief's literal "zero matches outside `issues/`" criterion was unexecutable without deleting protections leaves 01-03 deliberately shipped. Two rebuttal rounds produced full convergence; the synthesis merges the strongest element of each:

- From Claude: the closed three-class exemption taxonomy (prose / negative-proof fixture / legacy-migration) with every non-blocking hit recorded in one ledger — no separate prose side-channel — and the mechanical acceptance wording.
- From Codex: the Git-derived candidate set (tracked plus non-ignored untracked, not a filesystem walk), exact-file-and-purpose ledger entries with blocking-by-default for anything unclassified, grep exit-status hygiene (no unconditional `|| true`), the three public gates rather than hand-picked internals, the eight-prefix positive-state registry check, and the pre-seeding guardrail: pre-seeded files are expected candidates, not trusted files — every occurrence is re-derived and judged independently at implementation time.

No fork survived the debate; no operator decision is required.

## Decision

1. **Candidate set**: Git-tracked plus non-ignored untracked files, excluding `issues/` and Git internals, scanned as an enumerated (null-delimited) list.
2. **Classification**: every match is either blocking residue (must be fixed) or carries exactly one ledger entry under one of three closed classes — prose (limited to the `improve`/`improvement` English-word family), negative-proof fixture, or legacy-migration surface. Ledger entries are exact-file, exact-occurrence, exact-purpose; directory-wide or file-wide blanket exemptions are prohibited; any new or unclassified match blocks.
3. **Acceptance formula**: the scan passes when zero matches are unaccounted for by the ledger. "Active or teaching residue" is the classification rule for what blocks, not the pass/fail formula.
4. **Gates**: `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run framework:verify` — exactly these three public commands, accepting the harmless internal overlap.
5. **Evidence**: commands, exit statuses (with grep no-match distinguished from execution error), per-term output, the ledger, and gate results recorded in the implementation record.
6. **Preservation**: `migratePatchArchive` and its migration test matrix, the retired-prefix rejection fixtures, and all settled leaf 01-03 decisions remain untouched.

Status: synthesized; awaiting operator approval to begin implementation planning.

## Detailed Checklist

- [ ] Workstream A — candidate set and patterns:
  - [ ] Enumerate the candidate set from Git (tracked + non-ignored untracked, excluding `issues/`), null-delimited.
  - [ ] Define exact patterns per term: `learnings`, `corrections.md`, `COR-N`, `improvements.md`, category-shaped `improve` tokens (`improve-` prefix, `improvement` category token, `principles-improve`, `/.spec/improvement/`), `test-review-code`, `admin-review-handoff`, and the leaf-03 retired skill folder names.
  - [ ] Ensure scan commands distinguish grep no-match from execution error; no unconditional `|| true`.
- [ ] Workstream B — scan and classify:
  - [ ] Pre-seed the ledger with the expected compatibility candidates: `ensure-spec-exists.ts` (`migratePatchArchive`), `test-migrate-mode-source.ts`, `test-migrate-patch-archive.ts`, `test-mode-drift-pretool.ts`, `test-write-lane-reachability.ts` (legacy-migration class), and `test-validate-mode-source.ts` retired-prefix cases (negative-proof class) — subject to full per-occurrence re-derivation at implementation time; pre-seeding grants no blanket exemption.
  - [ ] Run all scans; classify every match as blocking or ledger-entry (exact file, term, class, one-line reason).
  - [ ] Fix each blocking straggler; attribute it to leaf 01, 02, or 03; re-run the complete scan set after any fix.
  - [ ] Confirm all live category registries expose only `admin`, `arch`, `cast`, `design`, `dev`, `meta`, `test`, `write`.
- [ ] Workstream C — gates:
  - [ ] `bun run hooks:typecheck` passes on the final tree.
  - [ ] `bun run hooks:verify` passes on the final tree.
  - [ ] `bun run framework:verify` passes on the final tree.
- [ ] Workstream D — evidence:
  - [ ] Record commands, exit statuses, per-term output, the reconciled ledger, and gate results as closure evidence in this leaf's implementation record.
  - [ ] Confirm the evidence contains no unrelated edits and no new verification machinery.
- [ ] Preservation:
  - [ ] No edits outside blocking-straggler fixes; no behavior changes to live skills or hooks.
  - [ ] `migratePatchArchive`, its migration test matrix, and the retired-prefix rejection coverage remain intact.

## Acceptance Criteria

The Git candidate-set scan has zero matches not accounted for by an exact per-occurrence ledger entry; the three public gates pass; the closure evidence is recorded.

Individually checkable expansion:

- [ ] Each scan term's final run reconciles to zero unledgered matches over the Git candidate set.
- [ ] Every ledger entry names exact file, matched term, one of the three closed classes, and a one-line purpose; prose class appears only for the `improve` family.
- [ ] Any blocking straggler fix is attributed to its source leaf and followed by a full scan-set re-run.
- [ ] `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun run framework:verify` pass on the merged tree.
- [ ] Closure evidence (commands, exit statuses, output, ledger, gate results) is recorded in this issue root.

## Constraints And Exclusions

No new concept work; this leaf only verifies and sweeps blocking stragglers from the three prior leaves.

Inherited operator-locked decisions: everything locked in leaves 01-03; the update chain, `cast-draft-changelog`, business/project skills, and `test-verify` remain untouched. The legacy-migration lane and negative-proof fixtures are preserved by decision, not by oversight.

## Done Means

The recorded scans reconcile completely against the exemption ledger, all three public gates pass, and the series is closable on reproducible evidence.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured grounding index consulted for residue rows (partial read plus targeted row greps); confirmed to carry no removed-concept rows.
- `.claude/docs/llm-context.md` - canonical prefix registry the final state must match (eight prefixes, no `improve`).
- `.claude/docs/framework-overview.md` - user-facing category vocabulary and framework verification contract.
- `.claude/hooks/infrastructure/ensure-spec-exists.ts` - live patch-archive migration (`migratePatchArchive`) that necessarily names the retired source tree.
- `.claude/hooks/tests/test-migrate-patch-archive.ts` - focused compatibility matrix proving lossless migration from the retired source.
- `.claude/hooks/tests/test-mode-drift-pretool.ts`, `.claude/hooks/tests/test-migrate-mode-source.ts` - hooked-path integration assertions that legacy state is removed without recreating corrections state.
- `.claude/hooks/tests/test-write-lane-reachability.ts` - no-tombstone advisory assertion for the retired path.
- `.claude/hooks/tests/test-validate-mode-source.ts` - negative schema fixtures proving the retired `improve-*` prefix remains invalid.
- `package.json` - registered public gates `hooks:typecheck`, `hooks:verify`, `framework:verify` and their core compositions (`hooks:verify:core`, `framework:verify:core`).
- `.gitignore` - repository-owned boundary for ignored dependencies, runtime state, local settings, and generated browser artifacts that the residue candidate set should not scan.
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- The pre-synthesis brief's literal zero-reference requirement conflicted with two intentional live compatibility contracts: the patch-archive migration must name the retired `.spec/learnings/` source, and schema regression tests name `improve-*` to prove the retired prefix is rejected. Resolved in synthesis: the criterion is now zero unledgered matches, with those surfaces preserved as classified compatibility evidence rather than deleted to make a raw grep empty. (`.claude/hooks/infrastructure/ensure-spec-exists.ts`: `migratePatchArchive`; `.claude/hooks/tests/test-migrate-patch-archive.ts`; `.claude/hooks/tests/test-validate-mode-source.ts`: retired-prefix cases)
- The pre-synthesis brief's "whole repository excluding `issues/`" scan root was broader than the repository's contract-bearing candidate set because ignored consumer runtime state, dependencies, local settings, temporary files, and generated browser artifacts are intentionally outside versioned framework review. Resolved in synthesis: the scan root is tracked plus non-ignored untracked files outside `issues/`. Verified footnote: `.gitignore` carries `**/CLAUDE.md` while root `CLAUDE.md` is a named contract surface; root `CLAUDE.md` is Git-tracked, so it remains in the candidate set and no scan-surface loss occurs. (`.gitignore`: `Framework state`, `Dependencies`, `Local settings`, `Browser core dev-home local artifacts`)

## Addendum Log

- 2026-07-17: Materialized from parent seed `issues/open/framework-redundancy-removal.md` during series import; planning grill round pending in the same invocation.
- 2026-07-17: Grill round 1 raised no questions for this leaf; all inherited decisions settled on leaves 01-03.
- 2026-07-20: Codex grounding found that literal zero raw matches would remove required migration and rejection-regression coverage; recorded for synthesis as a zero-active-residue classification requirement.
- 2026-07-20: Deeper rebuttal round resolved "whole repository" to the Git candidate set and converged on one three-class exemption ledger with mechanical zero-unexempted acceptance.
- 2026-07-20: Planning synthesis: merged both consultant positions and both rebuttal rounds into the decision above; awaiting approval to begin implementation planning.
