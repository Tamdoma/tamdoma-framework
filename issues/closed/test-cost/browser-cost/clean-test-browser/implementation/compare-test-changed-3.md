command:
  - sh
  - -c
  - flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile' && akrogon guard own-modules && sh -c 'bun run framework:verify:cheap'
cwd: /home/ivan/.akrogon/worktrees/framework/clean-test-browser
scope: framework:verify:cheap sequential leaf scripts
material: akrogon run-check admission; TMPDIR=per-run temp; AKROGON_BASE=8e93f3da23dfc4a4ff75e731d17156049668ee03
leaf_revision: 53f647f49acbe36bb08f6efbf2b25406f956a8cb
log: /home/ivan/Work/infra/tamdoma/framework/issues/open/test-cost/browser-cost/clean-test-browser/implementation/check-cheap-1791962924319-1541805.log
run:
  complete: true
state: green
units:
  - runner: bun-run
    file: .claude/workflow/scripts/test-changed-reads.ts
    name: "test:changed-reads map consistency"
    leaf:
      outcome: pass
      log: /home/ivan/Work/infra/tamdoma/framework/issues/open/test-cost/browser-cost/clean-test-browser/implementation/check-cheap-1791962924319-1541805.log
