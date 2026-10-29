# Slot B territory map: release-hygiene

Consultant B, 2026-10-28. Read only my brief under `slots/`. Source snapshot: `867f672f99e92e22e2489c2060563b73a6aecaf0`. No implementation changes in the repository. Experiments ran in an archived scratch copy with Bun 1.4.4.

Evidence tiers used here: T1 = direct invocation or controlled experiment, T2 = current source or Git history, T3 = supplied report or inference. Dates below are observation dates unless a commit or recording date is explicit. Intake findings F1–F4 retain their meanings.

## Mechanisms and system view

### F1 / #447: the suite became stale outside the verify loop

**T1, 2026-10-28:** `bun test --isolate ./.claude/skills/_shared/libraries/site-design.test.ts` produced 15 passes and 2 failures across 17 tests. The contact case expects no violations for `action="/sent"`, while the validator correctly returns `SITE_PACKAGE_CONTACT_FORM`. The second failure, `check-site-design CLI > a valid site exits 0`, is independent of that assertion. Printing its real CLI output in scratch showed `INPUT_MISSING` for `01-persona/persona.json`.

**T2:** `checkContactForm` in `site-design.ts` rejects any action attribute. Commit `773deea1a`, 2026-10-26, added that rule and changed the published rule text together. The contact test retained its older expectation. `check-site-design.ts` now also calls `checkPackagePagesRender`, whose real loader requires persona, schema, content and a richer sitemap. The old CLI fixture writes only a package and a minimal sitemap.

**T2:** No package script names this test file or a containing test directory. `test:homepage-design` runs only `design-satellite-homepage/test/`. The verify guard computes coverage from reachable package scripts. Its preservation assertion compares the base closure with the current closure. A file absent from both is invisible. This supports F2, but narrows “no check ever runs it” to “the current package verify graph does not run it.” Historical manual runs are not established.

System: the target is an actionless contact package and a working save CLI. The validator and CLI evolved, but their dormant test suite supplied no feedback to merge verification. The existing coverage sensor detects lost coverage, not tests never admitted to coverage. Fixing only the assertion leaves both the second failure and that missing feedback path.

There is already stronger happy-path CLI coverage: `check-design-instructions > published generic, list and chrome bindings pass the real save check` in `design-satellite-homepage/test/design-instructions.test.ts`. It stages complete committed site inputs and invokes the same save CLI for three cases. It is reached through `test:homepage-design`, then `framework:verify:rest-c`.

### F4 / #460: a distributed test depends on the producer's object database

**T1, 2026-10-28:** In the scratch Git repository, the historical-hash test fails with Git status 128 at `git show efe5dad5e...:.claude/skills/test-verify/SKILL.md`. This proves the test's dependency on an object absent from an otherwise available source snapshot.

**T2:** `gate-receipts-live-replay.test.ts` launches that command in the installed repository. `run-factory-update.ts` installs release tree contents and creates a local consumer commit. File installation is not a promise that every historical capture object exists. However, the intake's universal explanation that consumers hold no framework history is too strong: the updater runs `git fetch tamdomasource`, and `release-build.ts` makes the main source commit a release parent. Some consumers can therefore have the object. The defect is requiring that incidental history at all. The exact remote/history configuration of the reported consumer remains T3.

The receipt records source revision `efe5dad5e4f46eafe1f5cd146c7367ecca1b034a`, capture date `2026-10-08T00:14:26.808Z`, and epilogue hash `d1c34cc459ca0034f53b3d59ead647dca1c2d79a79dd8154163f9d292fd873a5`. Extracting the source epilogue from that original commit yielded 2,754 bytes and exactly that hash.

**T2:** The historical test is intentional regression protection, not redundant replay coverage. Commit `4bd80c00c`, authored 2026-10-27 and committed 2026-10-28, explains its red-first purpose: catch replacement of the captured hash with a newer epilogue hash. The current checker accepts declared epilogue drift through `receipt.epilogue-drift.json`. That sidecar declares the current hash `958d5c5c...`, while the captured hash stays `d1c34cc...`. Consequently, replay alone does not establish that the receipt still describes its original source.

