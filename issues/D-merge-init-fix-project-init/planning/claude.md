# Position

`admin-project-init` is a convergence command, not a detector. Its job is to leave the repo in one well-defined terminal state: framework marker present in `CLAUDE.md`, and all three required Direct mode files present under `/.spec/`. The current Step 0 fails this contract because it treats a single artifact (the `<!-- TAMDOMA-FRAMEWORK` marker) as proof of the full terminal state, which silently rewards any partial setup with "Framework already configured".

The defect is not a missing validator; it is a category error. The skill uses the marker as a boolean "did init already run" flag when it should be using terminal-state equivalence: "is the repo currently in the shape init is supposed to produce." Marker presence is one bit of that shape, not the whole shape.

Terminal state for this skill should be the explicit conjunction:

- `CLAUDE.md` contains `<!-- TAMDOMA-FRAMEWORK`
- `/.spec/config.md` exists
- `/.spec/orchestrator/state.md` exists
- `/.spec/learnings/corrections.md` exists

Anything else is not terminal, regardless of which subset happens to be true. The skill also ships skeleton templates for all three files under `.claude/workflow/.spec-template/` (`config.md`, `orchestrator/state.md`, `learnings/corrections.md`), which means the framework already knows exactly what each missing piece should look like. That materially affects the drift decision: auto-repair is not "reconstructing user content from guesses", it is "copying framework-owned skeletons the framework already ships."

# Recommended Direction

Pick **auto-repair** with strict non-overwrite semantics, and replace Step 0 with a five-state classifier.

**1. Replace Step 0 with a pre-state classifier.**

Classify the repo into exactly one of five states before deciding what to do:

| State | Marker in `CLAUDE.md` | Required `/.spec/` files | Action |
| --- | --- | --- | --- |
| Fresh | absent | all absent | Full Direct mode bootstrap (existing behavior). |
| Terminal | present | all present | No-op. Report "Framework already configured". |
| Marker-only drift | present | any subset absent | Create only the missing required files. Preserve marker and existing files. |
| Structure-only drift | absent | any subset present | Add the marker to `CLAUDE.md`. Create only the missing required files. Preserve existing files. |
| Partial-structure drift | either | some present, some absent | Create only the missing required files. Add marker if absent. Preserve existing files. |

The classifier inspects five independent signals (one marker, three file paths, plus the existence of `CLAUDE.md` itself) and never short-circuits on one of them.

**2. Define terminal state as a postcondition, not a precondition check.**

Rewrite the skill so the success criterion is: "after this skill runs, the four terminal signals above are all true." That framing makes "Framework already configured" a valid report only when those signals are already all true on entry.

**3. Non-overwrite is non-negotiable.**

Auto-repair never overwrites an existing file. For each of the three required paths:

- If the file exists, keep it as-is and report "Already present: `<path>`."
- If the file is absent, create it from the matching `.claude/workflow/.spec-template/` skeleton and report "Created: `<path>`."

This makes the repair path safe against stale or user-edited files, and keeps the skill idempotent: running init twice on any state converges and then no-ops.

**4. Per-file diagnosis replaces the single "already configured" line.**

Every run emits one line per required artifact and one summary line. That is cheap to implement in the skill text and enormously improves operator trust: the user always knows exactly which pieces were present, which were created, and whether the marker was added. The existing "Framework already configured" string is preserved for the terminal case so existing user expectations still hold.

**5. Fold "Integration Mode" into the classifier.**

The current "Integration Mode" bullet block is a special case of structure-only or marker-only drift (no marker, no `/.spec/`) that happens to match the fresh-repo branch. After the classifier lands, it becomes a subcase of fresh or structure-only drift and does not need its own narrative section. Remove it to prevent future drift between the two branches.

**6. Explicit missing-`CLAUDE.md` error stays loud.**

The one case that should still fail loudly is `CLAUDE.md` not existing at all. `admin-project-init` does not own project `CLAUDE.md` creation (per current Step 0, "`CLAUDE.md` should already exist in repo"). If `CLAUDE.md` is absent, stop with a specific error naming that precondition. This is the loud-fail carve-out the planning brief leaves open, and it is the only one that earns it.

# Risks

