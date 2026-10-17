# Worker brief 3 — href-gate gate entries and docs (unit U3, wave 1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/href-gate-u3` (detached at leaf HEAD `b77a5ea8f`).
Leaf plan (authoritative): `/home/ivan/Work/infra/tamdoma/framework/issues/open/internal-link-check/href-gate/plan.md` — decisions D7, D8, D9, D10 bind this unit.

## 1. Goal

Install the `href-gate` check in both verification-gate files everywhere `nav-closure` runs, with defect-and-variations descriptions per check-retirement 1.3, and update the three docs that name nav-closure's dead-link part so they name the new check.

## 2. Acceptance criteria

1. `dev-build-astro/verification-gates.json`: a `href-gate` gate exists with `routes` `["default","build-verify","page-assembly-finalize"]`, `blocking: true`, `script` `scripts/verify-href-gate.js`, `args` `["${project_path}", "--dist-root", "${dist_root}"]`, `timeout_ms` 15000, and a description stating the prevented defect and accepted variations.
2. `dev-build-emdash/verification-gates.json`: a `href-gate` gate exists with `phases` `["development"]`, `blocking: true`, `script` `../dev-build-astro/scripts/verify-href-gate.js`, same args and timeout, same description adapted to crawl wording (the nav-closure entry's wording pattern shows how this file speaks about crawls).
3. Both `nav-closure` descriptions drop the dead-link claim (astro: remove "and every internal navigation href resolves to a built route" + "a navigation link to a page the build never produced, which sends visitors to a 404"; emdash: the matching crawl-worded clauses).
4. `.claude/docs/validation.md`: the `nav-closure` table row drops the dead-link clause; the findings paragraph drops `NAV_CLOSURE_DANGLING_TARGET` and adds a `href-gate` description naming `HREF_TARGET_MISSING` and `HREF_TARGET_UNPROVEN` (and `href-gate` named in the table/check list wherever nav-closure appears).
5. `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`: the nav-closure bullet and the paragraph at line ~296 drop the dangling-href clause; `href-gate` is added to the co-equal built-output gate list (line ~295) with its own bullet stating defect and accepted variations.
6. `.claude/docs/canonical-data-sources.md` line ~33: drop the "every internal navigation href points at a built route" clause; keep the closure/intent wording.
7. `NAV_CLOSURE_DANGLING_TARGET` appears nowhere in those five files afterward.
8. Description contract (check-retirement 1.3): each `href-gate` description names the concrete defect it prevents (a link to a page the build never produced sends visitors to a 404 — #201) and the variations it accepts (relative and same-site absolute links, base and trailing-slash forms, file targets such as PDFs, redirects whose final target exists; `prerender = false`-only matches and integration-injected routes like `/_emdash/api/media/file/` are reported not-proven and never fail on their own).

## 3. Read-first list

- `.claude/skills/dev-build-astro/verification-gates.json` — `nav-closure` entry to copy the shape from; `default-404` entry shows the description style.
- `.claude/skills/dev-build-emdash/verification-gates.json` — its `nav-closure` entry (crawl wording).
- `.claude/docs/validation.md` lines ~44 and ~59.
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` lines ~116, ~295-296.
- `.claude/docs/canonical-data-sources.md` line ~33.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Five files, all in `.claude/`: the two `verification-gates.json`, `docs/validation.md`, `docs/canonical-data-sources.md`, `skills/dev-build-astro/subroutines/phases/post-build-gate.md`. Finding names are fixed by the committed script: `HREF_TARGET_MISSING:<page>:<href>:<detail>`, `HREF_TARGET_UNPROVEN:<pattern>:<count>:<examples>`. Gate id is `href-gate`; script path relative to `dev-build-astro` root. Place the `href-gate` entry immediately after `nav-closure` in both gate arrays.

## 5. Do-not

- Do not touch any script, fixture, `package.json`, or `verify-nav-closure.js` — other units own them.
- Do not remove nav-closure's orphan-page or intent-manifest description clauses — they stay.
- Do not edit the three blueprint files (`ecommerce-website.md`, `local-business-website.md`, `national-brand-website.md`) — plan D9: they reference the nav-closure script path which stays valid.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Read the six files listed in section 3.
2. Edit `dev-build-astro/verification-gates.json`: add the `href-gate` entry after `nav-closure`, update the `nav-closure` description.
3. Edit `dev-build-emdash/verification-gates.json`: same, crawl-worded.
4. Edit `validation.md`, `canonical-data-sources.md`, `post-build-gate.md`.
5. Run the checks in section 7.
6. Commit all five files: `feat(href-gate): install gate entries and update nav-closure docs`.

## 7. Commands

- `akrogon run-check --name 'href-gate-gate-equality' -- bun -e '<the equality probe from plan.md criterion 6, comparing routes/phases arrays and script fields of nav-closure vs href-gate in both files>'` — must exit 0.
- `akrogon run-check --name 'nav-closure-code-grep' -- sh -c 'grep -rn NAV_CLOSURE_DANGLING_TARGET .claude/docs .claude/skills/dev-build-astro/verification-gates.json .claude/skills/dev-build-emdash/verification-gates.json .claude/skills/dev-build-astro/subroutines | grep -v fixture; test $? -ne 0'` — must exit 0 (no mentions outside fixture files).
- `akrogon run-check --name 'gates-json-valid' -- sh -c 'bun -e "JSON.parse(require(\"fs\").readFileSync(process.argv[1],\"utf8\"))" .claude/skills/dev-build-astro/verification-gates.json && bun -e "JSON.parse(require(\"fs\").readFileSync(process.argv[1],\"utf8\"))" .claude/skills/dev-build-emdash/verification-gates.json'` — must exit 0.

## 8. Done-when, evidence and report

All three checks green on your commit; report the commit ID, cited `check` lines, changed files and reasons, tests run, known limitations, unverified criteria.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
