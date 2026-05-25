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

This rebuttal responds to `planning/codex.md`'s independent position only, not to any Codex rebuttal addendum.

Codex's position is substantively close to mine on the load-bearing mechanism choices, sharper than mine on two host-codebase-fit calls, and silent on three points I still want preserved in synthesis. I treat each below.

### Where Codex is right and I concede

1. **Canonical source location.** Codex correctly names that `merge-issue` and `tamdoma-merge-issue` are global installed user-skills, not framework-native skills. Putting their author-time source under `.claude/skills/` would put them inside the registry the skill-shape scanner walks; that scanner expects framework prefix conventions and shape-contract conformance per `.claude/docs/naming-convention.md` and `.claude/workflow/skill-shape-contract.md`. The canonical source root must live outside that scanner's path. Codex's proposed `.claude/global-skills/` is better than my `bin/skills-src/` candidate because it stays under `.claude/` (where the framework's other authored artifacts live) without inheriting the registry's prefix rules. Synthesis should adopt `.claude/global-skills/` as the canonical source root.

2. **Install-script location.** Codex correctly proposes `.claude/workflow/scripts/install-global-skills.ts` and `.claude/workflow/scripts/check-global-skill-parity.ts`. That reuses the existing verification-script neighborhood (`.claude/workflow/scripts/contracts-verify.ts` is the precedent) and avoids my proposed new root `bin/` convention. Per the Standard Review Sequence's host-codebase-fit rule, reusing the existing primitive beats introducing a parallel placement location (`.claude/workflow/scripts/contracts-verify.ts`, `.claude/docs/validation.md`). Synthesis should drop my `bin/` suggestion in favor of the existing workflow-script lane.

3. **D5 deferral to the remediation issue.** Codex correctly flags that D5 (two-commit cleanup) should name the pattern but not change cleanup semantics unless `P-synth-merge-audit-remediation` explicitly locks the change. My position implicitly assumed D5 was within scope; Codex is right that the cleanup-commit ordering is correctness-adjacent and the remediation issue should resolve it. Synthesis should record D5 as: name the recipe in the recipe-tail section, but defer the semantic specifics to the remediation issue and rebase here.

### Where Codex and I agree (recording for synthesis)

- Shared anchor must be install-time-baked, not runtime-included. Codex and I converge on the same reading of the SKILL.md loading surface (`.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`).
- Copy + checksum, not symlinks. Codex and I converge for the same Windows-NTFS reasons.
- Determinism boundary: scripts emit facts plus a narrow verdict bucket; LLM judgement bounded to script-named ambiguous rows. Codex's "expose ambiguous rows rather than burying them behind a false 'clean' verdict" and my "scriptable_verdict ∈ {inline-repair-eligible, route-back-required, ambiguous}" are the same contract.
- D6 (Windows CRLF) recipe must not set `core.safecrlf=false`. Codex frames it as stderr-filter; I add `.gitattributes` as the cleaner durable form. Synthesis can pick either, but the `core.safecrlf=false` recipe is dead either way.
- Coordination ordering: `merge-audit-remediation` lands first. Both consultants agree; synthesis should record this as locked.
- Remove `clean-temp-done.ts` and `rename-temp-done.ts`. Both consultants agree.
- Variant frontmatter and runtime self-containment. Both consultants agree the overlay is short at author time and complete at runtime.

### Where I push back on Codex

1. **"If the existing merge helper scripts become primary execution paths, update them to accept explicit paths/refs safely and emit deterministic JSON."** This is a scope-expansion door. The brief's constraint set says "no functional change to the happy-path merge outcome" and "no new skill capabilities." Promoting `auto-commit-if-dirty.ts`, `merge-branch.ts`, `delete-branch.ts`, `list-stale-worktrees.ts`, or `resolve-worktree.ts` from "advertised but not invoked" to "primary execution path" changes the skill body's behavior on every merge run, not just its prose. The skill body currently uses inline `git`; making the scripts primary execution paths means new IO surfaces, new error semantics, and new test coverage requirements — all out of scope. My "default to remove, force-justify keep" framing keeps the issue narrow. If a workstream argues "keep" for one of the five surviving scripts, it must show that the current skill body already invokes the script (it does not, per the body inspection), or that wiring it in is required by an unresolved defect from A–H (it is not — these are F-category cross-reference defects, not behavior defects). Synthesis should pin the scope: dead-or-wired-as-already-prescribed for the 5 surviving scripts, not dead-or-promoted.

2. **Codex's recommendation omits a skill-shape verifier.** My position adds `scripts/verify-merge-skill-shape.ts` (or equivalent) to `framework:verify` — a deterministic check that the line-budget acceptance criterion (#1) and the one-pin-per-rule acceptance criteria (#9) do not regress after future edits. Codex's checklist enumerates parity-check and the two audit scripts but does not name a body-shape verifier. Without one, acceptance criteria #1 and #9 are aspirational; the next operator-edit can silently regress them. Synthesis should keep the skill-shape verifier as a Workstream A deliverable.

3. **Codex's recommendation omits the `spawn-lane-mandate` (2026-05-25) transcript fixture.** Acceptance criterion #11 in `plan.md` requires the transcript be captured "as a durable fixture and every tool call the operator made in that session is either pre-named in a recipe or is the skill's prescribed sequence." That fixture has to live somewhere replay-able and be readable by a regression checker. Codex's checklist item 11 captures the intent but does not pin a path or replay mechanism. Synthesis should pin a path (e.g., `.claude/global-skills/merge-issue/kits/spawn-lane-mandate.transcript.md`) and the replay contract (manual or scripted match of every operator tool call to a named recipe).

4. **Codex's position does not address the token-vs-line/byte budget for acceptance criterion #1.** The seed's "≤ 3,000 tokens for happy-path body" is tokenizer-dependent (different Claude vs Codex tokenization, different over time). My position recommends ≤ 200 lines or ≤ 14 KB; Codex's position is silent. Without a deterministic measure, the parity gate cannot enforce the budget. Synthesis should adopt the line/byte budget.

5. **Codex's checklist item 11 says "Capture the `spawn-lane-mandate` transcript as a regression fixture and map D1-D8 recipes to its friction points."** I would sharpen the second clause: the mapping is not "D1-D8 recipes map to friction points" — it's "every friction point the operator hit in the spawn-lane-mandate session is either pre-named in a recipe OR is the skill's prescribed sequence." The latter is the acceptance criterion's actual contract. The first framing can permit gaps where a friction point has no recipe and no prescribed sequence covers it. Synthesis should use the acceptance criterion's wording.

### Synthesis-targeted summary

The two consultant positions converge on six of the seven Decision Framing forks (canonical-install scheme, shared-anchor mechanism, determinism boundary, pass ordering implication via remediation-first, D6 correction, coordination order with `merge-audit-remediation`). The remaining fork (acceptance criterion measure — line/byte vs token budget) is silent on Codex's side and should default to my line/byte budget unless Codex's rebuttal addendum argues otherwise. Three points that Codex's position omits (skill-shape verifier, transcript-fixture path-and-replay-contract, scope-fence on the 5 surviving scripts) should be carried into synthesis from my position. Three points where Codex is sharper than me (canonical source root in `.claude/global-skills/`, install-script lane in `.claude/workflow/scripts/`, D5 deferral to remediation) should be adopted from Codex's position. Net: synthesis has no unresolved fork that requires user choice; it has a clean merge of both positions plus three carry-forward items.

### Rebuttal of Codex's Rebuttal Addendum

This subsection responds to `planning/codex.md`'s `## Rebuttal Addendum` only. The operator explicitly invoked a rebuttal-of-rebuttal deeper-debate round (Standard Review Sequence escape clause). I read Codex's rebuttal addendum for this pass.

The headline finding: this deeper-debate round surfaces no new disagreements. Codex's rebuttal converges with mine on every load-bearing fork, sharpens four of my framings in useful ways, and contains nothing I want to push back on substantively. I accept the four sharpenings below and record that the synthesis pass has no remaining user-choice fork.

**1. Canonical placement: double-blind convergence.** Codex's rebuttal narrows my "`bin/skills-src/`" example to `.claude/global-skills/` + `.claude/workflow/scripts/install-global-skills.ts` + `.claude/workflow/scripts/check-global-skill-parity.ts`. I had already conceded this in my rebuttal of Codex's independent position, written without reading Codex's rebuttal. Both sides landed on the same answer independently, which is strong evidence the answer is right. Synthesis should lock this without further deliberation.

**2. Surviving-scripts test: accept Codex's sharper framing.** My rebuttal said "default to remove, force-justify keep." Codex's rebuttal sharpens this to a three-condition test: delete each surviving helper script unless (a) a named workflow step invokes it, (b) its inputs are explicit, and (c) its output is deterministic enough for the skill body to trust. The three-condition test is strictly better than my "default to remove" framing because it lets an existing helper survive on its own merits (removes real LLM judgement or command ambiguity) rather than requiring it to be deleted-by-default. The risk I flagged — "promoting helpers to primary execution paths" as a scope-expansion door — is closed by condition (c): if a helper's output isn't deterministic enough, the body cannot trust it and the helper goes. The condition does not authorize wholesale rewriting of helpers; it authorizes keeping them when they already meet the bar. Synthesis should adopt Codex's three-condition test verbatim and drop my "default to remove" wording.

**3. Bounded fixture categorization: accept Codex's narrowing.** My rebuttal proposed "2–3 additional synthetic fixtures beyond the spawn-lane-mandate transcript (clean FF, FF with reference-index drift, merge-commit with conflict)." Codex's rebuttal accepts the count and bounds the categories to "clean FF happy path, reference-index drift ambiguity, and conflict/stop behavior" — substantively the same three with a more precise label for the second (drift ambiguity, not just any drift). Codex also adds a guardrail: "avoid turning the transcript into a broad replay harness or adding fixture families that belong to the sibling correctness issue." That guardrail is correct — broad-replay-harness scope creep belongs in a separate issue, and conflict/stop fixtures that probe the remediation issue's correctness contract should not be redrawn here. Synthesis should adopt Codex's three-category framing and the broad-replay-harness exclusion.

**4. Skill-shape verifier: contract, not filename.** My rebuttal mandated `scripts/verify-merge-skill-shape.ts` by name. Codex's rebuttal correctly redirects: the synthesis should require deterministic enforcement of (line/byte budget, generated-runtime headers, one-pin-per-rule policy, parity drift), wired into `framework:verify`. Whether that's one checker or two is an implementation decision, not a planning decision. I conceded the wrong abstraction level — Codex is right that the contract is the invariant set and the `framework:verify` gate, not a specific filename. Synthesis should pin the invariants and the gate, and leave checker-script granularity to the implementation phase.

**5. Parity-first sharpening: accept the byte-for-byte reproduction gate.** Codex's rebuttal adds a sharper definition of "parity-first": before any reshaping or deletion, the installer must prove it can materialize the current runtime mirrors byte-for-byte. This is a clean, testable gate that I did not name explicitly. It makes the Workstream A → Workstream B/C/D ordering robust: the first installer run is a no-op reproduction (modulo approved canonical-source metadata headers), and only after that proof point do the reshape and delete passes land. Synthesis should adopt this as an acceptance criterion on Workstream A.

**6. Convergence on the other key points.** Codex's rebuttal explicitly confirms agreement on install-time anchor baking, copy + checksum over symlinks, bounded LLM judgement, D6 correction away from `core.safecrlf=false`, and remediation-first coordination. Both sides agree the `.claude/skills/` scanner conflict rules out placing canonical sources there. Both sides agree the dead temp/DONE scripts come out. Both sides agree on the line/byte budget over token budget (Codex's rebuttal implicitly endorses by referencing "line/byte budget" as one of the invariants the verifier must enforce). Synthesis can lock all of these.

