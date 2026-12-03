// shared page-brief construction
// prepare-briefs prep briefs and verify-network repair briefs both build
// from this one function so repair inputs equal the writer's contract.
// Field order and values are load-bearing: prep brief bytes must stay
// identical to the construction's previous home in prepare-briefs.briefJson
// (plan D2/D5, criterion 5).

import type { Sitemap } from '../../arch-differentiate-satellite-anatomy/scripts/generate-sitemap';
import { sitemapChildren } from '../../arch-differentiate-satellite-anatomy/scripts/sitemap-contract';
import type { Persona } from '../../arch-define-entity/scripts/generate-persona';
import type { SuppliedFacts } from './content-weaver-contract';
import type { DossierGeography } from './content-weaver-contract';
import { NO_DIRECTION_KINDS, requireIntentsFor, type DirectionDoc } from './editorial-direction';
import {
  projectWriterClientLink,
  buildPageProperNounAllowlist,
  unknownProperNouns,
  type ClientLink,
} from './content-weaver-contract';
import type { FrozenCitation } from '../../arch-plan-satellite-network/scripts/link-allocator';
import type { TopicFactsPage } from '../../arch-discover-providers/scripts/topic-facts';
import type { RankedWindow } from '../../_shared/libraries/ranked-window';

const HUB_KINDS: ReadonlySet<string> = new Set(['topic_hub', 'topic_cluster']);

export interface BriefLinkPlanEntry {
  slug: string;
  client_link?: ClientLink;
}

export interface PageBriefInputs {
  sitemap: Sitemap;
  linkPlanBySlug: Map<string, BriefLinkPlanEntry>;
  dilutorsBySlug: Map<string, { url: string; title: string }[]>;
  persona: Persona;
  direction: DirectionDoc | undefined;
  geography: DossierGeography | null;
  allowlist: string[];
  suppliedFacts: SuppliedFacts | undefined;
  clientUrl: string;
  clientName: string;
  plannedTopnSlug: string | null;
  citations: FrozenCitation[];
  regions: string[];
}

export interface BriefFields {
  slug: string;
  page_kind: string;
  url_path: string;
  title: string;
  subject?: string;
}

export function dilutorChoiceFields(slug: string, ideaId: string): BriefFields {
  return { slug, page_kind: 'dilutor_choice', url_path: '/', title: 'Dilutor choice ' + ideaId };
}

export type PageAllowlistInputs = Pick<PageBriefInputs, 'sitemap' | 'allowlist' | 'dilutorsBySlug' | 'citations' | 'regions'>;

export function pageBriefAllowlist(
  siteId: string,
  inputs: PageAllowlistInputs,
  fields: Pick<BriefFields, 'slug' | 'title'>,
  topicFacts: ReadonlyMap<string, TopicFactsPage>,
): string[] {
  const sitemapPage: Sitemap['pages'][number] | undefined = inputs.sitemap.pages.find((page) => page.slug === fields.slug);
  const factsEntry: TopicFactsPage | undefined = topicFacts.get(siteId + '/' + fields.slug);
  return buildPageProperNounAllowlist(
    inputs.allowlist,
    fields.title,
    sitemapPage ?? {},
    factsEntry?.facts ?? [],
    { dilutors: inputs.dilutorsBySlug.get(fields.slug) ?? [], citations: inputs.citations, regions: inputs.regions },
  );
}

export function unlandableFactDiagnostics(
  siteId: string,
  facts: readonly string[],
  inputs: PageAllowlistInputs,
  pages: readonly Pick<BriefFields, 'slug' | 'title'>[],
  topicFacts: ReadonlyMap<string, TopicFactsPage>,
): string[] {
  const allowlists: string[][] = pages.map((page) => pageBriefAllowlist(siteId, inputs, page, topicFacts));
  return facts.flatMap((fact, index): string[] => {
    const missing: Set<string> = new Set();
    for (const allowlist of allowlists) {
      for (const noun of unknownProperNouns(fact, allowlist)) missing.add(noun);
    }
    return [...missing].map((noun) =>
      'DIRECTION_INVALID: site=' + siteId + ' file=' + siteId + '/04-content/editorial-direction.json'
      + ' field=required_facts/' + index + ' code=DIRECTION_UNLANDABLE_FACT noun=' + JSON.stringify(noun)
      + ' operator: for a real service-area region, edit geography.service_area in the network config'
    );
  });
}