System: the target is portable replay with preserved capture provenance. Producer-side verification had the old Git object, hiding a runtime input that release file installation does not guarantee. The replay checker already avoids this dependency, but the newer historical integrity test reintroduced it. Its source evidence needs to travel with its receipt.

### F3 / #461: tracked generated files enter the release input

**T2:** Both the reported root scratch file and `.claude/skills/admin-emdash-fleet/scripts/__pycache__/export-tool.cpython-314.pyc` are tracked at the inspected snapshot. `git show --stat ec649c713` establishes that both were added by `add issues`, 2026-10-18. The current `.gitignore` excludes `.temp/`, but neither these root scratchpads nor Python cache directories.

**T2:** `release-build.ts` builds from the committed main tree, dropping only `issues` and `.github/workflows/release-branch.yml`. It does not consult ignore rules when shipping tracked files. The updater compares installed, incoming and consumer HEAD entries. A committed consumer deletion with the file still incoming correctly becomes a write plus a local edit.

**T1, 2026-10-28:** Invoking the real `planUpdate` with the reported path confirmed three states. Still incoming plus consumer deletion gives a write and `localEdits: [path]`. Retired upstream plus consumer deletion gives no operation and no local edit. Retired upstream plus an unchanged installed copy gives a remove and no local edit. Existing retirement behavior already solves the consumer transition once the source stops shipping the file.

System: temporary output entered a broadly staged source commit. The release publisher faithfully transmitted that input. Consumer deletion then fed into the updater's intentional local-edit protection. Repeated overwrite restored the unwanted input, so the problem persisted. Remove the generated files from tracked source and prevent ordinary staging of their demonstrated path classes. The report does not establish that every possible session-output path is known.

## Material forks and picks

### D1: repair and reconnect the site-design suite

- **O1, pick:** Correct the contact expectation. Delete the stale `a valid site exits 0` case as duplicate coverage, explicitly retaining the named complete-input CLI test above. Add `site-design.test.ts` to the existing `test:homepage-design` invocation with `--isolate`. This adds no runner or alias and makes the suite part of the existing preservation and duplicate-coverage checks.
- **O2:** Keep and rebuild the old happy-path fixture using complete committed site inputs. Valid, but adds fixture setup for behavior the existing real CLI test already proves.
- **O3:** Change production validation to allow actions, suppress the red tests, or add a repository-wide test census. The first two abandon the current contract. A census may address never-wired tests generally, but has an unknown backlog and materially wider scope than these three reports.

**R1:** O1 can fail later if the retained CLI test is dropped independently. Existing verify coverage preservation protects its file, while its behavior still requires review. Wiring this suite protects its future removal after it enters the base closure. It does not claim to solve every never-wired test in the repository.

**R2:** An assertion that merely expects any violation could pass for a broken fixture. Require the existing `SITE_PACKAGE_CONTACT_FORM` rule and action detail. The existing valid-package case proves acceptance without actions. Preserve the existing missing-field, missing-form and multiple-form checks. The renderer also has `contact page emits one actionless form with the named fields`; do not add another equivalent render test.

### D2: ship the original source evidence with the receipt

- **O4, pick:** Bundle the original consumed `test-verify/SKILL.md` beside the receipt, obtained verbatim from its recorded revision for this existing capture. Replace the test's `git show` with a read of that source fixture, retaining its existing epilogue extraction and hash comparison. Extend the existing live recorder to copy its consumed source file alongside future receipts. The existing receipt already carries revision, date and capture invocation, so no additional provenance registry is needed.
- **O5:** Delete or skip the historical integrity test and rely on replay. This loses the specific past-regression check because declared drift lets replay accept a changed receipt hash.
- **O6:** Fetch historical commits during verification, require framework ancestry, or skip when objects are missing. These introduce network/history requirements or give different protection in producer and consumer repositories.

