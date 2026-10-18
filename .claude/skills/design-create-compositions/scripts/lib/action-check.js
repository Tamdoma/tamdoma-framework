/**
 * action-check — action-function layer over candidate bindings
 * (action-function-checks D7).
 *
 * checkActionSection({ section, binding, inventory, page, formsConfig?,
 * conditionResolved?, producer? }) runs the action rules Gate 12 does not
 * own and returns { findings, unverified }.
 *
 *   findings:   [{ page, consumerId, target, rule, producer }] where rule is
 *               action-missing | form-provenance.
 *   unverified: [{ page, consumerId, action }] — wired forms whose delivery
 *               is unproven (no delivery probe runs here). Records, never findings.
 *
 * Rule split with checkBinding (each defect fires exactly one rule):
 * form presence, blank action/submit labels and fake hrefs stay with
 * checkBinding (blank-shown / unresolved-ref); this module owns only a
 * missing action on a cta-role section and form provenance. Conditional
 * sections absent on a page are skipped by the CLI before this call, so an
 * optional action absent under its condition passes without reaching here.
 *
 * formsConfig: { entries: [{ action, source, source_ref? }], intakeRoot?: string }
 * parsed from forms.yaml. Entries match by page route + action: the entry's
 * normalized source must equal the page's normalized route and its action
 * must equal the wired value, so one form_id rendering on several routes
 * carries one entry per route. A wired action matching zero or 2+ entries
 * on that route+action pair, an entry without a resolvable source_ref
 * (the provision receipt path under intakeRoot), or a missing intakeRoot
 * is form-provenance. When the page carries no usable route, matching
 * falls back to action alone. No provider call is made here or by any
 * caller.
 *
 * A wired PROVIDER_MARKERS value (e.g. formspark) is a deferred marker: one
 * entry must match on (provider, page route), resolve source_ref to a receipt
 * under intakeRoot whose form_key entry is protection: ready, and the marker
 * then reports that entry's action (the recorded endpoint) as unverified.
 */

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const { PROVIDER_MARKERS, resolvePropValues, normalizeRouteValue } = require('./candidate-binding.js');

// Keep in sync with candidate-binding.js HREF_PROP / ACTION_PROP / SUBMIT_PROP;
// the action fixture suite (link + form cases through the CLI) is the
// agreement test for the shared names.
const HREF_NAME = /href$/i;
const ACTION_NAME = /^action$/i;
const SUBMIT_NAME = /submit/i;

function isActionProp(name) {
  return HREF_NAME.test(name) || ACTION_NAME.test(name) || SUBMIT_NAME.test(name);
}

function declaredCta(section) {
  if (Array.isArray(section.content_atoms)) {
    return section.content_atoms.some((atom) => atom && atom.role === 'cta');
  }
  return section.shape === 'cta';
}

