# Map A: consumer-repo-runs

Read at framework HEAD 0c067142e, 2026-11-18.

## 1. Reproduction at head

- #690 reproduces by inspection. `.claude/skills/write-satellite-content/test/finding-records.test.ts` `baseKinds` still reads `process.env.AKROGON_BASE ?? git merge-base HEAD origin/main`, then `git show <rev>:<VERIFY_REL>` with no fallback. In a consumer whose `origin` is its own repo, the merge base is a consumer commit; if that commit lacks the framework file, `git show` throws and test `every retained code keeps the kind the base table named it` fails. `test:satellite-content` is in `framework:verify:rest-d` (package.json:227).
- #692 reproduces in part. `root-files.ts` `planPackage` newly-claimed branch (`hPresent && !iPresent && nPresent && !deepEqual`) still refuses, now with `ownedNameReason` (root-files.ts:287, :401): "move the site's own dependencies into the site folder's own package.json, or set the root value to the release value". The text fix from chart root-dependency-ownership (handed off 2026-11-05) landed. For a root-level site both routes fail: there is no site folder, and the release value 4.54.0 is below `@astrojs/cloudflare` peer `^4.125.0`. Root package.json:284 still pins `wrangler: 4.54.0`.

## 2. Mechanism

- #690: a change-control test (did a leaf silently re-kind or drop a code against its base) picks its base from `origin/main`. akrogon always sets `AKROGON_BASE` in seat env and check runs (akrogon src/seat.ts:295, src/run-check.ts:326, src/config.ts:469), so the `origin/main` fallback only serves plain runs outside akrogon. In the framework repo a plain run on current main gives merge-base = HEAD, a no-op compare. In a consumer it gives a wrong base. Two other tests already use `AKROGON_BASE ?? 'HEAD'` (`.claude/hooks/tests/verify-aliases.test.ts:9`, `write-satellite-content/test/chrome-label-context.test.ts:144`). `schema-producer-gate.ts` (`test:schema-version-bumps`, in `framework:verify:cheap`) falls back to `origin/HEAD` (schema-producer-gate.ts:196), the same class; whether it fails in a consumer is not reproduced (low confidence).
- #692: the framework's root `package.json` is one file with two jobs: the framework repo's own dev manifest and the consumer's root manifest. Release drops only `issues/` and one workflow (`release-build.ts` `RELEASE_DROPS`), so all 46 dependency names and 220 script names are framework-owned at every consumer root (operator Q39). A root-level site shares that file, so every framework devDependency the site also needs collides (#565 astro, #692 wrangler).
- A deeper contradiction in the wrangler pin: `dev-cf-pages-deploy/data/wrangler-version.txt` is 4.54.0, `dev-cf-workers-deploy/data/wrangler-version.txt` is 4.143.1, and both check an exact version (`wrangler-bin.ts` `resolveWrangler`, `mismatch`). Pages reads `<repo root>/node_modules/.bin/wrangler`; workers reads `<project_root>/node_modules/.bin/wrangler`. On a root-level site both roots are the same directory, so one of the two deploy lanes always halts `WRANGLER_VERSION_MISMATCH`.
- Shared root: framework code assumes it runs in the framework repo, at the framework's root, with the framework's git history. Same class as #618 (release-strip reading a stripped file).

## 3. Systems

