---
version: "1.0.0"
skill: dev-build-astro
purpose: Component-authoring guidance for the thin state — the 0-or-1-member rendering of a collection component whose component-map entry declares thin_form. Assembly is component-specific copy work, not byte-copyable code; the copyable parts are the note card markup and the stacking utilities.
---

# Thin-note pattern

A collection component (FAQ items, feature lists, testimonials, steps) renders its full form when it renders two or more members. When the count drops to 0 or 1 the full form — a grid of empty cards, an accordion holding nothing — is dead weight. A component whose `_component-map.json` entry declares `thin_form` replaces the full form with the thin form: a compact quiet rendering that reads as a note, not a skeleton of the real component.

The thin form is per-component assembly: the copy, the props and the branching differ per component kind. This document is the authoring guide. What copies verbatim is the note card markup (below) and the stacking utilities on the root.

## The count rule

Count the members the component renders across its collection props — the array items of `items`, `stats`, `steps`, `groups` and any other collection prop it iterates, summed. A `groups[]` prop counts its groups as members, never the nested `groups[].items` entries inside them. An absent or undefined prop counts 0.

- count 2 or more: render the full component, no thin markup anywhere
- count 1: render the thin form with `data-state="single"`
- count 0: render the thin form with `data-state="empty"`

## The own-root rule

Whatever form renders, the component's root element is its own literal `data-section` root carrying `id={sectionId}` (per `pattern-section-container.astro`). In the thin forms that root additionally carries `data-state`. The note form renders exactly one root element: a section whose `data-section` is `note` (the `comp-section-note` root name), with the card inside built from `<div>` elements — never a nested `<section>`, so verify-mockup-fidelity and the thin-state gate each see exactly one section root per composition section.

Components that declare `thin_form: "comp-section-note"` share one note-form implementation. Author a `SectionNote.astro` (`comp-section-note`) holding the root, the card and the prose fallback below, and have each declaring component delegate its thin branch to it — the way `CompFaq` delegates in the canonical example at the bottom.

## The note card markup

H2 left, markdown body right, one tinted card, ported from the walk's SectionNote. The structure copies verbatim; the card and typography classes come from the project's design system:

```astro
<div class="card card-tint grid gap-4 p-7 md:p-9 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-14 lg:px-12" data-animate>
  <h2 class="font-black text-primary-500 text-[1.5rem] lg:text-[1.75rem] leading-[1.2] tracking-[-.01em] [text-wrap:balance]">{heading}</h2>
  <div class="grid gap-3 text-role-body text-[1.0625rem] lg:text-[1.125rem] leading-[1.65] [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:mb-1 [&_h3]:font-bold [&_h3]:text-role-heading [&_h3]:text-[1.125rem] [&_h3]:leading-[1.3] [&_blockquote]:border-l-4 [&_blockquote]:border-primary-500 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote>p:first-of-type]:before:content-[open-quote] [&_blockquote>p:last-of-type]:after:content-[close-quote] [&_a]:font-bold [&_a]:text-role-link [&_a]:underline [&_a]:decoration-[1.5px] [&_a]:underline-offset-[3px] [&_a:hover]:decoration-2" set:html={md(copy)} />
</div>
```

The card is a `<div>`; the H2 is the section heading; the body cell renders the assembled thin copy as markdown. The `[&_h3]` rules matter: the FAQ copy shape puts the question inside the body as a heading (see copy rule).

## The copy rule

Thin copy is heading + intro + the single item's text, assembled per component kind. The heading renders as the card's H2; the intro, the item's copy and any trailing text join as blank-line-separated markdown and render as the card body.

Assembly is component-specific — every collection kind phrases its members differently:

- **FAQ** (canonical example): the one question becomes a markdown heading over its answer, `### ` + question + `\n\n` + answer, so the note reads as the question heading over the answer. Intro leads the body when present; outro trails it.
- **Labeled items** (features, trust signals): each member joins as `label + ': ' + value`, one paragraph.
- **Count 0**: only heading and intro remain — the note is the section introducing itself, which is why a heading-only writer section still renders a complete thin form.

Parts join with a blank line and drop empty strings, never with separators.

## The prose fallback

Thin copy does not always fit a card. When the assembled copy splits into more than one paragraph group — an intro plus a question, a question plus an outro — it reads as flowing prose, and the note renders as prose instead: same root, same `data-state`, but no card and no `data-thin-form` marker. Judge with `paragraphGroups(copy).length > 1` — `paragraphGroups` already exists in `kit/section-content.ts` and keeps lists and quotes with their paragraph while a heading keeps its paragraphs, so a one-question FAQ (intro line + question heading + answer) is exactly one group and stays a card.

