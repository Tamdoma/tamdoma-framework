# Slot B: leaf-draft disagreements

Read 2026-10-16. No live calls. Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/aaf66f7eeeb652c4e/sc-leaves/shared-contracts/`. Repository paths are relative to the framework root.

## F1. The captured payloads cannot replace the fleet's successful backup/restore fixtures as promised

**Evidence:** `fleet-replay/brief.md:6,20,23` requires every answer, apart from one exception, to come from recordings. `recording-replay/brief.md:15` requires recorded output files. However, the recorded `emdash/p3-d1-export/files/export.sql:4` defines media with `folder_id` and `filename`, while `.claude/skills/admin-emdash-fleet/scripts/export-tool.py:71` queries `storage_key, content_hash`. `backup-site.ts:148–154` passes that export into the real media extraction. The recorded `p3-r2-object-get/files/object:1` is plain “synthetic capture object”, while `test/restore-drill.test.ts:127–136,285` retrieves a JSON backup manifest and other object-specific bytes. A generic replay of the captured file cannot satisfy those consumers. Keeping the existing world is not enough if the helper overwrites its bytes with the captured file.

**Change wanted:** give the required fleet-compatible success payloads an owner before handoff. Either capture a coherent synthetic backup/restore sequence with the real media columns, hashes, manifest and objects, or explicitly settle and describe a separation between recorded CLI behavior and stateful fixture payloads. The latter changes the current every-file-replayed promise and cannot be left to the wiring implementer to infer. Update recording-replay's delivered interface and fleet-replay's consumed prerequisite consistently. Do not hand-patch the recorded SQL or weaken existing backup integrity checks to fit it.

## F2. The exception list omits existing consequential fault cases

**Evidence:** `fleet-replay/brief.md:23` permits only invalid bucket names as a typed exception, while its design :35 says world knobs remain. Existing `.claude/skills/admin-emdash-fleet/test/backup-store.test.ts:30–41` deliberately corrupts downloaded bytes, :159–164 throws a non-DeployHalt error, and `test/restore-drill.test.ts:546–551` injects secret-bearing export output to check logging. These are not present in the captured responses. `workers-replay/brief.md` criterion 4 explicitly permits changing a recorded deploy exit for a deliberate break, whereas criterion 5 says every answer except its three listed exceptions comes from a recording.

**Change wanted:** distinguish faithful replay, deliberate proof mutations, and kept fault-injection fixtures. Name the existing fleet corruption/redaction/error-propagation cases that must survive and their real failure purposes, or name the maintained case that replaces each before deleting it. Keep mutations in test inputs/adapters, never in the immutable captured corpus. Scope the universal replay criteria to acknowledge these approved exceptions. The current text otherwise forces the implementer to violate either the exception list or standing-design's regression-preservation rule.

## F3. Criterion 5's chosen live case and setup authority are not concrete enough

**Evidence:** `recording-replay/design.md:56` leaves the live case open. `readiness.yaml:42–44` grants that case's production argv, reads and deletion, but not necessarily the other creation/configuration calls required to establish its scenario. An export or secret-put case needs resources created by different argv. A locked case also needs rule setup/removal and can exceed the generic reverse-order cleanup at :38. The grant's resource count at :36 is whatever the later-selected case declares, rather than a fixed proof scope.

**Change wanted:** select a simple recorded create case now, such as `p2-r2-bucket-create`, and bind criterion 5/readiness to one fresh probe bucket, its creation, deletion and authenticated bucket-list absence check. State no objects or lock rules are created, and make the prefix sweep read-only. Preserve the approved bounded rerun after a fixed failure. This makes the existing grant sufficient without expanding it to arbitrary scenario setup. Also state that the fresh **normalized response** must match the existing recording. Merely leaving the existing file untouched, as criterion 5 currently phrases it, does not prove the new capture reproduced its answer. Fresh capture timestamps/provenance need not be identical.

## F4. Secret-name matching needs an explicit owner in the helper contract

**Evidence:** the only captured secret call is `p3-secret-put/case.json`, argv `secret put EMDASH_OAUTH_GITHUB_CLIENT_ID`. Production iterates configured secret names at `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2810–2812`; `test/emdash-profile.test.ts:452` configures both CLIENT_ID and CLIENT_SECRET, and `test/deploy-core.test.ts:5933` names CLIENT_SECRET. Neither Workers' typed exceptions nor the helper's listed path/name/ID questions explicitly settle secret-name substitution.

**Change wanted:** make recording-replay explicitly deliver declared secret-name operand matching and consistent output-name substitution, if secret names are intended to be variable operands like resource names. Workers must consume that mapping. Otherwise add the missing real secret-name case before promising all production argv are covered. Do not solve this with a wildcard command-prefix match that accepts unrelated argv.

## F5. Fleet pin checking is weaker in the criterion than in its binding

**Evidence:** `fleet-replay/brief.md:5` and `design.md:14,34` require checking before the first Wrangler call in each execution root. Done-criterion 1 (:19) only requires failure before a call that changes Cloudflare state. An implementation could perform backup exports or health reads under an unchecked version and still meet that wording.

**Change wanted:** say “before the first operational Wrangler call in that project root, excluding the version probe itself.” Cover read-only fleet paths as well as deploy, and retain the separate restored-worktree check. This states the locked behavior without prescribing a test file or count.
