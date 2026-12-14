# Services Directory

## Purpose

`ServicesDirectory` is the canonical local-business services section. It renders the writer `services-grid` section on a local landing or home page: every service linked to its service page, grouped by category, with landing services featured as cards.

## Prop Interface

```ts
type ServicesDirectoryItem = {
  title: string;
  href: string;
  content?: string;
};

type ServicesDirectoryGroup = {
  heading: string;
  items: ServicesDirectoryItem[];
};

type ServicesDirectoryProps = {
  heading?: string;
  groups?: ServicesDirectoryGroup[];
  items?: ServicesDirectoryItem[];
};
```

A grouped page binds `groups`; a flat page binds `items`. One page uses one form or the other.

## Render Rule

- `heading`, when present, is the section heading. Each group renders its `heading` as an H3 above that group's items.
- An item with `content` is a featured card, never a separate featured field: the inline service icon, the linked name, and the one-line `content` together, in a 1/2/3-column grid (one column on small screens, two at medium, three at large).
- An item without `content` is a pill link: the linked name only.
- A group headed `More services` is a literal group heading and renders like every other group. There is no special case for it and no outro prop.
- Writer rows carry the distinction: `[name](href)` is a plain item and `[name](href): line` is a featured item whose `content` is the line.

## Icon Rule

Use this inline briefcase icon on every featured card. No item or prop carries an icon field.

```html
<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
  <rect x="2" y="7" width="20" height="14" rx="2" />
  <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M2 13h20M12 11v4" />
</svg>
```

## Accessibility Contract

- Wrap the section in a named region or section with a real heading, and render each group heading as a real H3, not a visual-only label.
- The service name is the link in both forms and must stand alone as link text; the featured line is plain text beside it.
- The icon is decorative: mark it `aria-hidden` so it adds no name or meaning.
- Keyboard focus order follows the visible group and item order.

## Composition Example

```json
{
  "order": 4,
  "component": "comp-section-services-directory",
  "variant": "base",
  "content_mapping": "services-grid",
  "shape": "child-listing",
  "rationale": "The section lists every service page, grouped, with landing services featured as cards.",
  "binding": {
    "consumer_id": "services-grid",
    "sources": ["services-grid"],
    "component": "comp-section-services-directory",
    "props": {
      "heading": { "ref": "services-grid" },
      "groups": { "ref": "services-grid" }
    },
    "shown": ["heading", "groups"]
  },
  "background": "linen",
  "decorations": []
}
```

For a flat section, bind `items` instead of `groups` in `props` and `shown`, with the same refs.

## Per-Project Adaptation

Layout, color, spacing, and interaction details come from the selected variant aesthetic. The contract only fixes the data shape, the featured-card rule, the one-icon rule, and accessibility.