- Stock: framework-owned names at the consumer root (46 deps, 220 scripts). Inflow: every framework devDependency added for the framework's own tests or tools (fonts, lighthouse, playwright, wrangler). Outflow: none. Each inflow is a new collision for root-level sites. Reinforcing loop: a collision is reported, the fix improves the refusal text (root-dependency-ownership), the stock keeps growing.
- Stock: change-control checks in `framework:verify` that read a git base (3 found: finding-records, schema-producer-gate, verify-aliases/chrome-label-context safe). They only mean something where framework paths change, which never happens in a consumer (`.claude/docs/getting-started.md` "Framework paths are never edited in a consumer"). Yet getting-started.md:78 makes `framework:verify` the consumer's "Main verification path".
- Balancing loop that under-corrects: merge verify runs only in the framework repo with `AKROGON_BASE` set, so consumer-only assumptions are never exercised before release.
- Delay: the updater that runs is the installed one (`run-factory-update.ts` from the consumer's tree), so any updater fix reaches a consumer one update after it lands. A fix that only changes the release's manifest (not the updater) reaches the consumer on the first update.
- Removing parts that fix the class: (a) drop the `origin/*` base fallback everywhere, base = `AKROGON_BASE` or HEAD; (b) stop shipping a framework dev tool as a root dependency the site also needs.

## 4. Forks

F1 · #690 base for change-control checks outside akrogon.
- 1a (pick) `AKROGON_BASE ?? HEAD` in `finding-records.test.ts` and `schema-producer-gate.ts`, matching the two tests that already do it. Removes the `origin` read. Cost: a plain local run in the framework compares against HEAD (no-op), same as today on up-to-date main. Every akrogon run still compares the real base.
- 1b resolve `tamdomasource/release` or the installed release. Adds remote-name knowledge and release-tree lookups to tests. Invites the next remote-layout bug.
- 1c skip when not in the framework repo (detect by remote URL). A detection check that can be wrong.

F2 · #692 wrangler at a root-level site.
- 2a (pick) The framework stops declaring wrangler at the root and the pages lane resolves wrangler from the site project, as workers already does (`assertWranglerVersion(expected, projectRoot)`), halting `WRANGLER_NOT_INSTALLED` with "add wrangler to the project devDependencies and install" when absent. Q39 stays: the framework still owns every name it declares, it just declares one fewer. Cost: the exact pin for pages either moves to the project's wrangler or becomes a tested-version record, which is F3.
- 2b consumer value wins on a newly claimed dep name. Reverses operator Q39; not A's to take.
- 2c keep the pin and document "move the site into a subfolder". Dead end for live root sites, against signpost 5a.

F3 · exact wrangler version checks (two lanes, two pins, one binary on root sites).
- 3a (pick, low confidence) one pin source: pages and workers read the same version record, or the check accepts the project's installed wrangler and records its version. Needs a look at what the 4.54.0 recordings prove (output parsing) before choosing.
- 3b keep two exact pins. Root sites keep failing one lane.

F4 · removal pitfall when the release drops a root name. A consumer that took the #692 workaround (root `wrangler: 4.54.0` == installed) gets wrangler removed by `planPackage` (HEAD == installed, incoming absent → `remove`). Options: accept and name it in the update output; or keep a dropped name another root dependency lists as a peer. Pick open.

Leaf split (signpost 7a, one per mechanism), destination framework:
- L1 base-from-akrogon (#690): both checks read `AKROGON_BASE ?? HEAD`; proof: a scratch repo whose `origin/main` lacks the files passes; a set `AKROGON_BASE` with a re-kinded code still fails.
- L2 site-owned wrangler (#692): release root manifest drops wrangler, pages lane resolves the project's wrangler, one version record. Proof via existing `project-wrangler.fixtures.ts` and `root-package-conflict.fixtures.ts` rewritten on the property (4a).

## 5. Pitfalls

- Fix only the refusal text again: the stock keeps growing. Removed by F2a.
- Removing root wrangler breaks framework tests that spawn the root binary: `admin-emdash-fleet/test/run-backup.test.ts` builds its own fake bin, `project-wrangler.fixtures.ts:70` expects an updated consumer to have `node_modules/.bin/wrangler` (rewrite on the property). Inspect every `wranglerBin(` caller in the leaf plan.
- Removal on update deletes a site's needed wrangler (F4).
- One release late: an updater change does not help the run that hits it; a manifest change does. Prefer manifest-side fixes for #692.
- Changing what `framework:verify` runs in consumers is wider than the intake; recorded only.

## 6. Outside the intake

- `framework:verify` as the consumer's main verification path (getting-started.md:78) ships ~200 framework-dev scripts to client machines (#633 memory). No content-finalize gate requires it (`write-satellite-content/verification-gates.json` has none); the finalize worker chose to run it. Recorded only.
- Local flexadur checkout (/home/ivan/Work/mutual/flexadur, June 2026) does not match the reporter's state (no `@astrojs/cloudflare`); not usable as a repro.
