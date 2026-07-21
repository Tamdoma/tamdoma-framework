# Implementation Brief

Parent seed: `issues/open/framework-redundancy-removal.md`
Series: `issues/open/framework-redundancy-removal/`
Phase: `04-removal-verify`
Issue root: `issues/open/framework-redundancy-removal/04-removal-verify/04s-removal-verify/`

## Inherited Intent Snapshot

- Requested change: execute the approved verification sweep — one deterministic classification scan of every removed-concept term over the Git candidate set, reconciled against a closed three-class exemption ledger, followed by the three public gates.
- Execution outcome sought: reproducible closure evidence proving zero unledgered residue and full framework health, recorded in this implementation record.
- Why this implementation matters now: all three removal leaves are merged; this integration leaf is the only cross-surface gate that catches stragglers the per-leaf inventories missed, and it closes the series.
- Constraints and exclusions: no new concept work; no edits beyond blocking-straggler fixes attributed to leaves 01-03; no relitigating settled leaf decisions; no committed scanner or new verification abstraction; preserve the legacy-migration lane and negative-proof fixtures.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The preferred outcome is zero source changes — the leaf exists to prove closure, not manufacture edits.
- Execution trigger: operator approval of this implementation synthesis (`I-ready`), then `implement-issue`.

## Implementation Scope

- One transient, uncommitted Bun scanner executed from `.temp/` (ignored by `.gitignore`, cleaned by `clean:scratch`), with its complete source embedded verbatim in the closure evidence for replay. It enumerates candidates from `git ls-files -z --cached` plus `git ls-files -z --others --exclude-standard`, excludes `issues/`, and checks both file contents and normalized candidate pathnames.
- Candidate set: Git-tracked plus non-ignored untracked files outside `issues/`, null-delimited. The enumeration must positively assert root `CLAUDE.md` is present (tracked despite the `**/CLAUDE.md` ignore rule) and that the scanner itself is absent.
- Scan terms (content): `learnings`, `corrections\.md`, literal `COR-N` and realized `COR-[0-9]+`, `improvements\.md`, `improve-`, `principles-improve`, `/\.spec/improvement/`, `\bimprovement\b` (the only prose-eligible pattern), `test-review-code`, `admin-review-handoff`.
- Path check (separate from content): block any candidate pathname under `.claude/skills/test-review-code/` or `.claude/skills/admin-review-handoff/` — content grep cannot prove a forbidden folder is absent.
- Occurrence rows: term id, path, line, column, matched text, sorted deterministically by path, line, column, term id. Scanner exit statuses distinguish clean-reconcile, unledgered-residue, and scanner-failure; no grep-style status folding, no `|| true`.
- Ledger: one exact per-occurrence row (path, line, column, term, class, one-line reason) under exactly one of three closed classes — `prose` (only the `improve`/`improvement` English family; reason must state why the occurrence cannot register, validate, route, template, or load a category), `negative-proof fixture`, `legacy migration`. Absent, duplicated, multiply classified, or out-of-class occurrences are blocking. Pre-seeded expected files (`ensure-spec-exists.ts`, the four migration tests, `test-validate-mode-source.ts` retired-prefix cases) are review hints only, never blanket exemptions.
- Registry matrix: exact observed prefix set for every inherited registry surface, required equal to `admin, arch, cast, design, dev, meta, test, write`: root `CLAUDE.md` Conventions, `.claude/docs/llm-context.md`, `.claude/docs/naming-convention.md`, `.claude/docs/creating-components.md`, `.claude/workflow/orchestrator.md` skill-category mapping, `.claude/hooks/validation/skill-naming.ts` `VALID_PREFIXES`, `.claude/hooks/infrastructure/skill-registry.ts` `SKILL_NAME_PATTERN`, and the prefix patterns in `.claude/schemas/{agent,batch,skill,state-workspace}.schema.yaml`.
- Gates: `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run framework:verify`, in that order (cheapest first), on the final tree.
- Execution location: the managed issue worktree is the implementation root — scans, fixes, and gates run there; consult artifacts, the ledger/evidence writes to this `implementation/plan.md`, and lifecycle state stay in the primary checkout. The cleanliness precondition is no unexplained non-issue drift in the implementation root, not an unconditionally clean primary checkout.

