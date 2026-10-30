# Sub-brief 3 — U3: remove page-level Source: citation from three page kinds

## 1. Goal

Implement plan decision D8 of `plan.md` (leaf `archetype-copy-rules`): in `subroutines/targeted/page-kind-provider_review.md`, `page-kind-comparison.md` and `page-kind-topn_list.md`, stop offering the page-level `Source:` citation line in both shapes; keep the inline profile-link and inline plain-host forms. In `page-kind-topn_list.md` additionally fix the rank-item rule (K2) and add the no-numbers-in-rank-items rule (K8).

## 2. Acceptance criteria

1. None of the three files offers a page-level `Source:` line in either shape: no `Source: [Name](url), YYYY-MM-DD`, no `Source: host, YYYY-MM-DD`, no `Source: <anything>, <ISO date>` pattern. The two citation bullets read: a provider number is cited by linking the supporting words in its sentence to the provider's Google profile URL, or — for a website-sourced fact or a provider with no profile — by naming the host in plain text in that sentence. Keep `link the supporting words in that sentence to the profile URL` and `name that host in plain text` as literal phrases (the agreement test pins them).
2. `page-kind-topn_list.md`: "Put profile source lines and dilutor links outside rank-item lines, in intro or blurb prose" becomes inline profile citations and dilutor links in intro or blurb prose — e.g., "Cite providers with inline profile links and dilutor links in intro or blurb prose." The rank-item link ban stays verbatim (`item 1 links only to the planned client URL`, `never contain a link`). The phrase `profile source lines` must not survive anywhere in the file.
3. `page-kind-topn_list.md` instructs (K8): rank-item lines print no provider numbers, dates or named credentials; every such value appears in methodology, intro or blurb prose with its inline citation there.
4. `bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` fully green including `review page-kind citation agreement` describe (currently 3 red) and `topn-inline-citation` stays green: `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts -t 'citing provider numbers inline'`.

## 3. Read-first list

- The three target files (citation-rule bullets ~lines 20–25; topn rank-item rule ~line 30)
- `/home/ivan/.akrogon/worktrees/framework/archetype-copy-rules/.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` — `PAGE_LEVEL_LINE` regex and kept-phrase assertions
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/archetype-templates/archetype-copy-rules/plan.md`
- Leaf design, K2/K8 corrections: `/home/ivan/Work/infra/tamdoma/framework/issues/open/archetype-templates/archetype-copy-rules/design.md`

## 4. Change list and needed interfaces

Owns: the three `page-kind-*.md` files only. No prerequisites; disjoint paths vs U1/U2.

- provider_review.md and comparison.md: edit only the two citation bullets; nothing else changes.
- topn_list.md: edit the same two bullets plus the rank-item rule sentence and add the K8 sentence (place it in the rank-item rule paragraph, keeping existing wording).

## 5. Do-not, reasons and exceptions

- Do NOT edit tests; a red planned test after your correct edit is a mismatch returned to A.
- Do NOT touch `content-weaver-contract.ts` or any script — `assertClaimBindings` keeps the recorded-body route; exception: none.
- Do NOT reword beyond the listed edits — agreement tests pin neighbor bullets in other files; exception: none.
- Do NOT remove the `claim_bindings[]` mention — the binding contract stays; only the page-level line form goes.
- Mismatch rule stands: conflicts return a mismatch with evidence; the exception is a revised brief from A.

## 6. Ordered steps

1. Edit all three files (criteria 1–3). Advisory: 3 files, ~10 turns.
2. Run both section-7 commands; green (criterion 4).

## 7. Commands

```
akrogon run-check --name 'u3-citation-docs' -- bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts
akrogon run-check --name 'u3-topn-assembly' -- bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts -t 'citing provider numbers inline'
```

Dependencies already installed; if a package error appears first run `bun install --frozen-lockfile --backend=copyfile`.

## 8. Done-when, evidence and report

Both files green; commit only the three page-kind files with message `feat(archetype-copy-rules): inline-only provider citations on review page kinds`; return the commit ID, pasted `check` lines and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
