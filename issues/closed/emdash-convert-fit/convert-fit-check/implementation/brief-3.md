# Brief 3 — launch-preflight fit wiring (unit U3, wave 2)

Worktree: /home/ivan/.akrogon/worktrees/framework/convert-fit-check-u3
Run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree before testing.
The wave-1 unit already landed: `scripts/lib/convert-fit.ts` exports `collectConvertFitFindings` and is committed on the HEAD your worktree detached from. Read it first; do not modify it — a gap there is a mismatch return.

## 1. Goal

Wire the convert fit collector into `runLaunchPreflight` before its deploy-config write, require a composition-maps input on the preflight CLI, and update the route doc + SKILL.md wording. Plan decisions D2 (preflight refusal keeps `LAUNCH_PREFLIGHT_FAILED`), D10, D11, D13.

## 2. Acceptance criteria

1. `runLaunchPreflight` requires `compositionMapsDir`; on a fit-broken fixture it throws `CodedError("LAUNCH_PREFLIGHT_FAILED", ...)` whose message lists every finding line, before the deploy-config write and before evidence writes — config and evidence dir byte-unchanged.
2. `launch-core.ts --preflight` requires `--composition-maps <dir>` (both flag forms), missing → `USAGE` exit 2; usage string updated.
3. `subroutines/launch/launch-preflight.md` gains the `composition_maps_path` required input, the flag in its command, and a paragraph: preflight runs the read-only convert fit check, findings refuse with one `LAUNCH_PREFLIGHT_FAILED` listing them all, and the fix table lives in `subroutines/convert.md`'s Finding codes section (link it, don't duplicate).
4. `SKILL.md` launch-preflight subroutine row mentions the fit check.
5. `route-cli.test.ts` preflight call sites pass `--composition-maps`; `launch-preflight.test.ts` passes — it already gained `compositionMapsDir` on `setupCompleteFixture`.

## 3. Read-first

- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` (`RunLaunchPreflightInput` :52, `runLaunchPreflight` :127 — collector goes after the brand-file check and before `const nextConfig` ~:215; CLI `parseLaunchArgs` ~:860 and `cliMain`)
- `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` (wave-1 output — signature `{ projectDir, deployConfigPath, compositionMapsDir, offerSlug }`; preflight passes `offerSlug: null`)
- `.claude/skills/dev-build-emdash/subroutines/launch/launch-preflight.md`, `.claude/skills/dev-build-emdash/subroutines/convert.md`
- `.claude/skills/dev-build-emdash/SKILL.md` (subroutine table row for launch-preflight)
- `.claude/skills/dev-build-emdash/test/route-cli.test.ts` (preflight call sites ~:342, ~:773, ~:776; `setupPreflightFixture` returns `{ projectRoot, registryPath, deployConfigPath, evidenceDir }`)
- `.claude/skills/dev-build-emdash/test/launch-preflight.test.ts` (fit-check test already committed)
- ponytail.md in this skill folder

## 4. Change list and interfaces

### `scripts/launch-core.ts`

- `RunLaunchPreflightInput`: add `compositionMapsDir: string`.
- `runLaunchPreflight`: after the brand-file block and before `const nextConfig`, call `collectConvertFitFindings({ projectDir: projectRoot, deployConfigPath, compositionMapsDir: path.resolve(input.compositionMapsDir), offerSlug: null })`; on `findings.length > 0` throw `new CodedError("LAUNCH_PREFLIGHT_FAILED", "conversion fit check failed:\n" + findings.map(...).join("\n"))` using the same `- <code> <path>: <detail> — fix: <fix>` line format write-profile uses.
- `parseLaunchArgs`: add `--composition-maps` / `--composition-maps=` handling; preflight mode requires it (USAGE line + check). `--launch` and `--recover-gate-close` must NOT accept it (add to the "takes only" guard symmetry — mode-restricted flag: error when passed under another mode).
- `cliMain` preflight branch: pass `compositionMapsDir: args.compositionMaps` into `runLaunchPreflight`.

### `subroutines/launch/launch-preflight.md`

- `inputs.required`: add `composition_maps_path` (type path, "Composition maps directory the fit check reads for section roles").
- Command gains `--composition-maps <composition_maps_path>`.
- New paragraph after the command: the run also performs the read-only convert fit check; any finding refuses with one `LAUNCH_PREFLIGHT_FAILED` error listing every finding (`code path: detail — fix:`), before the deploy config or evidence dir is touched. The per-code fix table is in `subroutines/convert.md`'s Finding codes section. (The sibling unit writes that table in the same wave; if it is absent when you edit, still reference it.)

### `SKILL.md`

Subroutine row for `launch/launch-preflight`: description becomes "Check registry keys, brand files, the import guard, and the convert fit check before conversion." — or equivalent minimal wording.

### `test/route-cli.test.ts`

Three preflight CLI invocations (~:342 `launchCliMain`, ~:773 `launchCliMain`, ~:776 `runCli`) gain `"--composition-maps", path.join(fix.projectRoot, "inputs", "composition-maps")`. Also update `setupPreflightFixture`'s `PreflightFixture` interface ONLY if a call site needs a new field — it does not; use `fix.projectRoot`. Commit trailer required: `Test-Change: .claude/skills/dev-build-emdash/test/route-cli.test.ts adds --composition-maps to the three preflight invocations for the new required flag; no existing expectation changed`.

Do NOT touch `test/launch-preflight.test.ts` — its `compositionMapsDir` plumbing already landed.

## 5. Do-not

- No collector changes, no new findings; write-profile.ts, spine.ts, convert.md's step commands, and write-profile.test.ts belong to the sibling unit (you may read convert.md; if the Finding codes section is not there yet, reference it anyway — same wave).
- Preflight's own registry/config/env/brand checks keep their exact order and messages; the collector runs after them.
- No test writing; a planned test that stays red once your code is right is a mismatch return.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from A.

## 6. Ordered steps

1. Read launch-core + convert-fit.
2. Rewire launch-core (input, call, CLI flag, usage).
3. Edit launch-preflight.md + SKILL.md.
4. Edit the three route-cli call sites.
5. Run targeted commands.
Advisory: ~4 files, under 25 turns.

## 7. Commands

```bash
bun test ./.claude/skills/dev-build-emdash/test/launch-preflight.test.ts
bun test ./.claude/skills/dev-build-emdash/test/route-cli.test.ts -t "preflight"
```

Both must be green. If route-cli's `-t "preflight"` filter runs the `USAGE` case (`exits 2 on missing required input`), that stays green because it omits required args anyway.

## 8. Done-when, evidence and report

- launch-preflight.test.ts fully green, including the fit-check case.
- route-cli preflight cases green.
- Commit on your detached HEAD; return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
