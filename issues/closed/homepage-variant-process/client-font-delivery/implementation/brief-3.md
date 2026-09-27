# Brief 3: package.json test wiring

## 1. Goal

Wire the two new self-tests into `package.json` scripts and `framework:verify:core`. Covers plan D11.

## 2. Numbered acceptance criteria

1. `package.json` has `test:font-delivery` running `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-font-delivery`.
2. `package.json` has `test:font-inputs` running `bun .claude/skills/_shared/scripts/check-font-delivery.ts --self-test`.
3. Both scripts are appended to `framework:verify:core` so the core chain runs them.
4. `bun run test:font-delivery` and `bun run test:font-inputs` each exit 0.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Worktree `package.json` scripts block (read the current `test:*` entries and `framework:verify:core`)
- Leaf `plan.md` D11

Open the grounding index only if a path above is missing.

## 4. Change list and needed interfaces

Edit in the worktree:

- `package.json` only: add the two scripts (exact commands from criteria 1-2) and append `bun run test:font-delivery` and `bun run test:font-inputs` to the `framework:verify:core` chain. Depends on briefs 1 and 2 having landed; verify the target files exist before editing.

## 5. Do-not, reasons and exceptions

- Do not touch any other file. Reason: this brief is wiring only. Exception: none.
- Do not reorder or reformat the existing `framework:verify:core` chain. Reason: minimal diff, avoids breaking other leaves. Exception: return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: reasons are wiring-only scope and a minimal diff on a shared chain. The only exception path is a mismatch return leading to a revised brief from B.

## 6. Ordered steps

Advisory size: 1 file, under 4 turns.

1. Confirm the two target scripts exist on disk (briefs 1 and 2 landed), then edit `package.json` (criteria 1-3).
2. Run both new scripts (criterion 4) and paste results.

## 7. Commands

Run from the worktree root. This is the only regression command:

```bash
export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Feature checks used inside the steps: `bun run test:font-delivery` and `bun run test:font-inputs`.

## 8. Done-when, evidence and report

Done when all four criteria hold and the section-7 command passes. Paste command results. No end-to-end artifact is owed by this brief.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
