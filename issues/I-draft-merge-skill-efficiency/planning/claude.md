# Position

This is Claude's initial independent planning position. Codex's `codex.md` has not been read for this pass.

The seed is largely correct in its defect inventory. Static facts replicate live: base 272 lines, Tamdoma 309 lines, `.claude` and `.codex` byte-identical, 7 scripts including the 2 forbidden ones, `kits/quickref.md` present and unused. The directional fix — single canonical author-time source, install-script-materialized runtime mirrors, shared anchor block, scripted audits with a bounded LLM-judgement tail, fast-path-first reshape, dead scripts removed — is sound.

Where I push back on the seed: three of its mechanism choices and one of its recipe specifics will not hold up under implementation pressure. Those are the four real forks the synthesis needs to resolve.

1. **The shared anchor cannot be a runtime include — it must be baked at install time.** The seed's Pass 3 acceptance criterion #2 says the Tamdoma variant becomes "a thin overlay: frontmatter + one-line preamble referencing the shared anchor file." That assumes the SKILL.md loading surface can dereference includes. It cannot. The LLM gets the literal file content. Either bake the shared block in at install time (DRY at author-time only; runtime stays self-contained at the cost of slightly larger materialized files) or instruct the LLM to read the shared file explicitly at the start of every invocation (deeper DRY at the cost of a guaranteed extra read per run). I prefer the bake-at-install path: keeps the runtime self-contained, keeps the DRY win where it matters (single edit lane for the author), and survives offline or restricted-FS situations where extra reads might fail. The runtime byte-count doesn't matter for DRY purposes — what matters is that the operator edits exactly one file when fixing the anchor methodology.

2. **The canonical-install scheme should be copy + checksum, not symlink.** The seed offers both ("symlink, build step, or per-runtime header on a shared body"). Symlinks on NTFS are not free: they require Windows Developer Mode or admin elevation, and Git's interaction with NTFS symlinks across worktrees is fragile (the framework already runs in worktrees per `## Active Worktree Rule`). A `bin/install-skills.{ps1,sh}` (or a single `.ts` Bun runner since the framework already uses Bun for `.ts` scripts per CLAUDE.md) that copies canonical → both runtimes and stores sha256 manifests is portable, reviewable, and survives the framework's actual host environments. A parity checker (`bin/check-skill-parity`) runs in CI and on `framework:verify` and exits non-zero on drift. The one-step "re-run install after editing" cost is acceptable because the alternative is silent NTFS-symlink failures the operator only discovers in the next merge run.

3. **The determinism boundary is narrower than the seed implies.** The seed flags C1 (pre-merge audit) and C2 (post-merge classifier) as scriptable because the input data is deterministic. The input data IS deterministic — `git diff --name-status` output is mechanical. But the eligibility verdicts those scripts must return are not all mechanical. C1's `ANY of route-back` list includes "the Purpose column needs new prose describing the changed file's framework intent" — that is a prose-judgement call the script cannot make. C2's "Trigger documentation review when" list includes categories like "framework-intent decisions" — again prose judgement. The right contract: the script outputs a structured drift table per row (`{change_kind, path, sibling_precedent_row, scriptable_verdict}`) where `scriptable_verdict ∈ {inline-repair-eligible, route-back-required, ambiguous}`. The LLM judgement step then operates only on `ambiguous` rows, with a narrowed prompt. Net: ~80% of rows decided deterministically by the script; ~20% (the genuinely prose-judgement ones) bounded for LLM. The seed's framing — "no more LLM-evaluated eligibility prose" — overstates what's achievable; the realistic win is "the LLM-judgement surface shrinks to the rows the script flagged as ambiguous, with the prose for those rows narrowed to one paragraph."

