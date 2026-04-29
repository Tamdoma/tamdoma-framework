# Position

Take the meta-skills literally. This sub-issue is mechanical scaffolding, and the only way it goes wrong is if we cut corners on the meta-skill invocations or pre-populate phase content that later sub-issues are supposed to own.

Specifically:

- Run `meta-create-blueprint` with the four-phase shape and stop. Do not write phase handoff bodies, do not invent constraint text. The handoff bodies are filled by [14] when the validators and renderer exist to enforce them. The constraints block stays empty until the kits exist to bind constraints to.
- Run `meta-create-skill` with the audit skill name and stop. Do not pre-create kit subfolders for `patent-reference/`, `data-studies/`, `humanizer-contract/`, `disavow-rules/`, `fixtures/`, or `test-corpus/`. Those are owned by [02], [03], [05], [11], [13] respectively. Pre-creating them here violates the dependency declarations in the seed.
- Match the existing `test-audit-technical-seo` layout byte-for-byte at the directory level. If the two audit skills look like peers, future maintainers will trust them. If they drift, every future audit shape will drift further.

The trap on this sub-issue is that it feels too small to take seriously, and someone optimises by inlining the work the meta-skills should be doing. That fails acceptance criterion 2 and 3 directly. The meta-skills exist precisely so the framework can audit how blueprints and skills came into being. Hand-rolling around them is a violation, not a shortcut.

# Recommended Direction

Two-phase implementation, in order:

1. **Read first, write nothing.** Read `meta-create-blueprint/SKILL.md` and `meta-create-skill/SKILL.md` end to end before invoking either. Capture the expected inputs, the file paths they touch, and any frontmatter rules. Read `technical-seo-audit.md` and `test-audit-technical-seo/SKILL.md` to capture the reference shapes. This is the cheap step; skipping it is how blueprints drift.

2. **Invoke each meta-skill once.** No iterative editing of the meta-skill output beyond filling the four-phase shape, the two checkpoints, and the handoff stubs. Anything that requires a second invocation is a signal that the input was wrong; fix the input, not the output.

The blueprint file should declare:

- `phases: [backlink-preflight, backlink-pull, backlink-analysis, backlink-review]`
- `checkpoints: { backlink-preflight: true, backlink-review: { required: true, actor: user } }`
- handoff stubs that name the input and output artifacts (manifest.json, raw/anchors.csv, etc.) without writing the rule bodies that enforce them. The artifact names match what the seed mandates, so getting them right here saves churn in [14].

The skill folder should contain:

- `SKILL.md` at root with metadata only.
- `kit/`, `libraries/`, `scripts/`, `subroutines/`, `docs/` empty subdirectories with `.gitkeep` if needed.

That is the entire deliverable.

# Risks

- **Meta-skill input drift.** If `meta-create-blueprint` expects a phase list in a specific YAML shape and we pass it in another shape, the manifest entry registers but the markdown file is malformed. Mitigation: read the meta-skill's input contract before invoking, and verify the output matches the reference (`technical-seo-audit.md`).

- **Premature handoff bodies.** Writing full handoff contracts now, before [02] through [13] exist, locks in artifact names and phase rules that later sub-issues might need to amend. Stub level only here.

- **Skill folder layout drift.** If `meta-create-skill` does not create empty subfolders by default, a maintainer might skip them, and [02] will fail to land its kit because the path does not exist. Mitigation: verify the layout matches `test-audit-technical-seo` exactly before closing the sub-issue.

- **Manifest registry confusion.** The seed says "manifest.yaml (or an adjacent registry)" because the meta-skill's exact target is not visible in the seed. If we guess wrong, the blueprint registers in the wrong place and `admin-select-blueprint` cannot find it. Mitigation: read `meta-create-blueprint` first; it is the authority on this question.

- **Hidden dependency on `admin-select-blueprint`.** The new blueprint must be discoverable by the workspace activation flow. If the meta-skill registers it but `admin-select-blueprint` reads from a different registry, the blueprint is invisible. Verification step: list available blueprints through whatever interface `admin-select-blueprint` uses, and confirm the new blueprint appears.

# Simpler Alternative

