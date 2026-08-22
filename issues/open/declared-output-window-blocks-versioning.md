# Seeded Issue

## User Intent Snapshot

**Requested change:** Make the declared-output window admit the version snapshot that the invoke contract requires a skill to write before it overwrites a deliverable, so a targeted single-file edit can comply with the framework's own versioning mandate.

**Outcome sought:** A worker holding a valid `deliverable_path` handoff can copy the target to a timestamped sibling, verify it, then apply its edit — without widening its write window to the whole artifact directory and without routing around enforcement.

**Why this matters now:** Two independent skills hit the identical block in a single round of targeted edits on 2026-08-19. Both halted with the edit unapplied. The only available unblock is to declare `outputs.deliverable_dir` instead, which grants write authority over sibling deliverables the objective explicitly excludes.

## Observed Symptom

A handoff declaring `outputs.deliverable_path` for a single-file deliverable is refused when its worker writes the pre-edit version snapshot beside the target:

```
[tamdoma][BLOCK][orchestrator-write] Cannot write to skill output path; use Agent tool
path=...\.spec\workspaces\website\deliverables\architecture\ia\archival-aesthetics.md.2026-08-19T140431Z.bak
type=artifact declared_output_window=none-matched
```

Reproduced twice on the same day with different skills, different artifact classes, and different directories:

| handoff | skill | target | outcome |
|---|---|---|---|
| `a2624e10` | `arch-create-ia` | `deliverables/architecture/ia/archival-aesthetics.md` | HALT, edit unapplied |
| `8d81189d` | `test-audit-technical-seo` | `deliverables/testing/seo-planning/.../meta-mapping.md` | HALT, edit unapplied |

Both workers behaved correctly. The handoff instructed HALT on a refused write, and versioning was declared a precondition of the edit, so neither applied a content change without a rollback path.

Bash is not an alternate lane. `classify-spec-bash-mutation.ts` routes `cp`, `mv`, and `tee` targets through the same `decideSkillOutputPath` decision, so a shell copy of the snapshot is refused with the same classification.

## Expected Behavior

A skill authorized to overwrite `X` should be authorized to write `X`'s version snapshot, because the framework requires that snapshot as a precondition of the overwrite. Authority to replace a file necessarily implies authority to preserve its prior state.

## Violated Intent

- `invoke-contract.md` **Step 7 → Deliverable Versioning** instructs: "Before a skill overwrites an existing deliverable: 1. Check whether the target deliverable already exists. 2. If it does, copy it to a timestamped sibling version. 3. Keep the last 5 versions and delete older ones." The enforcement layer denies step 2.
- The same runbook adds "Skills should still version anything they find on disk" — an instruction no `deliverable_path` skill can follow.
- `handoff-schema.md` calls `deliverable_path` the correct choice for "single-file outputs (most common)". The most common output shape is the one that cannot version.

## Why This Is Systemic

This is not a property of these two skills or this blueprint. It follows directly from how the window is built and matched.

`buildDeclaredOutputAuthority` composes the window from a closed set of keys (`.claude/hooks/pretool/declared-output-window.ts:49`):

```ts
const exactPaths = [handoff.outputs.log_path, handoff.outputs.deliverable_path]
  .filter((value): value is string => typeof value === 'string')
  .map(normalizePath);
const directoryRoots = typeof handoff.outputs.deliverable_dir === 'string'
  ? [normalizeDirectoryRoot(handoff.outputs.deliverable_dir)]
  : [];
```

`matchDeclaredOutputWindow` tests exact paths by strict membership (`.claude/hooks/infrastructure/hook-state-tracking.ts:74`):

```ts
window.exact_paths.includes(normalizedPath)
|| window.directory_roots.some((root) => normalizedPath === root || normalizedPath.startsWith(`${root}/`))
```

A snapshot path is by construction a different string from the deliverable path, and a `deliverable_path` handoff contributes no directory root. There is no filename-pattern tolerance and no sibling allowance. The refusal is therefore guaranteed for every handoff that declares `deliverable_path` and targets an existing file — not probabilistic, not dependent on skill, artifact class, or directory.

The two handoffs that succeeded on the same day (`cfdb3745`, `6354253e`) did so only because they happened to declare `deliverable_dir`, which supplies a directory root. Nothing about those skills made them safer; their output shape differed.

## Broken Systemic Contract

Two framework rules are individually sound and jointly unsatisfiable:

1. **Versioning mandate** — a skill must snapshot a deliverable before overwriting it.
2. **Write-authority mandate** — a skill may write only paths inside its declared-output window.

For any single-file deliverable, the set of paths satisfying (1) is disjoint from the set permitted by (2). Compliance with both is impossible.

## Scope Of The Problem

- 20 of the 23 `output_path_pattern` declarations across `.claude/skills/*/SKILL.md` name a single file rather than a directory, so most catalog outputs resolve to `deliverable_path` handoffs.
- All four skills carrying a `targeted/apply-change` subroutine (`write-content`, `arch-create-ia`, `arch-create-wireframe`, `test-audit-technical-seo`) exist specifically to make bounded edits to existing artifacts — the exact case where versioning applies and where this fails.
- Severity is worst for artifacts outside version control. `.spec/` is gitignored. `git ls-files --error-unmatch` reports `meta-mapping.md` as unknown to git, so its snapshot was the only rollback path in existence. The IA artifact happens to be tracked, so it retained a second path — but that difference is incidental, not designed, and cannot be relied on.

