# Position

Codex recommends approving this issue, but with one sequencing correction: make the global skill install reproducible first, then refactor the skill text from that canonical source. The current four installed runtime files are mirrors, not a safe authoring system. The live hashes confirm Claude and Codex currently match for the base skill, and match for the Tamdoma variant, but that parity is accidental and manually maintained.

I treat `merge-issue` and `tamdoma-merge-issue` here as global installed user-skills, not framework-native skills under the framework registry. Framework-native skills under `.claude/skills/` are scanned by the skill-shape tooling and are expected to follow the framework skill naming and `SKILL.md` shape contracts (`.claude/docs/naming-convention.md`, `.claude/workflow/skill-shape-contract.md`). Because `merge-issue` has no framework category prefix and is installed under both `~/.claude/skills/` and `~/.codex/skills/`, the canonical source should live in a separate framework-owned source tree, not directly under `.claude/skills/`.

My preferred canonical source root is `.claude/global-skills/`, with runtime materialization handled by scripts in `.claude/workflow/scripts/`. That uses the existing framework verification-script neighborhood instead of adding a new root `bin/` convention, while avoiding accidental inclusion in the framework-native skill scanner. The parity gate should be wired into `framework:verify`, because the validation docs treat deterministic verification scripts as a normal framework gate and `package.json` already composes framework verification through named script lanes (`.claude/docs/validation.md`).

The Tamdoma shared-anchor extraction should be author-time DRY and runtime self-contained. A runtime include directive would make every invocation pay an extra read and would depend on a file loader that the current SKILL.md loading surface does not provide. The install script should bake the shared Tamdoma anchor into the runtime `tamdoma-*` variants while keeping the authored overlay short. That preserves the framework-specific grounding obligations and footer rules without making the agent infer an include mechanism (`.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`).

The deterministic scripts should reduce judgement, not pretend to eliminate it. `audit-reference-index-drift.ts` can deterministically classify changed paths, reference-index row deltas, sibling-precedent candidates, and obvious skip cases. `classify-merge-for-docs-review.ts` can deterministically trigger or skip by path and commit-message patterns. But "new framework intent prose" and "Related Docs ownership" still require bounded LLM judgement for ambiguous rows, because the reference index is a purpose map, not just a file list (`.claude/docs/reference-index.md`). The right contract is: scripts output facts plus a narrow verdict bucket; the skill body applies judgement only to rows the script names as ambiguous.

The sibling `merge-audit-remediation` issue should land before this refactor. It is correctness-critical, already synthesized, and touches the same reference-index remediation wording. This issue should then rebase onto that settled wording and reshape it without changing the merge outcome.

# Recommended Direction

1. Bootstrap canonical install first.
   - Add `.claude/global-skills/merge-issue/` and `.claude/global-skills/tamdoma-merge-issue/` as the canonical source trees.
   - Add `.claude/workflow/scripts/install-global-skills.ts` to materialize both `.claude` and `.codex` user-skill installs.
   - Add `.claude/workflow/scripts/check-global-skill-parity.ts` and wire it into `package.json` and `framework:verify`.
   - The first installer run should reproduce the current runtime files byte-for-byte except for explicitly approved canonical-source metadata.

2. Then reshape the base skill once.
   - Put the happy path immediately after `## Canonical Input`.
   - Keep push, broadcast, and no-prompt policy in exactly one `## Automatic Actions` section.
   - Move docs/index review, stale worktree cleanup, failure handling, support files, and D1-D8 recipes into an edge-case tail.
   - Replace the 14-item success report with a compact happy-path report, preserving the detailed report for conflicts, partial cleanup, blocked pushes, docs commits, or stale worktree cleanup.

3. Keep the Tamdoma overlay small at author time and complete at runtime.
   - Author the overlay as variant-specific clauses only: frontmatter, per-skill anchor row, activation/capture obligations, and inherited base behavior summary.
   - Bake the shared framework anchor into materialized runtime files.
   - Remove the broken `## Locked Text Fragments` pointer unless the implementation also creates that section in the runtime surface.

4. Treat support files as executable contract, not scenery.
   - Remove `clean-temp-done.ts` and `rename-temp-done.ts`; they implement behavior the skill forbids.
   - Keep only scripts that the workflow names at a precise invocation step.
   - If the existing merge helper scripts become primary execution paths, update them to accept explicit paths/refs safely and emit deterministic JSON that the skill body can trust.
   - Remove `kits/quickref.md` unless it becomes a generated/reference artifact consumed by a named workflow clause.

