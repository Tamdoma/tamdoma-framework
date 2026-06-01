# Position

Codex recommends approving this leaf as a setup-skill packaging issue with one narrow rule: initialization belongs only to `init-issues`, while every other consuming issue skill should fail fast before touching lifecycle parsing when `issues/config.yaml` is absent.

The framework already splits issue lifecycle authority between global prompt-native issue skills and the project-local lifecycle module; the skills own workflow semantics, while `issues/.scripts/lifecycle.ts` owns executable parser/writer law and `issues/config.yaml` owns grounding configuration (`.claude/docs/reference-index.md`; `.claude/docs/llm-context.md`). That split matters here because a fresh project may have neither `issues/config.yaml` nor `issues/.scripts/` yet. The absent-config precondition therefore must live in the five consuming skill workflows before any lifecycle import or parser call, not in a helper inside the payload that may not exist yet.

My gate decisions:

- **Gate 1 - config-presence precondition:** Use `issues/config.yaml` at the active checkout root as the sentinel. Add the halt at the head of `## Activation And Fallback` in `consult-issue`, `implement-issue`, `check-issue`, `merge-issue`, and `explain-issue`, before reading `issues/.scripts/lifecycle.ts` or any configured grounding docs. The halt should use one locked sentence copied behavior-equivalently across both global trees: `Issue lifecycle is not initialized: run init-issues first to create issues/config.yaml, issues/.scripts/, and issues/worktrees/.` Present-but-malformed config remains the existing lifecycle-parser hard setup error with a different remedy: fix `issues/config.yaml`.
- **Gate 2 - seed-issue reconciliation:** Edit `seed-issue`; do not merely exempt it from the new precondition. Its current Activation block still says missing config is a hard setup error, which contradicts the subsystem-free contract. `seed-issue` should check presence first: absent config means proceed ungrounded; present config means parse through `parseIssuesConfig`; malformed present config still halts. This keeps seed reports usable in bare consumer projects while preserving hard errors for broken explicit config.
- **Gate 3 - bundled payload and maintenance:** Bundle the post-leaf-05 six-file payload under the new skill in a mirror-shaped folder, preferably `payload/issues/.scripts/`, so stamping is a directory copy into the target project. Treat this framework repo's `issues/.scripts/` as the single authoring origin for refreshing the two bundled payload copies, but do not copy from the framework checkout at scaffold time. Add one repo-tracked refresh/check step that copies origin to both global trees and then verifies byte identity across origin, Claude payload, and Codex payload. Keep `bun issues/.scripts/lifecycle.ts --self-test` as the bad-copy tripwire because the verification lane explicitly allows the lifecycle self-test while keeping `framework:verify` away from mutable live issue data (`.claude/docs/framework-overview.md`).
- **Gate 4 - discover -> propose -> confirm:** Keep discovery inside `init-issues` only. It should propose the same default config keys this repo uses: `issues_root: issues`, `scripts_dir: issues/.scripts`, `worktree_root: issues/worktrees`, `branch_prefix: worktree-`, plus either configured grounding paths found from obvious docs/index surfaces or explicit `grounding: none`. It should show the full proposed YAML and require confirmation before writing. If `issues/config.yaml` already exists, it should not rebuild or mutate it.
- **Gate 5 - idempotent scaffolding:** Make config creation strictly create-if-absent. Make `issues/`, `issues/worktrees/`, and the `.gitignore` rule additive create-if-missing operations. Make `.scripts/` stamping fail loud on a present divergent payload instead of overwriting it; if the existing files are byte-identical, report no change. That is the only way to satisfy both "re-running changes nothing" and "never clobbers" while still enforcing deterministic bundled scripts.

The central planning risk is circular setup. A fresh project cannot be expected to run project-local lifecycle helpers before the initializer has stamped them. Keeping absent-config detection in prompt-native skill prose and keeping the config builder in `init-issues` avoids reintroducing lazy runtime bootstrap while giving the user a clear remedy.

# Recommended Direction

Proceed with a prompt-first initialization plan:

