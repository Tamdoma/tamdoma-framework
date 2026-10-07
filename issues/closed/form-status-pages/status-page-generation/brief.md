# Brief: status-page-generation

## What
Page-assembly finalize generates the form success and error pages from the project itself:
- The project's layout, required props, locale, main landmark and existing status component.
- Copy from the page data file.

The byte-copy of kit pages ends. One small shared lead script keeps the lead and thank-you behavior:
- Lead once per form and session.
- Query cleanup.
- No lead on a direct visit.
- Transport from the resolved analytics config, even when consent defers loading.
- Attribution from the actual submission, with no first-form default on shared status paths.

Further rules:
- The layout owns robots meta, and status pages request noindex through it.
- A project-owned status page is not overwritten. It is checked for the required behavior and repaired through its owner.

## Why
#167: copied kit status pages break on projects whose layout needs extra props, a different main id or another language. A shared status path also attributes every lead to the first form.

## Done-criteria
1. A project whose layout requires an extra prop and uses a different main id builds generated success and error pages that use that layout, prop and main landmark.
2. A project in another locale gets status pages with localized copy from its page data.
3. With a shared status path, a submission from the second form is attributed to the second form. With distinct status paths, each form's lead is attributed to its own form.
4. The lead fires once per form and session through GTM, through GA4 direct, and not at all with no analytics. Under delayed consent it is sent after consent through the resolved transport. A reload or a direct visit sends no lead.
5. Status pages carry noindex through the layout's robots meta.
6. An existing project-owned status page is left in place. When it lacks the required lead behavior it is reported for repair by its owner.
7. These cases run against generated output, not the kit file, at the browser boundary.
