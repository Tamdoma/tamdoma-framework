# Merged map: release-hygiene

Sources: map-A.md, map-B.md, map-C.md (blind).

## #447 site-design tests

- E1 (A,B,C) 2 of 17 red on main; no package script runs the file. Red 1: the contact case expects `action="/sent"` allowed; `checkContactForm` and `SITE_PACKAGE_RULES` reject any action since 773deea1a (B,C). Red 2 (B,C measured): the CLI now renders pages through `checkPackagePagesRender`, which needs full site inputs (`INPUT_MISSING`/`SiteRenderHalt` on persona.json); the synthetic `writeSite` can never pass.
- E2 (C) `check-site-design.test.ts` (10/10 green) is also unwired; C's census: about 149 of about 750 tracked test files are outside the verify closure, about 107 named in no script (approximate, scratch re-implementation).
- Fix: rename the contact case to assert `SITE_PACKAGE_CONTACT_FORM` on the action detail (A,B,C); delete red 2 naming cover (B: `design-instructions.test.ts` real save-check case, wired via test:homepage-design; C: `check-site-design.test.ts` committed-packages case, once wired) (B,C); A: fix it, no position on delete.
- Wiring: B adds the file to `test:homepage-design`; C adds a `test:site-design` script for both files, once, in `framework:verify:cheap`; A: wire into verify.
- Class guard: A refuse every unreached test file with a reasons allowlist; C narrower ratchet: refuse a test file new since base and reached by no verify step (vacuous on main, bites in leaf worktrees), using `allowedOrphans`; B no census or guard (unknown backlog, wider scope).

## #460 receipt pin

- E3 (B,C measured) Test 3 needs object efe5dad5e; reproduced in a snapshot-shaped scratch repo. It is a real regression guard: it alone catches the 2026-10-27 hand-patch of `epilogue_sha256` (3ab005ff2, caught as review B-F1, pin added 4bd80c00) (B,C). B: some consumers can hold the object via release parents (C agrees).
- Options: B ships the original SKILL.md from the recorded revision beside the receipt and reads it instead of `git show`, and the recorder copies its source on future captures (B pick; C: more parts for the same tamper resistance). C skips test 3 visibly when the object is absent, active in the framework repo where the patch can happen (C pick, prototyped). Delete (rejected B,C). A: delete if the sibling covers it (it does not: E3), else ship the source.
- Pitfall (C) `yaml` missing from node_modules locally makes test 1 red for an unrelated reason; run `bun install` first.

## #461 release strays

- E4 (A,B,C) Two tracked strays (root session scratchpad, a `.pyc`), both from ec649c713; release = main minus two drops (release-build.ts); updater's local-edit stop is correct; once the release drops a path, consumers heal with no updater change, already proven by release-strip fixtures "installed-copy-removed" and "hand-deleted-copy" (B measured `planUpdate`, C code).
- C: only one of 45 "add issues" commits carried junk.
- Fix: `git rm` both (A,B,C). Ignore rules: B `/*/scratchpad/` and `__pycache__/` in the framework block; C `__pycache__/` inside the framework block markers so consumers get it; A both. Extra sensor: C a narrow release-build refusal for `__pycache__`, `.pyc` and UUID top-level dirs; B, A none (no evidence it is needed beyond the ignores).

## Split (A,B,C)

Three independent leaves, no dependencies: site-design tests (#447), receipt pin (#460), release strays (#461).

## Points where slots differ

- D-a: #447 class guard: none (B), new-file ratchet (C), all unreached files (A).
- D-b: #447 red 2 cover and wiring location (B homepage-design vs C new test:site-design in cheap with both files).
- D-c: #460 ship source fixture (B) vs visible presence skip (C).
- D-d: #461 release-build refusal (C) vs ignores only (A,B).
