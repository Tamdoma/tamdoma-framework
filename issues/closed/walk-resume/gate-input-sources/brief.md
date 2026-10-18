# Brief: gate-input-sources

## What
Every gate placeholder has a binding source on every route and phase the gate runs on: a required input of the receiving procedure, a typed output the dispatch carries, or a derived binding such as `dist_root`. design-create-design-system's token-contrast gate runs per route on that route's one tokens file and fails when the file is missing. dev-build-astro routes whose gates bind the build root require that field at handoff validation.

## Why
token-contrast binds `design_system_path`, which only the targeted route supplies, so every create run fails unbound and blocks the next skill, and when it does bind it passes even with no tokens file (#262). A dev-build-astro handoff without `project_path` passes validation and then every gate fails unbound (#240 item 3).

## Done-criteria
1. A default-route design-create-design-system run whose `output_path/tokens.yaml` meets contrast passes token-contrast with no `design_system_path` in its handoff, and the next design skill is admitted.
2. On that route, a missing `output_path/tokens.yaml` or one failing contrast fails token-contrast naming that file, even when another route's tokens file exists.
3. The satellite route checks only `output_path/05-design-system/tokens.yaml`, and the targeted route only its bound `design_system_path`, with the same pass and fail behavior.
4. A dev-build-astro handoff for a route whose gates bind the build root, missing that field, is refused at handoff validation naming the field, before any work.
5. The framework's own tests show that every placeholder of every shipped gate has a binding source on every route and phase the gate runs on, reading the gate files and skill contracts, and a planted gate with an unbound placeholder on one route makes them fail.
