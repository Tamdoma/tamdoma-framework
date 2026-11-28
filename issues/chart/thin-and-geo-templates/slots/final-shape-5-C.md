# Final-shape check 5, slot C

Main checked: bc8ea67550.

## Resolved

- Correction 5 bullets 1, 2, 3, 5, 6, 7, 8: resolved.
- B D1, D2, D3, D4, D5, D6: resolved. D6 checked by script: the `## Taken` copy in both designs is byte-identical to `forks/framing-plus-items.md`.
- C N1, N2, N4, N5, N6: resolved. N6 checked: the replay-suites command now names seven existing test files, and the `checkConsumerTrust` command runs read-only with exit 0.

## Not resolved

- Correction 5 bullet 4 and C N3, one caller short: the drafts count "the three website blueprints", but `.claude/workspaces/website/blueprints/` holds a fourth, `technical-seo-fix.md`. Its `apply-approved-fixes` phase runs `dev-build-astro` route `apply-change`, and `targeted/apply-change.md` ends through `build-entry.ts`, which rederives every page. That blueprint binds no `page_plan_path`, so a technical-seo-fix run on a site whose compositions bind the projection fails the write-mode no-plan refusal. The composition brief is also internally split: What says "the website blueprints under `.claude/workspaces/website/blueprints/`" and criterion 3 says "each website blueprint", while Correction 5 and the design's Owned say three. Smallest fix: name `technical-seo-fix.md` in Correction 5, the brief's What and the design's Owned, binding `page_plan_path` to its `apply-approved-fixes` phase (four blueprints, not three), or record it as a named exclusion with the reason a targeted apply-change build may halt on projection pages.

That blueprint is the only open item.
