# Sub-brief 2 — media-identity U2: publisher normalizes assignment identity to contained identity

Worktree: `/home/ivan/.akrogon/worktrees/framework/media-identity-u2`

## 1. Goal

Plan D1/D2: `site-media-publisher.ts` normalizes a reviewed assignment's repo-relative `source_identity` into the bundle's contained `delivered_path` — applied to closure, lookup, dedupe and rewrite — while `map.entries` and the data rewrite keep the verbatim source identity (Tamdoma/tamdoma-framework#286).

## 2. Numbered acceptance criteria

1. A `pool_revision === 'reviewed'` `source_identity` resolves to the contained `delivered_path` through the first candidate that lands on a `bundleByPath` key: (a) the string itself, (b) `path.relative(bundleRootAbs, path.resolve(specRoot, identity-minus-leading-slash))` when it stays under the bundle root, (c) the same against `path.resolve(projectPath)` for the `/public/…` form. Anything else stays verbatim so the lookup fails `SITE_MEDIA_DERIVATIVE_MISSING:<verbatim identity>`. Only provenance-bound `delivered_path`s ever normalize — no basename or hash joining.
2. `reviewedAssigned` holds contained identities and is computed inside the `bundleRoot` block after `bundleByPath` fills, so an assigned file stays in closure even unreferenced.
3. The reviewed-assignment loop looks up `bundleByPath.get(contained)` (hash check unchanged, failure still names the verbatim identity), then pushes an alias `{ ...planned, identity: assigned.source_identity }` where `planned` is the item already pushed for that `delivered_path`. `push`'s `seen` makes the alias a no-op when `source_identity === delivered_path`.
4. `map.entries` gains the verbatim key deduped onto the same url; `files[]` stays one row per destination; `rewriteDataFiles`/`provenance`/`resolveDestinations` are untouched.
5. The three new media-identity tests in `.claude/hooks/tests/site-media-publisher.test.ts` go green; every existing test in that file stays green.
6. `.claude/skills/dev-build-astro/subroutines/phases/site-media-map.md`: the `entries` key bullet gains the verbatim reviewed `media_path` key form — one-line doc edit matching its existing wording.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts` — `collect()` (~:300-395), `AssignedImage`, `bundleByPath`, `reviewedAssigned`, `PlannedItem`, `push`/`seen`, `resolveDestinations`, `underPrefix`.
- `.claude/hooks/tests/site-media-publisher.test.ts` — the three new media-identity tests near line ~470+ for the contract.
- `.claude/skills/_shared/scripts/mockup-bundle.ts` — `resolveReviewedBundle` (~:428): provenance is the only membership authority.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts`, `.claude/skills/dev-build-astro/subroutines/phases/site-media-map.md`.
Changes in `collect()`:
- `const bundleRootAbs = input.bundleRoot !== undefined ? path.resolve(input.bundleRoot) : null;` and a `containedIdentity(identity: string): string` helper inside `collect` that closes over `specRoot`, `path.resolve(input.projectPath)`, `bundleRootAbs` and `bundleByPath` — returns `identity` when `bundleRootAbs === null` (so an assignment with no `--bundle-root` keeps the current verbatim-miss failure).
- Move `reviewedAssigned` computation to after `bundleByPath` is populated, containing `containedIdentity(a.source_identity)` values.
- Reviewed loop: `const contained = containedIdentity(identity); const file = bundleByPath.get(contained);` — failure and hash-mismatch messages keep the verbatim `identity`. Then `const planned = items.find((i) => i.identity === file.delivered_path); if (planned !== undefined) push({ ...planned, identity: assigned.source_identity });` before `continue`.
Must land first: none. Shared test resource: none.
Interface stays: `computeMediaMap`/`publishMedia` unchanged signatures; `map.entries` may now key a verbatim repo-relative string.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. A red or wrong planned test is a mismatch returned to A — the exception is a revised brief from A.
- Do not touch `mockup-bundle.ts`, the pool lane, brand lane, `resolveDestinations`, `rewriteDataFiles` or `checkEmittedUrls` — the design forbids a second registry and keeps those contracts; the exception is none.
- Do not record both identities in `files[]` or change `url_path` shape — `files[]` is destination-owned; the exception is none.
- Do not add normalization for pool `source_identity` — only `pool_revision === 'reviewed'`; the exception is none.
- Do not commit test files or anything outside the owned paths; the exception is none.
- Do not stop processes by command-line pattern; use `akrogon stop-run <run-id>` if a run must stop.

## 6. Ordered steps

1. Run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree once.
2. Confirm the red baseline: `akrogon run-check --name 'u2-red' -- bun test --test-name-pattern 'repo-relative|keeps its bundle file in closure' ./.claude/hooks/tests/site-media-publisher.test.ts` — expect 3 fails at the verbatim lookup.
3. Apply the `collect()` change.
4. Run `akrogon run-check --name 'u2-green' -- bun test ./.claude/hooks/tests/site-media-publisher.test.ts` — expect all pass.
5. Edit the `entries` key bullet in `site-media-map.md` (one line).
6. Commit both files with a `fix(site-media-publisher):` subject; no `Test-Change:` trailer (no test file changed).

Advisory: 2 files, under 10 turns.

## 7. Commands

- Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- Targeted: `bun test ./.claude/hooks/tests/site-media-publisher.test.ts` (through `akrogon run-check` as above)

## 8. Done-when, evidence and report

Done when criteria 1-6 hold and the commit is on the worktree's detached HEAD. Report the commit ID and paste the `check u2-green: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
