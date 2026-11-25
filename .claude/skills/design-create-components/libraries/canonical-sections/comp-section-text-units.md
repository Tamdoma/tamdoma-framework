# Section Text Units

## Purpose

`comp-section-text-units` is the canonical sub-headed prose section. It renders a writer-authored `body-prose` section as a head column carrying the `heading` and `intro`, with each sub-headed text unit from `items` rendered as its own block. Verified on Buffalo's `industry.json` stem, where every member writes intro copy plus H3 prose units.

## Prop Interface

```ts
type TextUnitsProps = {
  heading: string;
  intro: string;
  items: Array<{
    heading: string;
    content: string;
  }>;
};
```

All three props bind from the same writer section by `ref`; `items` carries the section's sub-headed units (the `heading` and `content` item sub-fields in `body-prose` vocabulary). A text item renders as its text; a record item renders its sub-fields.

## Accessibility Contract

- The section `heading` is a real heading; each `items[]` entry's `heading` sits one level below it in document order.
- The `intro` renders as paragraph copy inside the head column, not as a visually hidden label.
- Reading order matches visual order: head column first, then the text units in `items` order.

## Responsive Layout

- Mobile: single column; `heading` and `intro` stack above the text units.
- Tablet and desktop: the head column may sit beside the units column (sticky head) or lead it; unit count decides.
- Color, spacing, radius, and shadow choices come from the selected variant aesthetic per `.claude/skills/design-create-components/libraries/aesthetic-doctrine.md`.

## Composition Example

```json
{
  "order": 2,
  "component": "comp-section-text-units",
  "variant": "base",
  "content_mapping": "service-intro",
  "shape": "body-prose",
  "rationale": "Intro plus H3 prose units on every member: sub-headed text units with the intro in the sticky head column.",
  "background": "canvas",
  "decorations": [],
  "wrapper": null,
  "conditional": false,
  "binding": {
    "consumer_id": "service-intro",
    "sources": ["service-intro"],
    "component": "comp-section-text-units",
    "props": {
      "heading": { "ref": "service-intro" },
      "intro": { "ref": "service-intro" },
      "items": { "ref": "service-intro" }
    },
    "shown": ["heading", "intro", "items"]
  }
}
```

## Verifiers

- `heading`, `intro`, and `items` are writer refs; a member that leaves any of them unwritten renders nothing in their place, never placeholder copy. When zero or one items are written, the thin state renders only if the component's map entry declares `thin_form`, per the component-map `thin_form` contract in `kit/contracts.md`; without a declaration the blank collection is a finding.
- Paragraph census applies: rendered `<p>` count must cover every paragraph in the bound writer section.

## Migration Note

For a hand-rolled section that pairs an intro with repeated sub-headed paragraphs, drop the bespoke markup, declare `consumes_shape: ["body-prose"]` on `comp-section-text-units`, and bind `heading`, `intro`, and `items` by ref to the one writer section. Keep the component on `variant: "base"` unless the stem names otherwise.