## Non-Goals

- No committed scanner, no new verification abstraction, no permanent residue-check machinery.
- No deletion or weakening of `migratePatchArchive`, its migration test matrix, or the retired-prefix rejection fixtures — these are the removal's guard rails, preserved by decision.
- No edits outside blocking-straggler fixes; no behavior changes to live skills or hooks; no fixing of unrelated gate failures inside this leaf.
- No scope extension to surfaces the prior leaves did not touch.

## Deliverables

- Baseline scan: candidate enumeration, raw occurrence rows, and path-check results.
- Reconciled three-class per-occurrence ledger covering every non-blocking occurrence.
- Blocking-straggler fixes (if any), each attributed to leaf 01, 02, or 03 in commit message and ledger notes.
- Final from-zero rescan after the last edit: fresh enumeration, fresh rows, fresh reconcile — the baseline is never reused as final evidence.
- Eight-prefix registry matrix over all named surfaces.
- Three passing public gate runs.
- Closure evidence block recorded in this file: scanner source, commands, shell, exit statuses, final raw rows, ledger, registry matrix, attributions, gate results.

## Risks

- **False closure from broad exemptions.** A whole-file exemption could hide active residue beside a legitimate occurrence. Mitigation: path/line/column/term keys, one ledger row per occurrence, mechanical reconcile in the scanner.
- **Deleting protections to make the scan empty.** The migration lane and negative fixtures intentionally name retired concepts; removing those hits weakens the series outcome. Mitigation: closed-class ledger plus the preservation checklist.
- **Stale evidence after edits.** Fixes shift paths, lines, and counts. Mitigation: mandatory from-zero final rescan.
- **Overbroad prose classification.** `improvement` can be harmless English or a category token. Mitigation: prose rows must state why the occurrence cannot register, validate, route, template, or load a category.
- **Unrelated gate failure.** `framework:verify:core` chains dozens of suites; an environment or unrelated failure must not be absorbed here. Protocol: record `Status: Blocked`, `Blocked by: <failing sub-command>`, `Unblocks when: <condition>` in this file instead of fixing it.
- **Scanner self-match / candidate drift.** The scanner source contains every scan term. Mitigation: it lives only under ignored `.temp/`, and the final enumeration asserts its absence.

## Ordered Execution Structure

1. Enter the managed issue worktree; confirm no unexplained non-issue drift.
2. Write the transient Bun scanner to `.temp/`; record its full source in the evidence.
3. Baseline pass: enumerate candidates (assert root `CLAUDE.md` present, scanner absent), run content scans for all terms and the pathname check, emit sorted occurrence rows.
4. Build the ledger from the raw rows, occurrence by occurrence; classify or mark blocking. Pre-seeded files are re-derived, not trusted.
5. Fix each blocking straggler with the smallest change, attributed to leaf 01, 02, or 03; preserve migration and rejection protections.
6. Final pass: re-enumerate and rescan from zero; require the scanner's clean-reconcile status.
7. Record the eight-prefix registry matrix across all named surfaces.
8. Run `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run framework:verify` in order.
9. Write the closure evidence block into this file; delete the scanner (`.temp/` is disposable); confirm nothing uncommitted or unrelated remains in the implementation root.

## Review Addendum

Pending first check-issue review.

## Regression Checklist

- [ ] `migratePatchArchive` in `.claude/hooks/infrastructure/ensure-spec-exists.ts` and its four covering tests (`test-migrate-mode-source.ts`, `test-migrate-patch-archive.ts`, `test-mode-drift-pretool.ts`, `test-write-lane-reachability.ts`) byte-identical unless a ledgered blocking straggler demands otherwise (none expected).
- [ ] Retired-prefix rejection coverage in `test-validate-mode-source.ts` intact.
- [ ] All settled leaf 01-03 decisions untouched: patch archive location, sentinel destination, routing disposition, fixture baseline, update chain, `cast-draft-changelog`, business/project skills, `test-verify`.
- [ ] No scanner or scan artifact committed; `.temp/` contents not in the final tree.
- [ ] Final candidate enumeration contains root `CLAUDE.md` and no `.temp/` paths.
- [ ] Every ledger row keys to a real occurrence in the final raw rows; no duplicates, no multi-class rows, no out-of-class rows.
- [ ] All three gates pass on the final tree; no gate substituted by its internals.

