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
 * formsConfig: { entries: [{ action, source_ref? }], intakeRoot?: string }
 * parsed from forms.yaml. A form action matching zero or 2+ entries, an
 * entry without a resolvable source_ref, or a missing intakeRoot is
 * form-provenance. No provider call is made here or by any caller.
 */

const fs = require('fs');
const path = require('path');
const { resolvePropValues } = require('./candidate-binding.js');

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
  const { values } = resolvePropValues(binding, inventory, {});
  const props = binding && binding.props && typeof binding.props === 'object' ? binding.props : {};
  for (const prop of Object.keys(props)) {
    if (!ACTION_NAME.test(prop)) continue;
    const value = values[prop];
    const text = typeof value === 'string' ? value.trim() : '';
    if (text.length === 0) continue;
    if (formsConfig === null) {
      unverified.push({ page: pageSlug, consumerId, action: text });
      continue;
    }
    const entries = Array.isArray(formsConfig.entries) ? formsConfig.entries : [];
    const matches = entries.filter((entry) =>
      entry && typeof entry.action === 'string' && entry.action.trim() === text);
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
