# Blind map B: test-paths-with-spaces

Basis: main `4df23a318952ac59dec0a1922c55e7e4eec6666c`. Did not read A's map. Read intake, pathname fork, systemic-structure and the corrected cross-chart rules. No repository implementation files changed, credentials read or provider calls made. Local scratch probes were deleted.

## Q-pathname: replace filesystem conversions across maintained code

**D1. Replace the 34 maintained-code occurrences with `fileURLToPath`, including the already decoded occurrences, and enforce the narrow construction pattern through a Biome plugin.** I withdraw the earlier two-harness-only leaning: production has four raw uses in the upgrade runner, so that scope leaves the same defect shipping (`.claude/skills/dev-build-emdash/scripts/run-upgrade.ts:770`, `:843`, `:1092`, `:1123`). Do not ban every `.pathname` access. HTTP routing still needs URL pathnames.

**F1. Current count is 37 tracked code occurrences: 11 production, 23 test/helper, three historical chart probes.** Of the 34 maintained-code occurrences, 21 are raw and 13 use `decodeURIComponent`. Counted on HEAD with `git grep -n -F 'import.meta.url).pathname'` over TS/JS/MJS/CJS, excluding secret files and `.spec/orchestrator`. All matching code occurrences are TS. Prose mentions are not code occurrences. Inventory follows, with paths relative to `.claude/` except the historical row:

| Class | Sites | Evidence |
|---|---:|---|
| Production, raw | 4 | `skills/dev-build-emdash/scripts/run-upgrade.ts:770`, `:843`, `:1092`, `:1123` |
| Production, decoded | 7 | `skills/dev-build-emdash/scripts/add-offer.ts:83`, `build-seed.ts:84`, `spine.ts:74`, `write-profile.ts:63`, `scripts/lib/block-mapping.ts:19`, `scripts/lib/convert-fit.ts:40`, `scripts/lib/offer-routes.ts:14` |
| Factory tests, raw | 9 | `skills/admin-factory-update/test/fixture-harness.ts:21-23`, `replay-consumer.ts:42`, `:62`, `root-meta.fixtures.ts:19`, `schema-gate.fixtures.ts:14`, `transition-five.fixtures.ts:27`, `transition-single.fixtures.ts:27` |
| EmDash gate tests, raw | 8 | `skills/dev-build-emdash/test/gates/conversion-dist-root.test.ts:8-9`, `run-gates.test.ts:7-8`, `script-dist-binding.test.ts:7-8`, `sitemap-emdash.test.ts:7-8` |
| Other tests/helpers, decoded | 6 | `hooks/tests/fixture-install.test.ts:18`, `:98`; `skills/dev-build-emdash/test/fixture-structure.test.ts:8`, `test/helpers/copy-fixture.test.ts:7`, `test/helpers/index.ts:6`, `test/preload/ssr-family-as-collection.ts:8` |
| Historical chart probes, raw | 3 | `issues/chart/workers-deploy-run/slots/probe-p1.ts:16`, `probe-p1b.ts:15`, `probe-p2.ts:14` |

The historical probes are not production or maintained test infrastructure. Keep them out of the code leaf. The existing Biome scope already excludes `issues/` (`biome.json:11-19`).

**F2. Raw pathname fails spaces, `#` and `%`; `+` alone is not broken.** A file URL encodes the first three characters as `%20`, `%23`, `%25`. Raw `.pathname` preserves those encodings. One `decodeURIComponent` correctly recovers all four on this Linux host, including a literal filename containing `%20`. The 13 decoded sites therefore are not demonstrated Linux failures for these characters. Replacing them selects one filesystem conversion rule, rather than claiming all 34 are currently broken. Local probe P1 below distinguishes these cases.

`path.normalize` does not decode URLs, so the factory test wrappers remain wrong (`fixture-harness.ts:23`, `replay-consumer.ts:42`). The upgrade's package lookup can silently select its fallback pin after a bad path (`run-upgrade.ts:770-778`), while its spec copy and helper launches fail at their actual filesystem boundaries (`:843`, `:1092-1093`, `:1123-1124`).

