#!/usr/bin/env bun
// D16 enum-drift check: every `enum` in the satellite schema set must map to its
// D3 owner export (or an explicitly pinned schema-owned literal list). Closed
// world: an enum with no mapping-table entry fails, and any difference from the
// owner fails.
//
// Schema set (leaf scope): .claude/workspaces/seo/satellite-network/schemas/*.schema.json
// plus data/*.schema.json of skills this leaf touched: arch-define-entity,
// arch-differentiate-satellite-anatomy, write-satellite-content,
// test-audit-satellite-network.
//
// Usage:
//   bun .claude/workspaces/seo/satellite-network/scripts/verify-satellite-vocabulary-enums.ts
//   bun ... --schema-dir <dir>   (dir of basename-keyed schema overrides; negative proof)

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', '..');
const SKILL = (rel: string): string => '.claude/skills/' + rel;
const WORKSPACE_SCHEMA_DIR = '.claude/workspaces/seo/satellite-network/schemas';
const TOUCHED_SKILL_SCHEMA_DIRS = [
  SKILL('arch-define-entity/data'),
  SKILL('arch-differentiate-satellite-anatomy/data'),
  SKILL('write-satellite-content/data'),
  SKILL('test-audit-satellite-network/data')
];

const schemaFiles = (dirRel: string): string[] =>
  readdirSync(join(REPO, dirRel))
    .filter((name) => name.endsWith('.schema.json'))
    .map((name) => dirRel + '/' + name);

// ---------- owner extraction ----------

// ts:        runtime array export compared as a set
// ts_keys:   Object.keys of a runtime record export compared as a set
// ts_literal: string-literal union pulled from a type alias or interface member
// subset:    schema enum must be a subset of the owner export array (conditional schema branches)
// pinned:    schema-owned literal list; the pin is the closed-world entry
type Owner =
  | { kind: 'ts'; file: string; exportName: string }
  | { kind: 'ts_keys'; file: string; exportName: string }
  | { kind: 'ts_literal'; file: string; decl: string }
  | { kind: 'subset'; file: string; exportName: string }
  | { kind: 'pinned'; values: Array<string | number> };

const tsSourceCache = new Map<string, string>();
const tsSource = (file: string): string => {
  const cached = tsSourceCache.get(file);
  if (cached !== undefined) return cached;
  const source = readFileSync(join(REPO, file), 'utf8');
  tsSourceCache.set(file, source);
  return source;
};

const escapeRe = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Extracts string-literal union members for a declaration:
//   'PageKind'            -> export type PageKind = 'a' | 'b' | ...
//   'CheckResult.status'  -> inside interface CheckResult { status: 'a' | 'b' }
//   'status'              -> first interface member `status: 'a' | 'b'` in the file
const literalUnionMembers = (file: string, decl: string): string[] => {
  const src = tsSource(file);
  const dot = decl.indexOf('.');
  let union = '';
  if (dot > 0) {
    const iface = decl.slice(0, dot);
    const member = decl.slice(dot + 1);
    const block = src.match(new RegExp('interface\\s+' + escapeRe(iface) + '[^{]*\\{([\\s\\S]*?)\\n\\}'));
    if (block !== null) {
      const memberMatch = block[1].match(new RegExp(escapeRe(member) + '\\s*:\\s*([^;]+)'));
      if (memberMatch !== null) union = memberMatch[1];
    }
  }
  if (union === '') {
    const memberMatch = src.match(new RegExp('\\b' + escapeRe(decl) + '\\s*:\\s*([^;]+)'));
    if (memberMatch !== null && /'[^']*'/.test(memberMatch[1])) union = memberMatch[1];
  }
  if (union === '') {
    const alias = src.match(new RegExp('type\\s+' + escapeRe(decl) + '\\s*=\\s*([^;]+)'));
    if (alias !== null) union = alias[1];
  }
  const literals = [...union.matchAll(/'([^']+)'/g)].map((match) => match[1]);
  if (literals.length === 0) {
    throw new Error('ENUM_OWNER_UNRESOLVED: ' + file + ' decl ' + JSON.stringify(decl) + ' produced no literal union');
  }
  return literals;
};

const ownerValues = (owner: Owner): Array<string | number> => {
  if (owner.kind === 'pinned') return owner.values;
  if (owner.kind === 'ts_literal') return literalUnionMembers(owner.file, owner.decl);
  const moduleExports = require(join(REPO, owner.file)) as Record<string, unknown>;
  const exported = moduleExports[owner.exportName];
  if (exported === undefined) throw new Error('ENUM_OWNER_UNRESOLVED: ' + owner.file + ' has no export ' + owner.exportName);
  if (owner.kind === 'ts_keys') return Object.keys(exported as Record<string, unknown>);
  if (Array.isArray(exported)) return exported.map(String);
  throw new Error('ENUM_OWNER_UNRESOLVED: ' + owner.file + '#' + owner.exportName + ' is not an array');
};

