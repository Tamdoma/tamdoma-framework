# Intake: release-hygiene

## Scope

framework housekeeping group (operator-approved grouping, 2026-10-28): #447 stale site-design test, #460 consumer-repo receipt replay test, #461 stray session file in the release tree. One destination (framework).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#447
- GitHub: Tamdoma/tamdoma-framework#460
- GitHub: Tamdoma/tamdoma-framework#461
- Operator: door pane wA:pMT, 2026-10-28T20:34Z

## Source: Tamdoma/tamdoma-framework#447

# site-design.test.ts contact rule expects action allowed, contradicting SITE_PACKAGE_CONTACT_FORM action rejection

Source: Tamdoma/tamdoma-framework#447
URL: https://github.com/Tamdoma/tamdoma-framework/issues/447

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

`bun test ./.claude/skills/_shared/libraries/site-design.test.ts -t 'contact rule'` fails on a clean `main` checkout at `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c` and on the contact-form-fact leaf head `2674b2ff62d19d4e4fb6b4e910a3a7a2a4c24ca6`.

Test "site package validation > the contact rule: exactly one form with name/email/message; action allowed" (`.claude/skills/_shared/libraries/site-design.test.ts:266`) expects `validateSitePackage` to return `[]` for a contact template whose form carries `action="/sent"`. The validator rejects forms with any `action` attribute, so the assertion sees 3 violations instead of 0.

Retry on the leaf head failed the same way. A run of the identical command on the base tree (root checkout at `4d6c1ff7`) fails the same test — the red predates the leaf.

Kept logs on the leaf:
- `issues/open/satellite-design-lane/contact-form-fact/implementation/check-c3-site-design-unchanged-1793130760116-626592.log`
- `issues/open/satellite-design-lane/contact-form-fact/implementation/check-c3-site-design-test-retry-1793130779933-627581.log`

## Location

- `.claude/skills/_shared/libraries/site-design.test.ts:266-283` (stale expectation at line 282: `expect(validateSitePackage(built.packageDir, ALL_KINDS)).toEqual([])` for a form with `action="/sent"`)
- `.claude/skills/_shared/libraries/site-design.ts` `checkContactForm` (~line 482: `push('SITE_PACKAGE_CONTACT_FORM', ... 'form must have no action attribute')`)

## Reproduction

Every time: `bun test ./.claude/skills/_shared/libraries/site-design.test.ts -t 'contact rule'` at base or on any branch containing it.

## Expected behavior

The test's last case should assert the current contract: a form with an `action` attribute flags `SITE_PACKAGE_CONTACT_FORM` (or the test is renamed/dropped if the contract changed back).

## Urgency

One red test in the library suite; it does not block the rule itself (the validator still rejects `action`), but it fails any run that includes this file and can be misread as a regression. No workaround needed beyond knowing it is stale.

## Suspected cause

Commit `773deea1a` "fix(renderer): reject contact form action attributes" added the `action` rejection to `checkContactForm` for the B-contact decision (site-design contract: form with no action), but the older test case asserting `action` is allowed was never updated to the new contract.

Whose view: agent.
Files read: `site-design.test.ts` lines 250-300, `site-design.ts` `checkContactForm`, `git log -S 'must have no action'` (shows `773deea1a`).
Not inspected: whether a sibling test elsewhere still covers the no-action rejection positively.
Related reports: none found. Searched Tamdoma/tamdoma-framework state all for "contact form action" and "site-design test" (limit 10 each) plus @me reports since 2026-10-25; #440 is a different contact defect, #297 closed is the older non-sending form.

## Source: Tamdoma/tamdoma-framework#460

# gate-receipts-live-replay test "receipt epilogue_sha256 matches the epilogue recorded at source_revision" fails in consumer repos: git show on the receipt source_revision exits 128 because the commit is absent

Source: Tamdoma/tamdoma-framework#460
URL: https://github.com/Tamdoma/tamdoma-framework/issues/460

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

After `bun run framework:update` to release 7427df845aa881b8bb83ffe74e850814d262acca (282 files), `bun run hooks:verify` fails in hooks:selftest on:

`.claude/hooks/tests/gate-receipts-live-replay.test.ts` — (fail) receipt epilogue_sha256 matches the epilogue recorded at source_revision

```
error: source_revision SKILL.md must be readable: fatal: path '.claude/skills/test-verify/SKILL.md' exists on disk, but not in 'efe5dad5e4f46eafe1f5cd146c7367ecca1b034a'
Expected: 0
Received: 128
  at .claude/hooks/tests/gate-receipts-live-replay.test.ts:95:84
```

`git cat-file -t efe5dad5e4f46eafe1f5cd146c7367ecca1b034a` reports the object does not exist in the consumer repo. This failure did not appear in hooks:verify before this update.

## Location

Consumer repo hooks:verify, `.claude/hooks/tests/gate-receipts-live-replay.test.ts:90-95`, receipt `.claude/workflow/scripts/fixtures/gate-run-receipts/receipt.json`, after an admin-factory-update snapshot update. Linux.

## Reproduction

1. In a consumer repo updated through `bun run framework:update` (snapshot updater, pull-only `tamdomasource` remote), run `bun run hooks:verify`.
2. The test fails every run. Frequency: always.

## Expected behavior

hooks:verify passes in a consumer repo after a clean framework update, without the framework's own git history being present.

## Urgency

