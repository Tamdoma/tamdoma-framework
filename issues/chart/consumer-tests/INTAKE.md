# Intake: consumer-tests

## Scope

The framework's own tests and checks ship to client projects and fail there (#1037). Split out of consumer-install by A on 2026-12-10, because this part waits on the operator's N3 and the rest does not.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1037
- Operator: door message 2026-12-10, t4vv

## Source: operator door message 2026-12-10 (switch-on)

I just pulled another set of issues. You need to look at them, consolidate them, categorize them, and then you need to chart them out. When you're done, use Akrogon OOntext to start the pipeline. The watcher agent is in the w-framework tab. Use AGY Neon High as a slot B consultant, and also use Fable 5.2 Medium Effort as a slot C consultant. Full autopilot mode. Elegance, simplicity, and clarity. Be a systems thinker. Think about all the issues from the systems perspective. Can we use less code than needed, and can we actually remove redundant code that is causing these problems? Think about that first before cramming new code on. Look at all of the reinforcing and balancing loops, their targets, and all the signals. Look at how we can improve all of that.

## Source: Tamdoma/tamdoma-framework#1037

# hooks:verify fails 4 lanes in a consumer repo after update to release 740b37ea (path with spaces, git show main, blueprint contracts, --isolate check)

Source: Tamdoma/tamdoma-framework#1037
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1037

Origin repo: private consumer repository (withheld, client work)

Unverified intake.

## Observation

After the snapshot update to framework release `740b37eaa54f2c5d29b2449ca3a8450014b77d01`, `bun run hooks:verify` in a consumer repo fails 4 lanes. `hooks:typecheck` and `hooks:parity` pass (parity 23 pass, 0 fail). It is unknown whether these lanes failed before the update.

Environment: Linux, Bun 1.4.5. The repo path contains spaces: `/home/<user>/Work/<client>/<Folder With Spaces>`.

### 1. hooks:selftest: 27 fail, 5033 pass (5061 tests, 366 files)

- Path with spaces, fetch trap (`satellite-replay-fetch-trap.test.ts:72`), 3 fails:
  ```
  error: expect(received).toBe(expected)
  - ""
  + "error: Script not found "Med"
  (fail) parent reads one armed line at first read; its child bun process reads two at its first read
  (fail) a trap hit keeps {url, at} with no event key beside the armed line
  (fail) preload loads without throwing and writes nothing when SATELLITE_REPLAY_TRAP_LOG is unset
  ```
  (`Med` is the second word of the folder name.)
- Test isolation / rerun probes, 3 fails:
  ```
  error: control TMPDIR outside any repo: the probe case ran
  (fail) git-negative temp folders stay git-negative when TMPDIR sits inside a git worktree
  error: the passing sibling case ran
  (fail) a failing file still exits non-zero with its failure reported and sibling cases run
  error: the matching case ran and passed
  (fail) a -t filter and trailing arguments reach the rerun unchanged
  ```
  The received output has the `bun test v1.4.5` banner twice and no per-case `(pass)` lines.
- Write-lane reachability, 2 fails:
  ```
  "code": "PATH_ALLOWLIST_REJECTED",
  "path": ".spec/workspaces/website/deliverables/shopify-simple-store/store-provisioning-verification.md",
  "source": { "file": ".claude/workspaces/website/blueprints/shopify-simple-store.md", "line": 129 }
  (fail) live repository has no unreachable declared write lanes
  (fail) live scan probes subroutine outputs_written and blueprint literal spec paths
  ```
- Offer-lane byte-freeze (`page-data-build-entry-docs.test.ts:226`), 2 fails:
  ```
  error: git show main:.claude/skills/_shared/scripts/offer-routes.ts: fatal: path '.claude/skills/_shared/scripts/offer-routes.ts' exists on disk, but not in 'main'
  ```
  Same for `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md`. The update was committed on a working branch, so the consumer's local `main` does not have the new files yet.
- Architecture-compliance / dev-build-astro gate tests:
  ```
  (fail) correct build passes the four gates through the hook
  (fail) correct build passes the four gates through the gate-list procedure
  (fail) gate-list procedure fails only sitemap-shape on its break
  (fail) gate-list procedure fails only consent-lifecycle on its break
  (fail) gate-list procedure fails only schema-conformance on its break
  (fail) stale populated build beside the published build keeps the hook green
  ```
- Blueprint / skill shape checks:
  ```
  (fail) blueprint cases: every dispatchable blueprint-phase binding paginates within the page budget
  (fail) T68 live tree yields no effort oracle finding
  (fail) T-LIVE function-level integration is clean and records migrated skill shape
  (fail) T-LIVE-CLI emits JSON and human output
  (fail) contracts-verify findings append to the common-dir ledger > C3: a clean run appends nothing
  (fail) live: every shipped blueprint resolves and the walk scan reports its classes
  (fail) (b) zero subroutines: keys in any blueprint phase
  (fail) SKILL.md paged inject lines > every skill declaring handoff arguments ships the strict ten-page shape
  (fail) production blueprint checkpoint cadence matches the reviewed exact sets
  (fail) every shipped manual phase carries checkpoint: true
  error: manual phases without a checkpoint have no close path: [{"file":".claude/workspaces/website/blueprints/shopify-simple-store.md","phase":"shipping-setup"}, ...
  (fail) checkpoint audit accounts for every blueprint source including non-production fixtures
  error: blueprint source inventory drift: [".claude/workspaces/global/blueprints/_template.md",".claude/workspaces/global/blueprints/fixture-extension-proof.md", ...
  ```

### 2. contracts:verify

