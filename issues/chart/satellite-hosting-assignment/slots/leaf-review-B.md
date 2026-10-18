# Slot B: leaf review, frozen-assignment

Draft references are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/sha/frozen-assignment/frozen-assignment/`.

## F1. Validate the completed assignment before replacing the config

`brief.md:4` explicitly writes the updated config and then validates it. That ordering conflicts with the no-write refusal in `brief.md:5,16`: a rejected final mapping must not already have replaced the input. Current init validates its input before any write (`.claude/skills/arch-plan-satellite-network/scripts/init.ts:89-100`), and the shared schema validator throws on invalid configuration (`.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:263-269`). Atomic rename prevents a partial file, not publication of an invalid candidate.

**Exact fix:** Preserve input validation and binding/root checks. On the fresh path, construct the complete assignment in memory, validate its schema, label resolution, site coverage and distinct account IDs, then atomically publish that candidate and hash the same validated value. Make every criterion-3 rejection assert byte-identical input config and absence of new ledger/seeds. Change the prose to put final validation before publication, not after it.

## F2. Preserving explicit assignments is not covered by the positive proof

`brief.md:4` promises to fill only missing labels in site/pool order, but does not explicitly reserve all existing overrides before that walk. Criteria 1–3 never exercise a valid partial assignment. For sites `[site-1, site-2]`, pool `[A, B]`, and an explicit `site-2 -> A`, choosing A for the first unassigned site would either overwrite the operator's choice or reject a configuration that has the valid solution `site-1 -> B`. The downstream picker gives the explicit override precedence, so this matters at the real consumer boundary (`.claude/skills/dev-cf-pages-deploy/subroutines/prep/pick-hosting-account/index.ts:31-49`). Overrides also contain domain settings already consumed by init, as demonstrated by `.claude/skills/arch-plan-satellite-network/test/init.test.ts:220-231`.

**Exact fix:** State that init resolves and validates every explicit site assignment first, reserves those account IDs, then fills missing labels in the stated order. Merge the label into existing override objects without replacing their other fields. Extend criterion 1 with the later-site override example and a preserved domain override, then run criterion 2 against that emitted config. This uses the existing temporary-root fixture and real resolvers.

## F3. The agreed legacy-collision report has no implementation or criterion

The Taken decision requires legacy collisions to be reported without halting (`issues/chart/satellite-hosting-assignment/forks/hosting-assignment.md:22`, copied at `design.md:12`). But `brief.md:7` says the existing-ledger path is unchanged, and criterion 4 tests only unchanged resolution. That path currently checks the hash and update state, then returns without a collision diagnostic (`.claude/skills/arch-plan-satellite-network/scripts/init.ts:102-118`). Leaving it unchanged cannot produce the agreed report.

**Exact fix:** Define the compatibility promise as unchanged config, ledger, picker behavior and existing halt conditions, with an added non-blocking diagnostic naming colliding sites and account IDs. Emit it separately from the CLI's ledger-path stdout (`init.ts:189`). Extend criterion 4 to verify the diagnostic, unchanged config/ledger bytes and unchanged account resolution. Keep the legacy round-robin test passing.
