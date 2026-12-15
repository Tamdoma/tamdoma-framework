export type SectionFieldRole = 'copy' | 'link' | 'asset' | 'structure';

// Prop kinds (D2, closed set). A scalar prop carries the bare kind string; a
// collection prop carries a CollectionSpec whose item_fields name the member
// fields each item record holds. 'required' marks item fields that must be
// non-empty; 'nested' maps a member name to a nested collection spec
// (child-listing groups.items).
export type PropKind =
  | 'heading'
  | 'lead'
  | 'prose'
  | 'collection'
  | 'ordered-steps'
  | 'prose-units'
  | 'links'
  | 'quote'
  | 'rows'
  | 'groups'
  | 'gallery';

export interface CollectionSpec {
  kind: PropKind;
  item_fields: readonly string[];
  required?: readonly string[];
  nested?: Record<string, CollectionSpec>;
}

export type PropSpec = PropKind | CollectionSpec;

export const SECTION_SHAPE_VOCABULARY = [
  {
    role: 'hero',
    shape_kind: 'paragraphs',
    fields: [
      'eyebrow',
      'heading',
      'subheadline',
      'body',
      'content',
      'cta[].text',
      'cta[].href',
      'ctaText',
      'ctaHref',
      'formTitle',
      'submitLabel'
    ],
    field_roles: {
      eyebrow: 'copy',
      heading: 'copy',
      subheadline: 'copy',
      body: 'copy',
      content: 'copy',
      'cta[].text': 'copy',
      'cta[].href': 'link',
      ctaText: 'copy',
      ctaHref: 'link',
      formTitle: 'copy',
      submitLabel: 'copy'
    } as Record<string, SectionFieldRole>,
    required_fields: ['heading'],
    writer_pattern: 'H1 plus hook display line, value-prop prose, and optional CTA line',
    component_props: {
      heading: 'heading',
      content: 'prose',
      cta: { kind: 'collection', item_fields: ['text', 'href'] },
      ctaText: 'prose',
      ctaHref: 'links',
      subheadline: 'lead',
      body: 'prose',
      eyebrow: 'lead',
      formTitle: 'prose',
      submitLabel: 'prose'
    } as Record<string, PropSpec>,
    allows_absent_when: 'conditional composition section is absent'
  },
  {
    role: 'cta',
    shape_kind: 'cards',
    // headline and heading coexist: conversions carry whichever the source
    // data shape uses (fixture ctas use headline; composition-authored
    // cta-banner sections use heading) and mapRowFields drops undeclared
    // fields, so both must stay declared to survive conversion.
    fields: ['headline', 'heading', 'body', 'content', 'ctaText', 'ctaHref'],
    field_roles: {
      headline: 'copy',
      heading: 'copy',
      body: 'copy',
      content: 'copy',
      ctaText: 'copy',
      ctaHref: 'link'
    } as Record<string, SectionFieldRole>,
    required_fields: [],
    writer_pattern: 'H3 plus card-shaped paragraph with CTA line',
    component_props: {
      headline: 'heading',
      heading: 'heading',
      body: 'lead',
      content: 'prose',
      ctaText: 'prose',
      ctaHref: 'links'
    } as Record<string, PropSpec>,
    allows_absent_when: 'conditional composition section is absent'
  },
  {
    role: 'body-prose',
    shape_kind: 'paragraphs',
    fields: ['heading', 'body', 'content', 'intro', 'eyebrow', 'items[].heading', 'items[].content', 'blocks[].heading', 'blocks[].content', 'blocks[].shape'],
    field_roles: {
      heading: 'copy',
      body: 'copy',
      content: 'copy',
      intro: 'copy',
      eyebrow: 'copy',
      'items[].heading': 'copy',
      'items[].content': 'copy',
      'blocks[].heading': 'copy',
      'blocks[].content': 'copy',
      'blocks[].shape': 'structure'
    } as Record<string, SectionFieldRole>,
    required_fields: [],
    writer_pattern: 'H3 plus plain paragraphs',
    component_props: {
      heading: 'heading',
      body: 'prose',
      content: 'prose',
      intro: 'lead',
      eyebrow: 'lead',
      items: { kind: 'prose-units', item_fields: ['heading', 'content'] },
      blocks: { kind: 'prose-units', item_fields: ['heading', 'content', 'shape'] }
    } as Record<string, PropSpec>,
    allows_absent_when: 'conditional composition section is absent'
  },
  {
    role: 'section-intro',
    shape_kind: 'paragraphs',
    fields: ['heading', 'body'],
    field_roles: {
      heading: 'copy',
      body: 'copy'
    } as Record<string, SectionFieldRole>,
    required_fields: [],
    writer_pattern: 'H3 plus short introductory paragraphs',
    component_props: {
      heading: 'heading',
      body: 'lead'
    } as Record<string, PropSpec>,
    allows_absent_when: 'conditional composition section is absent'
  },
  {
    role: 'list-items',
    shape_kind: 'bullets',
    fields: [
      'heading',
      'intro',
      'content',
      'items[].title',
      'items[].content',
      'items[].href',
      'items[].label',
      'items[].value'
    ],
    field_roles: {
      heading: 'copy',
      intro: 'copy',
      content: 'copy',
      'items[].title': 'copy',
      'items[].content': 'copy',
      'items[].href': 'link',
      'items[].label': 'copy',
      'items[].value': 'copy'
    } as Record<string, SectionFieldRole>,
    required_fields: [],
    writer_pattern: 'H3 plus unordered list',
    component_props: {
      heading: 'heading',
      intro: 'lead',
      content: 'prose',
      items: { kind: 'collection', item_fields: ['title', 'content', 'href', 'label', 'value'] }
    } as Record<string, PropSpec>,
    allows_absent_when: 'conditional composition section is absent'
  },
  {
    role: 'testimonials',
    shape_kind: 'bullets',
    fields: [
      'heading',
      'intro',
      'items[].content',
      'items[].attribution',
      'items[].author',
      'items[].source',
      'items[].detail',
      'items[].rating'
    ],
    field_roles: {
      heading: 'copy',
      intro: 'copy',
      'items[].content': 'copy',
      'items[].attribution': 'copy',
      'items[].author': 'copy',
      'items[].source': 'copy',
      'items[].detail': 'copy',
      'items[].rating': 'copy'
    } as Record<string, SectionFieldRole>,
    required_fields: [],
    writer_pattern: 'H3 plus quote or paragraph testimonial units',
    component_props: {
      heading: 'heading',
      intro: 'lead',
      items: {
        kind: 'collection',
        item_fields: ['content', 'attribution', 'author', 'source', 'detail', 'rating']
      }
    } as Record<string, PropSpec>,
    allows_absent_when: 'conditional composition section is absent'
  },
  {
    role: 'office-directory',
    shape_kind: 'card-grid',
    fields: [
      'heading',
      'intro',
      'items[].name',
      'items[].href',
      'items[].address',
      'items[].phone',
      'items[].phoneHref',
      'items[].hours',
      'items[].rating',
      'outro'
    ],
    field_roles: {
      heading: 'copy',
      intro: 'copy',
      'items[].name': 'copy',
      'items[].href': 'link',
      'items[].address': 'copy',
      'items[].phone': 'copy',
      'items[].phoneHref': 'link',
      'items[].hours': 'copy',
      'items[].rating': 'copy',
      outro: 'copy'
    } as Record<string, SectionFieldRole>,
    required_fields: [],
    writer_pattern: 'H3 plus office card rows (link H3 or plain H3 over Label: value lines)',
    component_props: {
      heading: 'heading',
      intro: 'lead',
      items: {
        kind: 'rows',
        item_fields: ['name', 'href', 'address', 'phone', 'phoneHref', 'hours', 'rating']
      },
      outro: 'prose'
    } as Record<string, PropSpec>,
    allows_absent_when: 'conditional composition section is absent'
  },
  {
    role: 'tv-appearances',
    shape_kind: 'bullets',
    fields: ['heading', 'intro', 'items[].heading', 'items[].href', 'items[].linkText'],
    field_roles: {
      heading: 'copy',
      intro: 'copy',
      'items[].heading': 'copy',
      'items[].href': 'link',
      'items[].linkText': 'copy'
    } as Record<string, SectionFieldRole>,
    required_fields: [],
    writer_pattern: 'H3 plus linked appearance units',
    component_props: {
      heading: 'heading',
      intro: 'lead',
      items: { kind: 'collection', item_fields: ['heading', 'href', 'linkText'] }
    } as Record<string, PropSpec>,
    allows_absent_when: 'conditional composition section is absent'
  },
  {
    role: 'faq',
    shape_kind: 'qa-pairs',
    fields: ['heading', 'items[].question', 'items[].answer', 'outro'],
    field_roles: {
      heading: 'copy',
      'items[].question': 'copy',
      'items[].answer': 'copy',
      outro: 'copy'
    } as Record<string, SectionFieldRole>,
    required_fields: [],
    writer_pattern: 'H3 question plus answer paragraph',
    component_props: {
      heading: 'heading',
      items: { kind: 'collection', item_fields: ['question', 'answer'] },
      outro: 'prose'
    } as Record<string, PropSpec>,
    allows_absent_when: 'conditional composition section is absent'
  },
  {
    role: 'process-steps',
    shape_kind: 'process-steps',
    fields: ['heading', 'content', 'steps[].title', 'steps[].content'],
    field_roles: {
      heading: 'copy',
      content: 'copy',
      'steps[].title': 'copy',
      'steps[].content': 'copy'
    } as Record<string, SectionFieldRole>,
    required_fields: [],
    writer_pattern: 'H3 plus numbered ordered list',
    component_props: {
      heading: 'heading',
      content: 'prose',
      steps: { kind: 'ordered-steps', item_fields: ['title', 'content'] }
    } as Record<string, PropSpec>,
    allows_absent_when: 'conditional composition section is absent'
  },
  {
    role: 'related-links',
    shape_kind: 'bullets',
    fields: [
      'heading',
      'intro',
      'items[].title',
      'items[].content',
      'items[].href',
      'items[].label',
      'items[].id',
      'items[].slug',
      'items[].isFeatured'
    ],
    field_roles: {
      heading: 'copy',
      intro: 'copy',
      'items[].title': 'copy',
      'items[].content': 'copy',
      'items[].href': 'link',
      'items[].label': 'copy',
      'items[].id': 'copy',
      'items[].slug': 'copy',
      'items[].isFeatured': 'copy'
    } as Record<string, SectionFieldRole>,
    required_fields: ['items'],
    writer_pattern: 'H3 plus unordered list of links',
    component_props: {
      heading: 'heading',
      intro: 'lead',
      items: {
        kind: 'links',
        item_fields: ['title', 'content', 'href', 'label', 'id', 'slug', 'isFeatured'],
        required: ['href']
      }
    } as Record<string, PropSpec>,
    allows_absent_when: 'conditional composition section is absent'
  },
  {
    role: 'child-listing',
    shape_kind: 'card-grid',
    fields: [
      'heading',
      'intro',
      'items[].title',
      'items[].content',
      'items[].href',
      'outro',
      'groups[].heading',
      'groups[].items[].title',
      'groups[].items[].content',
      'groups[].items[].href'
    ],
    field_roles: {
      heading: 'copy',
      intro: 'copy',
      'items[].title': 'copy',
      'items[].content': 'copy',
      'items[].href': 'link',
      outro: 'copy',
      'groups[].heading': 'copy',
      'groups[].items[].title': 'copy',
      'groups[].items[].content': 'copy',
      'groups[].items[].href': 'link'
    } as Record<string, SectionFieldRole>,
    required_fields: ['items'],
    writer_pattern: 'markdown table or repeated card-shaped H3 groups',
    component_props: {
      heading: 'heading',
      intro: 'lead',
      items: { kind: 'collection', item_fields: ['title', 'content', 'href'] },
      outro: 'prose',
      groups: {
        kind: 'groups',
        item_fields: ['heading'],
        nested: {
          items: { kind: 'collection', item_fields: ['title', 'content', 'href'] }
        }
      }
    } as Record<string, PropSpec>,
    allows_absent_when: 'conditional composition section is absent'
  },
  {
    role: 'client-gallery',
    shape_kind: 'cards',
    fields: [
      'headline',
      'subhead',
      'photos[].heading',
      'photos[].caption',
      'photos[].src',
      'photos[].alt',
      'photos[].width',
      'photos[].height',
      'photos[].candidates',
      'items[].title',
      'items[].description',
      'images[].slot',
      'images[].media_path',
      'images[].media_path_alt'
    ],
    field_roles: {
      headline: 'copy',
      subhead: 'copy',
      'photos[].heading': 'copy',
      'photos[].caption': 'copy',
      'photos[].src': 'asset',
      'photos[].alt': 'asset',
      'photos[].width': 'asset',
      'photos[].height': 'asset',
      'photos[].candidates': 'asset',
      'items[].title': 'copy',
      'items[].description': 'copy',
      'images[].slot': 'structure',
      'images[].media_path': 'asset',
      'images[].media_path_alt': 'asset'
    } as Record<string, SectionFieldRole>,
    required_fields: [],
    writer_pattern: 'H3 plus card-shaped project summaries',
    component_props: {
      headline: 'heading',
      subhead: 'lead',
      photos: {
        kind: 'gallery',
        item_fields: ['heading', 'caption', 'src', 'alt', 'width', 'height', 'candidates']
      },
      items: { kind: 'prose-units', item_fields: ['title', 'description'] },
      images: {
        kind: 'gallery',
        item_fields: ['slot', 'media_path', 'media_path_alt']
      }
    } as Record<string, PropSpec>,
    allows_absent_when: 'absent when the pool holds no client photo'
  },
  {
    role: 'stats',
    shape_kind: 'card-grid',
    fields: ['stats[].value', 'stats[].label'],
    field_roles: {
      'stats[].value': 'copy',
      'stats[].label': 'copy'
    } as Record<string, SectionFieldRole>,
    required_fields: ['stats'],
    writer_pattern: 'markdown table',
    component_props: {
      stats: { kind: 'rows', item_fields: ['value', 'label'] }
    } as Record<string, PropSpec>,
    allows_absent_when: 'conditional composition section is absent'
  },
  {
    role: 'callout',
    shape_kind: 'quote-attribution',
    fields: ['quote', 'attribution'],
    field_roles: {
      quote: 'copy',
      attribution: 'copy'
    } as Record<string, SectionFieldRole>,
    required_fields: [],
    writer_pattern: 'blockquote plus attribution',
    component_props: {
      quote: 'quote',
      attribution: 'prose'
    } as Record<string, PropSpec>,
    allows_absent_when: 'conditional composition section is absent'
  },
  {
    role: 'service-area-grid',
    shape_kind: 'card-grid',
    fields: ['eyebrow', 'headline', 'subhead', 'items[].title', 'items[].href', 'items[].county', 'items[].links'],
    field_roles: {
      eyebrow: 'copy',
      headline: 'copy',
      subhead: 'copy',
      'items[].title': 'copy',
      'items[].href': 'link',
      'items[].county': 'copy',
      'items[].links': 'link'
    } as Record<string, SectionFieldRole>,
    required_fields: [],
    writer_pattern: 'canonical dataSource projection plus markdown table framing',
    component_props: {
      eyebrow: 'lead',
      headline: 'heading',
      subhead: 'lead',
      items: { kind: 'collection', item_fields: ['title', 'href', 'county', 'links'] }
    } as Record<string, PropSpec>,
    allows_absent_when: 'canonical projection is conditional and absent'
  }
] as const;

