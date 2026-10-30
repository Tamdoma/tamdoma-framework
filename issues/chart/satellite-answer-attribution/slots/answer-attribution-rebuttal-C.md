# Rebuttal, slot C: answer-attribution (disagreements only)

## R1. Difference 2, host rule: B's reason answers a claim the rule does not make

B rejects the host rule because "strings cannot establish authorship". Correct, and the rule never tried to: authorship is closed by rules 1 and 2 checking property existence. The host rule guards the destination's other clause, the client site stops being bound. It compares parsed hosts on `url`/`sameAs`/`@id` fields only, so it is not the prose string scan B and I both reject for names.

Without it, the audit's field list exactly mirrors the renderer strip's field list (Answer `author`/`url`, `#answer-author`). A checker with the same allowlist as the producer cannot catch a new carrier: the next template that binds `client.primary_site` into any other node or property ships clean through both. That is the same blind-spot structure that let the current binding pass an audit that was looking at these pages all along.

Evidence: destination text in the fork's Carries ("the client expert and client site stop being bound automatically"), read 2026-10-29; expected behavior in INTAKE.md ("Satellite schema never carries client identity"), 2026-10-29; `[code]` grep over `arch-discover-page-schema/templates/`, 2026-10-29, `{{client.` tokens only in the two local_qa templates, so after Q1 no local_qa graph has a legitimate client-host carrier to false-positive on.

## R2. Difference 3, scope: package-only narrows coverage the audit already has

`networkQAChecks` today selects local_qa sites by `site_type` from config and reads their built dist. It has no package gate. Scoping the new rules to package sites therefore adds a gate, and because the old author-type check is deleted at the same time, a pooled local_qa site goes from checked (wrongly, but checked) to unchecked entirely. If no pooled local_qa dist exists, all-versions scope costs nothing. If one exists, it leaks the same client author the same way, and the halt's repair is the existing renderer upgrade route onto a package-era version.

Evidence: `[code]` `test-audit-satellite-network/scripts/audit-core.ts` `networkQAChecks` and `answerAuthorTypes`, inspected 2026-10-29 at HEAD `654f303d19`: selection by `config.sites` site_type, pages read from `siteDist(siteRoot)`, no site-package condition anywhere in the function.

## R3. Attribution correction: my collector widening was all local_qa page kinds, not question and about only

Merged Q3 records "on question and about pages (B,C)". My notes put rules 2 and 3 on any local_qa page kind, with the about page named only as the gap today. One walk over all local_qa dist pages serving all three rules is also the simpler collector: a per-kind split is a second field list to keep in step with the strip, which in `fillSchemaPayload` runs per page regardless of kind. If the walk cost over all pages is the objection, that belongs in the merged notes as B's cost claim, not as my position.

Evidence: `answer-attribution-C.md` Q3 Pick, rules 2 and 3 as written, 2026-10-29; `[code]` `dev-render-satellite/scripts/site-dist.ts` `fillSchemaPayload` called per page in `collectSources`, inspected 2026-10-29.
