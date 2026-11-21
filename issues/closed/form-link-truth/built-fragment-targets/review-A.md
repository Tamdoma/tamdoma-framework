# Review A: built-fragment-targets

Base `45c0e04784`, reviewed head `022b74d06`. Commits: `614427e32d` test, `add631807f` gate, `748e82fb02` doc, `022b74d06` trailer-only.

## Evidence

- `bun .claude/skills/dev-build-astro/scripts/verify-href-gate.js --self-test` → exit 0 on `add631807f`+ (`check-href-gate-selftest-1795258291311-910946.log`); recorded red on main shows gate emitting only the `variant-of` line (`check-fragment-targets-red-1795258174492-879335.log`).
- `bun .claude/skills/dev-build-astro/scripts/verify-nav-closure.js --self-test` → exit 0 (`check-nav-closure-selftest-1795258293503-911278.log`).
- `akrogon verify` → green, receipt `26aca042` reused on `022b74d06` (same tree as `748e82fb02`).
- Interim red (`check-href-gate-selftest-1795258283837-909637.log`): first implementation run emitted exactly the two extra `missing-fragment` lines for `#here` and `/products/widget-a#section`; fixture was missing `id="here"`/`id="section"`, corrected in the same commit with `Test-Change` trailers. Gate code was right, expectation source was the live gate output — valid correction.

## Judgments

- D1/D5: all three `ok` returns carry `resolved`; `builtFiles`-`ok` (`resolved = decoded`, e.g. PDF) is skipped by the `builtPages.has` guard — non-HTML fragment passes, `variant-of`/redirect/`unproven` never reach the check. Matches D C1.
- D6: `missing-fragment` lines carry no `:resolved` suffix; grouped `resolved` is `pathname + '#' + decoded-id`, printed absolute — same-page groups per page, cross-route groups across pages (`/about#gone:...:3`). Matches P10.
- D4: `#`, empty, `top`, pure `:~:` pass before decode; id part decodes with `URIError`→raw fallback (fails, no crash). Grouped key uses the decoded id, consistent.
- Same-page branch runs only when `trimmed.startsWith('#') && trimmed !== '#'`; `pageRoute` is always a built-page key, so `pageFiles.get` can't miss. Target branch re-parses `new URL(href, pageUrl).hash` — safe, `URL.canParse` already proven in `hrefTarget`.
- `pageAnchors` untouched (P9); nav-closure imports unchanged in shape; its self-test green (criterion 3).
- Doc page describing the changed behavior (`post-build-gate.md`) was edited by the leaf and reads true against the code: `:missing-fragment`, decode rule, `:~:` exclusion, grouped shape, repair row sends the fix to the target owner, ids server-rendered. `verification-gates.json` correctly untouched.
- Exclusions held: no EmDash remediation text, no consumer edits, no composition-time check.
- Worktree clean; no `issues/` files on branch; trailers satisfy `requireFrozenCitations`.

## Nits

- None held.

## Verdict

`ready`
