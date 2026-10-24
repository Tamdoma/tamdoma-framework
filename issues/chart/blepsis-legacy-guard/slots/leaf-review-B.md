# Slot B leaf review: disagreements only

## F1. Align the proof instructions with criteria 2 and 3

The design says “Criteria 2 and 3 are unit cases” and “Each case starts from a runtime dir that does not exist.” Criterion 2 also requires real-CLI `launch` refusal, and criterion 3 explicitly requires both missing and existing destinations. Following the design literally leaves required behavior unproven.

Exact change: replace those sentences with: “Criterion 2 uses unit cases for default-path resolution and blocker reporting, plus real-CLI launch refusal for the listed override forms. Criterion 3 uses unit cases for default and custom destinations, each both missing and existing, with a migration marker and legacy blockers present. Fresh-custom bypass cases start with a missing destination; existing-destination migration cases deliberately create it.”

Evidence: **better-than-training**, reviewed **2026-10-20**, draft `custom-runtime-guard/brief.md` Done-criteria 2–3 and `custom-runtime-guard/design.md` Standing design. The supplied standing-design rules require proof of each criterion using the cheapest sufficient check.

## F2. Name the consumers at the changed boundary

The architecture names `ensureRuntimeDir`, but describes its other consumers only as launch, render and `--port` write boundaries. The direct guard calls in launch and port selection occur before their later directory writes, so naming only the write boundaries leaves the consumer map incomplete.

Exact change: replace that generic phrase with the file/function mapping: “`scripts/cdp-core.mjs`: `ensureRuntimeDir`, `launchBrowser` and `applyPortOverride`; `scripts/render.mjs`: `createRenderUserDataDir`, through `ensureRuntimeDir`. These functions remain unchanged and consume the narrowed guard contract.” Keep the existing `runMigrate` explanation and exclusion.

Evidence: **better-than-training**, inspected **2026-10-20**, blepsis **bab86d5**, `scripts/cdp-core.mjs` `launchBrowser` and `applyPortOverride`, and `scripts/render.mjs` `createRenderUserDataDir`. The supplied `shapes.md` Leaf files section requires consumer file and function names for each changed precondition.