```
contracts: verify failed - skill frontmatter findings
 - .claude/skills/<project-local-skill>/SKILL.md: disable-model-invocation is removed from skill frontmatter
 - .claude/skills/<project-local-skill>/SKILL.md: model pinned without effort
 - .claude/skills/<project-local-skill>/SKILL.md: missing-effort
 - .claude/skills/<project-local-skill>/SKILL.md: model-mismatch
contracts: verify failed - phase-boundary contract coverage findings
 - .claude/workspaces/meta/blueprints/shopify-headless-commerce.md [phase-route-missing] Phase analytics-tracking lacks route: (skill arch-create-analytics-config declares routes: default, plan, preflight, execute, targeted)
 - .claude/workspaces/meta/blueprints/shopify-integration.md [phase-route-missing] Phase cart-checkout lacks route: (skill dev-build-astro declares routes: ...)
 - .claude/workspaces/website/blueprints/shopify-simple-store.md [phase-route-missing] Phase deploy-go-live lacks route: (skill dev-cf-workers-deploy declares routes: prep, bring-up, review-deploy, go-live)
```

The frontmatter findings hit 5 project-local skills (committed in the consumer repo, not shipped by the release). The phase-route findings hit the three framework-shipped Shopify blueprints (11 + 15 + 5 phases).

### 3. hooks:verify-libraries

```
FAIL [coverage-drift] .claude/hooks/tests/context-loading-coverage.md -> regenerate with bun .claude/hooks/tests/scan-context-loading.ts
Found 1 context-loading failures
```

### 4. test:wiring-checks: 1 fail, 373 pass

```
.claude/hooks/tests/verify-aliases.test.ts:922
error: scripts with a bun test call lacking --isolate
+ [
+   "<project-local package script>",
+ ]
(fail) verify-aliases > every package script bun test invocation runs each file in a fresh global
```

The flagged script is a project-local `package.json` script (`bun test <project folder>`), not a framework script.

Overall: `error: script "hooks:verify:core" exited with code 1`.

## Location

Consumer repo, `bun run hooks:verify` (runs `hooks:verify:core`: hooks:typecheck, hooks:selftest, hooks:parity, contracts:verify, hooks:verify-libraries, hooks:verify-mojibake, test:image-prop-wiring, test:wiring-checks), right after the snapshot updater applied release 740b37ea.

## Reproduction

1. Consumer repo at a path containing spaces, framework updated to 740b37ea on a branch other than `main` (local `main` not yet updated).
2. Run `bun run hooks:verify`.

Seen once. Frequency otherwise not provided.

## Expected behavior

`hooks:verify` passes in a freshly updated consumer repo, or fails only on consumer-owned problems with a clear message.

## Urgency

`hooks:verify` cannot be used as a gate in this consumer repo after the update. No known workaround beyond ignoring the red lanes. Typecheck and parity pass.

## Suspected cause

- Fetch-trap fails (agent, supported): the test sets `BUN_OPTIONS` to `'--preload=' + PRELOAD` (`satellite-replay-fetch-trap.test.ts:20`) with an absolute path. Bun splits `BUN_OPTIONS` on spaces, so the child `bun` treats `Med` (part of the folder name) as a script name. Related closed report with the same class of cause: #356 (spaces in paths).
- Test-isolation probes (agent, no supported hypothesis): may share the path-with-spaces or `BUN_OPTIONS` cause (the doubled `bun test` banner hints a nested bun run picks up options). Evidence needed: rerun from a path without spaces.
- Offer-lane byte-freeze (agent, supported): the test does `git show main:<path>`, which assumes the framework files exist on the consumer's local `main`. Related closed report: #460 (`git show` against a revision absent in consumer repos).
- contracts:verify frontmatter and test:wiring-checks `--isolate` (agent, supported): the checks scan consumer-owned skills and `package.json` scripts and apply framework rules to them. Whether consumers are meant to follow these rules is not known.
- Phase-route, PATH_ALLOWLIST_REJECTED, checkpoint, blueprint inventory and coverage-drift findings (agent, no supported hypothesis): they name framework-shipped blueprints and a framework coverage file, so the shipped release may itself be out of sync with its own checks. Evidence needed: run `hooks:verify` on a clean checkout of the release.

Whose view: reporter (lane list, path-with-spaces suspicion) and agent (per-lane reading).
Files read: verify log, `.claude/hooks/tests/satellite-replay-fetch-trap.test.ts:20`, `page-data-build-entry-docs.test.ts:222-226` and `verify-aliases.test.ts:917-922` as quoted in the log (installed copies in the consumer repo, not the destination source).
Not inspected: the framework's own CI result for 740b37ea, and whether these lanes failed in this consumer before the update (unknown).
Related reports: Tamdoma/tamdoma-framework#356 (spaces in paths, closed), Tamdoma/tamdoma-framework#460 (git show on absent revision in consumer repos, closed). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-12-05 (none), "Script not found" (limit 8), "hooks:verify" (limit 8).

## Agent findings

- The Shopify blueprints the report calls shipped are the client's own: none was ever tracked in this repository. Their missing routes are real defects in that client's files.
- Already fixed on main by chart verify-signal: the `CLAUDECODE` leak, the offer-lane byte-freeze test, the fetch-trap preload path. `test:wiring-checks` is gone from `hooks:verify:core`.
- Fork notes: ../consumer-install/slots/consumer-install-merged.md `## 2`, rebuttals beside it.

## Source: operator door message 2026-12-13 (needs answers, 2026-12-13T08:35:30Z)

n1 - done | n2 - https://tamdoma.ai | n6 - no, make it an option still. We can choose between the two | n3 yes | n4a | n4b | n7 yes |
