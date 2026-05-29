# Position

The approved planning `## Decision` is sound and directly executable; I do not reopen any fork. The implementation's risk is **not in the logic** — the five-stage routine and the merged/pending predicate are well-specified — it is in **mirror discipline across the four out-of-repo skill files** and in **wiring the new logic onto the existing in-repo test seam without changing its shape**. Two execution-grade facts the brief does not nail down govern the whole build:

1. **The parity invariant is two pairs, not four-identical.** I diffed the live files this turn: the two `merge-issue` copies (`~/.claude`, `~/.codex`) are byte-identical, the two `tamdoma-merge-issue` copies are byte-identical, but the base `merge-issue` and the `tamdoma-merge-issue` overlay differ by +62/−22 lines. So the constraint "four `SKILL.md` files byte-identical modulo line endings" means *per skill name across its two homes*, and checklist B6's "apply every B-edit identically to all four files" is wrong as literally written. The overlay is a **superset** of the base prose: base-content recipes must be mirrored into all four copies (the overlay carries the base text too), but overlay-only recipes (B5) go into the two `tamdoma` copies only. Parity is verified as two pairs.

2. **The in-repo seam is decoupled from the global-skill coverage gate.** `test-merge-docs-scripts.ts` exercises the script pure-cores on *inline synthetic strings* and never touches `~/` or `issues/`, so all of Workstream A can be fully green before any external skill file is edited. `check-merge-recipe-coverage.ts` resolves `--skill ~/...` against the live home dir (`resolveCliPath`, `.claude/workflow/scripts/check-merge-recipe-coverage.ts`), so C1 can only pass after Workstream B lands. These are two different gates; conflating them would block A on B.

Everything else is a faithful, net-subtractive encoding of the locked decision onto surfaces that already exist.

# Recommended Direction

Execute Workstream A first (in-repo, fully testable, no external blast radius), then mirror prose into the four skill files (Workstream B), then verify (Workstream C). Concretely:

## Workstream A — framework-native (this repo)

**A1 — worktree-name audit mode.** Leave the pure core `auditReferenceIndexDriftFromInputs(...)` untouched (`.claude/workflow/scripts/audit-reference-index-drift.ts`). Add a `--worktree <slug>` branch to `parseArgs`, plus a *pure* helper `buildWorktreeAuditPlan(slug): { headRef: string; mergeBaseArgs: string[] }` (`headRef = worktree-<slug>`; `mergeBaseArgs = ['merge-base', 'main', 'worktree-<slug>']`) and a thin shell `resolveWorktreeAuditInputs(slug)` that runs `git merge-base`, resolves the worktree path from `git worktree list --porcelain`, and reads `reference-index.md` from *that* tree. Test only the pure helper in `test-merge-docs-scripts.ts` (synthetic slug → asserts head/base composition); the git resolution stays shell-only and untested by design, exactly like the existing `gitDiffEntries` (`.claude/workflow/scripts/audit-reference-index-drift.ts`). Retain the 3-arg positional mode for `--self-test`. This makes the 02p misinvocation (base = main tip, repo = main checkout) **structurally unreachable**, because base/head/repo are all derived from one `<slug>`.

**A2 — merged/pending classifier.** New script `.claude/workflow/scripts/classify-merged-issue-roots.ts`, naming and layout mirroring the sibling `classify-merge-for-docs-review.ts` (pure core + thin git/fs shell + `--self-test`). Pure core:

```ts
export type RootVerdict = 'merged' | 'pending' | 'unknown';
export interface RootClassification { path: string; slug: string; verdict: RootVerdict; signals: string[]; }

export function classifyIssueRoot(input: {
  path: string; slug: string;
  branchPresent: boolean;
  branchIsAncestorOfHead: boolean;   // git merge-base --is-ancestor worktree-<slug> HEAD
  liveWorktreePresent: boolean;
  worktreeAheadCount: number;        // git rev-list --count HEAD..worktree-<slug>; 0 when no worktree
  deliverablesPresentInHead: boolean;
}): RootClassification
```

