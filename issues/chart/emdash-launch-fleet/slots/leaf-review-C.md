# Leaf review, slot C: `emdash-launch-fleet`

Reviewed all five draft leaves under `slots/leaf-drafts/` against `main` (`7197f08c06`) and `forks/*.md` (2026-11-28).

## 1. `r2-list-cursor`
No defect.

## 2. `fleet-app-root`

- **Defect 1 (wrong path)**
  - **File / line**: `brief.md:10` (`admin-emdash-fleet/subroutines/backup.md, health.md, schedule-install.md ... and register.md`), `design.md:27` (`admin-emdash-fleet/subroutines/{backup,health,schedule-install,register,setup}.md`).
  - **Evidence**: `ls -la .claude/skills/admin-emdash-fleet/subroutines/` (`[primary: observed, 2026-11-28]`): the files live under `.claude/skills/admin-emdash-fleet/subroutines/phases/{backup,health,schedule-install,register,setup}.md`, not directly under `subroutines/`.
  - **Consequence**: Plan/implementer targets nonexistent paths or misses the real phase files.

- **Defect 2 (missing consumer when deleting `--repo`)**
  - **File / line**: `brief.md:8` ("run-setup's `--repo` flag and setup.md's `repo_root` input are deleted"), `design.md:27` (omits `admin-emdash-fleet/SKILL.md`).
  - **Evidence**: `.claude/skills/admin-emdash-fleet/SKILL.md:75` documents `bun .claude/skills/admin-emdash-fleet/scripts/run-setup.ts --repo <repo_root> --workspace <workspace>`, and `:84` lists only `restore-drill`, `register`, `watch-install`, and `alert-test` as running with client repo cwd (`[primary: doc, 2026-11-28]`).
  - **Consequence**: After `--repo` is deleted, the `setup` command in `SKILL.md:75` halts on an unknown CLI option.

- **Defect 3 (missing doc update in `health.md` for `#906`)**
  - **File / line**: `brief.md:11` (names only the `health.md` check 6 line), `design.md:27`.
  - **Evidence**: `.claude/skills/admin-emdash-fleet/subroutines/phases/health.md:26` states `health-site.ts` loads credentials "from the client repo's `.env` — including `EMDASH_TOKEN`, which is per site" (`[primary: doc, 2026-11-28]`).
  - **Consequence**: `health.md:26` continues documenting the repo-root `.env` behavior `#906` replaces with `<appRoot>/.env`.

- **Defect 4 (wrong claim about `launch-core.ts` passkey read)**
  - **File / line**: `design.md:28-29` ("launch-core's token and passkey reads (same file, same reader, now redaction-registered)" and "whether launch-core's passkey read through it changes any launch test expectation").
  - **Evidence**: `grep -n "PASSKEY\|readEnvFileValue" .claude/skills/dev-build-emdash/scripts/launch-core.ts` (`[primary: code, 2026-11-28]`): `launch-core.ts` never reads `EMDASH_ADMIN_PASSKEY`; `readEnvFileValue` is called only for `EMDASH_TOKEN` at `:768` and `:1180` (`admin-session.ts:346` reads the passkey).
  - **Consequence**: Misleads the plan into searching `launch-core.ts` for a nonexistent passkey read or pulling `admin-session.ts` into scope.

## 3. `gate-token-proof`

- **Defect 1 (wrong test file named and unnamed broken CLI tests for `--registry`)**
  - **File / line**: `brief.md:21` ("Proof: `dev-build-emdash/test/launch-recovery.test.ts` (its sibling-registry fixture is outdated by this decision and changes with that reason).").
  - **Evidence**:
    - `grep -n "registry\|recover-gate-close\|discover\|cliMain" .claude/skills/dev-build-emdash/test/launch-recovery.test.ts` (`[primary: code, 2026-11-28]`): `launch-recovery.test.ts` never calls `cliMain` or `--recover-gate-close` and already passes `registryPath` explicitly (`:702,802`).
    - `.claude/skills/dev-build-emdash/test/route-cli.test.ts:400,842,845` (`[primary: code, 2026-11-28]`): `route-cli.test.ts` calls `launchCliMain` and `runCli(LAUNCH_CORE, ...)` with `--recover-gate-close` **without `--registry`** (relying on `discoverSiblingRegistry` at `:842,845` to reach `LAUNCH_RECOVERY_UNSAFE`).
  - **Consequence**: Requiring `--registry` and deleting `discoverSiblingRegistry` turns `route-cli.test.ts:400,842,845` red as unnamed outdated expectations, while `launch-recovery.test.ts` has no sibling-registry CLI test to prove criterion 4.

