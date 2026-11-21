# Review A: page-unit-from-page-map

check.review, slot A, 2026-11-20. Reviewed blind (no peer contact).

- Base: `4e5832fe2c319e2b74081d538f86a92e4f5571b0` (`AKROGON_BASE` / `origin/main`)
- Reviewed head: `4e8efa8f3c2229177f49752d540d57d0ec964ee6` — `fix(test-verify): resolve render-route page units through .page-map.json`
- Diff: 6 files, +6/−6, all under `.claude/skills/test-verify/subroutines/verify/`.

## Evidence

- Diff read against the lock verbatim: criterion 1's paragraph carries every locked clause — `.page-map.json` lookup at project root compared without trailing slash or `.html`; the entry's one `src/pages/` source equals the manifest unit's `path` and that unit owns the page; the map's `unit_id` names the template member and is not matched; several flagged routes of one unit become one repair entry whose `items` name each route; finalize status pages `/404`, `/thank-you`, `/form-error` keep no batch unit.
- "One `src/pages/` source" is a real invariant: `pattern-page-map-writer.cjs` `sameOwner` throws `PAGE_MAP_BINDINGS_INVALID` on same-route different-owner rows, so any page-map entry group yields at most one `src/pages/` set (verified live, `.claude/skills/dev-build-astro/kit/pattern-page-map-writer.cjs`).
- `git diff --numstat` on `finished-site-review.md` = `1 1` — only the `dev-assemble-batch` mapping line changed; `design-compose-batch`/`write-batch` bullets and the finalize-ownership paragraph byte-identical. `grep -E "capture_id|reused|prior_review"` on the file: no match — none of Buffalo's #793 hunks.
- `grep -ln "slug from"` over the five pointer files: no match; each retains the `page-unit derivation in verify/render-coverage.md` pointer. `write-batch`'s `route`-first matching and `design-compose-batch`'s own slug matching are separate producer mappings outside the ban, correctly untouched.
- `checkFinding` (`gate-repairs.ts` ~line 116) checks nonempty `unit_id` only — the design's read holds; only the agent's derivation picks the unit, so the prose is the whole mechanism (no runtime path for a test at this leaf's boundary).
- A's kept checks: `c1-derivation` and `c2-pointers` red pre-edit (exit 1), green post-edit (exit 0) — `check-c1-derivation-1795204724755-2346530.log`, `check-c2-pointers-1795204727145-2347003.log`. `c3-hooks-verify` exit 0 on `4e8efa8f3c` — `check-c3-hooks-verify-1795204823480-2350232.log`. The earlier exit-127 `hooks:verify` run was empty-`node_modules` in the worktree, resolved by the configured setup install; no leaf cause.
- `akrogon verify` receipt: `verify leaf 4e8efa8f3c2229177f49752d540d57d0ec964ee6: green`.
- No `Test-Change:` trailers in `4e5832fe2c..HEAD` — correct, no test file touched. No grants/credentials used; no count lines owed (`grants: []`).
- `implementation/report.md` records commands, commits, wall time, the install recovery, and the re-record-leaf ownership of the behavioral half of criterion 3. Matches what I observed.
- `plan.md` named no `## Implementation notes`; none owed — the `<slug>`-derivation clause appended to the `spec_path` fallback preserves the verbatim sentence's meaning (that fallback was always slug-keyed), and the design records it as an unowned surface.

## Docs check

The changed behavior is agent-facing subroutine text; no human-readable doc claims changed. The six subroutine files are the doc surface itself. No `AREA.md` in the diff. `grep -rln "match the slug" .claude/skills/test-verify/` returns exactly the pre-edit six files — no stale restatement left elsewhere in the skill. No documented behavior outside the leaf changed.

## Findings

- N1 (Nit): in the `spec_path` fallback sentence, `custom/<slug>.json` uses `<slug>` before the clause defining it appears (`; <slug> there derives from ...`). Deferred: the sentence keeps the verbatim fallback and only appends the derivation; a reader resolves it in the same line. Promotes to a Fix only if a gate agent is observed misreading the token.

No Fixes. No operator actions. The #777 Done-when behavioral proof is owned by the browser-gate-cost re-record leaf per brief criterion 3 — verified against the design's exclusion list, not claimed here.

## Verdict

ready
