# Issue: suite-regrowth

- [updater-history-walk](updater-history-walk/brief.md): factory updater reads shipped history in a fixed number of git processes
- [emdash-dev-waits](emdash-dev-waits/brief.md): EmDash local-dev tests stop waiting where the wait proves nothing
- [deploy-core-waits](deploy-core-waits/brief.md): deploy-core tests lose the 128 s failure-path wait and the real 30 s settle wait
- [satellite-test-waits](satellite-test-waits/brief.md): satellite audit and capture tests lose real waits and repeated fixture builds
- [wiring-checks-cheap](wiring-checks-cheap/brief.md): sub-second wiring checks run in cheap, once
- [suite-lanes](suite-lanes/brief.md): spread what is left of core after the cuts, proven on recorded post-cut times