export type SectionShapeEntry = typeof SECTION_SHAPE_VOCABULARY[number];
export type SectionRole = SectionShapeEntry['role'];
export type ShapeKind = SectionShapeEntry['shape_kind'];

export const SECTION_SHAPE_BY_ROLE = Object.fromEntries(
  SECTION_SHAPE_VOCABULARY.map((entry) => [entry.role, entry])
) as Record<SectionRole, SectionShapeEntry>;

export const SHAPE_OPTIONAL_CATEGORIES = [
  'atoms',
  'navigation',
  'form-elements',
  'layout',
  'overlays',
] as const;

export type EntryShape = {
  category?: string;
  source?: string;
  contentArea?: unknown;
  content_rendering?: boolean;
  consumes_shape?: unknown;
};

export function componentRequiresShape(componentId: string, entry: EntryShape): boolean {
  if (
    entry.category !== undefined &&
    (SHAPE_OPTIONAL_CATEGORIES as readonly string[]).includes(entry.category)
  ) {
    return false;
  }
  return (
    entry.content_rendering === true ||
    componentId.startsWith('comp-section-') ||
    componentId.startsWith('comp-block-') ||
    entry.source === 'content' ||
    Boolean(entry.contentArea) ||
    Array.isArray(entry.consumes_shape)
  );
}
