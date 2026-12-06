# scoped-verify brief: lean-tests (slots B, C, D), blind note

Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/forks/scoped-verify.md` and the files it carries. Do not read other slots' notes. Read only; you may run read-only commands (git, grep, a static script over files and logs), but no test runs. Edit no file except your return file.

Answer Q1, Q2 and Q3 (pick an option or a better one, with path:line evidence), then the "Challenge the operator" section, then each item under "Asked of B, C, D besides the picks". For the audit, give a table per blueprint, skill and workspace: test files and cases that build a site, boot a server, wrangler or workerd, or drive a browser, and their seconds in the latest green land log (`issues/verify-runs.jsonl` in the main checkout, then its `check-verify-*.log`). Give the land's total CPU and wall time and the share these tests take. Name wrong facts in the fork with path:line. Under 70 lines.

The operator reads replies in simple words. Write plainly.

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/scoped-verify-<your slot letter>.md`.

## Report step

After writing the return file, run: `hc send t4vv "done <your slot letter>: <absolute return path>"`.