**The failure mode this creates is the concern, more than the halt itself.** A worker that does not halt has three ways to continue, and all three are bad: apply the edit with no rollback, widen its own window beyond the objective's scope, or route the snapshot through a non-observed write path. This repository already carries a documented incident of agents routing around a broken write lane (`state.md` Open Issue 1, phase 3 write-path incident, prior judgment withdrawn twice). A rule that cannot be satisfied trains exactly that behavior.

## Recommended Direction

- Admit version siblings of a declared `deliverable_path` in the window itself, so authority to overwrite implies authority to preserve. A narrow predicate — same directory, basename beginning with the deliverable's basename — grants the snapshot without granting the directory.
- Prefer that over an `outputs.version_snapshot_path` key. An explicit key requires every orchestrator to remember to declare it, and forgetting reproduces the current halt rather than failing loudly.
- Do not resolve this by instructing orchestrators to declare `deliverable_dir` for single-file edits. That contradicts `handoff-schema.md`'s own guidance, and it grants write authority over every sibling artifact in the directory — in the reproduction here, over `schema-recommendations.md` and `archival-aesthetics-navigation.md`, both explicitly out of scope.
- Define the snapshot naming convention in one place that both the versioning rule and the window predicate read. The convention currently in use, `<filename>.<YYYY-MM-DDTHHMMSSZ>.bak`, is worker-invented and unstated anywhere in the framework.
- Add a regression fixture that opens a `deliverable_path` window and asserts a snapshot write beside the target is admitted, so the two rules are locked together by a test rather than by convention.

## Acceptance Criteria

- A worker holding a `deliverable_path` handoff can write, verify, and prune version snapshots beside its target without a block.
- The same worker is still refused when writing any sibling that is not a version snapshot of its declared deliverable.
- `deliverable_dir` is not required for, and confers no advantage on, a single-file targeted edit.
- The snapshot naming convention is stated once in the framework and consumed by both the versioning instruction and the window predicate.
- A fixture fails if a future change re-tightens the window so that a snapshot is refused.

## Constraints And Exclusions

- Do not clear this by dropping or softening the versioning mandate. For gitignored `.spec/` artifacts the snapshot is the only rollback that exists.
- Do not clear it by exempting Bash writes for snapshots. That reopens the unobserved write path the declared-output window exists to close.
- Do not widen `exact_paths` to the deliverable's parent directory. The narrow basename-scoped predicate is the point; a directory root is the workaround being replaced.
- Retention pruning must stay inside the same predicate, or deleting the sixth-oldest snapshot becomes the next refused operation.

## Sanitized Evidence Summary

Handoff `a2624e10` (`arch-create-ia`, subroutine `targeted/apply-change`) declared `outputs.deliverable_path` for a one-line keyword edit at `ia/archival-aesthetics.md:84`. Startup completed, the handoff validated clean against `validate-handoff-schema.ts` with zero errors and zero warnings, and the subroutine reached its versioning precondition. The `Write` of `archival-aesthetics.md.2026-08-19T140431Z.bak` was refused with `orchestrator-write ... declared_output_window=none-matched`, and the worker halted with the edit unapplied.

Handoff `8d81189d` (`test-audit-technical-seo`, same subroutine) declared `outputs.deliverable_path` for a one-cell edit at `meta-mapping.md:201` and halted identically on `meta-mapping.20260819T140239Z.md`.

Both were reissued with `outputs.deliverable_dir` set to the containing folder and both then succeeded, including the snapshot write — confirming the output-shape declaration, not the skill or the artifact, determines the outcome. The reissued SEO run was verified to have left the newly exposed sibling `schema-recommendations.md` byte-unchanged (MD5 `25642e583fd76db0eaba81198d954e0c` before and after), but that boundary held because the objective forbade the write and the orchestrator checksummed it, not because enforcement prevented it.

Two of the halted workers' proposed unblocks were checked and rejected. Declaring the snapshot as an additional path under `outputs` has no effect, because `buildDeclaredOutputAuthority` reads only the three named keys. Relying on git to recover the pre-edit state is unavailable for `.spec/` artifacts, which are gitignored.

## Grounding Anchors

- .claude/hooks/pretool/declared-output-window.ts
- .claude/hooks/infrastructure/hook-state-tracking.ts
- .claude/hooks/validation/validate-orchestrator-work.ts
- .claude/hooks/validation/classify-spec-bash-mutation.ts
- .claude/workflow/orchestrator/invoke-contract.md
- .claude/workflow/orchestrator/handoff-schema.md

## Doc/Code Tensions

- `invoke-contract.md` Step 7 mandates a timestamped sibling before overwrite, while `declared-output-window.ts` composes authority from three named keys none of which can express that sibling — the instruction and the enforcement disagree.
- `handoff-schema.md` names `deliverable_path` the correct choice for single-file outputs and `deliverable_dir` the choice for batch outputs with `work.items`, while the only way to satisfy versioning on a single file is to declare `deliverable_dir` without `work.items` — the schema's guidance and the working configuration disagree.
- `invoke-contract.md` states that after validation "PreToolUse opens the handoff's path-scoped declared-output window so the worker's normal Write/Edit calls can reach only its declared outputs", presenting the window as covering what the skill is contracted to produce; the versioning snapshot is contracted output that the window does not reach.
- The snapshot naming convention exists only as worker-invented precedent on disk (`ia-sections.yaml.2026-08-19T140241Z.bak`) with no framework declaration, so any window predicate written against it today would be matching an undocumented shape.