encoding the brief's predicate exactly: MERGED iff `(branchPresent === false || branchIsAncestorOfHead) && !(liveWorktreePresent && worktreeAheadCount > 0) && deliverablesPresentInHead`; PENDING iff `(liveWorktreePresent && worktreeAheadCount > 0) || !deliverablesPresentInHead`; otherwise UNKNOWN. Plus a seed/series variant `classifyRootSeed(...)`: a root `issues/<slug>/SERIES.md` present → SERIES PARENT, keep while any leaf state is non-terminal; a standalone seed → MERGED-orphan (delete) only if its work is in HEAD AND no folder AND no worktree. The gather-shell `collectIssueRootSignals()` reads live `issues/**` and runs the git probes; the `--self-test` and `test-merge-docs-scripts.ts` cases feed the pure core synthetic values for merged/pending/unknown/series-parent. Add the `reference-index.md` row **in the same change** — the audit script's own self-test expects a sibling-backed new script under `.claude/workflow/scripts/` to be `inline-repair-eligible`, i.e. it expects the row to exist (`.claude/workflow/scripts/audit-reference-index-drift.ts`).

One detail the brief under-specifies and the implementation must get right: **"deliverables present in HEAD" must test the HEAD tree (`git cat-file -e HEAD:<path>`), not the working tree** — a dirty or untracked file in `main` must not be allowed to fake deliverable presence and flip a PENDING root to MERGED (the only wrongful-delete path). The deliverable list is parsed from the issue's own `plan.md` `## Deliverables` / checklist; make `parseDeliverablePaths(planContent): string[]` a pure, tested helper. This parse + the HEAD-tree check are the two places the predicate can silently go wrong, so both are unit-tested on synthetic inputs.

**A3 — coverage tokens.** Add to `KNOWN_COVERAGE` (not `D9+`; the `/^D[1-8]$/` cap at line 117 stays, per decision): `normalize:foreign-dirty-stop`, `merge:file-class`, `merge:ban-x-theirs`, `finalize:cleanup-commit`, `sweep:merged-residue`, `series:reconcile`. Each value is a `RegExp[]` where **all** predicates must match, and non-`D` tokens test the *whole* skill content, not just the Edge Cases section (`recipeTokenCovered`, line 116-122, `.claude/workflow/scripts/check-merge-recipe-coverage.ts`) — so anchor the regexes on durable prose the skill will contain (e.g. `chore(<slug>): remove merged issue folder`, the literal `-X theirs` ban, `MERGED` residue sweep wording).

**A4 — fixtures.** Add `foreign-dirty-normalize.transcript.md`, `residue-sweep.transcript.md`, and `file-class-conflict.transcript.md` under `.claude/workflow/fixtures/tamdoma-merge-issue/`, following `clean-ff.transcript.md`'s shape: an `## Operator Actions` table with exactly the `action | covered_by` headers (enforced by `parseOperatorActions`, `.claude/workflow/scripts/check-merge-recipe-coverage.ts`), `covered_by` cells naming the new tokens. New fixtures need **no** reference-index row — the directory row `.claude/workflow/fixtures/tamdoma-merge-issue/` already covers descendants (audit self-test, `.claude/workflow/scripts/audit-reference-index-drift.ts`).

**A5 — tests.** Extend `test-merge-docs-scripts.ts`: import the classifier pure core + `parseDeliverablePaths` + `buildWorktreeAuditPlan`; assert merged/pending/unknown/series verdicts and the HEAD-vs-worktree distinction on synthetic inputs; add `checkMergeRecipeCoverageContent` cases for each new token with inline skill+fixture strings (mirroring the existing pattern, `.claude/hooks/tests/test-merge-docs-scripts.ts`). **This seam is green before any external skill file is touched.**

**A6 —** `bun run hooks:typecheck` then `bun run hooks:verify`.

