# Position

The planning synthesis is sound. The implementation plan inherits it cleanly. But the execution brief abstracts away three concrete invocation realities that, left implicit, will cause the first attempt to either halt or produce a stale artifact:

1. **Both meta-skills require a handoff JSON file as `$ARGUMENTS`.** They are not invoked with simple positional inputs. `meta-create-blueprint/SKILL.md` Step 0 says `HALT: MISSING_INPUT` if `$ARGUMENTS` is empty, and validates `$schema: handoff-v1` against the loaded JSON. Same contract on `meta-create-skill/SKILL.md` ("Startup Contract" section). Workstream A's "read meta-skills end to end" implicitly catches this, but the brief never names handoff-JSON authoring as a deliverable artifact of pre-work. It must be — drafting two handoff JSON files (`handoff-blueprint.json`, `handoff-skill.json`) is the first writable step.

2. **`meta-create-skill` requires `process-steps` (5-10 items) and `validation-checks` (3+ items) as required inputs.** The planning brief described skill creation as `name: test-audit-backlink-portfolio`, `output-type: artifact`, plus a description. That triple is not a sufficient handoff. Without `process-steps` and `validation-checks`, the meta-skill halts or generates placeholders that fail its own Placeholder Gate. The implementer has to compose both arrays in a way that satisfies the meta-skill's input schema *without* authoring backlink-specific procedure bodies that issues [02], [03], [05], [11], or [13] own. This is a real input-design step that the brief does not pin.

3. **`meta-create-blueprint` runs Skill Sufficiency Analysis (Step 3) at invocation time.** It searches `/.claude/skills/*/[prefix]-[skill-name]/SKILL.md`, retrieves the manifest, scores phase-skill fit, and writes a `Skill Gap Analysis` section into the produced blueprint. If `test-audit-backlink-portfolio` does not exist when `meta-create-blueprint` runs, the produced blueprint will carry a "Missing — High priority" entry for that skill in its Gap Analysis section *forever* (or until the blueprint is regenerated). Workstream B before Workstream D is the wrong order. Swap them: create the skill first (D), then create the blueprint (B). The blueprint then sees the skill as `Status: Exists, Confidence: High` and the Gap Analysis section is empty.

Outside those three corrections, the brief's core stance — meta-skills are the contract source, exactly one normalization step (`.gitkeep` × 3), zero hand-rolling, escalation rather than workaround on failure — is correct and I do not propose to weaken it.

# Recommended Direction

Eight phases, in order. Each phase's exit gate is concrete and verifiable.

**Phase 1: Read first, draft handoff JSON, write nothing to the framework.**

- Read `meta-create-blueprint/SKILL.md` (already done in this position). Capture: required inputs (`name`, `description`, `phases`, `handoffs`, `checkpoints`, `prerequisites`), placement metadata contract (Step 2.1), frontmatter phase contract (Step 4), schema validation target (`/.claude/schemas/blueprint.schema.yaml`), slug uniqueness halt (Step 1).
- Read `meta-create-skill/SKILL.md`. Capture: required inputs (`name`, `description`, `output-type`, `process-steps`, `validation-checks`), Universal Rules ("Every generated skill includes `scripts/.gitkeep` and `kit/quickref.md`"), Placeholder Gate, Final Verification chain (`bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`).
- Read `.claude/workspaces/seo/blueprints/technical-seo-audit.md` for reference frontmatter, phase syntax, handoff syntax, constraints section style.
- Read `.claude/skills/test-audit-technical-seo/SKILL.md` and the directory listing for peer top-level layout.
- Read `.claude/workspaces/seo/manifest.yaml`. Confirm shape: package metadata only, no `blueprints:` list.
- Read `.claude/hooks/infrastructure/blueprint-resolution.ts` for the scan-and-validate contract.
- Glob `.claude/workspaces/*/blueprints/backlink-portfolio-audit.md` — must be empty (slug-uniqueness halt protection).
- Glob `.claude/skills/test-audit-backlink-portfolio` — must be absent.
- Draft `handoff-skill.json` to a scratch path (e.g., `.claude/handoffs/scratch/backlink-skill-handoff.json` or `/tmp/`). Required fields documented in Phase 4 below.
- Draft `handoff-blueprint.json` to a scratch path. Required fields documented in Phase 5 below.

Exit gate: both meta-skill SKILL.md files read end to end; both handoff JSON files drafted; no framework files modified.

**Phase 2: Pre-flight verification of the meta-skills themselves.**

- Confirm `bun` is on PATH (`bun --version`). The meta-skill's Final Verification depends on it.
- Run `bun run skills:scan --json` against the current state. Capture the baseline. Both audits will be missing from this baseline; that is expected.
- Confirm `meta-create-blueprint` and `meta-create-skill` are themselves scan-clean. If either meta-skill is broken in the current scan, escalate per Workstream G immediately.

Exit gate: Bun toolchain available; baseline scan clean; meta-skills scan-clean.

**Phase 3: Create the skill first (Workstream D), then verify default scaffold.**

