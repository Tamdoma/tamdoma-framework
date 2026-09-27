# Brief 4: pin-table test plus regeneration test

## 1. Goal

Plan D9 (pin-table part) and leaf criteria 2 and 5: a committed test proves the live pins match the design table and regeneration is stable.

## 2. Numbered acceptance criteria

1. The new test scans all 83 top-level `.claude/skills/<name>/SKILL.md` files and asserts `model: claude-opus-5-5` plus the design-table effort on each, with totals 6 high, 10 low, 67 medium.
2. The scan ignores nested files such as `_shared/libraries/*/SKILL.md`, proven by a test.
3. The regeneration test copies `make-batch-slots.sh`, `batch-slot-pool.json`, and the 5 committed slots into a temp git repo, runs the script, and asserts every slot has `model: claude-opus-5-5` / `effort: medium` and is byte-identical to the committed slot.
4. The assertion logic is shown red on a temp fixture with a wrong pin and green on the live repo.
5. Changed-test command below passes.

## 3. Read-first list

- This brief's section 4 (the binding table)
- `.claude/hooks/tests/contracts-verify.test.ts` lines 1-40 (fixture style: `mkdtempSync`, cleanup in `afterAll`, `bun:test` only)
- `.claude/skills/_shared/scripts/make-batch-slots.sh` (what the regen test copies and runs)
- `.claude/hooks/AREA.md` (test rules: one file per module, `bun:test`, run from repo root)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

New file `.claude/hooks/tests/skill-effort-pins.test.ts` only.

Expected table embedded in the test (copied from the locked design; do NOT import the oracle from `contracts-verify.ts`, so this test checks pins against the design independently):

- HIGH: `admin-design-mini-blueprint`, `arch-create-ia`, `arch-create-wireframe`, `test-audit-journey-strategy`, `test-audit-technical-seo`, `write-draft-landing-copy`.
- LOW: `admin-satellite-help`, `admin-project-status`, `admin-factory-update`, `arch-define-entity`, `test-content-quality`, `write-satellite-content`, `arch-differentiate-satellite-anatomy`, `write-satellite-publish-cadence`, `admin-apply-framework-update`, `admin-schema-sync`.
- MEDIUM: every other top-level skill dir with a `SKILL.md`.

Scanner function takes a repo-root parameter: read top-level dirs of `<root>/.claude/skills/`, keep entries with a direct `SKILL.md` child (never descend), parse `^model:`/`^effort:` lines (strip trailing `#` comments), compare against the table-or-medium rule. Tests: live repo root resolves from the test file location (no cwd assumption); assert 83 files, per-file pins, and 6/10/67 totals. Nested test: assert at least one `_shared/libraries/*/SKILL.md` exists on disk and none appears in the scan result.

Regen test: `mkdtempSync` under `os.tmpdir`, `git init`, copy the script (preserve the exec bit; `chmod 0o755` after copy), `batch-slot-pool.json`, and the 5 slot dirs into the same relative layout, run the script with cwd set to the temp repo (it uses `git rev-parse --show-toplevel`), then assert pins in every regenerated slot and byte equality with the committed slots (`readFileSync` buffer compare). Cleanup in `afterAll`.

Red evidence: call the assertion helper against a temp fixture tree with one wrong pin and show it throws; green is the live-repo run.

## 5. Do-not, reasons and exceptions

- Do not import the oracle or any verifier code. This test must fail if pins and design disagree even when pins and oracle agree. Exception: none.
- Do not change any `SKILL.md`, script, or verifier file. Exception: none.
- Do not write outside `os.tmpdir()` except reading the live repo. Exception: none.
- Do not change scope. Return a mismatch with evidence instead. Exception: a revised brief from B authorizing that change.
- Reasons restated: the test stays an independent check, the diff stays one file, temp writes stay contained, scope stays locked unless B revises the brief.

## 6. Ordered steps

1. Write the scanner plus the wrong-pin fixture check, run the targeted file, show the red case failing as expected (criteria 1, 4).
2. Add the live pin-table test, the nested-exclusion test, and the regen test; run the targeted file green (criteria 1-3).
3. Run the section 7 command (criterion 5).

Targeted file: `bun test --isolate ./.claude/hooks/tests/skill-effort-pins.test.ts` (note the `./` prefix).

Advisory size: about 1 file and under 12 turns.

## 7. Commands

Run from the worktree root:

`AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bash -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`

plus the targeted test file in steps 1-2 for red/green evidence only.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold. Paste the red run, the green run, and the section 7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
