# Form purpose source, Slot B final check

Date: 2026-10-09. Disagreements only. Framework paths below are relative to `/home/ivan/Work/infra/tamdoma/framework`.

## D1. CTAs alone cannot set the provisioned form list

Reading shared conversion goals in build prep is appropriate. I disagree that extracting its CTAs is sufficient to decide which provider resources exist. Client prose distinguishes outbound systems, downloads, repeated actions and actual website forms:

- `/home/ivan/Work/personal/MDConsultingNY/Soris Pain Vascular Institute/.spec/shared/business/goals/conversion.md:24-30` separates Tebra scheduling, a contact form, a PDF and online patient registration.
- `/home/ivan/Work/personal/MDConsultingNY/Nichole Runyon/.spec/shared/business/goals/conversion.md:5-20` includes a speaking inquiry form, speaker-kit capture, Calendly booking and newsletter capture. The supporting conversions are not confined to Primary/Secondary CTA headings.
- `/home/ivan/Work/personal/MDConsultingNY/Modern Medical Aesthetics/.spec/shared/business/goals/conversion.md:25-27` explicitly leaves embedded versus outbound versus staff-transcribed booking unresolved.

All inspected 2026-10-09. The analytics keyword table maps “consultation” to form_submission and “book” to cta_click (`.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md:120-137`, inspected 2026-10-09). It classifies tracking goals, not confirmed Formspark transports or distinct purposes. Do not reuse it as an allocation algorithm.

Amendment: prep interprets the full goals document, then reconciles candidate purposes with the consumed build's actual form-bearing compositions/components and selected transport. Deduplicate placements and CTA wording into the persisted scoped purpose key. Provision only confirmed Formspark purposes. Halt on an unresolved form binding before creating resources. Keep the proposed halt for a rendered form with no explicit purpose binding. This honors the operator's separate info-gathering phase without imposing a fixed Markdown format or turning every conversion into a form.

## D2. Shared goals need an explicit offer-specific binding

The inspected advertising blueprint uses shared `campaigns/brief.md` and `goals/conversion.md` as inputs, then produces project-specific landing copy and field mapping (`.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:452-465,488-514`, inspected 2026-10-09). It binds each walk to an offer at `:299`. I found no dedicated per-offer goals path in that blueprint or in the searched client `.spec` offer/campaign/landing-copy Markdown paths. That is a search limit, not proof no offer-specific requirements exist elsewhere.

Do not provision every shared goal for every offer. Prep must use the bound offer and its consumed campaign/copy/field-mapping artifacts to select the applicable purposes, preserving `offer/<slug>/<purpose>` isolation. Shared goals provide business intent, not an implicit identical inventory for all offers. Name this selection in the amendment and carry the exact keys in the page/subroutine handoff. No new per-offer goals file is needed merely to express that binding.

## D3. A notification address is not guaranteed by this source

One inspected file has an explicit Lead notification address (`/home/ivan/Work/personal/MDConsultingNY/Modern Medical Aesthetics/.spec/shared/business/goals/conversion.md:20-24`). Others do not: Vein Center Doctor's `conversion.md:18-25` in the same client root lists Email as a submitted field, and Glow by Elena Reitman MD's `conversion.md:1-29` describes opt-in and metrics without a notification recipient. All inspected 2026-10-09.

The same document can feed form settings when it names a confirmed lead recipient. The amendment must not imply every client already supplies one, or extract a customer's email field, “from” address or newsletter destination as that recipient. Carry the explicit recipient when present and leave missing or ambiguous routing to the form-settings fork's required-input decision before any notification setting is written. Do not invent a default.