5. Correct the edge recipes without changing merge behavior.
   - D6 should filter line-ending warning noise from command output used for parsing/reporting. Do not set `core.safecrlf=false` as a recipe.
   - D5 should name the two-commit cleanup pattern, but not change cleanup semantics unless the sibling correctness issue explicitly locks that change.
   - D1-D4 and D7-D8 should be recipe gates that tell the LLM when to stop, preserve work, revalidate refs, or avoid unsafe reset patterns.

# Risks

- Putting canonical sources under `.claude/skills/` would make global installed user-skills look like framework-native skills, conflicting with the framework skill naming and scanner contract (`.claude/docs/naming-convention.md`, `.claude/workflow/skill-shape-contract.md`).
- Symlinks are the wrong default on this Windows-heavy surface. Copy plus checksum is slightly less elegant, but it is portable and makes parity failures explicit.
- A script that overclaims semantic judgement would recreate the current ambiguity in code. The drift audit should expose ambiguous rows rather than burying them behind a false "clean" verdict.
- Reordering before `merge-audit-remediation` lands risks churning the exact correctness wording that sibling issue is trying to stabilize.
- The install script must derive user home skill paths from the active environment and report the exact targets it writes; hardcoded `C:\Users\ijura` paths are acceptable as evidence in the brief but not as the implementation contract.

# Simpler Alternative

If the operator wants the smallest useful slice, do only the canonical install bootstrap plus parity check first: capture the current matching Claude/Codex runtime files as canonical sources, materialize them, and gate parity in `framework:verify`. That does not solve the token and readability issues, but it stops four-way drift before the larger refactor begins.

# Checklist

- [ ] Land or explicitly defer `merge-audit-remediation` before this implementation begins.
- [ ] Create a non-registry canonical source root for the two global installed skills.
- [ ] Add installer and parity-check scripts under the existing workflow script surface.
- [ ] Wire parity verification into `package.json` and `framework:verify`.
- [ ] Materialize `.claude` and `.codex` runtime mirrors from canonical sources.
- [ ] Refactor base `merge-issue/SKILL.md` into happy-path-first plus edge-case-tail shape.
- [ ] Bake the shared Tamdoma anchor at install time; do not rely on runtime includes.
- [ ] Add deterministic reference-index drift and docs-review classifier scripts with fixture coverage.
- [ ] Bound residual LLM judgement to script-named ambiguous rows.
- [ ] Remove forbidden legacy temp/DONE scripts from canonical and runtime trees.
- [ ] Wire or remove every remaining support script and `kits/quickref.md`.
- [ ] Capture the `spawn-lane-mandate` transcript as a regression fixture and map D1-D8 recipes to its friction points.
- [ ] Verify parity check fails on intentional mirror drift and passes after reinstall.
- [ ] Verify a clean FF merge path preserves the current merge, push, broadcast, conflict, and cleanup outcomes.

## Rebuttal Addendum

Claude's independent position is strongly compatible with Codex's position on the important mechanics: install-time anchor baking, copy + checksum over symlinks, bounded LLM judgement for ambiguous rows, D6 correction away from `core.safecrlf=false`, and landing `merge-audit-remediation` first. I would carry those points straight into synthesis.

The main place I would narrow Claude's recommendation is canonical placement. Claude names `bin/install-skills.{ps1,sh}` and `bin/check-skill-parity` as examples, but this framework already has a verification and generation script neighborhood under `.claude/workflow/scripts/`, and `package.json` already composes `framework:verify` through named script lanes (`.claude/docs/validation.md`, `.claude/docs/reference-index.md`). A new root `bin/` convention is not necessary for this issue. The cleaner host-codebase fit is still `.claude/global-skills/` for author-time sources plus `.claude/workflow/scripts/install-global-skills.ts` and `.claude/workflow/scripts/check-global-skill-parity.ts` for materialization and drift checks.

I also agree with Claude that `.claude/skills/` should not become the canonical source for these two files. The scanner reads valid framework-native skill directories under `.claude/skills/`, and framework-native skills carry category-prefix naming and `SKILL.md` shape expectations (`.claude/docs/naming-convention.md`, `.claude/workflow/skill-shape-contract.md`). `merge-issue` and `tamdoma-merge-issue` are global installed user-skills mirrored into Claude and Codex homes, so they should live in a clearly separate source tree.

