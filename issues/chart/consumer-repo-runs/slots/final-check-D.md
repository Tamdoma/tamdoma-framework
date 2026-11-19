# Final-shape check D: consumer-repo-runs

Checked 2026-11-18 at framework HEAD `699853b1e`. Only the [new] items.

## Problems

- P1 · L2.3 "No updater change" drops a criterion the #590 leaf proved. `admin-factory-update/test/project-wrangler.fixtures.ts:2-5` states it: a consumer updated by the updater gains the pinned wrangler binary with no further step. Under L2.3 every consumer's first pages deploy after the update halts `WRANGLER_NOT_INSTALLED` until someone runs the named command, and again after each fresh clone. The halt names its recovery, so 5a holds, but this is the halt #590 reported, now with a command attached. Smallest fix, one of two. Either the updater calls its existing `runInstall(cwd)` (`run-factory-update.ts:658`) for the tool folder when it exists, which is the merged map's F5 option from B and E. Or the L2 record states that criterion 6 is replaced by the preflight halt, and the fixture is rewritten to assert the halt text and the post-install ok. The shape as written does neither.
- P2 · L1.2 skip reason "naming the marker and the release sha it holds" adds a case the proof shape misses: a marker that exists but is empty or is a directory. That shape is a known one, `hooks/tests/default-browser-policy.test.ts:268-289` builds both. Reading the sha then throws, and the gate exits non-zero in a consumer again. Smallest fix: the skip keys on existence only, as the existing consumer test does (`hooks/infrastructure/default-browser-policy.ts:376`), and the reason names the marker path. No sha read.
- P3 · L1.3 commits the `BASE_REV` manifests as fixtures, and the hard limit says committed fixtures use scrubbed synthetic domains. I scanned hosts in `git show c660cdb05e:…/sites/site-1` and `site-4` `weave-manifest.json`: public citation hosts only (`epa.gov`, `tucsonaz.gov`, `abcwua.org`, `consumerreports.org`), no client domain seen. Not a break, but the scan covered two of four files and hosts only. Smallest fix: the L1 done-criteria include a host scan of all four committed files. The four files total about 264 KB (37387, 56873, 55758, 114274 bytes).

## No problem

- L1.1 basis wording: no problem.
- L1.2 placement: `hooks/tests/verify-aliases.test.ts:495-499` requires `test:schema-version-bumps` to be reached exactly once in the `framework:verify` closure. The marker skip keeps that true. The framework repo holds no `.claude/installed-release`, so its own runs are unchanged, and `schema-gate.fixtures.ts` builds repos without the marker.
- L1.3 deletions: the only importers of `content-batch-replay.ts` are the two test files named (grep over `.claude`, `package.json`, `issues/config.yaml`). `test:satellite-content` runs the folder, so no script names them.
- L2.1 path: nested `package.json` and `bun.lock` files already exist under `.claude/` (for example `skills/_shared/subroutines/validation/fixtures/formspark/`), so no scanner treats one as new. `.gitignore:9` `node_modules/` matches at any depth (`git check-ignore` confirms for `.claude/tools/pages-wrangler/node_modules/x`). The updater's clash rule refuses only when an operation path is itself a directory of worktree entries or an ignored file (`run-factory-update.ts:504-566`), so an installed tool folder does not block later updates.
- L2.2 callers: `wranglerRoot()` is called only by the pages runner (`dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts:29`, `:100`) and the replay stage. No problem.
- L2.3 command: `bun install --help` lists `--cwd`. No problem with the command text.
- L2.4 and the L2 proof shape: `281a0cd6` is a commit object in this repo (`git cat-file -t`), so the old-planner case can be built. No problem.
