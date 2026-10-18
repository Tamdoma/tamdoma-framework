# Slot B leaf review

Draft root: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/efu/unit-runtime/`. Draft references below are relative to that root. Repository references are relative to the repository root. Reviewed current source at `e8668e9fc9fceb661695d1297989c2de3748478f`.

## F1. Make the missing-tool negative deterministic

Draft: `unit-runtime/brief.md:11`.

Removing the unit's PATH line does not imply that Bun, Node, Python or Git becomes unavailable. The user manager can supply PATH, and tools can exist in standard directories. The actual probe already demonstrated both traps: cleaning the systemd-run caller still inherited the manager PATH, and `/usr/bin` alone still launched all four tools (`issues/chart/emdash-fleet-unattended/slots/forks-map-B.md:83`). The production child filter preserves whichever PATH it receives (`.claude/skills/admin-emdash-fleet/scripts/run-backup.ts:99`, `:107`).

Exact change wanted: require the positive case to observe the renderer's exact declared PATH and successfully launch the required tools through the existing child environment boundary. Replace “the same unit with no PATH line fails to find them” with a controlled missing-tool case: a deliberately restricted PATH omits a required executable and its launch fails by name. Define the restricted directories so the manager or system directories cannot supply the omitted tool. P5 demonstrated this with Node and the pinned Wrangler launcher (`forks-map-B.md:84`). If retaining a removed-PATH-line mutation, judge it by loss of the expected declared PATH, not by assuming every host loses its tools.

## F2. Name the actual rendered-file proof method

Draft: `unit-runtime/design.md:20`, supporting criteria at `unit-runtime/brief.md:10` and `:11`.

The design describes `systemd-run --user --wait --pipe --collect` units as rendered by `renderService` and `renderHealthService`. Those functions return unit-file text (`.claude/skills/admin-emdash-fleet/scripts/run-schedule-install.ts:50`, `:72`). The transient command does not consume that text, so reconstructing its argv or properties can bypass the escaping being repaired. The recorded probes used two distinct mechanisms: runtime-linked service files for serialized-unit parsing and transient services for cleaned-environment launches (`issues/chart/emdash-fleet-unattended/slots/forks-map-B.md:78`, `:82`, `:83`).

Exact change wanted: specify writing both real renderer outputs as uniquely named disposable service files, loading them with `systemctl --user link --runtime`, and starting them against harmless receiver scripts in a temporary repo tree. Assert observed argv, cwd and PATH and clean the runtime links on success or failure. Describe `systemd-run` plus `env -i` separately for the descendant launch proof, carrying the PATH observed from the rendered unit rather than a separately constructed substitute. Include `--expand-environment=no` when passing literal dollar-bearing arguments through systemd-run. Keep this as a recorded local proof with existing commands and temporary files, with no real fleet execution or new proof framework.

## F3. Scope the timer failure criterion to the install operation

Draft: `unit-runtime/brief.md:13`, alongside the required reinstall at `:14` and ordering decision in `unit-runtime/design.md:11`.

“A service whose check fails leaves no timer enabled” also covers a reinstall where timers were already enabled. Checking both services before issuing enable commands does not disable those timers. The current installer writes units and enables timers without tracking or clearing prior enabled state (`.claude/skills/admin-emdash-fleet/scripts/run-schedule-install.ts:115`, `:122`), and the named fake records calls rather than existing timer state (`test/schedule-install.test.ts:33`, `:42`). The draft therefore requires more than its stated ordering change and proof establish.

Exact change wanted: make criterion 4 “The install enables neither timer until both service checks succeed; if either check fails, it issues no timer-enable command.” State that this criterion does not require disabling timers that were enabled before the invocation. This implements the agreed ordering without silently adding a disable or rollback policy for an existing fleet.
