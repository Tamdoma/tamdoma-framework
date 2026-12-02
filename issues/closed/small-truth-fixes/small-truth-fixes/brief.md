# Brief: small-truth-fixes

## What

Six small fixes in separate files. Each makes one surface match what the live path does.

1. #960, `_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts`: `fixtureDirectories` returns `[root]` when `root` holds `expected.json`, and a run that collects zero fixtures fails naming the root.
2. #968, `package.json`: `lint` becomes `biome lint --diagnostic-level=error .claude integrations shared`.
3. #971, `admin-factory-update/test/release-publisher.ts`: `publishRelease` passes `ref: "HEAD"`. `test/framework-history/wrangler-removed.fixtures.ts` drops its two `update-ref refs/heads/main` lines and their comment, and publishes the old release from a checkout detached at the pin.
4. #976, `test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts`: `CONSUMER` becomes `path.join(ROOT, '.temp', 'capture-analysis-validation', 'consumer')` and `RUN_REL` becomes `path.join('.temp', 'capture-analysis-validation', 'run')`. The comment above `CONSUMER` that names "the shared proof-34b consumer" is reworded. `RECORDINGS` and the header comments naming `kit/fixtures/recordings/pass-two-review-notes` stay. `workflow/scripts/check-context-acceptance.test.ts` loses `OLDEV` and the stale-evidence test gated on it.
5. #980, `design-create-mockup/kit/video-playback.md`: the reference controller sets `controls` only when `play()` rejects with `NotAllowedError`, and the rule sentence says native controls appear when autoplay is denied.
6. #985, `_template/SKILL.md` (the batch allowed-tools rule comment) and `workflow/orchestrator/parallel.md` (the minimal `allowed-tools` clause): each says the `!` startup line runs under the `Bash(bun:*)` entry in `.claude/settings.json`, so a batch skill's `allowed-tools` lists only the tools its own steps use.

## Why

Each surface states or does something the live path does not:

- #960: a `--fixtures-root` pointed at one fixture folder runs zero cases and exits 0.
- #968: `bun run lint` prints "Found 1 error" and hides the error behind 29,744 warnings and infos.
- #971: the release publisher builds from `refs/heads/main`, not the checkout, so a fixture had to move `main` by hand.
- #976: the capture script hard-codes one machine's absolute path and closed-leaf folder names, and a test is gated on a folder that exists nowhere.
- #980: any `play()` rejection, including a transient `AbortError`, shows native controls on a video that keeps playing.
- #985: the template and `parallel.md` teach a startup-permission rule that `.claude/settings.json` already makes untrue.

## Done-criteria

1. `verify-fixtures.ts --fixtures-root <one fixture folder>` runs that fixture and reports its result; `--fixtures-root <empty folder>` exits non-zero naming the folder; the default run over the parent folder runs the same cases as before. Proof: own test at the CLI, the zero-case check red on the base. (#960)
2. `bun run lint` on a tree holding one lint error prints that error with its file and position and exits non-zero; on the clean repo it exits 0. Proof: a scratch-copy run like the charting proof `biome-error-level`, plus `bun run lint` on the repo. (#968)
3. `publishRelease` on a framework clone whose checkout is detached away from `main` builds a release whose parent is the checkout's commit. `wrangler-removed.fixtures.ts` passes with no `update-ref` of `main`. Proof: own test or the fixture run, red on the base (the base throws the `git rm` error, see charting proof `release-from-head`); `bun run test:factory-update` passes. (#971)
4. `capture-analysis-validation.ts` holds no `/home/ivan` path, no `proof-34b`, no `consumer-pass-two-review` and no `.temp` path built from `pass-two-review-notes`; `RECORDINGS` still names the recording folder, and the committed recording under `kit/fixtures/recordings/pass-two-review-notes/` is unchanged. `check-context-acceptance.test.ts` holds no `OLDEV` and passes. Proof: typecheck, a grep, and the test file run. The capture script is not run: its only run is a paid capture launch. (#976, C)
5. The reference controller in `video-playback.md` calls `offerManual` only when the rejection has `name === 'NotAllowedError'`, and the controller text still matches `record-mockup-video.ts` `assertVideoMarkup`'s controls check (`controls\s*=\s*true|setAttribute\(\s*['"]controls['"]`). Proof: a grep of the new controller text against that regex, and a grep showing `media-asset-integration.md` holds no second copy of the controller. `assertVideoMarkup` is private and runs only inside a paid recording, so it is not imported or run. (#980, B,C)
6. `_template/SKILL.md` and `parallel.md` no longer tell batch skills to add tools for the `!` startup line, and name `Bash(bun:*)` in `.claude/settings.json` as what allows it. No batch skill frontmatter changes. Proof: diff review. (#985)
7. Lesson lines retired per the lesson rule, each with `Applied` in its history file: 2026-11-20 (fixtures-root leaf dir vacuous), 2026-11-18 (publishRelease reads main), 2026-09-18 (stale authoring guidance regenerates the defect). The 2026-09-23 (leaf path hardcoded) and 2026-10-11 (`.catch(reveal)` on `AbortError`) lines stay: their patterns remain reachable elsewhere.
