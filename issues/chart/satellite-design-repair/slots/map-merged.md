# Merged map — satellite-design-repair

Sources: map-A.md, map-B.md, map-C.md. Main 01b06a57e2.

## State on main
- #950 reproduces (A,C ran it; B by read): SKILL.md `## Phase lane` step 4 omits `--network`; record-design-step.ts exits 2 without `--network` or `DESIGN_LOG_PATH`; no framework file sets the env var, only two tests (A,B,C). Step 4 also lacks `bun` and the script path (B,C). Workflow-script runs pass `--network` and work; only the documented command fails (B).
- #951 reproduces by read (A,B,C): design-prep.ts D6 blocks when `repairs_used >= DESIGN_REPAIR_ALLOWANCE` (1); `repairs_used` drains only on create/redesign; republish.ts writes only the ledger. Second reader of the same rule: verify-rendered-review.ts `mergeVarietyFindings` `holdsAllowance` (A,B,C).

## Fork F950 — what record-design-step takes
- O1 network from the handoff's `inputs.network_id`; drop `--network` and `DESIGN_LOG_PATH` (A,B agree on dropping both). C keeps both with precedence `--network` → `DESIGN_LOG_PATH` → handoff.
- O2 handoff only: script derives network, site (`work.items[0].unit_id`), revision (existing caller rule: package manifest revision, else handoff id tail, else null) and step (route `network-plan` → plan, skill write-satellite-content → display-copy, `inputs.repair` present → repair, else design) (A). B derives network, site, revision and keeps `--step` (B: "design versus repair lives in the spec" — A: live-replay already reads `inputs.repair` from the handoff). C rejects deriving site/revision: breaks synthetic-handoff tests and callers.
- O3 doc fix only: rejected (A,B,C; signpost 5a).
- Removes: the site/revision derivation copied in `record-homepage-chain.ts` `recordStep` and `run-satellite-live-replay.ts` `recordDesignStep` (A,B).
- Pitfalls: handoff lacking a needed field → typed exit naming the field (A,B,C). Tests need a log root without the env var: check `networkArtifactRoot`/`resolveInRepo` honors the test root (A,B). `design-prep --root` artifact roots (A,C): C proposes `inputs.network_root` when present.
- Differ: how much to derive (A all four, B three, C one) and whether to keep the env var and flag (C keeps).

## Fork F951 — where the repair allowance drains
- O1 per walk (A,B,C): a spend counts only in the update cycle it was made in. One shared predicate in `_shared/libraries` used by design-prep D6 and verify-rendered-review `holdsAllowance` (A,B,C). Stamp: manifest field `repair_cycle_id` (null = first walk / no open cycle) carried spec → worker → manifest like `repairs_used` (A,C); B prefers no new field if possible and notes the worker writes the counter (P6/S1).
  C's rule: holds when `repairs_used < ALLOWANCE` or `repair_cycle_id ?? null !== openCycleSite(ledger, site)?.cycle_id ?? null`. Legacy manifests without the field get one repair in their first update cycle, no migration. No ledger (`--root`) → null → today's behavior.
- O2 republish resets the counter: rejected, wrong owner, misses other cycle openers (A,B,C).
- O3 operator exemption / operator repair route: rejected, no trusted operator marker and does not cover automated post-launch findings (A,B,C).
- O4 raise the allowance: rejected (A,C).
- O5 reset on acceptance (B): rejected by B, lets repair/accept/repair repeat inside one walk.
- Pitfalls: `sitePackageHash`/`sitePackageHashSync` hash the manifest with `acceptance`/`repairs_used` nulled; a new field must not change existing hashes (C, A). Manifest shape consumers: `site-design.ts` `SITE_PACKAGE_MANIFEST`, `check-design-instructions.ts` `REPAIR_KEYS`, `record-homepage-chain.ts` `repairs_used === 1` (B). Existing test pinning "blocked whatever the revision" stays true inside one walk (A). Prior-walk blocked rows: rows hold the gate only through the round's envelope; check a prior-walk row does not re-enter it (A,B). Discard restores the manifest from the snapshot (C).
- Open: does a content-only update cycle give the reviewer a fresh repair? Under O1 yes, one per walk (A).

## Split
Two independent leaves, same destination, no order (A,B,C).