function checkActionSection(args) {
  const { section, binding, inventory, page } = args;
  const formsConfig = args.formsConfig && typeof args.formsConfig === 'object' ? args.formsConfig : null;
  const conditionResolved = args.conditionResolved !== false;
  const producerName = typeof args.producer === 'string' ? args.producer : 'design-create-compositions';
  const consumerId = binding && typeof binding.consumer_id === 'string' ? binding.consumer_id : 'unknown';
  const pageSlug = page && typeof page.slug === 'string' ? page.slug : 'unknown';
  const findings = [];
  const unverified = [];
  const shown = binding && Array.isArray(binding.shown) ? binding.shown : [];

  // --- action-missing --------------------------------------------------------
  // A cta-role section records no action prop at all: the approved design
  // claims an action here (the role) but the binding carries none.
  if (declaredCta(section) && !shown.some(isActionProp)) {
    const suffix = section.conditional === true && conditionResolved ? ' condition-resolved' : '';
    findings.push({
      page: pageSlug,
      consumerId,
      target: 'cta-action' + suffix,
      rule: 'action-missing',
      producer: producerName,
    });
  }

  // --- form provenance -------------------------------------------------------
  // Present action URLs only; missing/blank actions stay with checkBinding.
  // Entries match on (page route, action): a shared form_id renders the same
  // action on several routes with one forms.yaml entry each. No usable page
  // route -> action-only matching (template/unknown pages keep prior
  // behavior).
  const pageRoute = page && typeof page.route === 'string' && page.route.trim().length > 0
    ? normalizeRouteValue(page.route)
    : null;
  const { values } = resolvePropValues(binding, inventory, {});
  const props = binding && binding.props && typeof binding.props === 'object' ? binding.props : {};
  for (const prop of Object.keys(props)) {
    if (!ACTION_NAME.test(prop)) continue;
    const value = values[prop];
    const text = typeof value === 'string' ? value.trim() : '';
    if (text.length === 0) continue;
    const isMarker = PROVIDER_MARKERS.has(text);
    if (formsConfig === null) {
      unverified.push({ page: pageSlug, consumerId, action: text });
      continue;
    }
    const entries = Array.isArray(formsConfig.entries) ? formsConfig.entries : [];
    if (isMarker) {
      const markerMatches = entries.filter((entry) => {
        if (!entry || typeof entry.provider !== 'string' || entry.provider.trim() !== text) return false;
        if (pageRoute === null) return true;
        return typeof entry.source === 'string' && entry.source.trim().length > 0 &&
          normalizeRouteValue(entry.source) === pageRoute;
      });
      if (markerMatches.length === 0) {
        findings.push({
          page: pageSlug, consumerId,
          target: 'action=' + text + ' (no forms.yaml entry)',
          rule: 'form-provenance', producer: producerName,
        });
        continue;
      }
      if (markerMatches.length > 1) {
        findings.push({
          page: pageSlug, consumerId,
          target: 'action=' + text + ' (' + markerMatches.length + ' forms.yaml entries)',
          rule: 'form-provenance', producer: producerName,
        });
        continue;
      }
      const declared = markerMatches[0];
      const intakeRoot = typeof formsConfig.intakeRoot === 'string' ? formsConfig.intakeRoot : null;
      const sourceRef = declared.source_ref;
      const receiptPath = intakeRoot !== null && typeof sourceRef === 'string' && sourceRef.length > 0
        ? path.join(intakeRoot, sourceRef)
        : null;
      let receipt = null;
      if (receiptPath !== null && fs.existsSync(receiptPath)) {
        try {
          receipt = yaml.load(fs.readFileSync(receiptPath, 'utf8'));
        } catch {
          receipt = null;
        }
      }
      const receiptEntries = receipt && Array.isArray(receipt.entries) ? receipt.entries : [];
      const receiptEntry = receiptEntries.find((entry) => entry && entry.key === declared.form_key);
      if (!receiptEntry) {
        findings.push({
          page: pageSlug, consumerId,
          target: 'action=' + text + ' (untraceable declaration)',
          rule: 'form-provenance', producer: producerName,
        });
        continue;
      }
      if (receiptEntry.protection !== 'ready') {
        findings.push({
          page: pageSlug, consumerId,
          target: 'action=' + text + ' (receipt ' + declared.form_key + ' ' + (receiptEntry.protection || 'missing') + ')',
          rule: 'form-provenance', producer: producerName,
        });
        continue;
      }
      unverified.push({ page: pageSlug, consumerId, action: declared.action });
      continue;
    }
    const matches = entries.filter((entry) => {
      if (!entry || typeof entry.action !== 'string' || entry.action.trim() !== text) return false;
      if (pageRoute === null) return true;
      return typeof entry.source === 'string' && entry.source.trim().length > 0 &&
        normalizeRouteValue(entry.source) === pageRoute;
    });
    if (matches.length === 0) {
      findings.push({
        page: pageSlug, consumerId,
        target: 'action=' + text + ' (no forms.yaml entry)',
        rule: 'form-provenance', producer: producerName,
      });
      continue;
    }
    if (matches.length > 1) {
      findings.push({
        page: pageSlug, consumerId,
        target: 'action=' + text + ' (' + matches.length + ' forms.yaml entries)',
        rule: 'form-provenance', producer: producerName,
      });
      continue;
    }
    const sourceRef = matches[0].source_ref;
    const intakeRoot = typeof formsConfig.intakeRoot === 'string' ? formsConfig.intakeRoot : null;
    if (typeof sourceRef !== 'string' || sourceRef.length === 0 || intakeRoot === null ||
        !fs.existsSync(path.join(intakeRoot, sourceRef))) {
      findings.push({
        page: pageSlug, consumerId,
        target: 'action=' + text + ' (untraceable declaration)',
        rule: 'form-provenance', producer: producerName,
      });
    } else {
      unverified.push({ page: pageSlug, consumerId, action: text });
    }
  }

  return { findings, unverified };
}

module.exports = { checkActionSection };