- **Defect 2 (wrong owned file `upgrade-plan.ts` and unprovable done-criterion 2 in `upgrade.test.ts`)**
  - **File / line**: `brief.md:19` ("the path plan's authed `/_emdash/api` probe requests `/_emdash/api/health`. Proof: cases in `access-gate.test.ts` and `dev-build-emdash/test/upgrade.test.ts`"), `design.md:39` ("`scripts/libraries/upgrade-plan.ts` (path plan probe target, prove call)").
  - **Evidence**:
    - `.claude/skills/dev-build-emdash/scripts/libraries/upgrade-plan.ts:63-77` (`[primary: code, 2026-11-28]`): `upgrade-plan.ts` exports `FREEZE_ALLOW_PATHS = ["/_emdash/admin", "/_emdash/api"]` (used to create Access apps covering those prefixes) and has no `proveGate` call and no probe-target mapping. The authed probe list lives solely in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts:227-235` (`probeExpectations`).
    - `.claude/skills/dev-build-emdash/test/upgrade.test.ts:341-342,411` (`[primary: code, 2026-11-28]`): `upgrade.test.ts` injects a fake `proveGate` stub and never executes real `proveGate` or observes probe URLs.
  - **Consequence**: Editing `FREEZE_ALLOW_PATHS` in `upgrade-plan.ts` from `/_emdash/api` to `/_emdash/api/health` would shrink the Cloudflare Access app so `/_emdash/api/content/*` is left un-gated during upgrades; and `upgrade.test.ts` cannot prove the authed probe URL unless wired to real `proveGate` (already covered by `access-gate.test.ts:468-497`).

- **Defect 3 (unnamed outdated expectation in `access-gate.test.ts:495` and unnamed `proveGate` stub consumers)**
  - **File / line**: `brief.md:9,19`, `design.md:39`.
  - **Evidence**:
    - `.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts:493-496` (`[primary: code, 2026-11-28]`) asserts `authed` probes equal `["https://www.emdash-fixture.test/_emdash/api", "passed"]` (outdated once `/_emdash/api` authed probe targets `/_emdash/api/health`), and `:419,447,462,478,591` call `proveGate` without `recordPath`.
    - `.claude/skills/dev-build-emdash/test/launch-recovery.test.ts:655,767`, `route-cli.test.ts:260`, `upgrade.test.ts:341`, and `scripts/spine.ts:421` (`[primary: code, 2026-11-28]`) all define `proveGate` stubs with the old parameter list.
  - **Consequence**: `access-gate.test.ts:495` fails as an unnamed outdated expectation, and the four test/spine `proveGate` stubs fail `skills:typecheck` if missed.

## 4. `launch-doc-rules`

- **Defect 1 (incomplete outdated-expectation naming in `launch-preflight.test.ts:158,165`)**
  - **File / line**: `brief.md:14` ("Proof: `dev-build-emdash/test/launch-preflight.test.ts` (its 'logo file missing' expectation is outdated by this decision and changes with that reason).").
  - **Evidence**: `.claude/skills/dev-build-emdash/test/launch-preflight.test.ts:150-166` (`[primary: code, 2026-11-28]`) does not assert `"logo file missing"`; it asserts BOTH `expect(noLogo.message).toContain(brandDir)` (`:158`, absolute path) AND `expect(noFavicon.message).toContain(brandDir)` (`:165`, absolute path). Deleting `launch-core.ts:218-233` routes both errors through `convert-fit.ts:215,225`, which reports relative `public/images/brand/...` (never the absolute `brandDir`).
  - **Consequence**: The favicon assertion at `:165` (and `:158`'s `brandDir` assertion) breaks as an unnamed outdated expectation.

## 5. `first-boot-acceptance`

- **Defect 1 (unnamed outdated seed fixture in `first-boot.test.ts:19` breaks ~20 existing tests)**
  - **File / line**: `brief.md:7,17`, `design.md:35-37`.
  - **Evidence**: `.claude/skills/dev-build-emdash/test/first-boot.test.ts:14-23` (`[primary: code, 2026-11-28]`) `writeProject()` writes `.emdash/seed.json` as `{ collections: [{ slug: "pages" }, { slug: "site" }] }` with **no `blockTypes` and no `urlPattern`**, used by every passing test in `first-boot.test.ts` (`:366,447,639,672,701,725,747`), and `:242-244,457-460` still encode the kit fixture's `eyebrow`/`heading`/`subheadline` contract.
  - **Consequence**: Because `brief.md:7` fails check 5 when the seed declares no `type: "text"` field for a block home holds, every existing passing test in `first-boot.test.ts` turns red unless `writeProject()`'s seed fixture is named as outdated and updated with `blockTypes` + `urlPattern`.

- **Defect 2 (done-criterion 2 tests a non-applied write instead of a failure after an applied write)**
  - **File / line**: `brief.md:16` ("When an acceptance step throws after its write (publish fails, image block missing, a non-applied menu or setting write), every write made so far is undone newest-first").
  - **Evidence**: `.claude/skills/dev-build-emdash/scripts/content-update.ts:911-913` & `run-acceptance.ts:313-316,326-329` (`[primary: code, 2026-11-28]`): a non-applied `writeMenuItem` or `writeSiteSetting` (`status: "returned_for_review"`) returns BEFORE mutating EmDash, so that step never wrote anything. The `#909` failure occurs when `proveServedPage` returns `ok: false` and `mark("menu-edit", ...)` (`:316`) or `mark("setting-edit", ...)` (`:329`) throws **after** `writeMenuItem`/`writeSiteSetting` applied.
  - **Consequence**: Criterion 2's example ("a non-applied menu or setting write") does not prove reverting an applied menu or setting edit on a failed served-page proof (`#909`'s actual regression).

- **Defect 3 (wrong claim that check 5 already reads `.emdash/seed.json` / `seed/seed.json`)**
  - **File / line**: `brief.md:7` ("read from the seed at the lookup paths check 5 already uses (`.emdash/seed.json`, `seed/seed.json`)").
  - **Evidence**: `.claude/skills/dev-build-emdash/scripts/verify-first-boot.ts:862-1051` (`[primary: code, 2026-11-28]`): `checkFive` never reads any seed file; `checkOne` (`:197`) owns that lookup.
  - **Consequence**: Minor mismatch in the brief wording; should say "the lookup paths check 1 already uses" so the plan shares that helper.
