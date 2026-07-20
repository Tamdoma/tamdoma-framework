# Position

The planning decision is implementation-ready as a narrow, text-only contract change. The safest execution shape is to author the shared question-standard unit once, paste that unit without edits into both gate sections, and keep replication separate from role-specific adaptation. The three `seed-issue` copies are currently byte-identical; the `.codex` and `.pi` `consult-issue` copies are also byte-identical, while the `.claude` copy differs through the established Claude/Codex role text and question-tool name. (`C:/Users/ijura/.claude/skills/seed-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/seed-issue/SKILL.md`, `C:/Users/ijura/.pi/agent/skills/seed-issue/SKILL.md`, `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`, `C:/Users/ijura/.pi/agent/skills/consult-issue/SKILL.md`)

Implementation should therefore use two controlled lanes:

1. Edit one `seed-issue` copy, then copy the completed file byte-for-byte to the other two homes.
2. Edit the `.codex` `consult-issue` copy, copy it byte-for-byte to `.pi`, and apply the same shared insertion plus the same mirror-rule replacement independently to `.claude` so its existing role/tool adaptations remain intact.

The repository reference index has no entry for either global lifecycle skill, so it cannot serve as a replication registry or verification primitive for this change; the six live global files are the bounded authoritative surfaces. (`.claude/docs/reference-index.md`, `C:/Users/ijura/.claude/skills/seed-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/seed-issue/SKILL.md`, `C:/Users/ijura/.pi/agent/skills/seed-issue/SKILL.md`, `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`, `C:/Users/ijura/.pi/agent/skills/consult-issue/SKILL.md`)

# Recommended Direction

Use the synthesized planning text verbatim and make the following ordered edits:

1. Build one canonical insertion unit containing:
   - the `### Question Authoring Standard` heading;
   - the four approved rules, word-for-word;
   - the approved preservation closer;
   - `Any operator-facing question this skill asks follows the Question Authoring Standard.`;
   - `The two \`### Question Authoring Standard\` blocks must remain word-for-word identical.`
2. In `seed-issue`, insert that unit after the existing `### Gate behavior` paragraph and before `### Auto Mode interaction`. Do not alter the gate-behavior paragraph or `### Forbidden-pattern guard`; both currently carry separate mechanics and exclusion contracts. (`C:/Users/ijura/.codex/skills/seed-issue/SKILL.md` — `## Seed Grill Gate`)
3. Add one three-home byte-identity sentence near the top-level execution declaration in `seed-issue`, where it governs the whole skill rather than one gate subsection. The sentence should name `.claude`, `.codex`, and `.pi/agent` explicitly. (`C:/Users/ijura/.codex/skills/seed-issue/SKILL.md`)
4. Replicate the completed `seed-issue` file byte-for-byte to `.claude`, `.codex`, and `.pi`.
5. In `consult-issue`, insert the same canonical unit after the existing `**What the gate does.**` paragraph and before the authorized-edit paragraph. Leave that existing paragraph byte-unchanged, including its current recommended-first clause and each home’s question-tool name. (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — `## Planning Grill Gate`; `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` — `## Planning Grill Gate`)
6. Replace the stale two-home mirror sentence with one sentence naming all three homes and the exact allowed boundary: `.codex` and `.pi` are byte-identical; `.claude` differs only through Claude/Codex role swaps and the `AskUserQuestion`/`request_user_input` tool-name swap. The current sentence omits `.pi` and incorrectly claims role swaps are the only difference. (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — `## Canonical File Model`; `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` — `## Canonical File Model`)
7. Copy the completed `.codex` `consult-issue` file to `.pi`; patch `.claude` separately without importing Codex-owned role text.
8. Run the planning brief’s manual count, hash, extraction, and diff checks. Do not add a verifier script or touch repository-local runtime files.

# Risks

