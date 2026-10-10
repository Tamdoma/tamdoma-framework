# Systems review brief, slot B: is the planned Formspark system too complicated?
Edit nothing but the return file. Independent view; A writes its own blind.

Operator question (2026-10-10, verbatim): "Can this be simplified into one or two subroutines? Just asking. Is the whole particular system too complicated? Will it waste unnecessary tokens? Think about it from the perspective of a systems thinker? Analyze the stock and flow, and see if the reinforcing loops reinforce bad outcomes (simplicity, speed, cost, quality) and whether the balancing loops targets are wrong." Follow-up: "not just subroutines, but everything else around it, while still adhering to the framework structure."

Read: INTAKE.md, CHART.md, needs.md, proofs.md (live results 2026-10-10), and Taken sections of every file in ../forks/. All under /home/ivan/Work/infra/tamdoma/framework/issues/chart/formspark-api/.
Inspect the current surfaces the design touches: .claude/skills/dev-build-astro/SKILL.md (prep list), subroutines/prep/offer-reservation.md, subroutines/phases/page-assembly.md, finalize steps writing forms.yaml, _shared/subroutines/forms/formspark.md, _shared/subroutines/validation/form-integration.md, _shared/schemas/forms-config.md, _shared/libraries/formspark/INDEX.md, integrations/portal (as the integration pattern), integrations/_runner.ts.

Current planned design (shown to operator 2026-10-10):
1. New prep subroutine dev-build-astro prep/forms-provision: agent reads goals/conversion.md, decides form list (keys site/contact, offer/<slug>/<purpose>) and recipients, halts on unclear purpose or missing recipient, then runs the integration.
2. New code integrations/formspark with subcommands doctor (token, paid, room), provision (create missing, apply settings, read back, write formspark.yaml entries protection: pending), readback (after operator Botpoison paste: PATCH BOTPOISON, read back, mark ready).
3. Build halts in prep until operator pastes Botpoison secret per new form; pages wire only ready entries.
4. Existing forms/formspark changed to read form_id + public key from /.spec/shared/business/integrations/formspark.yaml by key, replacing form-access-key.txt in 6 callers.
5. Finalize still writes forms.yaml; validator/schema aligned to route + action; drift between desired settings and read-back halts.
6. Proof: API read-back, deterministic browser tests, real dispatch on 5 blueprints, no live submissions.

Deliver, with file:line evidence and outside sources where used:
- Stocks and flows: what accumulates (files, forms, entries, halts, operator interrupts, tokens), what fills and drains them.
- Reinforcing loops that feed bad outcomes on simplicity, speed, cost or quality.
- Balancing loops whose target is wrong or whose delay is harmful.
- Simplifications that remove a whole part (fewer pieces, fewer files, fewer halts, fewer tokens) while staying inside framework structure (skills, subroutines, integrations, schemas, validators). For each: what it removes, what it could break, and whether it reopens a Taken decision (name it).
- Your verdict: too complicated or not, in one paragraph.
Return to: /home/ivan/Work/infra/tamdoma/framework/issues/chart/formspark-api/slots/system-review-B.md