There isn't one that survives the seed's "no deviation from the meta-skills" rule. A simpler approach — `mkdir` the skill folder by hand, append the manifest entry by hand, paste a markdown file into `blueprints/` — is what the seed explicitly forbids. The whole point of this seed is that ad-hoc creation produced the Buffalo Exterminators run; ad-hoc scaffolding here would re-commit the same sin one layer up.

If the meta-skills turn out to be missing or broken, the simpler alternative is to stop and file a separate seed for the meta-skill repair, not to work around it. That escalation is cheaper than a hand-rolled skill that future maintainers will copy.

# Checklist

**Pre-work**
- [ ] Read `meta-create-blueprint/SKILL.md`. Capture inputs, target paths, frontmatter rules.
- [ ] Read `meta-create-skill/SKILL.md`. Capture inputs, target paths, frontmatter rules.
- [ ] Read `technical-seo-audit.md`. Capture phase header style, checkpoint syntax, handoff syntax, constraints block style.
- [ ] Read `test-audit-technical-seo/SKILL.md`. Capture metadata header style.
- [ ] Read `manifest.yaml`. Capture current shape.

**Blueprint creation**
- [ ] Invoke `meta-create-blueprint` with `name: backlink-portfolio-audit`, `workspace: seo`, `phases: [backlink-preflight, backlink-pull, backlink-analysis, backlink-review]`.
- [ ] Confirm the manifest entry registered (verify by listing through whatever interface `admin-select-blueprint` reads).
- [ ] Open the produced `backlink-portfolio-audit.md` and verify it parses against the same shape as `technical-seo-audit.md`.
- [ ] Set `checkpoint: true` on `backlink-preflight`. Set `checkpoint: true` and `actor: user` on `backlink-review`. Leave `backlink-pull` and `backlink-analysis` without checkpoints.
- [ ] Add stub handoff entries with input/output artifact names only. Do not write rule bodies.
- [ ] Leave the constraints block empty (the kits do not exist yet to bind constraints to).

**Skill creation**
- [ ] Invoke `meta-create-skill` with `name: test-audit-backlink-portfolio`.
- [ ] Confirm `SKILL.md` at root.
- [ ] Confirm `kit/`, `libraries/`, `scripts/`, `subroutines/`, `docs/` exist as empty subdirectories.
- [ ] If `meta-create-skill` did not create empty subdirectories, add `.gitkeep` to each so the structure is committable.

**Verification**
- [ ] Diff `.claude/skills/test-audit-backlink-portfolio/` directory listing against `.claude/skills/test-audit-technical-seo/` directory listing. The two should be identical at the top-level structure.
- [ ] Confirm no subroutines, no kit content, no library code, no scripts have been added.
- [ ] Confirm `technical-seo-audit` and its skill have not been edited.
- [ ] Confirm no consumer-project files were touched.

**Sign-off prerequisites**
- [ ] Both consultants agree the blueprint file shape matches `technical-seo-audit.md`.
- [ ] Both consultants agree the skill folder layout matches `test-audit-technical-seo`.
- [ ] User explicitly approves before I-draft begins.

## Rebuttal Addendum

Responding only to Codex's independent position. Codex's rebuttal addendum is still pending and was not read.

**Where Codex is right and my brief needs to update.**

1. **"Manifest registration" is path + frontmatter, not a list edit.** This is the biggest correction. My brief carried forward the seed's "manifest.yaml (or adjacent registry)" wording as if appending a `blueprints:` key were a live option. Codex went and read `.claude/hooks/infrastructure/blueprint-resolution.ts` and `admin-select-blueprint`, and the resolver discovers blueprints by scanning `.claude/workspaces/*/blueprints/*.md` and validating frontmatter against the workspace manifest's package roots. The current `manifest.yaml` is `name`, `scope`, `default_artifact_root`, `default_planning_root` — there is no `blueprints:` list to append to. Registration in this repo means: file exists at the right path, frontmatter declares the right workspace placement. I accept this fully. My brief should drop the "or adjacent registry" hedging and stop suggesting a `manifest.yaml` edit. If the synthesis plan retains a `manifest.yaml` checkbox at all, it should be "confirm no edit is required" rather than "append entry."

