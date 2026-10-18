# Brief-2: SKILL.md Route init + runbook freeze documentation

## 1. Goal

Document the new init behavior (plan decisions D1-D4) on the two human/agent doc surfaces: `.claude/skills/arch-plan-satellite-network/SKILL.md` Route init paragraph and `.claude/workspaces/seo/satellite-network/runbook.md` Prerequisites section.

## 2. Numbered acceptance criteria

1. `SKILL.md` "Route init" prose states that on a fresh ledger init writes one `cf_hosting_label` per config site into the config (merged into `per_site_overrides[].overrides`, preserving existing fields), each resolving to a distinct `cf_hosting_pool` `account_id`, assigned in config site order before the config is rewritten atomically and hashed; it names the three new halts `INIT_HOSTING_POOL_EXHAUSTED` (pool too small for the site count), `INIT_HOSTING_ACCOUNT_COLLISION` (two sites resolving to one account), `INVALID_HOSTING_LABEL` (override label absent from the pool), and states these halts write nothing; it states an existing ledger keeps its checks unchanged and adds a stderr `INIT_HOSTING_SHARING` diagnostic naming sites that share an `account_id`.
2. `runbook.md` Prerequisites network-config bullet states that on a new network init freezes one distinct Cloudflare account (`cf_hosting_pool` `account_id`) per site via `per_site_overrides[].overrides.cf_hosting_label`, so `cf_hosting_pool` must contain at least as many distinct `account_id`s as `sites`.
3. Style matches the surrounding prose: dense single paragraphs, backticked identifiers, `HALT:`-style codes written bare (e.g. `INIT_HOSTING_POOL_EXHAUSTED`), no new headings, no lists.

## 3. Read-first list

- `.claude/skills/arch-plan-satellite-network/SKILL.md` — Route init paragraph around line 68 (long single line); edit in place, keep the paragraph style.
- `.claude/workspaces/seo/satellite-network/runbook.md` — Prerequisites bullet list at lines ~9-16; add the freeze sentence to the "Network config" bullet (there is no dedicated pool section).
- `.claude/skills/arch-plan-satellite-network/scripts/init.ts` — reference for exact behavior; the sibling worker is editing it concurrently, so describe the specified behavior (criteria above), not the current code.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Files this unit owns: `.claude/skills/arch-plan-satellite-network/SKILL.md`, `.claude/workspaces/seo/satellite-network/runbook.md`. Shared test resource: none. Lands first: none (docs describe locked behavior).

The specified behavior to describe (verbatim from the locked plan):

- Fresh-ledger only: init resolves every explicit `per_site_overrides[].overrides.cf_hosting_label` first, reserves those `account_id`s, then gives each unlabeled site the first pool entry (pool order) with an unreserved `account_id`, in config site order; the label merges into an existing override object without replacing other fields; the candidate is schema-validated, published by temp file + rename, and the hash is taken of the written labeled config.
- Halts (no writes): `INIT_HOSTING_POOL_EXHAUSTED` (fewer distinct pool `account_id`s than sites, or a site left unlabeled), `INIT_HOSTING_ACCOUNT_COLLISION` (two sites resolve to one `account_id`), `INVALID_HOSTING_LABEL` (override names a label absent from the pool).
- Existing ledger: unchanged checks plus a non-blocking stderr `INIT_HOSTING_SHARING` line per `account_id` shared by >=2 sites (by their `cf_hosting_label` or recorded `cf_account_id`).

## 5. Do-not, reasons and exceptions

- Do NOT edit `init.ts` or any script/test — the sibling worker owns them.
- Do NOT create a new runbook section or SKILL.md heading — minimal prose edits only.
- Do NOT document behavior not listed above (no inventory, no balancing, no decommission) — explicitly out of scope.
- Any conflict between this brief and the actual files → return a mismatch with evidence; the exception is a revised brief from A.

Restated: return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing the change.

## 6. Ordered steps

1. Read both doc files and the init script for naming conventions. (criteria 1-3)
2. Extend the Route init paragraph in `SKILL.md` with the freeze + halt + diagnostic sentences. (criterion 1)
3. Extend the runbook Prerequisites network-config bullet with the freeze + minimum-pool sentence. (criterion 2)
4. Re-read both edits for style fit (criterion 3), then commit.

Advisory size: 2 files, under 10 turns.

## 7. Commands

No test commands — doc-only unit. Verify only that the edited lines exist:

```bash
grep -n 'INIT_HOSTING_POOL_EXHAUSTED' .claude/skills/arch-plan-satellite-network/SKILL.md
grep -n 'cf_hosting_label' .claude/workspaces/seo/satellite-network/runbook.md
```

## 8. Done-when, evidence and report

Done when: both docs state the freeze behavior and new halt codes, committed on your detached HEAD (commit message `docs(plan-satellite-network): init freezes one distinct account per site`). Report the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
