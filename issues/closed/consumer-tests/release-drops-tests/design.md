# Design: release-drops-tests

## Binding decisions, verbatim

### Release contents (issues/chart/consumer-tests/forks/release-contents.md)

Question: What should a client project get instead of the framework's own tests?

Taken: A's pick under Full autopilot, 2026-12-10, not operator words, and it takes effect only on the operator's yes to N3: the release stops shipping the framework's tests, using the existing list in `consumer-exclusions.ts`, and the shipped instructions stop naming them. Nothing is built before the answer. Decided by signpost 1a. On a no, a new round decides how the checks pass in a client project.

Rejected: making 366 test files pass in every client project (guards on guards, thrown away on a yes); a smaller client-only check (new code re-testing files the release already tested).

### N3 (operator, 2026-12-13T08:35:30Z, verbatim)

"n3 yes" — permission to stop shipping the framework's own tests and `hooks:verify` to clients. It carries N5 of 2026-12-03, which covers deletions of shipped files.

### Session signposts (issues/chart/reachable-lessons/forks/signposts.md, A's picks 2026-12-13)

The session fixes causes with what exists, adds no new tests where a current check already catches the defect, and stops only before side effects (2a, 3a: the operator's words "Can we use less code than needed, and can we actually remove redundant code" and "I don't want the framework to get bloated again").

### Operator, earlier door 2026-12-12, every chart (verbatim)

"For testing failures, see if we got rid of those tests before you start fixing and adding them. We removed a lot of garbage test in the past 2-3 days. I don't want the framework to get bloated again."

### Standing design

Installed path: /home/ivan/.akrogon/releases/29d8ed949d363deadeb54bd5583edf64b57cdc7d/skills/chart-issues/assets/standing-design.md

How it applies here: every criterion is proven by a recorded run the leaf makes, a throwaway script kept outside the worktree and run through `akrogon run-check`, importing the leaf worktree's `release-build.ts` and the existing admin-factory-update test helpers by absolute path. The leaf adds no kept test, case or step: the existing release fixtures stay as they are except as `## Leaf architecture` names. New behavior shows red before in the plan's criteria-red run on the base (today's release holds `.claude/hooks/tests`, `bunfig.toml` preloads into it, `package.json` keeps `hooks:verify`). No build, boot or browser run.

## Leaf architecture

Owned surfaces:

- `.claude/skills/admin-factory-update/scripts/release-build.ts`: `buildReleaseCommit` drops `RELEASE_DROPS` plus the `consumer-exclusions.ts` paths (`CONSUMER_EXCLUDED_DIRS`, `CONSUMER_EXCLUDED_GLOBS`, `CONSUMER_EXCLUDED_RELS`), read from that file, with `git rm --cached` pathspecs (a glob needs the `:(glob)` magic, since `git rm` takes literal paths). `RELEASE_DROPS` (today `issues`, `.github/workflows/release-branch.yml`, `.claude/scoreboard`) gains the release-only drops: `.claude/hooks/tests` and the other folders only the framework's own tests use. The file today imports node builtins only, and its comment says the Actions job installs no packages; `consumer-exclusions.ts` imports nothing, so the import needs no install.
- `.claude/workflow/scripts/lib/consumer-exclusions.ts` stays the list of paths a client never gets and does not gain `.claude/hooks/tests` or skill `test/` folders. Its two other readers, `context-acceptance-consumer.ts` and `satellite-replay-consumer.ts`, build framework-side client archives whose own kept tests need the harness inside the archive (`context-acceptance-consumer-lock.test.ts`, `satellite-replay-consumer.test.ts`), and `satellite-replay-consumer.ts` loads `arch-plan-satellite-network/test/init-preload.ts`, which imports `dev-cf-domain-purchase/test/replies-stub.ts`. Putting the release-only drops in `RELEASE_DROPS` leaves both builders and their tests unchanged.
- `.claude/skills/admin-factory-update/test/release-strip.fixtures.ts`: it copies only the builder into a disposable repo and runs the publish command there. It stages `consumer-exclusions.ts` at its normal path beside the builder, keeping its no-install check. Other release fixtures change only where the drop list makes an expectation false, the plan naming the expectation and its reason.
- Product imports into dropped files. Once the release reads `consumer-exclusions.ts`, these shipped scripts import a dropped file: `.claude/skills/design-satellite-homepage/scripts/record-design-step.ts` (`assistantUsage` from `lib/satellite-trial.ts`, a step `design-satellite-homepage/SKILL.md` requires after each dispatch); `record-fixture-weave.ts`, `record-homepage-chain.ts` and `record-satellite-write-stage.ts` (from `run-satellite-live-replay.ts`); `.claude/workflow/scripts/record-topic-ownership.ts` and `capture-chain-evidence.ts` (`createTempProjectRoot` from `.claude/hooks/tests/harness/temp-project-root`). For each, the helper a shipped product step needs moves into a shipped module and its callers import it there. An importer that only framework replays or captures run is dropped with them, and every instruction naming it goes too. The plan names which case each file is, from who runs it.
- The release copy of `package.json`: one rule replaces `dropScoreboardRefs`, working on the temp index as `dropScoreboardRefs` does today. A script leaves when its key is in criterion 3's list (the framework's own verify chains, `framework:rerun`, every `test:*`, `check:*` and `replay:*` key), when it runs `bun test`, or when `bun` is given a dropped file; then, repeated until nothing changes, when it runs a script that left. The rule applies to the release manifest only; a client's own scripts are the updater's to keep. `contracts:verify`, `hooks:typecheck`, `framework:update` and `client:handover` stay. The `validators:*` and other product keys stay unless the rule takes them.
- The release copy of `bunfig.toml`: the `[test]` preload line pointing at `.claude/hooks/tests/harness/spec-sandbox-preload.ts` leaves; `[install] auto = "disable"` stays. That preload puts `.claude/hooks/k1-stubs` first on `PATH` and refuses builds and browsers for every `bun test` process, which is the framework's own test rule, not a client's.
- Shipped instructions: the `CLAUDE.md` framework block (`## Development Workflow` names `bun run hooks:verify`), `.claude/docs/getting-started.md` `## Verification` (`bun run framework:verify`), and the other markdown hits for `.claude/hooks/tests` and removed scripts (about 48 lines across `.claude/docs`, `.claude/hooks`, `AREA.md` files and skills). Each hit is either rewritten or its file joins the release drops when it only serves framework development. Commands a document gives for another project (such as `bun run build` in a client site in `admin-client-handover/kit/deploy-guide.md`) and runtime paths a script creates (such as `.spec` state in `clean:state`) are not framework-root scripts or release files and stay.
- `.claude/skills/meta-create-blueprint/SKILL.md`: the scanner coverage matrix (`.claude/hooks/tests/context-loading-coverage.md`, built by the dropped `scan-context-loading.ts`) is the framework's own check of its skills, made before each release. Every instruction requiring it goes: step 3g's cross-check line, the quick-reference bullet on conditional context loading, and the checklist item "Conditional skills' referenced subroutines appear in context-loading coverage". The scanner's own file-existence and scope checks stay the authoring proof.

Facts the plan relies on, observed at charting (issues/chart/consumer-tests/forks/release-contents.md `## Charting proofs`):

- The factory update removes an unedited installed copy of a path the release stops shipping, and a client that deleted it by hand updates with no local edit (`release-strip.fixtures.ts` criterion 3).
- `planSharedRoot` removes a `package.json` script key the release dropped when the client's value equals the installed one, and keeps a client's own key.
- `planSharedRoot` replaces only the `CLAUDE.md` block in a client that has the block, but on first adoption (no installed release) it writes the whole release `CLAUDE.md`, text outside the block included. So moving the `hooks:verify` line below the end marker is not enough for new clients. Open for the plan: where the framework's own checkout keeps its pointer to `hooks:verify` for framework developers (a file the release drops), so the release `CLAUDE.md` names no removed script.
- `contracts-verify.ts` bundles from 38 framework modules, none under `.claude/hooks/tests`.

Consumers of the changed state:

- `run-factory-update.ts` `planUpdate`: a client that edited a dropped file gets today's local-edit stop (exit 2, with `--overwrite` or `FRAMEWORK_UPDATE_ACCEPT` as the routes). The leaf adds nothing here.
- `root-files.ts` `planPackage`: a client that changed a dropped script's value gets today's "both sides changed" stop. The leaf adds nothing here.
- `.claude/hooks/infrastructure/default-browser-policy.ts` allowlists the prefix `.claude/hooks/tests/fixtures/` as a path string; with the folder gone it matches nothing, and it needs no change.

Exclusions:

- The framework's own checkout on main keeps every test, script, the `bunfig.toml` preload and its developer instructions. Only the release changes.
- `context-acceptance-consumer.ts`, `satellite-replay-consumer.ts` and their tests are unchanged (see `RELEASE_DROPS` above).
- `.claude/skills/dev-build-emdash/scripts/freeze-check.spec.ts` is a product script `run-upgrade.ts` runs in client repos; it stays, so no `*.spec.*` pattern joins any list.
- `contracts:verify` findings on a client's own skills and blueprints stay the client's: the three Shopify blueprints in #1037 were never tracked in this repository (consumer-install chart finding).
- The test-isolation probes that failed at a client path with spaces (#1037) leave the release with the rest of the suite; no framework checkout sits at such a path (chart Off route).
- Already fixed on main by chart verify-signal and not this leaf's: the `CLAUDECODE` leak, the offer-lane byte-freeze test, the fetch-trap preload path; `test:wiring-checks` is gone from `hooks:verify:core`.
