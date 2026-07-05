# Position

Codex recommends a narrow prompt-native implementation: create `.claude/skills/admin-activate-partner/SKILL.md`, document the single `.spec/shared/infrastructure/partner.yaml` contract inside that skill, and register the command in the two existing command surfaces. The current `implementation/plan.md` is still a scaffold, so implementation synthesis should first rewrite it from the approved planning decision before execution begins.

The skill should clone the activation posture of `admin-activate-workspace` rather than introduce a script runner: it is user-invocable, prompt-native, `context: fork`, restricted to `Read, Write, Glob, Grep`, and does not run blueprint work while activating state. `.claude/skills/admin-activate-workspace/SKILL.md`

The artifact shape should stay exactly as planning settled:

```yaml
_schema_version: "1.0.0"
name: mdc
```

The `name` key is the framework field, but its value is the Lens `partners.id` slug, not the Lens display `partners.name`; Lens documents `partners.id` as the tenant/login identifier, and the live handler validates it with `/^[a-z0-9][a-z0-9-]{1,39}$/` while excluding `master`. `C:/Code/tamdoma-lens/docs/data-model.md`; `C:/Code/tamdoma-lens/workers/api/src/handlers/partners.ts`

The command should own only `.spec/shared/infrastructure/partner.yaml`. It must not touch `.env`, Lens credentials, Lens APIs, workspace runtime state, root orchestrator state, templates, hooks, or existing Cloudflare setup state. `integrations/lens/README.md`; `.claude/skills/admin-activate-workspace/SKILL.md`; `.claude/hooks/infrastructure/ensure-spec-exists.ts`

# Recommended Direction

Implement this as one new `SKILL.md` with no subroutines, no scripts, and no template file. The repo already has the needed pattern for a plain YAML infrastructure identity file in `.spec/shared/infrastructure/deploy-accounts.yaml`, and its consumer reads the YAML inline from its doctor procedure rather than routing through shared helper code. `.spec/shared/infrastructure/deploy-accounts.yaml`; `.claude/skills/dev-cf-workers-setup/subroutines/phases/doctor.md`

The new skill should include these execution rules:

- Ask the operator for the unique partner id unless the file already exists and no correction was requested.
- Trim the input once, validate it against `/^[a-z0-9][a-z0-9-]{1,39}$/`, and reject `master`.
- If `.spec/shared/infrastructure/partner.yaml` is absent, write `_schema_version: "1.0.0"` and `name: <partner-id>`.
- If the file exists and the value matches, report reuse and make no write.
- If the file exists and no different value was supplied, report the recorded partner and make no write.
- If the file exists and a different value was supplied without explicit correction intent, HALT with the existing path and recorded value.
- If the operator explicitly asks to correct or change the value, warn that the partner id is durable global identity and may already have been consumed by Lens provisioning, require explicit confirmation, then rewrite only the `name` field.
- Document consumer HALTs inside the skill: `MISSING_PARTNER_IDENTITY` for a missing file and `INVALID_PARTNER_IDENTITY` for malformed schema/value, both pointing the operator to `/admin-activate-partner`.

Docs registration should be minimal: add `/admin-activate-partner` to the admin command table in `.claude/docs/commands.md` and the `## Commands` table in `.claude/workflow/orchestrator.md`. Those are the existing command listings that already contain `/admin-activate-workspace`. `.claude/docs/commands.md`; `.claude/workflow/orchestrator.md`

Do not update `.claude/docs/reference-index.md` in the implementation pass unless the implementation synthesis explicitly includes doc-index maintenance. The planning decision names merge-time doc maintenance for that index, and adding it here would widen the execution surface beyond the two command docs plus skill file. `issues/open/wire-lens-review/01-foundations/01p-partner-activation/planning/plan.md`

# Risks

The highest implementation risk is wording the identifier incorrectly. If SKILL.md says "partner name" without explaining the Lens mapping, users can enter display names such as `MDConsultingNY` even though downstream Lens addressing needs `mdc`. The skill should say "Lens partner id" at the input, validation, schema, and consumer-contract points. `C:/Code/tamdoma-lens/docs/data-model.md`; `C:/Code/tamdoma-lens/workers/api/migrations/0008_partners.sql`

The second risk is overbuilding. A helper, template, or script would create a maintenance surface before there is a second consumer or a mechanical copy path. The existing bootstrap hook copies the workspace-state template only because it has explicit code to do so; there is no matching partner-state copy primitive. `.claude/hooks/infrastructure/ensure-spec-exists.ts`; `.claude/workflow/templates/workspace-state-template.md`

The third risk is a correction path that feels too casual. The command can allow correction, but only behind an explicit operator intent plus confirmation because the value is durable and later Lens resources may depend on it. `issues/open/wire-lens-review/01-foundations/01p-partner-activation/planning/plan.md`

# Simpler Alternative

