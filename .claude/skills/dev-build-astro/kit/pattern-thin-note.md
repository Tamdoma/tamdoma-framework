---
version: "1.2.0"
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

Every form — full, note thin, prose thin — renders inside the component's OWN literal `data-section` root carrying `id={sectionId}` (per `pattern-section-container.astro`). A thin FAQ root is `data-section="faq"`, never `data-section="note"`; capture reads `(data-section, data-state)` pairs as section identity, so a thin root that changed keys would stop being the faq section. The thin forms add `data-state` on that same root, and the note form adds `data-thin-form="note"` on it too.

One component file renders exactly one root element. Two enforcement lanes demand it:

- verify-mockup-fidelity rejects duplicate `data-section` keys anywhere in the components tree — including two same-key literals in ONE file. A thin branch that rendered a second root element beside the full-form root duplicates the key even though only one renders, and the build fails the gate.
- A separate root-owning note component cannot exist either: capture reads `(data-section, data-state)` pairs as section identity, so a `data-section="note"` root is a note section, not the faq/features/trust section that thinned — and the moment two sections thin side by side (the exact stacking scenario) the page carries duplicate `note` keys, the same duplication fidelity rejects.

So the thin branch is never a second root and never a delegate that owns a root. The shareable unit is the INNER markup: author the shared note card under a distinct name — `NoteCard.astro` — as a `<div>` card or prose container with no `data-section`, no `<section>` element and no `id`, and have each declaring component render it inside its own root when the thin note form engages, the way `CompFaq` does in the canonical example at the bottom.

The shared card is NOT `comp-section-note`. The canonical `comp-section-note` is a standalone bindable component with its own `data-section="note"` section root and its own `{heading, body}` prop contract — compositions bind it directly for `section-intro` members, and it renders as a section of its own. The note form named by `thin_form: "comp-section-note"` does not render that component: the thin form of a thinned collection component is inner markup inside the collection component's own root, and it lives in `NoteCard.astro`. Both coexist in one project — thin faq/features notes render beside a standalone comp-section-note — and authoring `NoteCard` never touches the standalone component.

## The note card markup

H2 left, markdown body right, one tinted card, ported from the walk's note card. The card is inner markup only — the component's own root already carries the section identity. The structure copies verbatim into `NoteCard.astro`; the card and typography classes come from the project's design system:

```astro
<div class="card card-tint grid gap-4 p-7 md:p-9 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-14 lg:px-12" data-animate>
  <h2 class="font-black text-primary-500 text-[1.5rem] lg:text-[1.75rem] leading-[1.2] tracking-[-.01em] [text-wrap:balance]">{heading}</h2>
  <div class="grid gap-3 text-role-body text-[1.0625rem] lg:text-[1.125rem] leading-[1.65] [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:mb-1 [&_h3]:font-bold [&_h3]:text-role-heading [&_h3]:text-[1.125rem] [&_h3]:leading-[1.3] [&_blockquote]:border-l-4 [&_blockquote]:border-primary-500 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote>p:first-of-type]:before:content-[open-quote] [&_blockquote>p:last-of-type]:after:content-[close-quote] [&_a]:font-bold [&_a]:text-role-link [&_a]:underline [&_a]:decoration-[1.5px] [&_a]:underline-offset-[3px] [&_a:hover]:decoration-2" set:html={md(copy)} />
</div>
```

The card is a `<div>`; the H2 is the section heading passed in by the declaring component; the body cell renders the assembled thin copy as markdown. The `[&_h3]` rules matter: the FAQ copy shape puts the question inside the body as a heading (see copy rule).

## The copy rule

Thin copy is heading + intro + the single item's text, assembled per component kind. The heading renders as the card's H2; the intro, the item's copy and any trailing text join as blank-line-separated markdown and render as the card body.

Assembly is component-specific — every collection kind phrases its members differently:

- **FAQ** (canonical example): the one question becomes a markdown heading over its answer, `### ` + question + `\n\n` + answer, so the note reads as the question heading over the answer. Intro leads the body when present; outro trails it.
- **Labeled items** (features, trust signals): the member joins as a markdown heading over its value, `### ` + label + `\n\n` + value — a heading, so the grouping rules below treat it the same way as a FAQ question.
- **Count 0**: only heading and intro remain — the note is the section introducing itself, which is why a heading-only writer section still renders a complete thin form.

Render each item as a `###` heading over its text. Parts join with a blank line and drop empty strings, never with separators.

## The prose fallback