**D2. Cheapest regression check: one diagnostic-only GritQL plugin in existing Biome lint.** Biome 2.5.13 is already pinned (`package.json:247`), `lint` invokes it (`:18`), and `framework:verify:cheap` already includes lint (`:172`). The installed schema supports plugins (`node_modules/@biomejs/biome/configuration_schema.json:62`). A local probe on the installed binary accepted this small rule:

```grit
or {
  `new URL(import.meta.url).pathname`,
  `new URL($relative, import.meta.url).pathname`
} as $bad where {
  register_diagnostic(
    span = $bad,
    message = "Use fileURLToPath for filesystem paths",
    severity = "error"
  )
}
```

P2 confirms raw and decoded constructions fail and `fileURLToPath(new URL(...))` plus an ordinary HTTP `.pathname` pass. This uses Biome's existing [plugin mechanism](https://biomejs.dev/linter/plugins/), not another scanner or an all-property restriction. Keep migration and rule together so existing findings do not permanently break lint.

**R1. Limits and breakage:** replace the whole decoded expression, not just its inner `.pathname`, or literal `%` paths get decoded twice. Preserve relative URL bases and trailing-slash behavior where callers depend on it. Do not autofix imports or HTTP URL semantics blindly. The current lint scope is TS (`biome.json:12-18`), and this syntax rule does not trace aliases such as `const url = new URL(...); url.pathname`. State that coverage honestly. No broader JS lint rollout or data-flow engine is needed to remove the observed class. Match one/two-argument constructions with formatting variations and prove legitimate HTTP URL access remains admitted.

## Q-preload: argv at the two direct-child boundaries

**D3. Pass `--preload` and its path as separate argv elements at both spawn sites; remove their concatenated BUN_OPTIONS assignment.** The affected calls are `.claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts:336-348` and `test/offline-cloudflare/self-test.test.ts:58-65`. Fixture roots derive from `os.tmpdir()` (`network-fixture.ts:99`, `self-test.test.ts:24`), so the problem must be checked with the preload itself under a path containing spaces, not merely a renamed repository.

**F3. These flows need the preload in the direct Bun child, not its Wrangler grandchildren.** `run-network.ts` calls site deployment, reconciliation and status reporting in-process (`:173`, `:219`, `:230`). Liveness takes its fetch/DNS functions from the process-local transport (`subroutines/validation/liveness/index.ts:30-39`). The preload registers that transport and replaces fetch (`test/offline-cloudflare/index.ts:233-235`). The spawned Wrangler executable is a separate self-contained offline stub with its own persisted state (`index.ts:68-88`), not a process relying on the preload. The production Wrangler launcher even passes a reduced environment without BUN_OPTIONS (`scripts/libraries/wrangler-runner.ts:24-30`). The self-test's `runProbe` likewise performs transport calls in the direct child (`self-test.test.ts:149-162`); the separate kill-parent helper only launches the Wrangler stub (`:199-211`).

Concrete spawn shape: `["bun", "--preload", fixture.offline.preload_path, RUN_NETWORK_SCRIPT, fixture.handoffPath]`, and the corresponding shape for `probePath`. Keep existing cwd, arguments and test-world environment. No production env propagation changes, wrapper executable or shared-root bunfig edit.

**R2. CLI preload is not inherited by arbitrary Bun grandchildren.** P3 proves that distinction. If a different chain actually adds a transport-using Bun descendant, it must receive preload argv at its own spawn boundary. A fixture-local bunfig can load both generations when they share its cwd, but that is not a universal inheritance mechanism and this harness currently uses repository cwd (`network-fixture.ts:339`). Do not change cwd or mutate repository bunfig to solve these two spawns.

