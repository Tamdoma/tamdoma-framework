# Brief 6 — U6: instruction docs state the window contract

## 1. Goal

Land plan decision D11 for leaf `ranked-window-assignment`: the writer, repair and link-check instruction surfaces carry the brief-window contract so agents write and repair what the gates check. Owned paths:

- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md`
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-links.md`
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md`
- `.claude/skills/test-audit-satellite-network/SKILL.md` (rank rule bullet)

The committed test `.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` describe "ranked window instruction agreement" must pass unchanged.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` is fully green.
2. `page-kind-topn_list.md` contains `ranked_window`, `excludes the client`, and `methodology`; still satisfies the "windowed rule" describe (`contiguous run of \`ranking.order\``, `starting at any rank`, `start`; no RETIRED spellings).
3. `repair-links.md` contains `ranked_list_window_mismatch`, `ranked_window`, `methodology`; still names every `ranked_list_*` finding.
4. `check-link-payload.md` contains `excludes` and `footer` (excluded-window prose acceptance stated) and names the `link-rank-windows.json` input — you own ALL of this file's window changes; the sibling U5 unit edits only the script.
5. No test-file edits.

## 3. Read-first list

- `.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` — the pinned strings.
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md` — the writer instructions (window section, link body position, heading guidance).
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-links.md` — the repair table.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md` — rank mode paragraph, expected inputs list, check 8, the `link-rank-windows.json` bullet (~lines 67, 115, 252, 290).
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

`page-kind-topn_list.md` — in the existing ranked-list instruction block (it already describes the contiguous window of `ranking.order`):

- State that the brief carries `ranked_window` `{start, length}` and the writer prints exactly that window: items `start..start+length-1` (clamped at the order's end), numbered with true ranks.
- Client-link position: when the brief window's printed range excludes the client's rank, the client link goes in the methodology paragraph (body prose outside the list and footer), never forced into a listed item; when the range includes the client's rank, the link sits inside the client's ranked item. Must contain the strings `excludes the client` and `methodology` — natural wording like "when the printed window excludes the client, place the client link in the methodology paragraph" satisfies both.
- Keep the existing windowed-rule strings intact.

`repair-links.md` — in the ranked finding block:

- Name `ranked_list_window_mismatch`: reprint the page's assigned `ranked_window` (the artifact brief records it) — correct items, `start` number, item count.
- Restate that `ranked_window` on the brief is the source of truth for the printed run; non-topn repairs unaffected.
- Keep all existing `ranked_list_*` names; include `methodology` in the excluded-window client-link sentence (the repair-side wording for the prose link location).
- Keep the writer-repair-limits note unchanged.

`check-link-payload.md` — you own every window-related edit:

- Rank-mode / check-8 wording must contain `excludes` and `footer`: e.g. "when the printed run excludes the client's rank, the client link may sit in body prose outside the list and footer; footer or in-list anchors fail."
- Expected-inputs list (~line 67) and the artifact bullet (~line 290): name `link-rank-windows.json` (0.1.0), `windows` array `{site_id, slug, window {start,length}, planned, fixed}` — the content stage's assignment record; audit agents read it to see the expected window per page.
- Do NOT remove the `providers`/`start` strings the earlier describe pins.
- `.claude/skills/test-audit-satellite-network/SKILL.md` rank bullet (~line 144): extend to say the anchor may sit in body prose outside the list and footer when the printed window excludes the client's rank — one sentence, same bullet. SKILL.md joins your owned paths.

## 5. Do-not, reasons and exceptions

- Do not edit test files: locked.
- Do not remove or reword lines other describes pin verbatim (`WRITER_RULE_BULLETS`, windowed-rule strings, `ranked_list_*` names).
- Do not restate the cross-site copy rule in these files.
- Match each file's existing dash/bullet style; no new headings unless the file's structure needs one.
- Restating: scope and interface changes need a revised brief from A; a locked test that cannot pass returns as a mismatch.

## 6. Ordered steps

1. Read the pinned strings and the three files. (~4 files, ~15 turns)
2. Edit the three docs.
3. Run §7; iterate.
4. Commit the three files.

## 7. Commands

```
bun test ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts
```

Keep output only through `akrogon run-check --name u6 -- <cmd>` and cite the printed `check u6: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when §7 is green, only the four doc paths changed, and the commit has no test-file changes.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
