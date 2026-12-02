# A doc checklist gated on one changed surface misses a second stale claim in the same file

## Case

file-ownership replaced the `--check` diff-stat output with `write:`/`remove:`/`local-edit:` operation lines (plan D11). The plan's doc checklist scoped SKILL.md to "update only if the stop output wording changes" — it keyed on the exit-2 seed line, which stayed identical. SKILL.md line 17 still claimed `--check` "prints the diff stat", a claim the new output contradicts. All 35 fixtures and the criterion list went green while the stale claim shipped; review A caught it only via the doc-page check, not any done criterion.

## Evidence

`issues/open/update-ownership/file-ownership/review-A.md` F1. `.claude/skills/admin-factory-update/SKILL.md:17` vs `scripts/run-factory-update.ts` --check branch and `test/check-output.fixtures.ts` expected output. Plan step 7: "update only if the stop output wording changes".

## Learning

A plan's "docs affected" gate that names one specific sentence as the trigger silently leaves every other behavioral claim in that page unverified. When any output or flag behavior changes, grep the skill doc for every claim describing that surface (flag names, output formats, exit codes), not just the sentence the plan predicted would change.

2026-12-01: rewritten against /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/skills/check-issue/SKILL.md § check.review "Start from the changed behavior" at release 6305f37da31b9527aed7220ba75420f5d424b98c, approved by Ivan Juras: check-issue already opens the changed behavior's doc page at review; the planning-scope part stays