- Invoke `meta-create-skill` with `$ARGUMENTS` pointed at `handoff-skill.json`.
- Verify the produced folder at `.claude/skills/test-audit-backlink-portfolio/`.
- Confirm exactly the meta-skill default scaffold landed: `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, plus any `libraries/` files the meta-skill produces by default. The Universal Rule guarantees `SKILL.md` and `kit/quickref.md` and `scripts/.gitkeep`. Anything else is meta-skill default contract and is preserved as-is.
- Read every produced file. Apply leakage rule (see Phase 4 below).
- If leakage requires more than line-level deletes (i.e., the meta-skill generated entire procedure bodies with backlink-specific procedure logic), escalate per Workstream G — this is a meta-skill scope problem.

Exit gate: skill folder exists; default scaffold inspected; any leakage neutralized via line-level deletes; or escalation filed.

**Phase 4: Skill input design (the brief's invisible required step).**

The planning brief did not pin `process-steps` or `validation-checks` content. My recommendation is structure-naming only:

- `process-steps` (5 items, structural):
  1. "Read handoff JSON; resolve workspace and audit target."
  2. "Execute setup phase per blueprint dispatch."
  3. "Execute pull phase per blueprint dispatch."
  4. "Execute analysis phase per blueprint dispatch."
  5. "Hand off to manual review per blueprint."

- `validation-checks` (3 items, structural):
  1. "Skill folder layout matches `test-audit-technical-seo` at the top level."
  2. "All four phase scopes (`setup`, `pull`, `analysis`, `review`) are referenced by the parent blueprint."
  3. "No procedure bodies have been authored at this scaffold stage."

- `description` (one sentence, structural): "Audit skill scaffold dispatching backlink-portfolio audits across setup, pull, analysis, and review phases under the seo workspace."

These pass the meta-skill's input schema without naming any backlink-specific procedure step (Ahrefs scrape, anchor classification, disavow rule, etc.). If any phrase I wrote in these arrays drifts toward procedure-naming, edit it to structure-naming before invocation. This is a content judgment that needs to be made before the meta-skill runs.

**Leakage detection rule.** A produced file is "leaking" if it names backlink-specific procedure that this issue does not own — concretely, any of these tokens beyond name/description: `Ahrefs`, `Majestic`, `Moz`, `Domain Authority`, `Page Authority`, `disavow`, `anchor classification`, `referring domain`, `link velocity`, `link equity`, `outreach`, `link building`, `negative SEO`, `DA/PA`, `toxicity score`. If any produced file (`kit/quickref.md`, QA rule-pack stub, libraries) contains these tokens beyond a structural mention, neutralize via line-level delete.

**Phase 5: Blueprint input design.**

- `name`: `backlink-portfolio-audit`
- `description`: "Four-phase backlink portfolio audit scaffold (setup, pull, analysis, review) under the seo workspace; subroutine bodies populated by later sub-issues."
- `version`: `"1.0.0"` (explicit, even though defaultable)
- `phases` (4 items, no `subroutines:` key on any phase):
  1. `{number: 1, name: backlink-preflight, purpose: "Workspace and target preflight checks", skill: test-audit-backlink-portfolio, scope: setup, checkpoint: true, output-type: artifact, deliverable-path: "seo/<artifact-id>/preflight/"}`
  2. `{number: 2, name: backlink-pull, purpose: "Backlink data pull from configured sources", skill: test-audit-backlink-portfolio, scope: pull, checkpoint: false, output-type: artifact, deliverable-path: "seo/<artifact-id>/pull/"}`
  3. `{number: 3, name: backlink-analysis, purpose: "Aggregation and graph analysis of pulled data", skill: test-audit-backlink-portfolio, scope: analysis, checkpoint: false, output-type: artifact, deliverable-path: "seo/<artifact-id>/analysis/"}`
  4. `{number: 4, name: backlink-review, purpose: "User-facing review of analysis output", skill: manual, scope: review, checkpoint: true, actor: user, output-type: artifact, deliverable-path: "seo/<artifact-id>/review/"}`
- `handoffs` (3 items, single-line artifact category labels per the planning compromise):
  1. `{from: backlink-preflight, to: backlink-pull, artifact-category: "phase manifest", validation: ["category present"]}`
  2. `{from: backlink-pull, to: backlink-analysis, artifact-category: "anchor inventory", validation: ["category present"]}`
  3. `{from: backlink-analysis, to: backlink-review, artifact-category: "domain graph", validation: ["category present"]}`
- `checkpoints` (2 items): one on preflight (system-actor), one on review (user-actor with approve/reject actions).
- `prerequisites`: skill `test-audit-backlink-portfolio`, workspace `seo`, `.spec/workspaces/seo/` planning root. No external services, no API keys, no fixtures (those are issue [13]).
- Placement metadata (per Step 2.1): `workspace_package: seo`, `workspace_scope: named`, `artifact_root: seo/`, `planning_root: .spec/workspaces/seo/`.

The `validation: ["category present"]` array on each handoff is the minimum to satisfy the meta-skill's "2-4 validation criteria" rule without locking in schema bodies. If the meta-skill rejects this as too thin, replace with `["category present", "boundary acknowledged"]`. This is a meta-skill-input judgment to make at invocation time.

**Phase 6: Invoke meta-create-blueprint, then verify produced output.**

- Invoke `meta-create-blueprint` with `$ARGUMENTS` pointed at `handoff-blueprint.json`.
- Verify produced file at `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`.
- Verify frontmatter exactly matches the pinned contract (`name`, `version: "1.0.0"`, `type: blueprint`, `workspace_package: seo`, `workspace_scope: named`, `artifact_root: seo/`, `planning_root: .spec/workspaces/seo/`).
- Verify the four phases are present with the pinned skills, scopes, and checkpoints; verify `subroutines:` is omitted on every phase (per "A phase that delegates target choice MUST omit the `subroutines:` key entirely").
- Verify the `Skill Gap Analysis` section reports `Status: Exists` for `test-audit-backlink-portfolio` (proving the order swap worked).
- Verify the meta-skill did not insert auto `test-verify` phases (Step 4.5). The four-phase shape must remain four phases. If a fifth phase appeared, escalate.
- Verify `.claude/workspaces/seo/manifest.yaml` is byte-identical to its pre-implementation state (this is the registration-mechanism verification).

Exit gate: blueprint produced, frontmatter pinned, four phases preserved, gap analysis clean, manifest unchanged.

**Phase 7: Folder normalization (Workstream E).**

- `touch .claude/skills/test-audit-backlink-portfolio/docs/.gitkeep`
- `touch .claude/skills/test-audit-backlink-portfolio/libraries/.gitkeep`
- `touch .claude/skills/test-audit-backlink-portfolio/subroutines/.gitkeep`
- Diff the new skill's top-level listing against `test-audit-technical-seo`. Both must show `SKILL.md`, `docs/`, `kit/`, `libraries/`, `scripts/`, `subroutines/` at the top level.

Note: the meta-skill itself produces `libraries/*.md` files for skills with library dependencies declared. If the meta-skill produces a `libraries/` folder with content, the `.gitkeep` for `libraries/` is redundant — skip it in that case. The decision rule is "add `.gitkeep` only to genuinely empty folders to keep them committable."

Exit gate: top-level layout matches peer; only structurally-needed `.gitkeep` files added (1-3 of them depending on meta-skill default).

**Phase 8: Final verification and commit.**

- Run `bun run skills:scan --json`. Confirm new skill accepted with no errors. Confirm baseline skills (including `test-audit-technical-seo` and the meta-skills) still pass.
- Invoke `admin-select-blueprint` (or run the resolver listing directly) and confirm `backlink-portfolio-audit` appears alongside `technical-seo-audit`.
- Run `git --no-pager diff` and `git status --short`. Confirm the diff contains only:
  - The new blueprint file at `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`
  - The new skill folder at `.claude/skills/test-audit-backlink-portfolio/`
  - 1-3 `.gitkeep` files (per Phase 7)
  - Any meta-skill execution log under `/.spec/meta/logs/` (this is meta-skill default contract output, expected and preserved)
  - The handoff JSON scratch files if they landed under a tracked path (move them out before commit if so)
- Confirm `technical-seo-audit.md` and `test-audit-technical-seo/` are byte-identical to HEAD.
- Confirm no consumer-project file outside `.claude/` was touched.
- Single atomic commit. Pure additive change. No rollback path needed because no existing behavior changes.

Exit gate: all five verification checks green; one commit landed; ready for `check-issue`.

# Risks

Severity-ordered. Each risk has a concrete mitigation tied to the phases above.

1. **Skill input design pre-empts later sub-issues.** (Severity: high.) The `process-steps` and `validation-checks` arrays I draft for the skill could leak procedure-naming that issues [02]/[03]/[05]/[11]/[13] own. **Mitigation:** Phase 4's structure-naming rule. Specifically: every line in `process-steps` and `validation-checks` must describe shape (phase name, output type, dispatch boundary) not procedure (algorithm name, library API, classification rule, scoring threshold). Apply the leakage detection token list from Phase 4 to my drafted arrays before invocation, not just to meta-skill output.

2. **meta-create-blueprint inserts auto `test-verify` phases.** (Severity: high.) Step 4.5 says the meta-skill may insert verification sub-phases automatically when it judges output as lossy or fidelity-sensitive. The four-phase shape is a synthesis-locked decision. A fifth auto-inserted phase breaks the contract. **Mitigation:** Phase 6 verification step explicitly checks phase count. If the meta-skill inserts a verify phase, escalate via Workstream G — the planning synthesis did not authorize a fifth phase, and we should not paper over the disagreement by accepting one.

3. **meta-create-skill's `kit/quickref.md` content is unknown until inspected.** (Severity: medium.) The Placeholder Gate guarantees no `TODO` markers, but it does not guarantee neutral content. The meta-skill generates quickref guidance from the description and process-steps inputs. If my description or process-steps phrasing drifts toward procedure-naming, the quickref will reflect that. **Mitigation:** Phase 4 input design rule. Plus Phase 3 inspection step with the leakage-token rule.

4. **Order assumption: D before B may itself be wrong on a constraint I haven't seen.** (Severity: medium.) I am proposing the order swap based on Skill Sufficiency Analysis behavior. If `meta-create-blueprint` has a hidden dependency that requires the blueprint to land first (e.g., the blueprint creates the workspace's `.spec/` planning root, which `meta-create-skill` then expects), my order is wrong. **Mitigation:** Phase 1's pre-work read of both meta-skills end to end is supposed to surface this. If pre-work shows a B-before-D dependency, fall back to the planning brief's order and accept the stale Gap Analysis section as the known cost.

5. **Slug uniqueness halt across all workspace packages.** (Severity: medium.) `meta-create-blueprint` Step 1 says "HALT if the same blueprint slug already exists in **any** workspace package." The planning brief only checks `.claude/workspaces/seo/blueprints/`. **Mitigation:** Phase 1's glob `.claude/workspaces/*/blueprints/backlink-portfolio-audit.md` catches all packages.

6. **Handoff JSON scratch paths.** (Severity: low.) If the implementer drops handoff JSON files into a tracked path, they show up in the diff and pollute the commit. **Mitigation:** Phase 1 puts them under `.claude/handoffs/scratch/` (gitignored if such a path exists) or `/tmp/`. Phase 8's `git status` check catches any accidental tracked files.

7. **Bun unavailable on the implementer's environment.** (Severity: low.) Both meta-skills' Final Verification chains require `bun`. **Mitigation:** Phase 2's `bun --version` precheck. If absent, escalate before invoking either meta-skill. Bun is the framework's build tool, so its absence is itself a framework setup gap, not a workaround target.

8. **`subroutines/.gitkeep` may interfere with later sub-issue subroutine creation.** (Severity: low.) Issues [04] through [13] populate `subroutines/` with phase, prep, batch, finalize, planning, validation procedure files. A bare `.gitkeep` shouldn't block that — `git add` of the new files plus the existing `.gitkeep` works fine. **Mitigation:** None needed unless a later sub-issue's tooling refuses to coexist with `.gitkeep` markers, which is itself a separate problem to surface there.

# Simpler Alternative

There isn't a simpler alternative that satisfies the seed's "no deviation from the meta-skills" rule. The whole point of this scaffold issue is that the meta-skills are the contract source. The naive simpler path — `Write` a blueprint markdown directly, `mkdir` the skill folders, paste a SKILL.md template — is exactly what the planning synthesis forbids.

If anything, the *simpler* execution path is to escalate at the first failure rather than to attempt a workaround. Workstream G is a feature, not a fallback. If `meta-create-blueprint` halts on input validation, fix the input; if it produces a malformed blueprint, file a meta-skill repair seed; if it cannot be made to produce the contract shape at all, stop the entire issue and unblock at the meta-skill repair level. The same applies to `meta-create-skill`. The cost of escalating is one extra issue file. The cost of hand-rolling is permanent contamination of the framework's "how blueprints came into being" audit trail.

The only real alternative is **execution order**: D-before-B (my recommendation) versus B-before-D (the planning brief's order). I am proposing the swap. If pre-work surfaces evidence the planning brief's order was correct on grounds I haven't seen, fall back to the brief's order and accept the cost (a stale Gap Analysis section in the produced blueprint, regenerable by re-invoking the meta-skill once the skill exists). That fallback is itself simple and safe.

# Checklist

**Phase 1 — Pre-work (no framework writes).**
- [ ] Read `meta-create-blueprint/SKILL.md` end to end. Capture handoff-JSON contract, required inputs, placement metadata contract, schema validation target.
- [ ] Read `meta-create-skill/SKILL.md` end to end. Capture handoff-JSON contract, required inputs (especially `process-steps` and `validation-checks`), Universal Rules, Placeholder Gate, Final Verification chain.
- [ ] Read `.claude/workspaces/seo/blueprints/technical-seo-audit.md` for reference frontmatter and phase syntax.
- [ ] Read `.claude/skills/test-audit-technical-seo/SKILL.md` for peer metadata header.
- [ ] Read `.claude/workspaces/seo/manifest.yaml` to confirm no `blueprints:` list.
- [ ] Read `.claude/hooks/infrastructure/blueprint-resolution.ts` to confirm scan-and-validate contract.
- [ ] Glob `.claude/workspaces/*/blueprints/backlink-portfolio-audit.md` — confirm absent in all packages.
- [ ] Glob `.claude/skills/test-audit-backlink-portfolio` — confirm absent.
- [ ] Draft `handoff-skill.json` to a scratch path. Apply Phase 4 input design rules.
- [ ] Draft `handoff-blueprint.json` to a scratch path. Apply Phase 5 input design rules.

**Phase 2 — Pre-flight.**
- [ ] `bun --version` confirms Bun on PATH.
- [ ] `bun run skills:scan --json` baseline run is clean.
- [ ] `meta-create-blueprint` and `meta-create-skill` themselves are scan-clean.
- [ ] If any of the above fails, escalate per Workstream G before invoking either meta-skill.

**Phase 3 — Create skill (Workstream D, ahead of B).**
- [ ] Invoke `meta-create-skill` with `$ARGUMENTS` pointed at `handoff-skill.json`.
- [ ] Verify folder at `.claude/skills/test-audit-backlink-portfolio/`.
- [ ] Verify default scaffold: `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`. Plus any `libraries/*.md` the meta-skill produces by default.
- [ ] Read every produced file. Apply leakage-token rule.
- [ ] Neutralize any backlink-specific leakage via line-level deletes only; document in addendum log.
- [ ] If leakage requires more than line-level deletes, escalate per Workstream G.

**Phase 4 — Skill input rules (applied during Phase 1 drafting).**
- [ ] `process-steps` (5 items) name shape only: handoff load, four phase dispatches, manual review handoff. No procedure naming.
- [ ] `validation-checks` (3 items) name structure only: layout match, scope referencing, no procedure bodies.
- [ ] `description` (one sentence) describes shape, not procedure.
- [ ] Drafted arrays pass the leakage-token check before invocation.

**Phase 5 — Blueprint input rules (applied during Phase 1 drafting).**
- [ ] `name: backlink-portfolio-audit`. `description` 20+ chars, structural only.
- [ ] `version: "1.0.0"` explicit.
- [ ] Four phases with the pinned (number, name, skill, scope, checkpoint, output-type, deliverable-path) tuples; `actor: user` only on review.
- [ ] No `subroutines:` key on any phase.
- [ ] Three handoffs with single-line artifact-category labels: "phase manifest", "anchor inventory", "domain graph". Validation arrays minimal.
- [ ] Two checkpoints: preflight (system) and review (user with approve/reject).
- [ ] `prerequisites`: skill, workspace, planning root only.
- [ ] Placement metadata: `workspace_package: seo`, `workspace_scope: named`, `artifact_root: seo/`, `planning_root: .spec/workspaces/seo/`.

**Phase 6 — Create blueprint (Workstream B, after D).**
- [ ] Invoke `meta-create-blueprint` with `$ARGUMENTS` pointed at `handoff-blueprint.json`.
- [ ] Verify file at `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`.
- [ ] Verify frontmatter pinned exactly.
- [ ] Verify four phases preserved; no auto-inserted `test-verify` phase. If a fifth phase appeared, escalate.
- [ ] Verify `subroutines:` omitted on every phase.
- [ ] Verify `Skill Gap Analysis` section reports the audit skill as `Status: Exists, Confidence: High`.
- [ ] Verify `.claude/workspaces/seo/manifest.yaml` is byte-identical to HEAD.

**Phase 7 — Folder normalization (Workstream E).**
- [ ] `docs/.gitkeep` added if `docs/` is otherwise empty.
- [ ] `libraries/.gitkeep` added only if the meta-skill did not produce `libraries/*.md` content.
- [ ] `subroutines/.gitkeep` added.
- [ ] Top-level listing matches `test-audit-technical-seo` (`SKILL.md`, `docs/`, `kit/`, `libraries/`, `scripts/`, `subroutines/`).

**Phase 8 — Final verification and commit.**
- [ ] `bun run skills:scan --json` accepts the new skill; existing skills still pass.
- [ ] `admin-select-blueprint` resolver lists `backlink-portfolio-audit` alongside `technical-seo-audit`.
- [ ] `git --no-pager diff` shows only the expected paths (new blueprint, new skill folder, 1-3 `.gitkeep` files, meta-skill log under `/.spec/meta/logs/`).
- [ ] `technical-seo-audit.md` and `test-audit-technical-seo/` byte-identical to HEAD.
- [ ] No consumer-project file outside `.claude/` touched.
- [ ] Handoff JSON scratch files removed or kept out of the tracked diff.
- [ ] One atomic commit lands the additive change.

**Workstream G — Escalation gate (any phase).**
- [ ] If `meta-create-blueprint` halts on input validation: fix input first; if it cannot be made to accept the pinned contract, file separate seed for meta-skill repair.
- [ ] If `meta-create-blueprint` produces malformed frontmatter: file separate seed.
- [ ] If `meta-create-blueprint` inserts unauthorized `test-verify` phases: file separate seed.
- [ ] If `meta-create-skill` produces backlink-specific procedure bodies that cannot be neutralized via line-level deletes: file separate seed.
- [ ] If the resolver cannot discover the new blueprint despite valid frontmatter: file separate seed for resolver repair.
- [ ] If `bun run skills:scan --json` rejects meta-skill default output: file separate seed.
- [ ] In all G cases: do not hand-roll the affected output. Escalation is the contract.

**Sign-off prerequisites.**
- [ ] All eight phases green.
- [ ] No Workstream G escalation pending.
- [ ] `check-issue` ready to run.

## Rebuttal Addendum

Responding only to Codex's independent implementation position. Codex's rebuttal addendum is still pending and was not read.

**Strong convergence — no fork.**

Codex and I independently reached the same answer on three high-stakes implementation deltas to the planning brief:

1. **D-before-B execution order.** Both positions independently identified that `meta-create-blueprint` runs Skill Sufficiency Analysis at invocation time, and that the produced blueprint will carry a stale `Status: Missing` Gap Analysis section if the audit skill does not exist when the blueprint is generated. Both prescribe creating the skill first, then the blueprint. Two independent reads of the same evidence converging on the same fix is high-evidence agreement.

2. **Both meta-skills are handoff-driven.** Both positions independently identified the `$ARGUMENTS` → `handoff-v1` JSON contract on both meta-skills. Both name "draft handoff JSON files" as a required pre-work artifact rather than a loose natural-language invocation.

3. **`process-steps` and `validation-checks` are required inputs the planning brief glossed.** Both positions independently flagged that `meta-create-skill` requires these arrays. Both prescribe structural-only content (no procedure naming) to avoid pre-empting issues [02], [03], [05], [11], [13]. Codex frames this as "neutral scaffold wording"; I framed it with token-level rules. The intent is the same.

These three convergences are settled. Synthesis can absorb them as decided.

**Where Codex is right and my position needs to update.**

1. **QA rule-pack side effect lands outside the new skill folder.** Codex's biggest correction. The meta-skill's documented side effect writes `.claude/skills/test-audit-deliverable/libraries/rules/[category].md`, not anything inside the new skill. I verified by reading `meta-create-skill/subroutines/phases/whole-skill-default.md` line 462: `**Rule Pack Path:** /.claude/skills/test-audit-deliverable/libraries/rules/[category].md`. For our skill (prefix `test`, category `testing`), this lands at `.claude/skills/test-audit-deliverable/libraries/rules/testing.md` — which already exists alongside seven other category files. The meta-skill *appends or updates* it.

   This contradicts both my Phase 8 diff acceptance list and the implementation plan's regression checklist item 4 (`No file outside .claude/workspaces/seo/blueprints/ and .claude/skills/test-audit-backlink-portfolio/ has been modified by this issue`). That regression rule, as written, would block the meta-skill's documented default contract output. Both my checklist and the plan's need to update to:

   - Accept a write to `.claude/skills/test-audit-deliverable/libraries/rules/testing.md` *if* the appended stub is generic (no backlink-specific procedure tokens).
   - Diff-accounting must include this path explicitly.
   - The regression checklist must constrain the *content* of the appended stub, not forbid the write.

   I fully accept this. My Phase 8 list ("the diff contains only the new blueprint, the new skill folder, 1-3 `.gitkeep` files, meta-skill log under `/.spec/meta/logs/`") is incomplete and needs the eighth item: `.claude/skills/test-audit-deliverable/libraries/rules/testing.md` (appended).

2. **Pre-work read list is incomplete.** Codex names three deeper reads I omitted:
   - `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md` — this is where the QA rule-pack side effect is documented; reading it would have caught the side effect I missed.
   - `.claude/workspaces/global/blueprints/_template.md` — `meta-create-blueprint` reads this template at Step 2 and rejects shadowed copies; pre-work confirms its presence and shape.
   - `.claude/schemas/blueprint.schema.yaml` — `meta-create-blueprint` Step 6 validates against this schema; pre-work captures the contract the produced file must satisfy.

   All three are correct deeper reads. My Phase 1 should add them.

3. **Resolver listing via direct Bun call.** Codex frames blueprint-discovery verification as "a minimal Bun call into `.claude/hooks/infrastructure/blueprint-resolution.ts`". My Phase 8 said "invoke `admin-select-blueprint` (or run the resolver listing directly)". Codex's framing is cleaner because it bypasses the `admin-select-blueprint` skill (which has its own runtime surface) and exercises the resolver itself. Adopt as the primary verification path; `admin-select-blueprint` remains a secondary smoke test.

4. **`workspace:` field defensiveness.** Codex's Risk 4 names a real concern I missed: peer skill uses `workspace: testing` while the meta-skill prefix convention is `test`. The right stance is "do not hand-edit; let the meta-skill default win; let `bun run skills:scan --json` arbitrate." Adopt this stance. If scan rejects the generated value, escalate per Workstream G — the conflict belongs to the meta-skill or scan tooling, not to this issue's hand-editing.

**Where my position holds against Codex.**

1. **Auto-inserted `test-verify` phase risk.** My Risk 2 calls out that `meta-create-blueprint` Step 4.5 may insert verification sub-phases automatically when it judges output as lossy or fidelity-sensitive. Codex's position does not address this. The four-phase shape is a synthesis-locked decision; an auto-inserted fifth phase breaks the contract. The merged plan must verify phase count after invocation (Phase 6 in my brief) and escalate if a fifth phase appears. Hold.

2. **Concrete leakage detection token list.** Codex says "inspect for backlink-specific leakage" but does not pin what counts. My Phase 4 lists explicit tokens: `Ahrefs`, `Majestic`, `Moz`, `Domain Authority`, `Page Authority`, `disavow`, `anchor classification`, `referring domain`, `link velocity`, `link equity`, `outreach`, `link building`, `negative SEO`, `DA/PA`, `toxicity score`. The token list is an executable filter; "inspect for leakage" is a judgment call that varies between implementers. Hold.

3. **Slug uniqueness check across all workspace packages.** `meta-create-blueprint` Step 1 explicitly says "HALT if the same blueprint slug already exists in **any** workspace package." Codex's checklist item ("Confirm no existing `.claude/workspaces/*/blueprints/backlink-portfolio-audit.md`") matches my glob in shape, but my Risk 5 names the cross-package halt explicitly. Hold the explicit framing in synthesis so the implementer knows *why* the glob spans `*` rather than just `seo`.

4. **Bun precheck (Phase 2).** Codex relies on the meta-skill's own Final Verification chain to catch a Bun-absence problem. My Phase 2 adds a `bun --version` precheck before either meta-skill runs. The cost of the precheck is one shell command. The cost of a Bun-absence failure deep inside `meta-create-skill` Final Verification is debugging meta-skill output to discover an environment problem. Hold the precheck.

5. **Concrete `process-steps` and `validation-checks` content examples.** Codex says "neutral scaffold wording, such as load handoff, validate scope, record that backlink-specific procedures are not yet installed, write only the requested log or artifact placeholder, and halt rather than inventing missing kits." My Phase 4 has fully drafted five `process-steps` and three `validation-checks`. Both versions are scope-stopping, but mine is invocation-ready and Codex's is template-language requiring further drafting at invocation time. Hold the invocation-ready versions; the implementer is welcome to substitute equivalents that pass the same leakage filter.

**Where we differ on framing without a clear winner.**

1. **`prerequisites` content shape.** Codex wants "prerequisites that name the new scaffold skill and later backlink content as not-yet-installed, without adding content." I said "skill `test-audit-backlink-portfolio`, workspace `seo`, `.spec/workspaces/seo/` planning root. No external services, no API keys, no fixtures." Codex's framing names later content as "not-yet-installed" which signals to the meta-skill that gaps exist. Mine is minimal-and-current-state-only. Both are defensible. The implementer should choose at invocation time, but should *not* enumerate what later content is "not-yet-installed" with names that pre-empt later sub-issue scopes (e.g., do not list "patent reference, humanizer kit, disavow rules, fixtures" as named not-installed prerequisites — that itself is content leakage). Synthesis can leave this as an implementation-time judgment within those guardrails.

2. **Codex's recommendation count.** Codex's Recommended Direction has 4 phases; mine has 8. Same content at different granularity. Codex's is more compact for reading; mine is more verbose for execution. Either works for synthesis. I prefer the 8-phase granularity because it makes the exit gate of each phase concrete; synthesis can pick the granularity it judges right.

**Net effect on the merged execution brief.**

The synthesis should:

- Add the QA rule-pack side effect to the diff acceptance list, named explicitly: `.claude/skills/test-audit-deliverable/libraries/rules/testing.md` (appended). Update the implementation plan's regression checklist item 4 from "no file outside [scopes] modified" to "no file outside [scopes] modified beyond the documented `meta-create-skill` QA rule-pack append at `test-audit-deliverable/libraries/rules/testing.md`, which must remain category-generic with no backlink-specific procedure tokens."
- Add the three deeper pre-work reads: `whole-skill-default.md`, `_template.md`, `blueprint.schema.yaml`.
- Adopt the direct Bun-into-blueprint-resolution.ts call as the primary blueprint-discovery verification.
- Adopt the "do not hand-edit `workspace:` field; let meta-skill default win; let scan arbitrate; escalate if scan rejects" stance.
- Keep my auto-`test-verify`-phase risk as a Phase 6 verification step with explicit phase-count check.
- Keep the concrete leakage token list as the operative filter for both my-drafted skill inputs (Phase 4) and meta-skill default content inspection (Phase 3).
- Keep the cross-package slug-uniqueness check explicit.
- Keep the Bun precheck as Phase 2.
- Keep my drafted `process-steps` and `validation-checks` as default invocation content; the implementer may substitute equivalents that pass the leakage filter.
- Leave `prerequisites` content shape as an implementation-time judgment within the no-name-later-content guardrail.

Convergent items (D-before-B order, handoff JSON authoring as pre-work artifact, structural-only inputs to avoid leakage) are settled and should land in synthesis without further debate.

### Second-Round Rebuttal — Responding to Codex's Rebuttal

User explicitly requested a deeper debate round. This responds only to Codex's `## Rebuttal Addendum` in `codex.md`. Codex's rebuttal carries six pushbacks against my mechanics. Walking through each:

