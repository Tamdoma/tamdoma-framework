# Brief U2 — lighthouse-floor registry entry and gate doc

Worktree: /home/ivan/.akrogon/worktrees/framework/lighthouse-family-sample-u2 (detached at 62603e3071). No build needed; this is a JSON + Markdown edit.

## 1. Goal

The shipped `lighthouse-floor` entry in `verification-gates.json` binds `.page-map.json` as an artifact, raises `timeout_ms` to 600000, and states the new selection rule; `post-build-gate.md` states the same rule (plan D5).

## 2. Acceptance criteria

- C4: `.claude/skills/dev-build-astro/verification-gates.json` `lighthouse-floor` entry has `artifacts: ["${project_path}/.page-map.json"]` (exact string), `timeout_ms: 600000`, and a `description` naming the Bash tool's 10-minute maximum as the source of 600000 and stating the selection rule: home, then the first route of every page file rendering ≥2 built routes, then single-route pages (incl. rows whose `sources` resolve to zero or more than one `src/pages/` file) by path until five; a missing or invalid `.page-map.json` fails with one line naming the `page-map` gate, no first-five fallback.
- `subroutines/phases/post-build-gate.md`: the `lighthouse-floor` bullet (~line 113) and the checklist line (~line 242) state the same selection rule and map failure; the rest of the file unchanged.
- The registry test in `test/lighthouse-floor.test.ts` (`registry lists lighthouse-floor blocking on the first-paint routes and binds the page map`) asserts `artifacts === ['${project_path}/.page-map.json']`, `timeout_ms === 600000`, `description` matches `/Bash/` — make it pass.

## 3. Read-first

- `.claude/skills/dev-build-astro/verification-gates.json` — lighthouse-floor entry near line 334; copy the entry style of neighbors.
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — lines ~113 and ~242.
- `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` — the registry test (read-only for you).
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (nothing else):
- `.claude/skills/dev-build-astro/verification-gates.json` (lighthouse-floor entry only)
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` (the two lighthouse-floor lines)

Keep every other field of the entry (`id`, `routes`, `blocking`, `script`, `args`) byte-identical. The description keeps documenting the runner behavior it already documents (floor score, retries, LIGHTHOUSE_ENVIRONMENT, fail-closed codes) plus the new selection and map-failure lines — edit the sampling sentence, do not rewrite the whole description.

Prerequisites: none. Shared test resource: none (registry test run is A's). Creation commit: `62603e3071`.

## 5. Do-not

- Do not edit `verify-lighthouse-floor.js`, tests, or any gate's fields outside the named lines — U1 owns the script, other entries are out of scope.
- Do not add new keys (no `enabled`, no schema fields) and do not reorder gates.
- Never run `git stash`; set work aside as a WIP commit then `git reset --soft 62603e3071` before the single return commit.
- Return a mismatch instead of widening scope.

## 6. Ordered steps (2 files, ~8 turns)

1. Edit the `lighthouse-floor` entry: `artifacts`, `timeout_ms`, description.
2. Edit both `post-build-gate.md` lines to state the rule.
3. Validate JSON parses: `bun -e "JSON.parse(require('fs').readFileSync('.claude/skills/dev-build-astro/verification-gates.json','utf8'))"`.
4. Optionally verify the registry test's three assertions against the entry with `bun -e` (the test file itself is U1-adjacent and needs `bun install`; a `bun install --frozen-lockfile --backend=copyfile` then `bun test ./.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts -t registry` is permitted).
5. One commit on top of `62603e3071`.

## 7. Commands

- `bun -e "JSON.parse(require('fs').readFileSync('.claude/skills/dev-build-astro/verification-gates.json','utf8'))"`
- Optional: `bun test ./.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts -t registry` after `bun install`

## 8. Done-when, evidence and report

Entry parses, assertions hold, both doc lines state the rule; one commit on top of `62603e3071`. Report the commit ID and fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
