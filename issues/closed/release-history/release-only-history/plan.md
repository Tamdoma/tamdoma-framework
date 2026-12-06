# Plan: release-only-history

## Gap decisions

- D1 — the rewrite map is one flat JSON object `{<old-sha>: <new-sha>}` at `.claude/skills/admin-factory-update/scripts/release-rewrite-map.json`. Rejected: per-line text or headered formats, since the runner needs nothing but exact SHA lookup and JSON parses with no dependencies.
- D2 — the rebuild entry point is `bun .claude/skills/admin-factory-update/scripts/release-build.ts rebuild` run with cwd at the repo: it enumerates the chain by first-parent from `refs/heads/release` with main excluded (`--not main`, release commits are never reachable from main), rewrites each commit with release-only parents, rewrites `refs/heads/release` in place to the new tip, and writes the map file into the working tree uncommitted. Rejected: printing the map to stdout (the operator's rewrite step commits the file on main either way, and a file write cannot be lost in a scrollback) and refusing to move the ref (the operator step needs the rewritten chain under `release` to push it).
- D3 — rebuilt commits keep their original messages, author/committer names, emails and dates. Rejected: re-stamping the bot identity and current time, which throws away provenance for zero simplification (the headers are read either way).
- D4 — the ref deletion and `tamdomasource/*` reflog expiry run after every successful update commit, not only on detected migrations. Rejected: migration detection (no state worth reading exists — the raw marker being old is knowable but a clean-up that costs nothing on a clean client needs no condition, and a client that reverts its marker migrates again on the next update).
- D5 — translation is identity for any SHA absent from the map. Rejected: hard failure, since pre-rewrite chains, post-rewrite SHAs and synthetic fixture chains all legitimately carry no entry.
- D6 — the updater reads the map from the incoming release tree's blob, never from the client's worktree copy; `loadReleaseTrees` reads it from the worktree copy at `MARKER_PATH`'s sibling scripts folder. Rejected: reading client disk in the updater, since the migration run is exactly when the client disk does not yet hold the map.
- D7 — answer to the design's `Open for the plan`: `readShippedTuples` reads first-parent history on the rebuilt chain exactly as today, unchanged in form. The first parent of every release commit on the new chain is the previous release, so `git log -m --first-parent` over `genesis..incoming` already yields the per-release diffs the walk consumed before the rewrite; the genesis tree pass reads the mapped genesis, whose tree is byte-identical to the old root's. The only input change is that the genesis and marker SHAs are translated through the map before use.
- D8 — clients in the fixtures are built as shell repos populated by `git archive` extraction of a crafted old-chain release tree, never cloned from the framework repo. Rejected: the harness `setupPair` clone construction, whose initial clone imports framework main objects and whose HEAD reflog then reaches the main-only blob forever, making the criterion-3 reachability assertion unprovable by construction.

## Proof forms

- Criterion 1 — step added to a kept test (`builderCheck` in `release-strip.fixtures.ts`): first release has no parent; a second publish on changed main has exactly one parent, the first release, and its message names the main SHA. A recorded run does not exist; the kept test pinned the old shape (`parents === [main]`) so it never caught the new one unmodified; the new-file form is unnecessary because the publish boundary is already covered there.
- Criterion 2 — new test file `release-only-history.fixtures.ts`, section `rebuild-chain`, exercised by the shared migration fixture: chain lengths equal, trees byte-identical pairwise in first-parent order, new-chain parents exactly release-only, map keys cover every old SHA and every value is a SHA on the new chain, the post-rewrite release ships the map file. Forms 1-3 do not hold: no recorded run, no existing test builds or consumes a rebuilt chain. Objective check, so the new-file form is permitted.
- Criterion 3 — same file, sections `migration-clients` (fresh, markerless, old clients) plus shared assertions: marker names the new tip, exactly one `tamdomasource` ref remains, refspec narrowed and tagOpt `--no-tags`, main-only blob unreachable from any ref or reflog, second run a no-op, one update commit across both runs. Same proof-form reasoning as criterion 2.
- Criterion 4 — the old-client leg of `migration-clients` carries the premise assertions: wildcard refspec present before migration, `tamdomasource/HEAD` symref reading `tamdomasource/main`, `tamdomasource/release` reflog holding the old tip, main-only blob reachable before migration; end state shared with criterion 3. One section proves both criteria (premise plus outcome); a separate section would rebuild the same client for no additional evidence.
- Criterion 5 — same file, sections `refusing-client` and `load-release-trees-map`: exit-2 refusal with marker, HEAD, edit and `tamdomasource/main` all kept; `loadReleaseTrees` probe succeeds on the refusing client; `--overwrite` migrates; repeat update is a no-op; refs narrowed; blob unreachable; plus the distinguishing map proof: with the old chain objects absent, an old-chain marker loads the correct installed tree through the on-disk map, and the same read without the map file fails with `ReleaseIdentityMissing`. The objects-present probe alone cannot distinguish translation from identity resolution (byte-identical trees), so the negative control is required for the criterion's `loadReleaseTrees` clause to be proven at all.

## Condition checks

- "Only after the update commit" (criterion 3/4): the refusing-client section runs the same migration entry with a committed local edit; it asserts refs survive the refusal, covering cleanup placement before any commit. Decision D4 makes cleanup unconditional-after-commit, so no second reachable path exists.
- "Map names every old release SHA" (criterion 2): sorted-key equality against the constructed old chain, not a count.
- "Trees byte-identical in first-parent order" (criterion 2): pairwise comparison by position, order-sensitive by construction.
- "No ref or reflog reaching the main-only blob" (criterion 3): reachability is computed from seed SHAs collected from every ref plus every reflog entry plus HEAD's reflog, with the positive control asserting reachability before migration so the negative assertion is exercised.
- Unmapped SHAs (D5): the fresh and old clients' second runs exercise identity translation of post-rewrite SHAs as a run the leaf makes anyway; no separate case.
- No time-dependent expectations exist in any planned test: all SHAs are computed in-run, no dates are pinned.

## Proof commands

- Criterion 1: `bun ./.claude/skills/admin-factory-update/test/release-strip.fixtures.ts` (runs the section harness; the suite entry is `bun run test:factory-update`).
- Criteria 2-5: `bun ./.claude/skills/admin-factory-update/test/release-only-history.fixtures.ts` (likewise inside `test:factory-update`).
- Adjacent update: `bun test --timeout=30000 --isolate ./.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts` for the detached-publish parent shape.
- Size: seconds-to-minutes (fixture git plumbing plus `bun install` per client run; the existing suite leg of this shape costs ~100 s total). Rerun trigger: any change to `release-build.ts`, `run-factory-update.ts`, `root-files.ts`, the fixture harness or these fixture files.

## False-expectation fixture updates (design-named, test-side)

Pinned shapes updated in this commit: `release-strip.fixtures.ts` builderCheck parent assertions (old: `[main]` on the first release); `fixture-harness-proof.test.ts` detached-publish test (old: parents contain the checkout commit; new: first publish has no parent, detached publish's one parent is the chain root, content proves the detached source); `framework-history/history-read-parity.fixtures.ts` premise count (old: two-parent commits on the range; new: two distinct published releases). Remaining design-named fixtures (`refusals`, `genesis`, `framework-history/bun-pin-drop`, residual `release-strip` premises, `fixture-harness-proof` residuals) carry pins whose falsity depends on implementation choices (refspec rewrite reach, cleanup ordering, genesis translation site); the implementing session updates those with their reason as the product change reveals them, per the design's update-with-reason line.

## Docs

One line each, judged at planning; implement re-verifies while editing:

- `.claude/skills/admin-factory-update/SKILL.md` — describes the updater and remote behavior generally; no parent or fetch-shape claims found, no edit expected unless implement adds user-visible output.
- `.claude/docs/getting-started.md` — mentions only that the remote is pull-only; no fetch-shape claim, no edit expected.
- `.github/workflows/release-branch.yml` — behavior unchanged apart from the parent list per the design; no doc.
- No other agent or human doc found claiming release parents, wildcard refspecs or chain shape. No doc edit is a planned done-criterion output; implement confirms by grep.

## Implementation notes

2026-12-05 (implement):
- The runner-handover `differs` comparison covers `.ts` files only: the map file under the scripts dir is data the runner reads from the incoming tree itself, so its absence beside the running copy must not delegate. This refines the leaf-architecture handover line; it changes no locked decision.
- The refspec rewrite runs through `git config --replace-all`, which collapses the wildcard and any extra values into the single narrowed refspec and is idempotent on re-runs; this is the mechanism D2's "rewrites an existing wildcard refspec" leaves open.
- Reflog expiry probes `git reflog show` first and skips refs whose probe fails, because `git reflog expire` exits 255 on a ref with no reflog; deleted refs' reflogs are removed with the ref itself, so only surviving refs (release) ever take the expire.
- The rewrite map parse throws on malformed SHA pairs rather than exiting, so `loadReleaseTrees` keeps its no-exit importer contract while a corrupt release never silently translates to identity.

## Red run

Command: `akrogon run-check --name criteria-red -- sh -c 'overall=0; bun ./.claude/skills/admin-factory-update/test/release-only-history.fixtures.ts; ...; bun ./.claude/skills/admin-factory-update/test/release-strip.fixtures.ts; ...; bun test --timeout=30000 --isolate ./.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts; ...; exit $overall'` (exact text in the log).

Log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/release-history/release-only-history/implementation/check-criteria-red-1796527522878-1049986.log`, exit 1. Red evidence per criterion:

- Criteria 2-5 red at the missing rebuild entry point: `rebuild failed: usage: GITHUB_SHA=<commit> bun .claude/skills/admin-factory-update/scripts/release-build.ts` in all four sections.
- Criterion 1 red at the parent shape: `builder-check: first release parents not []: e9ca71bd... 61a8207e...` (the current builder writes `[main]`); the detached-publish proof fails with the first release carrying `[b898c6d...]` where `[]` is expected.
- `history-read-parity.fixtures.ts` updated assertions pass against both old and new behavior and are never-red by construction; they are parity premise pins, not criterion proofs, and criteria 2-5 carry their own red above. Under inline the deliberate-break proof belongs to implement.