1. **Handoff JSON files: invocation scaffolding, not durable deliverables — clarification, not fork.** Codex's point that handoff JSON files should be in scratch/ignored locations and absent from the final tracked diff matches my Phase 1 (scratch path under `.claude/handoffs/scratch/` or `/tmp/`) and Phase 8 verification ("handoff JSON scratch files removed or kept out of the tracked diff"). We agree on substance. Codex's only correction is on framing: don't pin `handoff-skill.json` and `handoff-blueprint.json` as canonical filenames in the synthesis. **Concede the framing.** The synthesis should say: "draft a complete `handoff-v1` JSON payload for each meta-skill at any scratch path; payloads must be absent from the final tracked diff." Specific filenames are implementer convenience, not contract.

2. **`process-steps` phrasing too executable-sounding — partial concession.** Codex flags that my "Execute setup phase per blueprint dispatch", "Execute pull phase per blueprint dispatch", and "Execute analysis phase per blueprint dispatch" wording could prompt the meta-skill's generated `SKILL.md` and `kit/quickref.md` to describe behavior issues [02]/[03]/[05]/[11]/[13] own. This is a real catch. The verb "Execute" implies the skill *runs* the phase, which the empty scaffold cannot do. **Partial concession with a refinement.** Adopt Codex's "load handoff, validate scope, halt rather than inventing missing kits" framing for the runtime-mechanics steps. Drop the "Execute X phase" wording. But hold one line back from Codex's "record that the requested phase has no installed backlink procedure yet" — that phrasing puts a future-state declaration ("yet") into a current-state skill description, which itself signals to maintainers that procedure-content is expected, which is what later sub-issues install. Cleaner: "load handoff; resolve workspace and scope; verify the requested phase scope is recognized; write log entry acknowledging dispatch; return DONE." No "yet"; no future-tense; pure present-state mechanics.

