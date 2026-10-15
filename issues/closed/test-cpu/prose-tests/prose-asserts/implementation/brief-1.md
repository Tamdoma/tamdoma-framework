# Brief 1 — prose-asserts unit A: integrations + skills test lanes

## 1. Goal

Delete wording-only (P-class) assertions that read committed markdown in your owned test/verify files, keeping every F (frontmatter), L (literal runtime token), H (parsed heading/table shape) assertion. Executes plan decisions D1, D2, D4, D6, D12. Leaf: prose-asserts. Your worktree: `/home/ivan/.akrogon/worktrees/framework/prose-asserts-u1`.

## 2. Acceptance criteria

- AC1: Every P site listed in `implementation/prose-inventory-outside-hooks.md` for your owned files is deleted. No F/L/H site changes behavior.
- AC2: If a deleted sentence asserts an embedded kept token (path, output filename, enum, halt code), that token is re-asserted at the smallest expression (e.g. `includes('findings.json')`); the sentence is not re-asserted.
- AC3: `integrations/tests/lens.test.ts` loses the whole 'keeps the README CSP table in parity with the module' test; the CSP-evaluation describe below it stays untouched.
- AC4: `dev-cf-pages-deploy/test/deploy-core.test.ts` :348 and the wording half of :359 are gone; if `deploying`/`domain_ready` tokens survive in prose only, the assert is rewritten to the two tokens alone.
- AC5: `write-satellite-publish-cadence/scripts/verify-shape.ts` loses the `validationChecks` phrase loop (:85-86) and the 40-80 word `description:` count (:83-84). The script still checks file existence and subroutine enumeration.
- AC6: DC1 experiment, per committed md file your deleted asserts read: reword one prose sentence (never frontmatter, never a heading/table the test parses, never a literal token), run the file's test command green, revert with `git restore`. Record each file + sentence + result in your report. Applies to: the technical-seo-audit blueprint md and test-audit-technical-seo SKILL/subroutine mds your P sites covered; `integrations/lens/README.md`; `test-rendered-satellite-batch/SKILL.md`; `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`; `write-satellite-content/SKILL.md` + `page-kind-*.md` files your sites read; `write-satellite-publish-cadence/SKILL.md`; `dev-cf-pages-deploy` SKILL.md/quickref.md only if a deleted site actually read them (check inventory — :348/:359 read SKILL.md); the backlink subroutine mds whose wording pins you deleted (whole-skill-setup.md, backlinks, discovery, spam, competitor-benchmark families per inventory :778-825). Never committed; revert before commit.
- AC7: Your report lists, per file, each kept committed-md assert and the code that reads it (copy from inventory where correct, correct where the inventory is wrong with evidence).

## 3. Read-first

- `implementation/prose-inventory-outside-hooks.md` sections 1,2,3,4,8,10,15 (your files; leaf folder, absolute path below).
- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- The test files themselves; assert style is `expect(x).toContain(...)`.

## 4. Change list and interfaces

Owned paths (edit nothing else):
- `integrations/tests/seo-spider-subroutines.test.ts` — delete P sites :94-97, :104-118, :127-131, :149-150, :214, :220-223, :244-246 wording, :255-260 wording, :286-288, :294-296 wording. Keep :49-88, :125-126, :137-147, :168-212, :228-235, :272-281, :304-320.
- `integrations/tests/lens.test.ts` — delete the CSP-parity test (~:95-115).
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — delete :3089, the :3552 '11 or more' fragment pin, :3577-3585 rubric pins. Keep :3544-3552's F/L parts (model/effort/parent/units/reads pins).
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` — delete :136-139 voice sentence, :151 'Do not emit' wording. Keep :143-148, :152-153, :50-56.
- `.claude/skills/write-satellite-publish-cadence/scripts/verify-shape.ts` — delete :83-86 (word count + validationChecks pins). Script is unlaned; no test command runs it.
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` — delete :348, wording half of :359 (AC4).
- `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py` — delete P wording pins inside :778-799 and :815-825 per inventory; keep token literals.
- `.claude/skills/test-verify/test/spec-contracts.test.ts` — NOT yours (unit B).
- Untouched: `.claude/workspaces/seo/data-led-pr-campaign/tests/*.mjs` (generated output, out of scope); `satellite-ledger-instructions.test.ts`; all inventory keep-sites.

## 5. Do-not

- Do not touch files outside the owned list. Reason: sibling units own them. Exception: none — return a mismatch.
- Do not write or edit any test for proof, add cases, or fix an expectation that turns out wrong. Reason: tests are locked; this unit only deletes planned P asserts. Exception: none — a planned deletion that reveals a red expectation is a mismatch return.
- Do not weaken an F/L/H assert while deleting a P neighbor. Reason: the keep-set is the leaf's remaining coverage. Exception: none.
- Do not commit DC1 markdown rewords. Reason: they are throwaway probes. Exception: none.
- Do not delete a whole `test(...)` block if it retains a kept assertion; delete only the P `expect` lines inside. Exception: a test block left with zero assertions after P deletion is deleted whole — record it.
- Do not commit leaf-folder artifacts or anything under `issues/`. Commit only owned code paths.

Reasons restated: siblings own other paths; tests are locked except the planned deletions; keep-set is the coverage; probes never commit; empty test blocks die with their asserts.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Per owned file: re-read inventory sites, verify each against live code (inventory may drift a few lines), delete P sites per D1/D2, note inventory misclassifications.
3. Run the file's targeted command (section 7); iterate until green.
4. DC1 experiments per AC6; revert each before the next or all together after all runs.
5. `git status` clean of md edits; commit owned code paths only, one commit, message `test(prose-asserts): delete wording-only assertions in <areas>` with one `Test-Change: <path> prose-asserts brief: wording-only assertion deletion` trailer per test/test-dir file changed (seo-spider, lens, run-fixtures, content-weaver-contract, deploy-core test files are all matched; verify-*.ts/.py scripts under `scripts/` are not, but `test/` segment ones are — apply the rule to each changed file individually).

Advisory: ~7 files, under 45 turns.

## 7. Commands

- `bun test ./integrations/tests/seo-spider-subroutines.test.ts ./integrations/tests/lens.test.ts`
- `bun test ./.claude/skills/test-audit-satellite-network/test/` (run after the fixture script edits land; if the suite needs the fixture script first, run `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` once to confirm it executes)
- `bun test --isolate ./.claude/skills/write-satellite-content/test/`
- `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`
- `python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`
- DC1 probe: same command that reads the md file.

## 8. Done-when, evidence, report

All ACs met; every command above green with pasted output; DC1 evidence per file; kept-assert list per file. Commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
