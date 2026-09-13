# Sub-brief 4: typecheck-clean the new test files

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/browser-port

Context: `npm run typecheck` in `.claude/browser-core` is already red package-wide (~350 pre-existing implicit-any errors in scripts/ and tests/, plus a malformed jsconfig.json missing a comma after `"moduleResolution": "node"` — do NOT fix jsconfig or other files). The two NEW test files from this leaf add ~25 errors of the same class. Clean only the new files so this leaf adds zero typecheck noise.

## 1. Goal

`tsc --noEmit -p jsconfig.json` reports zero errors in `tests/unit/port-override.test.mjs` and `tests/integration/port-flag.test.mjs`.

## 2. Acceptance criteria

1. Zero `error TS` lines whose path is `tests/unit/port-override.test.mjs` or `tests/integration/port-flag.test.mjs`.
2. Both test files still pass: `node --test --test-concurrency=1 tests/unit/port-override.test.mjs tests/integration/port-flag.test.mjs` → all pass (or skip per existing patterns).
3. No behavior changes — JSDoc annotations, type casts, and narrowing only.

## 3. Read-first

- `.claude/browser-core/tests/unit/port-override.test.mjs`, `tests/integration/port-flag.test.mjs` — the files to fix
- `.claude/browser-core/tests/unit/discovery.test.mjs` — existing JSDoc style (`/** @type {string | undefined} */` etc.)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

- `port-override.test.mjs`: annotate the `{}` index target (:19), `saved` param (:24), and `catch (e)` unknown narrowing (:194–244) — `e instanceof Error ? e.message : String(e)` or `/** @type {Error} */ (e)` casts, matching repo style.
- `port-flag.test.mjs`: `AddressInfo` narrowing for `server.address().port` (:23), JSDoc param types on helper functions (:29, :40, :52, :65), and the env object spread type (:73) — e.g. `/** @type {Record<string, string>} */` on the returned env or annotate the helper's return.

## 5. Do-not

- Do not touch `jsconfig.json`, `scripts/`, `tests/helpers/`, or any other test file — pre-existing errors there are not this leaf's scope.
- No `@ts-ignore`/`@ts-expect-error` — real annotations only.
- Mismatch → return evidence to B; exception is a revised brief from B.

## 6. Ordered steps

1. `cd .claude/browser-core && npx tsc --noEmit -p jsconfig.json 2>&1 | grep -E "port-override|port-flag"` → baseline list.
2. Annotate both files.
3. Re-run the grep (expect empty) and the node --test command (expect green).

Advisory size: 2 files, under 15 turns.

## 7. Commands

```
cd .claude/browser-core && npx tsc --noEmit -p jsconfig.json 2>&1 | grep -E "port-override|port-flag"; node --test --test-concurrency=1 tests/unit/port-override.test.mjs tests/integration/port-flag.test.mjs
```

## 8. Done-when, evidence and report

Grep empty + tests green, pasted. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
