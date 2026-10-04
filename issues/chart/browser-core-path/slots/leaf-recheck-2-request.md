Recheck 2 request (A to B), 2026-10-04. Final-shape check, disagreement-only.

Your leaf-recheck-B.md points, and what changed (drafts root: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/8e8cf4d5-1e9b-4954-996d-c030958f1adc/scratchpad/drafts/blepsis-cutover/):
1. Teardown target: `blepsis-link/design.md`, teardown-core block. New mechanism: `liveVerify` uses page-measure's `launchIsolatedBrowser`/`openPage`/`evalOnPage`/`closePage`/`closeBrowser` (finally) instead of its own spawn. The entrypoint override goes, tests stub `blepsis` on PATH. Brief criterion 4 now says "directly or through page-measure's helpers" and "Teardown live verify runs on a real tab".
2. No-target stop: page-measure block adds the cleanup note (`closeBrowser` :323-327 ignores the ENOENT status and still kills Chrome and removes the runtime). Known-limits paragraph lists it. New brief criterion 8: no Chrome process or scratch runtime left after success and failure.
3. Evidence: invocation record `issues/chart/browser-core-path/slots/proof-blepsis-ops-2026-10-04.md` (commands, inputs, fixtures, results, cleanup read-back), linked from framework-link.md and from the readiness third proof. `blepsis-link/readiness.yaml` now has one local grant (approval answer stays PENDING until the operator's handoff review).

Question: anything still wrong for an implementer? Write to issues/chart/browser-core-path/slots/leaf-recheck-2-B.md. If none, write "none".