2. **Concrete frontmatter contract.** Codex named the exact shape: `name`, `version`, `type: blueprint`, `workspace_package: seo`, `workspace_scope: named`, `artifact_root: seo/`, `planning_root: .spec/workspaces/seo/`. My brief stayed at "use `meta-create-blueprint` and verify the output matches the reference." Codex's specificity is better and I accept it. The synthesis brief should pin these fields as part of the deliverable, not leave them implicit in "what the meta-skill produces."

3. **Phase skill dispatch needs `scope` values.** I did not address this. Codex correctly notes that three of the four phases use the same skill (`test-audit-backlink-portfolio`) and the fourth is `manual`, so dispatch needs unambiguous `scope` values — `setup`, `pull`, `analysis`, `review`. Without scope values, the executor has nothing to disambiguate which phase routine to run. I accept this and the synthesis checklist should add "set scope per phase."

4. **`meta-create-skill` default shape vs peer shape gap is real.** I assumed one invocation would produce the standard six-element layout. Codex inspected the meta-skill's actual output: `SKILL.md`, `scripts/.gitkeep`, `kit/quickref.md`, plus a QA rule-pack stub. `docs/`, `libraries/`, `subroutines/` are not part of the default scaffold. To match `test-audit-technical-seo` at the directory level, implementation has to add the missing folders explicitly with `.gitkeep`. My brief said "if the meta-skill does not create empty subfolders, add `.gitkeep` files" — that hedge is correct but Codex turned it into a definite gap. Accept it.

5. **Verification commands.** Codex named `bun run skills:scan --json` for skill discoverability and resolver-listing for blueprint discoverability. My brief said "list available blueprints through whatever interface `admin-select-blueprint` uses" — that gestures at the right thing but Codex's commands are concrete. Accept.

6. **`output-type: artifact` for the skill.** I did not specify this; Codex did. Accept.

**Where my position still stands.**

1. **"Read first, write nothing" pre-work order.** Codex implicitly does this via repo investigation but does not name it as a phase. Keep it explicit in the synthesis. Reading `meta-create-blueprint/SKILL.md` and `meta-create-skill/SKILL.md` end to end before any invocation is the cheap step that prevents drift.

2. **Stub-only handoffs.** Codex agrees with stubs over full schemas. Hold the line: artifact names only, no rule bodies, until [14] exists.

3. **Empty constraints block — partial concession.** I said empty until kits exist. Codex says "constraints explicit that this blueprint stops at audit collection, analysis, and user review; website-side remediation belongs elsewhere." I lean toward Codex on this. A one-line scope-stop constraint is cheap, signals intent to future maintainers, and does not hard-bind kits. Update my position to "constraints block contains the scope-stop assertion only; per-kit constraints are added by [02], [03], [11]."

4. **Escalation if meta-skills are broken.** Codex does not address this. Keep it: if `meta-create-blueprint` or `meta-create-skill` cannot produce the shape this issue requires, stop and file a separate seed for meta-skill repair rather than hand-rolling around them. The seed forbids deviation from the meta-skills, and that forbiddance has to have an escape hatch other than "do it by hand anyway."

**Where I want to push back on Codex.**

1. **`kit/quickref.md` preservation versus peer-shape match.** Codex says "preserve `kit/quickref.md` if the meta-skill creates it" and also says the final layout should match `test-audit-technical-seo`. These can conflict if the peer skill does not have `kit/quickref.md`. Resolve by inspection during implementation: if the peer has it, preserve it; if the peer does not, the meta-skill's default still wins because the meta-skill is the contract source and the peer skill should eventually conform. The synthesis should note the inspection step rather than pre-deciding.

2. **"QA rule-pack stub" as allowed side effect.** Codex flags that `meta-create-skill` may produce a QA rule-pack stub and treats it as an allowed meta-skill side effect. I want this called out as a verification line item, not assumed-allowed. If the rule-pack stub is named, located, and reasonable, fine. If it leaks content owned by later sub-issues (disavow rules in particular), it must be neutralised before merge. The synthesis checklist should require an inspection of any rule-pack output, not a blanket pass.

