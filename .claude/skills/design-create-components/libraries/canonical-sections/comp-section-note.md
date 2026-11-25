# Section Note

## Purpose

`comp-section-note` is the canonical heading-plus-body note section. It renders a writer-authored `section-intro` section as a heading over paragraph copy with no cards or item grid. Verified on Buffalo's `location.json` and service-location stems, where every member writes the bound section as a heading and body with zero cards (census `zero_card_grid`).

## Prop Interface

```ts
type SectionNoteProps = {
  heading: string;
  body: string;
};
```

Both props bind from the same writer section by `ref`. The bound `section-intro` section exposes its copy as the `heading` and `body` typed props — a section-intro carries no item collection.

## Accessibility Contract

- The `heading` is a real heading in the section's heading order.
- The `body` renders as plain paragraphs; no content hides behind disclosure or hover.
- The section carries no interactive elements, so it adds no focus stops of its own.

## Responsive Layout

- Mobile: full-width column, heading above body.
- Desktop: same single-column measure; the variant aesthetic controls line length and spacing.
- Color, spacing, and typography come from the selected variant aesthetic per `.claude/skills/design-create-components/libraries/aesthetic-doctrine.md`.

## Composition Example

```json
{
  "order": 4,
  "component": "comp-section-note",
  "variant": "base",
  "content_mapping": "local-pests",
  "shape": "section-intro",
  "rationale": "Every member writes local-pests as a heading and body with zero cards (census checks.zero_card_grid), so it binds to the section note per the library note rule.",
  "background": "canvas",
  "decorations": [],
  "wrapper": "sheet",
  "conditional": false,
  "binding": {
    "consumer_id": "local-pests",
    "sources": ["local-pests"],
    "component": "comp-section-note",
    "props": {
      "heading": { "ref": "local-pests" },
      "body": { "ref": "local-pests" }
    },
    "shown": ["heading", "body"]
  }
}
```

## Verifiers

- `heading` and `body` are writer refs; a member that leaves either unwritten renders nothing in their place, never placeholder copy. This component binds no collection prop, so it has no thin state — thin states of collection components are declared per the component-map `thin_form` contract in `kit/contracts.md`.
- Paragraph census applies: rendered `<p>` count must cover every paragraph in the bound writer section.

## Migration Note

For a hand-rolled heading-over-paragraphs section, drop the bespoke markup: bind `comp-section-note` and declare `consumes_shape: ["section-intro"]`. Bind `heading` and `body` by ref to the one writer section.
