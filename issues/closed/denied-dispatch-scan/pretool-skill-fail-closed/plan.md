# Plan: pretool-skill-fail-closed

Add `"onFailure": "block"` to the PreToolUse `Skill` hook entry that runs `pretool-skill.ts` in `.claude/settings.json`, keeping `"timeout": 8`. Hosts at Claude Code 2.1.295+ (proven on 2.1.306 at charting, `readiness.yaml` `proofs`) then block the Skill call when the hook times out, fails to start, exits other than 0/2 or prints invalid output — closing the silent-launch class behind Tamdoma/tamdoma-framework#337. Base 70541b90a.

## Decisions

- **D1 — Settings-only, one key.** `.claude/settings.json` `hooks.PreToolUse` entry with `"matcher": "Skill"` whose command is `bun "$CLAUDE_PROJECT_DIR/.claude/hooks/pretool/pretool-skill.ts"` gains `"onFailure": "block"` beside `"type"`, `"command"`, `"timeout": 8`. No other entry changes; `HOST_VERSION_FLOOR` (`effort-guard.ts:10`, `2.1.280`), `classifyEvidence`, `mismatchReason`, `effort-preflight.ts` and all `.ts` under `.claude/hooks/` stay untouched (design exclusions; the single-pass reconcile belongs to `denied-scan-single-pass`).
- **D2 — Test lives in `hook-runtime-overhead.test.ts`.** New case beside the existing `settings remove no-op grep hook…` case, which already reads the real `.claude/settings.json`. `hook-syntax.test.ts` types entries narrowly (`type`/`command`/`args`, matcher untyped) so extending it means touching its parser for one assertion; `pretool-skill.test.ts` is a spawn harness, wrong boundary for a static JSON assertion. The test parses the file, finds the PreToolUse entry with `matcher === 'Skill'` whose hook command contains `pretool-skill.ts`, and asserts `onFailure === 'block'` and `timeout === 8`. It holds no hand-copied entry list.
- **D3 — Criterion 2 is diff evidence.** `git diff` on the merge head shows only the one key plus the test file; no command re-proves an unchanged file.
- **D4 — No settings-rewrite path.** Confirmed: `effort-settings.ts` reads settings files only; `admin-factory-update`'s `replay-consumer.ts` copies `.claude/settings.json` content verbatim (writeFileSync of read content, :363); nothing under `.claude/hooks/` writes the file. The unknown key cannot be dropped by a repo path. Residual (design): hosts < 2.1.295 behavior with the key is undocumented; hosts in use run 2.1.306.
- **D5 — Serial-solo run.** One unit, one wave; A implements the plan with no workers (implement-issue serial-solo rule).

## Read-first

- `.claude/settings.json` — the `hooks.PreToolUse` `Skill` entry gaining the key; surrounding entries that must not change.
- `.claude/hooks/tests/hook-runtime-overhead.test.ts` — `readRepoFile` helper and the existing settings case to extend beside.
- `.claude/hooks/tests/hook-syntax.test.ts` — `testConfiguredHookScripts`, the other settings reader (unchanged; extra key ignored by its narrow type).
- `.claude/hooks/infrastructure/effort-guard.ts:10` — `HOST_VERSION_FLOOR`, named to confirm it stays.
- `.claude/hooks/infrastructure/effort-settings.ts:80,97-98` — settings reads only (D4).
- `.claude/skills/admin-factory-update/test/replay-consumer.ts:363` — verbatim settings replay (D4).
- `readiness.yaml` `proofs` — the 2.1.306 timeout-block charting proof criterion 1 cites.
- `learnings/LESSONS.md` — 2026-09-13 `bun test` `./`-prefix lesson.

## Interfaces

None. The change is a JSON key consumed by the Claude Code host and one test case on the real file.

## Waves

### Wave 1

- **U1 — `onFailure: "block"` on the pretool-skill entry.**
  Owns: `.claude/settings.json` (product), `.claude/hooks/tests/hook-runtime-overhead.test.ts` (planned test, committed first).
  Implements D1–D4. Prerequisite: none.

One wave, one unit → serial-solo; A implements with no workers.

## Done-criteria verification

| # | Criterion | Proof command | New test / intended red on base | Size | Rerun trigger |
|---|-----------|---------------|---------------------------------|------|---------------|
| 1 | PreToolUse `Skill` entry for `pretool-skill.ts` carries `"onFailure": "block"`, `"timeout": 8` unchanged; blocks a Skill call on hook timeout on 2.1.306 | `akrogon run-check --name 'onfailure-key' -- bun test ./.claude/hooks/tests/hook-runtime-overhead.test.ts` | New case `settings PreToolUse Skill hook fails closed on hook failure` asserting `onFailure === 'block'` and `timeout === 8`. Observed red on base 70541b90a (check `onfailure-key` exit 1, log `implementation/check-onfailure-key-1792590240212-3962006.log`): `Expected: "block", Received: undefined`; 5 pass / 1 fail. Host blocking behavior: charting proof `readiness.yaml` `proofs` (control vs `onFailure: "block"` on 2.1.306), not re-run — the leaf has no model-call allowance. | seconds | any edit to `.claude/settings.json` hook entries |
| 2 | Every other hook entry in `.claude/settings.json`, `HOST_VERSION_FLOOR` and the evidence classification unchanged | `git diff` on the leaf head: one JSON key + one test file only | none — diff is the observation | seconds | final commit before merge |

Blocking leaf checks: `checks.cheap` (`bun run framework:verify:cheap` under install lock) as configured; `hooks:selftest` covers the touched test file through `framework:verify` at merge. The brief names no whole run.

## Planned tests (committed before product code)

`.claude/hooks/tests/hook-runtime-overhead.test.ts` — append one case after the existing settings case:

```ts
test('settings PreToolUse Skill hook fails closed on hook failure', () => {
  const settings = JSON.parse(readRepoFile('.claude/settings.json')) as {
    hooks: { PreToolUse: Array<{ matcher?: string; hooks: Array<{ command?: string; timeout?: number; onFailure?: string }> }> };
  };
  const entry = settings.hooks.PreToolUse
    .filter((e) => e.matcher === 'Skill')
    .flatMap((e) => e.hooks)
    .find((h) => typeof h.command === 'string' && h.command.includes('pretool-skill.ts'));
  expect(entry?.onFailure, 'pretool-skill PreToolUse hook should set onFailure: "block" so a hook timeout or failure blocks the Skill call (issue #337)').toBe('block');
  expect(entry?.timeout, 'pretool-skill PreToolUse hook timeout stays 8').toBe(8);
});
```

Commit carries `Test-Change: .claude/hooks/tests/hook-runtime-overhead.test.ts added fail-closed settings case, no existing expectation changed` per the trailer rule.

## Acceptance notes / limitations

- Host blocking is proven only for the timeout case on 2.1.306 at charting; crash and bad-exit cases are documented upstream, not run (readiness.yaml `limits`).
- Hosts 2.1.280–2.1.294 keep today's fail-open behavior; below-floor handling of the unknown key is undocumented (design residual, accepted).
- Once landed, a pretool-skill run overrunning 8 s blocks the Skill call loudly until `denied-scan-single-pass` lands; the fork accepts this as intended (design residual).
- Brief says "preToolSkill entry gains onFailure" — consistent with design's settings-only pick; no brief/design conflict.

## Docs affected

No agent or human doc requires content edits: the change is one settings key; hooks docs name no per-entry keys. `.claude/hooks/AREA.md` and guides describe hook mechanics, not this flag.