On the five surviving helper scripts, Claude's "default to remove" stance is directionally right, but synthesis should phrase it as an implementation test rather than a deletion mandate: delete each script unless a named workflow step invokes it, its inputs are explicit, and its output is deterministic enough for the skill body to trust. That keeps the plan from preserving decorative support files while still allowing an existing helper to survive if it removes real LLM judgement or command ambiguity.

Claude's extra fixture proposal is useful if it stays bounded. I would accept the `spawn-lane-mandate` transcript plus two or three synthetic fixtures only when they verify specific contracts introduced by this issue: clean FF happy path, reference-index drift ambiguity, and conflict/stop behavior. I would avoid turning the transcript into a broad replay harness or adding fixture families that belong to the sibling correctness issue.

I am more cautious about mandating a separate `verify-merge-skill-shape.ts` by name. The synthesis should require deterministic enforcement of line/byte budget, generated-runtime headers, one-pin-per-rule policy, and parity drift. It can be one checker or two depending on the implementation fit. The important contract is the invariant and its `framework:verify` wiring, not the script filename.

Finally, parity-first should mean "prove the installer can reproduce the current mirrors" before reshaping or deleting anything. After that proof point, the refactor can remove the dead scripts, bake the Tamdoma anchor, and rewrite the skill body once through the canonical source. That ordering gives the implementation a clean baseline and makes later diffs much easier to audit.

### Rebuttal Of Rebuttal

Claude's rebuttal is useful and mostly synthesis-ready. I accept its carry-forward points on deterministic line/byte budgets, a generated-runtime/header/one-pin verifier, and a pinned `spawn-lane-mandate` fixture path. Those tighten the plan without changing the merge outcome.

On the five surviving helper scripts, I accept Claude's scope fence. My earlier "if the existing merge helper scripts become primary execution paths" wording should not be read as an invitation to promote dead helpers into the merge workflow. The live skill bodies only list those helpers under support files, and the framework's verification posture favors deterministic gates over soft guidance (`.claude/docs/validation.md`). Synthesis should default-remove them unless implementation proves a kept script exactly preserves an already-prescribed command sequence, has explicit inputs, and does not change error semantics.

On the skill-shape verifier, Claude is right about the invariant. Because `.claude/global-skills/` would sit outside the framework-native `.claude/skills/` registry, the existing `skills:scan` lane does not automatically cover these global installed user-skills. The synthesis should require a global-skill verifier wired into `framework:verify`, but it should keep the filename flexible: one checker or multiple checkers is an implementation detail as long as line/byte budget, generated-runtime headers, one-pin-per-rule policy, and parity drift fail deterministically (`.claude/workflow/skill-shape-contract.md`, `.claude/docs/validation.md`).

On the transcript fixture, Claude's proposed canonical-source path is acceptable: `.claude/global-skills/merge-issue/kits/spawn-lane-mandate.transcript.md` or a same-tree equivalent. The replay contract should be a small deterministic mapping: every operator action from the 2026-05-25 merge run is either covered by a named recipe or by the prescribed happy/conflict sequence. That is stronger than merely saying D1-D8 "map" to friction points, and it avoids turning the transcript into an oversized replay harness.

On the acceptance budget, I agree the token budget should be dropped. The synthesis should use deterministic line/byte thresholds, with the current plan's `<= 200 lines or <= 14 KB` happy-path budget as the default unless implementation finds a tighter repo-fit threshold.

One small caution on D6: the stderr-filter recipe should be the default because it stays local to the merge-skill parsing/reporting behavior. A root `.gitattributes` line-ending policy may be the durable project-wide answer, but adding or changing it is a repo-level policy change outside this issue's narrow "no merge outcome change" posture unless the sibling remediation issue or an existing framework contract explicitly authorizes it.

Net: Claude's rebuttal improves the synthesis contract. I would adopt its scope fence, verifier invariant, fixture path/replay contract, and deterministic budget, while preserving Codex's placement choices and the local stderr-filter default for D6.

## Addendum Log

- 2026-05-25 - Codex independent planning position written from `planning/plan.md`, framework docs, live global skill files, support scripts, package verification wiring, and sibling `merge-audit-remediation` planning brief. `planning/claude.md` was not read.
- 2026-05-25 - Codex rebuttal addendum written against Claude's independent planning position only. Claude's rebuttal addendum was not read.
- 2026-05-25 - Codex rebuttal-of-rebuttal addendum written after explicit operator request, responding to Claude's rebuttal addendum.
