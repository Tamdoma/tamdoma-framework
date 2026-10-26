// Internal part labels per canonical page kind, copied verbatim from the
// backtick lists on the required_sections/optional_sections lines of the 15
// page-kind-*.md files under ../subroutines/targeted/. The writers see these
// labels as plan-internal names; assembly refuses a body heading that equals
// one, and the direction-instructions agreement test proves the two lists
// stay the same. A kind absent here (only non-canonical input can produce
// one) carries no labels and skips the check.
import { type CanonicalPageKind } from './content-weaver-contract';

export type PageKindParts = { required: string[]; optional: string[] };

export const PART_LABELS: Record<CanonicalPageKind, PageKindParts> = {
  home: {
    required: ['the opening', 'what the site offers', 'who writes it', 'the call to action', 'the closing line'],
    optional: ['the local proof'],
  },
  service: {
    required: ['the opening', 'the problem', 'what the service is', 'the benefits', 'the call to action'],
    optional: ['the questions'],
  },
  service_city: {
    required: ['the opening', 'the local context', 'what the service is', 'the benefits', 'the call to action'],
    optional: ['the nearby areas'],
  },
  about: {
    required: ['why the site exists', 'what it covers', 'how it researches', 'what it stands for', 'the community connection', 'the call to action'],
    optional: ['the timeline'],
  },
  contact: {
    required: ['the invitation'],
    optional: ['the business details', 'the hours', 'the map placeholder', 'the service area note'],
  },
  blog_post: {
    required: ['the opening', 'the lead-in', 'the body sections', 'the conclusion', 'the call to action'],
    optional: ['the checklist'],
  },
  topn_list: {
    required: ['the intro', 'the methodology note', 'the ranked list', 'the entry blurbs', 'the closing recommendation'],
    optional: [],
  },
  provider_review: {
    required: ['the opening', 'the verdict', 'the pros and cons', 'the alternatives comparison', 'the call to action'],
    optional: ['the pricing note'],
  },
  comparison: {
    required: ['the intro', 'the methodology note', 'the comparison table', 'the row commentary', 'the closing recommendation'],
    optional: ['the questions'],
  },
  article: {
    required: ['the opening', 'the lead-in', 'the body sections', 'the conclusion'],
    optional: ['the sources note'],
  },
  topic_hub: {
    required: ['the topic intro', 'the subtopic list', 'the next steps'],
    optional: ['the glossary'],
  },
  question_detail: {
    required: ['the opening', 'the short answer', 'the diagnostic context', 'the next steps', 'the expert note'],
    optional: ['the related questions'],
  },
  topic_cluster: {
    required: ['the topic opening', 'the question list', 'the expert guidance'],
    optional: ['the related topics'],
  },
  geo_cluster: {
    required: ['the geo opening', 'the local questions', 'the service area context'],
    optional: ['the nearby questions'],
  },
  thank_you: {
    required: ['the confirmation', 'the onward reading'],
    optional: [],
  },
};

export function partLabelsFor(kind: string): PageKindParts | undefined {
  return PART_LABELS[kind as CanonicalPageKind];
}
