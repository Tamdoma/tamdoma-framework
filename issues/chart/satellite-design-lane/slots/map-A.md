# Slot A opening map (independent, written before reading map-B.md)

Systemic cause across most reports: one fact held by two authorities that drift. Fix by deleting the second authority, not by reconciling the two.

1. Artifact coordinates (#429, #439): unit-outcomes.ts unitPathOf (:241-256) guesses rebasing from absoluteness; evaluateUnits hashes item spec_path (:489,:537), revisionsMatch hashes manifest spec_path (:646-661). One resolver, manifest is authority. Delete the absolute-string heuristic.
2. Attempt identity (#433): design-prep.ts:214 fixed plan-1, :256 no cycle. Identity from generation. Keep log-collision guard.
3. Directions contract (#432): design-prep.ts:353 existence only, :524 `?? {}`. Reuse check-homepage-directions; delete the default.
4. Renderer target (#427, #431): render-sites.ts:185-206 resolves per site from upgrade file, then build record; check-chrome-set.ts:43-46 consumes it before design-prep.ts:375/:565 writes it. The step that moves a site's target must bring its chrome to that shape in the same step. Pins stay (operator decision, renderer-package-cutover design.md:16-19).
5. Client link (#436): site-design.ts allows client_link but nothing requires it; audit-core.ts:1162 raises it only after build. Put the rule in the renderer path check-site-design already runs.
6. Contact copy (#440): page-kind-contact.md has no form wording; site-design.ts:155 requires a form. Writer input states the form.
7. Measurement (#435): page-measure.mjs:251-274 pooled selectors; site-package-render.ts:157 emits `details.site-menu > ul`.
8. Review routing (#437): verify-rendered-review.ts:384-392 throws on page_content before variety merge.
9. Photos (#417, #423): site-dist.ts ~609 hero-background-only derivatives; render-page.ts:172-190 photoImg no srcset.
10. Progression evidence (#424, #426, #444, #430, #445): replay accepts only handback; test-verify result DONE whatever the verdict (SKILL.md:235), skill-completion.ts never reads the verdict; hardBreakReplaced compares launcher skill; SKIP needs a completion gate; business record lane create-only.
11. Local verify (#419, #420, #425): base only from env/arg; CRLF list parses empty via `?? ""` (build-disavow.ts:113); unquoted absolute path in fixture scripts. This checkout itself has w/crlf files (git ls-files --eol).
12. Parsers (#428, #438): punctuation split (verify-network.ts:1147); indentation state machine writing a status projection the outcome store already owns (batch-lane.ts:620-656, 19 docs read manifest status).
13. Template images (#441, #442): census not passed; template slots pool-only.
14. EmDash convert (#443): kit replacement narrower than live site; plus 3 cf-setup defects.
15. Superseded on main: #404 (dcf95e7bf P1-only site reviews), #416 (e3cef45a3 pooled path retired; package logo sized), #418 (68bfa1e19 package validator rejects hex roles). #434: no actor evidence.

Removal candidates: manifest status projection + sync (#438); unitPathOf heuristic; `?? {}`/`?? ""` defaults; replay-only terminal rule; DONE-whatever-verdict rule; raw launcher-skill equality.