## Workstream B — global user-skills (×4 files, two pairs)

Apply the corrected mirror rule:

- **Base-content recipes → all four copies** (base and both overlay copies carry base prose): NORMALIZE foreign-dirty stop with the exact remedy command (B1), file-class conflict table + literal `-X theirs` ban (B2), inline cleanup-commit ordering `merge commit → optional docs: → chore(<slug>): remove merged issue folder` replacing the dangling D5 reference (B3), classifier-driven `MERGED`-only residue sweep with `PENDING`/`UNKNOWN` logging (B4).
- **Overlay-only recipes → the two `tamdoma-merge-issue` copies only** (B5): pin the audit call to the new `--worktree <slug>` mode, add `reference-index.md` + `SERIES.md` to SHARED-REGISTRY, add the bounded row-keyed `SERIES.md` reconcile.
- **Net-subtractive in the same edit (B7):** delete the absorbed `## Merge Workflow` step 1–2 prose and the D1/D2/D4 edge-case prose folded into NORMALIZE, and drop any wholesale merge-time `reference-index.md` read.

## Workstream C — verification & parity

- **Capture the four `SKILL.md` byte counts BEFORE any B edit.** They are outside this repo's git, so there is no HEAD to diff against — a pre-edit snapshot is the only way the net-subtractive "all four shrank" claim (C4) is verifiable after the fact.
- C1: `check-merge-recipe-coverage.ts --fixture-dir <fixtures> --skill ~/.claude/skills/tamdoma-merge-issue/SKILL.md` passes (this is a *B-completion* gate).
- C2: per-pair parity via LF-normalized hash — assert `merge-issue` claude == codex and `tamdoma-merge-issue` claude == codex.
- C3: dry-run the routine against the 02p incident and the pending 03p merge; confirm each F1–F5 path is deterministic.
- C4: confirm all four files shrank vs the pre-edit snapshot and that recipe coverage + `test-merge-docs-scripts.ts` stay green.

# Risks

Severity-ordered, each tied to the smallest safe mitigation:

1. **Mirror/parity drift (highest).** Executing B6 literally ("all four identical") would overwrite the overlay's +62/−22 framework-specific lines and destroy the base/overlay split. Proven false by this turn's diff. Mitigation: the corrected two-pair rule above + per-pair LF-normalized hash check (C2) + pre-edit byte snapshot.
2. **Predicate false-presence → wrongful delete.** Checking deliverables against the working tree instead of the HEAD tree would let a dirty/untracked `main` file mask an un-merged deliverable and flip PENDING → MERGED — the one path that deletes live work. Mitigation: `git cat-file -e HEAD:<path>`; tested `parseDeliverablePaths`. UNKNOWN defaults to keep+log, so any residual mis-read is residue-with-a-log, never wrongful deletion.
3. **Coverage-seam conflation.** Treating C1 (reads global `~/` skill) and A5 (inline strings) as one gate would block Workstream A on Workstream B. Mitigation: land and green A on the in-repo seam first; C1 is explicitly a B-completion gate.
4. **Token-vs-D-cap confusion.** New behavior expressed as `D9+` silently fails coverage (`/^D[1-8]$/`, line 117); new tokens must live in `KNOWN_COVERAGE` and match the whole skill. Mitigation: per decision, no `D9+`; tests assert each new token.
5. **Out-of-repo blast radius.** B edits are not under this repo's git, so this issue's own merge cannot roll them back. Mitigation: treat Workstream B as a manual, reviewed change with the parity gate as the safety net and the byte snapshot as the only "diff."

# Simpler Alternative

