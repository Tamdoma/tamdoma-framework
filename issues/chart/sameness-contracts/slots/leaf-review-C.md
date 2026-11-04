# Leaf review C — sameness-contracts (disagreements only, 2026-11-02)

## writer-part-lists

1. **Done-criterion 4 owns a dead path.** It edits `write-satellite-content/subroutines/phases/per-site.md` step 3, but that file does not exist — `subroutines/phases/` holds only `finalize.md`, `prep.md`, `verify.md` (`ls`, 2026-11-02). `write-satellite-batch/SKILL.md` cites the same nonexistent path for the per-site rule, so either the instruction lives elsewhere or the batch lane carries a stale pointer; decide now which file receives the "no host spot" wording or drop criterion 4's second clause. As written the criterion cannot be met.

2. **Missed consumer: the anatomy schema.** `.claude/workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json` `$defs.page_kind_anatomy` requires `required_sections` (minItems 1), `optional_sections` and `body_link_host` (`read`, 2026-11-02). The design's consumer list covers the test fixture `page-kind-anatomies.example.json` but not this contract; if anatomy artifacts lose the fields the schema must change in the same leaf, and if they keep them the leaf's scope line ("no `required_sections`") needs the carve-out stated.

3. **Wrong fact behind an Open item.** The design asks "where `noHostKinds` comes from" and assumes it "must still match the kinds whose template says they never host a body link". `noHostKinds` is an input field of `buildDryRunReport` (`content-weaver-contract.ts:276`), and no non-test caller exists repo-wide (`grep -rn 'noHostKinds' .claude/` hits only the declaration and `test/batch-admission.test.ts`'s `legacy-dry-run` handoff, 2026-11-02). It is not populated by reading templates; the dry-run input is constructed at the legacy handoff boundary. The Open item resolves to "verify the legacy dry-run path still compiles its no-host list from whatever source it uses today" — or to dead code, not to a template-derived list.

4. **Criterion 1's duty enumeration should name the citation contract.** The kept duties list omits the per-kind citation rules (`page-kind-topn_list.md` "Citation rule, literal"; claim_bindings/`dossier_ref` enforcement in `content-weaver-contract.ts` `assertClaimBindings`). The enumeration reads exhaustive; a restated template that drops the citation rule would still satisfy the criterion as written.

## footer-link-block

5. **The Open item about placement resolves by deleting it.** The design asks whether `checkPackageRender`/`validateSitePackage` can see `client_link_placement`. It does not need to: applying the own-block rule unconditionally to any `{{{client_link}}}` token in `chrome.html` is simpler and also removes labeled slots on rank/home-placement sites, where the token would render as a designer-labeled empty string — the same defect shape as #527. Deciding "unconditional" now removes the Open item and the placement-threading work.

## ranking-label

No disagreements.

## earned-rank

6. **The audit's client identity is a contract decision, not an Open item.** Criterion 4 requires `evaluateClientLinkPlan` to report `position_mismatch` when the link sits in the wrong item. Today the function receives only `{plan, sitemap, htmlByRoute}` (`link-payload-core.ts`) — no dossier, no client name. The design's own Open paragraph notes the fallback: the top-N sitemap page's `providers` gives rank order (`generate-sitemap.ts:675` writes `providers: providerOrder`), but matching "the client's item" needs the client *name*; `network-plan.ts` anchor text is `partial_match`-rephrasable by the writer (`effectiveClientAnchor`/`client_anchor_text` in `content-weaver-contract.ts`), so it is not the identity. How the audit learns the client name — new input, or the client name recorded into the sitemap/link-plan by whichever leaf owns them — changes signatures across three consumers and must be decided at contract time, not left to the plan.
