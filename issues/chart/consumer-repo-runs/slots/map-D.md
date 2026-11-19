# Map D: consumer-repo-runs

Read 2026-11-18 at framework HEAD `0c067142e` (unchanged at end of read). Scratch work under `/tmp/consumer-repo-runs-d/`. No other slot's map was read. Prior-chart facts in parts 2 to 4 came through one Haiku retrieval pass. I spot-checked the code lines myself, not the chart lines, so chart citations are medium confidence.

## 1. Reproduction at head

- R1 #690 exists at HEAD. Scratch clone `c690` with the framework tree committed on top of an orphan commit that holds only `landing-pages/`, `refs/remotes/origin/main` set to that commit. `env -u AKROGON_BASE bun test --isolate ./.claude/skills/write-satellite-content/test/finding-records.test.ts` gave `11 pass, 1 fail`: `fatal: path '.claude/skills/write-satellite-content/scripts/verify-network.ts' exists on disk, but not in '1fd93a1e…'` at `finding-records.test.ts:90`.
- R2 Same test, second consumer shape. With no `origin/main` ref at all it fails earlier: `fatal: Not a valid object name origin/main` (`finding-records.test.ts:84`). A consumer with no `origin` remote is red too.
- R3 #692 exists at HEAD as designed behaviour. `bun .claude/skills/admin-factory-update/test/root-package-owned-name-marker-backed.fixtures.ts` printed `marker-backed-owned-dep-name-ok`. That fixture asserts exit 1 with and without `--overwrite` for a consumer value on a newly declared dependency name. The refusing branch is `root-files.ts:400-401`. The pin is `package.json:284` (`"wrangler": "4.54.0"`, commit `9646c4ba8`, 2026-11-12).
- R4 One part of #692 is already fixed. HEAD prints `ownedNameReason` with two ways out (`root-files.ts:287-290`), not the bare `newly claimed consumer name`. The fix was #565's leaf owned-name-refusal. The consumer still saw the old text because the installed updater plans the run.
- R5 Not reproduced: the real flexadur state. The local checkout is stale (HEAD 2026-06-22, `origin/main` 2026-07-14, no `tamdomasource` remote). Its `origin/main:package.json` holds `"wrangler": "^4.105.0"` (line 114) and `@astrojs/cloudflare 13.7.0` (line 82), which matches the report's shape but not its versions.
- R6 Not found at HEAD: the route that makes content-finalize run `framework:verify`. `grep framework:verify` over `.claude/skills/write-satellite-content`, `write-satellite-batch`, `.claude/workspaces` (non-recordings) and `.claude/workflow/*.md` returned no instruction. Low confidence on where the consumer run came from. It may be the worker's own choice.

## 2. Mechanism

