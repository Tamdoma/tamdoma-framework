# Final-shape check 3, slot B, thin-and-geo-templates, 2026-11-22

No paid command run. F2, F3, C1 and C2 are adopted as found and match main 79ddb36cf2. Checked: 285104b614 first adds `BORROWING_ROLES`, `borrowOf`, `BORROW_UNKNOWN` and `BORROWS_MISMATCH`, and no `arch-create-ia` file at f65c89c8a9 names a `borrows` key. Criteria 1 to 6 each have one right answer.

One disagreement, on my own F1 fix.

- D1 The stage 7 operation does not deliver the dummy credentials. `akrogon run-check` builds the command's environment from an allowlist: `run-check.ts` `constructedEnv` copies `copied` (HOME, PATH and four others) plus the repo's `env` and `pass_env`, and `issues/config.yaml` holds `pass_env: [DISPLAY, WAYLAND_DISPLAY, XDG_RUNTIME_DIR]` with no `env` (akrogon release fdc5acdd). Variables set in front of `akrogon` are dropped. Set them inside the checked command (form read from the source, not run):
  `akrogon run-check --name seo-rec-buffalo -- env DATAFORSEO_LOGIN=replay DATAFORSEO_PASSWORD=replay bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts --case buffalo`
  This also narrows F1: under `run-check` the operator's real credentials do not reach the SEO driver by environment either. The `effects` words "dummy credentials in both drivers" should read: the wireframe driver sets them itself (`capture-wireframes.ts` `DUMMY_CREDENTIALS`), the SEO run takes them from its command.

Two wording notes, same action either way.

- N1 Criterion 4 says the `buffalo` and `buffalo-first` folders "held the borrowed geo evidence". They hold stdout, `manifest.yaml` and `_batch-assignments.yaml` with no borrow text. They go because 16 `geo_area` pages turn facts-only and each holds an office, so `plan-units.ts` prints a `FACTS_ONLY <route> no_read` line for each (`wireframe-scripts.ts` `hasRouteFacts`, `hasBrief`).
- N2 "Remove text the recording never saw" holds for the listed files only. `arch-create-ia/libraries/geo-hierarchy-guide.md` held "borrowed office home read" at f65c89c8a9, so the leaf leaves that sentence alone.
