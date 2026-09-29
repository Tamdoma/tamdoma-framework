# Brief-1: write-destination core (vocabulary, routing, labels)

## 1. Goal

Land plan decisions D1-D4: the `write-destination` path class in the manifest vocabulary, forward-path routing for labeled entries, and the 6 labels on the 5 redirect-continuity subroutines. Red is already recorded in `plan.md` (absent destination refused with `Input path "redirect_coverage_report_path" references non-existent file`); this unit provides green. No new test coverage here (units 2-3 own it).

## 2. Numbered acceptance criteria

1. `MANIFEST_PATH_CLASSES` contains `workspace-artifact-root` and `write-destination`, and `bun run hooks:typecheck` passes.
2. A required path entry with `path_class: write-destination` and an absent but secure value validates; a `..` traversal value is refused; an existing file is accepted (shown by the step-8 probe).
3. All 6 keys carry the label and stay required; subroutine diffs touch only those input entries.
4. Existing closed-set assertions encode the 2-value set and the touched test file passes.
5. `requiresVerification` is untouched: labeled keys still require `verified_inputs` listing (no code change; verified by reading, not editing).

## 3. Read-first list

- `.claude/hooks/types/contracts.ts` (line 2)
- `.claude/hooks/validation/validate-handoff-schema.ts` lines 417-446, 770-800, 862-890
- The 5 subroutine files in section 4
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/redirect-crawl-input/write-destination-inputs/plan.md` (D1-D4, O1)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the existing `workspace-artifact-root` branch inside `validatePathInput`/`validateForwardPathInput`. Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Prerequisites: none (first unit). Owned paths: the 2 hook files, the 5 subroutine files, and only the stale closed-set assertion lines in `.claude/hooks/tests/validate-handoff-schema.test.ts`. No shared test resource. Downstream units branch from this commit.

- `contracts.ts:2`: `['workspace-artifact-root']` becomes `['workspace-artifact-root', 'write-destination']`.
- `validate-handoff-schema.ts` `validateManifestInput`: extend `forwardPath` with `|| input.path_class === 'write-destination'` so labeled entries call `validateForwardPathInput(value, input)`. Touch nothing else in the validator.
- Labels (add `path_class: write-destination` to the required entry, keep `key`/`type`/`description`):
  - `test-audit-technical-seo/subroutines/prep/redirect-inventory.md`: `existing_url_inventory_path`
  - `dev-build-redirects/subroutines/phases/propose-map.md`: `proposed_redirect_map_path`, `mapping_decisions_path`
  - `dev-build-redirects/subroutines/phases/review-and-freeze.md`: `approved_redirect_map_path`
  - `dev-build-redirects/subroutines/phases/emit-map.md`: `public_redirects_path`
  - `test-verify/subroutines/verify/redirect-continuity.md`: `redirect_coverage_report_path`
- Test file: grep for assertions encoding the 1-value set (known: `'path_class' must be one of [workspace-artifact-root]` near line 2272) and update the message text to the 2-value set. Minimal text fixes only.

Interfaces: `validateForwardPathInput(value, input)` (existing, security-only for this class); `validateHandoffSchema(handoff, skill)` for the probe.

## 5. Do-not, reasons and exceptions

- No new validators, helpers, or abstractions. Reason: the forward path already exists; D2 is one condition. Exception: none.
- No edits to any `SKILL.md`, `extension.yaml`, routes, parent manifests, or `outputs_written`. Reason: locked scope and O1 reserve production addressing for review. Exception: a revised brief from B.
- No new test files or new coverage. Reason: units 2-3 own those files; overlap breaks cherry-picks. Exception: none.
- No `checksums.json` edit. Reason: unit 4 owns it after all hook-tree writes. Exception: none.
- No behavior change for unclassed or `workspace-artifact-root` paths. Reason: regression risk outside the fix. Exception: none.
- On any conflict between this brief and the live code, return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from B authorizing the change.

Restated: stay inside the owned paths because parallel units and locked scope depend on it; the only way out of scope is a revised brief from B.

## 6. Ordered steps

0. `bun install` in the worktree root (criterion: install clean).
1. Read every section-3 path (criteria 1-5).
2. Edit `contracts.ts` (criterion 1).
3. Edit the `forwardPath` condition (criterion 2).
4. Add the 6 labels (criterion 3); `git diff` the 5 files to confirm entry-only changes.
5. Grep stale closed-set assertions, update message text (criterion 4).
6. `bun run hooks:typecheck` (criterion 1).
7. Section-7 command (criteria 1-4).
8. Targeted `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts`, then the green probe below from the worktree root (criteria 2, 4). It must print `valid: true`.
9. `git add` only owned paths and commit with message `write-destination-inputs: core vocabulary, routing, labels (U1)`.

Green probe (same shape as the plan's recorded red probe):

```bash
bun -e '
import("./.claude/hooks/validation/validate-handoff-schema.ts").then(m => {
  const h = { $schema: "handoff-v1", id: "probe-1", skill: "test-verify", mode: "direct",
    route: "redirect-continuity",
    inputs: { existing_url_inventory_path: ".claude/skills/test-verify/SKILL.md",
      approved_redirect_map_path: ".claude/skills/dev-build-redirects/SKILL.md",
      public_redirects_path: ".claude/skills/dev-build-redirects/SKILL.md", dist_root: ".claude/skills",
      redirect_coverage_report_path: ".spec/_probe-missing/coverage-report.json" },
    outputs: { log_path: ".spec/_probe-missing/run.log" },
    verified_inputs: ["existing_url_inventory_path","approved_redirect_map_path","public_redirects_path","dist_root","redirect_coverage_report_path"],
    user_confirmation: { proceed: true } };
  const r = m.validateHandoffSchema(h, "test-verify");
  console.log("valid:", r.valid); console.log(r.errors.join("\n"));
});'
```

Advisory size: about 8 files, under 32 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

The changed-test command only, from the worktree root:

```bash
export AKROGON_BASE=67f9c6f64ecdaa0ff577e7197f82fee6f063df53; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold, the section-7 command and targeted file run are pasted green, the probe prints `valid: true`, and exactly one commit holds only owned paths. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