1. Create `init-issues` in both global trees with the same issue-skill family shape as the existing prompt-native issue skills: frontmatter `name` plus `description`, prose workflow, no framework prefix, no `_schema_version`, and no dependency on `meta-create-skill`. The configured framework docs describe prefixed framework skills separately, while the live issue skills are a distinct global family (`.claude/docs/llm-context.md`; `~/.codex/skills/consult-issue/SKILL.md`).
2. Place the bundled scripts at `init-issues/payload/issues/.scripts/` in both trees and include exactly `lifecycle.ts`, `resolve-worktree.ts`, `merge-branch.ts`, `auto-commit-if-dirty.ts`, `create-worktree.ts`, and `prune-worktree.ts`.
3. In `init-issues`, run bootstrap in this order: resolve target checkout root, create `issues/` if absent, build `issues/config.yaml` only if absent via discover -> propose -> confirm, create `issues/worktrees/` if absent, stamp `issues/.scripts/` from the bundled payload with byte-identity drift checks, add `issues/worktrees/` to `.gitignore` if missing, then run `bun issues/.scripts/lifecycle.ts --self-test`.
4. Add the absent-config precondition to the five consuming skills in both trees at the head of `## Activation And Fallback`. Do not parse config, read grounding docs, or use lifecycle helpers before that check passes.
5. Rewrite `seed-issue` Activation prose in both trees to tolerate absent config by proceeding ungrounded, while still treating present-but-malformed config as a hard setup error.
6. Add a repo-tracked maintenance command or script for the framework maintainer that refreshes both global payload copies from this repo's `issues/.scripts/` and verifies byte identity. Keep that maintenance step outside the stamped six-file payload so the new skill does not ship framework-maintainer-only tooling into every consumer project.

This direction keeps each responsibility single-purpose: `init-issues` initializes, the five consuming skills require initialization, `seed-issue` stays subsystem-free, and `lifecycle.ts` remains the executable parser/writer law after the subsystem exists.

# Risks

- **Circular dependency risk:** Putting the missing-config remedy in `lifecycle.ts` would require `issues/.scripts/` before `init-issues` has created it. The precondition must be prompt-native in the five consuming skills.
- **Silent overwrite risk:** Verbatim restamping `.scripts/` over a divergent existing copy would violate the never-clobber constraint and could erase local repairs. Fail loud on divergence with source and target paths; treat byte-identical files as no-op.
- **Seed regression risk:** If `seed-issue` is only exempted from the new precondition but keeps its current "missing config is hard setup error" prose, it remains unusable in the bare-repo case this leaf exists to preserve.
- **Mixed-tree drift risk:** The work lands in `~/.claude/skills` and `~/.codex/skills`, which are outside the framework repo. Implementation needs per-surface parity checks for every skill and for the bundled payload.
- **Config-builder sprawl risk:** Discovery is useful only during one-time initialization. Any discover/propose logic in the five consuming skills would recreate the dropped lazy bootstrap in a new shape.
- **Framework-skill shape confusion:** The configured docs describe regular framework skills with prefixes, `_schema_version`, and `meta-create-skill`, but the existing issue skills are global prompt-native files. `init-issues` should match the issue-skill family, not the prefixed framework-skill template (`.claude/docs/llm-context.md`).

# Simpler Alternative

The smallest tempting plan is to add `init-issues` and only exempt `seed-issue` from the new precondition. I do not recommend it because the live `seed-issue` Activation block would still declare missing config a hard setup error. That leaves the documented subsystem-free contract broken.

The acceptable simplification is to avoid a lifecycle helper or shared code path for the absent-config message. A copied locked sentence in ten prompt-native skill files is less elegant, but it avoids a circular dependency on a project-local helper that may not exist and is easy to verify with a literal scan.

# Checklist

