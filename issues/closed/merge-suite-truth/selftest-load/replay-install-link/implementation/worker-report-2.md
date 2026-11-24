Changed files and reasons: .claude/hooks/tests/capture-review.test.ts — spawn env now prefixes PATH with writeLinkedInstallShim folder; BUN_INSTALL_CACHE_DIR, homedir import, and both install-cost comments removed; shim write added after scratch setup.
Tests run: akrogon run-check --name u2-typecheck -- bun run hooks:typecheck (exit 0); akrogon run-check --name u2-test -- bun test ./.claude/hooks/tests/capture-review.test.ts (exit 0, 1 pass in 2.7 s)
Known limitations: none known
Unverified criteria: none
