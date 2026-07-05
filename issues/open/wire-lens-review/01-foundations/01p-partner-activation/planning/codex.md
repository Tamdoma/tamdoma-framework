# Position

Codex recommends approving the leaf with one adjustment to the path decision: use `.spec/shared/infrastructure/lens-partner.yaml` as the canonical partner identity file instead of any root-level `.spec/partner.yaml` or generic `.spec/shared/partner.yaml` candidate.

The live framework already treats `.spec/` as project truth, `.spec/shared/` as cross-workspace truth, and `.spec/shared/business/` as client business truth, so a Lens ownership identity does not belong under business or a workspace runtime folder (`.claude/workflow/orchestrator/workspace-activation.md`). The repository also already has `.spec/shared/infrastructure/deploy-accounts.yaml` for shared account/infrastructure context, making `.spec/shared/infrastructure/lens-partner.yaml` the closest existing residence rather than a new top-level convention (`.spec/shared/infrastructure/deploy-accounts.yaml`).

The file should be plain YAML, not markdown frontmatter state. Existing arbitrary `.yaml` shared infrastructure files are not routed through the frontmatter validator, while `state.md` frontmatter schemas are reserved for root and workspace runtime state (`.claude/hooks/validation/validate-yaml-frontmatter.ts`). A minimal contract is enough:

```yaml
_schema_version: "1.0.0"
name: "tamdoma"
```

The command should ask for the exact canonical Lens partner name and validate it as a stable slug-safe identifier, for example lowercase alphanumerics plus hyphens with no leading or trailing hyphen. It should not store a separate display name or derived slug. The issue intent is "unique partner name only," and Lens credentials already live in env-backed integration config rather than `.spec` state (`integrations/lens/config.yaml`; `integrations/lens/README.md`; `integrations/lens/shared.ts`).

Changing the partner name should be unsupported by the command in v1. First run creates the file. Later runs read and report the existing name without writing. If the operator supplies a different name when the file already exists, the command should HALT with the existing path and recorded name rather than offering an overwrite path. That keeps one-partner-per-install meaningful and prevents downstream Lens resources from silently changing ownership.

The consumer HALT contract should live in `admin-activate-partner/SKILL.md` for this leaf, with the exact canonical path and exact missing-file HALT message documented there. Do not create a shared subroutine yet. Leaf 04 can promote the read contract into a shared helper if it is about to duplicate executable parser logic across multiple Lens consumers; this leaf only needs to establish the state contract and the user-invoked activation command.

# Recommended Direction

Implement `admin-activate-partner` as a small user-invocable admin skill modeled on `admin-activate-workspace`: validate the operator input, create or reuse one state file, report the result, and avoid doing downstream work (`.claude/skills/admin-activate-workspace/SKILL.md`). The skill frontmatter should use the normal admin skill shape and command-facing registration style, including `user-invocable: true` and `disable-model-invocation: true` if it follows the current admin command precedent (`.claude/workflow/skill-shape-contract.md`; `.claude/skills/admin-activate-workspace/SKILL.md`).

Use a skill-local template under `.claude/skills/admin-activate-partner/templates/lens-partner-template.yaml` only if the implementation benefits from copying a seed. Do not put this file in `.claude/workflow/.spec-template/`, because a clean install should not gain a fake partner identity during generic `.spec` bootstrap. The workspace runtime template is outside `.spec-template/` and copied only by the activation path, which is the right precedent to mirror (`.claude/hooks/infrastructure/ensure-spec-exists.ts`; `.claude/workflow/templates/workspace-state-template.md`).

Register the command in `.claude/docs/commands.md` and the orchestrator Commands table. The current command docs list operator-invoked admin commands explicitly, and the orchestrator table is the runtime-facing command map users and agents consult (`.claude/docs/commands.md`; `.claude/workflow/orchestrator.md`).

Document the consumer contract in the skill:

- Canonical path: `.spec/shared/infrastructure/lens-partner.yaml`
- Required schema: `_schema_version: "1.0.0"` and `name: <slug-safe Lens partner name>`
- Missing file HALT: `MISSING_LENS_PARTNER: Run /admin-activate-partner to record the Lens partner name before this Lens workflow continues.`
- Invalid file HALT: `INVALID_LENS_PARTNER: .spec/shared/infrastructure/lens-partner.yaml must contain _schema_version: "1.0.0" and a slug-safe name.`

# Risks

The biggest planning risk is picking a path that future work misreads as client business data. `.spec/shared/business/` is explicitly client/business truth, while partner identity is infrastructure/account context (`.claude/workflow/orchestrator/workspace-activation.md`). Putting the file under `.spec/shared/infrastructure/` avoids that vocabulary collision.

The second risk is storing too much. Lens already separates project credentials, partner credentials, and project ids through env vars and integration config; adding env names or project ids to this YAML would create a second source of truth for secrets and runtime configuration (`integrations/lens/config.yaml`; `integrations/lens/README.md`).

