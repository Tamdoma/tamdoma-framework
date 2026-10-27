# Intake: leaf-rework

## Scope

Cut fix rounds and failed leaves in the leaf lifecycle by 20 to 50%, measured on existing logs. Destination repo (framework, akrogon or both) is decided by the map.

## Provenance

- Operator: 2026-10-26 chart-issues door message, pane wA:pMT

## Source: operator 2026-10-26

open the AI-work chart on fix rounds and failed leaves.

## Agent findings

From `issues/chart/verify-core-waves` (A, 2026-10-26): since 10-14, 265 leaves reached merge; check.fix visits mean 1.21 (93 with 0, 93 with 1, 79 with 2+); 86 of 265 needed 2+ merge visits; 37 of 265 visited `failed` (78 failed transitions, `issues/log.jsonl` `failure` field, mostly cause `blocked` with criterion-specific reasons). Tests are no longer the main wall cost; agent phases are.