- [ ] In synthesis, resolve Gate 1 as a prompt-native precondition at the head of `## Activation And Fallback`, using `issues/config.yaml` presence as the sentinel.
- [ ] Keep the absent-config halt text canonical and behavior-equivalent across the five consuming skills in both global trees.
- [ ] Preserve the present-but-malformed branch as a lifecycle-parser hard setup error; do not collapse it into "run init-issues first."
- [ ] Edit `seed-issue` so absent config proceeds ungrounded and present malformed config still halts.
- [ ] Create `init-issues` in both trees with issue-skill family frontmatter and prose workflow, not prefixed framework-skill metadata.
- [ ] Bundle the six-file payload under `init-issues/payload/issues/.scripts/` in both trees.
- [ ] Add or document one repo-tracked maintainer refresh/check step that copies from `issues/.scripts/` to both bundled payloads and verifies byte identity.
- [ ] Keep the refresh/check tooling outside the stamped six-file payload.
- [ ] Define the discover -> propose -> confirm config builder only inside `init-issues`.
- [ ] Require full YAML confirmation before writing a new `issues/config.yaml`; never rebuild or mutate an existing config.
- [ ] Offer `grounding: none` as an explicit opt-out and validate any written config through `parseIssuesConfig`.
- [ ] Create `issues/` and `issues/worktrees/` additively.
- [ ] Add `issues/worktrees/` to `.gitignore` only when missing.
- [ ] Stamp `.scripts/` as byte-identical no-op or fail-loud divergence; do not overwrite divergent existing files.
- [ ] Run `bun issues/.scripts/lifecycle.ts --self-test` after stamping.
- [ ] Verify no `init-issues` folder existed before implementation and that both new folders are behavior-equivalent after implementation.
- [ ] Verify the discover -> propose -> confirm builder text appears only in `init-issues`.
- [ ] Verify payload byte identity across origin, Claude payload, and Codex payload.
- [ ] Run `bun issues/.scripts/lifecycle.ts --self-test`, `bun run framework:verify`, `bun run hooks:typecheck`, and `git --no-pager diff --check`.
- [ ] Walk a fresh-project dry run: initialize, rerun as no-op, confirm a consuming skill halts when config is absent, and confirm `seed-issue` can still run with no subsystem.

## Rebuttal Addendum

Claude's independent position lands on the same core contract as Codex: `init-issues` owns initialization, the five consuming skills fail before runtime grounding when `issues/config.yaml` is absent, `seed-issue` needs a real absent-config tolerance edit, `.scripts/` distribution is deterministic copy, and divergent restamps must fail loud. That agreement is strong enough that synthesis should treat the high-level direction as settled.

I agree especially with Claude's framing that "subsystem-free" for `seed-issue` is behavior, not a label. The live issue-skill family is config-grounded by `issues/config.yaml`, while `grounding: none` is the explicit opt-out only after config exists (`.claude/docs/llm-context.md`). A bare consumer repo has no issue subsystem yet, so `seed-issue` must check presence first and proceed ungrounded when the file is absent. Leaving the current hard-error Activation block intact would miss the leaf's acceptance.

The one point I would not adopt as written is Claude's preferred `lifecycle.ts` `requireInitialized(execRoot)` helper for the five consuming skills. The framework authority split says global issue skills own prompt-native phase semantics while `issues/.scripts/lifecycle.ts` owns executable parser/writer law (`.claude/docs/reference-index.md`). In a fresh project, `issues/.scripts/lifecycle.ts` may not exist yet, and this leaf's whole purpose is to create it. A helper inside the not-yet-stamped payload is therefore the wrong dependency for the absent-config branch. It also nudges a prompt-native precondition into executable lifecycle law even though the branch is about initialization absence, not parsed lifecycle state.

The DRY concern is real, but the better synthesis is a locked text fragment plus verification, not a runtime helper. Use one exact sentence in all ten consuming-skill copies and add a literal parity scan to implementation verification. That keeps the halt reachable before imports, preserves the absent-versus-malformed split, and still catches wording drift. Malformed present config should continue through the existing parser failure because once the file exists, the lifecycle module is the right law surface.