- M1 #690. `baseKinds()` takes `AKROGON_BASE`, else `git merge-base HEAD origin/main` (`finding-records.test.ts:83-84`), then runs `git show <rev>:<path>` (`:90`, `:93`). A consumer has no framework history. Updates arrive as a snapshot commit (`.claude/docs/getting-started.md:95`), and `origin` is the consumer's repo (`getting-started.md:20`). The fallback came from a review repair (`89e4e2e42`, 2026-11-11), with no decision behind it.
- M2 The check M1 serves cannot prove anything after its leaf landed. It compares live `ITEM_KIND` with the base table (`finding-records.test.ts:112-128`). `ITEM_KIND` is now derived from `FINDING_RECORDS` (`finding-records.ts:85`). On main the base is the live table, so the comparison is the table against itself. It is a pin of the current literal (signpost 4a).
- M3 Same class, second instance. `test:schema-version-bumps` runs `schema-producer-gate.ts` inside `framework:verify:cheap` (`package.json:147`, `:183`). With no `--base` and no `AKROGON_BASE` it uses `origin/HEAD`, else throws `UsageError` (`schema-producer-gate.ts:193-200`). In `c690` it exited 0 against the consumer commit, which proves nothing there. With no `origin` refs it exited 1. A consumer that re-added `origin` (no `origin/HEAD` symbolic ref) is red in `framework:verify:cheap`. This base rule is an operator lock from 2026-10-10 (`issues/chart/merge-gate/forks/cheap-checks.md:25`), narrowed 2026-10-27.
- M4 Other base readers default to `HEAD` and pass in a consumer: `chrome-label-context.test.ts:144`, `writer-contract-context.test.ts:282` (20 pass, 0 fail in `c690`), `verify-aliases.test.ts:9`, `test-satellite-network-blueprint.ts:362`. `verify-aliases.test.ts:451-453` already shows the working rule: with no pinned base the base-relative guard does not bind.
- M5 #692. Operator answer Q39a makes every `scripts`, `dependencies` and `devDependencies` name in the installed or incoming release framework-owned at the root (`issues/closed/update-ownership/root-files/design.md:8`). A consumer value on a newly claimed name is exit 1 and `--overwrite` does not apply (`design.md:97`, `root-files.ts:400-401`). The pinned-toolchain leaf then added `wrangler` as a new claimed name, exact `4.54.0`, because nine recorded pages replies are keyed to it (`issues/chart/pinned-toolchain/forks/pages-wrangler.md:89-90`).
- M6 The framework itself needs two wrangler versions. Pages expects 4.54.0 at the repo root (`dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts:100`, `wranglerRoot()`). Workers expects 4.143.1 at the project root (`dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts:151`, `data/wrangler-version.txt`), and the site kit pins 4.143.1 (`dev-build-astro/kit/pattern-package.json:24`). The two are kept apart only by folder. pinned-toolchain wrote "the two versions never share a node_modules" (`pages-wrangler.md:90`). A root-level site breaks that: project root equals repo root, one `node_modules/.bin/wrangler`.
- M7 So the documented way out is wrong for this key. "Set the root value to the release value" (`root-files.ts:288`) gives a root-level site 4.54.0, below the adapter's peer range, and `dev-cf-workers-deploy` would halt `WRANGLER_VERSION_MISMATCH: expected 4.143.1, got 4.54.0` (`wrangler-runner.ts:159-161`). By inspection, not run. The other way out, "move the site's dependencies into the site folder", means relocating the whole site.
- M8 Shared root: yes, one level up. Both are framework code that assumes it runs in the framework repo's layout: `origin` is the framework, and the repo root holds no site. The fixes do not share code, so they stay two leaves (7a).

## 3. Systems