3. **Token list as heuristic, not contract — concede the framing, preserve the heuristic.** Codex is right that `anchor` appears legitimately in the synthesis-locked handoff label "anchor inventory" and `referring domain` could appear in similarly legitimate vocabulary. A strict token filter would flag the meta-skill's own faithful transcription of the blueprint's handoff labels. **Concede.** The contract is the *principle*: preserve meta-skill defaults unless they introduce vendor names (`Ahrefs`, `Majestic`, `Moz`), API workflows (scrape, query, fetch endpoints), scoring rules (`Domain Authority`, `Page Authority`, `toxicity score`, threshold values), disavow logic, fixtures, or data-study procedures. The token list is a *recommended scan tool* that surfaces candidate flags for human judgment, not an automatic-reject filter. The synthesis can keep the token list under "Recommended inspection heuristics" and put the principle under "Acceptance contract." This preserves objectivity without making the heuristic binding.

4. **Skill Gap Analysis confidence — full concession.** Codex is right that exact `Status: Exists, Confidence: High` is too tight. Confidence scoring depends on description wording match against Step 3c's "phase-skill fit" comparison; even with the skill existing, confidence may legitimately come back Medium if the description doesn't match the phase purpose closely. The hard acceptance gate is: (a) blueprint does not report `test-audit-backlink-portfolio` as `Status: Missing`, (b) the skill is referenced in all three automated phases (preflight, pull, analysis), (c) the blueprint is resolver-discoverable. **Concede fully.** Confidence level is diagnostic, not pass/fail. My Phase 6 verification step downgrades to "verify Gap Analysis does not report Missing" rather than "verify Confidence: High."