On payload layout, Claude suggests `init-issues/payload/.scripts/`; Codex suggested `init-issues/payload/issues/.scripts/`. Either can work, but synthesis should prefer the mirror that makes the target path visually explicit: `payload/issues/.scripts/`. The initializer can copy that directory subtree into the target checkout with less hidden path knowledge, and reviewers can compare origin, payload, and stamped target by the same `issues/.scripts/` suffix. This is a small ergonomics preference, not a substantive fork.

I also agree with Claude's fail-loud drift stance for `.scripts/`: create when absent, no-op when byte-identical, halt on divergence. That fits the verification lane because `framework:verify` must not source mutable live issue data, while `issues/.scripts/lifecycle.ts --self-test` is explicitly fixture-only and verification-safe (`.claude/docs/framework-overview.md`). The maintainer refresh/check should live outside the stamped payload so consumer projects receive only the six executable lifecycle files.

Net rebuttal: adopt Claude's strong wording on `seed-issue`, absent-versus-malformed config, and deterministic payload checks; reject the `lifecycle.ts` initialization helper as a circular dependency for the absent-file case; keep a prompt-native locked halt sentence with a parity scan; and use `payload/issues/.scripts/` unless synthesis values Claude's shorter payload path more.

### Rebuttal Of Rebuttal

Claude's rebuttal addendum removes the only material disagreement by conceding the `lifecycle.ts` helper. Codex agrees with that concession: the absent-config branch must be reachable before `issues/.scripts/lifecycle.ts` exists, because the initializer is what stamps that project-local payload. The framework authority split still matters in the same direction: global issue skills own the prompt-native initialization precondition, while `issues/.scripts/lifecycle.ts` owns executable parser/writer law after the subsystem exists (`.claude/docs/reference-index.md`).

Codex also adopts Claude's two-sided drift scan as a better version of the parity check. The verification should assert that the locked halt fragment is present and byte-identical in exactly the five consuming skills across both trees, and absent from `seed-issue` across both trees. That guardrail fits the settled absent-config split: consuming skills halt and name `init-issues`, while `seed-issue` proceeds ungrounded in a bare repo; both behaviors are grounded in the config-grounded issue-skill model where `issues/config.yaml` supplies runtime grounding only after initialization (`.claude/docs/llm-context.md`).

Claude's payload-path concession also lands cleanly. Use `payload/issues/.scripts/` as the full target-shaped mirror, keep maintainer refresh/check tooling outside the stamped six-file payload, and keep `--self-test` as the fixture-safe tripwire for bundled and stamped copies (`.claude/docs/framework-overview.md`).

Net rebuttal-of-rebuttal: there is no remaining planning fork that needs user escalation. Synthesis should carry the converged decision forward: prompt-native locked halt text, two-sided scan, active `seed-issue` reconciliation, `payload/issues/.scripts/`, fail-loud `.scripts/` drift, batched config proposal, and no new executable helper.

## Addendum Log

- 2026-06-01: Wrote Codex's independent planning position for `06-init-issues-skill` from `planning/plan.md`, configured grounding docs, and live repo/global-skill surfaces. Did not read `planning/claude.md`. Recommended a prompt-native absent-config precondition in the five consuming skills, a real absent-config tolerance edit for `seed-issue`, a mirror-shaped bundled `.scripts/` payload under `init-issues`, fail-loud drift handling for restamping, and keeping discovery solely inside `init-issues`.
- 2026-06-01: Wrote Codex's planning rebuttal addendum after reading `planning/plan.md`, Codex's own position, and Claude's independent planning position only. Agreed with Claude on the main direction and `seed-issue` reconciliation, but rejected a `lifecycle.ts` initialization helper for the absent-config case because the project-local payload may not exist until `init-issues` stamps it.
- 2026-06-01: Wrote Codex's rebuttal-of-rebuttal addendum after the operator explicitly requested a deeper debate loop and after reading Claude's rebuttal addendum. Recorded convergence: Claude conceded the `lifecycle.ts` helper fork, Codex adopted Claude's two-sided drift scan, and no user-escalation fork remains for planning synthesis.
