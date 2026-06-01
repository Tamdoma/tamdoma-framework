# Position

Codex's implementation position is to treat this leaf as three narrow prose-and-payload edits plus one repository maintenance/verification lane, not as a new lifecycle subsystem. The planning synthesis already resolved the behavioral contract: `init-issues` is a prompt-native global issue skill, the five consuming issue skills receive a prompt-level absent-config halt, `seed-issue` is actively reconciled to tolerate absent config, and `issues/.scripts/lifecycle.ts` remains unchanged executable law rather than the home for a new initialization helper. The lifecycle-authority split belongs to global issue skills for prompt-native semantics and `issues/.scripts/lifecycle.ts` for parser/writer law, so the implementation should keep the absent-config remedy in `SKILL.md` prose and keep parser behavior unchanged. `.claude/docs/reference-index.md`

The safest execution order is payload first, then new skill, then consuming-skill preconditions, then `seed-issue`, then verification. Payload-first matters because `init-issues/SKILL.md` must describe a concrete bundled tree at `payload/issues/.scripts/`; editing prose before the payload exists creates an easy stale-reference trap. The issue-skill family is prompt-native and prefix-less rather than the framework `meta-create-skill` shape, so the new skill should match the existing global issue files' frontmatter and "Run this workflow directly through the LLM" style instead of adding `_schema_version`, model/tool metadata, or framework-prefixed naming. `.claude/docs/llm-context.md`

The implementation should use explicit duplicated locked prose for the absent-config halt in the five consuming skills, even though duplicated strings are usually suspicious. This is the correct exception because the halt has to work before `issues/.scripts/` exists in a fresh project; a shared helper under the stamped payload would be circular. The drift control should therefore be verification, not abstraction: scan both global trees for the locked sentence in exactly ten files and for absence in both `seed-issue` files.

# Recommended Direction

1. Build the payload directories first:

- Create `C:\Users\ijura\.claude\skills\init-issues\payload\issues\.scripts\` and `C:\Users\ijura\.codex\skills\init-issues\payload\issues\.scripts\`.
- Copy the six current origin files from repo `issues/.scripts/`: `lifecycle.ts`, `resolve-worktree.ts`, `merge-branch.ts`, `auto-commit-if-dirty.ts`, `create-worktree.ts`, `prune-worktree.ts`.
- Keep consumer-stamped payload contents limited to those six files. Any maintainer sync/check tool must live in the framework repo outside `payload/issues/.scripts/`, because `framework:verify` may read `issues/.scripts/lifecycle.ts` as durable lifecycle law while avoiding mutable live issue data. `.claude/docs/framework-overview.md`

2. Add the two `init-issues/SKILL.md` files as behavior-equivalent prompt-native skills:

- Use frontmatter only for `name: init-issues` and a 40-80 word `description`, matching the global issue-skill family rather than the framework prefixed-skill schema. `.claude/docs/llm-context.md`
- State the activation purpose plainly: initialize the local `issues/` world once per project.
- Define the discover -> propose -> confirm builder as a single batched proposal, not a question loop.
- Propose these defaults unless the operator amends them: `issues_root: issues`, `scripts_dir: issues/.scripts`, `worktree_root: issues/worktrees`, `branch_prefix: worktree-`, and either discovered grounding paths or explicit `grounding: none`.
- Require the operator to confirm or edit the complete YAML before writing.
- Require validation by `parseIssuesConfig` after writing, because `parseIssuesConfig` is the config law for issue lifecycle configuration. `.claude/docs/reference-index.md`
- Define idempotent scaffolding outcomes: initialized, already-initialized-no-changes, or drift-detected.
- Define `.scripts` stamping as absent -> write, byte-identical -> no-op, divergent -> halt with both paths and no overwrite.
- Include the post-stamp `bun issues/.scripts/lifecycle.ts --self-test` tripwire; the self-test lane is fixture-only and verification-safe. `.claude/docs/framework-overview.md`

3. Add the absent-config precondition to exactly five consuming skills in both trees:

- Targets: `consult-issue`, `implement-issue`, `check-issue`, `merge-issue`, and `explain-issue` under both `C:\Users\ijura\.claude\skills\` and `C:\Users\ijura\.codex\skills\`.
- Insert at the head of `## Activation And Fallback`, before any instruction to read through `issues/.scripts/lifecycle.ts` or `parseIssuesConfig`.
- Use the locked sentence verbatim: `Issue lifecycle is not initialized: run init-issues first to create issues/config.yaml, issues/.scripts/, and issues/worktrees/.`
- Preserve the present-but-malformed config path as a lifecycle parser hard setup error. The remedy differs: absent config means initialize; malformed config means fix the existing config.

