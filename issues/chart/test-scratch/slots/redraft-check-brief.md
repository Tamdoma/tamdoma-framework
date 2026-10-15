# Brief: re-check of the test-scratch leaf drafts on framework main 176e96f2d

The drafts you reviewed on 10-14 (your returns: slots/leaf-review-B.md, slots/leaf-review-D.md) were rewritten against framework main 176e96f2d and your findings applied. Changed lines carry slot tags.
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-scratch/slots/draft/scratch-lifetime/{brief.md,design.md}
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-scratch/slots/draft/browser-socket-runtime/{brief.md,design.md}

Main moved since your review: capture-failure-mode is now one test (:189-236), the scratch-writer-isolation canary rows and old criterion 6 are gone, page-measure lines moved (bc :313-329, makeRuntimeDir :464-470, launchIsolatedBrowser :472-513 with a retry loop, closeBrowser :515-520), and clean-test-browser, shared-test-browser, browser-dies-with-run and flaky-test-fixes are merged.

Read each draft as its implementer against main. Check: your own findings are resolved; each cited line matches main; no criterion leaves the implementer to guess. Disagreements only, with path:line, under 12 lines; else one line saying none.

Return path by seat:
- B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-scratch/slots/redraft-check-B.md
- D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-scratch/slots/redraft-check-D.md
