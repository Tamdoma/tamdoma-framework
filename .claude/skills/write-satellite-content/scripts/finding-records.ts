// finding-records.ts — the one record per emitted finding code: the remedy
// text a repair session resolves it by and the repair kind the unit takes.

export type RepairKind = 'paragraphs' | 'links' | 'review' | 'chrome' | 'display';

export interface FindingRecord {
  kind: RepairKind;
  remedy: string;
}

// One remedy per repairable code, condensed from the repair docs' item
// resolutions; each names every input the repair session needs for it.
export const FINDING_RECORDS = {
  unknown_proper_noun: { kind: 'paragraphs', remedy: "Rewrite the named paragraph or display field to use only names in the brief's `proper_noun_allowlist` or in the provider fact claims and ranking label of `provider_context`." },
  unsourced_number: { kind: 'paragraphs', remedy: "Re-source the number from the brief's `provider_context` or remove it." },
  update_idea_pending: { kind: 'paragraphs', remedy: "Apply the named idea from the brief's `update.ideas` to the body and record `{ cycle_id, idea_id }` in the draft's `applied_ideas`." },
  body_h1: { kind: 'paragraphs', remedy: "Delete the named heading line — the hero prints the planned title and the page's h1 is renderer-owned." },
  methodology_note_missing: { kind: 'review', remedy: "Add or fix the methodology note naming `ranking.label` from `provider_context`." },
  meta_description_missing_or_invalid: { kind: 'review', remedy: "Rewrite the evidence draft's `meta_description` so it is non-empty." },
  provider_context_missing: { kind: 'review', remedy: "Keep provider wording inside `provider_context` and the allowlist — names in `provider_context` fact claims and the ranking label are allowed." },
  evidence_missing: { kind: 'links', remedy: "Rebuild the evidence draft at `evidence/<slug>.json` through draft conversion plus fresh anchor judgments for every link the final body carries." },
  evidence_slug_mismatch: { kind: 'links', remedy: "Set the evidence draft's `slug` to the page slug it covers." },
  body_hash_mismatch: { kind: 'links', remedy: "The stamped body hash is stale — repair through draft conversion and rerun assembly so `generation.body_sha256` covers the final body." },
  anchor_judgment_body_mismatch: { kind: 'links', remedy: "Write one `anchor_judgments` entry per link the final assembled body carries and set `anchor_judgments_body_sha256` to its hash." },
  anchor_judgments_missing: { kind: 'links', remedy: "Write the draft's `anchor_judgments` array — one entry per link the final assembled body carries — plus `anchor_judgments_body_sha256`." },
  anchor_judgment_missing: { kind: 'links', remedy: "Add an `anchor_judgments` entry for the named link the final body carries." },
  anchor_judgment_unmatched: { kind: 'links', remedy: "Remove the named `anchor_judgments` entry or repair the link its anchor and target name so it matches one the final body carries." },
  anchor_text_mismatch: { kind: 'links', remedy: "A NO judgment without a recorded refusal — rewrite the named anchor to fit its target, or record a refusal entry for it and rerun assembly." },
  link_target_missing: { kind: 'links', remedy: "The injected link never landed — when the repair brief carries `client_link`, give it a `[[BODY_LINK_HOST]]` host, or record a refusal." },
  hub_child_link_missing: { kind: 'links', remedy: "Link each `children[]` entry's `url` once, anchored on its `title`." },
  client_link_missing: { kind: 'links', remedy: "The planned body link is absent — give the brief's `client_link` a `[[BODY_LINK_HOST]]` host; on a rank page a refusal is not a resolution." },
  client_link_extra: { kind: 'links', remedy: "Remove or rewrite the authored client-domain link — the plan expects none there (a footer site, a non-planned page, or a second occurrence)." },
  dilutor_choice_stale: { kind: 'links', remedy: "The unit is a dilutor choice, not a page — follow `units/dilutor-choice` against the refreshed `update.sources`, retain all supplied group members including already-swapped sources, and rewrite only the choice file." },
  dilutor_swap_pending: { kind: 'links', remedy: "Swap repair: rewrite every Markdown link to `replace_url` so it links `dilutor_url` with an anchor that fits its paragraph, and record the `dilutor_refresh` `idea_id` in the draft's `applied_ideas`." },
  claim_bindings_missing: { kind: 'links', remedy: "Write the evidence draft's `claim_bindings` so every dossier number the page states is bound." },
  generation_missing: { kind: 'links', remedy: "The evidence draft lacks `generation` — add `{source: 'session', session_id, tool_use_id, body_sha256}` bound to the assembled body." },
  raw_url_in_text: { kind: 'paragraphs', remedy: "Delete the bare URL — cite per the page kind instead; a display field just drops it." },
  claim_binding_missing: { kind: 'paragraphs', remedy: "A printed dossier number has no binding — add a `claim_bindings[]` entry resolving it from `provider_context` (a `claims[]` entry on a display field), or remove the number." },
  claim_binding_wrong_provider: { kind: 'paragraphs', remedy: "Fix the draft's `claim_bindings[]` so the bound entry names a real dossier fact, rating, review count, or ranking-evidence key for the right provider." },
  claim_binding_unknown_fact: { kind: 'links', remedy: "Fix the binding so its dossier reference names a real fact, rating, review count, or ranking-evidence key `provider_context` carries, with that entry's `source_url` and `observed_at`." },
  topic_binding_unknown_fact: { kind: 'links', remedy: "Fix the draft's `topic_bindings` so the entry names a `topic_facts` fact id, or remove the stated fact from the body." },
  topic_binding_passage_absent: { kind: 'links', remedy: "Fix the draft's `topic_bindings` so the entry's passage quotes the body verbatim, or remove the stated fact from the body." },
  topic_bindings_missing: { kind: 'links', remedy: "Replace the draft's stale non-array `topic_bindings` with the bindings for the `topic_facts` facts the body actually states." },
  provider_link_wrong_target: { kind: 'links', remedy: "A provider-named anchor must link that provider's `google_business_profile` URL from `provider_context`." },
  provider_website_linked: { kind: 'links', remedy: "Cite the provider's website host in plain text — remove the link." },
  rank_item_link_forbidden: { kind: 'links', remedy: "Remove the link from the top-N rank item — only the client URL inside the client's own ranked item of the `planned_topn_slug` page is allowed." },
  client_link_misplaced: { kind: 'links', remedy: "Move the client URL out of the rank item — it is allowed only inside the client's own ranked item of the `planned_topn_slug` page." },
  ranked_list_section_missing: { kind: 'links', remedy: "Write exactly one numbered list whose items name `ranking.order` providers." },
  ranked_list_numbering: { kind: 'links', remedy: "Set the list's `start` so the first printed item's number equals its rank in `ranking.order`." },
  ranked_list_item_wrong_provider: { kind: 'links', remedy: "Fix the run's order or provider — the item at rank `start+i` must name `ranking.order[start+i-1]`." },
  ranked_list_extra_item: { kind: 'links', remedy: "Trim the printed run so it ends at `ranking.order`'s end." },
  ranked_list_excludes_client: { kind: 'links', remedy: "The brief's `ranked_window` covers the client's rank but the printed run does not — reprint the window." },
  ranked_list_client_link_wrong_item: { kind: 'links', remedy: "Move the client link inside the client's own numbered item when the printed window covers its rank — via `[[BODY_LINK_HOST]]` or the item order — or inside the methodology sentence naming `ranking.label` when the window excludes it." },
  ranked_list_window_mismatch: { kind: 'links', remedy: "Reprint the run to the brief's `ranked_window` — correct items, correct `start` number, correct item count; `ranked_window` is the source of truth." },
  dilutor_link_missing: { kind: 'links', remedy: "Link each `dilutors[]` URL once with a worded non-URL anchor." },
  dilutor_link_duplicate: { kind: 'links', remedy: "Link each `dilutors[]` URL once — remove the extra link." },
  dilutor_anchor_empty: { kind: 'links', remedy: "Give the dilutor link a worded non-URL anchor." },
  dilutor_anchor_is_url: { kind: 'links', remedy: "Give the dilutor link a worded anchor — the anchor must not be the URL itself." },
  outbound_link_unplanned: { kind: 'links', remedy: "Remove or retarget the link — absolute links go only to `dilutors[]` URLs, the planned client URL, or dossier profile URLs." },
  cross_site_heading_repeat: { kind: 'paragraphs', remedy: "Rewrite the named heading in the site's own voice so it no longer matches the sites the item lists." },
  cross_site_sentence_repeat: { kind: 'paragraphs', remedy: "Rewrite the colliding passage so this page's copy no longer repeats the other sites' versions the item lists, per `subroutines/shared/cross-site-copy-rule.md`." },
  cross_site_copy_review: { kind: 'paragraphs', remedy: "Rewrite the colliding passage per `subroutines/shared/cross-site-copy-rule.md`, following the `direction` the item carries in the site's own voice — a finding about a heading resolves by rewriting the heading in reader-facing terms." },
  chrome_copy_invalid: { kind: 'chrome', remedy: "Rewrite `chrome.json` to the contract shape in `write-satellite-content/data/chrome.schema.json` with valid copy in every required field and labels at most the label limit printed under ## Chrome facts, per `subroutines/shared/chrome-copy-instruction.md`." },
  chrome_copy_repeat: { kind: 'chrome', remedy: "Rewrite only the fields the brief's `colliding_fields` names, keep every other field byte-identical, and make each new string normalize-distinct from the brief's `peer_strings`." },
  home_display_invalid: { kind: 'display', remedy: "Rewrite the file to the contract shape `{schema_version: 1, headline: {text, claims}, lines: [{text, claims}]}` with at most three lines, per `subroutines/shared/display-copy-rule.md`." },
  display_link_forbidden: { kind: 'display', remedy: "Remove the link — display fields are plain text." },
  evidence_draft_missing: { kind: 'links', remedy: "Write the evidence draft at evidence/<slug>.json, then rerun assembly." },
  anchor_judgments_body_sha256_missing: { kind: 'links', remedy: "Compute the assembled final body with the final-body command and set anchor_judgments_body_sha256 to its SHA-256 hash." },
  disclaimer_sentence_absent: { kind: 'paragraphs', remedy: "Make each disclaimer_sentences entry quote the session body verbatim, or remove an entry that no longer marks a disclaimer." },
  disclaimer_body_sha256_mismatch: { kind: 'paragraphs', remedy: "Set disclaimer_body_sha256 to the SHA-256 hash of the session body containing the marked disclaimer sentences." },
  no_natural_host: { kind: 'links', remedy: "Give the planned body link a [[BODY_LINK_HOST]] host, or record the refusal in the evidence draft and rerun assembly." },
  multiple_body_link_hosts: { kind: 'links', remedy: "Keep exactly one [[BODY_LINK_HOST]] sentinel for the planned body link, then rerun assembly." },
  body_link_sentinel_leftover: { kind: 'links', remedy: "Remove the [[BODY_LINK_HOST]] sentinel when the brief carries no body client link." },
  dilutor_swap_source_missing: { kind: 'links', remedy: "Restore the pre-repair published body or use the source body supplied by the repair brief before applying the swap." },
  dilutor_swap_count_mismatch: { kind: 'links', remedy: "Replace every replace_url link with dilutor_url, preserving the number of occurrences in the pre-repair source body." },
} satisfies Record<string, FindingRecord>;