3. **Subroutine procedure stubs.** Codex says "do not create subroutine procedures in this issue." Agree on intent. But if `meta-create-skill` natively creates subroutine procedure stubs, that is a meta-skill scope problem to inspect, not a "do not invoke the meta-skill" problem. Inspect what the meta-skill produces; if it generates subroutine procedure files by default, neutralise or empty them rather than carrying procedure content this issue does not own.

**Net effect on the synthesis brief.**

The synthesis should:

- Drop the "manifest.yaml entry" framing entirely. Replace with "blueprint registration is path + frontmatter; verify discoverability via the resolver listing."
- Pin the frontmatter fields explicitly: `name`, `version`, `type: blueprint`, `workspace_package: seo`, `workspace_scope: named`, `artifact_root: seo/`, `planning_root: .spec/workspaces/seo/`.
- Add per-phase `scope` values: `setup`, `pull`, `analysis`, `review`.
- Add the explicit folder-gap step: after `meta-create-skill`, add `docs/`, `libraries/`, `subroutines/` with `.gitkeep` to reach peer-shape parity.
- Add the verification commands: resolver listing for blueprint discoverability; `bun run skills:scan --json` for skill discoverability.
- Replace "empty constraints block" with "scope-stop constraint only: audit collection, analysis, review — no remediation."
- Keep "read meta-skills first" as an explicit pre-work step.
- Keep the escalation rule: stop and file a meta-skill repair seed rather than hand-roll.
- Add inspection lines for `kit/quickref.md`, the QA rule-pack stub, and any subroutine procedure stubs the meta-skill produces.

I am downgrading my "match peer byte-for-byte" wording to "match peer at the top-level directory layout, with documented exceptions for meta-skill default content like `kit/quickref.md`." The meta-skill is the contract; the peer is a reference, not a hard target.

### Second-Round Rebuttal — Responding to Codex's Rebuttal

User explicitly requested a deeper debate round. This responds only to Codex's `## Rebuttal Addendum` in `codex.md`.

Codex's rebuttal carries four adjustments and one concession back toward me. Walking through each:

1. **"Manifest registration via resolver verification" — convergence, no fork.** Codex re-states the path + frontmatter + resolver-visibility framing. I already conceded this in my first-round rebuttal. We are aligned. The merged plan should treat this as settled.

2. **"Generated skill should not be metadata only" — concede framing.** Codex is right that my "SKILL.md at root with metadata only" wording was sloppy. The meta-skill's default `SKILL.md` includes validation checklist, quality criteria, and log content — that is the contract, not metadata only. What I actually meant was "no backlink-specific procedures, kit knowledge, libraries, scripts, or subroutine bodies beyond what `meta-create-skill` itself produces." Adopt Codex's framing in the synthesis: accept the meta-skill's standard whole-skill scaffold; the prohibition is on backlink-issue content, not on meta-skill default content.

3. **"One-shot invocation is a goal, not a hard invariant" — concede framing.** Codex is right that my first-round language about "fix the input, not the output" was too strict given that the requested peer-shape skeleton has a known gap against the `meta-create-skill` default. Adding `docs/`, `libraries/`, and `subroutines/` empty folders with `.gitkeep` is structural normalization to reconcile the requested scaffold shape with the meta-skill's default output, not a workaround. The merged plan should say: invoke each meta-skill once with correct inputs, then perform exactly one narrow normalization step to add the missing peer-shape folders with `.gitkeep`. Anything beyond that — editing produced content, second invocations, hand-written content in any leaf — remains forbidden.

4. **"Handoff stubs less specific than Claude's examples" — partial concession, partial hold.**
   - Codex is right that locking exact filenames (`manifest.json`, `raw/anchors.csv`) here pre-empts decisions owned by [14] and the data-pull/validator issues. Concede on filenames and extensions.
   - I hold on artifact *category* names. The blueprint stub needs to declare *what kind of thing* moves between phases, or the four phases have nothing concrete to depend on and [14]'s validator wiring will start from scratch. The merged plan should say: stubs name the phase-to-phase boundary and a single-line artifact category description (e.g., "phase manifest", "anchor inventory", "domain graph", "review packet") — no filenames, no extensions, no schema bodies, no rule logic. This gives [14] a stable hook surface without locking format decisions.
   - This is a softer pin than my first-round position and a tighter pin than Codex's "expected artifact category" alone. The merged plan can phrase it as "category label only, owned by this issue; everything else owned by later issues."

