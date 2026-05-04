# Seeded Framework Issue

## User Intent Snapshot

Keep skill-shape rules enforceable in future framework work, but do not make runtime verification depend on an issue-folder tracker. Enforcement should be understandable, framework-owned, and not coupled to old migration issue state.

## Observed Symptom

During implementation verification for an unrelated backlink-audit issue, `bun run hooks:verify` failed inside the skill-shape scanner because the scanner expected `issues/skill-shape-migration/README.md` to exist. The file had been removed from the live tree, but the scanner and docs still treated it as a required runtime input.

## Expected Behavior

Framework verification should either:

- enforce skill-shape rules from framework-owned configuration or contracts, or
- enforce the rules directly without requiring a stale migration tracker.

It should not require an active or historical issue folder to exist just so normal framework verification can run.

## Violated Framework Intent

The framework separates durable runtime/framework contracts from issue workflow state. `issues/` folders are planning, implementation, review, and merge artifacts. A hook that runs as part of framework verification should not depend on an issue folder as its source of truth.

## Why This Is Framework-Owned

The defect lives in framework verification wiring and scanner configuration:

- `framework:verify` calls `skills:scan`.
- `skills:scan` runs the skill-shape scanner.
- the scanner hardcodes an issue-folder tracker path.
- framework docs present that issue-folder tracker as the source of truth.

No consumer app internals are needed to fix this. The framework can repair the ownership boundary by moving or removing the tracker dependency and updating the scanner contract.

## Broken Systemic Contract

Durable framework verification currently depends on temporary issue workflow state.

The broken contract is:

```text
framework verification
  -> should read framework contracts/config
  -> should not require issues/<migration-tracker>/README.md
```

Current behavior:

```text
framework verification
  -> skill-shape scanner
  -> issues/skill-shape-migration/README.md
  -> missing file blocks unrelated work
```

## Scope Of The Framework Problem

In scope:

- Decide whether the skill-shape scanner still needs a tracker/config file.
- If yes, move that configuration to a framework-owned path such as `.claude/workflow/` or `.claude/hooks/config/`.
- If no, simplify the scanner so completed migrations are enforced directly without temporary exemptions.
- Update `framework:verify`, `skills:scan`, hook tests, and docs so they agree.
- Preserve future enforcement of skill-shape rules.
- Ensure unrelated issues are not blocked by missing historical issue folders.

Out of scope:

- Reworking the backlink-audit report renderer issue.
- Reopening old skill-shape migration issue folders.
- Weakening the durable skill-shape contract.
- Treating this as a consumer-app problem.

## Recommended Direction

Create a dedicated framework issue to separate skill-shape enforcement from issue workflow state.

Recommended default:

1. Keep skill-shape enforcement.
2. Move any required scanner configuration out of `issues/`.
3. Place it under a framework-owned path.
4. Update scanner help text, README references, package scripts, and tests.
5. Make the scanner fail with a clear message only when framework-owned config is malformed, not when an issue folder is absent.

The implementation should also consider whether a tracker is still necessary now that prior migrations are recorded as complete. If no temporary exceptions remain, the cleaner design may be a trackerless scanner that enforces the final shape directly.

## Acceptance Criteria

- `bun run hooks:verify` and `bun run framework:verify` no longer require `issues/skill-shape-migration/README.md`.
- Skill-shape rules remain enforceable for future framework work.
- Any remaining scanner configuration lives under a framework-owned path, not `issues/`.
- Scanner docs and help text name the correct source of truth.
- Hook tests cover the new expected behavior.
- Missing old issue folders do not block unrelated issue verification.
- The durable rule contract remains documented in `.claude/workflow/skill-shape-contract.md` or an equivalent framework-owned document.

## Constraints And Exclusions

- Do not delete skill-shape enforcement unless the replacement mechanism is explicit.
- Do not restore `issues/skill-shape-migration/README.md` as the permanent fix.
- Do not hide scanner failures by making the hook success-shaped.
- Do not broaden this into unrelated hook cleanup.
- Do not require consumer projects to carry migration tracker files.

## Sanitized Evidence Summary

An unrelated issue implementation reached verification, but the hook gate failed because the skill-shape scanner treated an issue-folder migration tracker as mandatory runtime input. The user clarified that future skill-shape enforcement is desired, but not through a required file under `issues/`. This reveals a framework ownership bug: enforcement configuration belongs to the framework, while issue folders are workflow artifacts.
