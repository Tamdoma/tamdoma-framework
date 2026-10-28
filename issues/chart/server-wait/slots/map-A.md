# Slot A map (written before reading map-B.md and map-C.md)

- A1 core: eight copies of a catch-all deadline loop (`pollOrigin` x7, `waitFor200`), each swallowing every fetch error as "not up yet". Door's first idea: narrow the catch to connection refused, or share one helper.
- Question A had open: whether the server start already signals readiness. Checked after maps: yes (Astro 7.3.3 `cli/server.js` `background`).
- A4: suite is in no configured gate; options: framework:verify:core member, checks, advisory, nothing. Cost concern: 8.5 min isolated, six files red at base per-file (leaf report).
- Lock: bun-test-isolation owns isolation; do not touch launch-sequence globals.