Thin copy does not always fit a card. When the assembled copy splits into more than one paragraph group it reads as flowing prose, and the component renders the thin state as prose instead: same root, same `data-state`, but no card, no `data-thin-form` marker and none of the stacking utilities. Judge with `paragraphGroups(copy).length > 1` — `paragraphGroups` already exists in `kit/section-content.ts`:

```astro
const prose: boolean = thin && paragraphGroups(copy).length > 1;
```

The helper's merge rules decide everything, so know them exactly:

- Lists, tables and quotes stay with the paragraph before them — they never start a group.
- A heading starts a group and keeps everything under it: the paragraphs below it AND a plain trailing outro line. A FAQ outro therefore never creates a second group.
- The first heading also joins a single plain intro line before it: one plain prose unit ahead of the item heading merges into the heading's group.

The shapes that follow:

- A one-question FAQ — one intro line + `###` question + answer + a plain outro line — is exactly ONE group and stays a card, intro and outro included. "An intro plus a question" and "a question plus an outro" are not multi-group shapes.
- The prose fallback engages only when the assembled copy forms two or more groups: a multi-paragraph intro (plain paragraphs never merge with each other), or more than one plain prose line ahead of the item heading (the first heading joins only the single unit directly before it, and only when that unit is plain prose).

## The thin-form marker and stacking

Note-form roots — and only note-form roots — carry `data-thin-form="note"` on the component's own root element, alongside `data-state`. Never the prose fallback, never an own-form thin root. The marker is what makes adjacent notes stack: two notes in a row read as one surface run, so a note-form root preceded by another note-form root drops its top padding and both sides unify onto the canvas surface. The composition applies the surface inline with role variables — `surfaceStyle` writes both the background and all five `--role-*` foreground variables as inline styles on the root — so the pair overrides background AND foreground roles, and every stacking utility is important-marked because inline styles otherwise beat every utility.

The utilities are arbitrary-variant utilities selecting `[data-thin-form="note"]`, ported from the walk's stacking CSS. They join the root's class list ONLY on the note-form branch — never on the prose fallback, never on the full form, never on an own-form thin. Copies verbatim:

```
[[data-thin-form=note]+&]:pt-0
[[data-thin-form=note]+&]:bg-surface-canvas!
[[data-thin-form=note]+&]:[--role-body:var(--surface-canvas-body)]!
[[data-thin-form=note]+&]:[--role-heading:var(--surface-canvas-heading)]!
[[data-thin-form=note]+&]:[--role-muted:var(--surface-canvas-muted)]!
[[data-thin-form=note]+&]:[--role-link:var(--surface-canvas-link)]!
[[data-thin-form=note]+&]:[--role-inverse:var(--surface-canvas-inverse)]!
[&:has(+[data-thin-form=note])]:bg-surface-canvas!
[&:has(+[data-thin-form=note])]:[--role-body:var(--surface-canvas-body)]!
[&:has(+[data-thin-form=note])]:[--role-heading:var(--surface-canvas-heading)]!
[&:has(+[data-thin-form=note])]:[--role-muted:var(--surface-canvas-muted)]!
[&:has(+[data-thin-form=note])]:[--role-link:var(--surface-canvas-link)]!
[&:has(+[data-thin-form=note])]:[--role-inverse:var(--surface-canvas-inverse)]!
```

Read them as:

- `[[data-thin-form=note]+&]:pt-0` — this root, when it directly follows a note-form root, drops its top padding; the two notes close into one stack.
- `[[data-thin-form=note]+&]:bg-surface-canvas!` and `[&:has(+[data-thin-form=note])]:bg-surface-canvas!` — the successor root and the predecessor root both remap to the canvas surface, so the whole stack shares one surface whichever backgrounds the composition gave each section. `!` is required: the inline `style` background otherwise wins.
- The ten `[--role-*]` lines are the same remap for the role color variables (body, heading, muted, link, inverse) — five on the successor root and five on the predecessor root — so the first note in the stack moves to the canvas foreground too, not only its successor. Both remaps are required: `surfaceStyle` sets the role variables inline, so a background-only override leaves the first note rendering its old surface's foreground (white panel text) on the new light canvas. In the arbitrary-property form the important suffix goes after the closing bracket: `[--role-body:var(--surface-canvas-body)]!`. On a project without role variables they are inert.

Because the utilities exist only on roots that carry the marker, only notes ever join a stack: a prose-fallback root never carries them, so the `[&:has(+[data-thin-form=note])]` variant has nothing to select on it — it keeps its own padding rhythm and its own surface even when a note follows it.

## The own-form rule

