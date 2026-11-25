export const SITE_TYPES = ['partner_business', 'review_or_comparison', 'info_or_blog', 'local_qa'] as const;

export const PAGE_KINDS = [
  'home',
  'service',
  'service_city',
  'about',
  'contact',
  'blog_post',
  'topn_list',
  'provider_review',
  'comparison',
  'article',
  'topic_hub',
  'question_detail',
  'topic_cluster',
  'geo_cluster',
  'thank_you'
] as const;

export type SiteType = typeof SITE_TYPES[number];
export type PageKind = typeof PAGE_KINDS[number];

export interface ContactFieldDef {
  id: string;
  label: string;
  type: 'text' | 'email' | 'tel' | 'textarea';
  required: boolean;
}

export interface ContactFieldProfile {
  id: string;
  fields: ContactFieldDef[];
}

export const CONTACT_FIELD_PROFILES: readonly ContactFieldProfile[] = [
  {
    id: 'minimal',
    fields: [
      { id: 'name', label: 'Name', type: 'text', required: true },
      { id: 'email', label: 'Email', type: 'email', required: true },
      { id: 'message', label: 'Message', type: 'textarea', required: true }
    ]
  },
  {
    id: 'standard',
    fields: [
      { id: 'name', label: 'Name', type: 'text', required: true },
      { id: 'email', label: 'Email', type: 'email', required: true },
      { id: 'phone', label: 'Phone', type: 'tel', required: false },
      { id: 'message', label: 'Message', type: 'textarea', required: true }
    ]
  },
  {
    id: 'detailed',
    fields: [
      { id: 'name', label: 'Name', type: 'text', required: true },
      { id: 'email', label: 'Email', type: 'email', required: true },
      { id: 'phone', label: 'Phone', type: 'tel', required: false },
      { id: 'subject', label: 'Subject', type: 'text', required: false },
      { id: 'message', label: 'Message', type: 'textarea', required: true }
    ]
  },
  {
    id: 'callback',
    fields: [
      { id: 'name', label: 'Name', type: 'text', required: true },
      { id: 'phone', label: 'Phone', type: 'tel', required: true }
    ]
  },
  {
    id: 'compact',
    fields: [
      { id: 'email', label: 'Email', type: 'email', required: true },
      { id: 'message', label: 'Message', type: 'textarea', required: true }
    ]
  },
  {
    id: 'service',
    fields: [
      { id: 'name', label: 'Name', type: 'text', required: true },
      { id: 'phone', label: 'Phone', type: 'tel', required: false },
      { id: 'subject', label: 'Subject', type: 'text', required: true },
      { id: 'message', label: 'Message', type: 'textarea', required: false }
    ]
  },
  {
    id: 'review',
    fields: [
      { id: 'email', label: 'Email', type: 'email', required: false },
      { id: 'subject', label: 'Subject', type: 'text', required: false },
      { id: 'message', label: 'Message', type: 'textarea', required: true }
    ]
  },
  {
    id: 'commercial',
    fields: [
      { id: 'name', label: 'Name', type: 'text', required: true },
      { id: 'company', label: 'Company', type: 'text', required: false },
      { id: 'email', label: 'Email', type: 'email', required: true },
      { id: 'subject', label: 'Subject', type: 'text', required: false }
    ]
  },
  {
    id: 'split_basic',
    fields: [
      { id: 'first_name', label: 'First name', type: 'text', required: true },
      { id: 'last_name', label: 'Last name', type: 'text', required: true },
      { id: 'email', label: 'Email', type: 'email', required: true }
    ]
  },
  {
    id: 'split_message',
    fields: [
      { id: 'first_name', label: 'First name', type: 'text', required: true },
      { id: 'last_name', label: 'Last name', type: 'text', required: true },
      { id: 'email', label: 'Email', type: 'email', required: true },
      { id: 'message', label: 'Message', type: 'textarea', required: true }
    ]
  },
  {
    id: 'split_phone',
    fields: [
      { id: 'first_name', label: 'First name', type: 'text', required: true },
      { id: 'last_name', label: 'Last name', type: 'text', required: true },
      { id: 'email', label: 'Email', type: 'email', required: true },
      { id: 'phone', label: 'Phone', type: 'tel', required: false },
      { id: 'message', label: 'Message', type: 'textarea', required: true }
    ]
  },
  {
    id: 'split_callback',
    fields: [
      { id: 'first_name', label: 'First name', type: 'text', required: true },
      { id: 'last_name', label: 'Last name', type: 'text', required: true },
      { id: 'phone', label: 'Phone', type: 'tel', required: true }
    ]
  },
  {
    id: 'name_only',
    fields: [
      { id: 'name', label: 'Name', type: 'text', required: true },
      { id: 'message', label: 'Message', type: 'textarea', required: true }
    ]
  },
  {
    id: 'email_only',
    fields: [
      { id: 'email', label: 'Email', type: 'email', required: true }
    ]
  },
  {
    id: 'phone_first',
    fields: [
      { id: 'phone', label: 'Phone', type: 'tel', required: true },
      { id: 'email', label: 'Email', type: 'email', required: false },
      { id: 'message', label: 'Message', type: 'textarea', required: false }
    ]
  },
  {
    id: 'full',
    fields: [
      { id: 'name', label: 'Name', type: 'text', required: true },
      { id: 'company', label: 'Company', type: 'text', required: false },
      { id: 'email', label: 'Email', type: 'email', required: true },
      { id: 'phone', label: 'Phone', type: 'tel', required: false },
      { id: 'subject', label: 'Subject', type: 'text', required: true },
      { id: 'message', label: 'Message', type: 'textarea', required: true }
    ]
  }
];

export const CONTACT_LAYOUTS: readonly string[] = ['stacked', 'two-column'];

export interface ContactPair {
  field_profile: string;
  layout: string;
}

export function contactPairs(): ContactPair[] {
  return CONTACT_FIELD_PROFILES.flatMap((profile) =>
    CONTACT_LAYOUTS.map((layout) => ({ field_profile: profile.id, layout }))
  );
}

export function drawableContactPairs(): ContactPair[] {
  return contactPairs().filter((pair) =>
    CONTACT_FIELD_PROFILES.some((profile) => profile.id === pair.field_profile && profile.fields.some((field) => field.id === 'message'))
  );
}

export function pageRoute(page: { url_path: string }): string {
  if (page.url_path.length === 0 || !page.url_path.startsWith('/')) {
    throw new Error(`INVALID_URL_PATH: ${page.url_path}`);
  }
  return page.url_path;
}

export function distRoute(distDir: string, filePath: string): string {
  const remainder = filePath
    .replace(/\\/g, '/')
    .slice(distDir.replace(/\\/g, '/').length)
    .replace(/^\//, '');
  const route = remainder.replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '');
  return route === '' ? '/' : `/${route}`;
}

const CONFIG_SITE_ID_PATTERN = /^site-\d+$/;

export function isConfigSiteId(id: string): boolean {
  return CONFIG_SITE_ID_PATTERN.test(id);
}

export function configSiteId(index: number): string {
  return `site-${index}`;
}