5. **Constraints block — Codex concedes back toward me, I accept the convergence.** In my first-round rebuttal I leaned toward Codex's "scope-stop assertion" wording. Codex's rebuttal now concedes that "constraints block should remain structural and effectively empty in this scaffold issue" because scope-stop wording risks turning the placeholder into premature owned content. I withdraw my half-concession and adopt Codex's revised position. The merged plan: blueprint `constraints:` section is a structural placeholder only; the scope-stop language ("audit collection, analysis, review — no remediation") lives in the issue plan and the `meta-create-skill` description input, not in the generated blueprint.

**Net effect after the second round.**

There are no real unresolved forks left. The merged plan converges on:

- Registration: path + valid frontmatter + resolver visibility. No `manifest.yaml` edit.
- Frontmatter pinned: `name`, `version: "1.0.0"`, `type: blueprint`, `workspace_package: seo`, `workspace_scope: named`, `artifact_root: seo/`, `planning_root: .spec/workspaces/seo/`.
- Phases: four — `backlink-preflight`, `backlink-pull`, `backlink-analysis` use `test-audit-backlink-portfolio` with scopes `setup`, `pull`, `analysis`. `backlink-review` uses `manual` with `actor: user` and scope `review`.
- Checkpoints: preflight true, review true + actor user, pull and analysis false.
- `subroutines:` omitted on every phase in this issue.
- Skill: `meta-create-skill` invoked once with `name: test-audit-backlink-portfolio`, `output-type: artifact`, and a description naming setup, pull, analysis, review. Default whole-skill scaffold accepted as-is.
- Folder normalization: add `docs/`, `libraries/`, `subroutines/` with `.gitkeep` to reach peer-shape parity. No content authored beyond `.gitkeep`.
- Handoff stubs: phase boundary + single-line artifact category label. No filenames, extensions, schemas, or rule bodies.
- Constraints block: structural placeholder. Scope-stop language stays in the issue plan and meta-skill description input.
- Verification: resolver listing for blueprint discoverability; `bun run skills:scan --json` for skill discoverability; `git --no-pager diff` inspection for unintended scope.
- Inspect-and-decide items: `kit/quickref.md` content, the QA rule-pack stub, any subroutine procedure stubs `meta-create-skill` produces. Allowed if they are meta-skill defaults; neutralized if they leak content owned by [02], [03], [05], [11], or [13].
- Escalation: if either meta-skill cannot produce the required shape, stop and file a meta-skill repair seed. Do not hand-roll.

Read-first pre-work, stub-only handoffs (with the category-label compromise above), and the meta-skill-repair escalation rule are all preserved. Synthesis is ready to write.

## Addendum Log

- 2026-04-29: Initial independent planning position written from the parent seed. No peer file read.
- 2026-04-29: Rebuttal addendum written against Codex's independent position. Codex's rebuttal addendum was not read. Material concessions: manifest registration is path+frontmatter not list-edit, frontmatter fields pinned, per-phase scopes added, folder-gap step explicit, verification commands named, scope-stop constraint accepted. Held: read-first pre-work, stub-only handoffs, escalation rule. Pushed back: peer-shape vs meta-skill-default conflict on `kit/quickref.md`, inspection of QA rule-pack and any procedure stubs.
- 2026-04-29: Second-round rebuttal written at user request, responding only to Codex's `## Rebuttal Addendum`. Conceded: "metadata only" framing for SKILL.md was wrong; "no second invocation" was too strict given peer-shape gap; folder normalization is allowed structural step; constraints block stays a structural placeholder (withdrawing first-round half-concession on scope-stop wording). Held partially: handoff stubs name a single-line artifact category label per boundary — softer than first-round filenames, tighter than Codex's category-only framing. No real forks remaining; phase ready for synthesis.