## Rollout Notes

No runtime rollout — this leaf ships evidence, not behavior. If a blocking straggler fix touches a live contract surface, its commit is attributed to the source leaf and covered by the full gate run. An unrelated gate failure blocks the leaf rather than expanding it.

## Done Means

The final from-zero scan reconciles to zero unledgered occurrences, the pathname check finds no retired folders, the registry matrix shows exactly the eight canonical prefixes on every surface, all three public gates pass, and the complete closure evidence is recorded in this file.

## Grounding Anchors

- `.claude/hooks/infrastructure/ensure-spec-exists.ts` - `migratePatchArchive` legacy-migration lane the sweep must preserve.
- `.claude/hooks/tests/test-migrate-mode-source.ts`, `.claude/hooks/tests/test-migrate-patch-archive.ts`, `.claude/hooks/tests/test-mode-drift-pretool.ts`, `.claude/hooks/tests/test-write-lane-reachability.ts` - migration test matrix carrying expected legacy tokens (14 occurrences re-verified live).
- `.claude/hooks/tests/test-validate-mode-source.ts` - negative-proof fixtures for the retired `improve-*` prefix.
- `package.json` - three public gates and their core compositions (`hooks:verify:core`, `framework:verify:core`).
- `.gitignore` - candidate-set boundary; `.temp/` ignore rule grounding the scanner location; `**/CLAUDE.md` rule grounding the root-`CLAUDE.md` assertion.
- `.claude/hooks/validation/skill-naming.ts` - `VALID_PREFIXES` registry surface (verified: eight canonical prefixes).
- `.claude/hooks/infrastructure/skill-registry.ts` - `SKILL_NAME_PATTERN` registry surface (verified: eight-prefix alternation).
- `.claude/schemas/agent.schema.yaml`, `.claude/schemas/batch.schema.yaml`, `.claude/schemas/skill.schema.yaml`, `.claude/schemas/state-workspace.schema.yaml` - schema prefix patterns (verified: eight-prefix alternation in all four).
- `.claude/docs/llm-context.md` - canonical prefix vocabulary.
- `.claude/docs/framework-overview.md` - framework verification contract and worktree-as-implementation-root convention.

## Doc/Code Tensions

- Claude's independent position proposed a `ls-files | xargs grep` pipeline with a per-invocation exit-status contract; Codex's current-shell probe showed `xargs` returns 123 whenever any grep child exits nonzero, making the stated no-match/error distinction unimplementable across multiple grep invocations. Resolved in synthesis: the transient Bun scanner owns exit semantics directly.
- Claude's belt-and-braces ERE (`test-review-code\|admin-review-handoff`) over-escaped the alternation and failed a live probe, and content grep cannot prove a forbidden pathname is absent. Resolved in synthesis: a separate pathname check over the candidate list replaces the path-shaped content pattern.
- The planning brief's `COR-N` term reads as a literal template; a single-digit realized pattern would silently narrow it. Resolved in synthesis: scan both literal `COR-N` and `COR-[0-9]+`.

## Addendum Log

- 2026-07-17: Scaffold created at series materialization; implementation planning pending.
- 2026-07-20: Codex independent implementation position added; two-pass audit with transient Bun scanner proposed.
- 2026-07-20: Codex rebuttal round 1 accepted Claude's sequence and evidence placement; repaired xargs status folding, occurrence identity, pathname scanning, registry coverage, and implementation-root scope.
- 2026-07-21: Claude independent implementation position added; shell-pipeline mechanics, evidence shape, blocked-gate protocol, root-`CLAUDE.md` assertion.
- 2026-07-21: Claude rebuttal round 1 conceded the transient Bun scanner, pinned `.temp/` placement, adopted occurrence keys, two-pass rebuild, and the full registry matrix.
- 2026-07-21: Implementation synthesis: merged both positions and rebuttals into the execution brief above; verified `SKILL_NAME_PATTERN` and all four schema prefix patterns live; awaiting operator approval to become execution-ready.