- **Stale `/.spec/` from a prior framework version.** If a repo has `/.spec/config.md` left over from an older schema, non-overwrite keeps the stale file. That is the correct default — auto-repair must not silently clobber user-visible state — but the risk is that downstream skills may then read incompatible YAML. Mitigation: the per-file diagnosis reports the existing file, and a later `admin-*-migrate` skill can own version upgrades. This issue should not bundle schema migration.
- **Marker present on non-Tamdoma `CLAUDE.md`.** If a user copies a `CLAUDE.md` from another repo that happens to include the marker, structure-only drift would be misread as marker-only drift and we would create `/.spec/` under a project that may not expect it. Mitigation: this is already a risk in today's skill and is out of scope; the marker is defined as authoritative by the planning brief.
- **Auto-creating under a pre-existing `/.spec/` built by a non-framework tool.** If another tool already owns `/.spec/` (unlikely but possible), non-overwrite protects existing files, but we would still add our three files alongside. Mitigation: name the three files in the per-file diagnosis, and keep the preservation rule explicit in the skill so a future reader cannot be tempted to "clean up" siblings.
- **Marker injection into user `CLAUDE.md` under structure-only drift.** Adding the marker to an existing `CLAUDE.md` is a content edit, not a pure-create. Mitigation: constrain the edit to an append of the opening and closing marker block around existing content; the implementation phase decides the exact insertion shape. The planning contract only needs to say: marker is added without deleting existing `CLAUDE.md` content.
- **Regression on "Framework already configured" wording.** External workflows or docs may grep on that exact string. Mitigation: keep the string verbatim for the terminal-state case; add new strings only for the new drift-repair cases.

# Simpler Alternative

The simplest viable alternative is **strict loud-fail with named artifacts** instead of auto-repair:

- Replace Step 0 with the same classifier.
- On any drifted state, print a specific diagnosis naming which artifacts are missing and stop with a non-zero exit.
- User re-runs init with a `--repair` flag (new) or manually copies skeletons from `.claude/workflow/.spec-template/`.

Why I still prefer auto-repair:

- The three missing files are framework-owned skeletons the framework already ships. There is nothing to gain by making the user run a second command to paste them.
- Convergence is the skill's entire reason to exist. A loud-fail path would make `admin-project-init` the one "admin" skill that refuses to admin the one thing it owns.
- With strict non-overwrite semantics plus per-file diagnosis, auto-repair is observably safe: the user sees every created file named on the way out, and never loses existing content.

Loud-fail becomes attractive only if planning discovers that creating missing files could overwrite meaningful user content. Because we can guarantee non-overwrite, that condition is not triggered here.

# Checklist

## Terminal-state contract

- [ ] Rewrite the skill's success definition as: marker present AND all three required files present, on exit.
- [ ] State "Framework already configured" is emitted only when all four signals are true on entry.
- [ ] Add an explicit postcondition paragraph to `.claude/skills/admin-project-init/SKILL.md` naming the four signals.

## Pre-state classifier

- [ ] Replace Step 0 with a five-state classifier (Fresh, Terminal, Marker-only drift, Structure-only drift, Partial-structure drift).
- [ ] Each state maps to exactly one action: no-op, full bootstrap, or repair.
- [ ] Classifier inspects marker presence, `/.spec/config.md`, `/.spec/orchestrator/state.md`, `/.spec/learnings/corrections.md`, and existence of `CLAUDE.md` — five independent checks.
- [ ] Remove the standalone "Integration Mode" section and fold its behavior into the classifier.

## Drift handling

- [ ] Drifted states converge to terminal by creating only the missing required files.
- [ ] Existing required files are preserved byte-for-byte (non-overwrite).
- [ ] Missing required files are created from `.claude/workflow/.spec-template/` skeletons.
- [ ] If the marker is absent and `CLAUDE.md` exists, add the marker without removing existing content.
- [ ] If `CLAUDE.md` itself is absent, stop with a specific error naming that precondition.

## Target surface

- [ ] Limit edits to `.claude/skills/admin-project-init/SKILL.md` and, where needed, its rendered text that describes terminal state.
- [ ] Preserve the `--blueprint` deprecation block and its "root bootstrap must exist first" semantics.
- [ ] Preserve Direct mode as the default.
- [ ] Do not change the marker format.
- [ ] Do not change the required Direct mode file set.

## Reporting

- [ ] Emit one line per required artifact on every run: "Already present: `<path>`" or "Created: `<path>`".
- [ ] Emit one summary line per run: "Framework already configured" on terminal entry, or "Terminal state reached" after repair, or "Direct mode bootstrap complete" after fresh init.
- [ ] Keep the exact string "Framework already configured" for the terminal-entry case to avoid downstream regex regressions.

## Verification

- [ ] Fresh repo (no marker, no `/.spec/`): bootstrap creates marker + three files; prints three "Created" lines and the bootstrap summary.
- [ ] Terminal repo (marker + three files): no filesystem changes; prints three "Already present" lines and the terminal summary.
- [ ] Marker-only drift (marker present, `/.spec/` empty or missing): creates only the missing files; does not re-add or touch the marker; does not report "Framework already configured".
- [ ] Structure-only drift (no marker, `/.spec/` files present): adds marker to `CLAUDE.md` without deleting content; creates only missing required files; preserves existing files.
- [ ] Partial-structure drift (two of three files present): creates only the one missing file; preserves the two existing files; marker preserved or added as needed.
- [ ] `CLAUDE.md` absent: fails loudly with a specific error.
- [ ] Skill text explicitly states the terminal-state postcondition.