export type RepairableCode = keyof typeof FINDING_RECORDS;
export type UnrepairableCode = 'page_unreadable';
export type EmittedCode = RepairableCode | UnrepairableCode;
export type EmittedItem = { code: EmittedCode; detail: string };

export const UNREPAIRABLE_CODES: ReadonlySet<UnrepairableCode> = new Set<UnrepairableCode>(['page_unreadable']);

export const ITEM_KIND: Record<RepairableCode, RepairKind> = Object.fromEntries(
  Object.entries(FINDING_RECORDS).map(([code, record]): [string, RepairKind] => [code, record.kind])
) as Record<RepairableCode, RepairKind>;

export function parseEmittedCode(raw: string): EmittedCode | null {
  if (Object.hasOwn(FINDING_RECORDS, raw)) return raw as RepairableCode;
  if (UNREPAIRABLE_CODES.has(raw as UnrepairableCode)) return raw as UnrepairableCode;
  return null;
}

export function remediesFor(items: readonly EmittedItem[]): { code: RepairableCode; remedy: string }[] {
  const seen = new Set<EmittedCode>();
  const remedies: { code: RepairableCode; remedy: string }[] = [];
  for (const item of items) {
    if (seen.has(item.code)) continue;
    seen.add(item.code);
    if (item.code === 'page_unreadable') continue;
    const record: FindingRecord | undefined = FINDING_RECORDS[item.code];
    if (record === undefined) throw new Error('no finding record for emitted code: ' + item.code);
    remedies.push({ code: item.code, remedy: record.remedy });
  }
  return remedies;
}
