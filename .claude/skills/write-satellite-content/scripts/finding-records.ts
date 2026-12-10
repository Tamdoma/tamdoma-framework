// finding-records.ts — the one record per emitted finding code: the remedy
// text a repair session resolves it by and the repair kind the unit takes.

export type RepairKind = 'paragraphs' | 'links' | 'review' | 'chrome' | 'display';

export interface FindingRecord {
  kind: RepairKind;
  remedy: string;
}

// Per-code instructions moved from the repair documents. Shared mechanics
// and the chrome and display shapes stay in their injected documents.
export const FINDING_RECORDS = {
  unknown_proper_noun: { kind: 'paragraphs', remedy: "For a page, rewrite the named paragraph to use only names in the brief's `proper_noun_allowlist` or in the provider fact claims and ranking label of `provider_context`. For a display field, rewrite the named field to use only names in the brief's `proper_noun_allowlist` or in the provider fact claims and ranking label of `provider_context`." },
  unsourced_number: { kind: 'paragraphs', remedy: "re-source the number from the brief's `provider_context` or remove it." },
  update_idea_pending: { kind: 'paragraphs', remedy: "the idea is in the brief's `update.ideas`; apply it to the body and record `{ cycle_id, idea_id }` in the draft's `applied_ideas`." },
  body_h1: { kind: 'paragraphs', remedy: "delete the named heading line because the hero prints the planned title; the page's h1 is renderer-owned." },
  meta_description_missing_or_invalid: { kind: 'review', remedy: "rewrite the draft's `meta_description` (non-empty)." },
  provider_context_missing: { kind: 'review', remedy: "keep provider wording inside `provider_context` and the allowlist (names in `provider_context` fact claims and the ranking label are allowed)." },
  evidence_missing: { kind: 'links', remedy: "evidence and link findings. Fix through the draft conversion and fresh anchor judgments in `subroutines/shared/repair-page-procedure.md` in this context." },
  evidence_slug_mismatch: { kind: 'links', remedy: "evidence and link findings. Fix through the draft conversion and fresh anchor judgments in `subroutines/shared/repair-page-procedure.md` in this context." },
  body_hash_mismatch: { kind: 'links', remedy: "evidence and link findings. Fix through the draft conversion and fresh anchor judgments in `subroutines/shared/repair-page-procedure.md` in this context." },
  anchor_judgment_body_mismatch: { kind: 'links', remedy: "evidence and link findings. Fix through the draft conversion and fresh anchor judgments in `subroutines/shared/repair-page-procedure.md` in this context." },
  anchor_judgments_missing: { kind: 'links', remedy: "evidence and link findings. Fix through the draft conversion and fresh anchor judgments in `subroutines/shared/repair-page-procedure.md` in this context." },
  anchor_judgment_missing: { kind: 'links', remedy: "evidence and link findings. Fix through the draft conversion and fresh anchor judgments in `subroutines/shared/repair-page-procedure.md` in this context." },
  anchor_judgment_unmatched: { kind: 'links', remedy: "evidence and link findings. Fix through the draft conversion and fresh anchor judgments in `subroutines/shared/repair-page-procedure.md` in this context." },
  anchor_text_mismatch: { kind: 'links', remedy: "evidence and link findings. Fix through the draft conversion and fresh anchor judgments in `subroutines/shared/repair-page-procedure.md` in this context." },
  link_target_missing: { kind: 'links', remedy: "A missing link target means the injected link never landed — when the repair brief carries `client_link`, give it a `[[BODY_LINK_HOST]]` host or record a refusal." },
  hub_child_link_missing: { kind: 'links', remedy: "link every `children[]` entry's supplied `url`; choose the link text and how often to repeat each child link." },
  client_link_missing: { kind: 'links', remedy: "`client_link_missing` means the planned body link is absent from the page verify names — the homepage of a home site or the `rank_topn_slug` page of a rank site — so give the brief's `client_link` a `[[BODY_LINK_HOST]]` host; on a rank page a refusal is not a resolution. When only the address changed, keep the page copy and point the same link at the planned address." },
  client_link_extra: { kind: 'links', remedy: "`client_link_extra` means an authored client-domain link sits where the plan expects none — a footer site, a non-planned page, or a second occurrence — so remove or rewrite it." },
  dilutor_choice_stale: { kind: 'links', remedy: "the unit is a dilutor choice, not a page; follow `units/dilutor-choice` against the refreshed `update.sources` and rewrite only the choice file. Retain all supplied group members, including already-swapped sources, and follow the unit's legacy rule when the idea has no `slugs`." },
  dilutor_swap_pending: { kind: 'links', remedy: "a swap repair; follow `subroutines/shared/repair-page-procedure.md` in this context." },
  claim_bindings_missing: { kind: 'links', remedy: "Write the evidence draft's `claim_bindings` so every dossier number the page states is bound." },
  generation_missing: { kind: 'links', remedy: "rerun `assemble-page.ts` — it stamps `generation` (source 'session', session_id, tool_use_id, body_sha256) onto the evidence." },
  claim_binding_missing: { kind: 'paragraphs', remedy: "a printed dossier number has no binding. For a display field, the named field prints a dossier number with no binding; add a `claims[]` entry resolving it from `provider_context` or remove the number." },
  claim_binding_wrong_provider: { kind: 'paragraphs', remedy: "fix the draft's `claim_bindings[]` so each entry names a real dossier fact, rating, review count, or ranking-evidence key for the right provider." },
  claim_binding_unknown_fact: { kind: 'links', remedy: "For a page, fix the draft's `claim_bindings[]` so each entry names a real dossier fact, rating, review count, or ranking-evidence key for the right provider. For a display field, the binding's `dossier_ref` names no real dossier entry; fix it to a fact, rating, review count or ranking-evidence key `provider_context` carries, with that entry's `source_url` and `observed_at`." },
  topic_binding_unknown_fact: { kind: 'links', remedy: "the repair brief carries the page's `topic_facts` and its `topic_bindings`. Fix the draft's `topic_bindings` so each entry names a `topic_facts` fact id and its passage verbatim as the body prints it, or remove the stated fact from the body." },
  topic_binding_passage_absent: { kind: 'links', remedy: "the repair brief carries the page's `topic_facts` and its `topic_bindings`. Fix the draft's `topic_bindings` so each entry names a `topic_facts` fact id and its passage verbatim as the body prints it, or remove the stated fact from the body." },
  topic_bindings_missing: { kind: 'links', remedy: "`topic_bindings_missing` is a stale non-array value: replace it with the bindings for the facts the body actually states." },
  provider_link_wrong_target: { kind: 'links', remedy: "a provider-named anchor must link that provider's `google_business_profile` URL." },
  client_link_misplaced: { kind: 'links', remedy: "the client URL in any other rank item, or inside the client's item of a non-planned page." },
  ranked_list_section_missing: { kind: 'links', remedy: "the body carries no, or more than one, numbered list whose items name `ranking.order` providers — write exactly one." },
  ranked_list_numbering: { kind: 'links', remedy: "`<ol start>` equals the first item's rank." },
  ranked_list_item_wrong_provider: { kind: 'links', remedy: "the item at rank `start+i` names `ranking.order[start+i-1]` — fix the run's order or provider." },
  ranked_list_extra_item: { kind: 'links', remedy: "the run prints past `ranking.order`'s end." },
  ranked_list_excludes_client: { kind: 'links', remedy: "the `ranked_window` covers the client's rank but the printed run does not — reprint the window." },
  ranked_list_client_link_wrong_item: { kind: 'links', remedy: "the planned client link belongs inside the client's own numbered item when the printed window covers the client's rank — move it there via `[[BODY_LINK_HOST]]` or the item order — or inside the methodology sentence that names `ranking.label` when the printed window excludes the client's rank." },
  ranked_list_window_mismatch: { kind: 'links', remedy: "the printed run differs from the brief's `ranked_window`: reprint it — correct items, correct `start` number, correct item count. The brief's `ranked_window` is the source of truth for the printed run, and the repair brief carries it; non-topn repairs are unaffected." },
  dilutor_link_missing: { kind: 'links', remedy: "each `dilutors[]` URL linked once with a worded non-URL anchor." },
  dilutor_link_duplicate: { kind: 'links', remedy: "each `dilutors[]` URL linked once with a worded non-URL anchor." },
  dilutor_anchor_empty: { kind: 'links', remedy: "each `dilutors[]` URL linked once with a worded non-URL anchor." },
  dilutor_anchor_is_url: { kind: 'links', remedy: "each `dilutors[]` URL linked once with a worded non-URL anchor." },
  outbound_link_unplanned: { kind: 'links', remedy: "absolute links only to planned dilutors, the planned client URL, or dossier profile URLs. cite the provider's website host in plain text, no link." },
  link_target_not_route: { kind: 'links', remedy: "rewrite the link to copy one of the repair brief's `routes` `url_path` values exactly — no added trailing slash — or remove the link when no route belongs in the page." },
  cross_site_heading_repeat: { kind: 'paragraphs', remedy: "rewrite the named heading in the site's own voice so it no longer matches the sites the item lists." },
  within_site_heading_repeat: { kind: 'paragraphs', remedy: "rename the heading from this page's own subject so it no longer repeats the heading kept on the page the item names." },
  cross_site_sentence_repeat: { kind: 'paragraphs', remedy: "remove the colliding passage(s) the item names or replace its claim with a different fact, so this page's copy no longer repeats the other sites' versions the item lists, following `subroutines/shared/cross-site-copy-rule.md`. A reworded sentence that keeps the same claim and shape still repeats." },
  cross_site_copy_review: { kind: 'paragraphs', remedy: "remove the colliding passage(s) the item names or replace its claim with a different fact, so this page's copy no longer repeats the other sites' versions the item lists, following `subroutines/shared/cross-site-copy-rule.md`. A reworded sentence that keeps the same claim and shape still repeats. A `cross_site_copy_review` item also carries the verdict's `direction` for this page — the judge's concrete structure to use and shapes to avoid; follow it in the site's own voice. A `cross_site_copy_review` finding about a heading is resolved by rewriting the heading in reader-facing terms." },
  chrome_copy_invalid: { kind: 'chrome', remedy: "Resolve the reported shape or field failure using the Chrome shape instructions in this context and `subroutines/shared/chrome-copy-instruction.md`." },
  chrome_copy_repeat: { kind: 'chrome', remedy: "rewrite only the fields named in the brief's `colliding_fields`, leave every other field byte-identical, and make each new string normalize-distinct from the brief's `peer_strings`; the uniqueness rule itself is in `subroutines/shared/chrome-copy-instruction.md`." },
  home_display_invalid: { kind: 'display', remedy: "the file failed the boundary parse; rewrite it to the contract shape in `subroutines/targeted/repair-display.md` in this context." },
  display_link_forbidden: { kind: 'display', remedy: "remove the link; display fields are plain text." },
  evidence_draft_missing: { kind: 'links', remedy: "Write the evidence draft at evidence/<slug>.json, then rerun assembly." },
  anchor_judgments_body_sha256_missing: { kind: 'links', remedy: "Compute the assembled final body with the final-body command and set anchor_judgments_body_sha256 to its SHA-256 hash." },
  disclaimer_sentence_absent: { kind: 'paragraphs', remedy: "Make each disclaimer_sentences entry quote the session body verbatim, or remove an entry that no longer marks a disclaimer." },
  disclaimer_body_sha256_mismatch: { kind: 'paragraphs', remedy: "Set disclaimer_body_sha256 to the SHA-256 hash of the session body containing the marked disclaimer sentences." },
  no_natural_host: { kind: 'links', remedy: "Give the planned body link a [[BODY_LINK_HOST]] host, or record the refusal in the evidence draft and rerun assembly." },
  multiple_body_link_hosts: { kind: 'links', remedy: "Keep exactly one [[BODY_LINK_HOST]] sentinel for the planned body link, then rerun assembly." },
  body_link_sentinel_leftover: { kind: 'links', remedy: "Remove the [[BODY_LINK_HOST]] sentinel when the brief carries no body client link." },
  dilutor_swap_source_missing: { kind: 'links', remedy: "Restore the pre-repair published body or use the source body supplied by the repair brief before applying the swap." },
  dilutor_swap_count_mismatch: { kind: 'links', remedy: "Replace every replace_url link with dilutor_url, preserving the number of occurrences in the pre-repair source body." },
  meta_description_repeat: { kind: 'review', remedy: "rewrite the draft's `meta_description` so it no longer matches the peer text the item names." },
  home_display_repeat: { kind: 'display', remedy: "rewrite only the fields the brief's `colliding_fields` names, leave every other field byte-identical, and make each new string distinct from every value in the brief's `peer_strings`." },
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