If the pass wants the smallest correct slice instead of the full build: ship **A1 + A2 + B3 + B4** (harden the audit, add the classifier, inline the cleanup-commit contract, add the residue sweep) — these kill F2 and F4, the two failure classes that cost operator time and produced the only data-loss-adjacent residue. Add **B2** (`-X theirs` ban) regardless: one paragraph, near-zero cost, catastrophic downside. Defer **B1** (foreign-dirty NORMALIZE stop) and **B5** (`SERIES.md` reconcile) to a follow-up as "stop with a precise diagnostic" stubs. This still satisfies the net-subtractive gate with fewer external edits and a smaller mirror surface, at the cost of leaving F1 and F5 as deterministic-stop rather than deterministic-resolve.

# Checklist

### Workstream A — framework-native
- [ ] A1. `--worktree <slug>` mode on `audit-reference-index-drift.ts`; pure `buildWorktreeAuditPlan(slug)` + shell `resolveWorktreeAuditInputs(slug)`; 3-arg mode retained for `--self-test`; pure helper covered in `test-merge-docs-scripts.ts`.
- [ ] A2. `classify-merged-issue-roots.ts` with pure `classifyIssueRoot` / `classifyRootSeed` / `parseDeliverablePaths` cores + thin git/fs shell + `--self-test`; deliverable presence checked against the HEAD tree, never the working tree; `reference-index.md` row added in the same change.
- [ ] A3. New `KNOWN_COVERAGE` tokens (`normalize:foreign-dirty-stop`, `merge:file-class`, `merge:ban-x-theirs`, `finalize:cleanup-commit`, `sweep:merged-residue`, `series:reconcile`); `/^D[1-8]$/` cap left intact.
- [ ] A4. New fixtures under the existing fixtures dir with `action | covered_by` tables naming the new tokens; no reference-index rows needed (directory row covers descendants).
- [ ] A5. `test-merge-docs-scripts.ts` cases for the classifier verdicts, the HEAD-vs-worktree distinction, and each new coverage token (inline synthetic strings only).
- [ ] A6. `bun run hooks:typecheck` and `bun run hooks:verify` green.

### Workstream B — global skills (two pairs)
- [ ] B1. NORMALIZE foreign-dirty stop with the exact non-interactive remedy command — base-content, all four copies. No stash script (Fork 6, resolved).
- [ ] B2. File-class conflict table + literal `-X theirs` ban — base-content, all four copies.
- [ ] B3. Inline cleanup-commit ordering replacing the dangling `merge-audit-remediation`/D5 reference — base-content, all four copies.
- [ ] B4. Classifier-driven `MERGED`-only residue sweep, logging every `PENDING`/`UNKNOWN` kept — base-content, all four copies.
- [ ] B5. Overlay-only: pinned `--worktree` audit call, `reference-index.md` + `SERIES.md` SHARED-REGISTRY, bounded row-keyed `SERIES.md` reconcile — two `tamdoma` copies only.
- [ ] B6. Mirror discipline: base-content edits → all four; overlay-only edits → the two `tamdoma` copies; verify each pair byte-identical (NOT all four identical).
- [ ] B7. Net-subtractive: delete the absorbed `## Merge Workflow` step 1–2 and D1/D2/D4 prose and any wholesale merge-time index read in the same edit.

### Workstream C — verification & parity
- [ ] C0. Snapshot the four `SKILL.md` byte counts before any B edit.
- [ ] C1. `check-merge-recipe-coverage.ts --fixture-dir <fixtures> --skill ~/.claude/skills/tamdoma-merge-issue/SKILL.md` passes (B-completion gate).
- [ ] C2. Per-pair LF-normalized parity hash: `merge-issue` claude == codex; `tamdoma-merge-issue` claude == codex.
- [ ] C3. Dry-run vs the 02p incident and the pending 03p merge; each F1–F5 path deterministic.
- [ ] C4. All four files shrank vs the C0 snapshot; recipe coverage + `test-merge-docs-scripts.ts` stay green.

### Preservation constraints
- [ ] No regression to D1–D8 behavior, the failure rule (keep issue in `D-merge-...`, keep unmerged branch), the Automatic Actions (push, docs/index, broadcast), or the happy-path 6-line report.
- [ ] No deletion of any `PENDING`/`UNKNOWN` issue root or the active series parent seed.