hooks:verify stays red in every consumer repo after this update, which hides real failures among the selftest output. No workaround known short of fetching the upstream commit into the consumer repo.

## Suspected cause

Supported hypothesis: the test at lines 90-95 reads `receipt.source_revision` and runs `git show <source_revision>:.claude/skills/test-verify/SKILL.md` in `repoRoot`. The snapshot updater copies framework files into the consumer repo and commits them as one local commit, so upstream commits such as efe5dad5e are never present there. The same file already has a sibling test ("recorded provenance replays without its original Git object and still rejects epilogue drift") built on a gitless repo, which shows the checker is meant to replay without the original object, but the line-90 test still requires that object.
Whose view: both (reporter observed the failure and the snapshot-update cause, agent read the test).
Files read: `.claude/hooks/tests/gate-receipts-live-replay.test.ts` (consumer copy, installed by the snapshot updater, not the destination source).
Not inspected: `check-gate-run-receipts.ts`, `run-gate-receipts-live.ts`, and whether the upstream CI runs this test only in the framework checkout. A consumer repo that does contain efe5dad5e passing this test would disprove the cause.
Related reports: none found (Tamdoma/tamdoma-framework, searches "gate-receipts-live-replay" and "source_revision epilogue", state all, limit 5, plus the filing account's issues since 2026-10-26).


## Source: Tamdoma/tamdoma-framework#461

# Release snapshot ships a stray session scratchpad file at repo root (773ba851-…/scratchpad/probe-dr/proj/probe-fork-done.txt), so every framework:update after a consumer deletes it stops exit 2 with it as a local edit

Source: Tamdoma/tamdoma-framework#461
URL: https://github.com/Tamdoma/tamdoma-framework/issues/461

Origin repo: Tamdoma/tamdoma-framework consumer (Albert Yang Facial Plastic Surgery project)

Unverified intake.

## Observation

The release tree contains a top-level folder `773ba851-3d2f-4491-861b-1432f9e5c45a/` holding `scratchpad/probe-dr/proj/probe-fork-done.txt` (content `FORK-DONE`). It is present in installed release `8e87f3ad9b7ebaea7f81d44e797eda0889e08967` and in current `tamdomasource/release` `7427df845aa881b8bb83ffe74e850814d262acca` (release of main `40123045e5db8f78579d0cc122bd8c9c400e2b10`).

The consumer deleted it as stray after two earlier updates. `bun run framework:update` then exits 2 with only:

```
local-edit: 773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/probe-dr/proj/probe-fork-done.txt
Run /seed-issue with the diff, then rerun with --overwrite
```

## Location

Release snapshot contents, `bun run framework:update` (`.claude/skills/admin-factory-update/scripts/run-factory-update.ts`).

## Reproduction

1. Install a release that contains the file.
2. Delete the stray folder and commit.
3. Run `bun run framework:update`. It stops exit 2 on the deletion. Every release since has re-shipped the file.

## Expected behavior

Release snapshots contain no agent session scratchpad files.

## Urgency

Low. Every update stops once and needs `--overwrite`, which re-adds the stray file. Workaround: rerun with `--overwrite`, then delete the folder again.

## Suspected cause

Suspected (agent view): an agent session wrote its scratchpad under the framework repo root (session-id folder name) and the file was committed to main, so the release snapshot of main ships it. The updater correctly treats the consumer's deletion as a local edit.
Files read: `run-factory-update.ts` lines 920–990, `git ls-tree` of the installed and incoming release refs.
Not inspected: framework main history for the commit that added the folder.
Related reports: none found (searched Tamdoma/tamdoma-framework, all states, "stray scratchpad", "probe-fork-done", "scratchpad release", plus own reports since 2026-10-26).

## Source: operator 2026-10-28T20:34Z

I agree with your grouping. Do it all on autopilot. Use slot b consultant and slot c consultant. Then tell watch-framework watcher tab when you're done.

Context the operator agreed to (A, previous turn): group 4 housekeeping #447 #460 #461; group 1 checkers #448 #449 #452 #453 #455 #458; group 3 satellite quality #462 #463 #464 #465 #468 #469; group 2 plumbing #450 #451 #454 #457 #459 #466 #467; order 4, 1, 3, 2.

## Agent findings

- F1 #447: `bun test --isolate ./.claude/skills/_shared/libraries/site-design.test.ts` on main 48237645d fails 2 of 17: "the contact rule ... action allowed" and "check-site-design CLI > a valid site exits 0". No package.json script runs this file, so no check ever runs it.
- F2 The existing coverage guard in `.claude/hooks/tests/verify-aliases.test.ts` ("framework:verify closure preserves fast steps, base verify files and base verify names") refuses a file that leaves verify relative to the base, but a test file never reached by any script is not caught.
- F3 #461: the folder `773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/probe-dr/proj/probe-fork-done.txt` and `.claude/skills/admin-emdash-fleet/scripts/__pycache__/export-tool.cpython-314.pyc` both entered main in ec649c713 "add issues" (2026-10-18, operator commit); 45 "add issues" commits since 2026-10-01 commit the working tree broadly. `.gitignore` ignores neither a session-id folder at root nor `__pycache__/`.
- F4 #460: `gate-receipts-live-replay.test.ts` test "receipt epilogue_sha256 matches the epilogue recorded at source_revision" runs `git show <source_revision>:.claude/skills/test-verify/SKILL.md`; consumer repos updated by the snapshot updater hold no framework history. A sibling test in the same file replays on a gitless repo.
