# Release contents

## Question

What should a client project get instead of the framework's own tests?

### Carries

- N3 (operator, pending): permission to stop shipping the framework's own tests and `hooks:verify`. A never answers it.
- Signpost 1a. Operator: less code, remove redundant code first.

## Findings

From ../../consumer-install/slots/consumer-install-merged.md and the rebuttals, 2026-12-10:

- The release ships 21,909 files; about 18,200 (72% of the bytes) are tests, fixtures, recordings and learnings (A). 9,026 sit under `.claude/hooks/tests` (B,C).
- `.claude/workflow/scripts/lib/consumer-exclusions.ts` already lists paths a client must never get. `release-build.ts` `RELEASE_DROPS` does not use it (A,B,C). `git rm` there takes literal paths, so patterns need `:(glob)` (B).
- `bunfig.toml` preloads a file inside `.claude/hooks/tests`. If that folder goes and the line stays, every `bun test` a client runs fails (A,B,C). B: strip the preload line in the release.
- `planPackage` in `root-files.ts` removes a client's script keys when they leave the release (B).
- `hooks:verify-libraries` and `hooks:verify-mojibake` run scripts from `.claude/hooks/tests` (C).
- Shipped instructions that send clients to the suite: the `CLAUDE.md` block, `getting-started.md` `## Verification`, `meta-create-blueprint` step 3g's coverage file (A,B).
- The first update after it deletes thousands of files in every client and stops where a client edited one (A).
- `contracts:verify` must stay in the release: the two authoring skills run it in client projects after leaf plain-bun-launches (C).

## Taken

A's pick under Full autopilot, 2026-12-10, not operator words, and it takes effect only on the operator's yes to N3: the release stops shipping the framework's tests, using the existing list in `consumer-exclusions.ts`, and the shipped instructions stop naming them. Nothing is built before the answer. Decided by signpost 1a. On a no, a new round decides how the checks pass in a client project.

Rejected: making 366 test files pass in every client project (guards on guards, thrown away on a yes); a smaller client-only check (new code re-testing files the release already tested).
