# Brief fix2: repair round 2 — upstream legacy-scoped-style fixture to route-keyed audit

## 1. Goal

Fix the merge-initiated failure: upstream `test:legacy-scoped-style` (rebased head `f890961dd`) fails its
`per-site-audit` case because its fixture sitemap predates the leaf's route-keyed audit contract (plan
D9/A5). One-line fixture update, mirroring the leaf's own audit-fixture change.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-anonymize-dom/test/run-legacy-scoped-style.ts` `writeAuditSite` writes the sitemap
   page as `{ slug: "home", url_path: "/", page_kind: "home" }` (today `{ slug: "index", page_kind:
   "home" }` with no `url_path`); no other line changes.
2. `bun run test:legacy-scoped-style` exits 0 with `per-site-audit` passing.
3. `bun run test:satellite-fixture-network` stays green (exit 0, 17/17, all 3 phases PASS).
4. The section 7 changed-test command is green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Leaf plan D9/A5 plus Repair round 2 note:
  `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-foundation/fixture-network/plan.md`.
- Review-A merge pass (exact diagnosis + prescribed fix):
  `.../fixture-network/review-A.md` ("Red check at rebased head" section).
- `run-legacy-scoped-style.ts` lines ~197-225 (`writeAuditSite`).
- Open the grounding index only on a gap in this list.

## 4. Change list and needed interfaces

One file, one hunk: in `writeAuditSite`, the `03-ia/sitemap.json` page becomes
`{ slug: "home", url_path: "/", page_kind: "home" }`. Background (do not re-derive): the fixture
link-plan plans slug `home`; the leaf's `checkLinkPayload` resolves planned slugs to sitemap routes via
`pageRoute()` and halts when a planned slug has no sitemap entry; the old code's `home` -> built `index`
bare-slug resolution is exactly what D9 removes. The dist already contains root `index.html`, which route
`/` resolves to — verify this by reading the dist-writing lines before editing.

## 5. Do-not, reasons and exceptions

- Do not change audit code, the runner, or any other file. Reason: the audit behavior is correct; only
  the upstream fixture predates the contract. Exception: none.
- Do not weaken the test (no skips, no changed assertions beyond the sitemap shape). Reason: the case
  must keep proving what it proved. Exception: none.
- Do not change scope or an interface; return a mismatch with evidence to B instead. Reason: the plan is
  the contract. Exception: a revised brief from B.
- Do not write under `issues/` in the worktree and do not touch `.env` files. Reason: branch stays
  code-only; credentials are out of scope. Exception: none.

Restated reasons: audit behavior is correct, the case keeps proving what it proved, the plan is the
contract, code-only branch, no credentials. Exceptions: a revised brief from B for scope/interface
conflicts; nothing else has an exception.

## 6. Ordered steps

1. Read the dist-writing lines of `run-legacy-scoped-style.ts` to confirm root `index.html` exists for
   route `/` (criterion 1).
2. Apply the one-hunk fixture edit (criterion 1).
3. Run `bun run test:legacy-scoped-style` green (criterion 2).
4. Run the full fixture runner green (criterion 3) and the section 7 changed-test command (criterion 4).

Advisory size: 1 file, under 6 turns.

## 7. Commands

Changed-test (required, from the worktree root):

```sh
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916
bun run hooks:parity && bun run contracts:verify
```

Targeted: `bun run test:legacy-scoped-style` and
`bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`. Do not run the full suite.
Note: `AKROGON_BASE` above is the leaf base; the merge pass used rebase target `275c67105` — report any
base-sensitive difference if one appears.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted command output. Confirm the diff is the single hunk.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