4. Reconcile `seed-issue` in both trees as the single intentional divergence:

- Do not add the locked halt sentence.
- Rewrite `## Activation And Fallback` so absent `issues/config.yaml` means proceed ungrounded and write the portable seed report.
- Keep present-but-malformed config as a hard setup error from the lifecycle parser.
- Make the footer behavior explicit: if no configured grounding was active or read, do not emit framework-anchor sections beyond the base seed behavior. Config-grounded issue skills use `issues/config.yaml`, while `grounding: none` disables framework grounding. `.claude/docs/llm-context.md`

5. Add a narrow repo-tracked payload maintenance lane:

- Prefer two tiny TypeScript scripts over a flag-switched multi-mode script: one refresh script that copies repo `issues/.scripts/` into both payloads, and one check script that asserts byte identity. That keeps illegal maintenance states simpler than a single modeful command.
- Place them with the existing repo maintenance scripts under `.claude/workflow/scripts/` and wire package aliases in `package.json`.
- Keep both scripts outside `issues/.scripts/` and outside the stamped payload so consumer projects do not inherit framework-maintainer tooling.

# Risks

- The largest regression risk is partial tree parity: one global tree updated and the other stale. The implementation should close every surface with an explicit parity diff or byte comparison.
- The second risk is wording drift in the locked halt sentence. Since the implementation intentionally rejects a shared helper, the scan must be literal and two-sided: present exactly ten times in five consuming skills across two trees, absent from both `seed-issue` files.
- The third risk is accidentally making `seed-issue` depend on the initialized subsystem. That would recreate the bug the leaf exists to remove. The bare-repo seed dry-run is non-negotiable.
- The fourth risk is overbuilding `init-issues` into an executable framework command. The skill should remain prompt-native; it can instruct the LLM/operator to create files and validate with existing scripts, but it should not introduce a new runtime lifecycle module.
- The fifth risk is `.scripts` clobbering. A project with locally modified lifecycle plumbing must halt on divergence rather than receive a silent overwrite.

# Simpler Alternative

The simpler implementation would skip repo-tracked refresh/check scripts and rely on manual copy plus ad hoc byte comparisons during this issue. I do not recommend that as the final path because the planning decision explicitly asks for a repo-tracked maintenance step and because future payload drift is the easiest failure mode to miss. The simplification I do recommend is narrower: avoid any runtime helper for the consuming skills, avoid any schema change, and keep the maintenance tooling outside the stamped payload.

# Checklist

- [ ] Confirm no active `init-issues` skill exists in either global tree before creating the new folders.
- [ ] Create both `init-issues/payload/issues/.scripts/` trees from repo `issues/.scripts/`.
- [ ] Verify payload file set is exactly the six approved files in both global trees.
- [ ] Add `init-issues/SKILL.md` in both trees with prompt-native frontmatter and behavior-equivalent prose.
- [ ] Add the discover -> propose -> confirm config builder prose only to `init-issues`.
- [ ] Add idempotent scaffold prose for `issues/`, `issues/config.yaml`, `issues/worktrees/`, `issues/.scripts/`, and `.gitignore`.
- [ ] Add fail-loud `.scripts` drift behavior and post-stamp `bun issues/.scripts/lifecycle.ts --self-test`.
- [ ] Add the locked absent-config halt sentence to `consult-issue`, `implement-issue`, `check-issue`, `merge-issue`, and `explain-issue` in both trees.
- [ ] Confirm the locked halt is before parser/grounding reads in every edited consuming skill.
- [ ] Rewrite `seed-issue` activation in both trees so absent config proceeds ungrounded and malformed present config still hard-errors.
- [ ] Add repo-local payload refresh/check tooling outside `payload/` and outside `issues/.scripts/`.
- [ ] Wire package aliases for the payload maintenance/check lane.
- [ ] Run a two-sided locked-sentence scan: exactly ten consuming-skill hits, zero `seed-issue` hits.
- [ ] Run a discover/propose/confirm uniqueness scan: builder prose only in `init-issues`.
- [ ] Run payload byte-identity checks: repo `issues/.scripts/` equals both payloads.
- [ ] Run `bun issues/.scripts/lifecycle.ts --self-test`.
- [ ] Run the package-level verification commands named by the implementation plan, including `bun run framework:verify`, `bun run hooks:typecheck`, and `git --no-pager diff --check`.
- [ ] Dry-run the fresh-project behavior: scaffold empty repo, re-run no-op, consuming skill absent-config halt, `seed-issue` bare-repo seed creation.

