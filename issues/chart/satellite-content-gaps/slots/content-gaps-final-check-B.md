# Final-shape check: content-gaps, slot B (round: A's picks 1a 2a 3a)

Read: content-gaps-final-shape.md and the source cited below at HEAD 8db219ee4b. Paths are relative to `.claude/skills/`.

## [C1] holds

`projectDirectionPages` is at `write-satellite-content/scripts/prepare-briefs.ts:611-619` and both required-fact callers go through it: the gate via `plannedDirectionPages` (`prepare-briefs.ts:604,608`) and prepare-briefs itself (`prepare-briefs.ts:911`). Removing pages only loosens the check, since a noun is reported when any page's allowlist lacks it (`write-satellite-content/scripts/page-brief.ts:85-90`).

Note for the plan: the function seeds its map from `sitemap.pages` (`prepare-briefs.ts:612-614`). The existing `dilutor_choice` test at `:616` covers only the resolution loop, so the kind set must filter the seed too.

## [C2] holds, with one false file claim

Defect: "written once beside the pool where its authoring rules live" names no existing place. The pool's only authoring rules today are `BANNED_PATTERNS` in a test (`arch-define-entity/test/select-identity.test.ts:80-86`). The one prose description of the pool is `arch-define-entity/SKILL.md:75`. The leaf must name the file.

The rest holds. `BANNED_PATTERNS` constrains the rewrites: `writer`, `team`, `editors`, `patient` and any digit are refused (`select-identity.test.ts:82-85`), so a text cannot say "the writer". `select-identity.test.ts:75` is a fixture literal, since its `site_reason` at `:73` already differs from the pool's ed-03 text, so updating it breaks nothing.

## [C3] holds

Entries are pushed in manifest order (`_shared/libraries/network-text/index.ts:727,818`), and a read-only page is never a carrier (`index.ts:1125-1133`).

## [C4] one defect, one behavior note

Defect: the "A markdown heading or" clause is not stale. `pageMarks` adds the page's own headings to the exempt norms for body sentences (`index.ts:566-568`, called at `index.ts:837`). The clause in `write-satellite-content/subroutines/shared/cross-site-copy-rule.md:18` states that live exemption: a body sentence equal to a heading of its page is exempt. Dropping the clause leaves the checker exempting something the rule file no longer states, against the standing design's single rule definition. The clause needs wording that says it covers a sentence matching the page's heading, or the code exemption goes with it.

Note: adding `bareNameNorms` at `index.ts:854` changes the cross-site floor and the render gate too, because both read the same entries. "repeatGroups and gate.ts are unchanged" is true of the code and not of the behavior: a `## <Provider>` heading on two sites stops emitting `cross_site_heading_repeat`. That matches the rule file's bare-name line, so it is consistent. The leaf checks the bare-name tests near `write-satellite-content/test/verify-network.test.ts:2618` for a pinned heading case.

## [C5] holds

Writers read the rule file (`write-satellite-content/kit/quickref.md:44`).

## [C6] holds

## Split holds

No file is shared across the three leaves as written. brief-direction-kinds edits `page-brief.ts`, `prepare-briefs.ts`, `editorial-direction.ts`, `check-editorial-direction.ts`, `prep.md`, two page-kind files, `kit/quickref.md:34` and the contact baselines under `write-satellite-content/test/fixtures/page-brief-baseline/`. identity-text-truth edits only `arch-define-entity`. within-site-repeats edits `network-text/index.ts`, `verify-network.ts`, `finding-records.ts`, `repair-paragraphs.md`, `cross-site-copy-rule.md` and `verify.md`.
