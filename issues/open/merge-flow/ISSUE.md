# Issue: merge-flow

- [spec-restore](spec-restore/brief.md): tests can no longer drop the spec sandbox and write `.spec` into the real checkout
- [checkout-sensor](checkout-sensor/brief.md): the root-state guard fails when a selftest run changes tracked files or adds untracked files in the checkout
- [probe-waits](probe-waits/brief.md): playback and motion probes wait for the state they read, and every unknown names its branch
- [parallel-selftest](parallel-selftest/brief.md): hooks:selftest runs in parallel when that is measured faster
- [playback-to-core](playback-to-core/brief.md): the real-browser playback test leaves the fast lane for core, and a browser that cannot launch fails one test
- [prereq-fails](prereq-fails/brief.md): a required proof with a missing prerequisite fails with its name, and the fake Cloudflare smoke leaves merge coverage
- [rejects-assert](rejects-assert/brief.md): two 40 s deploy-core refusal tests run in about 5 s with the same assertions
- [motion-probe-lane](motion-probe-lane/brief.md): test:motion-probe runs as its own core member when that shortens the core wall