**7. Status assessment.** Both planning consultant files now contain substantive independent positions plus substantive rebuttal addendums. With this rebuttal-of-rebuttal, both sides have also taken one explicit pass at the peer's rebuttal — beyond what the Substantive Consultant File Rule requires for `P-synth` advancement, but the operator-authorized deeper-debate round did not surface any unresolved fork. Synthesis should proceed without escalating to the user.

## Addendum Log

- 2026-05-25 — Initial independent planning position written by Claude. Position based on the imported seed report, the four runtime SKILL.md files, static inspection of the four `scripts/` folders, the framework's reference index, and the framework-overview / skill-shape-contract / validation docs.
- 2026-05-25 — Rebuttal addendum written by Claude against `planning/codex.md`'s independent position only. Concedes canonical-source-location and install-script-location to Codex; pushes back on Codex's open door for promoting surviving helper scripts to primary execution paths; calls out three omissions from Codex's position (skill-shape verifier, transcript-fixture replay contract, line/byte vs token budget). Codex's rebuttal addendum was not read.
- 2026-05-25 — Rebuttal-of-rebuttal subsection added by Claude against `planning/codex.md`'s `## Rebuttal Addendum`. Operator explicitly invoked the deeper-debate escape clause from the Standard Review Sequence. Accepts four Codex sharpenings (surviving-scripts three-condition test, bounded fixture categorization, "contract not filename" for skill-shape verifier, byte-for-byte reproduction gate for parity-first). Records that no unresolved fork remains for synthesis.