```astro
const prose: boolean = paragraphGroups(copy).length > 1;
```

## The thin-form marker and stacking

Note-form roots carry `data-thin-form="note"` — only note-form roots, never the prose fallback and never an own-form thin root. The marker is what makes adjacent notes stack: two notes in a row read as one surface run, so a note-form root preceded by another note-form root drops its top padding and both sides unify onto the canvas surface. Because the composition can set a background inline on the root (`style={surfaceStyle(background)}`), the stacking utilities are important-marked — inline styles otherwise beat every utility.

The utilities are arbitrary-variant utilities selecting `[data-thin-form="note"]`, ported from the walk's `[[data-section=note]+&]:pt-0` and its variant.css surface remap. They live in the root's class list:

```
bg-surface-canvas py-10 lg:py-14
[[data-thin-form=note]+&]:pt-0
[[data-thin-form=note]+&]:bg-surface-canvas!
[&:has(+[data-thin-form=note])]:bg-surface-canvas!
[[data-thin-form=note]+&]:[--role-body:var(--surface-canvas-body)]!
[[data-thin-form=note]+&]:[--role-heading:var(--surface-canvas-heading)]!
[[data-thin-form=note]+&]:[--role-muted:var(--surface-canvas-muted)]!
[[data-thin-form=note]+&]:[--role-link:var(--surface-canvas-link)]!
[[data-thin-form=note]+&]:[--role-inverse:var(--surface-canvas-inverse)]!
[&:has(+[data-thin-form=note])]:[--role-body:var(--surface-canvas-body)]!
[&:has(+[data-thin-form=note])]:[--role-heading:var(--surface-canvas-heading)]!
[&:has(+[data-thin-form=note])]:[--role-muted:var(--surface-canvas-muted)]!
[&:has(+[data-thin-form=note])]:[--role-link:var(--surface-canvas-link)]!
[&:has(+[data-thin-form=note])]:[--role-inverse:var(--surface-canvas-inverse)]!
```

Read them as:

- `[[data-thin-form=note]+&]:pt-0` — this root, when it directly follows a note-form root, drops its top padding; the two notes close into one stack.
- `[[data-thin-form=note]+&]:bg-surface-canvas!` and `[&:has(+[data-thin-form=note])]:bg-surface-canvas!` — the successor root and the predecessor root both remap to the canvas surface, so the whole stack shares one surface whichever backgrounds the composition gave each section. `!` is required: the inline `style` background otherwise wins.
- The `[--role-*]` lines are the same remap for the role color variables (body, heading, muted, link, inverse) so text keeps canvas contrast on both halves of the stack. In the arbitrary-property form the important suffix goes after the closing bracket: `[--role-body:var(--surface-canvas-body)]!`. On a project without role variables they are inert.

Only `data-thin-form="note"` roots participate: a prose-fallback note keeps its own padding rhythm, and own-form thin roots never carry the marker, so stacking never reaches them.

## The own-form rule

A component whose `thin_form` is its own component-map ID (e.g. `comp-trust` declaring `thin_form: "comp-trust"`) renders its own thin layout inside its own root: the section head, the intro, and the one item's copy as prose. The root carries `data-state` (empty or single) but never `data-thin-form`, so it never joins a note stack — it keeps its own surface and its own rhythm, sitting beside stacked notes without being pulled onto theirs.

## Canonical example: the FAQ thin branch

The FAQ is the canonical copy-assembly shape. With `thin_form: "comp-section-note"` declared:

```astro
---
import SectionNote from './SectionNote.astro';

const questions: Question[] = items ?? [];
const count: number = questions.length;
const copy: string = [
  intro ?? '',
  ...questions.map((entry) => '### ' + entry.question + '\n\n' + entry.answer),
  outro ?? '',
].filter((part) => part.trim() !== '').join('\n\n');
---

{count <= 1 ? (
  <SectionNote sectionId={sectionId} heading={heading} copy={copy} state={count === 0 ? 'empty' : 'single'} background={background} />
) : (
  <section data-section="faq" id={sectionId} class="...">
    ...full accordion rendering...
  </section>
)}
```

One question renders the note form: heading question over its answer inside the tinted card. The same question plus an outro assembles two paragraph groups, so the prose fallback renders instead — `data-state` still present, no card, no `data-thin-form`. Three questions render the full accordion and no thin markup exists on the page.