- S1 Stock: base-relative checks inside the state-absolute suite. `framework:verify` is meant to judge the tree as it is, but 6 members read a git base (M1, M3, M4). Inflow: a leaf writes a "my change kept X" proof as a permanent test. Outflow: none. In the framework repo every one of them passes, so the merge gate never corrects them. Consumers find them one at a time (#618, #690).
- S2 Balancing loop that under-corrects: #618 was fixed by a consumer-mode SKIP keyed on `.claude/installed-release` (`issues/chart/mirrored-seeds-617-630/forks/test-portability.md:78`). That repairs one test and adds a second mode to it. The stock stays.
- S3 Stock: release-claimed root names. Root `package.json` holds 220 scripts, 19 dependencies and 27 devDependencies (counted at HEAD). Each is a name a root-level site may already use. Inflow: any leaf adding a dependency. #565 was `astro`, #692 is `wrangler`, and the same site still holds `tailwindcss`, `@astrojs/sitemap` and others in that namespace.
- S4 Reinforcing loop: a toolchain fix (#590) adds a claimed name, the claim refuses a class of consumers, the consumer hand-edits the root to the release value, and that edit breaks the site's own toolchain (M7), which produces the next report.
- S5 Delay: the installed updater plans the run, so an updater code fix reaches a consumer one run late (R4). A fix carried in release content reaches it on the first run. No decision on self-update exists (retrieval pass found none).
- S6 Evidence gap: pinned-toolchain's proof W2 checked 15 consumers on this machine and said none declares a root `wrangler`, noting the two reporting consumers were not checked (`pages-wrangler.md:78`). #692 is that stated limit.
- S7 What removes each class. For S1: `framework:verify` holds no check that needs a base. Base-relative proofs bind only where a base is pinned (`AKROGON_BASE`, the merge gate), which is the `verify-aliases` rule. For S3 and S4: framework-private tool pins leave the shared root namespace. The larger cut is that consumers stop running `framework:verify` at all, since framework paths are never edited in a consumer (`getting-started.md:95`). That question is open as needs row N4 of mirrored-seeds-617-630 (`CHART.md:25`).

## 4. Forks

- K1 What happens to the base comparison in `finding-records.test.ts`?
  - O1 (pick) Delete `baseKinds()` and the base half of the test. Keep the retired-codes assertion, which needs no git. What still catches a dropped or re-kinded code: the type `Record<RepairableCode, RepairKind>` at `finding-records.ts:85`, the parity tests at `finding-records.test.ts:99-110`, and review of the one source table. Follows 2a and 4a. Risk: a leaf can re-kind a code without a red test. That is a one-line reviewed diff.
  - O2 Resolve a framework base in consumers (`tamdomasource/release`, installed release). Adds a third base rule and still compares a table to itself.
  - O3 SKIP when `.claude/installed-release` exists (the #618 pattern). Keeps a check that cannot fail and adds a mode.
- K2 What about the schema gate in `framework:verify:cheap` (M3)?
  - O1 (pick) Same leaf: `test:schema-version-bumps` leaves `framework:verify:cheap` and runs where a base is pinned (the akrogon changed-test step, `issues/config.yaml`). The gate's own base rule, the operator lock, is untouched. Risk: a schema edit pushed outside akrogon skips the gate. Needs A to confirm the lock covers the base rule only, not the gate's place in verify. Medium confidence.
  - O2 Leave it and record it under part 6. Consumers without `origin/HEAD` stay red.
- K3 Where does the pages wrangler pin live?
  - O1 (pick) Out of root `devDependencies`, into a framework-owned install folder (for example a `package.json` beside `dev-cf-pages-deploy/data/wrangler-version.txt`), with `wranglerRoot()` pointing there. The root name `wrangler` returns to the consumer. Removes M6 and M7 for every layout. The old installed updater already handles it: a name absent from installed and incoming is consumer-only (`root-files.ts:352-366`, keys are collected from those two only), so the stuck consumer updates on its first run (S5). Cost: the updater's install step (`run-factory-update.ts:658-661`) must also install that folder, and that part arrives one run late. Needs a design proof.
  - O2 A namespaced alias at the root (`"tamdoma-pages-wrangler": "npm:wrangler@4.54.0"`). Rejected by scratch proof `alias/`: bun linked `node_modules/.bin/wrangler` to the alias, so the site's `wrangler --version` printed 4.54.0 with 4.164.0 installed.
  - O3 One framework wrangler version (re-record the nine pages replies at 4.143.1). Needs a Cloudflare token and a grant. flexadur's `^` range still differs from an exact pin, so the refusal stays.
  - O4 Keep the pin, declare root-level sites unsupported. Matches the cost accepted in `root-dependency-ownership/forks/dependency-owner.md:71`, but M7 shows that cost statement is false for `wrangler`. No decision says root sites are unsupported.
  - O5 Let the consumer value win. Reverses operator Q39a. Off route.
- K4 Leaf split, both in repo framework. L1 `base-free-verify` (K1 and K2, proof cases #690 and the no-`origin/HEAD` run). L2 `pages-wrangler-home` (K3, proof case #692: a root-level consumer fixture with its own `wrangler` range updates, and both deploy probes resolve their own version).
- K5 Does this chart take the question "do consumers run `framework:verify`"? Pick: no. Record it for the open N4 row. It changes what blocks a phase and needs the operator.

## 5. Pitfalls

- P1 Consumers that already set the root to 4.54.0. After K3 O1 the next update sees head equal to installed with the name gone from incoming, and removes `wrangler` from the root (`root-files.ts:404-415`). A root-level site then has no wrangler. Removed by: L2 names the recovery (`bun add -d wrangler`) in the update output for that case, or proves it on the fixture. The value is not derivable, so the update must not invent it (5a).
- P2 Fixing #690 with a consumer-mode branch. Removed by K1 O1: nothing is left to branch on.
- P3 Proving L1 only in the framework repo, where every option passes. Removed by: the failing case is a scratch repo whose `origin/main` is an unrelated commit, built outside any repository (`learnings/LESSONS.md:36`).
- P4 Committed fixtures naming flexadur or drc360. Removed by: synthetic names and domains (hard limit).
- P5 Reading the stale local flexadur as the #692 state (R5). Removed by: the fixture builds the manifest from the report's values.
- P6 Changing `ownedNameReason` text again as the #692 fix. It reaches consumers one run late and still names a way out that breaks the site (M7).

## 6. Outside the intake

- X1 Root-level sites still share `astro`, `tailwindcss`, `@astrojs/sitemap` and other names with the release (S3). K3 fixes `wrangler` only. Whether root-level sites are a supported layout has no recorded answer.
- X2 `framework:verify` in a consumer re-proves the release on framework fixtures. Open as N4 (K5). #633 (memory and timeouts) is the same cost from another side.
- X3 No updater self-update exists (S5). Not needed by L1 or L2.
- X4 The content-finalize source of the `framework:verify` run was not found at HEAD (R6). If it is the worker's own choice, the residue loop is not a framework route.
- X5 `issues/chart/pinned-toolchain/forks/pages-wrangler.md:90` ("never share a node_modules") is contradicted by M6.
