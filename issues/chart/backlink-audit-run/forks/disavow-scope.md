# Disavow evidence and scope

## Question
Q1. Expand sourced spam-anchor evidence while keeping two independent detector families, or change the corroboration rule?
Q2. Disavow scope from a maintained public suffix list, an explicit host policy, or an operator-reviewed exact-host allowlist, and who owns a structured protected-domain list?

Q3. Prior-run discovery parses run folder names as ISO-8601 (`disavow-tail-build.md:213-217`), but the merged resolver mints timestamp names with a random suffix (`resolve-run-identity.ts:109-112`). How does cumulative disavow find and order prior runs? (B, from promotion-layout notes)

Q4. Which domain set defines the diff's toxic tail? The fixture uses topicality findings, prose pins `raw/toxic-links-summary.json`, which holds counts and no domain list (`toxicity-tiering.md:92-99`), and the flat prior pack has no raw/. (B, from pull-handoff notes)

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 2a (writer outputs paired with readers on one shared schema, checked before merge), 3a (fakes of pinned outside tools replay recorded real answers; what a recording cannot prove gets a real test at its owning chart), 4a (check what exists outside the route before any real change)


## Findings
- Generic spam-anchor seed list is narrow `kit/spam-signals/generic-anchors.md:15`; Tier 0 cannot add a detector `disavow-tail-build.md:141`; two Ahrefs signals count as one `:178-180` (B). "Disavow always empty" is unsupported; empty can be correct (B).
- Root-domain collapse with a small suffix fallback `disavow-tail-build.md:106`, `:125`, `:195` (A,B); no harmful emitted file reproduced (B).
- Justification manifest stores notes, no protected-domain set `justification-gate.md:45` (B).
- better-than-training: Google Search Console disavow guidance, 2026-10-12: most sites do not need it; domain or subdomain entries supported (B).
- Slots: [A](../slots/disavow-scope-A.md), [B](../slots/disavow-scope-B.md), [merged](../slots/disavow-scope-merged.md), [B rebuttal](../slots/disavow-scope-rebuttal-B.md).
- Robert run (read-only): 59 rows from 32 `.shop` hosts share one 393-character promotional anchor naming the target, 61 of 62 `.shop` rows `is_spam=true`, 0 with both snippets, all Tier 0, 0 rendered lines (A,B).

## Taken
Operator 2026-10-12: "1 - leaning towards A, but do some deep research on the best disawoving practices and then give me the better recommended answer. This is a nuanced answer | 2a | 3a - it needs to find it first then ask if it's not there | 4a | 5a | 6a |"
- Q1 1a, operator 2026-10-12 "1a" after researched restatement: the two-family rule stays. A new anchor-content Tier 3 rule in toxicity-tiering fires when the same normalized anchor of at least 200 characters appears on at least 10 distinct source hosts, even when the anchor names the target. URL-only anchors are excluded, and no word stripping is done before comparison. It renders only with a second family, in practice Ahrefs [15] high or critical. Surge is not a family. Each rendered line carries a reason label (for example automated mass spam, likely ignored by Google). The report states upload advice from `disavow_justification`: upload when the evidence is manual action or bought-link history, otherwise optional. Nothing is uploaded automatically. Proof covers the Robert-shaped mass-spam case and negative cases for syndicated releases, directory descriptions, widgets, URL anchors and a vendor-flagged copy of good content, all run through the production builder. Research, checked 2026-10-12: Google disavow help (most sites never need it, misuse can harm), Mueller 2023-06-22 ("if you weren't buying links, don't disavow") and 2026-03-06 ("totally fine" if conflicted, whole TLD allowed), Ahrefs 2024-08-29 test (disavowing tool-flagged links: -7.1% traffic), Google December 2022 link spam update (SpamBrain neutralizes unnatural links). Asymmetry: a missed unsolicited spam link costs little, a disavowed good link costs traffic.
- Q2 2a: exact source host everywhere (grouping, dedup, rendering). No root collapse and no PSL. Never `domain:pages.dev` from `bad.pages.dev`. justification-gate writes a structured `protected_domains` list in the manifest (host, scope host or host-and-subdomains, reason). The target host is added automatically and the operator confirms the rest at setup. New candidates that hit it are left out with a recorded reason. A prior line covering a protected host stops the cumulative build for operator correction, never a silent delete.
- Q3 3a: no folder-name discovery. Analysis first looks for the prior list in a fixed per-site place. Only when none is found does it ask the operator for the last uploaded list, the last reviewed draft (labelled not submitted), or "none". Exact location settled in the leaf design.
- Q4 4a: toxic tail = target in-window Tier 1-3 exact hosts, written as `flagged_hosts` in the toxicity summary embedded in `findings.json`. The diff keeps four prior reads. Old packs without the field fail explicitly. "No longer flagged" means not seen in this window, never proven clean.
- Q5 5a: a surge alone no longer sets `disavow_justification.status: justified`.
- Q6 6a: TLD review lines become comments that cannot be uploaded, kept out of the normal and cumulative files.
- Handoff Q3 3b, operator 2026-10-12 "3b" (raised by leaf review B F7): the trigger stays fixed data. The analysis agent may mark a host meeting every predicate as legitimate content (press release, directory listing, widget, vendor copy of good content) in a marks file. The builder turns marked hosts into review comments that cannot be uploaded. Unmarked hosts meeting every predicate render labelled lines. Marks are replayed from a recording.