## Rebuttal Addendum

Claude's independent implementation position usefully sharpens three places my first pass underweighted: the out-of-repo edit surface, the existing "Missing or malformed" sentence, and the difference between payload self-test and config validation. I agree those should be promoted into the synthesized implementation plan. The largest acceptance risk is not the repo diff; it is that the two global skill trees are edited in place and will be invisible to `git --no-pager diff`. The plan should therefore make parity diffs, literal scans, and byte-identity checks first-class evidence for Workstreams A/B/C, while repo diff evidence covers only maintainer tooling and any reference-index/package updates. `.claude/docs/reference-index.md`

I also agree with Claude that merely inserting the locked absent-config sentence is incomplete. The existing Activation prose says missing-or-malformed config is a lifecycle-parser hard error. Once the new precondition exists, that sentence must be rewritten in all five consuming skills so only a present-but-malformed config remains the parser hard error. `seed-issue` needs the mirror-image edit: absent config is explicitly tolerated and proceeds ungrounded, while present-but-malformed still errors. This resolves the live `seed-issue` contradiction without adding a runtime fallback to the five consuming skills. `.claude/docs/llm-context.md`

My pushback is on two execution details, not the substance. First, Claude's pre-flight says to create the managed issue worktree before edits. That is correct for the later `implement-issue` execution flow after the issue reaches `I-ready`, because `implement-issue` owns the `I-ready` gate and worktree creation. It should not become a consult-phase requirement or a reason to move this implementation-planning rebuttal out of the main checkout. For the synthesized implementation plan, phrase this as an execution-time step under `implement-issue`, not as something the consultant must do while the issue is still `I-draft` / `I-synth`. The lifecycle phase value remains the next durable step, and execution begins only after implementation synthesis is approved. `.claude/docs/llm-context.md`

Second, I still prefer payload evidence before prose is considered complete. Claude's proposal to use a maintainer refresh tool for the initial bundle is stronger than manual copying, and I would adopt that if the implementation includes repo-tracked tooling. But the merged plan should require the bundle to exist and pass byte-identity/self-test before the `init-issues` prose is treated as done. Otherwise `SKILL.md` can describe a payload tree that is not actually present. The practical ordering can be: create the skill folders, add the refresh/check tool, run it to populate both payloads, then finalize/verify the `init-issues` prose against the real payload. The self-test remains only the payload tripwire; the written config still needs a separate `parseIssuesConfig`/`readConfig` round-trip. `.claude/docs/framework-overview.md`

On the maintainer tool, Claude's stronger version is preferable to my initial "two scripts" preference if the implementation keeps the command single-purpose: a refresh command that copies the six-file origin into both payloads, asserts byte identity, and runs payload self-tests is still one job. I would keep a separate check-only command only if the implementation wants CI-like verification without writing global trees. Either shape is acceptable as long as it avoids a flag-switched multi-mode script, stays outside `payload/issues/.scripts/`, is not wired into `framework:verify`, and updates `.claude/docs/reference-index.md` if a new `.claude/workflow/scripts/` surface is added. `.claude/docs/framework-overview.md`

For synthesis, I would merge Claude's RI-1/RI-2/RI-3 into the execution contract and keep Codex's earlier boundaries: no new lifecycle helper, no schema change, no lazy bootstrap, no helper under `issues/.scripts/`, and no clobbering divergent stamped scripts. The remaining difference is mostly wording of the implementation sequence, not a design fork: the plan should execute through the existing `implement-issue` worktree gate, then prove global-tree edits with parity/scan evidence and repo-side tooling with normal git and package verification.

## Addendum Log

- 2026-06-01: Wrote Codex's independent implementation position from `implementation/plan.md`, the synthesized sibling `planning/plan.md`, configured grounding docs, `issues/.scripts/lifecycle.ts`, package verification scripts, `.gitignore`, and the live global issue-skill surfaces. Did not read Claude's implementation file.
- 2026-06-01: Wrote Codex's rebuttal addendum after reading Claude's independent implementation position only up to its `## Rebuttal Addendum`. Accepted Claude's split-surface, malformed-sentence, and self-test-vs-config-validation refinements; preserved Codex's boundaries around execution-time worktree creation, payload evidence, and no new lifecycle helper.

