export type AuditSiteType = 'partner_business' | 'review_or_comparison' | 'info_or_blog' | 'local_qa';
export type AuditPageKind =
  | 'home'
  | 'service'
  | 'service_city'
  | 'about'
  | 'contact'
  | 'blog_post'
  | 'topn_list'
  | 'provider_review'
  | 'comparison'
  | 'article'
  | 'topic_hub'
  | 'question_detail'
  | 'topic_cluster'
  | 'geo_cluster';

export interface AuditRule {
  site_type: AuditSiteType;
  page_kind: AuditPageKind;
  allowed_client_positions: readonly Array<'footer' | 'body'>;
  allowed_top_entities: readonly string[];
  forbidden_entities: readonly string[];
}

export const AUDIT_RULES: readonly AuditRule[] = [
  { site_type: 'partner_business', page_kind: 'home', allowed_client_positions: ['footer', 'body'], allowed_top_entities: ['LocalBusiness'], forbidden_entities: [] },
  { site_type: 'partner_business', page_kind: 'service', allowed_client_positions: ['footer', 'body'], allowed_top_entities: ['LocalBusiness'], forbidden_entities: [] },
  { site_type: 'partner_business', page_kind: 'service_city', allowed_client_positions: ['footer', 'body'], allowed_top_entities: ['LocalBusiness'], forbidden_entities: [] },
  { site_type: 'partner_business', page_kind: 'about', allowed_client_positions: ['footer', 'body'], allowed_top_entities: ['LocalBusiness'], forbidden_entities: [] },
  { site_type: 'partner_business', page_kind: 'contact', allowed_client_positions: ['footer', 'body'], allowed_top_entities: ['LocalBusiness'], forbidden_entities: [] },
  { site_type: 'partner_business', page_kind: 'blog_post', allowed_client_positions: ['footer', 'body'], allowed_top_entities: ['LocalBusiness'], forbidden_entities: [] },
  { site_type: 'review_or_comparison', page_kind: 'home', allowed_client_positions: ['footer', 'body'], allowed_top_entities: ['Organization'], forbidden_entities: [] },
  { site_type: 'review_or_comparison', page_kind: 'topn_list', allowed_client_positions: ['footer', 'body'], allowed_top_entities: ['Organization'], forbidden_entities: [] },
  { site_type: 'review_or_comparison', page_kind: 'provider_review', allowed_client_positions: ['footer', 'body'], allowed_top_entities: ['Organization'], forbidden_entities: [] },
  { site_type: 'review_or_comparison', page_kind: 'comparison', allowed_client_positions: ['footer', 'body'], allowed_top_entities: ['Organization'], forbidden_entities: [] },
  { site_type: 'review_or_comparison', page_kind: 'about', allowed_client_positions: ['footer', 'body'], allowed_top_entities: ['Organization'], forbidden_entities: [] },
  { site_type: 'info_or_blog', page_kind: 'home', allowed_client_positions: ['footer', 'body'], allowed_top_entities: ['Organization'], forbidden_entities: [] },
  { site_type: 'info_or_blog', page_kind: 'article', allowed_client_positions: ['footer', 'body'], allowed_top_entities: ['Organization'], forbidden_entities: [] },
  { site_type: 'info_or_blog', page_kind: 'topic_hub', allowed_client_positions: ['footer', 'body'], allowed_top_entities: ['Organization'], forbidden_entities: [] },
  { site_type: 'info_or_blog', page_kind: 'about', allowed_client_positions: ['footer', 'body'], allowed_top_entities: ['Organization'], forbidden_entities: [] },
  { site_type: 'local_qa', page_kind: 'home', allowed_client_positions: ['footer'], allowed_top_entities: ['Organization', 'WebPage', 'ItemList'], forbidden_entities: ['LocalBusiness', 'Review', 'AggregateRating'] },
  { site_type: 'local_qa', page_kind: 'question_detail', allowed_client_positions: ['footer', 'body'], allowed_top_entities: ['QAPage'], forbidden_entities: ['LocalBusiness', 'Review', 'AggregateRating'] },
  { site_type: 'local_qa', page_kind: 'topic_cluster', allowed_client_positions: ['footer'], allowed_top_entities: ['CollectionPage'], forbidden_entities: ['LocalBusiness', 'Review', 'AggregateRating', 'Question', 'Answer'] },
  { site_type: 'local_qa', page_kind: 'geo_cluster', allowed_client_positions: ['footer'], allowed_top_entities: ['CollectionPage'], forbidden_entities: ['LocalBusiness', 'Review', 'AggregateRating', 'Question', 'Answer'] },
  { site_type: 'local_qa', page_kind: 'about', allowed_client_positions: ['footer'], allowed_top_entities: ['Organization', 'AboutPage', 'Person'], forbidden_entities: ['LocalBusiness', 'Review', 'AggregateRating', 'Question', 'Answer'] }
];

export function auditRuleFor(siteType: string, pageKind: string): AuditRule | undefined {
  return AUDIT_RULES.find((rule) => rule.site_type === siteType && rule.page_kind === pageKind);
}
