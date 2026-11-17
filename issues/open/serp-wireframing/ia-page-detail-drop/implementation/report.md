# Implementation report: ia-page-detail-drop

Slot A, implement, serial-solo (every plan wave holds one unit). Base `34a89738c79a788c63351e4ebf89d56f108f6a27`. Refresh at pass start: `git fetch origin`, `origin/main` = base, no move.

## Run grant count lines

Grant: readiness.yaml `grants[0]`, operation "recorded capture case", bound at most 10 cases (n11.md quotes the operator's yes; limits-x2), nested at most 40 skill invocations per case, stop_line: named fixtures only, leaf done-criteria only. Prior use by this leaf: 0 (plan.md "Count lines (plan.synthesis): none launched"; no earlier implementation artifact).

- Launch 1 (U2, criteria 1, 1a, 1b, 5): `capture-ia.ts --case buffalo` on 3a4cc94cb3, grants[0], bound 10 cases, count so far 0 -> 1, unit: recorded capture case. Outcome: exit 0 (`check rec-buffalo: 0 implementation/check-rec-buffalo-1794894359194-2657471.log`), session 1ebcde44-72ac-4b3b-b516-89c2e607d08f, $2.16, wall 4.9 min (05:40:58Z-05:45:59Z). Rejected: `ia.md` holds a `## Page Counts` table (TYPE | Count), a page summary under a new name (R1). Cause: `kit/contracts.md:201` "Do NOT appear in page counts" and a Step 4 line that did not name count tables. Recording discarded, not committed.
- Launch 2 (U2, criteria 1, 1a, 1b, 5, R1 repair): `capture-ia.ts --case buffalo` on f65c89c8a9, grants[0], bound 10 cases, count so far 1 -> 2, unit: recorded capture case. Outcome: exit 0 (`check rec-buffalo-2: 0 implementation/check-rec-buffalo-2-1794894655396-2669508.log`), session 9fa8f605-045a-4e12-a552-3bd41b8c293f, $1.82, wall 4.1 min (05:46:50Z-05:50:55Z). Sections: Legend, Page Hierarchy, Handoff Notes. Committed 553c940c6f.
- Launch 3 (U2, criteria 1, 1a, 5): `capture-ia.ts --case national` on 553c940c6f, grants[0], bound 10 cases, count so far 2 -> 3, unit: recorded capture case. Outcome: exit 0 (`check rec-national: 0 implementation/check-rec-national-1794894865709-2676382.log`), session 5693e599-74b4-4e9b-bed5-e41165d0c909, $1.40, wall 3.1 min (05:51:17Z-05:54:25Z). Sections: Legend, Page Hierarchy, Solution Map, Industry Map (cross-link tables from `mapping/solution-hierarchy`, no summary, details or sections), Handoff Notes. Committed 8cfa6e0d68.
- Launch 4 (U2, criteria 1, 1a, 5): `capture-ia.ts --case ecommerce` on 8cfa6e0d68, grants[0], bound 10 cases, count so far 3 -> 4, unit: recorded capture case. Outcome: exit 0 (`check rec-ecommerce: 0 implementation/check-rec-ecommerce-1794895105651-2681961.log`), session 293c33ec-b980-43da-ad6c-403f09803f7d, $1.44, wall 3.5 min (05:54:53Z-05:58:25Z). Sections: Legend, Page Hierarchy, Catalog Taxonomy, Content-Commerce Map, Handoff Notes. Committed 09dd160f71.
- Launch 5 (U2, criterion 3): `capture-ia.ts --audit accept` on 09dd160f71 (stages committed `ia/buffalo/run/` from 553c940c6f), grants[0], bound 10 cases, count so far 4 -> 5, unit: recorded capture case. Outcome: exit 0 (`check rec-audit-accept: 0 implementation/check-rec-audit-accept-1794895179341-2687471.log`), session 329e9cb8-8981-4438-8ae1-088b7471f628, $0.47, wall 0.9 min (05:58:42Z-05:59:39Z), verdict pass, audited `ia/buffalo/run/`, nothing staged without. Committed a625dd18d0.
- Launch 6 (U2, criterion 4): `capture-ia.ts --keyword-intent` on a625dd18d0, grants[0], bound 10 cases, count so far 5 -> 6, unit: recorded capture case. Outcome: exit 0 (`check rec-keyword-intent: 0 implementation/check-rec-keyword-intent-1794895427609-2691708.log`), session c2053916-ade7-4d97-a65c-de779c565ecb, $1.41, wall 3.9 min (05:59:55Z-06:03:47Z). Committed cefa93f95d.

Total: 6 of 10 cases used, $8.70 model cost. No warning needed (under the bound). Every launch ran from a clean committed worktree; each driver printed its absence check (case dir and evidence root removed, 0 trust entries).

## Base and head

Base `34a89738c79a788c63351e4ebf89d56f108f6a27`. Committed head `1959422c7bb9d99f2c0b31e808d2f5cb4f53ae80`. Refresh at pass start and before the end proofs: `git fetch origin`, `origin/main` = base both times, no branch move.

## Commits

- `be584fc6a1` criterion tests (plan.synthesis).
- `3a4cc94cb3` U1: five scope templates drop `## Page Summary` and `## Page Details`; SKILL.md Step 4 names what the IA document holds; `ia-plan.ts` `ROLE_TYPES` and `kit/contracts.md` role table drop `trust_credentials_page` and `footer_support_hub`; `hubProblems` keeps only tree-route hubs (D1-D3).
- `f65c89c8a9` U1 repair (R1): `kit/contracts.md` drops "Do NOT appear in page counts"; Step 4 limits the IA document to the template's sections and names no page count table. Cause: launch 1 wrote `## Page Counts`.
- `553c940c6f` Buffalo, `8cfa6e0d68` national, `09dd160f71` e-commerce, `a625dd18d0` audit accept, `cefa93f95d` keyword-intent re-recordings (D8), each file with a `Test-Change:` trailer naming the capture command, launch and session.
- `1959422c7b` `stages.json` stage 4 provenance clause (D9).
- `ca2bd08a5d` empty trailer-only commit citing 8 replaced capture files that rename detection left out of the case commits' trailer lists (the first `check.review` move refused without them). Same tree as 1959422c7b, so the proofs and verify above stand.

No change to `test-audit-deliverable/libraries/rules/architecture.md` (D6), the marks code (D4) or the libraries (D2).

## Criteria and proof (all on head 1959422c7b)

1. `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts --test-name-pattern '\[ipd-c1\]'`: 1 pass. `check final-ipd-c1: 0 implementation/check-final-ipd-c1-1794895471176-2704663.log`. Recorded `ia.md` headings: Buffalo Legend, Page Hierarchy, Handoff Notes; national adds Solution Map and Industry Map (cross-link tables from `mapping/solution-hierarchy`); e-commerce adds Catalog Taxonomy and Content-Commerce Map.
1a. `... '\[ipd-c1a\]'`: 1 pass. `check final-ipd-c1a: 0 implementation/check-final-ipd-c1a-1794895471345-2704813.log`.
1b. `... '\[ipd-c1b\]'`: 1 pass. `check final-ipd-c1b: 0 implementation/check-final-ipd-c1b-1794895471591-2704897.log`.
2. `... '\[ipd-c2\]'`: 1 pass. `check final-ipd-c2: 0 implementation/check-final-ipd-c2-1794895471808-2705006.log`. Also `[ia-c7]` green after U1: `check u1-c2-c7: 0 implementation/check-u1-c2-c7-1794894027361-2655595.log` (on 3a4cc94cb3's tree before commit).
3. `... '\[ipd-c3\]'`: 1 pass. `check final-ipd-c3: 0 implementation/check-final-ipd-c3-1794895471966-2705114.log`. Audit verdict pass, audited `ia/buffalo/run/`, recorded 05:59:38Z after Buffalo 05:50:54Z.
4. `bun test --isolate ./.claude/hooks/tests/keyword-intent.test.ts`: 16 pass, 2 skip, 0 fail (base: 15 pass, 2 skip; the 2 skips are unchanged). `check final-c4: 0 implementation/check-final-c4-1794895482710-2709857.log`.
5. `... --test-name-pattern 'stage 4'`: 25 pass. `check final-c5-stage4: 0 implementation/check-final-c5-stage4-1794895473640-2705194.log`.

Also: whole `ia-spine.test.ts` 82 pass (`check final-ia-spine: 0 implementation/check-final-ia-spine-1794895482567-2705991.log`); `hooks:typecheck` and `skills:typecheck` green (`check final-typecheck: 0 implementation/check-final-typecheck-1794895490358-2709928.log`).

`akrogon verify` on 1959422c7b: `verify cheap: 0 implementation/check-cheap-1794895515391-2710382.log`, `verify leaf 1959422c7bb9d99f2c0b31e808d2f5cb4f53ae80: green`. Wall 21 s (06:04:55Z-06:05:16Z).

## Wall times (minutes-sized commands)

Launch 1 4.9 min, launch 2 4.1 min, launch 3 3.1 min, launch 4 3.5 min, launch 5 0.9 min, launch 6 3.9 min. Test runs: seconds.

## Docs

Updated: the five scope templates and SKILL.md Step 4, `kit/contracts.md` (role table, page counts line), `stages.json` provenance. No other doc affected (plan D6, D7).

## Limitations

- R1 happened once (launch 1, `## Page Counts`). `[ipd-c1]`'s patterns do not match a renamed count table; the catch was a manual heading check. The repaired instruction held on the five later runs. No test was added (implement writes no test).
- R2: `ia/titles`, `audit/refuse` and `fixtures/url-rule-*` stay as recorded under the earlier skill text (plan R2). They still replay green inside the 82.
- R3: `arch-create-wireframe` has no IA Sections input until wireframe-skill-revamp (design window).
- No unverified criterion.
