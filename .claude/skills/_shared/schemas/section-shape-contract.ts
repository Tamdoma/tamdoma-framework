export const SECTION_SHAPE_VOCABULARY = [
  {
    role: 'body-prose',
    shape_kind: 'paragraphs',
    fields: ['heading', 'body', 'blocks[].heading', 'blocks[].content', 'blocks[].shape'],
    field_roles: {
      heading: 'copy',
      body: 'copy',
      'blocks[].heading': 'copy',
      'blocks[].content': 'copy',
      'blocks[].shape': 'structure'
    } as Record<string, SectionFieldRole>,
    required_fields: [],
    writer_pattern: 'H3 plus plain paragraphs',
    extractor_projection: 'Project narrative paragraphs into blocks with shape "paragraphs".',
    component_props: ['heading', 'body', 'blocks'],
    allows_absent_when: 'conditional composition section is absent'
  },
  {
    role: 'list-items',
    shape_kind: 'bullets',
    fields: ['items[].title', 'items[].description', 'blocks[].shape'],
    field_roles: {
      'items[].title': 'copy',
      'items[].description': 'copy',
      'blocks[].shape': 'structure'
    } as Record<string, SectionFieldRole>,
    required_fields: [],
    writer_pattern: 'H3 plus unordered list',
    extractor_projection: 'Project list items into item records with shape "bullets".',
    component_props: ['items', 'blocks'],
    allows_absent_when: 'conditional composition section is absent'
  },
  {
    role: 'callout',
    shape_kind: 'quote-attribution',
    fields: ['quote', 'attribution', 'blocks[].shape'],
    field_roles: {
      quote: 'copy',
      attribution: 'copy',
      'blocks[].shape': 'structure'
    } as Record<string, SectionFieldRole>,
    required_fields: [],
    writer_pattern: 'blockquote plus attribution',
    extractor_projection: 'Project blockquote content into quote and attribution fields.',
    component_props: ['quote', 'attribution', 'blocks'],
    allows_absent_when: 'conditional composition section is absent'
  },
  {
    role: 'section-intro',
    shape_kind: 'paragraphs',
    fields: ['heading', 'body', 'blocks[].content', 'blocks[].shape'],
    field_roles: {
      heading: 'copy',
      body: 'copy',
      'blocks[].content': 'copy',
      'blocks[].shape': 'structure'
    } as Record<string, SectionFieldRole>,
    required_fields: [],
    writer_pattern: 'H3 plus short introductory paragraphs',
    extractor_projection: 'Project intro copy into heading and body fields.',
    component_props: ['heading', 'body', 'blocks'],
    allows_absent_when: 'conditional composition section is absent'
  },
  {
    role: 'faq',
    shape_kind: 'qa-pairs',
    fields: ['heading', 'items[].question', 'items[].answer', 'blocks[].shape'],
    field_roles: {
      heading: 'copy',
      'items[].question': 'copy',
      'items[].answer': 'copy',
      'blocks[].shape': 'structure'
    } as Record<string, SectionFieldRole>,
    required_fields: [],
    writer_pattern: 'H3 question plus answer paragraph',
    extractor_projection: 'Project the section heading into heading; project question headings and following paragraphs into QA pairs.',
    component_props: ['heading', 'items', 'blocks'],
    allows_absent_when: 'conditional composition section is absent'
  },
  {
    role: 'stats',
    shape_kind: 'card-grid',
    fields: ['stats[].value', 'stats[].label', 'blocks[].shape'],
    field_roles: {
      'stats[].value': 'copy',
      'stats[].label': 'copy',
      'blocks[].shape': 'structure'
    } as Record<string, SectionFieldRole>,
    required_fields: ['stats'],
    writer_pattern: 'markdown table',
    extractor_projection: 'Project table rows into stat cards.',
    component_props: ['stats', 'blocks'],
    allows_absent_when: 'conditional composition section is absent'
  },
  {
    role: 'process-steps',
    shape_kind: 'process-steps',
    fields: ['steps[].step', 'steps[].title', 'steps[].description', 'blocks[].shape'],
    field_roles: {
      'steps[].step': 'copy',
      'steps[].title': 'copy',
      'steps[].description': 'copy',
      'blocks[].shape': 'structure'
    } as Record<string, SectionFieldRole>,
    required_fields: [],
    writer_pattern: 'H3 plus numbered ordered list',
    extractor_projection: 'Project ordered steps into step records.',
    component_props: ['steps', 'blocks'],
    allows_absent_when: 'conditional composition section is absent'
  },
  {
    role: 'cta',
    shape_kind: 'cards',
    fields: ['headline', 'body', 'ctaText', 'ctaHref', 'blocks[].shape'],
    field_roles: {
      headline: 'copy',
      body: 'copy',
      ctaText: 'copy',
      ctaHref: 'link',
      'blocks[].shape': 'structure'
    } as Record<string, SectionFieldRole>,
    required_fields: [],
    writer_pattern: 'H3 plus card-shaped paragraph with CTA line',
    extractor_projection: 'Project CTA copy into headline, body, and CTA fields.',
    component_props: ['headline', 'body', 'ctaText', 'ctaHref', 'blocks'],
    allows_absent_when: 'conditional composition section is absent'
  },
  {
    role: 'related-links',
    shape_kind: 'bullets',
    fields: ['links[].label', 'links[].href', 'blocks[].shape'],
    field_roles: {
      'links[].label': 'copy',
      'links[].href': 'link',
      'blocks[].shape': 'structure'
    } as Record<string, SectionFieldRole>,
    required_fields: ['links'],
    writer_pattern: 'H3 plus unordered list of links',
    extractor_projection: 'Project linked list items into link records.',
    component_props: ['links', 'blocks'],
    allows_absent_when: 'conditional composition section is absent'
  },
  {
    role: 'child-listing',
    shape_kind: 'card-grid',
    fields: ['items[].title', 'items[].href', 'items[].description', 'disclaimer', 'blocks[].shape'],
    field_roles: {
      'items[].title': 'copy',
      'items[].href': 'link',
      'items[].description': 'copy',
      disclaimer: 'copy',
      'blocks[].shape': 'structure'
    } as Record<string, SectionFieldRole>,
    required_fields: ['items'],
    writer_pattern: 'markdown table or repeated card-shaped H3 groups',
    extractor_projection: 'Project child page rows into listing cards.',
    component_props: ['items', 'disclaimer', 'blocks'],
    allows_absent_when: 'conditional composition section is absent'
  },
  {
    role: 'client-gallery',
    shape_kind: 'cards',
    fields: ['images[].slot', 'images[].media_path', 'items[].title', 'items[].description', 'blocks[].content', 'disclaimer', 'blocks[].shape'],
    field_roles: {
      'images[].slot': 'asset',
      'images[].media_path': 'asset',
      'items[].title': 'copy',
      'items[].description': 'copy',
      'blocks[].content': 'copy',
      disclaimer: 'copy',
      'blocks[].shape': 'structure'
    } as Record<string, SectionFieldRole>,
    required_fields: [],
    writer_pattern: 'H3 plus card-shaped project summaries',
    extractor_projection: 'Project gallery framing and composition images into gallery cards.',
    component_props: ['images', 'items', 'disclaimer', 'blocks'],
    allows_absent_when: 'absent when the pool holds no client photo'
  },
  {
    role: 'service-area-grid',
    shape_kind: 'card-grid',
    fields: ['items[].county', 'items[].links', 'blocks[].shape'],
    field_roles: {
      'items[].county': 'copy',
      'items[].links': 'link',
      'blocks[].shape': 'structure'
    } as Record<string, SectionFieldRole>,
    required_fields: [],
    writer_pattern: 'canonical dataSource projection plus markdown table framing',
    extractor_projection: 'Project canonical county-grouped-cities rows into card-grid data.',
    component_props: ['items', 'eyebrow', 'headline', 'subhead', 'blocks'],
    allows_absent_when: 'canonical projection is conditional and absent'
  },
  {
    role: 'hero',
    shape_kind: 'paragraphs',
    fields: ['eyebrow', 'heading', 'subheadline', 'body', 'ctaText', 'ctaHref', 'blocks[].shape'],
    field_roles: {
      eyebrow: 'copy',
      heading: 'copy',
      subheadline: 'copy',
      body: 'copy',
      ctaText: 'copy',
      ctaHref: 'link',
      'blocks[].shape': 'structure'
    } as Record<string, SectionFieldRole>,
    required_fields: ['heading'],
    writer_pattern: 'H1 plus hook display line, value-prop prose, and optional CTA line',
    extractor_projection: 'Project hero H1 into heading; project the hook paragraph into subheadline as the display line; project the value proposition into body and blocks; project the CTA line into ctaText and ctaHref when the design shows a button. A missing writer line is reported, never filled from props. eyebrow stays a legal composition prop.',
    component_props: ['eyebrow', 'heading', 'subheadline', 'body', 'ctaText', 'ctaHref', 'blocks'],
    allows_absent_when: 'conditional composition section is absent'
  }
] as const;

export type SectionFieldRole = 'copy' | 'link' | 'asset' | 'structure';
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
