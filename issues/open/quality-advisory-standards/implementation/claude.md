# Position

The synthesized planning brief is already execution-grade; the implementation question is not *what* to change but *in what order, with what safety mechanics, and with what proof*. My position adds four implementation-level determinations grounded in a fresh read of all target surfaces this pass.

**1. The targets live outside any version control, so every byte-freeze and additive-only acceptance check needs a pre-edit snapshot.** Neither `C:/Users/ijura/.claude` nor `C:/Users/ijura/.codex` is a git worktree (verified this pass: `git rev-parse --is-inside-work-tree` fails in both). Workstream D's contract-granular freezes (`## Review Contract`, `## Review Standard`, transition/finalization text byte-identical; `## Review Addendum Format` and `## Output Standard` additive-only) are unverifiable after the fact without a baseline. Execution must therefore begin by snapshotting all four SKILL.md files into scratch and recording their hashes before any edit lands `C:/Users/ijura/.claude/skills/check-issue/SKILL.md`.

**2. Mechanical role-swap regeneration of the Codex mirrors is unsafe; mirrors must be edited by symmetric hand-applied edits and proven by normalized diff.** The pairs are role-swap identical today (verified this pass by normalized Claude/Codex→XX diff: both pairs clean), but the identity is *not* a blanket token swap: check-issue's fenced two-reviewer template carries both `### Review - Claude` and `### Review - Codex` subsections in the same fixed order in both mirrors `C:/Users/ijura/.claude/skills/check-issue/SKILL.md` (`## Review Addendum Format`). A blanket `Claude↔Codex` substitution would reverse the template's subsection order and corrupt the Codex copy. Apply each edit twice by hand, then prove parity with the same normalized-XX diff used as the baseline check.

**3. Insertion anchors are stable named headings, all confirmed live this pass:**
- check-issue: `## Advisory Quality Pass` inserts between `## Review Standard` (ends at the fresh-read-before-write rule) and `## Review Addendum Format`; the advisory example block inserts after each of the two `#### Fix Checklist` stanzas inside the fenced template; the summary-table rule extends the `Default output shape` list in `## Output Standard`; the Next-step exception lands inside the existing `Write Next step for the user` rule list, beside the "do not add general suggestions" bullet it excepts `C:/Users/ijura/.claude/skills/check-issue/SKILL.md` (`## Output Standard`).
- implement-issue: the delegation bullet appends to Execution Workflow step 7's three-item list (steps 8–11 untouched, confirmed no renumbering needed); `## Quality Self-Check` inserts between `## Execution Workflow` and `## Mandatory QA Reviewer Pass`; the proportional evidence-validation rule extends the QA pass's step-3 "Ask it to check" list `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md` (`## Execution Workflow`, `## Mandatory QA Reviewer Pass`).

**4. This issue's repo diff is essentially empty, and that is expected.** All eight target files live in the global skill homes, outside the repo and outside `grounding.indexed_scopes` (`issues/config.yaml` confirms scopes are `.claude/docs|skills|workflow|hooks|schemas|shared|workspaces` under the *repo* root) — so no `reference-index.md` rows, and the worktree finalize command will find little or nothing to commit beyond issue-artifact updates. The durable in-repo evidence is therefore the implementation `plan.md` itself: hashes, diff results, and the verification transcript must be recorded there or the check phase has nothing to audit.

# Recommended Direction

Execute in five strictly ordered steps; each step gates the next on a mechanical check.

