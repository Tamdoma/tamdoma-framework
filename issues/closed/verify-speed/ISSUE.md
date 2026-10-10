# Issue: verify-speed

- [manifest-deterministic](manifest-deterministic/brief.md): merge batches stop breaking on the hook manifest's timestamp, so one full verify covers several leaves.
- [verify-lanes](verify-lanes/brief.md): `framework:verify:core` runs as five parallel lanes with every script still run once and every failure shown.
- [verify-pile-rules](verify-pile-rules/brief.md): no test file runs in two core scripts, and a check moved to a cheaper test names that test and shows it fails.
- [hot-suite-concurrency](hot-suite-concurrency/brief.md): variant-review cases and render-satellite files run concurrently inside their lanes.
