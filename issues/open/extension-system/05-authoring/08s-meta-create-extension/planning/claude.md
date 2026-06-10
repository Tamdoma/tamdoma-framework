# Position

`meta-create-extension` authors exactly one artifact class: extension definitions. Extensions are inserted phases that use skills as building blocks (operator clarification, 2026-06-10, recorded in the parent seed), so this skill's value is coordination, not creation: it plans the phase list, runs skill sufficiency analysis, and routes every skill-side gap to the meta skill that already owns it — `meta-create-skill` for missing skills, `meta-update-skill-subroutines` for missing consumer-skill integration subroutines. The sufficiency-analysis precedent already exists at blueprint scale in `meta-create-blueprint` (`.claude/docs/reference-index.md`, Skills: "skill sufficiency analysis").

# Recommended Direction

- Skill shape: follow `meta-create-skill`/`meta-create-blueprint` conventions (partitioned subroutines, SKILL.md dispatch) per the skill shape contract (`.claude/workflow/skill-shape-contract.md`).
- Flow: (1) take extension intent + target blueprint(s); (2) plan `phases[]` and `contributions[]`; (3) sufficiency pass — for each planned phase's `skill:`, confirm existence via the skill registry; for each `append_subroutines` entry, confirm the consumer skill's on-disk subroutine; (4) emit a routed sufficiency report: missing skills → "run meta-create-skill for X first", missing subroutines → drive `meta-update-skill-subroutines` (which carries its own blocking Phase Contracts impact gate); (5) only when sufficiency is clean, scaffold the schema-valid `extension.yaml` + `extension.md` including Phase Contracts rows.
- Hard rule, stated in the SKILL.md: this skill never writes skill folders and never edits a consumer skill except through `meta-update-skill-subroutines`. The fixture extension from the integration leaf is the acceptance target: the skill must be able to regenerate an equivalent definition that passes all four verify gates without hand-editing.

# Risks

- Sufficiency analysis that silently scaffolds placeholder skills would invert the operator's model (skills are first-class, created deliberately via meta-create-skill); the halt-with-routed-report behavior must be a hard gate, not a convenience prompt.
- Driving `meta-update-skill-subroutines` cross-skill needs a clean invocation seam; reuse however `meta-create-blueprint` composes with other meta skills today rather than inventing a new composition pattern — confirm that pattern during implementation planning.
- Proposing contributions requires reading target blueprints' downstream phases; keep that read-only and validated against the same composition rule the runtime leaf documented, or the authoring tool and the runtime will disagree about what a valid contribution is.

# Simpler Alternative

No authoring skill: document a hand-authoring guide in the extension format doc and rely on the verify gates to catch mistakes. Viable indefinitely for low extension volume — the gates are the real safety net — but it leaves the sufficiency question ("which skills/subroutines does this extension need that don't exist?") to manual discovery, which is precisely the coordination pain the operator named. Keep the guide as a deliverable regardless; the skill automates it.

# Checklist

- [ ] `.claude/skills/meta-create-extension/` scaffolded per skill shape contract.
- [ ] Sufficiency pass over planned phases (skill existence) and contributions (subroutine existence).
- [ ] Routed sufficiency report with halt behavior; never auto-creates skills.
- [ ] Consumer-skill subroutine stubs land only via `meta-update-skill-subroutines`.
- [ ] Output passes `extension.schema.yaml` validation and all four verify gates unedited.
- [ ] Acceptance run: regenerate the fixture extension equivalently.
- [ ] Hand-authoring guide retained in the extension format docs.

## Rebuttal Addendum

Pending rebuttal against Codex's independent planning position.

## Addendum Log

- 2026-06-10: Independent Claude planning position written during series materialization.
