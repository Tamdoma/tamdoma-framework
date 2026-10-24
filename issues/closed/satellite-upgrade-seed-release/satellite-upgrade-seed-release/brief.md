# Brief: satellite-upgrade-seed-release

## What

In `ensureNetworkAssignments`, one protection rule serves both the pair dedupe and the profile dedupe: a built `source=seed` site that is a render target and listed in the `renderer_upgrade` is releasable like an unbuilt seed. Review and fixture records, built sites outside the selected upgrade targets and untouched peers stay protected from duplicate release; existing target migration, missing-profile allocation and unbuilt seed release are unchanged. (A,B) The surviving protected-collision halt names the colliding sites and the upgrade route.

## Why

Tamdoma/tamdoma-framework#365: networks built before the assignment prepass hold duplicate pairs on built sites. Built sites are always protected, so every render, repair and full-network upgrade halts `VARIANT_ASSIGNMENT_INVALID protected sites X and Y share ...`, and no supported route frees them.

## Done-criteria

1. A network whose built seed sites share hero x columns pairs, header_nav x footer pairs and profiles reaches distinct pairs and profiles when every site is rendered under a `renderer_upgrade` listing them, both to the version they are already pinned to and to a newer one: no halt, each collision keeps one holder and the other colliding targets get fresh draws, and dimensions without a collision keep their values.
2. Review and fixture holders, built holders outside the selected upgrade targets, and untouched peers never lose a recorded pair or profile through duplicate release and win against releasable targets; untouched peers keep their file bytes; existing target migration, missing-profile allocation and unbuilt seed release still work; two protected holders sharing a pair or profile still halt `VARIANT_ASSIGNMENT_INVALID`, and the message names both sites and the `renderer_upgrade` route. (A,B)
3. Insufficient hero x columns or header_nav x footer capacity halts `VARIANT_SPREAD_EXHAUSTED` and insufficient eligible profile capacity halts `VARIANT_PROFILE_SPREAD_EXHAUSTED`, each before any assignment write, and a rerun with the same upgrade after success writes no assignment file. (A,B)