## Rebuttal Addendum

Codex's independent position is strong and largely convergent with mine — same script-first ordering, same pure-core/CLI-shell/`--self-test` classifier shape, same JSON contract (`path`/`slug`/`verdict`/`signals`), same "delete D5, don't patch it," same net-subtractive byte gate, same base-skill-self-contained / overlay-delegates split. I do not reopen any of that. Five points, severity-ordered, measured against the live host surfaces:

1. **Codex's overlay-pass description understates what the live coverage gate requires — highest-severity correction.** Codex says "rewrite the four files in paired passes" and "verify hash equality for each pair," which lands on the same two-pair model I reached (two skill names × two homes; base ≠ overlay). We agree on the model. But Codex's *overlay* pass is described as only "replace the audit command and add the Tamdoma shared-registry details" — which, read literally, leaves the two `tamdoma-merge-issue` copies missing the base-content recipes B1–B4. That fails a live gate: `docs:check-merge-recipe-coverage` runs `--skill ~/.claude/skills/tamdoma-merge-issue/SKILL.md` **and** the `~/.codex` mirror (`package.json` line 14), asserting the *tamdoma overlay* text covers every token the fixtures name. The new fixtures (A4) name base-content tokens (`normalize:foreign-dirty-stop`, `merge:file-class`, `finalize:cleanup-commit`, `sweep:merged-residue`). So B1–B4 must be mirrored **into the tamdoma overlay copies too**, not just the base `merge-issue` copies — exactly my "base-content → all four; overlay-only → the two tamdoma copies" rule, now proven load-bearing rather than stylistic. Smallest fix: keep my B6 mirror rule as written; do not narrow the overlay pass to overlay-only edits.

2. **A corollary Codex and I both missed: the base `merge-issue` copies have no live coverage gate.** `docs:check-merge-recipe-coverage` only ever reads the *tamdoma* skill (both homes); it never reads `~/.claude/skills/merge-issue/SKILL.md`. So the base copies' B1–B4 prose is verified by exactly one thing — the per-pair LF-normalized hash against their `~/.codex` mirror (C2). That makes the hash check load-bearing, not hygiene, and it makes Codex's "compare line endings separately if needed" (point 5 below) the wrong sequencing. It also means `framework:verify` is not fully green until **both** tamdoma homes are mirrored, because line 42 chains the two `~/` reads — the mirror is a hard gate, not a courtesy.

3. **Codex is right to record SHA-256 hashes, not just byte counts — I concede and fold it in.** My C0 snapshotted byte counts only; Codex snapshots counts *and* SHA-256. Byte count alone can't prove the four files actually changed in the intended way (two different texts can share a length), and C2's per-pair parity needs a hash regardless. Adopt: C0 captures `{byte count, SHA-256}` per file before any B edit; C4 asserts each count strictly dropped *and* each hash changed; C2 reuses the post-edit hashes for the per-pair equality check. One snapshot, three uses.

4. **Codex's "don't infer completion from path names / working-tree inference" is correct but stops one step short of the mechanism.** Codex flags that the classifier must not get "too clever" and grounds it in the framework's declared-gate, no-working-tree-inference posture (`.claude/docs/validation.md`) — I fully endorse this; it is the same hazard my risk #2 names. The missing operational detail: the concrete failure isn't only path-name guessing, it's checking deliverable presence against the **working tree**. The fix is `git cat-file -e HEAD:<path>` over paths from a tested `parseDeliverablePaths(planContent)`, so a dirty/untracked file in `main` cannot fake presence and flip PENDING → MERGED. Codex's "make `unknown` cheap and explicit" is the right complement: UNKNOWN defaults to keep+log, so any residual misread degrades to residue-with-a-log, never wrongful deletion. Merge both: HEAD-tree check + cheap explicit UNKNOWN.

