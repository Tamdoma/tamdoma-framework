# Preflight

## Purpose

Verify blepsis before any WebSearch work.

## Procedure

1. Resolve `blepsis` on PATH; if it is absent, Install blepsis: `git clone https://github.com/Tamdoma/blepsis && cd blepsis && ./blepsis install` (Node 22+, Chrome-family browser).
2. Invoke the approved browser connector against blepsis operation `--self-check` (`blepsis --self-check`).
3. If the command fails, halt with `BLEPSIS_UNAVAILABLE` and include the command, exit code, stderr, and stdout in the structured error.
4. Do not issue WebSearch until this preflight succeeds.

## Output

Return a preflight record with:

- `cli: "blepsis"`
- `self_check_label: "--self-check"`
- `status: "ok"`