- **Role-text corruption:** copying the completed Codex file into `.claude` would replace Claude-owned consultant behavior. Prevent this by copying only `.codex` to `.pi` and patching `.claude` independently. The current live diff proves the role/tool adaptation boundary is broader than a simple heading swap. (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`)
- **False lockstep:** retyping the standard six times could introduce punctuation or whitespace drift while appearing semantically equivalent. Prevent this by constructing one insertion unit and pasting it unchanged.
- **Mechanics drift:** editing the existing gate paragraphs to remove duplicate recommendation wording would violate the synthesized insert-only decision. Treat those paragraphs and the seed forbidden-pattern guard as preservation surfaces. (`C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` — `**What the gate does.**`; `C:/Users/ijura/.codex/skills/seed-issue/SKILL.md` — `### Forbidden-pattern guard`)
- **Over-broad inheritance:** duplicating the standard at every question site would create competing owners. The single blanket sentence is sufficient because both live files contain only the grill question-emission surface relevant to this issue, while other occurrences are explanatory or plan-template prose. (`C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/seed-issue/SKILL.md`)
- **Verification that proves only semantics:** visual review alone will not prove byte identity. Use hashes for identical copies, exact extraction for the six standard blocks, and a bounded `.claude`/`.codex` diff classification.

# Simpler Alternative

Add the four rules only to the two gate paragraphs in one agent home and rely on informal mirroring later. This is smaller in immediate edit count but does not satisfy the issue: it leaves five live copies stale, provides no skill-wide inheritance, and preserves the inaccurate mirror contract. The synthesized two-lane replication approach is the lowest-complexity option that actually closes the systemic gap.

# Checklist

- [ ] Capture pre-edit hashes for all six global files.
- [ ] Prepare one canonical standard unit from `planning/plan.md`; do not reword it during implementation.
- [ ] Insert the unit after `seed-issue`'s gate-behavior paragraph.
- [ ] Add the `seed-issue` three-home byte-identity sentence.
- [ ] Confirm `seed-issue`'s gate mechanics, Auto Mode text, capture format, and forbidden-pattern guard are unchanged.
- [ ] Replicate `seed-issue` byte-for-byte across `.claude`, `.codex`, and `.pi`.
- [ ] Insert the same unit after `consult-issue`'s `**What the gate does.**` paragraph in `.codex`.
- [ ] Replace the `consult-issue` mirror sentence with the three-home/two-adaptation contract.
- [ ] Copy `.codex/consult-issue` byte-for-byte to `.pi/agent/consult-issue`.
- [ ] Apply only the shared insertion and mirror replacement to `.claude/consult-issue`.
- [ ] Confirm the existing `AskUserQuestion` versus `request_user_input` wording remains home-specific outside the standard.
- [ ] Confirm exactly one standard heading, blanket sentence, and lockstep sentence exists in each file.
- [ ] Hash-compare all three `seed-issue` copies.
- [ ] Hash-compare `.codex` and `.pi` `consult-issue`.
- [ ] Extract and byte-compare all six standard blocks.
- [ ] Diff `.claude` against `.codex` `consult-issue` and classify every remaining hunk as role text or question-tool naming.
- [ ] Review the final six-file diff against the pre-edit snapshots and confirm no gate mechanics were deleted or rewritten.
- [ ] Confirm no repository-local code, hook, schema, non-lifecycle skill, or issue artifact outside this consultant position changed.

## Rebuttal Addendum

Claude found one material execution defect that my independent position missed: inserting a `### Question Authoring Standard` immediately after `**What the gate does.**` in `consult-issue` would make every following bold-lead paragraph part of that Markdown subsection until `## Start Gate`. That would structurally place the authorized edit lane, termination, short-circuit, exit, and scope rules under a heading whose preservation closer says it governs content only. The live heading shape confirms the defect. (`C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` — `## Planning Grill Gate`; `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` — `## Planning Grill Gate`)

I therefore withdraw my proposed `consult-issue` insertion point. The implementation plan should append the standard after `**Scope of application.**` and immediately before `## Start Gate`. This is the smallest correction that preserves the approved wording and leaves every existing gate paragraph byte-unchanged.

I do **not** accept moving the `seed-issue` block to the end of its gate merely for positional symmetry. `seed-issue` already uses sibling `###` headings, so inserting the new block after `### Gate behavior` is structurally safe: the following `### Auto Mode interaction` closes the new subsection. (`C:/Users/ijura/.claude/skills/seed-issue/SKILL.md` — `## Seed Grill Gate`; `C:/Users/ijura/.codex/skills/seed-issue/SKILL.md` — `## Seed Grill Gate`) Keeping that approved anchor avoids an unnecessary deviation from `planning/plan.md`; lockstep applies to the standard's bytes, not its ordinal position inside two differently-shaped gate sections.

Claude's rollback concern is also valid. All three agent homes are outside Git, so the implementation has no repository-backed recovery path. (`C:/Users/ijura/.claude/skills/`, `C:/Users/ijura/.codex/skills/`, `C:/Users/ijura/.pi/agent/skills/`) Add a blocking pre-edit backup gate, but keep it bounded: copy all six files to one temporary directory outside the skill trees, verify each copy with SHA-256, retain it through the same-turn edits and verification/QA pass, then remove it only after every check succeeds. This provides rollback without leaving a permanent seventh contract surface or adding a repository file. Use SHA-256 consistently with the already captured baselines rather than introducing a separate MD5 evidence lane.

I agree with the remaining execution refinements:

- place `seed-issue`'s three-home mirror sentence in `## Output Contract`, the closest whole-skill contract surface (`C:/Users/ijura/.claude/skills/seed-issue/SKILL.md` — `## Output Contract`);
- edit only one `seed-issue` source and copy it to both mirrors;
- edit `.claude` and `.codex` `consult-issue` separately, then copy `.codex` to `.pi`;
- do not create an issue worktree for six out-of-repository targets;
- record the six pre-edit SHA-256 values in the synthesized implementation plan and record the six post-edit values with the implementation completion evidence so `check-issue` can inspect the external changes even though the repository diff cannot show them.

The merged execution direction should therefore adopt Claude's structural correction and rollback gate, retain planning's safe `seed-issue` anchor, and otherwise keep the two-lane replication strategy from my independent position. No operator decision is needed.

## Addendum Log

- 2026-07-20: Scaffold created from seed import.
- 2026-07-20: Added Codex's independent implementation position from the approved planning synthesis and six live global skill surfaces.
- 2026-07-20: Added implementation rebuttal round 1; accepted Claude's Markdown-scope and unversioned-rollback findings, retained the approved safe seed insertion anchor, and converged on a bounded temporary-backup lane.
