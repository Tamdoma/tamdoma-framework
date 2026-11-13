# Unit 2 brief: producer route text, final-URL form

## 1. Goal

Producer instruction and example text writes routes and hrefs in the form the project's URL policy serves — slash-free for the kit default `never`+`file` — and the IA route contract names `<project_root>/.build-published.json` as where an existing project's policy is read. Plan decisions D11, D13.

## 2. Numbered acceptance criteria

1. No internal-route example in the owned scope shows a trailing-slash form for the kit default (`"/x/"` where `x` is a route, `route: "/[path]/"`, `| /url/ |`, `/services/plumbing/`); the root route stays `/`.
2. The IA contract files state the rule text: the route is written in the form the project's URL policy serves (the `fileUrl` form — slash-free for the kit default `never`+`file`), read from `<project_root>/.build-published.json` when the project has one; the policy value is not hard-fixed in generic contracts as the only allowed form.
3. Every changed line is listed in your report with file and one-line reason; the search command and its post-change output are pasted.

## 3. Read-first list

Owned scope (all in the leaf worktree):

- `.claude/skills/arch-create-ia/` — `kit/contracts.md` (Site Tree Format row `| /url/ |` ~line 118, slug example ~line 96, nav examples ~lines 106-127), `subroutines/structure/url-design.md` (every slashed example and the URL-pattern table), `subroutines/output/site-tree-diagram.md` (example tree rows), `kit/process-*.md` (tree-format mentions), `kit/quickref.md`, `kit/architecture-template-*.md`, `libraries/*.md`, `SKILL.md` (line ~215 example `/locations/summit-nj/`).
- `.claude/skills/write-content/` — `kit/contracts.md` line ~295 `route: "/[path]/"`, `kit/templates.md` lines ~256, ~281, `kit/quickref.md`, `subroutines/prep/extract-unit-specs.md` (lines ~346, 397-399, 456, 499, 574, 605, 644, 655, 751), `subroutines/`, `libraries/`.
- `.claude/skills/design-create-compositions/` — `SKILL.md` (~311-335), `kit/contracts.md` (~16, ~281-319), `subroutines/build/page-composition.md` (~179), `subroutines/`, `kit/quickref.md`.
- `.claude/skills/design-create-components/` — `libraries/canonical-sections/service-area-grid.md` (~line 80), other md.
- `.claude/skills/test-audit-technical-seo/` — `kit/planning-meta-mapping-template.md` (~38-41), `kit/schema-recommendations-template.md` (~356, 391, 412), `subroutines/planning/schema-recommendation.md` (~409), `subroutines/planning/ecommerce-schema-recommendation.md` (~257), `subroutines/planning/national-schema-recommendation.md` (~240), `libraries/schema-structured-data-guide.md` (~165, 181), `libraries/site-architecture-guide.md`, `kit/orchestration.md`, `kit/quickref.md`, `docs/`.
- `.claude/skills/dev-build-emdash/` — `kit/quickref.md`, `subroutines/`, `SKILL.md`, `libraries/` (markdown only; `verification-gates.json` is NOT yours).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Markdown edits only. Replacement form: drop the trailing slash on internal routes/hrefs (`"/services/plumbing/"` → `"/services/plumbing"`, `route: "/[path]/"` → `route: "/[path]"`, `| /url/ |` → `| /url |`). Where a line's whole point is the form (slug rules, URL-format sections, nav-spec examples), state the policy rule once near the first example instead of annotating every line — one sentence: routes are written in the form the project's URL policy serves, slash-free for the kit default, read from `.build-published.json` on existing projects.

In `arch-create-ia` at least one contract surface (`kit/contracts.md` site-tree section or `subroutines/structure/url-design.md`) names `<project_root>/.build-published.json` as where an existing project's URL policy is read. In `write-content/kit/contracts.md` the `route:` line keeps `Required` and drops the trailing-slash instruction in favor of the policy form.

Do not touch: `fixtures/`, `recordings/`, `test/`, script files (`.js`, `.ts`), `/.spec/` paths, `/_emdash/...` API paths, filesystem paths (`kit/`, `subroutines/`, `deliverables/` — those are paths, not routes), `international-seo-guide.md` (already slash-free), absolute URLs (`[site-url]/about/` → `[site-url]/about` is in scope since it is an internal route example).

Worktree: `/home/ivan/.akrogon/worktrees/framework/website-final-hrefs-u2`, detached at leaf HEAD.

## 5. Do-not, reasons and exceptions

- Do not edit `verify-href-gate.js`, its fixtures, `post-build-gate.md`, `verification-gates.json`, or anything under `dev-build-astro/` or `issues/` — other units own them.
- Do not rewrite prose unrelated to route/href examples; smallest diff per line.
- Do not fix the policy to one form in generic text — the wording must say the project's own policy decides (C F5).
- A file whose slashed text is a real consumer contract you cannot judge (e.g. an output consumers parse byte-for-byte) is a mismatch returned to A with evidence, not edited.
- Restated: out-of-scope files and unjudgeable contract lines come back as mismatches with evidence; the exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Run the search below; judge each hit: internal-route example → rewrite; not-a-route (file path, API path, URL of an external site) → leave.
3. Apply edits file by file.
4. Re-run the search; paste the surviving hits with one-line justification each (why each is not a slashed route for the kit default).
5. Commit.

Advisory size: ~15-25 changed files, under 60 turns.

## 7. Commands

Search (run in worktree, keep via run-check):

```
akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/website-final-links/website-final-hrefs --name u2-route-search -- grep -rEn '/[a-zA-Z0-9_\[\]-]+/"' .claude/skills/arch-create-ia .claude/skills/write-content .claude/skills/design-create-compositions .claude/skills/design-create-components .claude/skills/dev-build-emdash .claude/skills/test-audit-technical-seo --include='*.md'
```

No test runner applies to doc text; the search output is the evidence.

## 8. Done-when, evidence and report

Search shows zero unjustified slashed internal-route examples in scope; the `.build-published.json` naming is present in `arch-create-ia`; every changed line listed with file and reason; commit ID reported.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
