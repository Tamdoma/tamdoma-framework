## F1: Criterion 4 requires pin preservation that the fixed seed policy does not provide

The second half of criterion 4 promises that a consumer-only dependency keeps its HEAD resolution when a release changes a dependency pin. With consumer-only dependencies, that update takes the rebuild rule and seeds from the incoming lock. That seed has no consumer-only resolution to preserve. Meeting this criterion generally would require changing pin provenance, which the design explicitly excludes.

Real probe: consumer HEAD locked `sharp@3.0.0` for `sharp: ^3.0.0`. After the fixture registry gained `sharp@3.1.0`, the incoming release changed `left-pad` from 1.0.0 to 1.1.0 and shipped no sharp entry. The existing `buildStagedLock` with the mandated incoming seed succeeded, kept incoming left-pad 1.1.0, and resolved sharp to 3.1.0. This is existing behavior, not a regression this leaf should fix.

Exact corrected text for brief.md criterion 4:

> 4. A release that changes a dependency pin still advances that pin in the committed lock. On a keep-rule update seeded from HEAD, a consumer-only dependency retains its HEAD resolution even when a newer version satisfying its manifest range is available.

Evidence, read/run 2026-10-21:

- Operator/process record: `issues/chart/update-lockfile/forks/lock-shape.md`, Taken, fixes the incoming seed for rebuilds.
- Better-than-training: draft `lock-staged-always/brief.md`, Done-criteria 4, and draft `design.md`, Leaf architecture exclusions, require preservation while excluding pin-provenance changes.
- Better-than-training: live `.claude/skills/admin-factory-update/scripts/root-files.ts`, `planLock` and `buildStagedLock`, select rebuild when merged dependencies differ from incoming and generate from the supplied incoming lock.
- Better-than-training: actual Bun 1.4.3 call through the existing worker registry and staging builder in a fresh `/tmp/leaf-review-b-*` directory. Output: `consumerHad300=true`, `success=true`, `rebuiltHas310=true`, `rebuiltHasIncomingPin=true`. Scratch deleted afterward.

## F2: The offline criterion needs its installation precondition, and Case A's registry strategy is already decided

Criterion 3 requires the whole updater to succeed offline with an empty cache. That requires installed node_modules as well as a complete, consistent seed lock. Otherwise unchanged `needsInstall` invokes a full frozen installation after staging and attempts downloads from the stopped registry. The draft excludes changing `runInstall`, so the contract should state this fixture precondition.

The architecture also calls it open whether Case A can retain its dead-port configuration. The taken decision already requires stopping the fixture registry without re-pointing it. That is an implementation requirement, not an open choice.

Exact corrected text for brief.md criterion 3:

> 3. A script-only framework update on a consumer with an extra dependency, a complete consistent HEAD lock and dependencies already installed in node_modules, run with an empty bun cache and the fixture registry stopped without changing registry configuration, exits 0 and leaves the consumer's bun.lock byte-identical to HEAD's.

Exact replacement for the design.md Leaf architecture paragraph beginning “Existing fixture Case A”:

> Existing fixture Case A in root-lock.fixtures.ts must use the taken offline setup: install the consumer dependencies while the fixture registry is available, retain the complete consistent HEAD lock and unchanged registry configuration, then stop that registry and run the update with an empty cache. Do not retain the dead-port .npmrc rewrite. The existing needsInstall behavior remains unchanged.

Evidence, read 2026-10-21:

- Operator/process record: `issues/chart/update-lockfile/forks/lock-shape.md`, Taken, requires the registry stopped rather than re-pointed.
- Better-than-training: draft brief.md criterion 3 omits installed dependencies; draft design.md, Leaf architecture, leaves the registry strategy open and excludes runInstall changes.
- Better-than-training: live `.claude/skills/admin-factory-update/scripts/run-factory-update.ts:629`, needsInstall, returns true when node_modules is absent even if the staged lock matches HEAD. `:651`, runInstall, performs a full frozen installation, not lockfile-only generation.
