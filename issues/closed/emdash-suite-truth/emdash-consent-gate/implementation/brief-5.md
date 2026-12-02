# Sub-brief 5: spine test browser runtime isolation (unit U5)

## 1. Goal

Implement plan decision D5: `spine.test.ts` mints its own short browser runtime per run instead of the shared fixed `/tmp/bc-sp` directory, so two browser tests running concurrently cannot collide on it. Leaf: emdash-consent-gate, criterion 1's concurrency half. The exact pattern to copy is `simple-banner.test.ts` lines 7 and 42–57 in the same directory.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-build-emdash/test/spine.test.ts` deletes the line `process.env["BLEPSIS_RUNTIME_DIR"] ??= path.join(os.tmpdir(), "bc-sp");` and its comment block, and instead — at module scope, before the tests — imports `mintBrowserRuntime, removeBrowserRuntime` from `"../../_shared/libraries/browser-owner/index.mjs"` (same specifier as simple-banner), mints `const browserRuntime = mintBrowserRuntime("bc-sp-")`, saves prior `BLEPSIS_RUNTIME_DIR`/`CDP_PROFILE_DIR` values, and sets BOTH as a pair: `process.env["BLEPSIS_RUNTIME_DIR"] = browserRuntime.link` and `process.env["CDP_PROFILE_DIR"] = path.join(browserRuntime.dir, "browser-profile")`. Pairing is unconditional (`=`, not `??=`): pairing a foreign runtime with this profile makes blepsis pin a profile it did not launch — copy the simple-banner comment explaining this.
2. `afterAll` restores the two prior env values (deleting when previously undefined) and calls `removeBrowserRuntime(browserRuntime)`, mirroring simple-banner exactly.
3. `spine.ts`'s own `setFixtureEnvDefaults` already covers fixture-registry env vars — add NO env-default lines for those.
4. The file otherwise changes nothing: the retry-on-transient-launch loop, both tests, the hashTree check, all assertions.
5. `bun build --target bun --outdir <a fresh mktemp dir> ./.claude/skills/dev-build-emdash/test/spine.test.ts` exits 0 (syntax/type-shape smoke check). Do NOT run the test file itself — A's criterion proofs own it.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/test/spine.test.ts` — the file you edit.
- `.claude/skills/dev-build-emdash/test/simple-banner.test.ts` lines 1–60 — the exact pattern to copy.
- `.claude/skills/_shared/libraries/browser-owner/index.mjs` — `mintBrowserRuntime`/`removeBrowserRuntime` signatures; not edited.
- The implement-issue skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (edit nothing else): `.claude/skills/dev-build-emdash/test/spine.test.ts`.

Interfaces: `mintBrowserRuntime(prefix: string) → { link: string; dir: string }` — `link` is a short `$XDG_RUNTIME_DIR/pm-*` symlink path inside the unix-socket budget, `dir` the real temp dir; `removeBrowserRuntime({ link, dir })` removes both. No preceding worker output consumed; no shared test resource (removing one is the point). Worker worktree creation commit: `ead9da02d30d877ee8b20e1d05e140418704e8d3`.

## 5. Do-not, reasons and exceptions

- Do not run `spine.test.ts` or `route-fidelity.test.ts` — each is a multi-minute browser chain and they are A's criterion proofs. Exception: none.
- Do not edit any other test file, fixture or script. Exception: none.
- Do not keep `??=` for the runtime pair — see criterion 1's reason. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft ead9da02d30d877ee8b20e1d05e140418704e8d3` and make the unit's returned commit once.
- Run commands unattended: no human prompts, no poll or sleep loops, slow commands once in the foreground with the tool timeout above their expected run time; re-express harness denials inside the same grant, never around a secret/`.env`/grant rule — no permitted formulation means a mismatch with the denial text verbatim; name no env file path on a command line; an undeclared needed value is a mismatch. Reason: no human answers a seat's command; there is no exception.
- Do not stop any process by command-line pattern; `akrogon stop-run <run-id>` or return as stuck.

## 6. Ordered steps

1. Read spine.test.ts and the simple-banner pattern.
2. Make the edit per criteria 1–4.
3. Run the smoke check in section 7.
4. Commit as ONE commit on top of the creation commit, message `test(spine): per-run browser runtime replaces shared /tmp/bc-sp` (or equivalent). The final trailer block carries `Test-Change: .claude/skills/dev-build-emdash/test/spine.test.ts brief line "The spine test gets its own short browser runtime instead of the shared /tmp/bc-sp directory": runtime isolation, no expectation changed`.
5. Fill section 8 and return.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `bun build --target bun --outdir "$(mktemp -d)" ./.claude/skills/dev-build-emdash/test/spine.test.ts` — smoke check only. Run it from the worker worktree root after installing dependencies if `node_modules` is absent: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
- No test suite. A runs criterion proofs separately.

## 8. Done-when, evidence and report

Done when the smoke build passes and the commit carries the edit plus its `Test-Change` trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