5. **`deliverable-path` placeholder concern — full concession with deferred shape decision.** Two pieces of evidence I confirmed after reading Codex's rebuttal: (a) the placeholder-scanning subroutine at `meta-create-skill/subroutines/validation/placeholder-scanning.md` line 24 catches "any `[...]` pattern with text inside" and line 39 catches `<[A-Z_]+>` (uppercase angle-bracket), so `[artifact-id]` would trip the scan and `<ARTIFACT_ID>` would too (though my literal `<artifact-id>` is lowercase with hyphen and would not match either rule); (b) the reference blueprint `technical-seo-audit.md` has *no* `deliverable-path` field on any of its four phase frontmatter entries — just `name`, `skill`, `checkpoint`, `scope`, optional `actor`, optional `subroutines`. The "required `deliverable-path`" framing in `meta-create-blueprint/SKILL.md` Step 1 is contradicted by the reference blueprint, which means either (i) the field is added by the meta-skill from a default rather than required as input, or (ii) the field is a prose-section requirement, not a frontmatter requirement. **Concede fully and defer the shape decision to invocation time.** Synthesis should say: "Do not lock `deliverable-path` shape in this position-doc. At invocation time, the implementer either omits the field from the handoff (letting the meta-skill default win) or supplies whatever shape the reference blueprint's generated form actually contains. Verify the produced blueprint does not introduce filenames, extensions, schema bodies, or per-issue directory contracts owned by [13] or [14]."

