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

After N3 (A, 2026-12-13, read on main a3650fb276):

- `release-build.ts` lives at `.claude/skills/admin-factory-update/scripts/release-build.ts`; `RELEASE_DROPS` is `issues`, `.github/workflows/release-branch.yml`, `.claude/scoreboard`, and `dropScoreboardRefs` already rewrites the index copy of `package.json` for one dropped folder.
- `consumer-exclusions.ts` lists fixture and recording folders, `**/*.test.*` and eight trial scripts, not `.claude/hooks/tests` itself; two client-archive builders already read it.
- `bunfig.toml` preloads `.claude/hooks/tests/harness/spec-sandbox-preload.ts`, which puts `.claude/hooks/k1-stubs` first on `PATH` and refuses builds and browsers in every `bun test` process.
- Product scripts `record-topic-ownership.ts` and `capture-chain-evidence.ts` import `.claude/hooks/tests/harness/temp-project-root`.
- `.claude/skills/dev-build-emdash/scripts/freeze-check.spec.ts` is a product script `run-upgrade.ts` runs in client repos, so no `*.spec.*` pattern.
- `meta-create-blueprint` step 3g cross-checks against `.claude/hooks/tests/context-loading-coverage.md`; the scanner it runs already returns validated identifiers.
- About 48 markdown lines under `.claude/` name `.claude/hooks/tests` or the removed scripts.

## Charting proofs

- 2026-12-13, free, local. `bun .claude/skills/admin-factory-update/test/run-one.ts <abs>/release-strip.fixtures.ts <abs>/root-check.fixtures.ts` on main a3650fb276, bun 1.4.5, no account. Result: PASS release-strip, workflow-shape, builder-check, installed-copy-removed, hand-deleted-copy; root-check six cases ok; exit 0. Cleanup: fixtures remove their temp repos, `.claude` unchanged. Limits: one small dropped file; the client-edited stop is read from `planUpdate`, not run.
- 2026-12-13, free, local. Scratch scripts calling `root-files.ts` `planSharedRoot` with in-memory texts. Result: on update `package.json` "removed=scripts.hooks:verify", `contracts:verify` and the client's own script kept, no stops; `CLAUDE.md` block-replaced, release text below the end marker not written. On first adoption (no installed release, no client `CLAUDE.md`) the whole release `CLAUDE.md` is written, text below the end marker included. Cleanup: scratch scripts deleted. Limits: planner only, no write to a real client.
- 2026-12-13, free, local. `bun build .claude/workflow/scripts/contracts-verify.ts --target bun --external js-yaml`, module comments grepped. Result: 38 framework modules, none under `.claude/hooks/tests`. Cleanup: bundle deleted. Limits: static imports only.

## Taken

A's pick under Full autopilot, 2026-12-10, not operator words, and it takes effect only on the operator's yes to N3: the release stops shipping the framework's tests, using the existing list in `consumer-exclusions.ts`, and the shipped instructions stop naming them. Nothing is built before the answer. Decided by signpost 1a. On a no, a new round decides how the checks pass in a client project.

Rejected: making 366 test files pass in every client project (guards on guards, thrown away on a yes); a smaller client-only check (new code re-testing files the release already tested).

Correction 2026-12-13 (A): N3 answered yes by the operator at 2026-12-13T08:35:30Z ("n3 yes"), so this pick takes effect. Leaf release-drops-tests carries it.
