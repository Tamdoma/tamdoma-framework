# Brief 1 report — U1 shared provider-ranking library

Changed files and reasons: .claude/skills/_shared/libraries/provider-ranking.ts (new, only file) — the single definition of the ranking-evidence rule: rankableProviderNames (producer's expectedEvidenceProviders verbatim), compareRanked (producer's comparator verbatim), and checkProviderRanking returning the brief's reason strings in the brief's check order (unknown, duplicate, membership, non-finite, order duplicates, permutation, sorted-equality). The producer had no finiteness check; it is added here as its own pass after membership per the brief's authoritative reason list and order.

Tests run: akrogon run-check --name u1-lib -- bun test ./.claude/skills/_shared/libraries/provider-ranking.test.ts — 17 pass, 0 fail. check u1-lib: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/writer-checker-rule-source/provider-ranking-contract/implementation/check-u1-lib-1794405063737-457509.log

Known limitations: none known.

Unverified criteria: none — every planned test case passes. Repo-wide bun run hooks:typecheck not run (wave-3 scope); the module is self-contained with no imports.

Commit: ec3794930d23a9730ca2146f5578e563c989e75e
