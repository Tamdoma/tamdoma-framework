# T1 and T5 kept mutation evidence

Overlay: final repaired spine and fixtures from a49ee6fc51 on an isolated Git worktree. Product code is unchanged except for the explicit temporary experiment. Each command runs the complete 147-case spine, without skips or name filters. Mutation paths and the command are in each kept log. Fixture bytes are restored in finally and checked by read-back. The interrupted business-validator run is excluded; its clearance record is kept separately.

Command per row: `bun test --timeout=30000 --reporter=junit --reporter-outfile=<plant XML> ./.claude/hooks/tests/ia-spine.test.ts`, through `akrogon run-check --name repair-plant-<id>` after the declared setup.

| Plant | Exact mutation | Complete cases | Failing cases | First failing case | Kept check result |
|---|---|---:|---:|---|---|
| P1 | Business-info Buffalo item place_id -> planted-invalid-place-id. | 147 | 3 | Buffalo: recordings plus confirmation write three offices and the check passes (criteria 1, 4, 9) | `check repair-plant-P1: 1 check-repair-plant-P1-1796413275169-804381.log` |
| P2 | Remove keyword ant control from all three Buffalo keyword-ideas result lists. | 147 | 16 | Buffalo recording: every head term is a provider term or the office city phrase, naming the office city once, at the highest candidate volume [kig-c1] | `check repair-plant-P2: 1 check-repair-plant-P2-1796413293928-828237.log` |
| P3 | Add stray_key: true to the first saved Buffalo read. | 147 | 70 | every committed reads plan, report and saved read passes its strict reader | `check repair-plant-P3: 1 check-repair-plant-P3-1796413305504-838247.log` |
| P4 | Set the first committed Buffalo IA page-plan keyword to planted-invalid-keyword. | 147 | 1 | [ia-c1] Buffalo: merges follow the bands, every merge is named with its reason, and the plan, page-plan and duplicate checks pass on the recording (criterion 1) | `check repair-plant-P4: 1 check-repair-plant-P4-1796413325730-844262.log` |
| P5 | Flip usable on the first Buffalo evidence digest. | 147 | 12 | every committed SEO plan passes check-seo-plan.ts against the replayed wireframes | `check repair-plant-P5: 1 check-repair-plant-P5-1796413345406-854639.log` |
| P6 | Set the first service sidecar section resolution_brief to Planted changed section brief. | 147 | 12 | every committed SEO plan passes check-seo-plan.ts against the replayed wireframes | `check repair-plant-P6: 1 check-repair-plant-P6-1796413366234-865575.log` |
| P7 | Remove the first Quick Reference data row from Buffalo meta-mapping.md. | 147 | 15 | every committed SEO plan passes check-seo-plan.ts against the replayed wireframes | `check repair-plant-P7: 1 check-repair-plant-P7-1796413385641-878064.log` |
| P8 | Remove the first e2e-c2 runtime unit-spec file immediately after e2eSpecs creates it, before carry. | 147 | 1 | [e2e-c2] a withheld service page added back to the plan reaches a page brief and a unit spec, and voids only the write-content units whose inputs changed | `check repair-plant-P8: 1 check-repair-plant-P8-1796413405466-887921.log` |
| Vbusiness-invalid | Set the first GBP office office_type to planted-invalid-type. | 147 | 40 | the business facts of every case pass check-business-facts.ts | `check repair-plant-Vbusiness-invalid-retry: 1 check-repair-plant-Vbusiness-invalid-retry-1796413613610-998478.log` |
| Vgroups | Add stray_key: true to Buffalo groups.yaml. | 147 | 16 | every committed phrases run passes check-groups.ts | `check repair-plant-Vgroups: 1 check-repair-plant-Vgroups-1796413445555-911383.log` |
| Vpage | Add stray_key: true to the first Buffalo page-plan route. | 147 | 15 | every committed page plan parses strict and carries its stamp | `check repair-plant-Vpage: 1 check-repair-plant-Vpage-1796413469846-921978.log` |
| Vevidence | Add stray_key: true to Buffalo digests.yaml. | 147 | 44 | every committed evidence set passes check-evidence.ts | `check repair-plant-Vevidence: 1 check-repair-plant-Vevidence-1796413485507-953549.log` |
| Vprep | Add stray_key: true to the ecommerce scope. | 147 | 8 | the wireframe prep gates accept the committed ecommerce inputs on a scratch copy | `check repair-plant-Vprep: 1 check-repair-plant-Vprep-1796413506021-965390.log` |

## Refusal outcomes and restored folds

The green full spine executes the existing deliberate-invalid-input matrices: stage-1 confirmation/overwrite refusal, kig-c1/c8/c11 and mr-c2 keyword refusals, raw-page tamper/CAPTCHA/superseded reads, ia-c13/c14 and gsp-c1 page-plan refusals, we-c2/c3a/c8 evidence refusals, wf-c2/c4/c11/c12/c13 and wf-p3 wireframe gate/override/waiver refusals, seo-c2/c7/c8 refusals, wcp-c2 and wfu-c4 carry refusals. Each constructs its invalid copy in the existing case and asserts the refusal and applicable no-write behavior. The full case names/statuses are in t2-final.xml.

F2 additionally disables AREA_SECTION_MISSING in the real gate: old spine green, restored refusal red, real gate green. F3 makes report-reads overwrite drifted saved-read pages: old assertion set green, folded byte-preservation assertion red, real builder green. Exact kept logs are in review-B.md.

## Limited probe

`repair-plant-Vbusiness` adds an unknown GBP root key. That parser permits extra root keys, so only stage-1 equality fails. This probe does not prove business-validator refusal. The invalid office_type experiment above supplies that proof, with the first validator failing FIELD_INVALID. No schema or validator was changed.

## Green restoration

`check repair-plants-restored-green: 0 check-repair-plants-restored-green-1796413526884-977081.log`: 147 pass, zero failures, 11,105 expects, 20.69 seconds. The business enum retry also restores its one fixture byte-exactly; the independent current-branch final run and verification are green.
