# Epic: emdash-launch-fleet

- [launch-doc-rules](launch-doc-rules/ISSUE.md): convert-fit is the one logo rule and the go-live-ready doc test drops the removed catalog row (#899, #911)
- [r2-list-cursor](r2-list-cursor/ISSUE.md): listing R2 buckets follows the cursor to the last page (#891)
- [fleet-app-root](fleet-app-root/ISSUE.md): fleet scripts run Wrangler and read the admin token at the site's app root, take the fleet file as a string and ignore client disconnects (#892, #895, #906, #907)
- [gate-token-proof](gate-token-proof/ISSUE.md): the gate token outlives the session, a rejected token fails the probe, the prove result is saved and recovery takes the registry flag (#901, #902, #903, #904)
- [first-boot-acceptance](first-boot-acceptance/ISSUE.md): served-page proofs compare decoded text, acceptance reverts every write on failure, and check 5 builds its fixture from the site's own schema (#908, #909)
