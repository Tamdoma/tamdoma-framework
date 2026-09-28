### F1. X4 drops two parts of #101.
The merged row records only route pairing. X4 must also own content references counted as paragraphs and omitted SECONDARY copy. `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts:78-83` collects literal `content` strings and otherwise follows `blocks`. Fixing the route map alone leaves these failures intact.

### F2. Question 3 needs a combined option.
I would replace 3a with agreement between declared indexability intent and every built page. Built noindex alone does not distinguish intentional exclusion from an accidental rendering defect. An intent flag alone does not prove the output agrees. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:450-456,769-780` currently enforces sitemap presence at both stages. Its replacement must check both sources and record the justified omission. Reuse the intent artifact reported in #102 rather than introduce another flag.

### F3. X2 closes #88's material fork without resolving it.
The seed reports a successful local workaround. That is not proof that sentence variance should remain a blocking quality rule. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:840-846` still calculates whole-page variance and halts outside the configured band. Restore the question: retain a blocker on identified prose with calibration, or remove the variance blocker and leave prose quality to agent review? I prefer removal unless evidence supports the band. The proposed split repairs segmentation only.

### F4. Question 2 misattributes the architecture choice to B.
I preferred explicit route-to-source evidence over inferred imports for #98. I did not choose independent consumer implementations over a shared map. `.claude/skills/cast-draft-changelog/scripts/link-check.ts:38-51` needs changed-source evidence. `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/route-pairing.ts:15-29,61-68` needs full route identity. State those different requirements before deciding whether one producer contract serves both. Remove the B attribution from 2b.

### F5. #90 item 3 is fixed, not merely a v1 path.
`.claude/skills/test-audit-satellite-network/subroutines/validation/preflight.md:12-19` now requires `site_root` only for per-site mode. Its network-comparison subroutine requires only `network_config_path`. The script agrees at `scripts/audit-core.ts:344-353`. Mark item 3 fixed by the mode-specific input contract. It does not await legacy retirement.
