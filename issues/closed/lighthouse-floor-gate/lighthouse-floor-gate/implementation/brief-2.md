# Brief 2: registry entry, docs, browser-policy exception

## 1. Goal

Wire the `lighthouse-floor` gate into the framework's owned surfaces (plan D1, D9, D10, D11): the dev-build-astro gate registry, the post-build-gate subroutine doc, and the browser-path policy exception list + doc.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-build-astro/verification-gates.json` contains a `lighthouse-floor` gate object placed after `first-paint` (run order) with: `id: "lighthouse-floor"`, `routes: ["default","build-verify","page-assembly-finalize"]` (same as first-paint), `blocking: true`, `script: "scripts/verify-lighthouse-floor.js"`, `args: ["${project_path}", "--dist-root", "${dist_root}"]`, `timeout_ms: 300000`, and a `description` naming the 85 mobile performance floor, the page set (home + up to 4 other HTML pages, 404 excluded), the pinned Lighthouse 12.8.2 + Playwright Chromium resolution, and the failure fields (score, LCP ms, render-blocking URLs). Match the style/length of the `first-paint` description.
2. `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` gains: (a) a Content Safety Checks bullet for `lighthouse-floor` describing exit/failure fields in the same style as the `first-paint` bullet; (b) one `lighthouse-floor` line in the report template's Content Safety block; (c) a Failure Recovery row: `LIGHTHOUSE_FLOOR:<route>` → fix per `libraries/performance-checklist.md` and rerun the build closure; `LIGHTHOUSE_RUN_FAILED:<route>` → rerun the gate's page URL with Lighthouse and fix the page or its resources; `LIGHTHOUSE_CHROME_MISSING`/`LIGHTHOUSE_PLAYWRIGHT_MISSING` → `npx playwright install chromium`.
3. `.claude/docs/browser-default.md` gains a `#### Lighthouse floor gate` block under `### Documented Exceptions` with the four fields: surface `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js`; reason — the gate launches Chromium through the Lighthouse CLI which needs a chrome binary path and its own headless flags, and the connector op surface has no lighthouse op; return path — when blepsis/connector exposes a lighthouse op or Chrome-path flag the gate migrates and the exception retires; review date — next blepsis connector release or 2027-10-23, whichever is first.
4. `.claude/hooks/infrastructure/default-browser-policy.ts`: add `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` to `ALLOWLIST_PATHS` (with a comment like the first-paint one) and to `SANCTIONED_EXCEPTIONS` mapping to `.claude/docs/browser-default.md#documented-exceptions`.
5. No change to blueprint contract tables (plan D11: `first-paint` is absent from all three website blueprints; a row would start a convention).

## 3. Read-first list

- `.claude/skills/dev-build-astro/verification-gates.json` — entry shape; copy `first-paint`'s routes/args structure.
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — insertion points in §3 checks, report template, Failure Recovery table.
- `.claude/docs/browser-default.md` — the `#### Hero first-paint gate` exception block to mirror.
- `.claude/hooks/infrastructure/default-browser-policy.ts` (~:40-70) — the two lists.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: the four files in §2 acceptance criteria. No new files. `verification-gates.json` must stay valid JSON (the contracts verifier parses it).

Must land first: nothing — the gate script lands in U1 but a missing script fails closed, so no ordering dependency. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do NOT create or edit `scripts/verify-lighthouse-floor.js` or any test file — owned by U1 / A.
- Do NOT touch `package.json` or `bun.lock` — already landed in the base commit.
- Do NOT edit any blueprint file (plan D11) or `LESSIONS.md`/`learnings/`.
- Do NOT add gate rows or gate lists elsewhere; `verification-gates.json` is the single source of truth and `post-build-gate.md` says so.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing that change. Restating: exclusions exist because U1 owns code, the base commit owns dependency files, and the plan rules out blueprint edits; any exception requires a revised brief.

## 6. Ordered steps

1. Read the four target files at the listed sections.
2. Edit `verification-gates.json` (criteria 1), `post-build-gate.md` (criteria 2), `browser-default.md` (criteria 3), `default-browser-policy.ts` (criteria 4). Advisory: 4 files, ~16 turns.
3. Run the targeted command (§7).

## 7. Commands

```bash
bun test ./.claude/hooks/tests/default-browser-policy.test.ts -t "allowlist|sanctioned|zero" 
bun test --timeout=240000 ./.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts -t "criterion 6"
bun .claude/workflow/scripts/contracts-verify.ts
```

(`contracts-verify.ts` may print unrelated findings — report only findings naming `dev-build-astro/verification-gates.json` or your touched files.)

Keep output via `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

Note: the other lighthouse-floor tests will fail in your worktree (gate script belongs to U1) — expected, do not repair them.

## 8. Done-when, evidence and report

Registry entry valid JSON on the three routes; doc bullet/template/recovery row present; exception block and allowlist entries present; criterion-6 test green; no new contracts-verify findings for `dev-build-astro`. Commit the four files with message `feat(lighthouse-floor): register gate, docs and browser-policy exception` and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
