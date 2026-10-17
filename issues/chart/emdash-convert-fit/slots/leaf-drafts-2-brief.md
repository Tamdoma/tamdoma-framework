# Leaf draft review, round 2: emdash-convert-fit (2026-10-16)

Same rules as /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-convert-fit/slots/leaf-drafts-brief.md (read-only, exclude `.env*` from greps, main 35ac65ec9). Drafts are in /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/ecf-leaves/emdash-convert-fit and were corrected after round 1. Corrected lines carry slot tags such as (B), (B,C), (A,B,C).

Round 1 returns: B /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-convert-fit/slots/leaf-drafts-B.md (D1-D6), C /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-convert-fit/slots/leaf-drafts-C.md (D1-D2; its later sections were about workers-deploy-run leaves and are out of scope here).

Resolutions A applied:
- B D1 / C D1 (step record on refusal): C's wording taken. Criterion 1 allows one appended failure record in `.emdash/steps.jsonl`, earlier records stay; B's "outside recordStep" view is carried as a held disagreement in convert-fit-check design.md.
- B D2 / C D2 (inputs): analytics path dropped from the collector. One new required input, composition maps, on write-profile, launch-preflight (runner, CLI, doc) and spine.ts. No workspace input: the forms file is found from the deploy config path (workspace dir two levels above infrastructure/deploy.yaml, the layout offersYamlPathFor and specRootForConfig use, deploy-core.ts:1535-1541), through one extracted exported helper.
- B D3: route precedence written (SSR first; untemplated SSR kept; templated SSR, untemplated static and template-without-route are findings).
- B D4, D5, D6: export inventory owns the host file; criterion 5 proven in cache-response.test.ts and e2e.spec.ts; criterion 4 narrowed so the compiled CSP still applies on /_emdash.

## What to return
Slot B writes /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-convert-fit/slots/leaf-drafts-2-B.md: only whether each resolution above fixes your point, and any new problem the corrections created. Keep it short.
Slot C writes /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-convert-fit/slots/leaf-drafts-2-C.md: (1) your full implementer review of convert-route-families, project-block-rows and emdash-header-parity as asked in round 1, (2) whether the resolutions fix your D1 and D2, (3) any new problem the corrections created.
Disagreements only, each with evidence (file:line or a command and its output), numbered from D20 (B) and D30 (C). Write "No disagreements" where you accept.
