# Design: cadence-apply

## Binding decisions, verbatim

### Chart destination (satellite-update-loop)
"An operator can turn an approved maintenance suggestion for a live satellite site into a new or refreshed page, rebuild that site with its pinned renderer version, pass the final-byte audit and the operator gate, and redeploy, without touching the other sites or hand-editing the ledger."

### Chart decision (satellite-update-loop, fork update-loop)
- Q40 A (operator 2026-09-26 "40a"): re-run satellite-network-v2 on the live network. The run derives the affected sites from ideas applied this cycle and only those are planned, written, built, reviewed and deployed. Peers are read-only comparison inputs. Handed-off sites are excluded before plan. Legacy 0.3.0 networks stay on their old path.
- Q41 A (operator "41a"): `--apply` applies every valid idea automatically, keyed by suggestion-run identity plus idea ID and bound to the source page hash. A dilutor idea resolves its source pages from current content and the judgment worker picks one pool replacement, or the idea is rejected. The operator reviews the finished pages at the gate.
- Q42 A (operator "42a"): every cycle passes `/admin-satellite-approve`, bound to that build's hashes. A changed candidate voids the approval.
- Q43 A (operator "43a"): every released renderer version ships frozen in the framework with its whole output-producing closure (templates, parser, token and image generators, assets). Rebuilds select by recorded version. Per-version fixture expectations are retained, and a test proves current-code changes leave an old pin's bytes unchanged. No checkout.
- Q44 A (operator "44a"): one scripted discard command restores the site's artifacts to the last deployed revision, reconciles only that site's ledger entry and voids candidate gate evidence. A failure after possible activation is left pending reconciliation, and retry checks the real deployment first.

### Accepted rebuttal points (slots/update-loop-merged.md "Rebuttal disposition")
- D1: the run derives an affected-site set from the ideas applied in this cycle. Handed-off sites are excluded before plan.
- D3: application is keyed by suggestion-run identity plus idea ID, bound to the source page hash, verified before the first edit. Applied and published evidence stay separate.

### Chart off-route
"Suggestion generation: write-satellite-publish-cadence stays. Only its page source, new-article page kind, cross-site title dedup and `--apply` record change (L1)."

### Operator constraints
- 2026-09-23: "Simplicity, clarity, elegance, not just bashing through every bug. Systemic fixes that make the framework work more elegant, cheaper, faster and overall with less bugs."
- 2026-09-25: "The machinery has to stay the way it is for the entire framework, so optimize around that. We're not moving over to api pricing."
- 2026-09-25 Q6: "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"
- 2026-09-26 Q37: "37a - but this has to be automated, dont ask the operator to do anything".

### Excluded here
- The update cycle record and `affectedSites`: plan-script. This leaf only writes a cycle through it.
- Page edits, dilutor resolution and choice: content-batch. Discard: update-discard.
- Suggestion drafting, caps, pools, bans and sibling rules are unchanged (SKILL.md:65-71).
- `admin-satellite-republish` is unchanged.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. No auth, no secret and no user-visible web flow. The cadence reads local files and writes the ledger through the atomic primitive. Tests run the real engine as a subprocess on the cadence fixture and judge exit codes and file bytes. Negative cases are criterion 8.

## Leaf architecture
Evidence at HEAD e12399723. E = `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts`.

**Owned:**
- E, `data/drip-suggestions.schema.json`, `data/cadence-defaults.json` and its sources note, `kit/quickref.md`, `SKILL.md`, `scripts/regenerate-fixture.ts`, `scripts/verify-shape.ts` and `test/`.
- `.claude/skills/admin-satellite-publish-cadence/SKILL.md` steps 3-5 (:31-35) and its receipt.
- The inventory references in `.claude/hooks/tests/validate-handoff-schema.test.ts`, `.claude/hooks/tests/test-satellite-network-paths.ts` and `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts`.

**Page source.** It replaces `PageInventory` (E:77-91) and the read at E:625-628:

```ts
// in E
type Page = { readonly page_id: string; readonly slug: string; readonly title: string; readonly url: string; readonly topic_tags: readonly string[]; readonly body_sha256: string };
const sitePages = (siteRoot: string, domainName: string): readonly Page[];
// 03-ia/sitemap.json pages whose slug is in 04-content/weave-manifest.json pages, in sitemap order;
// body_sha256 = pageBodySha256(04-content/pages/<slug>.md), imported from content-weaver-contract.ts (content-batch)
```