1. **Snapshot baseline.** Copy all four SKILL.md files to scratch; record md5/sha256 hashes and the normalized-pair-diff results in the implementation `plan.md` Addendum Log. No edit before this completes.
2. **Author the sidecar once, then fan out.** Write `advisory-quality-standards.md` as a single payload in scratch per Workstream A (section order, 11-dimension Tier-1 table, five Tier-2 bands, exact measurement rules, severity-independent evidence rules, `AQ-` ID persistence, three-state distinction, prose-only report format, misuse caveats). Self-review it against Workstream A's checklist and against the Part II markdown band it itself prescribes (heading discipline, no cross-file duplication, examples agree with instructions) `D:/Code/Tamdoma/tamdoma-framework/.claude/docs/quality-standards.md` (`# Part II — Agent Markdown`). Copy into the four skill folders; gate on a 4-way hash match.
3. **Edit check-issue, Claude copy first, then the Codex mirror by the same hand-applied symmetric edit.** Three edit sites per copy: the new `## Advisory Quality Pass` section (full content per Workstream B, including the fixed lead sentence and review-phase promotion sentence); the additive advisory block after each `#### Fix Checklist` in the fenced template; the `## Output Standard` extension (summary-table rule in the default output shape, single Next-step exception with the fixed example sentence). Gate on: normalized pair diff clean, frozen sections byte-identical to the step-1 snapshot, additive sections contain every snapshot line.
4. **Edit implement-issue the same way.** Three edit sites per copy: step-7 delegation bullet; `## Quality Self-Check` section (scope rule, recording rule, report fields, honest outcomes, no-auto-fix, implementation-route promotion); QA-pass proportional evidence-validation extension. Same gates, plus transition/finalization text (steps 10–11, `## Issue Root State`) byte-identical.
5. **Run the full Workstream D verification suite and persist evidence.** Checkbox-syntax grep over all new advisory text (require zero `- [ ]` outside the pre-existing template Fix Checklists); lockstep-clause grep across all four SKILL.md; 4-way sidecar hash; both normalized pair diffs; section-extraction diffs against snapshots; confirm zero unexpected repo-side changes. Write the evidence summary into `implementation/plan.md` before finalize/transition.

Sidecar size target: lean measurement contract, roughly 250–350 lines — it is a progressive-disclosure detail file, but the same Part II economy rules it prescribes should visibly hold in it.

# Risks

- **Freeze verification has no fallback if step 1 is skipped** — with no VCS on the global homes, a missed snapshot makes the byte-freeze acceptance criteria unprovable and the check phase would have to take parity on faith. Mitigation: snapshot is step 1 and gates all edits.
- **Blanket role-swap corruption** — an "efficient" sed-style mirror regeneration reverses the invariant two-reviewer template. Mitigation: hand-applied symmetric edits, normalized-diff proof (Position §2).
- **Nested-fence corruption in the template edit** — the advisory example block inserts *inside* an existing ```markdown fence; a fenced sub-example there would terminate the outer fence early. The advisory block inside the template must be plain prose lines (heading + lead sentence + one example bullet), never its own fenced block. The separate small fenced example belongs only in the new `## Advisory Quality Pass` section body.
- **Output Standard interaction with footer ordering** — the summary table must be specified as part of the response body above the `Grounding:` footer block, not appended after it, or the fixed footer contract breaks. The extension wording must pin this explicitly.
- **Sidecar drift after this issue** — four unversioned copies with no mechanical guard beyond review discipline. The written lockstep clause is the durable mitigation the plan already carries; nothing stronger is in scope (operator locked the four-copy layout).
- **Threshold-precision transcription errors** — Workstream A quotes ~15 exact published values; a silent transposition (e.g. 15 vs 10, 170 KB vs 100 KB) would ship a wrong contract that the calibration run may not touch. Mitigation: a dedicated self-review pass comparing every sidecar threshold against the seed's source list before fan-out.

# Simpler Alternative

Skip the scratch snapshot and rely on careful additive editing plus the final normalized pair diff. Rejected: pair parity proves the two mirrors match *each other*, not that frozen sections match *pre-change* — a symmetric accidental edit to `## Review Contract` in both copies would pass every pairwise check and still violate the acceptance criteria. The snapshot is cheap and is the only baseline available given no VCS (Position §1).

A second simplification — generating Codex mirrors mechanically — is rejected in Position §2.

# Checklist

- [ ] Snapshot all four SKILL.md files to scratch; record hashes + normalized pair-diff baseline in `implementation/plan.md`.
- [ ] Author sidecar payload in scratch per Workstream A; self-review thresholds against the seed source list; self-review against Part II markdown band.
- [ ] Copy sidecar ×4; verify 4-way hash identity.
- [ ] check-issue Claude copy: insert `## Advisory Quality Pass`; additive template blocks after both `#### Fix Checklist` stanzas (plain prose, no nested fence); `## Output Standard` table rule + Next-step exception.
- [ ] check-issue Codex copy: same symmetric hand edit; normalized pair diff clean.
- [ ] implement-issue Claude copy: step-7 delegation bullet; `## Quality Self-Check` section before `## Mandatory QA Reviewer Pass`; QA-pass evidence-validation extension.
- [ ] implement-issue Codex copy: same symmetric hand edit; normalized pair diff clean.
- [ ] Frozen-section extraction diffs vs snapshots: `## Review Contract`, `## Review Standard`, implement-issue transition/finalization, `D-merge` gating text — byte-identical.
- [ ] Additive-section checks vs snapshots: `## Review Addendum Format`, check-issue `## Output Standard` — every snapshot line still present.
- [ ] Grep all new advisory definitions/examples for `- [ ]`; require zero matches outside pre-existing template Fix Checklists.
- [ ] Grep lockstep clause beside all four sidecar references.
- [ ] Confirm no `reference-index.md` rows added; confirm repo diff carries only issue artifacts.
- [ ] Persist the full verification evidence in `implementation/plan.md`; Addendum Log entry.