The [Bun environment reference](https://bun.sh/docs/runtime/environment-variables) documents BUN_OPTIONS as argv prepending. Its existence does not make concatenated paths safe. On the installed pinned runtime, raw concatenation failed and JSON-style quoting silently failed to load the preload (P3). Do not choose shell quoting for an environment value without a passing runtime proof.

## Q-replay: use the existing recording reader and preserve runner contracts

**D4. Replace the upgrade test's generic text answer and hand-written SQL with pinned recording replay.** The bad answers are `.claude/skills/dev-build-emdash/test/upgrade.test.ts:407-415`. The shared reader already validates the pin, matches argv and fails missing or ambiguous commands (`.claude/skills/_shared/scripts/recording-replay.ts:68-140`). It places recorded output files at declared argv destinations (`:143-173`). No new recording machinery or real Cloudflare mutation is needed for these existing cases.

In the following table, recording names and patterns are under `.claude/skills/dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/emdash/`:

| Call surface | Wrangler argv | Recording |
|---|---|---|
| Direct `runner.text`, `run-upgrade.ts:743` through `:657-662` | `d1 time-travel info <db> --json` | `p3-d1-time-travel-info`; `cases.json:14`, `stdout.txt:1-3` in that case |
| Direct `exportToFile`, `run-upgrade.ts:746` | `d1 export <db> --remote --output <path>` | `p3-d1-export`; `cases.json:12`, `p3-d1-export/case.json:26-28` and `files/export.sql`. The same argv also has the FTS failure case (`cases.json:13`), so select the intended case explicitly. |
| Transitive `runner.text` for backup object reads and existence/read-back checks | `r2 object get <bucket/key> --file <path> --remote` | Present, absent and locked scenarios: `cases.json:25-27`. Calls are in `admin-emdash-fleet/scripts/libraries/backup-store.ts:28-35`, `:41-43`, `:52-55`, `:69-72`. |
| Transitive `runner.text` for backup/checkpoint uploads | `r2 object put <bucket/key> --file <path> --remote` | `p3-r2-object-put`, `cases.json:24`; caller `backup-store.ts:63-67`. |

These are four argv patterns, two direct and two through store helpers. Upgrade binds the store helpers at `run-upgrade.ts:511-517`, uses them for recovery/checkpoints (`:538`, `:749`, `:1276`, `:1334`), and reads the backup run record at `:1103-1107`. Its test currently replaces these higher-level helpers (`upgrade.test.ts:443-445`), so the injected upgrade runner needs the two direct D1 answers. Do not pretend that this local test also proves the replaced backup-store behavior. `d1 time-travel restore` is printed instruction only and must never execute (`run-upgrade.ts:1160-1168`; existing negative check at `upgrade.test.ts:768-772`). Nested backup and restore-drill scripts run as separate commands, not additional direct Wrangler argv from this runner (`run-upgrade.ts:1092-1093`, `:1123-1124`).

**R3. Reuse replay, not the fleet fake's return type blindly.** Fleet fake `text` returns a string (`admin-emdash-fleet/test/helpers/fake-runner.ts:73-74`); UpgradeRunner expects `{stdout, stderr, exit_code}` (`run-upgrade.ts:483-490`). Use the shared replay result at the existing upgrade seam, retain call/order tracking, and make export failures throw according to the real export contract. The fleet fake shows the export behavior and suppression of export output in recorded diagnostics (`fake-runner.ts:76-84`). Let replay write the SQL rather than replacing it again with the old comment fixture. Use existing `fileContents` overrides only for explicitly modelled test-world object bytes, as the fleet helper does (`:25-32`).

## Further sensor and proof findings

**F4. Replaying the ordinary JSON answer alone does not prove the JSON branch.** `parseBookmark` tries JSON and then regex (`run-upgrade.ts:665-675`). P5 confirms that the exact recorded JSON also matches the regex, producing the same bookmark. Deleting JSON parsing would still pass that one happy case. Keep the real recording as the producer-to-reader good case and add a labelled synthetic variation whose bookmark contains a JSON escape, such as escaping a recorded hyphen as `\u002d`. Assert the decoded bookmark survives into recovery/rollback instructions. This checks JSON semantics without deleting the production text fallback or editing recordings. Replace the existing `bk-1` rollback expectation with the recording-derived expected bookmark (`upgrade.test.ts:767`). Unknown argv must remain a failure, not a generic successful bookmark response (`recording-replay.ts:111-137`).

**D5. Three independent leaf boundaries are sufficient:** filesystem conversion plus its narrow lint rule; whitespace-safe offline preload invocation; upgrade recording replay. None consumes a new loader or the other's output, so there is no shared-contracts implementation dependency merely because the policy came from that chart (`issues/chart/shared-contracts/forks/systemic-structure.md:26`, `:28`; `issues/chart/framework-update-clean/slots/sysmap-merged.md:102-104`). Keep #275's acceptance separate from #190. No further chart split is needed to preserve that distinction.

**A1. File conversion proof:** execute real affected path consumers from a temporary checkout containing spaces, `#`, `%` and `+`, with positive and deliberately reverted raw-path cases. Include the production upgrade path helpers, not only factory tests. Assert resolved file identity and successful access, not a count of replacement spellings. Run the narrow rule through the actual existing lint entry. Do not turn repository-wide unrelated green status into this leaf's outcome.

**A2. Preload proof:** run the existing offline transport self-test and network-deploy/reconciliation boundaries with an explicit whitespace fixture root/TMPDIR. Require expected offline fetch/DNS and Wrangler records, and make a missing preload fail before any real network call. Retain the known wrong concatenation as a synthetic failure probe, not as a production fallback.

**A3. Upgrade proof:** run the real upgrade recovery consumer with the selected real JSON and SQL recordings, inspect the saved bookmark and uploaded export bytes, reject an unknown argv and an export failure, and detect broken JSON parsing with the escaped-bookmark variation. Existing reader and test helpers suffice. Use the caller's existing test entry for recorded replay. No live grant is needed to replay committed files.

## Local probes, 2026-10-17

**P1. URL conversion:** Node `pathToFileURL` on `/tmp/<name>/script.ts` for `a b`, `a#b`, `a%b`, `a+b`, `a%20b`; compared `.pathname`, one `decodeURIComponent`, and `fileURLToPath` against the original path. Raw failed all except `+`; decoded and native conversion passed all five. No files or external services needed.

**P2. Existing lint engine:** Biome 2.5.13, temporary config with only the above plugin. Raw and decoded expressions produced two error diagnostics, exit 1. A native file conversion and HTTP pathname passed, exit 0. Temporary config, plugin and inputs removed. This proves the proposed mechanism works on the installed version, not that a repository migration has been implemented.

**P3. Preload transport:** temporary `/tmp/path probe # % + ...` directory, preload sets a global marker, direct script prints it and spawns an unmodified Bun grandchild. Separate argv yielded loaded/absent; raw BUN_OPTIONS failed with `Script not found "probe"`; JSON-quoted BUN_OPTIONS yielded absent/absent; fixture-local bunfig with shared cwd yielded loaded/loaded. Runs used `--no-env-file` and removed inherited BUN_OPTIONS/NODE_OPTIONS. Scratch removed.

**P4. Actual offline seam:** invoked `installOfflineCloudflare` from the repository in a temporary path containing all four characters. Launched a probe with separate preload argv, checked the registered transport before any request, obtained offline DNS `203.0.113.10`, and spawned the real generated Wrangler stub with PATH only. Stub returned `wrangler 4.54.0`, exit 0. This demonstrates the direct-child transport and independent grandchild seam. It is not a full deployment-suite pass.

**P5. Actual recording replay:** called `replayRecording` against the EmDash pin. The time-travel JSON parsed to the recorded bookmark; explicit `p3-d1-export` wrote 416 bytes, exit 0; unknown D1 argv failed `recording-missing`. Separately applied the production regex to the recorded JSON and confirmed it returns that same bookmark. Scratch SQL removed.

Runtime for Bun probes: binary reports `1.4.3-canary.1+620b50f6a`; installed package is `1.4.2-canary.20261008.1+620b50f`, matching `package.json:254`. `bun --no-env-file .claude/hooks/scripts/verify-bun-pin.ts` passed at revision `620b50f6abea3413a30235c5885bfe8cbffd592d`. The displayed runtime version difference is not an unpinned-runtime result.