A component whose `thin_form` is its own component-map ID (e.g. `comp-trust` declaring `thin_form: "comp-trust"`) renders its own thin layout inside its own root: the section head, the intro, and the one item's copy as prose. The root carries `data-state` (empty or single) but never `data-thin-form` and none of the stacking utilities, so it never joins a note stack — it keeps its own surface and its own rhythm, sitting beside stacked notes without being pulled onto theirs.

## Canonical example: the FAQ thin branch

The FAQ is the canonical copy-assembly shape. With `thin_form: "comp-section-note"` declared in the component map, the declaring component renders one literal `data-section="faq"` root in every form and branches its inner content:

```astro
---
import NoteCard from '../NoteCard.astro';
import { paragraphGroups, surfaceStyle } from '../utils/section-content';
import { md } from '../utils/markdown';
import type { Surface } from '../utils/section-content';

interface Question { question: string; answer: string }
interface Props {
  sectionId: string;
  heading: string;
  items?: Question[];
  intro?: string;
  outro?: string;
  background?: Surface | '';
}

const { sectionId, heading, items, intro, outro, background } = Astro.props;
const questions: Question[] = items ?? [];
const count: number = questions.length;
const thin: boolean = count <= 1;
// Every item renders as a ### heading over its answer, so the intro joins
// the first heading as one group and the outro stays under it.
const copy: string = [
  intro ?? '',
  ...questions.map((entry) => '### ' + entry.question + '\n\n' + entry.answer),
  outro ?? '',
].filter((part) => part.trim() !== '').join('\n\n');
const prose: boolean = thin && paragraphGroups(copy).length > 1;
// The stacking utilities exist only on the note-form branch: a prose-fallback
// root never carries them, so it never joins a note stack.
const thinNoteClasses: string = ' [[data-thin-form=note]+&]:pt-0 [[data-thin-form=note]+&]:bg-surface-canvas! [[data-thin-form=note]+&]:[--role-body:var(--surface-canvas-body)]! [[data-thin-form=note]+&]:[--role-heading:var(--surface-canvas-heading)]! [[data-thin-form=note]+&]:[--role-muted:var(--surface-canvas-muted)]! [[data-thin-form=note]+&]:[--role-link:var(--surface-canvas-link)]! [[data-thin-form=note]+&]:[--role-inverse:var(--surface-canvas-inverse)]! [&:has(+[data-thin-form=note])]:bg-surface-canvas! [&:has(+[data-thin-form=note])]:[--role-body:var(--surface-canvas-body)]! [&:has(+[data-thin-form=note])]:[--role-heading:var(--surface-canvas-heading)]! [&:has(+[data-thin-form=note])]:[--role-muted:var(--surface-canvas-muted)]! [&:has(+[data-thin-form=note])]:[--role-link:var(--surface-canvas-link)]! [&:has(+[data-thin-form=note])]:[--role-inverse:var(--surface-canvas-inverse)]!';
const noteRoot: boolean = thin && !prose;
---

<section
  data-section="faq"
  id={sectionId}
  data-state={thin ? (count === 0 ? 'empty' : 'single') : undefined}
  data-thin-form={noteRoot ? 'note' : undefined}
  class:list={['section-faq py-10 lg:py-14', noteRoot && thinNoteClasses]}
  style={surfaceStyle(background)}
>
  {thin
    ? (prose
        ? <div class="wrap mx-auto max-w-[65ch]">
            <h2>{heading}</h2>
            <div set:html={md(copy)} />
          </div>
        : <NoteCard heading={heading} copy={copy} />)
    : <div class="wrap mx-auto max-w-[65ch]">
        <h2>{heading}</h2>
        {intro && <p>{intro}</p>}
        {questions.map((entry) => (
          <details><summary>{entry.question}</summary><p>{entry.answer}</p></details>
        ))}
      </div>}
</section>
```

`NoteCard.astro` is the shared inner-markup unit — a `<div>` card, never a root element, and never the standalone `comp-section-note`:

```astro
---
import { md } from '../utils/markdown';

interface Props {
  heading: string;
  copy: string;
}

const { heading, copy } = Astro.props;
---

<div class="card card-tint grid gap-4 p-7 md:p-9 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-14 lg:px-12" data-animate>
  <h2>{heading}</h2>
  <div set:html={md(copy)} />
</div>
```

(The card's typography classes come from the project's design system — the note card markup block above carries the walk's full treatment.)

One question renders the note form on the faq root: the question as a heading over its answer inside the tinted card, intro merged into the same group. The same question plus a multi-paragraph intro assembles two groups, so the prose fallback renders instead on that same faq root — `data-state` still present, no card, no `data-thin-form`, no stacking utilities. Three questions render the full accordion and no thin markup exists on the page.