export function pageBrief(
  siteId: string,
  inputs: PageBriefInputs,
  fields: BriefFields,
  update: Record<string, unknown> | null,
  topicFacts: Map<string, TopicFactsPage>,
  rankedWindow: RankedWindow | null | undefined,
): Record<string, unknown> {
  const clientLink = projectWriterClientLink(inputs.linkPlanBySlug.get(fields.slug)?.client_link);
  const sitemapPage = inputs.sitemap.pages.find((p) => p.slug === fields.slug);
  const factsEntry = topicFacts.get(siteId + '/' + fields.slug);
  // Only topn_list briefs with an assigned ranking carry a window; the
  // caller resolves which window a repair keeps (plan D5).
  const kind = sitemapPage?.page_kind ?? fields.page_kind;
  const urlPath = sitemapPage?.url_path ?? fields.url_path;
  return {
    _schema_version: '1.0.0',
    site_id: siteId,
    slug: fields.slug,
    page_kind: fields.page_kind,
    url_path: fields.url_path,
    title: fields.title,
    ...(fields.subject === undefined ? {} : { subject: fields.subject }),
    schema_payload_path: '02-schema/schema.json',
    dilutors: inputs.dilutorsBySlug.get(fields.slug) ?? [],
    // Writer guidance, uniformly present on every brief: the sitemap routes
    // a body link may copy as its target, spelled exactly as membership
    // requires.
    routes: inputs.sitemap.pages.map((p) => ({ slug: p.slug, title: p.display_title, url_path: p.url_path })),
    ...(HUB_KINDS.has(kind)
      ? {
          children: sitemapChildren(inputs.sitemap, urlPath).map((child) => ({
            slug: child.slug,
            title: child.display_title,
            url: child.url_path,
          })),
        }
      : {}),
    proper_noun_allowlist: pageBriefAllowlist(siteId, inputs, fields, topicFacts),
    ...(factsEntry === undefined ? {} : { topic_facts: factsEntry.facts }),
    provider_context: inputs.geography,
    ...(inputs.geography === null ? {} : { client_name: inputs.clientName }),
    client_url: inputs.clientUrl,
    planned_topn_slug: inputs.plannedTopnSlug,
    ...(rankedWindow === null || rankedWindow === undefined ? {} : { ranked_window: rankedWindow }),
    // Only the five writer-facing fields project; about_title stays out of
    // briefs (K2) and reaches writers via the about page's title instead.
    editorial_identity: {
      identity_id: inputs.persona.editorial_identity.identity_id,
      site_reason: inputs.persona.editorial_identity.site_reason,
      topic_focus: inputs.persona.editorial_identity.topic_focus,
      research_method: inputs.persona.editorial_identity.research_method,
      voice: inputs.persona.editorial_identity.voice,
    },
    // brief-direction-kinds: dilutor_choice, contact and thank_you briefs
    // carry no direction block; requireIntentsFor is only reached outside it.
    ...(NO_DIRECTION_KINDS.has(fields.page_kind) || inputs.direction === undefined ? {} : {
      direction: {
        reader_purpose: inputs.direction.reader_purpose,
        required_facts: inputs.direction.required_facts,
        section_intents: requireIntentsFor(inputs.direction, fields.page_kind),
      },
    }),
    tone_of_voice: inputs.persona.tone_of_voice,
    temperament: inputs.persona.temperament,
    writing_instructions: inputs.persona.writing_instructions,
    voice_seed: {
      sentence_length_band: inputs.persona.voice_seed.sentence_length_band,
      formality: inputs.persona.voice_seed.formality,
      clause_depth_target: inputs.persona.voice_seed.clause_depth_target,
    },
    ...(fields.page_kind === 'contact' && sitemapPage?.contact_pair !== undefined
      ? { contact_pair: sitemapPage.contact_pair }
      : {}),
    ...(inputs.suppliedFacts === undefined ? {} : { supplied_facts: inputs.suppliedFacts }),
    ...(clientLink === null ? {} : { client_link: clientLink }),
    ...(update === null ? {} : { update }),
  };
}
