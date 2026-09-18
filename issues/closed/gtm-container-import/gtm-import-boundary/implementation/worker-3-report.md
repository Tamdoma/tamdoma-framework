# Brief 3 report: Operator import instruction and boundary note

Done-when: guide carries the Merge instruction and no stale built-in step; deliverables doc names the boundary facts; gates green.

Changed files and reasons

- `.claude/skills/arch-create-analytics-config/kit/templates/implementation-guide.md.j2`
  Added `## Loading gtm-container-import.json` after the GTM Installation section, before Consent Mode Setup. Names `File: \`{deliverable_dir}/gtm-container-import.json\`` and `Target container: \`{container_id}\``, then the six steps: Admin to Import Container, choose the generated file, select the existing workspace, Merge, "Overwrite conflicting tags, triggers and variables" on the conflict prompt, review the preview before confirming. Closes with the Deleted-row rule and the never-Overwrite reason (replaces the built-in variable set, removes undeclared resources). Placeholders match the template's `{...}` style. Guide names the file path and container public id only, no file fields. Criteria 1 and 2.

- `.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md`
  Extended the Step 4 hand-author paragraph: the serializer rewrites every enum-valued field to the export dialect, emits `builtInVariable` and the container descriptor, and the file must never be hand-written or hand-edited. No new call site; Step 4 stays the only one. Criterion 3.

Note: the `GA4 - Config` checklist rename in the same template diff is brief 2's already-landed change, not this brief's.

Criterion 2 stale-step check: grep for enable/variable/import/built-in across the template found no manual built-in instruction (only the Clarity Constant-variable note and the Clarity checklist line), so nothing to remove. The new section adds no manual variable step.

Tests run

- `bun run test:gtm-import-gate`
  Result: PASS, ends with `[PASS] GTM import structural and fidelity fixtures verified`. Fail fixtures still fail as named (NONCANONICAL_TYPE, CONDITION_INVALID, CONTAINER_MISSING present), real-export validates ok with name warnings only.

- `test_changed`: no such command exists in the repo or PATH (checked `package.json` scripts, `.claude/workflow/scripts/`, `which`). Ran the closest equivalents, same as workers 1 and 2:
  - `AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 bun run hooks:parity` — 14 pass, 0 fail.
  - `AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 bun run contracts:verify` — contracts ok, with pre-existing warns in unrelated backlink portfolio skill.

Known limitations

- None known for owned scope. Release acceptance by operator Merge import into a disposable workspace remains operator-owned per leaf design, outside agent scripted checks.

Unverified criteria

- None. Criteria 1 to 4 verified via file checks plus gate green.
