import type { ReviewCspVerdict, ReviewRequestKind } from '../../../../integrations/lens/review-csp-contract';
import {
  REVIEW_API_ORIGIN,
  REVIEW_SCRIPT_ORIGIN,
  REVIEW_STYLESHEET_ORIGIN
} from '../../../../integrations/lens/review-csp-contract';

type EffectiveDirectives = Record<ReviewRequestKind, ReviewCspVerdict['governing_directives']>;

export type ReviewCspCase = {
  name: string;
  inputPolicies: readonly string[];
  expectedOutputPolicies: readonly string[];
  expectedEffectiveDirectives: readonly EffectiveDirectives[];
  expectedOutputAllowed?: boolean;
  expectedEvaluationSyntaxError?: boolean;
  reportOnlyPolicies?: readonly string[];
  connector?: { headerPolicyCount: number; expectedAllowed: boolean; expectedSyntaxError?: never }
    | { headerPolicyCount: number; expectedAllowed?: never; expectedSyntaxError: true };
};

const specificDirectives: EffectiveDirectives = {
  'script-element': ['script-src'],
  'stylesheet-element': ['style-src'],
  'api-connection': ['connect-src'],
  'inline-style': ['style-src', 'style-src'],
  'image-element': [null]
};

const elementDirectives: EffectiveDirectives = {
  'script-element': ['script-src-elem'],
  'stylesheet-element': ['style-src-elem'],
  'api-connection': ['connect-src'],
  'inline-style': ['style-src-elem', 'style-src'],
  'image-element': [null]
};

const unrestrictedDirectives: EffectiveDirectives = {
  'script-element': [null],
  'stylesheet-element': [null],
  'api-connection': [null],
  'inline-style': [null, null],
  'image-element': [null]
};

const allowedPolicy = `script-src ${REVIEW_SCRIPT_ORIGIN}; style-src ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src ${REVIEW_API_ORIGIN}`;