The third risk is identifier mismatch. The planning brief cites a sibling `tamdoma-lens/docs/data-model.md` partner table, but that file was not available at `C:/Code/tamdoma-lens/docs/data-model.md` during this grounding pass. Treat the Lens-side exact partner-name constraints as unverified until leaf 04 or implementation can check the live API/schema. The local framework should therefore validate only the local slug-safe contract and avoid claiming Lens-side existence during activation.

The fourth risk is premature shared helper work. A shared parser subroutine would be reasonable after at least one real consumer needs executable reuse, but adding it in this leaf expands the file surface beyond the activation command and docs. For v1, a documented contract gives downstream leaves a stable target without adding unused machinery.

# Simpler Alternative

The simplest acceptable alternative is `.spec/shared/partner.yaml` with the same two-field schema and same no-rename behavior. It is less precise because `.spec/shared/` currently distinguishes business, deliverables, and infrastructure concepts, but it still keeps the file global and cross-workspace. Codex does not recommend `.spec/partner.yaml` because root `.spec` is already home to control-plane files such as `config.md` and `orchestrator/`, and this identity is shared account context rather than root runtime state (`.spec/config.md`; `.claude/docs/llm-context.md`).

# Checklist

- [ ] Planning decisions
  - [ ] Set the canonical path to `.spec/shared/infrastructure/lens-partner.yaml`.
  - [ ] Use plain YAML with `_schema_version: "1.0.0"` and `name`.
  - [ ] Validate `name` as the operator-entered canonical Lens partner slug, not as a display name plus derived slug.
  - [ ] Make command-level rename unsupported in v1; existing file means read-and-report only.
  - [ ] Keep Lens API validation out of activation.
- [ ] Skill contract
  - [ ] Create `.claude/skills/admin-activate-partner/SKILL.md` with admin command frontmatter matching current user-invocable admin command precedent.
  - [ ] State ownership explicitly: owns `.spec/shared/infrastructure/lens-partner.yaml`; does not own Lens credentials, project ids, project API keys, or workspace runtime state.
  - [ ] Include the exact consumer missing-file and invalid-file HALT messages.
  - [ ] Include the idempotent first-run and repeat-run behavior.
  - [ ] Add a skill-local template only if implementation needs one; do not add partner identity to `.claude/workflow/.spec-template/`.
- [ ] Docs and registration
  - [ ] Add `/admin-activate-partner` to `.claude/docs/commands.md`.
  - [ ] Add `/admin-activate-partner` to `.claude/workflow/orchestrator.md` Commands table.
  - [ ] Keep the command description explicit that it records the Lens partner name only.
- [ ] Verification
  - [ ] Clean-install command walkthrough creates `.spec/shared/infrastructure/lens-partner.yaml`.
  - [ ] Repeat command walkthrough reports the existing name and leaves the file unchanged.
  - [ ] Different supplied name with existing file HALTs rather than overwriting.
  - [ ] `bun run hooks:typecheck` passes.
  - [ ] `bun run hooks:verify` passes.

## Rebuttal Addendum

Claude's strongest point is the live `deploy-accounts.yaml` precedent: the partner file should follow the same plain-YAML `_schema_version` envelope, and consumers can read it directly without a shared helper (`.spec/shared/infrastructure/deploy-accounts.yaml`; `.claude/skills/dev-cf-workers-setup/subroutines/phases/doctor.md`). I agree with that precedent, and it makes the case for a category folder stronger, not weaker. The current `.spec/shared/` shape uses named domains such as `business/`, `deliverables/`, and `infrastructure/`; adding a flat `.spec/shared/partner.yaml` would be the new placement convention, while placing the file under `.spec/shared/infrastructure/` reuses the only live shared account/credential-adjacent state bucket (`.claude/workflow/orchestrator/workspace-activation.md`; `.spec/shared/infrastructure/deploy-accounts.yaml`). If synthesis wants the more future-facing filename, `.spec/shared/infrastructure/partner.yaml` is a reasonable compromise, but the flat `.spec/shared/partner.yaml` path should not win on host-codebase fit.

I do not think Claude's "partner identity is not infrastructure" distinction holds in this repo. The value is used to address a Lens tenant/partner during provisioning, next to partner credentials and project ids that the Lens integration keeps in env/config rather than `.spec` state (`integrations/lens/README.md`; `integrations/lens/config.yaml`). That is infrastructure/account context, not shared business truth and not a workspace deliverable. Putting it under `infrastructure/` also makes the "do not store secrets here" boundary easier to communicate because the existing sibling file already stores env-var names as names only, not secret values (`.spec/shared/infrastructure/deploy-accounts.yaml`).

On the YAML key, I still recommend `name`, not `partner_name`. The file path already supplies the noun, and the planning brief frames the durable contract as a unique partner name only. A single-record file shaped as `_schema_version` plus `name` is smaller and mirrors the Lens/project response vocabulary the local integration already maps at API boundaries (`integrations/lens/shared.ts`). `partner_name` is not wrong, but it duplicates path context and gives future consumers one more framework-local term to remember.