## Preservation constraints

- [ ] Existing `/.spec/` files are never overwritten.
- [ ] Existing `CLAUDE.md` content is never deleted.
- [ ] No new required files are added to Direct mode.
- [ ] No app-local remediation appears in the framework skill.
- [ ] No separate health-checker skill is introduced.

## Rebuttal Addendum

Codex and I converge on the core planning decision: terminal state is the conjunction of marker plus the three required Direct mode files, auto-repair is the right drift strategy, "Framework already configured" is reserved for the terminal case, the repair must be additive and non-overwriting, and scope stays on `.claude/skills/admin-project-init/SKILL.md`. The synthesized plan should treat those as settled.

Where Codex's position needs to be extended before synthesis:

**1. State classification should be named, not collapsed.**

Codex uses three states: terminal, fresh, drifted. That is enough to pick the *action branch*, because every drifted state maps to auto-repair. But Codex's own checklist has to re-enumerate five concrete drift shapes ("marker present and one required `/.spec/` file missing", etc.) precisely because "drifted" is too coarse to verify against. Naming all five states explicitly in `plan.md` — Fresh, Terminal, Marker-only drift, Structure-only drift, Partial-structure drift — costs one table and locks future maintainers out of re-introducing a one-bit check. Codex's 3-state framing and my 5-state framing are compatible; synthesis should keep the 5-state table as the authoritative classifier.

**2. Per-file diagnosis is the observability contract, not a nice-to-have.**

Codex proposes one summary line ("framework root control plane was repaired or initialized"). That is weaker than it needs to be. A user who runs init and sees only "repaired" cannot tell which of the three files was missing, whether the marker was added, or whether an existing file was preserved versus rewritten. Because non-overwrite semantics already force the implementation to inspect each path independently, the marginal cost of emitting one line per required artifact is zero. The plan should require per-file reporting ("Already present: `<path>`" or "Created: `<path>`") plus one summary line per run. This is also what makes the non-overwrite rule auditable after the fact.

**3. The skeleton source for auto-repair should be named in the plan.**

Codex's position does not cite `.claude/workflow/.spec-template/`, which already ships `config.md`, `orchestrator/state.md`, and `learnings/corrections.md` as framework-owned skeletons. That matters for two reasons. First, it closes the "where does the content come from" question at planning time instead of leaving it for implementation to rediscover. Second, it is the evidence that settles the auto-repair vs loud-fail choice: the repair does not synthesize content, it copies framework files the framework already owns. Synthesis should record the template path as the authoritative skeleton source.

**4. `CLAUDE.md`-absent is the one loud-fail carve-out and Codex's classification does not slot it anywhere.**

Codex's terminal/fresh/drifted split implicitly treats "no marker, no `/.spec/`" as fresh. But today's Step 0 is explicit that `CLAUDE.md` itself is a precondition ("something is wrong because `CLAUDE.md` should already exist"). `admin-project-init` does not own project `CLAUDE.md` creation, and the marker cannot be added to a file that does not exist. The synthesized plan should add `CLAUDE.md`-absent as an explicit precondition failure with a specific error naming that file, separate from the five repair states.

**5. "Integration Mode" becomes dead prose after the classifier lands.**

The current `.claude/skills/admin-project-init/SKILL.md` has a standalone "Integration Mode" section whose only bullet that actually distinguishes it — "detect missing `/.spec/`" — is exactly structure-only or fresh drift. Once the classifier owns that detection, keeping Integration Mode in the skill creates two parallel descriptions of the same behavior, which is the kind of duplication that lets the original defect regrow. Codex's plan is silent on this. Synthesis should require the section be deleted, not retained.

**6. Marker injection under structure-only drift needs an explicit preservation rule.**

Codex correctly identifies marker-absent / structure-present as drift and says the repair adds "missing marker and missing root files." That is directionally correct, but adding the marker is a content edit inside an existing `CLAUDE.md`, not a pure file create. The synthesized plan should state the preservation rule in one line: "When the marker is added to an existing `CLAUDE.md`, existing content is not deleted or reordered." Without that rule, a future implementation could legitimately read the brief and decide to rewrite the file from a template.

**7. One point from Codex I want to explicitly adopt.**

