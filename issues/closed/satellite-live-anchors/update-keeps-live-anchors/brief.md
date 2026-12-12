# Brief: update-keeps-live-anchors

## What

On an update run of a live satellite network (`network-plan.ts` update branch), each body-placed client link takes the words the deployed snapshot's page publishes, matched by the client's host, and the update run removes keys the evidence schema no longer lists from retained pages' evidence files, so finalize does not halt and no page goes back to the plan's older shared words. `anchor-allocation.md` Anchor Words states the new rule.

## Why

#1059: Good Gene's network gave sites 3, 8 and 9 their own live link words before #1018. The kept link plan still held the shared "Longevity Medicine". On the #1048 relink, finalize halted `EVIDENCE_UNSTAMPED` on the retired `client_anchor_text` key, and the documented re-assembly put the shared words back on three live homepages. The client relink is blocked on this. After this lands, Good Gene's working tree is restored with the existing `admin-satellite-discard/scripts/discard-update.ts` and the relink rerun; that is the client repo's step, not this leaf's.

## Done-criteria

1. On a throwaway live network whose deployed snapshot page links the client host with words that differ from the kept plan, and whose config sets a new `client_target_url`, the update run's `link-plan.json` for that page holds the snapshot page's words in `client_link.anchor_text` and `body_link_planning.suggested_anchor`, beside the new URL. The site root starts equal to the snapshot (as after `discard-update.ts`).
2. On the same network, a snapshot page whose client link points at `www.` of a plan that records the bare host is matched and its words carried; a body-placed page whose snapshot page has no client-host link keeps the plan words, a footer site keeps the plan words, and a snapshot page with two client-host links makes the update run refuse with a named code naming the site and page.
3. On the same network, a retained page whose evidence holds `client_anchor_text` (otherwise valid) no longer makes `finalize-network.ts` halt `EVIDENCE_UNSTAMPED`; its page and body hashes are unchanged; `network-plan.ts --preview` and a refused update run leave every evidence file byte-identical.
4. On the same network after the update plan and `finalize-network.ts`, with the page body still linking the old URL, the repair brief `verify-network.ts` writes for that page's links finding carries the snapshot words and the new URL.
