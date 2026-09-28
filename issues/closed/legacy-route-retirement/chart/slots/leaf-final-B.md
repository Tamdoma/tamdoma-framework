# Remaining defect

## F1 · The shutdown repair still assumes a link-plan contract that v2 does not produce

`repair-shutdown-deploy.brief.md` criterion 2 requires `link_bearing_urls`. The real v2 producer emits `schema_version: '0.1.0'`, `client_url` and `pages[].client_link`, with no `link_bearing_urls` or `client_payload_signature` (`.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts:72–96`). Its schema is the live `write-network-link-plan/link-plan.schema.json` (`:118`).

Shutdown currently accepts only version 0.2.0 (`.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts:263`, `:688–690`). Its existing fixture supplies that synthetic shape and a literal `CLIENT-LINK-SIGNATURE` (`test/fixtures/teardown-fixture/sites/site-a/04-content/link-plan.json:2–7`). Changing the fixture ledger to 0.4.0 does not prove shutdown of a renderer network. It can still halt before deployment or fail to identify real rendered links.

Replace criterion 2 with:

> Link removal works on a copy of the site's last deployed artifact tree at `07-build/dist`. First compare its tree hash with `_deployed_dist_tree_hash` in the real deploy receipt. Resolve the client-link targets and affected routes from the site's actual supported link-plan format, sitemap and deployed HTML. Support the current 0.1.0 page-based plan produced by `arch-plan-satellite-network` without requiring synthetic payload markers or new producer fields. Retain the frozen-network plan reader needed for 0.3.0 shutdown. Remove the client hyperlinks from every affected deployed route while preserving their visible text and every unrelated byte. Halt on unsupported plans or unresolved targets. Upload the result and record the link-removal fields and new deployed tree hash without discarding the deploy receipt's hosting and account metadata. Do not rewrite source or content folders.

Add to criterion 5:

> The 0.4.0 fixture uses a link plan conforming to the current producer schema and HTML rendered from matching sitemap and content artifacts. It must not substitute the existing 0.2.0 signature-only mock plan. Include body and footer client links across multiple routes. Prove that stage 1 removes those links, browser verification inspects the resolved affected URLs, and abort restores the exact pre-removal bytes. Test an unsupported link-plan version as a named halt.

Add to the design's interface paragraph:

> The shutdown-side adapter owns link-plan version handling, target and route resolution, and verification. Its normalized link-removal contract serves deployment and live verification. Current v2 producers remain unchanged. The checked-in fixture must prove compatibility with their real output, not only a ledger version tag.
