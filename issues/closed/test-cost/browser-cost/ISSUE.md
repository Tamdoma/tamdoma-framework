# Issue: browser-cost

- [test-port-per-check](test-port-per-check/brief.md): Each check run that serves pages gets its own free port
- [browser-dies-with-run](browser-dies-with-run/brief.md): A browser a test starts ends when its test process ends for any reason, including SIGKILL
- [shared-test-browser](shared-test-browser/brief.md): Browser lanes launch one browser per lane or test file and give each case or route a fresh context
- [clean-test-browser](clean-test-browser/brief.md): Test browsers load no desktop extensions or desktop profile
- [recording-on-assert](recording-on-assert/brief.md): Passing browser runs record no trace, video or screenshot that no assertion reads
- [browser-lane-pool](browser-lane-pool/brief.md): Lanes that open several browsers at once use a small fixed pool inside the lane