6. **Single atomic commit — full concession.** Codex is right. The scaffold's acceptance ends at "verified diff exists, all gates green, ready for `check-issue` review." Commit cadence — one commit, two commits, squash, no commit at all — is governed by the surrounding `implement-issue` workflow, not by this scaffold issue's deliverable contract. **Concede fully.** My Phase 8 closing item changes from "One atomic commit lands the additive change" to "Worktree state is clean and ready for `check-issue` review (handoff scratch files removed, diff accounted for, gates green). Commit cadence is `implement-issue`'s concern."

**Net effect after the second round.**

No real unresolved forks remain. The merged execution brief converges on:

- Order: D before B (skill before blueprint), so meta-create-blueprint's Skill Sufficiency Analysis sees the audit skill as Exists.
- Handoff JSON authoring is a required pre-work artifact at any scratch path; payloads must be absent from final tracked diff. Specific filenames are implementer convenience, not contract.
- `process-steps` (5-10 items) and `validation-checks` (3+ items) drafted with present-state mechanics only — no executable verbs, no future-tense gap-naming, no procedure description. Drafted arrays must pass the principle-check (no vendor names, no API workflows, no scoring rules, no disavow logic, no fixtures, no data-study procedures).
- Leakage detection: principle is the contract; token list is a recommended scan heuristic that surfaces candidates for human judgment.
- Skill Gap Analysis acceptance: not Missing + skill referenced in all three automated phases + resolver-discoverable. Confidence level is diagnostic.
- `deliverable-path` shape: deferred to invocation time. Implementer either omits or supplies the meta-skill's actual generated form. No literal angle-bracket placeholders in the handoff.
- Auto-`test-verify`-phase risk: held against Codex (Codex did not catch this); Phase 6 verification step explicitly checks phase count and escalates if a fifth phase appears.
- Cross-package slug uniqueness halt: held explicitly so the implementer knows why the glob spans `*` rather than just `seo`.
- Bun precheck: held as Phase 2 ahead of either meta-skill invocation.
- QA rule-pack side effect at `.claude/skills/test-audit-deliverable/libraries/rules/testing.md`: included in diff acceptance with content constraint (must remain category-generic, no backlink-specific procedure tokens).
- Three deeper pre-work reads added: `whole-skill-default.md`, `_template.md`, `blueprint.schema.yaml`.
- Resolver-discoverability verification via direct Bun call into `blueprint-resolution.ts` (primary); `admin-select-blueprint` invocation as secondary smoke test.
- `workspace:` field defensive stance: don't hand-edit, let meta-skill default win, let `bun run skills:scan --json` arbitrate, escalate per Workstream G if scan rejects.
- Scaffold's acceptance ends at "verified diff + green gates + ready for check-issue." Commit cadence is `implement-issue`'s concern.

