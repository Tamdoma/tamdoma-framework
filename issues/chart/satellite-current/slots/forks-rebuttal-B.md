# Slot B rebuttal: satellite-current

Reviewed both maps at `edf36f806`. E = `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts`. UC = `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts`.

## R1. Q-paths: choose canonical resolution for v2, but do not claim the consumer's layout history is proven

I withdraw the recommendation to add arbitrary config/ledger flags to the v2 cadence path. V2's authority is the network id: `.claude/workspaces/seo/satellite-network/lib/network-paths.ts:12` and `:16` resolve both files. Init explicitly rejects a different control root (`.claude/skills/arch-plan-satellite-network/scripts/init.ts:40`), and the shared ledger/config readers return to those canonical paths (`.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:238`, `:273`). A cadence-only override could commit an update into a ledger that the next blueprint phase never reads. No supported v2 need for that split was found.

The disagreement is `forks-merged.md:18` treating the #214 layout as proven pre-v2. The intake reports a custom `pbn-network-config.json` layout and flags (`issues/chart/satellite-current/INTAKE.md:82`, `:86`), not its ledger version or adoption history. Exact change: say that noncanonical consumer layouts are outside the canonical v2 contract and require separate adoption evidence. Keep #214's explicit-path request recorded as superseded by this design choice or still off-route, rather than claiming the requested flags were delivered. Canonical v2 resolution fixes the supported production path without adding a second authority.

## R2. Q-inputs: envelope removal is sound only with its remaining consumers replaced in the same change

The three fields have these consumers in E:

| Field | Current reads | Required replacement |
| --- | --- | --- |
| `topic_category` | Authority preflight at E:549. The dilutor field is declared at E:149 but not read by the algorithm. | Remove the obsolete envelope assertion. The proposal's topical judgment supplies the useful decision. No current category-based selection behavior is lost. |
| `authority_rationale` | Authority preflight at E:550 and copying into an outbound suggestion at E:709. | The model producer must supply the per-proposal rationale. The output still requires it in `.claude/skills/write-satellite-publish-cadence/data/drip-suggestions.schema.json:196`. Removing it from both input and output breaks that consumer. |
| `last_curated_at` | Per-entry preflight at E:551, and both pool-level dates copied into the audit log at E:919. No age comparison uses these dates. | Replace the audit fields with actual citation-source and proposal-judgment provenance. Do not fabricate curation timestamps or relabel research `observed_at` as a judgment date. Research's source fields are written at `.claude/skills/arch-discover-providers/scripts/build-pools.ts:577`. |

Removing the files alone leaves preflight failing, the old outbound draft without its rationale, and the audit log without its claimed pool dates. The fixture schema runner also still opens both envelopes (`.claude/skills/write-satellite-publish-cadence/scripts/validate-schemas.ts:47`). Update that contract alongside the runtime readers, rather than preserve dummy approved pools merely for the suite.

Exact change to the leaf split at `forks-merged.md:27`: let cadence-inputs provide canonical paths and sourced candidate access, but assign retirement of the approved envelopes, their preflight rules, E:709, and E:919 to cadence-ideation together with the real proposal producer. Alternatively land those dependent changes together. A prerequisite must not remove the old source before its replacement producer exists. No second pool file is needed in the final design. Keep the existing sourced-URL evidence check represented at the new boundary, rather than removing evidence requirements along with the envelope.

## R3. Q-recency: cycles suffice for committed live proposals, not every currently supported invocation

For committed v2 proposals, yes: no per-site history file is required. UC:35 stores `opened_at`, UC:20 stores `site_id`, and UC:6–9 stores refresh `slug`, internal-link `slug`/`target_slug`, and dilutor `replace_url`. E:491 maps the original page id to the cycle's refresh slug. Derive each site's last-suggested time from the latest matching cycle's `opened_at`. That supplies E:631's refresh cap and E:639's link recency.

Preserve the current **last suggested** meaning (E:153), not an invented last-published meaning. Include committed proposals even if their outcomes later become rejected or their site entry becomes discarded. `effectiveIdeas` is unsuitable for this query because it filters those records out (UC:105). Dry-run and failed commits must not advance recency. Cycles have no per-idea publication timestamp, so a publication-based cooldown would be a different contract.

The unqualified choice at `forks-merged.md:23` misses two cases. E:348 produces full bundles for handed-off sites, but E:881 excludes them from cycles. E:905 also commits no cycle on a wet run without `--apply`. Those suggestions cannot be recovered from cycles that were never written. The existing aggregate ledger `drip_history` stores only site, timestamp, artifact path and notes, not refresh/link identities (`.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json:628`).

Exact change: state that cycle-derived recency covers committed live-site cadence and add an explicit decision for handed-off/noncommitting suggestions before locking the leaf. To preserve their recurrence limits, persist their suggestion identities and time in one ledger-owned record, without opening an executable update cycle for handed-off sites. A separate per-site file is not required. If these modes are instead excluded from cooldown guarantees, state that behavior change explicitly. Also enforce recency when validating the real proposal: today's E:631 and E:639 only shape deterministic drafts, while canned suggestions bypass them through E:602.

No other disagreement with the merged direction. Only this rebuttal was written. No model or outside call was run.
