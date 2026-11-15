# Chart: dataforseo-integration

## Destination

Skills call DataForSEO through `bun run integration dataforseo <command>`, an integration at `integrations/dataforseo/` built on the integration contract, which writes live Google results, page content and business data into a caller's folder with a cost record and a cost stop. Its two credential names sit in the root `.env.example`, and the whole `.env.example` is tidied one section per service, keeping every key and every quick how-to. Opening map: issues/chart/serp-wireframing/slots/map-merged.md, section "dataforseo integration forks" (A,B,C,D).

Route: lifecycle (direct refused: the integration leaf needs `inputs` and `grants`)

## Forks taken

- [Signposts](forks/signposts.md): copy; original in serp-wireframing
- [Integration shape](forks/integration-shape.md): credentials pair; no sandbox on commands; `--input` list commands with field schema; per-run `--out` inside the caller's `deliverable_dir`; fingerprint reuse; live; retry with `cost: null`; required `--max-cost`; $50 dashboard limit (operator, pending)
- [env-example-format](forks/env-example-format.md): one section per service, `What: where.` comments, closed removal list with four-part proof, EmDash token comment, DataForSEO entry with the config, 4-line top note, side findings filed

## Open forks

none

## Fog

none

## Off route

- Filed 2026-11-14 from env-example-format (operator 8a): Tamdoma/tamdoma-framework#636 emdash-env.template placeholder values; #637 `EMDASH_ADMIN_PASSKEY` missing from `.env.example`; #638 Lens partner-key command list; #639 `<LABEL>_` note vs registry.

## Pending steps

none

## Handoff

- Review 2026-11-14, operator reply verbatim: "1a | 2a". Grant for `dataforseo-commands`: at most $0.25 total DataForSEO spend. Tree: issues/open/dataforseo-integration/ (ISSUE.md; dataforseo-commands; env-example-tidy blocked-by dataforseo-commands), sources none, seats from machine config. `akrogon preflight` exit 0, `akrogon status` valid. Charting proofs P1-P7 in forks/integration-shape.md, spend $0.00955 of N2.
- Still pending outside this chart: N9 ($50 daily limit; account showed 1000 on 2026-11-14), N8 (client project `.env`).

## Consultants

- Restarted 2026-11-14 for this chart before its first fork exchange: B t1vp (codex gpt-6.1-terra high), C t1vq (pi meta/muse-wonder-full-1.0-contributor high), D t1vr (claude claude-fable-5-2 high), `AKROGON_HOME=<scratchpad>/akrogon-home-fw2`. The 2026-11-14 slot D consult on N7 was asked by the operator as a side question, not a fork exchange, and ran without a restart.

## Mode record

- mode 2026-11-14T09:44:55Z t1tm /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/ffa05681-82c6-46f2-a5c4-d0d360b02322.jsonl: manual (session mode, set in serp-wireframing)

Handed off 2026-11-14