**R3:** A one-time source fixture without recorder support becomes stale at the next capture. Update the existing writer in this same leaf. Keep the original receipt and transcript unchanged. Copying reliable historical source bytes is evidence packaging and does not change model-facing inputs or require a fresh model call. The fixture's historical attribution is established from Git during adoption and by the recorder thereafter, not re-proven against a remote during each consumer run.

**T1 experiment:** Reading an extracted historical epilogue file instead of Git made the historical check pass. After making the already-declared `yaml@2.9.1` dependency available from the local Bun cache in scratch, all three receipt tests passed, including gitless replay and drift rejection. Altering the bundled source bytes made the historical test fail. The experiment used the section alone; O4 prefers the full source file to avoid adding another extraction path to the recorder. Initial replay failures were missing-local-dependency failures, not additional product defects.

### D3: remove generated input at the source

- **O7, pick:** Remove both demonstrated generated files from tracked source. Ignore `/*/scratchpad/` and `__pycache__/` using the existing framework ignore block. Scratch `git check-ignore --no-index -v` matched both reported paths. This targets the demonstrated scratchpad layout without ignoring every root UUID directory. Keep `.temp/` as the existing supported temporary-output location.
- **O8:** Add release drop patterns or a new release-file policy checker. This can keep some garbage out of consumers while retaining it in main and introduces another shipping policy. No evidence here requires that extra mechanism.
- **O9:** Special-case scratch files or consumer deletions in the updater. This weakens its local-edit protection and fixes the wrong component. Existing retirement already handles both relevant clean transitions.

**R4:** Ignore rules do not remove tracked files, and force-add can bypass them. The leaf must delete the indexed artifacts as well as add ignores. The proposed pattern does not cover every hypothetical session layout. Do not expand to generic UUID suppression or change agent tooling without evidence of an additional writer contract. If a source fixture intentionally lives under either ignored path class, it would need an explicit exception; none is established here.

**R5:** A consumer that modified the old artifact to different bytes should still receive normal local-edit protection. An uncommitted deletion can still be dirty worktree state. Do not promise every consumer state updates automatically or weaken that protection to obtain a green result.

## Proposed leaf split and sufficient proof

**L1 — site-design-suite (#447).** Own the expectation, duplicate-case deletion and `test:homepage-design` wiring. Prove the original contact failure before the change, then the whole repaired library suite and the named retained CLI case. Scratch O1 produced 16/16 library passes and the retained CLI test passed. Verify the final package closure reaches this suite once and the existing alias guard remains green. No new coverage machinery.

**L2 — portable-receipt-source (#460).** Own the test, bundled historical source and existing recorder's source-copy output. Prove the original test fails without its source Git object. Prove the final three-test file passes in a disposable source snapshot lacking that object, and altering the receipt hash or bundled source fails the historical check. Keep the existing gitless replay and drift-rejection proof. Exercise the source-copy behavior deterministically without making a model call. Do not change checker drift policy or captured model output.

**L3 — generated-release-input (#461).** Own deletion of the scratch and Python cache files plus the two narrow ignore rules. Prove both tracked paths disappear and both future generated paths are ignored. Use the existing `release-strip.fixtures.ts` cases `installed-copy-removed` and `hand-deleted-copy` as the named proof that normal retirement handles both consumer states. They already test the same transition for a retired release workflow file. A real local release-tree build must omit the two deleted artifacts. Do not extend the updater or add another retirement fixture solely with a different filename.

No leaf consumes another leaf's output. There are no dependency edges. L1 alone edits package wiring, L2 edits receipt recording and replay, and L3 edits source inventory and ignores. L2's gitless three-test invocation is its sufficient consumer boundary. Existing verify guards are sufficient wiring checks. A combined final verify can share one integration result, without making the three implementations depend on each other.

Each leaf design should name `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md` and interpret its applicable rules. Here those mean preserving real regression tests, naming retained coverage before deleting duplicates, using existing runners and fixtures, and recording fail-before/pass-after evidence. No browser, fresh model run, new proof machinery, consumer overwrite, release publication or updater redesign is required by this map. The door owns lifecycle writes under `issues/` on main.
