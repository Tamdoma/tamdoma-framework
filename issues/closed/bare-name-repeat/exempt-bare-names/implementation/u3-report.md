# U3 report — rule doc line for bare business names

## Summary

One verbatim bullet added to the `## Exempt matches` section of `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md`, placed after the last existing exemption bullet. The bullet text was extracted byte-exact from brief-3.md with a script, not retyped, so the em dashes and wording match the locked text exactly. The acceptance test passes (12 pass, 0 fail) and the commit diff is exactly one added line in one file.

Commit ID: `b976f52d14ad28dc45469716d4e08e44d82516d0` (`docs(copy-rule): exempt a text unit that is only a recorded business name`)

## Section 8 fills

Changed files and reasons: `.claude/skills/write-satellite-content/subroutines/shared/cross-site-copy-rule.md` — added the verbatim bullet `- A text unit (table cell, sentence or bullet lead-in) that is only a recorded business name — the client name or a dossier provider name — is never a repeat on any page kind.` inside `## Exempt matches`, implementing plan decision D5. No other file changed, no other line touched.

Tests run: `akrogon run-check --name u3-rule-doc -- bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` — 12 pass, 0 fail, exit 0. Citation: `check u3-rule-doc: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/bare-name-repeat/exempt-bare-names/implementation/check-u3-rule-doc-1795628707002-608046.log`

Known limitations: none known.

Unverified criteria: none. Criterion 1 verified by byte comparison of the inserted line against the brief extraction; criterion 2 verified by the green check run above; criterion 3 verified by `git show --stat HEAD` (1 file changed, 1 insertion) and a clean working tree after commit.
