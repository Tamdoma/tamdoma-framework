# Issue: output-path-guards
- [content-quality-report-dir](content-quality-report-dir/brief.md): one resolver keeps the absolute root for report and quarantine directories; tests assert on-disk destinations
- [bash-output-allowlist](bash-output-allowlist/brief.md): Bash touching a skill output tree passes only as a read-only command or trusted runner; non-output enforcement unchanged
- [impeccable-run-dir](impeccable-run-dir/brief.md): the audit skill mints its run directory under its declared deliverable root and records it for consumers
