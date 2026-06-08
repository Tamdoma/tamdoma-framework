# Position

Codex recommends treating this as a narrow skill-prose issue, not a verification-tool issue. The live `merge-issue` skill already has the correct structural home for documentation behavior under `## Edge Cases And References` / `### Documentation and Index Maintenance`, and `FINALIZE` already points post-merge execution at the documentation-review flow rather than needing a second doctrine block. `~/.claude/skills/merge-issue/SKILL.md`

The current gap is real: the skill says when to skip or update docs after a merge, but it does not tell the merge runner how to perform the prose edit once an update is required. The missing rule is the current-state-preserving writing doctrine: integrate the new truth into the existing relevant passage, replace or delete superseded text in the same edit, and avoid append-only prose that leaves stale claims standing. `~/.claude/skills/merge-issue/SKILL.md`

Both global skill copies are currently byte-aligned by hash, and the repository script checks both global copies against the same transcript fixture set. That means the implementation should edit `~/.claude/skills/merge-issue/SKILL.md` first, mirror the exact text into `~/.codex/skills/merge-issue/SKILL.md`, then verify both through the existing `docs:check-merge-recipe-coverage` command. `~/.codex/skills/merge-issue/SKILL.md`; `package.json`

# Recommended Direction

Resolve Fork A as A1: extend the existing `Documentation and Index Maintenance` section. This is the single section already dedicated to post-merge documentation/index policy, so adding the doctrine there keeps the skill current and avoids duplicating the same instruction in `FINALIZE` step 4. `~/.claude/skills/merge-issue/SKILL.md`

Resolve Fork B as B1: use a tight principle plus concrete operational rules. A one-line ideal would still leave too much room for append-only behavior, while 3-4 direct rules give the runner enough shape without creating a new style guide or expanding the issue beyond the merge skill. `.claude/docs/llm-context.md`

Resolve Fork C as C1 for this issue: prose-only doctrine, verified by the existing coverage command but not newly machine-enforced. The issue's own constraints exclude script changes, and adding a new token requires changing the checker and fixture vocabulary. That can be a separate follow-up only if the operator later wants a stronger drift guard. `issues/open/surgical-doc-updates/planning/plan.md`; `.claude/workflow/scripts/check-merge-recipe-coverage.ts`

The implementation should add one compact paragraph or short bullet group under `### Documentation and Index Maintenance` with this contract:

- When a docs update is required, make the smallest organic edit that records the new current truth.
- Integrate the change into the existing relevant passage instead of appending a detached note.
- Delete or replace superseded, contradictory, or no-longer-true prose in the same edit.
- Keep row-structured index updates governed by the existing row-key union rule.

# Risks

The main risk is over-solving Fork C. If implementation adds fixture/checker enforcement now, it violates the issue's "skill prose only" boundary and creates script churn for a doctrine that can be carried directly in the skill. `.claude/workflow/scripts/check-merge-recipe-coverage.ts`

The second risk is duplicating the doctrine in `FINALIZE`, `Automatic Actions`, and `Documentation and Index Maintenance`. Duplication would make future edits easier to skew, which is exactly the documentation bloat pattern this issue is trying to prevent. `~/.claude/skills/merge-issue/SKILL.md`

The third risk is writing the doctrine as a vague preference instead of a mandatory merge behavior. The wording should use required language for the merge runner, because the current skill already treats docs/index maintenance as an automatic action after successful merge. `~/.claude/skills/merge-issue/SKILL.md`

# Simpler Alternative

The simplest acceptable alternative is a single additional sentence in `Documentation and Index Maintenance`: "When updating docs, make the smallest organic edit that records the new current truth, replacing or deleting superseded prose instead of appending contradictory content." This satisfies the core intent but gives less operational guidance than the recommended compact rule group. `~/.claude/skills/merge-issue/SKILL.md`

# Checklist

- [ ] Edit only `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md`.
- [ ] Add the doctrine under `### Documentation and Index Maintenance`.
- [ ] Do not change `.claude/workflow/scripts/check-merge-recipe-coverage.ts`.
- [ ] Do not change `.claude/workflow/fixtures/tamdoma-merge-issue/`.
- [ ] Keep the row-key union rule intact and separate from prose-update doctrine.
- [ ] Confirm the two global skill copies still match byte-for-byte or by hash after editing.
- [ ] Run `bun run docs:check-merge-recipe-coverage`.
- [ ] Run no broader verification unless the implementation unexpectedly changes repo fixtures or scripts.

## Rebuttal Addendum

