# Brief 5: preflight reports the installed version only

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-evidence-lag-u5`
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/effort-guard-false-blocks/effort-evidence-lag/plan.md` (D7)
Design: `/home/ivan/Work/infra/tamdoma/framework/issues/open/effort-guard-false-blocks/effort-evidence-lag/design.md` (effort-preflight.ts)

## 1. Goal

Strip the running-version read from the effort preflight script so it reports the installed version only (plan D7), with a test pinning its output shape.

## 2. Numbered acceptance criteria

1. `effort-preflight.ts` imports nothing from `transcript-host`, reads no running version, accepts no `--transcript`/`--session-id`/`--tool-use-id` arguments, and emits no `running_version` field.
2. The script prints exactly `env_override`, `caps`, `available_models`, `unreadable_sources`, `installed_version`, `floor`, and always exits 0; the header comment describes the installed-only report.
3. New `effort-preflight.test.ts` runs the script, expects exit 0, and asserts the section-4 shape with `floor === HOST_VERSION_FLOOR` and no `running_version` key.
4. `bun run hooks:typecheck` passes for the files this brief owns.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/scripts/effort-preflight.ts` (full file, 70 lines)
- `.claude/hooks/infrastructure/effort-guard.ts` (`HOST_VERSION_FLOOR` `:11`)
- `.claude/hooks/infrastructure/effort-settings.ts` (`EffortSettings` shape for the output fields)
- Copy this pattern: `posttool-skill.test.ts` `spawnSync('bun', [SCRIPT_PATH], { cwd, env })` for running a script from a test.

## 4. Change list and needed interfaces

Owned paths (no other files): `.claude/hooks/scripts/effort-preflight.ts`, new `.claude/hooks/tests/effort-preflight.test.ts`. No prerequisites. No shared test resources.

```ts
// stdout JSON, exact keys:
{ env_override: string | null; caps: EffortCap[]; available_models: string[];
  unreadable_sources: string[]; installed_version: string; floor: string }
```

Edits: drop the `:17` import, the `:55-57` running-version read, the `:64` field, the three `argValue` calls plus the now-unused `argValue` helper, and rewrite the `:2-12` header. Keep `installedVersion()`, settings handling, and exit-0 behavior. Test: spawn `bun <script>` with the repo root as cwd, parse stdout, assert the six keys (and only those), `floor` equals the imported `HOST_VERSION_FLOOR`, and `installed_version` is a non-empty string (`unknown` is acceptable when no `claude` binary exists).

## 5. Do-not, reasons and exceptions

- Do not change `effort-settings.ts`, `effort-guard.ts`, or any other script: out of scope. Exception is a revised brief from B.
- Do not keep reading the dropped CLI flags for backward compatibility: D7 removes them outright.
- Do not assert a specific `installed_version` value: the binary version varies by machine; assert presence and type only.
- Do not regenerate `checksums.json`: B does that last after all units land.
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Restated: the exclusions hold because neighboring modules are pinned or owned elsewhere and the checksums step must stay last; only a revised brief from B lifts them.

## 6. Ordered steps

1. Read the section-3 files; edit the script per section 4 (criteria 1-2).
2. Write the test: run it against the unmodified script first to show the `running_version` key failing the shape assertion (red), then show green with the new script (criterion 3).
3. Run the section-7 commands; paste results in the report.

Advisory size: about 2 files and under 8 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run in the worktree, in this order (`bun install` first, then targeted checks, then the regression net):

```bash
bun install
bun test --isolate ./.claude/hooks/tests/effort-preflight.test.ts
git grep -n "running_version|findRunningVersion" -- .claude/hooks/scripts/effort-preflight.ts
bun run hooks:typecheck
export AKROGON_BASE=fa6c347b1a36444e4028c8ff7c7aff413db8b30b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

B runs the full suite separately; do not substitute it here. (The `git grep` inverts: it must return nothing.)

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted command results. No end-to-end artifact is owed by this brief.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