Codex's risk about "drifted turning into a general audit concept" is sharper than how I framed the same concern. The plan should name a hard boundary: this classifier checks the marker and the three named Direct mode root files, and nothing else. No workspace validation, no blueprint validation, no downstream subtree checks. This keeps the change small and prevents scope creep during implementation.

Net of the above, I still recommend auto-repair with strict non-overwrite. The deltas from Codex's position are: 5-state classifier instead of 3, per-file diagnosis instead of single summary, template path named, `CLAUDE.md`-absent as explicit loud-fail, "Integration Mode" deleted, and `CLAUDE.md` content preservation stated explicitly.

### Response to Codex's Rebuttal

The user requested a second rebuttal round. Codex's rebuttal accepts auto-repair, non-overwrite, template-based creation, and the `CLAUDE.md`-absent loud-fail. Three pushbacks remain: the 5-state classifier is too prescriptive, per-file reporting is too prescriptive, and deleting "Integration Mode" is too aggressive. I accept one of those, partially accept a second, and reject the third. All three lead to cleaner merges than Codex's rebuttal implies.

**Classifier: agreed as acceptance-criteria enumeration, not a mandated internal branch.**

Codex's concern is that a five-named-branch taxonomy could dictate implementation shape. That is a fair read of my wording, and I'll drop it. What the plan actually needs is the five terminal-signal combinations listed as verification cases in the acceptance criteria — which is exactly what Codex's own checklist already enumerates. The synthesized plan should specify: "These five terminal-signal combinations must each produce the correct behavior (fresh bootstrap, terminal no-op, repair three variants)", and stop there. The implementation is free to express that as a loop over the three required paths plus a marker check, a table, or named branches. This removes the perceived prescription without losing the verification coverage.

**Reporting: agreed for the terminal path, held for the repair path.**

Codex's argument that the defect is a false no-op, not insufficient logging, is correct for terminal runs. I'll narrow the ask: on terminal entry, the skill emits only the existing "Framework already configured" line — exact string preserved for downstream greps, no new per-file output required. On *repair* runs, per-file reporting is load-bearing for two reasons Codex's rebuttal does not address. First, non-overwrite semantics are only auditable if the skill says which files were preserved versus created; a generic "repaired or initialized" summary turns non-overwrite into a silent contract and reintroduces the same "single line is proof" failure mode the classifier was meant to kill. Second, the repair path is where the user needs diagnostic information — they just discovered their project was in an unexpected state. Codex's narrower rule ("must not print 'Framework already configured', and must report enough to show which required artifacts were missing or created") is substantively per-file reporting under a different name; synthesis should write it as per-file on the repair path and not reintroduce ambiguity.

**Integration Mode: the plan must forbid a second parallel behavior list; deletion vs cross-reference is implementation choice.**

Codex proposes requiring a shared pre-state check and leaving the narrative decision to implementation. That is the exact pattern that produced the original defect. Today's Integration Mode section is not explanation — it is a three-bullet behavior list ("Detect missing `/.spec/`", "Create minimal Direct mode structure", "Proceed with requested task") that describes exactly one branch of the classifier. Leaving two behavior lists in the same skill text, correctly gated or not, is how the marker-only short-circuit survived in the first place. The concession I'll make is softer than outright deletion: the plan requires that Integration Mode contain no independent behavior list, and implementation may satisfy that by deleting the section entirely or by replacing it with a one-line cross-reference to the classifier. Leaving the current three-bullet list in place under any gating is not acceptable; that is the failure mode we are explicitly here to fix.

**Merged deltas for synthesis:**

- Plan names the five terminal-signal cases as acceptance-criteria rows, not as a mandated internal branch taxonomy.
- Terminal-entry reporting is unchanged ("Framework already configured", exact string). Repair-path reporting is per-file ("Already present: `<path>`" or "Created: `<path>`") plus one summary line.
- Integration Mode may not contain an independent behavior list. Delete or reduce to cross-reference — implementation choice.
- All other points from the first rebuttal addendum stand: template path named as skeleton source, `CLAUDE.md`-absent as explicit loud-fail, marker injection preserves existing `CLAUDE.md` content, scope does not grow into general audit.

## Addendum Log

- 2026-04-23: Placeholder file created during seed import.
- 2026-04-23: Independent planning position drafted from `planning/plan.md` and live repo context (skill text and `.spec-template/` skeletons).
- 2026-04-23: Rebuttal addendum written against Codex's independent position in `planning/codex.md`; Codex's rebuttal addendum not read.
- 2026-04-23: Second rebuttal round added at user request — responded to Codex's rebuttal; conceded the 5-state classifier as branch prescription, narrowed per-file reporting to the repair path only, and softened "delete Integration Mode" to "no independent behavior list allowed".