The simpler alternative is to only add `.claude/skills/admin-activate-partner/SKILL.md` and skip command docs until a later documentation sweep. I do not recommend that, because both existing command surfaces are small, directly relevant, and already list the sibling activation command. `.claude/docs/commands.md`; `.claude/workflow/orchestrator.md`

I would still keep the implementation simpler than the planning checklist's broadest possible reading by not creating tests, schemas, templates, shared libraries, or reference-index edits for this leaf. The changed behavior is a prompt-native skill instruction plus documentation registration, not executable TypeScript.

# Checklist

- [ ] Rewrite `implementation/plan.md` during implementation synthesis so it stops saying "Pending planning synthesis and approval" and becomes the execution contract for this leaf.
- [ ] Add `.claude/skills/admin-activate-partner/SKILL.md` with frontmatter matching the `admin-activate-workspace` prompt-native posture.
- [ ] In SKILL.md, define ownership as only `.spec/shared/infrastructure/partner.yaml`.
- [ ] In SKILL.md, document the schema exactly as `_schema_version: "1.0.0"` plus `name`.
- [ ] In SKILL.md, define `name` as the stored Lens partner id and explicitly contrast it with Lens display `partners.name`.
- [ ] In SKILL.md, define validation as trim, slug regex, and `master` rejection.
- [ ] In SKILL.md, define first-run, reuse, mismatch-HALT, and explicit correction flows.
- [ ] In SKILL.md, define `MISSING_PARTNER_IDENTITY` and `INVALID_PARTNER_IDENTITY` consumer HALTs with fix text naming `/admin-activate-partner`.
- [ ] Add the command row to `.claude/docs/commands.md`.
- [ ] Add the command row to `.claude/workflow/orchestrator.md`.
- [ ] Verify no files were added under `.spec-template/`, `.claude/workflow/templates/`, or `.claude/skills/_shared/`.
- [ ] Verify no changes were made to `admin-activate-workspace`, workspace state schemas, `.env` handling, Lens integration commands, or `deploy-accounts.yaml`.
- [ ] Run at minimum `bun run hooks:typecheck`, `bun run skills:scan`, and `bun run docs:audit-drift`; run `bun run hooks:verify` if the implementation window allows the heavier hook suite.
- [ ] Manually inspect the new skill text against the first-run, reuse, mismatch, and correction scenarios because the behavior is prompt-native rather than covered by a script fixture.

## Rebuttal Addendum

Claude's implementation position should mostly be accepted. It does not reopen the planning decision; it tightens the execution contract around the same three surfaces Codex named: the new partner activation skill plus the two command tables. Its strongest improvement is to copy the full `admin-activate-workspace` frontmatter envelope, not only the posture fields. The sibling skill carries the accepted `version`, `_schema_version`, `description`, `model`, `tools`, `output-type`, `workspace`, `context`, `allowed-tools`, `disable-model-invocation`, and `user-invocable` shape; reusing that envelope and omitting only the deprecated alias is the lowest-risk way to satisfy existing skill validation. `.claude/skills/admin-activate-workspace/SKILL.md`

Claude is also right that the new skill should have a dedicated `## Consumer Contract` section. Codex's independent position already wanted the HALT contract in SKILL.md only; a stable section heading makes that contract easy for leaf 04 to cite without creating a shared helper or template. That still fits the skill-shape contract because `SKILL.md` owns universal skill guidance and local whole-skill behavior, while subroutines are only needed for separable target procedures. `.claude/workflow/skill-shape-contract.md`; `.claude/skills/dev-cf-workers-setup/subroutines/phases/doctor.md`

The one refinement I would keep from Codex's position is verification breadth. Claude lists `hooks:typecheck` and `hooks:verify`, but the package scripts show that the new skill shape and command documentation also touch surfaces checked by `skills:scan` and `docs:audit-drift`; those should remain explicit in the synthesized plan even if `hooks:verify` is also run. `package.json`; `.claude/docs/commands.md`; `.claude/workflow/orchestrator.md`

So the merged implementation plan should adopt Claude's full-envelope and section-order details, keep Codex's no-reference-index/no-template/no-script boundary, and list the explicit scanner/docs checks. The result remains a three-file implementation target unless synthesis deliberately includes reference-index maintenance despite the planning decision's merge-time-doc-maintenance note. `issues/open/wire-lens-review/01-foundations/01p-partner-activation/planning/plan.md`

## Addendum Log

- 2026-07-02: Scaffold created during wire-lens-review series materialization.
- 2026-07-05: Codex wrote independent implementation position from `implementation/plan.md`, inherited planning synthesis, and grounded live framework/Lens surfaces.
- 2026-07-05: Codex wrote implementation rebuttal against Claude's independent implementation position, accepting the full-envelope and Consumer Contract refinements while preserving the narrow three-file target and explicit scanner/docs verification.