// ---------- mapping table ----------

const PERSONA_TS = SKILL('arch-define-entity/scripts/generate-persona.ts');
const VOCAB_TS = '.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts';
const SITE_STATE_TS = '.claude/workspaces/seo/satellite-network/lib/site-state.ts';
const LEDGER_TS = '.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts';
const UPDATE_CYCLE_TS = '.claude/workspaces/seo/satellite-network/lib/update-cycle.ts';
const AUDIT_CORE_TS = SKILL('test-audit-satellite-network/scripts/audit-core.ts');
const STATE_TYPES_TS = SKILL('cast-satellite-status-report/scripts/lib/state-types.ts');
const SITEMAP_TS = SKILL('arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts');
const LEDGER = WORKSPACE_SCHEMA_DIR + '/ledger.schema.json::';
const CONFIG = WORKSPACE_SCHEMA_DIR + '/satellite-network-config.schema.json::';
const SITEMAP_SCHEMA = SKILL('arch-differentiate-satellite-anatomy/data/sitemap.schema.json') + '::';

const T = (file: string, exportName: string): Owner => ({ kind: 'ts', file, exportName });
const K = (file: string, exportName: string): Owner => ({ kind: 'ts_keys', file, exportName });
const L = (file: string, decl: string): Owner => ({ kind: 'ts_literal', file, decl });
const SUB = (file: string, exportName: string): Owner => ({ kind: 'subset', file, exportName });
const P = (...values: Array<string | number>): Owner => ({ kind: 'pinned', values });

const siteType = T(VOCAB_TS, 'SITE_TYPES');
const pageKind = T(VOCAB_TS, 'PAGE_KINDS');
const sensory = L(PERSONA_TS, 'VoiceSeed.sensory_preference');

