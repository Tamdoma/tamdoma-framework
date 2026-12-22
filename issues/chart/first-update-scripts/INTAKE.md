# Intake: first-update-scripts

## Scope

After a first framework:update, the consumer package.json holds no script that the release drops.

Grouping (A): the five reports are four causes. name-coverage (#1070), first-update-scripts (#1074), composition-refs (#1071), variant-rounds (#1072, #1073).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1074
- Operator: door message 2026-12-16 (switch-on)
- Operator: door message 2026-12-16 (dispatch)

## Source: Tamdoma/tamdoma-framework#1074

# framework:verify:cheap fails in a fresh consumer after framework:update: markerless package.json merge keeps release-forbidden dev scripts whose test folders the release removes (suspected)

Source: Tamdoma/tamdoma-framework#1074
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1074

Origin repo: private consumer repository (withheld, client work)

Unverified intake.

## Observation

In a new consumer made from a fresh clone of `main` (HEAD `36a8a264a5`), `bun run framework:update` succeeded (`Updated to b69c141a22deae29d1aedf5774b8e2ac14c11e3a (15230 files).`, exit 0). Right after, `bun run framework:verify:cheap` exits 1. Four of its checks fail. Typecheck, lint, contracts (warnings only), skills:scan and sections:scan pass.

- `check:verify-wiring`: 36 violations. Every `test:lane-*` root points at a missing folder, for example `wiring: test:lane-astro: root .claude/skills/dev-build-astro/test matches nothing in the tree`, `wiring: test:lane-integrations: root integrations/tests matches nothing in the tree`, `wiring: .claude/hooks/tests/kept-spines.txt: missing`.
- `check:proof-runners`: 4 violations, for example `.claude/workflow/scripts/run-apply-change-proof.ts: no test file, verify step or recording stamp references it` (also `run-excluded-worker-proof.ts`, `run-residue-triage-proof.ts`, `run-unit-outcome-proof.ts`).
- `check:test-data-size`: 2 violations. `.claude/skills/test-audit-technical-seo/kit/fixtures/modernmedicalfl-g2b-full/raw/all_inlinks.csv` (2719 KB) and `all_outlinks.csv` (3270 KB) are over the 512 KB cap and not on `test-data-size-exceptions.txt`.
- `test:stop-census`: `Test filter "./.claude/scoreboard/" had no matches`.

The release `package.json` has no `framework:verify:cheap` script (`git show tamdomasource/release:package.json | grep -c verify:cheap` gives 0). The consumer `package.json` after the update still has it, plus the `check:*` and `test:lane-*` scripts it calls. The clone had `.claude/skills/*/test` folders (for example `.claude/skills/dev-build-astro/test` exists at `36a8a264a5`). The release does not ship them, and the update removed them.

## Location

`admin-factory-update` (`.claude/skills/admin-factory-update/scripts/root-files.ts`, `planPackage`), then `bun run framework:verify:cheap` in the consumer root. Linux, Bun 1.4.5.

## Reproduction

1. Clone `Tamdoma/tamdoma-framework` `main` at `36a8a264a5` into a new folder, then repoint `origin` to a new consumer repo.
2. `bun install`.
3. `bun run framework:update` (adds `tamdomasource`, updates to `b69c141a22`, exit 0).
4. `bun run framework:verify:cheap`. It exits 1 with the four failures above.

Frequency: deterministic on this consumer.

## Expected behavior

After a first update, the consumer `package.json` has no scripts that the release forbids or that check folders the release removes. Or, if the scripts stay, they pass on the release snapshot.

## Urgency

Low to medium. Each new consumer that runs `framework:verify:cheap` after setup sees a red result and cannot tell real defects from leftover dev checks. Nothing in the site build is blocked. Workaround: do not run `framework:verify:cheap` in consumers, or delete the dev-only scripts from `package.json` by hand. Neither is verified as the intended route.

## Suspected cause

Supported hypothesis, agent's view. `release-build.ts` strips `FORBIDDEN_SCRIPTS` (including `framework:verify`, `framework:verify:cheap`, `framework:verify:core`, `hooks:verify`, `hooks:selftest`) from the release `package.json` and drops `RELEASE_DROPS` paths, including test folders. In `root-files.ts` `planPackage`, a markerless first update (`installed === null`) collects key names only from the installed and incoming `package.json` (`collectKeys(instPkg); collectKeys(incPkg)`). Keys found only in HEAD are never visited, so the clone's dev scripts stay. The comment says `Markerless (D5): nothing retired`. This follows the documented install (clone the framework repo, then `/admin-factory-update`), which seeds the consumer with a dev `package.json`. The file side of this same path got the leftover-files fix (#1065). The `package.json` scripts side seems to have no matching step.

Files read: `.claude/skills/admin-factory-update/scripts/root-files.ts` (lines 292–400), `.claude/skills/admin-factory-update/scripts/release-build.ts` (`RELEASE_DROPS`, `FORBIDDEN_SCRIPTS`), the consumer `package.json`, and the release `package.json` via `git show`. All copies are from the release snapshot installed in the consumer, not the destination's `main`.

Not inspected: whether `framework:verify:cheap` is meant to be run in consumers at all, and how a marked (non-first) update handles HEAD-only scripts. If the intended contract is that consumers never run `framework:verify*`, the bug is narrower: forbidden scripts are left in the consumer `package.json`.

Related reports: Tamdoma/tamdoma-framework#1065 (closed; same markerless first-update path, leftover release-dropped files, not `package.json` scripts). Searched Tamdoma/tamdoma-framework with all states, limit 8: "verify:cheap", "markerless package.json", "fresh clone framework:update", "verify-wiring consumer", plus own reports since 2026-12-14. No covering report found.

## Source: operator door message 2026-12-16 (switch-on)

I just pulled 5 issues. Consolidate them and conuslt with slot b (pi gpt 6.3 astra high effort). Full autopilot mode. Less code is always better. Approach it like a systems thinker.

## Source: operator door message 2026-12-16 (dispatch)

When you're done, run akrogon next after each chart handoff.

## Agent findings

Positions from the signposts research, 2026-12-16, at 36a8a264a5. Not a map and not decisions.

- slots/code-trace.md holds the full trace. Slot B's view is issues/chart/name-coverage/slots/signposts-research-B.md C3.
- Main has 178 scripts, the release 25. All 153 others stay after a first update, because `planPackage` never visits a key that only HEAD holds.
- Never run the release's name filter on a consumer's package.json: it would delete the consumer's own `test:*` scripts.
- A's leaning to test first: getting-started.md tells people to clone main. Cloning the release branch instead leaves no dev scripts and no dev tree to remove, with no new code. Check that a release clone's first update works in a local scratch run, and what else clones main.
- B's pick for a consumer already made from main: the release build supplies the exact removed name and value pairs, and the update removes only exact matches.
- The updater runs from its own scripts folder alone, so root-files.ts must not import release-build.ts.
