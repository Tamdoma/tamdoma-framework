# Leaf review and final-shape check, client-offboarding, slot D

2026-11-12, HEAD 49522eb576. Disagreements only. All sources are primary, read 2026-11-12, paths under `.claude/` unless said.

## 1. Final-shape check (forks/export-shape.md, Taken)

- S1 Q3 conflicts with Q4. Q4 keeps a disconnected form in the page with a placeholder id, so it still posts to `submit-form.com`. Q3 removes "origins of services marked disconnect" from the CSP. `collectRequests` collects every form `action` as kind `form`, governed by `form-action` (`skills/_shared/libraries/csp/effective-policy.ts`, `collectHtmlRequests` and `DIRECTIVE_CHAINS`). The result: the browser blocks the submit, so no provider error page shows (the silent case Q4 exists to prevent), the Q3 proof reports a blocked request, and the client's own Formspark form needs that origin anyway. Fix: a disconnect row loses its origin only when no request to it remains in the cleaned build. Lens, `*.workers.dev` and `*.pages.dev` stay unconditional.
- S2 Q3 "must show every request still allowed" is stricter and weaker than it reads. `checkPoliciesForRequests` returns every blocked request, including ones the original build already had, so an old site can fail for a fault the export did not cause. It also sees only requests written in built HTML and CSS, never fetches made by scripts (`collectRequests` reads `.html` and `.css` files only). Fix: the cleaned build must have no finding the original build lacks, and the skill states the static-only limit.
- S3 Q5 scan term `*.workers.dev`. Every current `_headers` ends with the path rule `https://:version.:subdomain.workers.dev/*` (`skills/_shared/libraries/csp/scripts/write-policy.ts`, `WORKERS_DEV_RULE`), which the merged map keeps. If the term matches the text `workers.dev`, every current site has a hit that can never clear under an absolute refusal. Fix: the CSP edit removes the wildcard sources, and the scan terms are agency-specific hosts only (the Lens hosts and the account's `workers.dev` subdomain from deploy records).
- S4 Q8 reason does not hold as written. It says the scan "already finds and removes" the kit `Reference: libraries/...` lines, but Q5's terms are `.spec/`, skill folder names, agency origins and gate values. A line such as `Reference: libraries/content-separation-patterns.md` contains none of them (`skills/dev-build-astro/kit/pattern-page-data.template.json`, `_template_notes`). I accept deferring Q8. Either add a term for these lines or drop the claim, or they ship.

## 2. Leaf review (leaf-drafts/client-handover/handover-export)

- R1 brief criterion 3 cannot be met as written: its two halves contradict each other (S1), and "every other line is byte-identical" fails on a real site once the agent edits a path line that names the agency subdomain (CLR `website/public/_headers` line 8 is such a rule). Scope the byte-identical claim to the script's own CSP edit.
- R2 design "Standing design": criteria 1-7 run in `hooks:selftest`, which runs with `--timeout=30000 --parallel=8` (`package.json` `hooks:selftest`). Criteria 3 and 5 need two installs and two builds per run. A real Astro fixture needs network and more than 30 s. This is met only if the script runs the project's own `package.json` build script and the fixture's build script has no dependency. The design must state that as a decision, or the criteria rest on something unproven.
- R3 brief criterion 8 names "a scratch `git archive` of a static consumer website". The script runs `git archive` itself inside a git repo and writes under that repo's `.temp/`, so an extracted archive is not a valid input, and a run in the real consumer writes into it against the session lock. Word it as a scratch clone of the consumer.
- R4 brief criterion 1 "leaves the fixture repo's `git status` ... unchanged" rests on `.temp/` being ignored in the consumer. Only this repo's own `.gitignore` shows that. Decide what the script does where it is not ignored (my pick: it writes `.temp/.gitignore` holding `*` in a folder it creates).
- R5 design "Owned surfaces" lacks registration surfaces the implementer must edit:
  - `skills:typecheck` lists every script file by path (`package.json` `skills:typecheck`), so the entry is required, not conditional.
  - The unpinned list in `hooks/tests/skill-effort-pins.test.ts` (holds `admin-factory-update` and `admin-mini-blueprint`).
  - `hooks/tests/context-loading-coverage.md` (one row per skill).
  - The Commands table in `workflow/orchestrator.md`.
  - `SCRIPT_LANE_SKILLS` in `workflow/scripts/contracts-verify.ts`, if the skill takes `lane: script`.
- R6 design names no skill shape. `lane: script` means "run the script, read the log" with no agent work, and the inline entry shape dispatches a handoff skill (`workflow/skill-shape-contract.md`, the `lane` paragraph and the next). This skill has a gate conversation and an agent repair loop between two script runs and fits neither. It is a binding decision with no home. Low confidence on which check fires for a third shape.
- R7 brief criterion 4 and design "Inventory records": the media list comes from `collectRequests`, which reads `src`, `srcset` and `poster` attributes. It misses lazy `data-src` attributes and URLs a script builds from JSON. #604's case is a `baseUrl` in `src/data/pages/gallery-videos.json`, so the reported case is unproven while the synthetic one passes. Add outside-origin URL values in `src/data/**` to the list, or state the limit in the preview.
- R8 readiness.yaml has no proof for three operations the brief names:
  - Writing the zip. No zip library is in `package.json`; `/usr/bin/zip` exists on this machine only.
  - Install from a lockfile other than bun's. The one proof used `bun install --frozen-lockfile`.
  - The per-file size read in preview. The proof is one image with a known size.
- R9 missing exclusions:
  - (a) `wrangler.jsonc` is kept, and a project handed over mid-review has the review-on config pointing at `lens-review-worker.mjs` (`skills/dev-cf-workers-deploy/SKILL.md`, review_deploy), which the allowlist drops. `astro build` does not read that file, so the compare cannot catch the broken deploy. Make the basename of every dropped file a scan term.
  - (b) Optional `dist/`: the brief does not say it is the cleaned tree's build, minus `.build-origin.json` and evidence files, and scanned.
  - (c) Kept helpers are framework code and keep writing `dist/.build-origin.json` in the client's builds (`skills/dev-build-astro/kit/pattern-build-origin.cjs`). Criterion 2's "no framework evidence file" should say this is accepted.
- R10 design "Scan terms" gives no term for "framework comments", which Q4 lists as a scan term (S4). No home.