const OWNER_TABLE: Record<string, Owner> = {
  [LEDGER + '/$defs/network_state']: L(STATE_TYPES_TS, 'NetworkLifecycleState'),
  [LEDGER + '/$defs/site_state']: K(SITE_STATE_TS, 'SITE_STATE_TRANSITIONS'),
  [LEDGER + '/$defs/site_ledger/properties/site_type']: siteType,
  [LEDGER + '/$defs/site_ledger/properties/hosting_platform']: P('cloudflare_pages', 'cloudflare_workers'),
  [LEDGER + '/$defs/drip_state']: P('pending', 'active', 'paused', 'archived'),
  [LEDGER + '/$defs/domain_state/properties/mode']: L(LEDGER_TS, 'SiteLedgerDomain.mode'),
  [LEDGER + '/$defs/domain_state/properties/status']: L(LEDGER_TS, 'SiteLedgerDomain.status'),
  [LEDGER + '/$defs/purchase_approval/properties/sites/items/properties/mode']: L(LEDGER_TS, 'PurchaseApprovalSite.mode'),
  [LEDGER + '/$defs/phase_log_item/properties/status']: L(LEDGER_TS, 'PhaseLogEntry.status'),
  [LEDGER + '/$defs/phase_log_item/properties/event_type']: P('force_reset', 'status_refresh', 'teardown_transition', 'handoff_marked', 'republish'),
  [LEDGER + '/$defs/teardown_state/properties/status']: P('requested', 'in_progress', 'completed'),
  [LEDGER + '/$defs/indexing_item/properties/provider']: P('indexnow', 'google_search_console', 'manual'),
  [LEDGER + '/$defs/indexing_item/properties/status']: P('queued', 'submitted', 'failed'),
  [LEDGER + '/$defs/operator_intent_record/properties/intent_id']: P('init', 'status', 'resume', 'approve', 'reject_or_halt', 'mark_handoff', 'drip', 'teardown', 'republish', 'renderer_upgrade'),
  [LEDGER + '/$defs/operator_intent_record/properties/status']: P('requested', 'completed', 'failed'),
  [LEDGER + '/properties/_schema_version']: L(LEDGER_TS, 'LedgerSchemaVersion'),
  // tear_down_state owner is teardown-core's LedgerState union, but it is unexported and
  // double-quoted (the L extractor reads single-quoted literals), so the pin stands in.
  [LEDGER + '/properties/tear_down_state']: P('none', 'stage_1_running', 'cooldown', 'stage_2_running', 'stage_2_failed', 'archived', 'aborted'),
  [LEDGER + '/$defs/cycle_site/oneOf/0/properties/state']: L(UPDATE_CYCLE_TS, 'CycleSiteBase.state'),
  [LEDGER + '/$defs/cycle_site/oneOf/1/properties/state']: L(UPDATE_CYCLE_TS, 'CycleSiteBase.state'),
  [LEDGER + '/$defs/update_idea/oneOf/0/properties/page_kind']: SUB(VOCAB_TS, 'PAGE_KINDS'),
  [LEDGER + '/$defs/idea_outcome/oneOf/2/properties/reason']: L(UPDATE_CYCLE_TS, 'RejectReason'),
  [CONFIG + '/properties/package/properties/size']: P(5, 10, 15),
  [CONFIG + '/properties/package/properties/tier']: P('starter', 'standard', 'authority'),
  [CONFIG + '/properties/client/properties/source']: P('manual', 'crm', 'import'),
  [CONFIG + '/properties/strategy/properties/authority_linking']: P('none', 'client_only', 'tiered'),
  [CONFIG + '/properties/strategy/properties/approval_mode']: P('site', 'network'),
  [CONFIG + '/properties/cross_link_mode']: P('off', 'mesh', 'daisy_chain'),
  [CONFIG + '/properties/body_link_target_unsatisfied_policy']: P('halt', 'warn', 'operator_override'),
  [CONFIG + '/properties/infrastructure/properties/registrar']: P('cloudflare', 'namecheap', 'manual'),
  [CONFIG + '/properties/infrastructure/properties/hosting']: P('cloudflare_pages', 'cloudflare_workers', 'static_export', 'manual'),
  [CONFIG + '/properties/infrastructure/properties/rotation_strategy']: P('balanced', 'registrar_isolated', 'hosting_isolated'),
  [CONFIG + '/properties/infrastructure/properties/cf_deploy_rotation_strategy']: P('round_robin', 'sticky'),
  [CONFIG + '/properties/content/properties/language']: P('en'),
  [CONFIG + '/properties/content/properties/tone']: P('local_service', 'editorial', 'comparison'),
  [CONFIG + '/properties/content/properties/rewrite_policy']: P('unique', 'substantially_unique'),
  [CONFIG + '/properties/images/properties/strategy']: P('generated', 'stock_curated', 'client_provided', 'mixed'),
  [CONFIG + '/properties/images/properties/folder_mode']: P('per_page'),
  [CONFIG + '/properties/images/properties/alt_text_policy']: P('local_relevant', 'descriptive'),
  [CONFIG + '/properties/indexing/properties/provider']: P('indexnow', 'google_search_console', 'manual', 'none'),
  [CONFIG + '/properties/indexing/properties/submission_mode']: P('after_live', 'after_approval', 'manual'),
  [CONFIG + '/properties/deployment/properties/strategy']: P('cloudflare_pages', 'cloudflare_workers', 'manual_static', 'deferred'),
  [CONFIG + '/properties/deployment/properties/hosting_provider']: P('cloudflare_pages', 'cloudflare_workers', 'manual'),
  [CONFIG + '/properties/deployment/properties/domain_mode']: P('new_domains', 'existing_domains', 'mixed'),
  [CONFIG + '/properties/pool_exhaustion_strategy']: P('block_at_network_planning', 'halt', 'reuse_with_variance'),
  [CONFIG + '/$defs/site/properties/site_type']: siteType,
  [CONFIG + '/$defs/site/properties/domain/properties/mode']: L(LEDGER_TS, 'SiteLedgerDomain.mode'),
  [CONFIG + '/$defs/entity_intake/properties/address_mode']: P('street', 'service_area_only'),
  [CONFIG + '/$defs/entity_intake/properties/relationship_to_client']: P('owned', 'authorized_partner', 'subsidiary', 'franchise', 'affiliate'),
  [CONFIG + '/$defs/site_override/properties/overrides/properties/site_type']: siteType,
  [CONFIG + '/$defs/site_override/properties/overrides/properties/domain/properties/mode']: L(LEDGER_TS, 'SiteLedgerDomain.mode'),
  [WORKSPACE_SCHEMA_DIR + '/voice-seed.schema.json::/properties/sensory_preference']: sensory,
  [WORKSPACE_SCHEMA_DIR + '/satellite-tokens.schema.json::/allOf/0/if/properties/meta/properties/theme_mode']: P('dark', 'both'),
  [WORKSPACE_SCHEMA_DIR + '/satellite-tokens.schema.json::/allOf/1/if/properties/meta/anyOf/1/properties/theme_mode']: P('light', 'both'),
  [SKILL('arch-define-entity/data/persona.schema.json') + '::/properties/brand_archetype']: T(PERSONA_TS, 'BRAND_ARCHETYPES'),
  [SKILL('arch-define-entity/data/persona.schema.json') + '::/properties/temperament']: T(PERSONA_TS, 'TEMPERAMENTS'),
  [SKILL('arch-define-entity/data/persona.schema.json') + '::/properties/voice_seed/properties/sensory_preference']: sensory,
  [SITEMAP_SCHEMA + '/properties/site_type']: siteType,
  [SITEMAP_SCHEMA + '/properties/pages/items/properties/page_kind']: pageKind,
  [SITEMAP_SCHEMA + '/allOf/0/then/properties/pages/items/properties/page_kind']: SUB(VOCAB_TS, 'PAGE_KINDS'),
  [SITEMAP_SCHEMA + '/allOf/1/then/properties/pages/items/properties/page_kind']: SUB(VOCAB_TS, 'PAGE_KINDS'),
  [SITEMAP_SCHEMA + '/allOf/2/then/properties/pages/items/properties/page_kind']: SUB(VOCAB_TS, 'PAGE_KINDS'),
  [SITEMAP_SCHEMA + '/allOf/3/then/properties/pages/items/properties/page_kind']: SUB(VOCAB_TS, 'PAGE_KINDS'),
  [SKILL('arch-differentiate-satellite-anatomy/data/providers.schema.json') + '::/properties/geographies/items/properties/ranking/properties/direction']: L(SITEMAP_TS, 'direction'),
  [SKILL('arch-differentiate-satellite-anatomy/data/providers.schema.json') + '::/$defs/mapsRead/properties/outcome']: L(SKILL('arch-discover-providers/scripts/build-providers.ts'), 'MapsRead.outcome'),
  [SKILL('write-satellite-content/data/page-frontmatter.schema.json') + '::/properties/kind']: pageKind,
  [SKILL('write-satellite-content/data/refusals.schema.json') + '::/$defs/refusal/properties/planned_position']: P('body', 'footer'),
  [SKILL('write-satellite-content/data/refusals.schema.json') + '::/$defs/refusal/properties/reason']: P('no_natural_host', 'topic_mismatch', 'anchor_text_mismatch', 'planned_position_impossible', 'deterministic_probe_rejected'),
  [SKILL('write-satellite-content/data/page-evidence.schema.json') + '::/$defs/refusal/properties/planned_position']: P('body', 'footer'),
  // dossier_ref kind owner is ClaimBindingRefKind in content-weaver-contract.ts, but it is
  // double-quoted (the L extractor reads single-quoted literals), so the pin stands in.
  [SKILL('write-satellite-content/data/page-evidence.schema.json') + '::/$defs/claim_binding/properties/dossier_ref/properties/kind']: P('fact', 'google_rating', 'google_review_count', 'ranking_evidence'),
  [SKILL('write-satellite-content/data/page-evidence.schema.json') + '::/$defs/refusal/properties/reason']: P('no_natural_host', 'topic_mismatch', 'anchor_text_mismatch', 'planned_position_impossible', 'deterministic_probe_rejected'),
  [SKILL('write-satellite-content/data/weave-manifest.schema.json') + '::/$defs/drift_acceptance/properties/artifact']: P('persona', 'sitemap', 'link_plan', 'dilutors', 'model', 'voice_seed_schema'),
  [SKILL('write-satellite-content/data/weave-manifest.schema.json') + '::/$defs/page/properties/state']: P('completed', 'in_flight', 'not_started'),
  [SKILL('write-satellite-content/data/weave-manifest.schema.json') + '::/$defs/link/properties/kind']: P('client', 'dilutor'),
  [SKILL('write-satellite-content/data/weave-manifest.schema.json') + '::/$defs/link/properties/position']: P('footer', 'body', 'dilutor'),
  [SKILL('test-audit-satellite-network/data/audit-report.schema.json') + '::/properties/checks/items/properties/status']: L(AUDIT_CORE_TS, 'CheckResult.status'),
  [SKILL('test-audit-satellite-network/data/audit-report.schema.json') + '::/properties/checks/items/properties/severity']: L(AUDIT_CORE_TS, 'CheckResult.severity'),
    // readiness overall_status is Exclude<AuditStatus, 'skipped'>; pinned to the schema contract
  [SKILL('test-audit-satellite-network/data/audit-report.schema.json') + '::/properties/overall_status']: P('pass', 'fail', 'blocked'),
  [SKILL('test-audit-satellite-network/data/network-comparison.schema.json') + '::/properties/pairwise/items/properties/metric']: L(AUDIT_CORE_TS, 'NetworkPairwiseResult.metric'),
  [SKILL('test-audit-satellite-network/data/network-comparison.schema.json') + '::/properties/pairwise/items/properties/threshold_source']: P('config', 'schema_default'),
  [SKILL('test-audit-satellite-network/data/per-site-comparison-payload.schema.json') + '::/properties/_schema_version']: L(AUDIT_CORE_TS, 'Payload._schema_version'),
  // Conditional subschema: {3.1.0, 3.2.0} payloads require tag_shingles; pinned
  // like the other conditional-enum entries (they map no single TS union).
  [SKILL('test-audit-satellite-network/data/per-site-comparison-payload.schema.json') + '::/allOf/1/if/properties/_schema_version']: P('3.1.0', '3.2.0'),
  [SKILL('test-audit-satellite-network/data/network-comparison.schema.json') + '::/properties/pairwise/items/properties/status']: L(AUDIT_CORE_TS, 'NetworkPairwiseResult.status'),
  [SKILL('test-audit-satellite-network/data/network-comparison.schema.json') + '::/properties/overall_status']: L(AUDIT_CORE_TS, 'AuditStatus'),
  // review region owner is ReviewRegion in satellite-review-records.ts, but it is
  // double-quoted (the L extractor reads single-quoted literals), so the pin stands in.
  [SKILL('test-audit-satellite-network/data/per-site-comparison-payload.schema.json') + '::/properties/tag_shingles/items/properties/region']: P('chrome', 'main'),
  [SKILL('test-audit-satellite-network/data/network-comparison.schema.json') + '::/properties/advisory_near_similarity/items/properties/region']: P('chrome', 'main')
};

