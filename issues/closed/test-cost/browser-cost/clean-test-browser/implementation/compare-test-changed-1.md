command:
  - sh
  - -c
  - flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile' && akrogon guard own-modules && sh -c 'bun run test:changed'
cwd: /home/ivan/.akrogon/worktrees/framework/clean-test-browser
scope: repo-wide selected leaf scripts via test:changed
material: akrogon run-check admission (48 GiB anon+shmem gate, 30s spacing); TMPDIR=per-run temp; AKROGON_BASE=8e93f3da23dfc4a4ff75e731d17156049668ee03 on final runs (e4a0ce85414b1ff966860d174b7196e634d655ab pre-rebase); host contention varied between runs
leaf_revision: 53f647f49acbe36bb08f6efbf2b25406f956a8cb
log: /home/ivan/Work/infra/tamdoma/framework/issues/open/test-cost/browser-cost/clean-test-browser/implementation/check-test_changed-1791962122991-2064897.log
run:
  complete: true
state: green
units:
  - runner: bun-run-selector
    file: .claude/workflow/scripts/run-test-changed.ts
    name: "test:changed selected suite (98 leaf scripts) on final head"
    leaf:
      outcome: pass
      log: /home/ivan/Work/infra/tamdoma/framework/issues/open/test-cost/browser-cost/clean-test-browser/implementation/check-test_changed-1791962122991-2064897.log
