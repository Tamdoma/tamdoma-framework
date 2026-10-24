# Intake: declined-guide-publish

## Scope

arch-create-analytics-config implementation guide template, declined branch.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#296
- Operator: 2026-10-19 autopilot switch-on (door pane wA:pMT)

## Source: Tamdoma/tamdoma-framework#296

# arch-create-analytics-config declined GTM import guide has no publish step for a normal client

Source: Tamdoma/tamdoma-framework#296
URL: https://github.com/Tamdoma/tamdoma-framework/issues/296

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

From code reading on 2026-10-17 at main d8815709c (not run). The general "Loading gtm-container-import.json" steps in `.claude/skills/arch-create-analytics-config/kit/templates/implementation-guide.md.j2:71-79` end at step 6, "Review the preview before confirming", with no publish step. Publishing appears only at `:86`, inside the offer-specific bullets tied to `{offer_slug}` ("... and the workspace is published"). `subroutines/apply/declined-import.md:154-164` (Step 6) records that no API calls were made and that `gtm-container-import.json` "was generated for manual import via the Tag Manager console". It adds no publish instruction for a normal, non-offer client.

## Location

arch-create-analytics-config, declined branch of the analytics apply/decline election: the rendered `implementation-guide.md` deliverable (`kit/templates/implementation-guide.md.j2`) and `subroutines/apply/declined-import.md`.

## Reproduction

Not run. Read the "Loading gtm-container-import.json" section of `kit/templates/implementation-guide.md.j2` (:69-88) for a client with no `offer_slug`. The numbered steps end at reviewing the import preview.

## Expected behavior

The general declined guide ends with a numbered step to publish the imported workspace changes in the intended container, checking that the container's public ID matches the site's saved GTM ID. Offer-specific evidence steps stay separate.

## Urgency

Medium. In Google Tag Manager, imported workspace changes stay inactive until published. A client who follows the declined guide exactly ends with tags that never fire, on every declined-branch site. A mistyped container ID is also never caught on the declined branch, because it makes no Google call. Workaround: the operator tells the client to publish.

## Suspected cause

The publish step was written only into the offer-specific evidence bullets, so the general declined path inherits no publish instruction. The analytics-apply-declined chart's greenfield-ids decision (2026-10-17) leaves new containers unpublished at intake, so publication now happens only at apply or after this manual import, which makes the missing step the only remaining point of publication on the declined branch.
Whose view: agent (slot B's focused check, `issues/chart/analytics-apply-declined/slots/greenfield-final-check-B.md` F2), confirmed by reading the template lines. Filed separately by operator choice (1b) on 2026-10-17.
Files read: `.claude/skills/arch-create-analytics-config/kit/templates/implementation-guide.md.j2` (:55-88), `.claude/skills/arch-create-analytics-config/subroutines/apply/declined-import.md` (:150-166). Template mapping per `kit/templates/README.md:21` and `SKILL.md:144`.
Not inspected: the rendered guide of a real declined run, whether another declined deliverable tells the client to publish, and the step that renders the template. A rendered guide or client-facing deliverable that already says "publish" on the general path would disprove this.
Related reports: none found. Searched Tamdoma/tamdoma-framework, state all: `--author @me --search "created:>=2026-10-15"` limit 40 (5 results, none about this guide), and `--search "declined import publish"` limit 8 (no results).

## Source: operator 2026-10-19 autopilot

d3 yes | d4 check first | For all the rest, tell me exactly what you need, so I can turn on autopilot mode after I give you what you need.

d1 - yes, slot B (already active pane here in your tab in herdr) | d2 - your order | d5 - skip | 2 - you have it in .env, email = ijuras@gmail.com, formspark = what do you need from formspark, exactly? | botpoison = It's in .env | client stuck = i don't know, test | project stuck = none, I don't think but find out | 3 |

d6 yes | d7 drop | autopilot on

"your order" refers to A's proposed order: C1 (#306-309), C4 (#303, #305), C2 (#302, #304), C6 (#311), C5 (#300), C9 (#299), C7 (#301), C8 (#312), C3 (#310), C10 (#296). Consultant B resolved by A to pane wA:pMS (codex), the active consultant pane in A's tab used as B in earlier charts.

## Agent findings

Confirmed by reading on 2026-10-20 at 97750ad18 (A,B): the general steps end at step 6, publish appears only in the offer after-export bullet, and `Target container:` uses the API `{container_id}` while the site's saved ID is the public `{analytics_public_id_value}`. The guide is model-written from the template (`write-deliverables.md` Step 6). Decisions: [forks/guide-publish-step.md](forks/guide-publish-step.md).
