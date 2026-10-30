# Brief: contact-vendor-line

## What

`write-satellite-content/subroutines/targeted/page-kind-contact.md` tells the contact writer that the body names no form service or provider and describes no data collection, storage or privacy handling, beside its existing rule against no-form and delivery claims. The rule lives only in that file, so first writes and repairs of contact bodies receive it from one place.

## Why

#474: all five contact pages in one network told readers the form sends their text "through the Formspark form service" and "collects nothing else", one repeated idea that names the vendor. No brief names the vendor; `contact_form_fact` invites an explanation of form handling, a writer fills it from its own knowledge or from a previous page during repair, and nothing in the contact rules forbids it. Removing the topic removes both the vendor name and the repeated privacy line.

## Done-criteria

1. The instructions a contact page's writer receives, rendered through the batch writer's injected context for a contact unit in first-write mode and in repair mode, state that the body names no form service or provider and describes no data collection, storage or privacy handling; on the base commit they do not.
2. The same rendered instructions keep the existing `contact_form_fact` rule unchanged, and the contact brief's `contact_form_fact` value is unchanged.
