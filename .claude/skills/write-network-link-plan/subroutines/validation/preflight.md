# Preflight

## Purpose

Verify browser-core before any WebSearch work.

## Procedure

1. Resolve the browser-core adapter path via `git rev-parse --show-toplevel` to `$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs`.
2. Invoke the approved browser connector against browser-core operation `--self-check`.
3. If the command fails, halt with `BROWSER_CORE_UNAVAILABLE` and include the command, exit code, stderr, and stdout in the structured error.
4. Do not issue WebSearch until this preflight succeeds.

## Output

Return a preflight record with:

- `adapter_path`
- `self_check_label: "--self-check"`
- `status: "ok"`
