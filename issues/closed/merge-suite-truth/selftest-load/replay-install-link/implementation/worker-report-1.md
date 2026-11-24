# Worker report 1 — linked-install shim helper

Commit: 6991ba5bbf46b89d25645ea30119c01bc1b2e315

Changed files and reasons: .claude/hooks/tests/_linked-install-helper.ts — new helper exporting writeLinkedInstallShim(folder); writes <folder>/bun sh shim (0755) that links <checkout>/node_modules on "install" and execs process.execPath otherwise.
Tests run: akrogon run-check --name hooks-typecheck -- bun run hooks:typecheck → check hooks-typecheck: 0; manual scratch verification: bun install --frozen-lockfile via shim exit 0 and created node_modules symlink to worktree node_modules; <shim>/bun --version printed 1.4.5 matching real bun.
Known limitations: shim links node_modules regardless of flags after "install"; ln failure exits 1 by design.
Unverified criteria: none
