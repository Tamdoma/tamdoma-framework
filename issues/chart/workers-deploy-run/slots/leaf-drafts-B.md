# Slot B: leaf draft gaps

Evidence references below use commit `84a74f148`, as the brief requests. The working checkout is `7190ac4b6`, so I checked the relevant differences with `git show` and `git diff`. Draft paths are relative to the supplied scratchpad tree.

## F1 — L3: the stated base does not contain the upload bucket setup

- Draft: `bring-up-source/bring-up-source-proof/design.md:35`, “Since upload-deploy-config landed (7190ac4b6) ... lists and creates its R2 bucket and sets its lifecycle rule before wrangler deploy.” Also `brief.md:5` names that setup as the first change.
- Evidence: at the requested base, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2738` creates the Wrangler runner and `:2739` immediately deploys. The static bucket setup exists in the working checkout at `:2822`, but not in `84a74f148`.
- Change: make the review/implementation base consistent with the architecture. If retaining `84a74f148`, describe insertion after upload-kit checks and before `wrangler deploy`, and label the bucket setup as an integration consideration for when that change lands. Do not require this leaf to implement bucket provisioning. The ordering rule itself needs no new dependency.

## F2 — L3: criteria prohibit the required Wrangler version check

- Draft: `bring-up-source/bring-up-source-proof/brief.md:14` says proof precedes the first “Wrangler run”, and `:15` says no Wrangler run happened on either refusal. But `:5` explicitly puts source proof after existing Wrangler checks.
- Evidence: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2732` invokes `assertWranglerVersion` before the proposed insertion point. That is a real local Wrangler invocation. The binding in `design.md:14` requires proof before deployment, not before checking the installed version.
- Change: in both criteria, permit the local `--version` check and prohibit Cloudflare API calls and operational Wrangler commands before proof. Keep the version check before push, since a push can start an existing trigger.

## F3 — L3/L4: the named stub does not provide the claimed Git or spawn evidence

- Draft: L3 `bring-up-source/bring-up-source-proof/design.md:29` says `installLiveBringUpStubs` records every Wrangler spawn and combines it with real Git checks. L4 `bring-up-source/pinned-builds/design.md:31` uses the same stub and real Git for criterion 3.
- Evidence: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:634` replaces every `Bun.spawn`, returns `{}` for non-version commands, and records no spawn list. `gitInProject` at `:5890` uses the captured `realSpawn`, so test setup and the intervening commit are real, but production `localHeadSha` (`scripts/deploy-core.ts:1567`) still goes through the stub. The current late read at `:2792` therefore cannot demonstrate the intended HEAD race with that stub unchanged.
- Change: specify a test-local spawn wrapper that records command order, delegates Git calls with their original arguments/options to `realSpawn`, and delegates Wrangler to the existing stub. For L4, create the second commit in the injected client's build/poll callback, then assert the persisted SHA remains the first commit. Use a temporary repository initialized before the run and the existing dependency seams for remote operations. This is possible without a new runner or prerequisite machinery leaf. Temporary repository setup and existing fixture helpers are explicitly exempt in standing-design.md:10. Do not use `materializeJoinRepo` merely to get a Git repository, since its join-specific setup is unrelated.

## F4 — L3: settle the typed refusal contract

- Draft: `bring-up-source/bring-up-source-proof/design.md:36` leaves the dirty-tree and missing-tree halt code open. Criterion 3 at `brief.md:16` only requires an unspecified typed code.
- Evidence: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1574` already uses `SOURCE_COMMIT_FAILED` when the candidate HEAD cannot be read. `scripts/libraries/repo-provision.ts:173` uses that same code for invalid source paths before any commit operation.
- Change: use `SOURCE_COMMIT_FAILED` for both source-readiness refusals, with a reason identifying dirty source or a missing/non-tree HEAD path, and context naming `project_root` and `repo_subdirectory`. Put that code in criterion 3. No new halt code or schema entry is needed.

## F5 — L7: the existing EmDash tests do not prove criterion 5

- Draft: `prep-outputs/headers-single-writer/design.md:39` leaves existing coverage unresolved. `brief.md:19` requires preserved map contents, `{}` for absence, and `INVALID_CONFIG` for malformed headers.
- Evidence: `.claude/skills/dev-build-emdash/test/write-profile.test.ts:115` only checks that `security-headers.json` exists. Its content assertions at `:142` concern CSP, not that map. There is no header-map or malformed-header assertion elsewhere in that test directory. Production writes the map at `scripts/write-profile.ts:570`, using the parser at `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1290`, whose malformed branch raises `INVALID_CONFIG` at `:1300`.
- Change: explicitly allocate criterion 5 coverage in `write-profile.test.ts` through its existing CLI fixture: inspect the written map for supplied headers, inspect `{}` when absent, and assert malformed headers fail with `INVALID_CONFIG`. Include a writer-reserved header in the supplied map to prove EmDash does not inherit write-policy's refusal. These are proofs of the existing criterion and the parser-move binding, not new EmDash header behavior or new machinery.