`pages.length >= 2` stays (E:473).

**Title dedup.** The engine reads every site's sitemap before drafting. It drops a `new_article` draft whose folded title is taken, then trims to the cap as today. `suggestions_emitted_per_class` counts after the drop. A new `titles_dropped_duplicate` count joins the log entry.

**Apply record.** For a 0.4.0 ledger (`_schema_version`), `--apply` changes the engine's order:
1. Before drafting, an open site in the last cycle exits `UPDATE_CYCLE_OPEN` naming its `cycle_id`. Nothing is drafted or written.
2. The site loop (E:604-638) builds every bundle in memory. The bundle write at E:635-637 moves out of the loop.
3. Every refusal in brief criterion 5 runs read-only. `run_id` is generated once here and passed to the bundles, the log entry (E:654) and the cycle.
4. One `updateNetworkLedger` call replaces the direct write at E:685-694. Its mutate calls `openUpdateCycle`, which re-checks the open cycle inside the lock, then applies the existing `drip_state` patch. `suggestions_sha256` is the sha256 of the exact bytes step 5 writes.
5. The bundles are written, then the log line (E:684) is appended with `cycle_id`.
The cycle record holds every idea in full (plan-script), so it, not the bundle, is the input to the run. A crash after step 4 leaves the previous bundle and no log line for that run, and the rerun reports the open cycle in step 1. `--dry-run` stops after step 3 and prints as today (E:679-682).

Idea mapping to `UpdateIdea` (plan-script "Update cycle record"):

| Bundle class | UpdateIdea kind | Source hash |
|---|---|---|
| new_articles | new_article (title, page_kind, rationale) | none |
| refresh_without_rewrite | refresh (slug = page_id, angle, rationale) | page body_sha256 |
| internal_links | internal_link (slug = source_page_id, target_slug = target_page_id, anchor_text_options) | source body_sha256 |
| outbound_authority_links | outbound_authority (slug = source_page_id, target_url, anchor_text_options) | source body_sha256 |
| dilutor_refreshes | dilutor_refresh (replace_url, candidate_urls) | none, resolved at prep (content-batch) |

Every mapped idea is valid by the post-suggest checks the engine already runs (SKILL.md:71). Q41's "every valid idea" is every emitted idea.

**Blueprint re-entry.** The admin skill is `context: fork` with tools Read, Write and Bash, and a forked skill cannot call Skill (.claude/workflow/skill-shape-contract.md:63-69). So:
- Step 3 (:33) becomes: run `bun E --network-root <root> --apply` through Bash. The handoff lane is not used.
- Steps 4 and 5 stay. The skill returns the receipt in brief criterion 7 as its final output. `status` is `opened` for a new cycle, `open_exists` when the engine exited `UPDATE_CYCLE_OPEN`, and `none` when no site got an idea or the ledger is 0.3.0.
- The parent session enters v2. Today `handoff-resolver.ts` resolves phase inputs from the blueprint phase only (.claude/hooks/infrastructure/handoff-resolver.ts:729) and no network binding exists. phase-advance adds `--bind`, and blueprint-route makes every v2 phase read `network_id` from the binding. The parent runs `enter-blueprint.ts satellite-network-v2 --bind network_id=<id>` from the seo workspace.
- The parent skips entry when state.md already holds `satellite-network-v2` with the same binding and a `phase_entered_at` later than the cycle's `opened_at`. That run is already working the cycle, and entry would reset it.
- A crash between receipt and entry reruns the admin skill, which returns `open_exists` with no draft, and the parent enters once.
- The admin skill already requires a live or handed-off site (:32). A 0.3.0 network never enters v2.

**Exclusions:**
- No operator selection of ideas (Q41).
- No change to caps, pools, drafting, the canned-output path (E:427-440) or the `verified: false` candidate field.
- No page inventory writer.

**Dependencies:** blocked by blueprint-route. It needs the `satellite-network-v2` manifest and its binding (blueprint-route), and deploy snapshots for the baseline check. plan-script (`update-cycle.ts`, `deployed-snapshot.ts`, `updateNetworkLedger`), content-batch (`pageBodySha256`) and phase-advance (`enter-blueprint.ts --bind`) come in through it.