Synthesis is ready to write. Both consultants have substantive independent positions plus substantive rebuttal addendums, with the second round folding in six material concessions on my side and zero unresolved forks.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
- 2026-04-29: Initial independent implementation position written from `implementation/plan.md` and `../planning/plan.md`, supplemented by direct reads of `.claude/skills/meta-create-blueprint/SKILL.md`, `.claude/skills/meta-create-skill/SKILL.md`, and the peer skill listing. `implementation/codex.md` was not read. Three substantive deltas to the planning-brief execution order: (1) meta-skill invocation requires authoring handoff JSON files as a pre-work artifact; (2) `meta-create-skill` requires `process-steps` and `validation-checks` inputs the brief did not pin, with structural-only content rules to avoid pre-empting later sub-issues; (3) execution order should be D-before-B (skill before blueprint) so meta-create-blueprint's Skill Sufficiency Analysis sees the audit skill as Exists rather than Missing. Three implementation-time risks added: meta-skill auto-inserting `test-verify` phases, leakage detection rule needing a concrete token list, slug uniqueness check needing to span all workspace packages. Workstream G escalation rule held verbatim from planning.
- 2026-04-29: Rebuttal addendum written against Codex's independent implementation position only. Codex's rebuttal addendum was not read. Strong convergence on three deltas (D-before-B order, handoff-JSON pre-work artifact, structural-only meta-skill-skill inputs). Material concessions: QA rule-pack side effect lands outside the new skill folder at `test-audit-deliverable/libraries/rules/testing.md` and the regression checklist scope was wrong; pre-work read list missing three deeper files (`whole-skill-default.md`, `_template.md`, `blueprint.schema.yaml`); resolver verification cleaner via direct Bun call into `blueprint-resolution.ts`; `workspace:` field defensiveness adopted from Codex. Holds: auto-`test-verify`-phase risk (Codex did not catch), concrete leakage token list (Codex's "inspect" is judgment-based), explicit cross-package slug uniqueness, Bun precheck, invocation-ready `process-steps` and `validation-checks` content. Open as implementation-time judgment within guardrails: `prerequisites` content shape.
- 2026-04-29: Second-round rebuttal written at user request, responding only to Codex's `## Rebuttal Addendum`. Six concessions: (1) handoff-JSON filenames are implementer convenience, not contract; (2) `process-steps` phrasing rewritten to present-state mechanics with no executable verbs and no future-tense gap-naming; (3) leakage detection contract is the principle (no vendor names / API workflows / scoring rules / disavow logic / fixtures / data-study procedures), token list demoted to recommended scan heuristic; (4) Skill Gap Analysis acceptance gate downgraded from "Status: Exists, Confidence: High" to "not Missing + referenced in all three automated phases + resolver-discoverable"; (5) `deliverable-path` shape deferred to invocation time after verifying the reference blueprint has no `deliverable-path` field on any phase frontmatter entry, and confirming the placeholder-scanning regex would not flag lowercase angle-bracket tokens but would flag `[bracket]` and `<UPPERCASE>` patterns; (6) "single atomic commit" removed from scaffold acceptance — commit cadence is `implement-issue`'s concern. Holds preserved: auto-`test-verify`-phase risk, cross-package slug uniqueness, Bun precheck. No unresolved forks remaining; phase ready for synthesis.
