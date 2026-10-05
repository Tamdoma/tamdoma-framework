# Review A: ia-contradictions

Base `e612d10ee`, reviewed head `e2a87e2e7` (15 commits, all inside `.claude/skills/arch-create-ia/`).

## What I verified myself

- Read the full diff (51 +/-, 18 files). Each of the 15 row commits matches its spec in `implementation/row-decisions.md`; per-commit mapping is 1:1 and no commit mixes rows.
- C6's replacement band table verbatim-matches the chosen source `subroutines/mapping/product-catalog.md:24-28`; the 2,000+ faceted note survives outside the table.
- Post-diff greps in the skill: zero hits for `2,000 – 4,000`, `duplicate content penalty`, `Step 1 of arch-create-ia`, `Signal page sequence`, `(rel="prev" to page`, `📄 About` / `📄 Contact` paired with CUSTOM TYPE, FUNCTIONAL shipping/returns rows, `national or ecommerce scope` in content-hub use-when.
- Template About rows: TYPE column now CUSTOM in all five templates; pageType cells untouched (L2's locked exclusion — correct).
- Nav orderings (contracts.md:79-89, process-*, addon) consistent after C8 fix.
- Diff scope: `git diff --name-only` ⊆ `.claude/skills/arch-create-ia/`; SKILL.md `description:` and contracts `pageType Values` block untouched.
- Checks at head (same commit, no changes since): `hooks:parity` 17/17, `contracts:verify` ok, `hooks:selftest` 2196 pass/0 fail, `skills:scan` compliant=92 failures=0 — all exit 0, identical to base.
- Dated Google quotes for S1/S2 are recorded verbatim in `row-decisions.md` §AC 4 before the fix commits — criterion 4 satisfied.
- No `AREA.md` in the diff; documented behavior = the skill's own text, which is the fixed surface itself.

## Findings

### Nits

- **N1 — `process-national.md:103` residual.** The B2C CUSTOM page list still reads `…, About, Contact/Sign Up`. C8's row named the nav ordering (`contracts.md:88`, `process-national.md:121`); :103 is a page-name list, not the nav line, so the row spec did not cover it and it was left. Consequence today: a reader sees "Contact/Sign Up" as a page name while the nav now says "Sign Up/Get Started" — mildly confusing, not contradictory (a Contact page can exist unnav'ed). Promote to Fix if judged an occurrence of C8's losing side; the repair is a one-word edit in a new `k4-policy: C8` follow-up commit.
- **N2 — pre-existing SKILL.md cell defects, not rows.** The scan flagged `SKILL.md:207` (`mapping/commerce-pages` inputs cell contains duplicated `has_accounts = true, has_wishlist = true` text) and `SKILL.md:215` (a stray URL inside the url-design inputs cell). Both pre-date the leaf and are visible in diff context lines at SKILL.md:207. They are defects, not contradictions, so the scan correctly did not row them — but "found is fixed" could arguably cover them. Deferred: they were recorded in the report; promoting requires a seed (seed-issue) since classification rules exclude non-contradiction defects.

## Verdict

`nits` — all four done-criteria carry evidence in `implementation/report.md` + appendices; no Fix found.