## Rebuttal Addendum

Codex's independent position and mine describe the same execution: snapshot the unversioned targets first, author the sidecar once and fan out on hash identity, patch each skill pair at the three approved anchors, verify contracts against the pre-edit baseline, and persist the evidence in `implementation/plan.md` because the worktree diff cannot represent external-file changes. There is no architectural fork. Four points of substance remain.

**1. Concede and adopt: line-ending and encoding preservation (Codex risk 7).** I missed this. On Windows, an editor or tool that rewrites CRLF/LF or strips a BOM would make every byte-freeze comparison fail spuriously — or worse, pass while masking a real change if both sides get normalized. Codex's mitigation is right and should be pinned in the execution plan: preserve each existing SKILL.md's encoding and line endings, and generate all four sidecars from one byte payload so the 4-way hash is meaningful.

**2. Concede and adopt: post-write existence verification and sidecar-reference resolution (Codex risk 1, checklist).** My plan verified content parity but never explicitly verified that all eight absolute paths exist and resolve after writing, or that each SKILL.md's sidecar reference resolves to its own folder-local file. Cheap checks, real failure mode (a write landing in the wrong home), adopt both.

**3. Sharpen, don't replace: Codex's "role-aware" mirror parity needs a concrete mechanism, and neither of our single checks is complete alone.** Codex correctly states the invariant — role swaps apply outside fenced examples, the two-reviewer template stays fixed — but "role-aware comparison" is not yet an executable check. My normalized Claude/Codex→XX diff is mechanical and catches structural drift including a reversed template order, but it is blind to a wrong role assignment (a Codex-home line reading `Claude` where it should read `Codex` normalizes away). The merged check is both: (a) the normalized-XX pair diff for structure, plus (b) a targeted per-home grep of the known role-carrying lines (e.g. check-issue's "record the checking agent and addendum author explicitly as" line) asserting the correct identity in each home `C:/Users/ijura/.claude/skills/check-issue/SKILL.md` (`## Review Standard`). This also settles *how* mirrors are edited: hand-applied symmetric edits, never a blanket token swap — which Codex's risk 6 agrees with.

**4. Hold: two hazards my position carries that Codex's omits and the synthesis should keep.** First, the nested-fence hazard: the advisory example added inside `## Review Addendum Format`'s existing ```markdown fence must be plain prose lines; a fenced sub-example there terminates the outer fence early and corrupts the normative template `C:/Users/ijura/.claude/skills/check-issue/SKILL.md` (`## Review Addendum Format`). Second, the footer-ordering pin: the new advisory summary table must be specified as response-body content above the `Grounding:` footer block, or the fixed footer contract in `## Output Standard` breaks `C:/Users/ijura/.claude/skills/check-issue/SKILL.md` (`## Output Standard`). Both are one-sentence constraints in the execution plan; neither changes Codex's structure. I would also keep my threshold-transcription self-review gate (compare every sidecar threshold against the seed's source list before fan-out) — Codex's risk 4 names the fabricated-precision danger but assigns no pre-fan-out check to it.

Verdict: adopt Codex's structure-equivalent plan with the encoding/line-ending rule, the post-write path checks, and the reference-resolution check merged in; carry forward my nested-fence constraint, footer-ordering pin, threshold self-review gate, and the two-part mirror-parity mechanism as the concrete verification suite.

## Addendum Log

- 2026-07-12: Scaffold created at issue import.
- 2026-07-12: Claude independent implementation position written from `implementation/plan.md` and inherited `planning/plan.md`; grounded by fresh reads of both Claude-side target SKILL.md files, normalized mirror-parity verification, VCS-absence check on both global homes, and `issues/config.yaml` scopes.
- 2026-07-12: Rebuttal round 1 against Codex's independent implementation position — conceded encoding/line-ending preservation, post-write path verification, and sidecar-reference resolution; sharpened mirror parity into a two-part mechanical check; held the nested-fence constraint, footer-ordering pin, and threshold self-review gate.
