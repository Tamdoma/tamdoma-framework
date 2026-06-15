# Subroutine: validation/sufficiency-analysis

## Purpose

Prove that a normalized extension candidate references only existing skills and subroutines before any definition is written.

## When to Use

Run after `analysis/intent-normalization` and before `finalize/write-definition`.

## Input

| Field | Type | Required | Description |
|---|---|---|---|
| `extension_candidate` | object | Yes | Normalized extension candidate. |
| `candidate_target_blueprints` | array | Conditional | Blueprint paths or package-qualified names used to validate contribution targets. |

## Process

### Step 1: Validate Phase Skills

For each `phases[].skill`, run:

```bash
bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill>
```

Use a non-zero exit as the missing-skill signal. When the command succeeds, persist the canonical `name` from the JSON output back into the candidate phase so aliases never become stored manifest values.

Record missing phase skills as:

| gap_kind | owner_skill_to_run |
|---|---|
| `missing_phase_skill` | `meta-create-skill` |

### Step 2: Validate Inserted Phase Subroutines

For each inserted phase subroutine, check the two-segment path shaped by `.claude/hooks/infrastructure/subroutine-registry.ts`:

```text
.claude/skills/<canonical-skill>/subroutines/<partition>/<name>.md
```

The subroutine id must be exactly `<partition>/<name>`. There is no subroutine CLI. Do not treat `subroutine-registry.ts` as an executable validator.

Record missing inserted-phase subroutines as:

| gap_kind | owner_skill_to_run |
|---|---|
| `missing_phase_subroutine` | `meta-update-skill-subroutines` |

### Step 3: Validate Contribution Subroutines

For each contribution with `subroutines`, read each named candidate target blueprint and find the phase whose `name` equals `contribution.target_phase`.

If a named candidate target blueprint does not contain that target phase, record a blocking gap before any write. Do not edit the blueprint or invent an alternate target.

| gap_kind | owner_skill_to_run |
|---|---|
| `missing_contribution_target_phase` | `meta-create-extension` |

For each matching target phase:

1. Take the target phase `skill`.
2. Resolve that skill through `skill-registry.ts manifest`.
3. Path-check every contributed subroutine under that canonical skill.

This is a read-only authoring mirror of the contribution merge and merged-array validation rules in `.claude/workflow/orchestrator/extension-composition.md`. It validates existence only. Suitability and semantic fit belong to `meta-update-skill-subroutines`, not this skill.

Record missing contribution subroutines as:

| gap_kind | owner_skill_to_run |
|---|---|
| `missing_consumer_subroutine` | `meta-update-skill-subroutines` |

### Step 4: Emit Sufficiency Result

Return:

```yaml
sufficiency_result:
  status: clean|blocked
  canonical_candidate: {}
  gaps: []
```

Each gap row must include `gap_kind`, `extension_field`, `phase_or_target`, `referenced_skill`, `referenced_subroutine`, `resolved_path`, `owner_skill_to_run`, and `reason`.

## Output

Returns a canonicalized candidate plus structured sufficiency findings.

## Validation

- [ ] Every inserted phase skill was checked with `skill-registry.ts manifest`.
- [ ] Stored phase skill names use canonical manifest output.
- [ ] Every inserted phase selected target was path-checked on disk.
- [ ] Every contributed selected target was checked against the named target blueprint phase skill.
- [ ] Missing skills route to `meta-create-skill`.
- [ ] Missing subroutines route to `meta-update-skill-subroutines`.
- [ ] Missing contribution target phases route to `meta-create-extension`.
