// The production consent-verification decision boundary (consent-lifecycle.md).
// verify-script-execution.js drives this walk against a real browser tab
// through blepsis; the consent-ad-signals test drives the same walk against
// an in-process page double. Every decision — which shape a config selects,
// which cases run in which order, what each case expects, how eval outcomes
// map to refusal tokens — lives here exactly once. The host supplies only
// page IO: evaluate an expression, navigate fresh, compute the provider
// polls.

// Consent Mode v2 signal keys. The folded runtime state always reports all
// four; a key absent from every payload is denied.
const CONSENT_SIGNALS = ['analytics_storage', 'ad_storage', 'ad_user_data', 'ad_personalization'];
const DENIED_MERGED = { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
const GRANTED_MERGED = { analytics_storage: 'granted', ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted' };
const ANALYTICS_MERGED = { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };

// Evaluated in page context. Reads the stored choice from localStorage
// ('granted'/'denied' are the legacy analytics-scope values), folds every
// array-like window.dataLayer entry whose [0] is 'consent' and [1] is
// 'default' or 'update' by merging [2] payloads in order, and prints
// JSON.stringify({choice, merged}) for the gate to parse.
const CONSENT_STATE_EXPRESSION = "(function(){var v=localStorage.getItem('analytics_consent');var c=null;if(v==='granted'||v==='denied'){c=v==='granted'?'accept':'reject'}else if(v!==null){try{var p=JSON.parse(v);c=(p&&p.choice)||null}catch(e){c=null}}var ks=['analytics_storage','ad_storage','ad_user_data','ad_personalization'];var m={};for(var i=0;i<ks.length;i++){m[ks[i]]='denied'}var dl=window.dataLayer||[];for(var j=0;j<dl.length;j++){var e=dl[j];if(e&&typeof e.length==='number'&&e[0]==='consent'&&(e[1]==='default'||e[1]==='update')&&e[2]&&typeof e[2]==='object'){for(var k=0;k<ks.length;k++){if(e[2][ks[k]]!==undefined){m[ks[k]]=e[2][ks[k]]}}}}return JSON.stringify({choice:c,merged:m})})()";

const BANNER_VISIBLE_EXPRESSION = "(()=>{const b=document.querySelector('[data-consent-accept]'); return (b && b.getClientRects().length > 0) ? 'visible' : 'hidden'})()";
const consentAcceptExpression = (expected) => `(()=>{const b=document.querySelector('[data-consent-accept]');if(!b)return 'missing';const start=window.dataLayer.length;b.click();const expected=${JSON.stringify(expected)};return window.dataLayer.slice(start).some(e=>e&&e[0]==='consent'&&e[1]==='update'&&e[2]&&Object.entries(expected).every(([key,value])=>e[2][key]===value||(value==='denied'&&e[2][key]===undefined)))?'clicked':'no_update'})()`;
// The external_cmp grant: dispatches the CMP decision the consent-lifecycle
// contract names, then scans the dataLayer tail appended since the dispatch
// for the consent update the bridge must forward. A bridge that never
// applies it (or never receives it, e.g. a document listener) answers
// 'no_update' and the gate refuses it.
const consentDispatchExpression = (expected) => {
  const payload = JSON.stringify(expected);
  return `(()=>{const start=(window.dataLayer||[]).length;window.dispatchEvent(new CustomEvent('consent_update',{detail:${payload}}));const expected=${payload};return (window.dataLayer||[]).slice(start).some(e=>e&&e[0]==='consent'&&e[1]==='update'&&e[2]&&Object.entries(expected).every(([key,value])=>e[2][key]===value||(value==='denied'&&e[2][key]===undefined)))?'dispatched':'no_update'})()`;
};
const CONSENT_REJECT_EXPRESSION = "(()=>{const b=document.querySelector('[data-consent-reject]'); if(!b) return 'missing'; b.click(); return 'clicked'})()";
const CONSENT_CLEAR_EXPRESSION = "(localStorage.removeItem('analytics_consent'), 'cleared')";
const consentSeedExpression = (value) => `(localStorage.setItem('analytics_consent', ${JSON.stringify(value)}), 'seeded')`;

function mergedMatches(merged, expected) {
  return typeof merged === 'object' && merged !== null
    && CONSENT_SIGNALS.every((signal) => merged[signal] === expected[signal]);
}

// Which verification shape a privacy.consent block selects. Deny-first
// sites need a grant before the provider polls; mode none or a granted
// default needs none. ad_signals true runs the ordered simple_banner
// consent cases from consent-lifecycle.md (accept through legacy_granted)
// instead of the single analytics-only grant.
function consentVerificationShape(consent) {
  const denyFirst =
    (consent.mode === 'simple_banner' || consent.mode === 'external_cmp')
    && consent.default === 'denied';
  const adsOnConsent = denyFirst && consent.mode === 'simple_banner' && consent.ad_signals === true;
  const grantedDefault = consent.mode === 'none' && consent.default === 'granted';
  return {
    denyFirst,
    adsOnConsent,
    grantedDefault,
    grantedDefaultMerged: consent.ad_signals === true ? GRANTED_MERGED : ANALYTICS_MERGED,
    grantStep: adsOnConsent
      ? 'consent cases'
      : consent.mode === 'simple_banner'
        ? 'click [data-consent-accept]'
        : 'consent_update dispatch'
  };
}

// One consent case assertion: the folded dataLayer state must match the
// case's expected signal map; the stored choice and the banner's DOM
// visibility are asserted when the case declares them. A saved case proves
// persistence through the stored choice — the folded restore alone cannot
// tell a re-shown banner from a hidden one. Returns null on a pass, else
// the failure the case produces.
function decideConsentCase(caseName, state, bannerOutput, expected, analyticsConfigPath) {
  const merged = state && state.merged;
  if (!mergedMatches(merged, expected.merged)) {
    return {
      reason: `SCRIPT_EXECUTION_CONSENT_CASE_FAIL: ${caseName}`,
      message: `SCRIPT_EXECUTION_CONSENT_CASE_FAIL: ${caseName}: ${analyticsConfigPath}: merged ${JSON.stringify(merged)} expected ${JSON.stringify(expected.merged)}`
    };
  }
  if (expected.choice !== undefined) {
    const choice = state && typeof state.choice === 'string' ? state.choice : null;
    if (choice !== expected.choice) {
      return {
        reason: `SCRIPT_EXECUTION_CONSENT_CASE_FAIL: ${caseName}`,
        message: `SCRIPT_EXECUTION_CONSENT_CASE_FAIL: ${caseName}: ${analyticsConfigPath}: stored choice ${JSON.stringify(choice)} expected ${JSON.stringify(expected.choice)}`
      };
    }
  }
  if (expected.banner !== undefined && bannerOutput !== expected.banner) {
    return {
      reason: `SCRIPT_EXECUTION_CONSENT_CASE_FAIL: ${caseName}`,
      message: `SCRIPT_EXECUTION_CONSENT_CASE_FAIL: ${caseName}: ${analyticsConfigPath}: banner ${bannerOutput || 'unreadable'} expected ${expected.banner}`
    };
  }
  return null;
}

// The ordered simple_banner ad-signals walk from consent-lifecycle.md,
// as data: accept over a fresh all-denied load, persistence across
// reloads, the provider polls boundary, the reject pair, then the three
// seeded restore rules (scope expand never promotes, scope change keeps
// only still-offered grants, a legacy bare 'granted' reads as an
// analytics-scope accept).
function orderedConsentCases() {
  return [
    { step: 'assert', name: 'accept', fresh: true, expected: { merged: DENIED_MERGED, choice: null, banner: 'visible' } },
    { step: 'accept', expected: GRANTED_MERGED, after: { name: 'accept', expected: { merged: GRANTED_MERGED, banner: 'hidden' } } },
    { step: 'assert', name: 'accept_saved', reload: true, expected: { merged: GRANTED_MERGED, choice: 'accept', banner: 'hidden' } },
    { step: 'compute-polls' },
    { step: 'reject', fresh: true, after: { name: 'reject', expected: { merged: DENIED_MERGED, banner: 'hidden' } } },
    { step: 'assert', name: 'reject_saved', reload: true, expected: { merged: DENIED_MERGED, choice: 'reject', banner: 'hidden' } },
    { step: 'seeded', name: 'reject_scope_expand', seed: JSON.stringify({ scope: ['analytics_storage'], choice: 'reject' }), expected: { merged: DENIED_MERGED, choice: 'reject', banner: 'visible' } },
    { step: 'seeded', name: 'accept_scope_change', seed: JSON.stringify({ scope: ['analytics_storage'], choice: 'accept' }), expected: { merged: ANALYTICS_MERGED, choice: 'accept', banner: 'visible' } },
    { step: 'seeded', name: 'legacy_granted', seed: 'granted', expected: { merged: ANALYTICS_MERGED, choice: 'accept', banner: 'visible' } }
  ];
}

// The canonical consent walk. host supplies page IO and nothing else:
//   evaluate(expression) -> { status, stdout, stderr } one eval in page context
//   navigate() -> null on success, else the host's own failure result
//   computePolls() -> { checks, pollError } the provider polls, started at
//     the ordered walk's boundary and reused in its later failure reports
// Returns { ok: true, report: { grant?, cases?, coverage? }, checks?,
// pollError? } or { ok: false, reason, message, checks? }. Every token and
// message matches the gate's historical stderr exactly.
async function runConsentWalk(consent, shape, host, analyticsConfigPath) {
  const out = { cases: undefined };
  const pushCase = (name) => {
    out.cases = out.cases || [];
    out.cases.push(name);
  };
  const fail = (reason, message, checks) => ({ ok: false, reason, message, checks, report: out });

  const consentEval = async (expression) => {
    const result = await host.evaluate(expression);
    if (result.status !== 0) {
      return {
        error: fail(
          'SCRIPT_EXECUTION_CONSENT_EVAL_FAIL',
          `SCRIPT_EXECUTION_CONSENT_EVAL_FAIL: ${analyticsConfigPath}: ${(result.stderr || `eval exited ${result.status}`).trim().slice(0, 500)}`
        )
      };
    }
    return { output: result.stdout.trim() };
  };

  // blepsis prints the JSON.stringify result as one line; anything else
  // (empty output, an error string) is a parse failure, not a case fail.
  const readState = async () => {
    const stateEval = await consentEval(CONSENT_STATE_EXPRESSION);
    if (stateEval.error !== undefined) return { error: stateEval.error };
    try {
      return { state: JSON.parse(stateEval.output) };
    } catch (error) {
      void error;
      return {
        error: fail(
          'CONSENT_CHOICE_PARSE_FAIL',
          `CONSENT_CHOICE_PARSE_FAIL: ${analyticsConfigPath}: consent eval did not return JSON: ${stateEval.output.slice(0, 300)}`
        )
      };
    }
  };

  const assertCase = async (caseName, expected, checks) => {
    const read = await readState();
    if (read.error !== undefined) return read.error;
    let bannerOutput;
    if (expected.banner !== undefined) {
      const banner = await consentEval(BANNER_VISIBLE_EXPRESSION);
      if (banner.error !== undefined) return banner.error;
      bannerOutput = banner.output;
    }
    const failure = decideConsentCase(caseName, read.state, bannerOutput, expected, analyticsConfigPath);
    if (failure !== null) return fail(failure.reason, failure.message, checks);
    pushCase(caseName);
    return null;
  };

  const acceptUpdateFail = (checks) => fail(
    'SCRIPT_EXECUTION_CONSENT_CASE_FAIL: accept',
    `SCRIPT_EXECUTION_CONSENT_CASE_FAIL: accept: ${analyticsConfigPath}: accept did not queue a consent update granting the offered scope`,
    checks
  );

  const adapterFail = (step, detail, checks) => fail(
    'SCRIPT_EXECUTION_ADAPTER_FAILED',
    `SCRIPT_EXECUTION_ADAPTER_FAILED: grant ${step}: ${detail}`,
    checks
  );

  // The click/dispatch outcome the grant expressions print: 'missing'
  // refuses with the control's own token, 'no_update' refuses as the accept
  // case, anything else unexpected is an adapter failure.
  const clickControl = async (expression, control, missingReason, missingMessage, expectUpdate, checks, failureMode = 'consent-eval') => {
    const result = await host.evaluate(expression);
    if (result.status !== 0) {
      if (failureMode === 'adapter') {
        return adapterFail(
          expectUpdate.step,
          `${(result.stderr || `eval exited ${result.status}`).trim().slice(0, 500) || `eval exited ${result.status}`}`,
          checks
        );
      }
      return fail(
        'SCRIPT_EXECUTION_CONSENT_EVAL_FAIL',
        `SCRIPT_EXECUTION_CONSENT_EVAL_FAIL: ${analyticsConfigPath}: ${(result.stderr || `eval exited ${result.status}`).trim().slice(0, 500)}`,
        checks
      );
    }
    const outcome = result.stdout.trim();
    out.grant = { step: expectUpdate.step, result: outcome };
    if (outcome === 'missing') return fail(missingReason, missingMessage, checks);
    if (outcome === 'no_update') return expectUpdate.noUpdate(checks);
    if (outcome !== expectUpdate.success) {
      return adapterFail(expectUpdate.step, `unexpected eval result: ${outcome.slice(0, 200)}`, checks);
    }
    return null;
  };

  let checks;
  let pollError;

  const computePollsOnce = async () => {
    if (checks !== undefined) return;
    const polls = await host.computePolls();
    checks = polls.checks;
    pollError = polls.pollError;
  };

  const adsItems = shape.adsOnConsent ? orderedConsentCases() : [];
  const pollIndex = adsItems.findIndex((item) => item.step === 'compute-polls');
  const prePollItems = pollIndex === -1 ? [] : adsItems.slice(0, pollIndex);
  const postPollItems = pollIndex === -1 ? [] : adsItems.slice(pollIndex + 1);

  const runOrderedItem = async (item) => {
    if (item.step === 'assert') {
      if (item.fresh) {
        const cleared = await consentEval(CONSENT_CLEAR_EXPRESSION);
        if (cleared.error !== undefined) return cleared.error;
      }
      const navFailed = await host.navigate();
      if (navFailed !== null) return navFailed;
      return assertCase(item.name, item.expected, checks);
    }
    if (item.step === 'accept') {
      const clickFailure = await clickControl(
        consentAcceptExpression(GRANTED_MERGED),
        'accept',
        'SCRIPT_EXECUTION_CONSENT_ACCEPT_MISSING',
        `SCRIPT_EXECUTION_CONSENT_ACCEPT_MISSING: ${analyticsConfigPath}: no [data-consent-accept] control`,
        { step: shape.grantStep, success: 'clicked', noUpdate: acceptUpdateFail },
        checks
      );
      if (clickFailure !== null) return clickFailure;
      return assertCase(item.after.name, item.after.expected, checks);
    }
    if (item.step === 'reject') {
      const cleared = await consentEval(CONSENT_CLEAR_EXPRESSION);
      if (cleared.error !== undefined) return cleared.error;
      const navFailed = await host.navigate();
      if (navFailed !== null) return navFailed;
      const clickFailure = await clickControl(
        CONSENT_REJECT_EXPRESSION,
        'reject',
        'SCRIPT_EXECUTION_CONSENT_REJECT_MISSING',
        `SCRIPT_EXECUTION_CONSENT_REJECT_MISSING: ${analyticsConfigPath}: no [data-consent-reject] control`,
        { step: shape.grantStep, success: 'clicked', noUpdate: (c) => adapterFail(shape.grantStep, 'unexpected eval result: no_update', c) },
        checks
      );
      if (clickFailure !== null) return clickFailure;
      return assertCase(item.after.name, item.after.expected, checks);
    }
    if (item.step === 'seeded') {
      const seeded = await consentEval(consentSeedExpression(item.seed));
      if (seeded.error !== undefined) return seeded.error;
      const navFailed = await host.navigate();
      if (navFailed !== null) return navFailed;
      return assertCase(item.name, item.expected, checks);
    }
    return null;
  };

  if (shape.denyFirst && !shape.adsOnConsent) {
    // Deny-first grant: the declared path runs once, right after navigate,
    // so both first-paint and deferred loaders pass.
    const grantExpression = consent.mode === 'simple_banner'
      ? consentAcceptExpression(ANALYTICS_MERGED)
      : consentDispatchExpression(ANALYTICS_MERGED);
    if (consent.mode === 'simple_banner') {
      const clickFailure = await clickControl(
        grantExpression,
        'accept',
        'SCRIPT_EXECUTION_CONSENT_ACCEPT_MISSING',
        `SCRIPT_EXECUTION_CONSENT_ACCEPT_MISSING: ${analyticsConfigPath}: no [data-consent-accept] control`,
        { step: shape.grantStep, success: 'clicked', noUpdate: acceptUpdateFail },
        undefined,
        'adapter'
      );
      if (clickFailure !== null) return clickFailure;
      const acceptCase = await assertCase('accept', { merged: ANALYTICS_MERGED, banner: 'hidden' });
      if (acceptCase !== null) return acceptCase;
    } else {
      const dispatchFailure = await clickControl(
        grantExpression,
        'bridge',
        'SCRIPT_EXECUTION_CONSENT_CASE_FAIL: bridge',
        `SCRIPT_EXECUTION_CONSENT_CASE_FAIL: bridge: ${analyticsConfigPath}: consent_update dispatch did not queue a consent update granting the offered scope`,
        { step: shape.grantStep, success: 'dispatched', noUpdate: () => fail('SCRIPT_EXECUTION_CONSENT_CASE_FAIL: bridge', `SCRIPT_EXECUTION_CONSENT_CASE_FAIL: bridge: ${analyticsConfigPath}: consent_update dispatch did not queue a consent update granting the offered scope`) },
        undefined,
        'adapter'
      );
      if (dispatchFailure !== null) return dispatchFailure;
      out.coverage = 'bridge';
    }
    await computePollsOnce();
  } else if (shape.grantedDefault) {
    const defaultCase = await assertCase('default', { merged: shape.grantedDefaultMerged });
    if (defaultCase !== null) return defaultCase;
    await computePollsOnce();
  } else if (shape.adsOnConsent) {
    for (const item of prePollItems) {
      const failure = await runOrderedItem(item);
      if (failure !== null) return failure;
    }
    await computePollsOnce();
    for (const item of postPollItems) {
      const failure = await runOrderedItem(item);
      if (failure !== null) return failure;
    }
  } else {
    await computePollsOnce();
  }

  return { ok: true, report: out, checks, pollError };
}

module.exports = {
  CONSENT_SIGNALS,
  DENIED_MERGED,
  GRANTED_MERGED,
  ANALYTICS_MERGED,
  CONSENT_STATE_EXPRESSION,
  BANNER_VISIBLE_EXPRESSION,
  CONSENT_REJECT_EXPRESSION,
  CONSENT_CLEAR_EXPRESSION,
  consentAcceptExpression,
  consentDispatchExpression,
  consentSeedExpression,
  mergedMatches,
  consentVerificationShape,
  decideConsentCase,
  orderedConsentCases,
  runConsentWalk
};