5. **Codex's Simpler Alternative is safe but mis-targeted for *this* issue — push back.** Codex's smaller slice is "Workstream A + minimum overlay command change" (derived audit, classifier, tests, reference-index row, overlay invocation), explicitly dropping the base conflict policy, the residue sweep, and the D5 cleanup contract. Two problems against the issue's own "why this matters now" (`planning/plan.md`): (a) the stated pain is *residue accumulation* — `D-merge-01p`/`D-merge-02p` and an orphan seed left in `main` because D5's cleanup contract is a ghost — i.e. **F4**. Codex's slice ships the classifier (A2) but neither the sweep (B4) nor the inline cleanup contract (B3), so the classifier has no caller and F4, the literal reason this issue exists, stays unfixed. (b) Codex frames the slice as "reduces the highest data-loss risk first," but the audit hardening (F2) only fixes a spurious `route-back`, not data loss; the real data-loss path is **F3** (`-X theirs` silently dropping `main`'s add/add `reference-index.md` row), which Codex's slice does not touch (no file-class policy, no `-X theirs` ban). My slice — A1 + A2 + B3 + B4, plus B2 regardless — kills F2/F3/F4 (the time-cost, data-loss, and residue classes) and defers only F1/F5 to deterministic stops. Codex *is* right that Workstream A is the correct first landing zone no matter which slice ships; the disagreement is only about which skill-side recipes are non-optional, and for this issue B3+B4 are.

6. **Minor — sequence the parity check as normalize-then-hash, not hash-then-maybe-normalize.** Codex's "verify exact hash equality for each pair, then compare line endings separately if needed" inverts the constraint, which is "byte-identical *modulo line endings*." A raw hash of CRLF-vs-LF copies will mismatch and trigger a spurious line-ending reconciliation step. C2 should LF-normalize first, then hash once — as my position already specifies — so the line-ending dimension never becomes a second pass.

## Addendum Log

- 2026-05-29: Initial independent Claude implementation position written from `implementation/plan.md` and the inherited `planning/plan.md` decision, grounded in the live framework-native surfaces (`audit-reference-index-drift.ts`, `check-merge-recipe-coverage.ts`, `classify-merge-for-docs-review.ts`, `test-merge-docs-scripts.ts`, `git-executor.ts`, the fixtures dir). Established the two-pair parity invariant by diffing the four live `SKILL.md` files (merge-issue claude==codex, tamdoma claude==codex, base≠overlay +62/−22), correcting checklist B6; flagged the HEAD-tree deliverable-presence check as the predicate's one wrongful-delete risk; and separated the in-repo test seam from the global-skill coverage gate for ordering. Codex's independent implementation position not read; rebuttal addendum left pending. Issue stays `I-draft`.
- 2026-05-29: Rebuttal addendum written against Codex's independent implementation position (its rebuttal addendum not read). Verified Codex's `package.json` wiring claim against the live file: confirmed `hooks:selftest` includes `test-merge-docs-scripts.ts` (line 8), `docs:check-merge-recipe-coverage` reads both `~/.claude` and `~/.codex` tamdoma overlay copies (line 14), and `framework:verify` chains both (line 42). Used that to (a) flag that Codex's overlay-pass description would leave base-content recipes B1–B4 out of the tamdoma overlay copies and fail the live coverage gate — confirming my base-content→all-four rule is load-bearing; (b) surface that the base `merge-issue` copies have no live coverage gate, so the per-pair hash is their only check; (c) concede Codex's SHA-256 snapshot improvement and fold it into C0/C2/C4; (d) merge Codex's cheap-explicit-UNKNOWN with my HEAD-tree presence mechanism; (e) push back on Codex's Simpler Alternative as safe-but-mis-targeted (drops B3/B4, leaving the classifier callerless and F4 unfixed); (f) re-sequence the parity check as normalize-then-hash. Issue stays `I-draft` pending Codex's rebuttal addendum.
