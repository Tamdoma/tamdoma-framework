# Design: site-design-suite

## Binding decisions, verbatim

### hygiene (issues/chart/release-hygiene/forks/hygiene.md)

#### Taken

A's picks under autopilot, 2026-10-28.

- Q1: rename the contact case to assert `SITE_PACKAGE_CONTACT_FORM` on the action detail; delete "check-site-design CLI > a valid site exits 0", naming its cover `design-instructions.test.ts` "published generic, list and chrome bindings pass the real save check" (already reached via `test:homepage-design`); add `site-design.test.ts` and `check-site-design.test.ts` to the existing `test:homepage-design` invocation, no new script (B,C). Add the narrow guard: the verify-aliases closure test also refuses a test file that is new since the base and reached by no `framework:verify` step, unless listed in the existing `allowedOrphans` set with a reason (C). Reason: wiring fixes this file; the guard stops the class from growing at the leaf gate where it was created, with no backlog triage. Rejected: guard over all unreached files (A's map; about 149 files to triage, unbounded here); no guard (B). Standing dissent: B, no new guard.
- Q2: test 3 is skipped visibly when `git cat-file -e <source_revision>^{commit}` fails in the repo, and runs unchanged where the object exists (C). Reason: the guarded hand-patch can only be committed in the framework repo, where the object exists and the pin stays active; consumers replay through tests 1 and 2. Rejected: shipping the source file beside the receipt plus recorder support (B; more parts, and the recorder half needs a fresh capture to prove); deleting the pin (loses the only guard of the B-F1 move); a silent early return (looks like a pass). Standing dissent: B prefers shipping the source.
- Q3: `git rm` both strays; add `/*/scratchpad/` and `__pycache__/` inside the `.gitignore` framework block so consumers receive them (A,B,C). No release-build refusal (A,B; C withdrew): one slip in 45 broad commits, and git enforces both patterns on that path. Consumer healing needs no updater change (release-strip fixtures already prove both consumer states).

Ownership here: Q1. Excluded: Q2 (receipt-pin-portable), Q3 (release-strays).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

- Delete the obsolete synthetic CLI success case ("check-site-design CLI > a valid site exits 0") only with its cover named: `design-instructions.test.ts` "published generic, list and chrome bindings pass the real save check", which stages complete committed site inputs (criterion 3); keep every other case.
- Criterion 2's proof: the renamed contact case turns red when the validator's `action` rejection is removed in scratch. Criterion 4's proof: a planted unwired test file in a scratch leaf worktree turns the guard red, an allowed-orphans entry turns it green.
- The guard reads package.json and the trees through the helpers the file already has (`coreCoverage`, `baseTree`, `worktreeTree`, `findOrphaned`); it keeps no hand-copied list of scripts or files.

## Leaf architecture

Owned surfaces: `.claude/skills/_shared/libraries/site-design.test.ts` and `.claude/skills/_shared/scripts/check-site-design.test.ts`; package.json `test:homepage-design` (add both files, keeping `--isolate`); `.claude/hooks/tests/verify-aliases.test.ts` closure test and its unit fixtures.

Consumers: the existing double-run conflict check (each file in exactly one script); the bun-test-isolation guard (every `bun test` invocation isolated); `hooks:selftest` runs verify-aliases in core.

Settled at charting: `check-site-design.test.ts` derives its root from `import.meta.url` and runs green from the repo root, so wiring it needs no setup (B, C measured 10/10). Guard inventory: see the correction below.

Exclusions: the ~149 test files outside verify today (off route); the CLI's crash on missing inputs; product validator behaviour.

### Correction after leaf review (A, 2026-10-28, from slots/leaf-review-B.md F5-F8 and leaf-review-C.md S1-S4, R1)

- Q1 guard inventory (B F7, C S3): candidates are tracked test paths (`git ls-files` in the worktree) under `.claude/` and `integrations/`, named by the existing `isTestFileName` (specs included by design), absent at the same path in the base; a rename to a new path counts as new; with `AKROGON_BASE` unset the guard is a no-op. The second suite is `.claude/skills/_shared/scripts/check-site-design.test.ts` (B F5, C S2). The cover for a valid package is the complete-site-input save check, not a synthetic package (B F6, C S1).
- Q2 probe and guarantee (C R1, B F8): the skip probes the object the test reads, `git cat-file -e "<source_revision>:.claude/skills/test-verify/SKILL.md"`, so skip and read cannot disagree. The pin is enforced wherever that object is available and unverified where it is absent, including shallow or partial framework checkouts; it is not guaranteed in every framework gate. Rejected-option reason corrected (B): shipping the source could be proven without a model call; it was rejected for its extra parts (a bundled file plus recorder change), not for proof cost.