export const REVIEW_CSP_CASES: readonly ReviewCspCase[] = [
  {
    name: 'absent-policy',
    inputPolicies: [],
    expectedOutputPolicies: [],
    expectedEffectiveDirectives: [],
    connector: { headerPolicyCount: 0, expectedAllowed: true }
  },
  {
    name: 'absent-request-chains-with-unrelated-directives',
    inputPolicies: ["base-uri 'self'; form-action 'self'; frame-ancestors 'none'; report-uri /csp; sandbox allow-scripts"],
    expectedOutputPolicies: ["base-uri 'self'; form-action 'self'; frame-ancestors 'none'; report-uri /csp; sandbox allow-scripts"],
    expectedEffectiveDirectives: [unrestrictedDirectives]
  },
  {
    name: 'default-only-self',
    inputPolicies: ["default-src 'self'; base-uri 'self'"],
    expectedOutputPolicies: [`default-src 'self'; base-uri 'self'; script-src 'self' ${REVIEW_SCRIPT_ORIGIN}; style-src 'self' ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src 'self' ${REVIEW_API_ORIGIN}; img-src 'self' ${REVIEW_API_ORIGIN}`],
    expectedEffectiveDirectives: [{ ...specificDirectives, 'image-element': ['img-src'] }]
  },
  {
    name: 'default-only-none',
    inputPolicies: ["default-src 'none'; frame-ancestors 'none'"],
    expectedOutputPolicies: [`default-src 'none'; frame-ancestors 'none'; script-src ${REVIEW_SCRIPT_ORIGIN}; style-src ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src ${REVIEW_API_ORIGIN}; img-src ${REVIEW_API_ORIGIN}`],
    expectedEffectiveDirectives: [{ ...specificDirectives, 'image-element': ['img-src'] }]
  },
  {
    name: 'explicit-base-directives',
    inputPolicies: ["script-src 'self'; style-src 'self'; connect-src 'self'"],
    expectedOutputPolicies: [`script-src 'self' ${REVIEW_SCRIPT_ORIGIN}; style-src 'self' ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src 'self' ${REVIEW_API_ORIGIN}`],
    expectedEffectiveDirectives: [specificDirectives]
  },
  {
    name: 'explicit-element-overrides',
    inputPolicies: ["default-src 'self'; script-src 'self'; script-src-elem 'self'; style-src 'self'; style-src-elem 'self'; connect-src 'self'"],
    expectedOutputPolicies: [`default-src 'self'; script-src 'self'; script-src-elem 'self' ${REVIEW_SCRIPT_ORIGIN}; style-src 'self' 'unsafe-inline'; style-src-elem 'self' ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src 'self' ${REVIEW_API_ORIGIN}; img-src 'self' ${REVIEW_API_ORIGIN}`],
    expectedEffectiveDirectives: [{ ...elementDirectives, 'image-element': ['img-src'] }]
  },
  {
    name: 'explicit-inline-style-overrides',
    inputPolicies: ["style-src 'self'; style-src-elem 'none'; style-src-attr 'none'"],
    expectedOutputPolicies: [`style-src 'self'; style-src-elem ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; style-src-attr 'unsafe-inline'`],
    expectedEffectiveDirectives: [{
      'script-element': [null],
      'stylesheet-element': ['style-src-elem'],
      'api-connection': [null],
      'inline-style': ['style-src-elem', 'style-src-attr'],
      'image-element': [null]
    }],
    connector: { headerPolicyCount: 1, expectedAllowed: false }
  },
  {
    name: 'admitted-inline-style-overrides',
    inputPolicies: [`style-src 'self'; style-src-elem ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; style-src-attr 'unsafe-inline'`],
    expectedOutputPolicies: [`style-src 'self'; style-src-elem ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; style-src-attr 'unsafe-inline'`],
    expectedEffectiveDirectives: [{
      'script-element': [null],
      'stylesheet-element': ['style-src-elem'],
      'api-connection': [null],
      'inline-style': ['style-src-elem', 'style-src-attr'],
      'image-element': [null]
    }],
    connector: { headerPolicyCount: 1, expectedAllowed: true }
  },
  {
    name: 'request-specific-none',
    inputPolicies: ["script-src 'none'; style-src 'none'; connect-src 'none'"],
    expectedOutputPolicies: [allowedPolicy],
    expectedEffectiveDirectives: [specificDirectives]
  },
  {
    name: 'first-duplicate-directive-governs',
    inputPolicies: [`script-src 'none'; script-src ${REVIEW_SCRIPT_ORIGIN}; style-src ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src ${REVIEW_API_ORIGIN}`],
    expectedOutputPolicies: [allowedPolicy.replace('; style-src', `; script-src ${REVIEW_SCRIPT_ORIGIN}; style-src`)],
    expectedEffectiveDirectives: [specificDirectives],
    connector: { headerPolicyCount: 1, expectedAllowed: false }
  },
  {
    name: 'mixed-casing-and-spacing',
    inputPolicies: ["ScRiPt-SrC    'self'; STYLE-SRC\t'self'; CONNECT-SRC  'self'"],
    expectedOutputPolicies: [`ScRiPt-SrC 'self' ${REVIEW_SCRIPT_ORIGIN}; STYLE-SRC 'self' ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; CONNECT-SRC 'self' ${REVIEW_API_ORIGIN}`],
    expectedEffectiveDirectives: [specificDirectives]
  },
  {
    name: 'multiple-enforced-policies',
    inputPolicies: ["default-src 'self'", "script-src 'self'; style-src 'self'; connect-src 'self'; font-src 'none'"],
    expectedOutputPolicies: [
      `default-src 'self'; script-src 'self' ${REVIEW_SCRIPT_ORIGIN}; style-src 'self' ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src 'self' ${REVIEW_API_ORIGIN}; img-src 'self' ${REVIEW_API_ORIGIN}`,
      `script-src 'self' ${REVIEW_SCRIPT_ORIGIN}; style-src 'self' ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src 'self' ${REVIEW_API_ORIGIN}; font-src 'none'`
    ],
    expectedEffectiveDirectives: [
      { ...specificDirectives, 'image-element': ['img-src'] },
      specificDirectives
    ],
    connector: { headerPolicyCount: 1, expectedAllowed: false }
  },
  {
    name: 'report-only-does-not-enforce',
    inputPolicies: [],
    expectedOutputPolicies: [],
    expectedEffectiveDirectives: [],
    reportOnlyPolicies: ["default-src 'none'"],
    connector: { headerPolicyCount: 0, expectedAllowed: true }
  },
  {
    name: 'already-reconciled',
    inputPolicies: [`${allowedPolicy}; font-src 'none'; img-src ${REVIEW_API_ORIGIN}`],
    expectedOutputPolicies: [`${allowedPolicy}; font-src 'none'; img-src ${REVIEW_API_ORIGIN}`],
    expectedEffectiveDirectives: [{ ...specificDirectives, 'image-element': ['img-src'] }],
    connector: { headerPolicyCount: 1, expectedAllowed: true }
  },
  {
    name: 'header-sandbox-refuses-script-execution',
    inputPolicies: [`${allowedPolicy}; sandbox`],
    expectedOutputPolicies: [`${allowedPolicy}; sandbox`],
    expectedEffectiveDirectives: [specificDirectives],
    connector: { headerPolicyCount: 1, expectedAllowed: false }
  },
  {
    name: 'header-sandbox-allows-scripts-case-insensitively',
    inputPolicies: [`${allowedPolicy}; sandbox AlLoW-ScRiPtS allow-forms`],
    expectedOutputPolicies: [`${allowedPolicy}; sandbox AlLoW-ScRiPtS allow-forms`],
    expectedEffectiveDirectives: [specificDirectives],
    connector: { headerPolicyCount: 1, expectedAllowed: true }
  },
  {
    name: 'meta-sandbox-is-ignored',
    inputPolicies: [`${allowedPolicy}; sandbox`],
    expectedOutputPolicies: [`${allowedPolicy}; sandbox`],
    expectedEffectiveDirectives: [specificDirectives],
    connector: { headerPolicyCount: 0, expectedAllowed: true }
  },
  {
    name: 'comma-bearing-meta-source-path',
    inputPolicies: [`${allowedPolicy}; font-src https://cdn.example/assets/a,b; img-src ${REVIEW_API_ORIGIN}`],
    expectedOutputPolicies: [`${allowedPolicy}; font-src https://cdn.example/assets/a,b; img-src ${REVIEW_API_ORIGIN}`],
    expectedEffectiveDirectives: [{ ...specificDirectives, 'image-element': ['img-src'] }],
    connector: { headerPolicyCount: 0, expectedAllowed: true }
  },
  {
    name: 'strict-dynamic-script-src',
    inputPolicies: [`script-src 'nonce-review' 'strict-dynamic' ${REVIEW_SCRIPT_ORIGIN}; style-src ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src ${REVIEW_API_ORIGIN}`],
    expectedOutputPolicies: [`script-src 'nonce-review' 'strict-dynamic' ${REVIEW_SCRIPT_ORIGIN}; style-src ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src ${REVIEW_API_ORIGIN}`],
    expectedEffectiveDirectives: [specificDirectives],
    expectedOutputAllowed: false,
    connector: { headerPolicyCount: 1, expectedAllowed: false }
  },
  {
    name: 'bare-host-source',
    inputPolicies: [`script-src lens.tamdoma.ai; style-src ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src ${REVIEW_API_ORIGIN}`],
    expectedOutputPolicies: [`script-src lens.tamdoma.ai ${REVIEW_SCRIPT_ORIGIN}; style-src ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src ${REVIEW_API_ORIGIN}`],
    expectedEffectiveDirectives: [specificDirectives],
    connector: { headerPolicyCount: 1, expectedAllowed: true }
  },
  {
    name: 'wildcard-host-source',
    inputPolicies: [`script-src *.tamdoma.ai; style-src ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src ${REVIEW_API_ORIGIN}`],
    expectedOutputPolicies: [`script-src *.tamdoma.ai ${REVIEW_SCRIPT_ORIGIN}; style-src ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src ${REVIEW_API_ORIGIN}`],
    expectedEffectiveDirectives: [specificDirectives],
    connector: { headerPolicyCount: 1, expectedAllowed: true }
  },
  {
    name: 'scheme-wildcard-source',
    inputPolicies: [`script-src https://*; style-src ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src ${REVIEW_API_ORIGIN}`],
    expectedOutputPolicies: [`script-src https://* ${REVIEW_SCRIPT_ORIGIN}; style-src ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src ${REVIEW_API_ORIGIN}`],
    expectedEffectiveDirectives: [specificDirectives],
    connector: { headerPolicyCount: 1, expectedAllowed: true }
  },
  {
    name: 'wildcard-port-source',
    inputPolicies: [`script-src https://lens.tamdoma.ai:*; style-src ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src ${REVIEW_API_ORIGIN}`],
    expectedOutputPolicies: [`script-src https://lens.tamdoma.ai:* ${REVIEW_SCRIPT_ORIGIN}; style-src ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src ${REVIEW_API_ORIGIN}`],
    expectedEffectiveDirectives: [specificDirectives],
    connector: { headerPolicyCount: 1, expectedAllowed: true }
  },
  {
    name: 'hyphen-edge-host-before-exact-origin',
    inputPolicies: [`script-src https://-cdn.example ${REVIEW_SCRIPT_ORIGIN}; style-src ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src ${REVIEW_API_ORIGIN}`],
    expectedOutputPolicies: [`script-src https://-cdn.example ${REVIEW_SCRIPT_ORIGIN}; style-src ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src ${REVIEW_API_ORIGIN}`],
    expectedEffectiveDirectives: [specificDirectives],
    connector: { headerPolicyCount: 1, expectedAllowed: true }
  },
  {
    name: 'hyphen-edge-host-after-exact-origin',
    inputPolicies: [`script-src ${REVIEW_SCRIPT_ORIGIN} https://cdn-.example; style-src ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src ${REVIEW_API_ORIGIN}`],
    expectedOutputPolicies: [`script-src ${REVIEW_SCRIPT_ORIGIN} https://cdn-.example; style-src ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src ${REVIEW_API_ORIGIN}`],
    expectedEffectiveDirectives: [specificDirectives],
    connector: { headerPolicyCount: 1, expectedAllowed: true }
  },
  {
    name: 'malformed-host-before-exact-origin',
    inputPolicies: [`script-src https://bad..example ${REVIEW_SCRIPT_ORIGIN}; style-src ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src ${REVIEW_API_ORIGIN}`],
    expectedOutputPolicies: [`script-src https://bad..example ${REVIEW_SCRIPT_ORIGIN}; style-src ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src ${REVIEW_API_ORIGIN}`],
    expectedEffectiveDirectives: [specificDirectives],
    expectedEvaluationSyntaxError: true,
    connector: { headerPolicyCount: 1, expectedSyntaxError: true }
  },
  {
    name: 'malformed-host-after-exact-origin',
    inputPolicies: [`script-src ${REVIEW_SCRIPT_ORIGIN} https://bad..example; style-src ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src ${REVIEW_API_ORIGIN}`],
    expectedOutputPolicies: [`script-src ${REVIEW_SCRIPT_ORIGIN} https://bad..example; style-src ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src ${REVIEW_API_ORIGIN}`],
    expectedEffectiveDirectives: [specificDirectives],
    expectedEvaluationSyntaxError: true,
    connector: { headerPolicyCount: 1, expectedSyntaxError: true }
  },
  {
    name: 'meta-only-refusal',
    inputPolicies: [`script-src ${REVIEW_SCRIPT_ORIGIN}; style-src 'none'; connect-src ${REVIEW_API_ORIGIN}`],
    expectedOutputPolicies: [allowedPolicy],
    expectedEffectiveDirectives: [specificDirectives],
    connector: { headerPolicyCount: 0, expectedAllowed: false }
  },
  {
    name: 'multiple-allowed-header-policies',
    inputPolicies: [allowedPolicy, `${allowedPolicy}; base-uri 'self'`],
    expectedOutputPolicies: [allowedPolicy, `${allowedPolicy}; base-uri 'self'`],
    expectedEffectiveDirectives: [specificDirectives, specificDirectives],
    connector: { headerPolicyCount: 2, expectedAllowed: true }
  },
  {
    name: 'image-element-img-src-self',
    inputPolicies: ["img-src 'self'"],
    expectedOutputPolicies: [`img-src 'self' ${REVIEW_API_ORIGIN}`],
    expectedEffectiveDirectives: [{ ...unrestrictedDirectives, 'image-element': ['img-src'] }],
    connector: { headerPolicyCount: 1, expectedAllowed: false }
  },
  {
    name: 'image-element-img-src-none',
    inputPolicies: ["img-src 'none'"],
    expectedOutputPolicies: [`img-src ${REVIEW_API_ORIGIN}`],
    expectedEffectiveDirectives: [{ ...unrestrictedDirectives, 'image-element': ['img-src'] }],
    connector: { headerPolicyCount: 1, expectedAllowed: false }
  },
  {
    name: 'image-element-img-src-beats-default',
    inputPolicies: ["default-src 'self'; img-src 'none'"],
    expectedOutputPolicies: [`default-src 'self'; img-src ${REVIEW_API_ORIGIN}; script-src 'self' ${REVIEW_SCRIPT_ORIGIN}; style-src 'self' ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src 'self' ${REVIEW_API_ORIGIN}`],
    expectedEffectiveDirectives: [{ ...specificDirectives, 'image-element': ['img-src'] }],
    connector: { headerPolicyCount: 1, expectedAllowed: false }
  }
];
