# Worker brief 2: cross-site heading findings + verify judge + repair reference

Worktree: /home/ivan/.akrogon/worktrees/framework/reader-focused-copy-u2

## 1. Goal

Plan decisions D2 (partial) and D4: name repeated heading/framing shapes and drafting-narration headings as `cross_site_copy_review` findings in the shared rule file and the verify judge step, restate the canonical reader-focus bullets in `verify.md` step 2, and point repair-paragraphs at the reader-focus rule. Done-criteria 2 and 3.

## 2. Numbered acceptance criteria

1. `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md` under `## Rule` gains these two bullets verbatim (appended after the existing four):

   - `- A heading or framing shape repeated across sites is a cross_site_copy_review finding, including the same heading text or a heading sequence or opening-framing pattern that recurs.`
   - `- Headings that narrate the page's drafting inputs, missing sources or drafting constraints are cross_site_copy_review findings on every site that carries them.`

   And under `## Exempt matches` (after the existing bullets):

   - `- A unique, reader-useful heading about a ranking or review method or the site's sources.`

   The existing `A markdown heading or section-root display title (conventional interface labels).` exemption line stays byte-identical.

2. `.claude/skills/write-satellite-content/subroutines/phases/verify.md` step 2 (the flat bullet list under "Read `00-network/copy-evidence.json` and `subroutines/shared/cross-site-copy-rule.md`. The rule and its exemptions:") gains, verbatim:
   - the two canonical reader-focus bullets, exactly:
     - `- Body copy talks to the reader about the topic; it never narrates the writer's drafting inputs, missing sources or drafting constraints. Source attribution, a ranking or review method the reader needs, and the about page's research coverage stay allowed.`
     - `- A point the facts do not back is left out rather than explained.`
     These sit after the `topic_bindings`/`claim_bindings` rule bullet and before the `supplied_facts` exemption bullet, so the rule block and the exemption block keep their grouping.
   - the two heading-finding bullets from criterion 1, appended after the last exemption bullet (`A sentence is never exempt only because it names a topic term or provider.`).
   - the exemption bullet `- A unique, reader-useful heading about a ranking or review method or the site's sources.` appended after them (it is one flat list; keep bullet order: rule bullets, exemption bullets, then the new finding bullets, then the new exemption bullet).
   - the closing paragraph of step 2 gains a clause so judgment covers the new findings: extend `the judgment is for what the floor missed — repeated framing across sites and token synonyms of another site's copy.` to also name `repeated heading or framing shapes and headings narrating drafting inputs, missing sources or drafting constraints`. Keep `A judgment finding is a `cross_site_copy_review`.` verbatim.

3. `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md` gains one sentence after its opening paragraph (before `## Item resolutions`): `Rewritten passages obey the reader-focus rule in `kit/quickref.md` "Writing brief": body copy talks to the reader about the topic, never the page's drafting inputs, missing sources or drafting constraints.` Also extend the `cross_site_sentence_repeat`/`cross_site_copy_review` item line so a `cross_site_copy_review` finding about a heading is resolved by rewriting the heading in reader-facing terms, not just "the colliding passage(s)".

The planned tests `reader-focused-copy.test.ts` and `cross-site-copy-rule.test.ts` are committed and are A's proof; a worker writes and edits no test — a planned test red or wrong once your edits are correct returns a mismatch, never a test fix.

## 3. Read-first

- `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md` (whole file, ~30 lines)
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` step 2 bullet list (~lines 40-60)
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md` lines 20-30
- `.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts` (the second describe block and the repair test)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (three files, all yours):

- `subroutines/shared/cross-site-copy-rule.md` — append 2 rule bullets + 1 exemption bullet.
- `subroutines/phases/verify.md` — insert 2 canonical bullets + append 3 bullets + extend the judgment paragraph.
- `subroutines/targeted/repair-paragraphs.md` — add reference sentence + extend the copy-codes item line.

No code or interfaces. A sibling unit edits `kit/quickref.md` in the same wave; a third edits the two page-kind files. Existing tests that pin these files: `cross-site-copy-rule.test.ts` asserts every `- ` bullet under `## Rule` and `## Exempt` in the rule file appears verbatim in `verify.md` — that is why the verify bullets must be byte-identical.

## 5. Do-not, reasons and exceptions

- Do not edit `scripts/verify-network.ts` or `collectCopyEvidence`: the design excludes script changes; heading evidence already exists.
- Do not reorder or reword existing bullets anywhere in these files: `cross-site-copy-rule.test.ts` matches verbatim and page-kind tests read fixed strings.
- Do not restate the reader-focus rule anywhere except `verify.md` step 2 (the design's restating consumer): `repair-paragraphs.md` gets only the reference sentence, never the canonical bullets.
- Do not edit tests: return a mismatch with evidence instead.

Reasons and exceptions restated: scope/interface changes and test edits return a mismatch with evidence to A; only a revised brief authorizes either.

## 6. Ordered steps

1. Read the three target files and the test file sections named above.
2. Edit `cross-site-copy-rule.md`: append the two `## Rule` bullets and one `## Exempt` bullet.
3. Edit `verify.md` step 2: insert the two canonical bullets at the rule/exemption boundary, append the three new bullets at the end of the list, extend the judgment paragraph.
4. Edit `repair-paragraphs.md`: reference sentence after the intro paragraph, plus extend the `cross_site_sentence_repeat`/`cross_site_copy_review` item line to name heading findings resolved by reader-facing rewrites.
5. Run the section-7 command; confirm every new line prints and no existing bullet changed (`git diff`).
6. Commit all three files in one commit `fix(reader-focused-copy): heading findings in cross-site rule and verify judge` and return the commit id.

Advisory size: 3 files, under 12 turns.

## 7. Commands

```bash
grep -n "cross_site_copy_review finding\|drafting inputs, missing sources or drafting constraints\|reader-useful heading\|Body copy talks to the reader\|reader-focus" .claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md .claude/skills/write-satellite-content/subroutines/phases/verify.md .claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md && git --no-pager diff --stat
```

Expected: every new bullet prints; the diff touches only the three named files with additive changes plus the two sentence extensions. Keep output through `akrogon run-check --name u2-findings -- <cmd>` and cite the `check u2-findings: <exit> <path>` line.

## 8. Done-when, evidence and report

All named bullets land verbatim, existing bullets are untouched, the judgment paragraph and repair line extensions land, one commit containing exactly the three files is returned, and the commit id plus pasted command results are reported.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
