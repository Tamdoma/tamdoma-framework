# Slot B leaf review

Draft root: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/tp/`. Draft references below are relative to that root. Repository evidence is relative to the repository root.

| Leaf | Verdict |
| --- | --- |
| file-url-paths | F1 |
| preload-argv | F1, F2 |
| upgrade-replay | agree |

## F1. State observable behavior in acceptance criteria

Drafts: `file-url-paths/file-url-paths/brief.md:10`, `preload-argv/preload-argv/brief.md:10`.

Both criteria name suites or tests that must pass. The review brief requires criteria that do not name tests. The relevant behavior is concrete: file paths feed executable and repository locations at `.claude/skills/admin-factory-update/test/fixture-harness.ts:21`, and package reads at `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts:770`. Offline responses and failures are already observable at `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/self-test.test.ts:154`.

Exact change wanted: replace the first file-url criterion with an outcome requiring the factory-update and EmDash consumers to resolve their executable, fixture and repository paths correctly from the special-character checkout, retaining the upgrade package-read, spec-copy and helper-launch outcomes. Replace the first preload criterion with an outcome requiring direct children to load the offline transport from the special-character TMPDIR and produce the expected offline fetch, DNS and Wrangler records during deployment and reconciliation. Keep the named suites in each design's proof mapping, where they specify how those outcomes are demonstrated.

## F2. Scope the missing-preload refusal to the proof probe

Drafts: `preload-argv/preload-argv/brief.md:11`, `preload-argv/preload-argv/design.md:24`, `preload-argv/preload-argv/design.md:29`.

The criterion currently promises that a child without preload fails before any real network call. Production intentionally does the opposite: `.claude/skills/_shared/libraries/cf-transport/transport.ts:28` selects the real transport when registration is absent, and its implementations at lines 21–23 use real fetch and DNS. The current probe calls fetch immediately after obtaining that transport at `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/self-test.test.ts:153`. Changing spawn argv alone cannot establish this criterion.

Exact change wanted: specify that the synthetic proof child checks for the offline registration before invoking any fetch or DNS operation and exits unsuccessfully when preload is omitted. Name the registration written at `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts:352` as the checked seam. Include this probe and its deliberately omitted-preload invocation in the existing self-test's owned proof surface. Retain the old concatenated-argv failure probe if useful, but do not rely on it to prove missing-preload refusal. Keep production transport behavior unchanged.

No ownership overlap or missing prerequisite found for upgrade-replay. Its existing replay helper, named export recording and owned upload stub can prove the recorded bookmark and export bytes. The labelled escaped-bookmark variation distinguishes JSON parsing from the retained regex fallback.