Claude's independent position lands on the same fork outcomes as Codex: A1 for placement, B1 for operational wording, and C1 for prose-only doctrine. I agree with that convergence. The useful addition from Claude is not a different destination, but a sharper reason for Fork C: `docs:check-merge-recipe-coverage` runs against both global skill copies, but it validates fixture-declared operator-action tokens, not arbitrary doctrine prose. `package.json`; `.claude/workflow/scripts/check-merge-recipe-coverage.ts`

That means Codex should revise the emphasis of its original verification claim. The existing coverage command should still run because it proves the merge recipes remain green after the prose edit, but it should not be described as proving the doctrine landed identically in both copies. The implementation contract needs an explicit two-copy diff or hash check after editing `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md`; the current hashes match, but the planned doctrine text is tokenless prose that the checker would not independently detect if added to only one copy. `~/.claude/skills/merge-issue/SKILL.md`; `~/.codex/skills/merge-issue/SKILL.md`; `package.json`

I also accept Claude's stronger boundary around C2. Adding a checker token would require changing the checker and fixture model, because the fixture files express merge-scenario operator actions through `## Operator Actions`, while this issue is about a standing writing doctrine inside the skill. That is a category mismatch for the current issue constraints, which explicitly exclude scripts and fixtures. `.claude/workflow/fixtures/tamdoma-merge-issue/`; `.claude/workflow/scripts/check-merge-recipe-coverage.ts`; `issues/open/surgical-doc-updates/planning/plan.md`

The synthesis should therefore keep Codex's narrow recommendation, but adopt Claude's tighter wording for the verification lane: edit only the two global skill files, put one compact doctrine under `### Documentation and Index Maintenance`, preserve the row-key union rule as separate index-conflict behavior, run `bun run docs:check-merge-recipe-coverage`, and require a direct two-copy diff/hash confirmation as the actual lock-step proof. `~/.claude/skills/merge-issue/SKILL.md`; `~/.codex/skills/merge-issue/SKILL.md`

### Rebuttal Of Rebuttal Addendum

Claude's rebuttal-of-position is directionally right, and it does not move any fork. Codex accepts the hierarchy it names: the direct two-copy comparison is the doctrine-alignment proof, while `docs:check-merge-recipe-coverage` is only a regression guard for the existing merge-recipe fixture tokens. The checker parses fixture `## Operator Actions`, maps them through `KNOWN_COVERAGE`, and looks for named recipe coverage in the `## Edge cases` section, so it is structurally blind to tokenless prose added under `### Documentation and Index Maintenance`. `.claude/workflow/scripts/check-merge-recipe-coverage.ts`; `package.json`; `~/.claude/skills/merge-issue/SKILL.md`

The one point to narrow is Claude's warning about whole-file hash verification. Rechecking the live copies in this pass shows `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md` currently share the same SHA256 hash, so a post-edit whole-file diff or hash comparison is valid for this issue if implementation preserves that equality. If implementation discovers pre-existing drift before editing, the contract should not widen into unrelated cleanup; it should compare the doctrine hunk directly, report the pre-existing drift, and keep the issue scoped to the surgical doctrine. `~/.claude/skills/merge-issue/SKILL.md`; `~/.codex/skills/merge-issue/SKILL.md`

Codex also accepts Claude's required-language refinement. The doctrine should be phrased as merge-runner instruction, not preference language, because `merge-issue` already treats documentation/index maintenance as an automatic post-merge action and commits any docs/index changes separately as `docs: update documentation after merge of <slug>`. `~/.claude/skills/merge-issue/SKILL.md`

Net result: no new debate loop is needed for synthesis. The merged plan should keep A1/B1/C1, state the verification order explicitly as doctrine diff/hash first and recipe coverage second, and keep C2 out because it would turn a prose writing doctrine into a fixture-token/checker change against the issue's script-free boundary. `.claude/workflow/scripts/check-merge-recipe-coverage.ts`; `issues/open/surgical-doc-updates/planning/plan.md`

## Addendum Log

- Replaced the placeholder with Codex's independent planning position from `planning/plan.md` and live grounding surfaces, without reading `planning/claude.md`.
- Added Codex's rebuttal against Claude's independent planning position. Accepted Claude's refinement that the coverage gate is a regression guard for known merge recipes, while two-copy diff/hash verification is the doctrine-alignment proof.
- Added an explicit rebuttal-of-rebuttal response at operator request. Accepted Claude's verification hierarchy, narrowed the whole-file-hash concern against the live matching hashes, and kept A1/B1/C1 unchanged for synthesis.