4. **D6 (Windows CRLF) is misdiagnosed and the proposed fix is unsafe.** The seed proposes "set `core.safecrlf=false` for the duration." `core.safecrlf` controls whether Git refuses commits that would round-trip line endings inconsistently — turning it off does not silence the noise (that's `core.autocrlf`) and on a mixed-platform repo can let actual round-trip-broken commits land. The real fix is one of: (a) set `* text=auto eol=lf` once in `.gitattributes` at the repo root and ignore future CRLF warnings (one-time fix, cross-platform), or (b) filter `LF will be replaced by CRLF` from stderr when reading `git` output in skill clauses that pipe stderr+stdout together. The recipe text should be corrected during implementation, not blindly carried forward from the seed.

# Recommended Direction

I recommend a **four-workstream implementation** with a **parity-first ordering** and one significant deviation from the seed's pass layout.

**Ordering recommendation: parity install first, then internal reshape.**
- Workstream A (Pick canonical, write install/parity script, set up `framework:verify` wiring) lands FIRST. Reason: every subsequent edit in Workstreams B, C, D needs to be applied exactly once (to the canonical) and verified to mirror correctly. If we leave Workstream A for last (the seed's Pass 4 ordering), we either edit four files manually for every subsequent change or we have to remember which is canonical without enforcement.
- Workstream B (Tamdoma overlay shared-anchor extraction, install-time bake) lands SECOND. Reason: once canonical exists, the variant's shared-block author-time extraction is a mechanical move that benefits from the install pipeline already being in place.
- Workstream C (Base SKILL.md internal DRY + readability reshape) lands THIRD. Reason: this is the largest text-editing pass and benefits from already-working parity verification.
- Workstream D (Determinism scripts + D1–D8 recipes) lands FOURTH. Reason: this introduces new behavior (script invocation in the body), which is the highest-risk surface; it goes last so the rest is stable when it lands.

**Coordination with `merge-audit-remediation`: that issue lands FIRST.**
- The remediation issue is already at `P-synth`, ahead of this one. It addresses correctness contradictions, which are load-bearing. Landing this efficiency refactor on top of a still-broken correctness contract risks codifying the bug into the new structure.
- After remediation lands, this issue rebases its Workstream C onto the new base. Workstreams A, B, D are largely orthogonal to remediation's surface.
- If the operator overrides and lands this issue first, a hard requirement: every change in Workstream C is reviewed against the remediation synthesis brief before merge to catch overlap.

**Material deviations from the seed:**
- Shared anchor is install-time-baked, not runtime-included (point 1 above).
- Canonical install is copy + checksum, not symlink (point 2 above).
- Determinism contract is "script + bounded LLM judgement on ambiguous rows", not "scripted, end of story" (point 3 above).
- D6 recipe is `.gitattributes` or stderr-filter, not `core.safecrlf=false` (point 4 above).
- Acceptance criterion #1 uses a line/byte budget, not a token budget. Token counts are tokenizer-dependent (different between Claude/Codex); lines and bytes are deterministic. Proposed budget: happy-path body ≤ 200 lines or ≤ 14 KB.

**Material additions to the seed:**
- Capture the `spawn-lane-mandate` (2026-05-25) transcript as a durable test fixture in `kits/spawn-lane-mandate.transcript.md`. Acceptance criterion #11 requires "replay against the new skill text"; the transcript must actually live somewhere replay-able.
- Wire the new scripts into `framework:verify` per the existing convention in `.claude/workflow/scripts/contracts-verify.ts` and the test surface listed in `.claude/docs/validation.md`. A new skill-text-quality script (`scripts/verify-merge-skill-shape.ts`) checks the line-budget and one-pin-per-rule invariants and exits non-zero on regression.
- For the 5 surviving scripts (`auto-commit-if-dirty.ts`, `merge-branch.ts`, `delete-branch.ts`, `list-stale-worktrees.ts`, `resolve-worktree.ts`): default to "remove" and force-justify "keep" per-script. The skill body currently uses inline `git`, and the scripts are dead weight. If a workstream argues "keep" for one of them, that workstream owns wiring it into a workflow clause with a tested invocation.

# Risks

1. **Runtime-include assumption rotting silently.** If implementation does not catch the seed's runtime-include assumption (Pass 3 acceptance #2), the operator ships a Tamdoma overlay that references a file the runtime cannot read, and the framework-anchor methodology silently degrades on every invocation. *Mitigation:* implementation plan must explicitly choose "install-time bake" and the parity checker must verify the materialized runtime file contains the baked anchor block.

2. **Symlinks chosen for portability optimism.** If a contributor chooses symlinks for "easier than re-running install", Windows operators in non-developer-mode silently see drifted mirrors. *Mitigation:* parity checker exits non-zero on drift; the install script's documentation states copy-not-symlink explicitly and explains why.

3. **Determinism boundary set too aggressively.** If C1 or C2 are written to return a single boolean verdict per merge instead of a row-by-row table with explicit ambiguity flags, the LLM-judgement step becomes "trust the script and apply the verdict", which then either pushes the LLM toward a false verdict on ambiguous rows or forces the LLM to second-guess the script's whole verdict. *Mitigation:* the script's output schema must include per-row ambiguity flags; the skill body's clause must explicitly invoke LLM judgement only on flagged rows.

4. **`core.safecrlf=false` shipped from the seed.** If the seed's D6 recipe is carried verbatim, Windows operators' Git history can absorb round-trip-broken line endings. *Mitigation:* D6 recipe is rewritten during workstream D and the implementation plan reviewer flags it explicitly.

5. **Coordination drift with `merge-audit-remediation`.** If both issues are implemented in parallel without coordination, the same SKILL.md surfaces are rewritten by both, leading to merge conflicts or — worse — silent regressions where one issue's fix is overwritten by the other. *Mitigation:* explicit landing-order recorded in the synthesis brief; the second-landing issue rebases on the first.

6. **Acceptance criterion fuzziness.** Token-budget acceptance is unverifiable across tokenizers. Line/byte budget is deterministic. *Mitigation:* synthesis brief locks the deterministic budget.

7. **The `spawn-lane-mandate` transcript becomes the contract's only fixture.** If the transcript is the only regression coverage, the skill optimizes for that one merge. *Mitigation:* the implementation plan adds 2–3 additional synthetic fixtures (clean FF, FF with reference-index drift, merge-commit with conflict) to broaden coverage.

8. **The `framework:verify` lane becomes overloaded.** Adding three new scripts (parity check, audit, classifier) plus a skill-shape verifier expands the gate surface; verify-time grows. *Mitigation:* keep the new scripts fast (no live git operations against the live tree beyond `git diff` on the named commit range) and budget verify-time at <2s for the merge-skill set.

9. **Operator confusion about which file is canonical.** With four runtime SKILL.md files in addition to a canonical author-time source, an operator who edits the runtime file directly silently bypasses the parity guard until the next verify. *Mitigation:* runtime SKILL.md files carry a top-of-file generated-by header (e.g., `<!-- generated from bin/skills-src/merge-issue.md; do not edit directly -->`) that the install script writes; the parity check verifies that header is present.

10. **Dead-code removal lands in user-installed trees.** Removing `clean-temp-done.ts` and `rename-temp-done.ts` from `~/.claude/skills/` and `~/.codex/skills/` is an action against the user's filesystem outside the worktree. *Mitigation:* the install script's first run removes them as part of materialization (it's writing the whole tree from canonical); the synthesis brief explicitly authorizes this. The operator is the same person — there's no third-party state.

# Simpler Alternative

**Land only Workstream A (parity install) + Workstream E.1/E.2 (dead-script removal) + Workstream C.1–C.4 (the four highest-yield internal DRY collapses).** Defer Workstreams B, D, and all of D1–D8 to a follow-up issue.

Why this is worth considering:
- The DRY-across-runtimes win is the single largest defect by line count (~580 lines duplicated across `.claude` and `.codex`). Workstream A captures that 100%.
- Dead-script removal is a 5-line resolution that eliminates a documented contradiction (B1 / Doc/Code Tension #3 in `plan.md`).
- The four high-yield collapses (push policy single-pin, broadcast policy single-pin, "do not prompt" single-pin, `## Preserved Legacy Operations` collapse) account for ~50 lines of redundancy with near-zero implementation risk.
- Workstreams B, D add new abstractions (shared-anchor extraction, deterministic scripts, 8 new recipes) whose implementation risk is materially higher than A+E+partial-C.

What you give up:
- The Tamdoma overlay stays ~85% duplicated until the follow-up issue lands. Author-time DRY is partial.
- The pre-merge audit stays LLM-evaluated; the operator runs through the eligibility prose every merge.
- The 8 named edge-case recipes don't ship; the operator continues to invent recipes per run for D1–D8.

When this alternative wins:
- If the operator wants the most token-savings-per-implementation-hour, the `.claude`/`.codex` parity fix is the disproportionate win.
- If `merge-audit-remediation` is being prepared for landing concurrently and a coordination window matters, the smaller scope finishes faster.
- If the implementation engineer has lower confidence in writing the deterministic audit scripts cleanly on first attempt, deferring D-workstream reduces blast radius.

When the full plan wins:
- If the goal is a one-and-done refactor where the next operator who reads the skill text experiences the full reshape, the full plan is correct. Splitting risks the follow-up issue never landing.

I recommend the **full plan** as primary, with the simpler alternative explicitly named as fallback if synthesis surfaces an unresolved fork that blocks Workstream B or D.

# Checklist

This is the consultant-side checklist; the brief's `## Detailed Checklist` is the canonical execution contract.

- [ ] Synthesis confirms parity-first ordering (Workstream A first) or overrides to DRY-first (the seed's ordering).
- [ ] Synthesis confirms copy + checksum, not symlinks, as the canonical install mechanism. If overridden to symlinks, the implementation plan must include the Windows-Developer-Mode prerequisite check.
- [ ] Synthesis confirms install-time bake (not runtime include) for the Tamdoma shared anchor.
- [ ] Synthesis confirms the determinism contract: scripts emit row-level verdicts with explicit ambiguity flags; LLM judgement is bounded to flagged rows.
- [ ] Synthesis confirms D6 recipe correction (.gitattributes or stderr-filter, not `core.safecrlf=false`).
- [ ] Synthesis confirms acceptance criterion #1 uses line/byte budget, not token budget.
- [ ] Synthesis confirms landing order against `merge-audit-remediation`. Recommended: remediation first.
- [ ] Synthesis names the canonical author-time source location (e.g., `bin/skills-src/` vs `.claude/skills/` repo path vs a new `skills-canonical/` root).
- [ ] Synthesis decides per-script for the 5 surviving `scripts/*.ts` files: keep with named invocation site or remove.
- [ ] Synthesis decides for `kits/quickref.md`: invoke or remove.
- [ ] Synthesis records the `spawn-lane-mandate` transcript-capture commitment as a `## Detailed Checklist` item, not just an acceptance criterion.
- [ ] Synthesis adds at least 2 additional synthetic fixtures beyond the spawn-lane-mandate transcript (clean FF; merge-commit with conflict).

## Rebuttal Addendum

Pending. Codex's independent position must be written first; this section will respond to that position once it exists.

## Addendum Log

- 2026-05-25 — Initial independent planning position written by Claude. Position based on the imported seed report, the four runtime SKILL.md files, static inspection of the four `scripts/` folders, the framework's reference index, and the framework-overview / skill-shape-contract / validation docs.