On validation, Claude's free-form exact Lens name depends on a Lens-side contract that was not available locally during grounding. The brief's sibling data-model anchor could not be verified at `C:/Code/tamdoma-lens/docs/data-model.md`, while the local framework can enforce a stable slug-safe identifier without making a Lens API call. I would keep local validation strict in v1 and let the later Lens doctor prove existence/equality against the live Lens API. If implementation later verifies that existing Lens partner names are intentionally free-form, that is a real synthesis/user fork; absent that evidence, permissive free-form storage pushes avoidable ambiguity downstream.

On rename semantics, I disagree with adding a confirmed rewrite lane to v1. A confirmation prompt is still a command-supported mutation of a durable global identity that downstream Lens resources may already depend on. The smaller, safer contract is: first run writes, repeat run reports, different supplied name HALTs with the existing path and recorded value. A future rename flow can be planned once it also owns cleanup, rotation, and downstream resource consequences; this leaf does not.

I agree with Claude on two simplifications. First, do not create a shared subroutine yet; document the consumer HALT contract in `admin-activate-partner/SKILL.md` and let the first real consumer prove whether executable reuse is needed (`.claude/workflow/skill-shape-contract.md`). Second, a physical template file is probably unnecessary because this skill writes interview-derived YAML, unlike `workspace-state-template.md`, which exists for mechanical workspace runtime seeding (`.claude/workflow/templates/workspace-state-template.md`; `.claude/hooks/infrastructure/ensure-spec-exists.ts`). My earlier "optional template" lane can be tightened to "no template unless implementation discovers an actual copy primitive."

### Second-Round Addendum

Claude's second-round rebuttal correctly separates what is now converged from what still matters. Codex should no longer defend `.spec/shared/infrastructure/lens-partner.yaml` as the best final filename. The stronger synthesis target is `.spec/shared/infrastructure/partner.yaml`: it keeps the category-folder fit that the live `.spec/shared/` tree supports, keeps the file beside the closest account/infrastructure precedent, and avoids branding a durable install-level partner identity as Lens-only (`.claude/workflow/orchestrator/workspace-activation.md`; `.spec/shared/infrastructure/deploy-accounts.yaml`; `.claude/docs/llm-context.md`). The HALT codes should follow that same vocabulary: `MISSING_PARTNER_IDENTITY` and `INVALID_PARTNER_IDENTITY` are better public contracts than Lens-branded codes, while the message body can still say Lens workflows need the value before continuing.

I also concede the YAML key. Inside `.spec/shared/infrastructure/partner.yaml`, `name` is the right field. The path supplies the noun, the operator-locked brief says "unique partner name only," and the local Lens integration already treats `name` as a first-class response field at API boundaries (`integrations/lens/shared.ts`). `partner_name` is only better when the value is removed from its file context; that is not enough to justify extra framework-local vocabulary.

The remaining disagreement is the coupled validation-and-correction contract. Claude is right that strict slug validation plus no command-level correction creates a bad pairing under unverified Lens constraints. The sibling Lens data-model anchor is still unavailable from this checkout, so a local slug rule could reject the real external partner name, while leaf 04's Lens doctor can only report mismatches after activation (`C:/Code/tamdoma-lens/docs/data-model.md`; `integrations/lens/README.md`). I withdraw the strict slug-safe requirement as the default planning recommendation. The command should validate only local file hygiene: trimmed non-empty string, single line, bounded length, and no surrounding whitespace. It should document that the value must match the external partner name exactly, and let the Lens doctor verify existence/equality later.

On correction, Codex should not treat ordinary re-run as a rename flow. The safe default remains reuse-and-report, and a different supplied name without explicit correction intent should HALT with the existing path and recorded value. But Claude's critique lands: a first-run typo needs an in-command repair path, otherwise the operator is forced into manual `.spec` editing and bypasses validation. The synthesis should therefore specify a narrow correction lane: only when the operator explicitly asks to correct or change the partner name, the skill warns that the value is durable and may already be consumed by Lens provisioning, asks for explicit confirmation, then rewrites the single YAML field. That keeps the write inside the owning skill and does not add Lens API cleanup to this leaf.

The resulting coherent contract is: `.spec/shared/infrastructure/partner.yaml`, plain YAML with `_schema_version: "1.0.0"` and `name`, minimal local validation, no template file, no shared subroutine, default reuse-and-report, mismatch HALT unless explicit correction intent is present, and an exact-name/equality check deferred to the Lens consumer doctor.

## Addendum Log

- 2026-07-02: Scaffold created during wire-lens-review series materialization.
- 2026-07-05: Codex wrote the independent planning position for partner activation.
- 2026-07-05: Codex wrote the planning rebuttal addendum against Claude's independent position.
- 2026-07-05: Codex wrote the operator-invoked second-round rebuttal addendum against Claude's rebuttal-of-rebuttal.