// ---------- enum discovery ----------

interface FoundEnum { pointer: string; values: unknown[] }

const collectEnums = (node: unknown, pointer: string, out: FoundEnum[]): void => {
  if (Array.isArray(node)) {
    node.forEach((item, index) => { collectEnums(item, pointer + '/' + index, out); });
    return;
  }
  if (typeof node !== 'object' || node === null) return;
  for (const [key, value] of Object.entries(node)) {
    if (key === 'enum' && Array.isArray(value)) out.push({ pointer, values: value });
    else collectEnums(value, pointer + '/' + key.replace(/~/g, '~0').replace(/\//g, '~1'), out);
  }
};

const norm = (values: unknown[]): string => JSON.stringify([...values].map(String).sort());

const main = (): number => {
  const argIndex = process.argv.indexOf('--schema-dir');
  const overrideDir = argIndex >= 0 ? resolve(process.argv[argIndex + 1]) : null;
  const files = [WORKSPACE_SCHEMA_DIR, ...TOUCHED_SKILL_SCHEMA_DIRS].flatMap(schemaFiles);
  const failures: string[] = [];
  let checked = 0;
  for (const rel of files) {
    const override = overrideDir !== null ? join(overrideDir, basename(rel)) : null;
    const path = override !== null && existsSync(override) ? override : join(REPO, rel);
    const doc = JSON.parse(readFileSync(path, 'utf8')) as unknown;
    const found: FoundEnum[] = [];
    collectEnums(doc, '', found);
    for (const entry of found) {
      checked += 1;
      const at = rel + entry.pointer;
      const owner = OWNER_TABLE[rel + '::' + entry.pointer];
      if (owner === undefined) {
        failures.push('ENUM_UNMAPPED ' + at + ' values=' + JSON.stringify(entry.values));
        continue;
      }
      let expected: Array<string | number>;
      try {
        expected = ownerValues(owner);
      } catch (error) {
        failures.push('ENUM_OWNER_ERROR ' + at + ' ' + (error as Error).message);
        continue;
      }
      if (owner.kind === 'subset') {
        const allowed = new Set(expected.map(String));
        const outside = entry.values.map(String).filter((value) => !allowed.has(value));
        if (outside.length > 0) failures.push('ENUM_DRIFT ' + at + ' outside owner: ' + outside.join(','));
        continue;
      }
      if (norm(entry.values) !== norm(expected)) {
        failures.push('ENUM_DRIFT ' + at + ' schema=' + norm(entry.values) + ' owner=' + norm(expected));
      }
    }
  }
  if (failures.length > 0) {
    console.error('ENUM_CHECK FAIL');
    for (const failure of failures) console.error('  ' + failure);
    return 1;
  }
  console.log('ENUM_CHECK PASS files=' + files.length + ' enums=' + checked + (overrideDir !== null ? ' (override dir ' + overrideDir + ')' : ''));
  return 0;
};

if (import.meta.main) process.exit(main());
