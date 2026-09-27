# Brief 1: browser-core rendered-review ops

## 1. Goal

Add `emulate_media`, `set_script_enabled`, and `wheel` ops to browser-core per plan D1, D2, D3. `scroll` stays unchanged.

## 2. Numbered acceptance criteria

1. `emulate_media <target> <reduced-motion|none>` overrides/clears `prefers-reduced-motion` via `Emulation.setEmulatedMedia`, with daemon-teardown cleanup.
2. `set_script_enabled <target> <true|false>` toggles script execution via `Emulation.setScriptExecutionDisabled`, with cleanup.
3. `wheel <target> <dx> <dy>` sends `Input.dispatchMouseEvent` with `type: mouseWheel` and the given deltas.
4. All three appear in USAGE help text, `NEEDS_TARGET`, the adapter op table in `browser-core.mjs`, and the ops table in `browser-automation.md`.
5. New `tests/unit/rendered-review-ops.test.mjs` covers valid args for each op and rejects: bad media value, non-boolean script flag, non-finite wheel deltas, missing target.
6. `scroll` behavior and tests unchanged.

## 3. Read-first list

- `.claude/browser-core/scripts/cdp-core.mjs`: `normalizeSetViewport`/`setViewportStr` (~1823), `scrollStr` (~1443), op switch `set_viewport` case (~2189), `buildCommandArgs` (~2428), USAGE (~2480), `NEEDS_TARGET` (~2522)
- `.claude/browser-core/scripts/browser-core.mjs` adapter table (~140-180); copy the `set_viewport` entry shape exactly
- `.claude/browser-core/tests/unit/override-commands.test.mjs` (copy `isActionFailedWith` pattern), `scroll.test.mjs`
- This skill folder's `ponytail.md`
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md` ops table (~35-64)

## 4. Change list and needed interfaces

- `cdp-core.mjs`: add `normalizeEmulateMedia({value})` (accepts only `reduced-motion`|`none`), `normalizeSetScriptEnabled({enabled})` (boolean-like via existing `parseBooleanLike`), `normalizeWheel({dx,dy})` (finite numbers); add `emulateMediaStr`/`setScriptEnabledStr`/`wheelStr` senders; add switch cases; add USAGE lines; add `emulate_media`, `set_script_enabled`, `wheel` to `NEEDS_TARGET`. Mirror `set_viewport` cleanup registration (`registerCleanup` + clear on teardown).
- `browser-core.mjs`: add three adapter entries (`engine: 'cdp'`, `internal` = op name, signature, summary).
- `browser-automation.md`: add three rows to the Control ops table.
- `tests/unit/rendered-review-ops.test.mjs`: new file only.
- CDP payloads: `Emulation.setEmulatedMedia({features:[{name:'prefers-reduced-motion',value:'reduce'}]})` / clear with `{features:[]}`; `Emulation.setScriptExecutionDisabled({value:boolean})`; `Input.dispatchMouseEvent({type:'mouseWheel',deltaX,deltaY})`.

## 5. Do-not, reasons and exceptions

- Do not change `scroll` (plan D2; brief criterion 2 forbids it). Exception: none.
- Do not touch other test files or ops (minimal diff). Exception: none.
- Do not change scope or an interface; return a mismatch with evidence to the plan author instead. Exception: a revised brief from B authorizing the change.
- Restated: `scroll` untouched, no sibling edits, mismatches return with evidence unless B revises this brief.

## 6. Ordered steps

1. In `cdp-core.mjs`, add the three normalize functions + senders + switch cases + USAGE + `NEEDS_TARGET` (criteria 1-4).
2. In `browser-core.mjs`, add the three adapter entries (criterion 4).
3. In `browser-automation.md`, add the three table rows (criterion 4).
4. Write `tests/unit/rendered-review-ops.test.mjs`: valid-args cases per op, then the four rejection cases (criterion 5). Run it red before the impl if impl is not yet written; otherwise run green plus `scroll.test.mjs` to prove no regression (criterion 6).
5. Run section 7 commands.

Advisory size: 4 files, under 12 turns.

## 7. Commands

- `AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bun run test_changed`
- Targeted: `bun run browser-core:test`

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted output of both commands above. No end-to-end artifact for this unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
