# Sub-brief 6: browser e2e (rendered activation + form behavior)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/action-function-checks-u6

## 1. Goal

Prove rendered action behavior on a built fixture page with Playwright: link activation reaches its destination and the form passes the form-integration browser stages with zero provider traffic. Implements plan D13.

## 2. Numbered acceptance criteria

1. New `dev-build-astro/test/action-activation/` mirrors `dev-build-astro/test/hero-small-h1/` layout: fixture Astro `site/` (buildable offline from the repo's pinned Astro), static `serve` + Playwright spec + `run.js` driver. `run.js` exits 0/1 and writes trace (on, no video) + report under `.e2e-evidence/`.
2. Fixture site pages: one page with a route link, a real-fragment link (`#` + rendered anchor id), `tel:`/`mailto:` actions matching the fixture business contact values, and a provider-declared form (action URL matching a fixture forms.yaml entry with `source_ref`); a second page as the link destination.
3. Spec asserts: clicking the route link lands on the destination URL with its heading visible; clicking the fragment link scrolls to the anchored section (assert scroll position / `:target` visibility); `tel:`/`mailto:` hrefs equal the fixture contact values; form structure (action present, non-placeholder; required attrs; associated labels); empty-submit triggers client-side validation UI; tab order through the form is sane (focus order assertions); rendered form action matches the fixture forms.yaml entry.
4. Request interception asserts zero requests to the fixture provider host for the whole run; the run report records `delivery-unverified` (no probe sent — the Step 5 direct POST never fires in tests) + the trace artifact path.
5. `node .claude/skills/dev-build-astro/test/action-activation/run.js` exits 0. One deliberate-break demo pasted: point the route link at a missing page → spec fails naming it → revert → green.

## 3. Read-first

- Leaf `plan.md` D4–D6, D13, Needed interfaces (e2e contract).
- `.claude/skills/dev-build-astro/test/hero-small-h1/run.js` + `playwright.config.ts` + `e2e/` — the exact pattern to copy (build, serve, run, evidence dir).
- `.claude/skills/_shared/subroutines/validation/form-integration.md` Steps 1/4/6a (structure, provenance, browser behavior — reuse the checks, not a live probe).
- Ponytail: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns (U6 only):
- `.claude/skills/dev-build-astro/test/action-activation/**` (entire new dir; must NOT touch `package.json` — U4 wires `test:e2e:action-activation` to `run.js`)

Fixture contact values (plan-fixed, invent once and reuse in site + spec + report): phone `+1-555-0100`, email `hello@spine-plumbing.test` (`.test` is RFC-reserved: never a D4 placeholder hit, never routable). Provider host: `forms.example.test` (reserved, unroutable; interception asserts zero traffic). Wave: 2 of 2. Must land first: nothing (semantics plan-fixed). Shared test resource: none (own fixture site + ephemeral port).

## 5. Do-not, reasons and exceptions

- Do not touch `package.json` (U4), modules/CLI (U1), or any other dir. Return a mismatch with evidence instead.
- Do not send a live provider request — interception must prove zero traffic; a fired probe is a defect, not evidence.
- Do not install `@playwright/test` — it is already a repo dev dependency and browsers are cached; the fixture `site/` builds with the repo's pinned Astro.
- Reasons: single-owner surfaces; tests never create provider side effects. Exception to any: a revised brief from A authorizing the change.

## 6. Ordered steps

1. Read the read-first files. (AC all)
2. Build the fixture `site/` per AC2; verify `astro build` succeeds offline. (AC1–2)
3. Write the spec per AC3–4. (AC3–4)
4. Write `run.js` per AC1 (serve, run spec with trace on / video off, write report with `delivery-unverified` + artifact path). (AC1, AC4)
5. Run AC5 + deliberate-break demo + section 7 command. (AC5)

Advisory size: ~10 files, ~30 turns.

## 7. Commands

Changed-tests command (run in the worktree):
`AKROGON_BASE=08a6c3a0de7de59c3dccbacaabbee0e68f7523a0 bun run hooks:parity && bun run contracts:verify`

Plus `node .claude/skills/dev-build-astro/test/action-activation/run.js`. Install first if `node_modules` is absent: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`.

## 8. Done-when, evidence and report

New dir committed on detached HEAD, AC1–5 hold with pasted outputs, deliberate-break demo pasted. Commit: `test(action-function-checks): rendered-activation e2e`. No `Test-Change:` trailer (all files new). Report the four lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
