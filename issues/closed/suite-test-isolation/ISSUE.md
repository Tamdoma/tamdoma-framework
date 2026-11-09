# Issue: suite-test-isolation

- [repo-root-follows-env](repo-root-follows-env/brief.md): stop test files from leaking a temporary project root into later files in one `bun test` process: pool-parity restores its env, and the repo-root cache follows `CLAUDE_PROJECT_DIR`.
