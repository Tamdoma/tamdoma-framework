# Brief: favicon-audit

## What
The satellite network audit checks favicons across every held site of a network. It halts when two held sites share a mark id or favicon bytes, when a held site has no favicon record or no comparison payload, or when a site's record, its redrawn mark and the favicon every page links do not all agree. The checks run before the insufficient-sites skip.

## Why
Taken Q1 1a makes a recoloured copy of the same mark reuse and requires the audit, not the generator alone, to prove distinctness. Consumes favicon-render's `07-build/favicon-assignment.json` record and its exported identity and drawing functions, so this leaf is blocked by favicon-render.

## Done-criteria
1. (A,B,C) The real render runner `bun .claude/skills/dev-render-satellite/test/render-fixture-run.ts <runRoot>` at renderer 1.7.0, driven from `run-render-sites.test.ts`, passes the network comparison, and each per-site comparison payload carries the site's mark id, the linked icon href and the SHA-256 of the linked file. The spine `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` passes on favicon-render's re-recorded 1.7.0 fixture.
2. Two held sites with the same mark id halt `FAVICON_MARK_SHARED` naming both sites and the mark id, even when their colours and PNG bytes differ.
3. Two held sites whose linked favicon files have identical bytes halt `FAVICON_HASH_SHARED` naming both sites and the hash.
4. (A,B,C) A held site with no favicon record halts `FAVICON_RECORD_MISSING` naming the site, including a site whose payload uses an older payload schema. A held site with no payload path or a payload path to a missing file halts `FAVICON_PAYLOAD_MISSING` naming the site, before any payload is read. This includes a network where no held site has a payload.
5. (A,B) The per-site audit of a held site halts `FAVICON_RECORD_MISMATCH`, naming the site, the page where relevant, and the recorded and observed values when any of these holds: a dist page has zero or several icon links or an href other than the record's; the linked file is missing or its bytes differ from a fresh draw of the record's recipe; the record's `mark_id` differs from `markId(shape, accent, letter)`. Negative cases: a linked PNG showing another letter with the record unchanged, a forged mark id with the PNG unchanged, and a change on a non-home page only.
6. (A,B) Changing only `07-build/favicon-assignment.json` after the per-site audit, with dist bytes unchanged, halts the network comparison `STALE_PAYLOAD_DETECTED`.
7. (A,B) An `archived` site is excluded from these checks, including an archived peer with no payload and one whose record remains with its dist removed. Every other ledger state, and a configured site not yet in the ledger, is checked.
8. (A,B) Each network halt above (criteria 2, 3, 4) fires for a two-site network and for a network below `network_comparison_min_sites`. Held site roots match payload paths whether `network_root` is absolute or repo-relative, and a missing `network_root` halts `MISSING_INPUTS`.
9. (A,B) A network whose ledger records the 0.3.0 contract is refused `AUDIT_CONTRACT_REFUSED` in network-comparison mode before any site artifact is read, also when its favicon artifacts are absent or malformed (`.claude/workspaces/seo/satellite-network/runbook.md:91`).
