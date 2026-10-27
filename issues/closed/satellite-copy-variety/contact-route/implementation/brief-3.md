# Sub-brief 3 — U3: doc line updates for the contact route change

Worktree: `/home/ivan/.akrogon/worktrees/framework/contact-route-u3`

## 1. Goal

Implement plan decision D8: update every doc line that still describes a contact slug pool or a contact slug draw. Three files, wording-only.

## 2. Numbered acceptance criteria

1. No doc under `.claude/skills/` or `.claude/workspaces/` still describes a `slug-pools/contact` pool or a contact slug draw as a thing that exists.
2. Wording stays consistent with the new behavior: contact pages are always slug `contact`, route `/contact`, title `Contact`; only the `field_profile:layout` pair still draws from a pool.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/arch-plan-satellite-network/SKILL.md` line ~92 — the `previewSiteDraws` list names "contact slug and pair".
- `.claude/skills/arch-discover-providers/SKILL.md` — grep for `contact` pool/write lines.
- `.claude/workspaces/seo/satellite-network/AREA.md` — grep for `contact` lines.

## 4. Change list and needed interfaces

- `.claude/skills/arch-plan-satellite-network/SKILL.md` ~line 92: the draw list becomes "persona cell, contact pair, the sitemap group draw …" (drop "contact slug", keep "contact pair").
- `.claude/skills/arch-discover-providers/SKILL.md`: remove/adjust any line claiming a `slug-pools/contact` pool is built or provisioned.
- `.claude/workspaces/seo/satellite-network/AREA.md`: update any line describing the contact slug pool or contact draw; keep under 40 lines with exactly Commands, Key files, Non-obvious patterns, See also as second-level sections if you touch it.

Run `grep -rn 'contact' .claude/skills/arch-discover-providers/SKILL.md .claude/workspaces/seo/satellite-network/AREA.md` first to find the exact lines.

Do NOT edit `search-pools-citations.md` (unit 2 owns it), code, tests or fixtures.

## 5. Do-not, reasons and exceptions

- Doc-only unit: no code, no tests, no fixtures.
- A doc that describes behavior code still implements is a mismatch — return it, do not rewrite code.
- Restating: a mismatch returns with evidence rather than changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Grep the three files for contact-pool/draw mentions.
2. Edit each found line to the new behavior.
3. Commit on the worktree's detached HEAD.

Advisory size: ≤3 files, under 8 turns.

## 7. Commands

- `grep -rn 'slug-pools/contact\|contact slug' .claude/skills .claude/workspaces` — after your edit, expect zero hits outside files other units own (`search-pools-citations.md`, code comments that units 1–2 update, tests).

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
