import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import type { IntegrationContext } from '../_internal/types';
import { runIntegrationCli } from '../_runner';
import lens from '../lens/index';
import doctor from '../lens/commands/doctor';
import ensureDomain from '../lens/commands/ensure-domain';
import ensureMockupHost from '../lens/commands/ensure-mockup-host';
import ensureProject from '../lens/commands/ensure-project';
import ensureReviewLink from '../lens/commands/ensure-review-link';
import ensureSiteDomain from '../lens/commands/ensure-site-domain';
import mintKey from '../lens/commands/mint-key';
import partner from '../lens/commands/partner';
import project from '../lens/commands/project';
import pull from '../lens/commands/pull';
import refreshMockupHost from '../lens/commands/refresh-mockup-host';
import resolve from '../lens/commands/resolve';
import rotateKey from '../lens/commands/rotate-key';
import upload from '../lens/commands/upload';
import {
  REVIEW_API_ORIGIN,
  REVIEW_CSP_REQUIREMENTS,
  REVIEW_REQUEST_KINDS,
  REVIEW_RUNTIME_URL,
  REVIEW_SCRIPT_ORIGIN,
  REVIEW_STYLESHEET_ORIGIN,
  REVIEW_WIDGET_URL,
  ReviewCspSyntaxError,
  evaluate,
  evaluatePolicyOccurrences,
  parsePolicy,
  parsePolicyList,
  reconcilePolicy
} from '../lens/review-csp-contract';
import { LENS_WRITE_COMMANDS } from '../lens/write-commands';
import {
  LENS_MOCKUP_URL_ATTRIBUTES,
  LENS_MOCKUP_MAX_FILE_BYTES,
  LensMockupSubpathSafetyError,
  MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE,
  diffMockupSets,
  enumerateLocalMockupFiles,
  splitUploadBatches,
  validateMockupFiles,
  writeLensArtifacts
} from '../lens/shared';
import type { LensAnnotation, LensMockupFile, LensMockupViolation } from '../lens/shared';
import { LENS_MOCKUP_CONTENT_TYPES } from '../lens/mockup-types';

const originalFetch = globalThis.fetch;
const tempDirs: string[] = [];
const FINGERPRINT_PROOF_1 = 'af2e1fc85f33bffdb8ea4db936cb402fee7406c71e04faa2a2c6d89e5303b0f6';

function makeTempDir(): string {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-lens-'));
  tempDirs.push(tempDir);
  return tempDir;
}

describe('Lens review CSP contract metadata', () => {
  test('exports the fixed script URLs, origins, request kinds, and fallback chains', () => {
    expect(REVIEW_RUNTIME_URL).toBe('https://lens.tamdoma.ai/widget-runtime.js');
    expect(REVIEW_WIDGET_URL).toBe('https://lens.tamdoma.ai/widget.js');
    // The kind list is not copied: the image-element kind and its row are this leaf's
    // locked literal interface, every other row is asserted only by the chain invariants.
    expect(REVIEW_REQUEST_KINDS).toContain('image-element');
    expect(new Set(REVIEW_REQUEST_KINDS).size).toBe(REVIEW_REQUEST_KINDS.length);
    expect(REVIEW_CSP_REQUIREMENTS['image-element']).toEqual({
      requiredSource: REVIEW_API_ORIGIN,
      baseDirective: 'img-src',
      directiveChains: [['img-src', 'default-src']]
    });
    expect(new Set(Object.keys(REVIEW_CSP_REQUIREMENTS))).toEqual(new Set(REVIEW_REQUEST_KINDS));
    for (const requestKind of REVIEW_REQUEST_KINDS) {
      const requirement = REVIEW_CSP_REQUIREMENTS[requestKind];
      for (const chain of requirement.directiveChains) {
        expect(chain).toContain(requirement.baseDirective);
        expect(chain[0]).not.toBe('default-src');
        if (chain.length > 1) {
          expect(chain[chain.length - 1]).toBe('default-src');
        }
      }
    }
  });

});

describe('Lens review CSP evaluation', () => {
  test('parses ordered directives and evaluates first occurrences through CSP fallback chains', () => {
    const policy = parsePolicy(`DeFaUlT-SrC 'none'; script-src ${REVIEW_SCRIPT_ORIGIN}; SCRIPT-SRC 'none'; style-src ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src ${REVIEW_API_ORIGIN}`);
    expect(policy.directives.map((directive) => directive.name)).toEqual([
      'default-src', 'script-src', 'script-src', 'style-src', 'connect-src'
    ]);
    expect(policy.directives[0]?.sources).toEqual(["'none'"]);
    expect(REVIEW_REQUEST_KINDS.map((requestKind) => evaluate(policy, requestKind))).toEqual([
      {
        request_kind: 'script-element',
        governing_directives: ['script-src'],
        required_source: REVIEW_SCRIPT_ORIGIN,
        allowed: true
      },
      {
        request_kind: 'stylesheet-element',
        governing_directives: ['style-src'],
        required_source: REVIEW_STYLESHEET_ORIGIN,
        allowed: true
      },
      {
        request_kind: 'api-connection',
        governing_directives: ['connect-src'],
        required_source: REVIEW_API_ORIGIN,
        allowed: true
      },
      {
        request_kind: 'inline-style',
        governing_directives: ['style-src', 'style-src'],
        required_source: "'unsafe-inline'",
        allowed: true
      },
      {
        request_kind: 'image-element',
        governing_directives: ['default-src'],
        required_source: REVIEW_API_ORIGIN,
        allowed: false
      }
    ]);
  });

  test('treats an absent chain as unrestricted and honors element overrides and none', () => {
    expect(evaluate(parsePolicy("base-uri 'self'"), 'script-element')).toMatchObject({
      governing_directives: [null],
      allowed: true
    });
    expect(evaluate(parsePolicy(`script-src ${REVIEW_SCRIPT_ORIGIN}; script-src-elem 'none'`), 'script-element')).toMatchObject({
      governing_directives: ['script-src-elem'],
      allowed: false
    });
    expect(evaluate(parsePolicy("default-src 'none'"), 'api-connection')).toMatchObject({
      governing_directives: ['default-src'],
      allowed: false
    });
  });

  test('requires both inline style sinks and reports their governing directives', () => {
    const policyText = "style-src 'self'; style-src-elem 'none'; style-src-attr 'none'";
    expect(evaluate(parsePolicy(policyText), 'inline-style')).toMatchObject({
      governing_directives: ['style-src-elem', 'style-src-attr'],
      allowed: false
    });
    expect(evaluate(parsePolicy(reconcilePolicy(policyText)), 'inline-style')).toMatchObject({
      governing_directives: ['style-src-elem', 'style-src-attr'],
      allowed: true
    });
  });

  test('reconciles image-element exactly as the criterion states and refuses it before', () => {
    expect(evaluate(parsePolicy("img-src 'self'"), 'image-element')).toMatchObject({
      governing_directives: ['img-src'],
      required_source: REVIEW_API_ORIGIN,
      allowed: false
    });
    const widenedSelf = reconcilePolicy("img-src 'self'");
    expect(widenedSelf).toBe(`img-src 'self' ${REVIEW_API_ORIGIN}`);
    expect(evaluate(parsePolicy(widenedSelf), 'image-element')).toMatchObject({
      governing_directives: ['img-src'],
      allowed: true
    });

    expect(evaluate(parsePolicy("default-src 'self'"), 'image-element')).toMatchObject({
      governing_directives: ['default-src'],
      allowed: false
    });
    const widenedDefault = reconcilePolicy("default-src 'self'");
    expect(widenedDefault).toBe(`default-src 'self'; script-src 'self' ${REVIEW_SCRIPT_ORIGIN}; style-src 'self' ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src 'self' ${REVIEW_API_ORIGIN}; img-src 'self' ${REVIEW_API_ORIGIN}`);
    expect(evaluate(parsePolicy(widenedDefault), 'image-element')).toMatchObject({
      governing_directives: ['img-src'],
      allowed: true
    });

    expect(evaluate(parsePolicy("img-src 'none'"), 'image-element')).toMatchObject({
      governing_directives: ['img-src'],
      allowed: false
    });
    const widenedNone = reconcilePolicy("img-src 'none'");
    expect(widenedNone).toBe(`img-src ${REVIEW_API_ORIGIN}`);
    expect(evaluate(parsePolicy(widenedNone), 'image-element')).toMatchObject({
      governing_directives: ['img-src'],
      allowed: true
    });

    const chainless = "base-uri 'self'";
    expect(reconcilePolicy(chainless)).toBe(chainless);
    for (const policyText of [chainless, reconcilePolicy(chainless)]) {
      expect(evaluate(parsePolicy(policyText), 'image-element')).toMatchObject({
        governing_directives: [null],
        required_source: REVIEW_API_ORIGIN,
        allowed: true
      });
    }
  });

  test('evaluates img-src before default-src for image-element', () => {
    expect(evaluate(parsePolicy(`default-src ${REVIEW_API_ORIGIN}; img-src 'none'`), 'image-element')).toMatchObject({
      governing_directives: ['img-src'],
      allowed: false
    });
  });
});

describe('Lens review CSP source expressions', () => {
  test('accepts host-source forms that permit the fixed Lens script origin', () => {
    const allowedSources = [
      'lens.tamdoma.ai',
      '*.tamdoma.ai',
      'https://*',
      'https://lens.tamdoma.ai:*',
      'https://lens.tamdoma.ai:443',
      'https://lens.tamdoma.ai/'
    ];
    for (const source of allowedSources) {
      expect(evaluate(parsePolicy(`script-src ${source}`), 'script-element').allowed, source).toBe(true);
    }
    expect(evaluate(parsePolicy('script-src https://lens.tamdoma.ai/widget.js'), 'script-element').allowed).toBe(false);
  });

  test('accepts hyphen-edge host labels and validates every source before aggregating permission', () => {
    const validSources = [
      `https://-cdn.example ${REVIEW_SCRIPT_ORIGIN}`,
      `${REVIEW_SCRIPT_ORIGIN} https://cdn-.example`
    ];
    for (const sources of validSources) {
      expect(evaluate(parsePolicy(`script-src ${sources}`), 'script-element').allowed, sources).toBe(true);
    }
    const malformedSources = [
      `https://bad..example ${REVIEW_SCRIPT_ORIGIN}`,
      `${REVIEW_SCRIPT_ORIGIN} https://bad..example`
    ];
    for (const sources of malformedSources) {
      expect(() => evaluate(parsePolicy(`script-src ${sources}`), 'script-element'), sources)
        .toThrow(ReviewCspSyntaxError);
    }
  });

  test('refuses strict-dynamic and reports malformed scheme-qualified host sources deterministically', () => {
    expect(evaluate(
      parsePolicy(`script-src 'nonce-review' 'strict-dynamic' ${REVIEW_SCRIPT_ORIGIN}`),
      'script-element'
    ).allowed).toBe(false);
    const malformedSources = [
      'https://lens.tamdoma.ai:99999',
      'https://lens..tamdoma.ai',
      'https://.tamdoma.ai',
      'https://tamdoma.ai.',
      'https://*..tamdoma.ai'
    ];
    for (const source of malformedSources) {
      expect(() => evaluate(parsePolicy(`script-src ${source}`), 'script-element'), source)
        .toThrow(ReviewCspSyntaxError);
    }
  });
});

describe('Lens review CSP policy occurrences', () => {
  test('parses policy lists without merging policies and evaluates each occurrence', () => {
    const policies = parsePolicyList(`script-src ${REVIEW_SCRIPT_ORIGIN}; style-src ${REVIEW_STYLESHEET_ORIGIN}; connect-src ${REVIEW_API_ORIGIN}, default-src 'none'`);
    const result = evaluatePolicyOccurrences(policies.map((policy, index) => ({ source: 'header', index, policy })));
    expect(result.policies).toHaveLength(2);
    // Each kind is evaluated exactly once per policy, whatever the kind count.
    expect(result.verdicts).toHaveLength(result.policies.length * REVIEW_REQUEST_KINDS.length);
    for (const policyIndex of result.policies.map((policy) => policy.index)) {
      const kinds = result.verdicts.filter((verdict) => verdict.index === policyIndex).map((verdict) => verdict.request_kind);
      expect(kinds).toEqual([...REVIEW_REQUEST_KINDS]);
    }
    expect(result.allowed).toBe(false);
  });

  test('fails malformed policies deterministically', () => {
    expect(() => parsePolicy('script@src https://lens.tamdoma.ai')).toThrow('CSP directive name is malformed');
    expect(() => parsePolicyList("script-src 'self',, style-src 'self'")).toThrow('empty policy');
  });

  test('permits commas inside one policy and limits policy-list splitting to header parsing', () => {
    const policy = parsePolicy(`script-src ${REVIEW_SCRIPT_ORIGIN}; img-src https://cdn.example/assets/a,b`);
    expect(policy.directives[1]?.sources).toEqual(['https://cdn.example/assets/a,b']);
    expect(parsePolicyList("script-src 'self', style-src 'self'")).toHaveLength(2);
  });

  test('applies sandbox only to header script execution and accepts allow-scripts case-insensitively', () => {
    const policyText = `script-src ${REVIEW_SCRIPT_ORIGIN}; style-src ${REVIEW_STYLESHEET_ORIGIN} 'unsafe-inline'; connect-src ${REVIEW_API_ORIGIN}; sandbox`;
    const header = evaluatePolicyOccurrences([{ source: 'header', index: 0, policy: parsePolicy(policyText) }]);
    const meta = evaluatePolicyOccurrences([{ source: 'meta', index: 0, policy: parsePolicy(policyText) }]);
    const allowedHeader = evaluatePolicyOccurrences([{
      source: 'header',
      index: 0,
      policy: parsePolicy(`${policyText} AlLoW-ScRiPtS`)
    }]);
    expect(header.verdicts.find((verdict) => verdict.request_kind === 'script-element')?.allowed).toBe(false);
    expect(header.verdicts.filter((verdict) => verdict.request_kind !== 'script-element').every((verdict) => verdict.allowed)).toBe(true);
    expect(meta.allowed).toBe(true);
    expect(allowedHeader.allowed).toBe(true);
  });
});

const projectFixture = {
  id: 'proj_123',
  name: 'Demo Project',
  primary_host: 'example.com',
  open_count: 4,
  annotations_updated_at: 1700000000000
};

function createContext(overrides: Partial<IntegrationContext> = {}): IntegrationContext {
  return {
    integration: 'lens',
    profile: 'prod',
    baseUrl: 'https://lens.example.com',
    basePath: '/v1',
    args: {},
    artifactDir: makeTempDir(),
    requiredScopes: ['projects.read', 'annotations.read', 'annotations.resolve'],
    apiKey: 'api-key',
    apiKeyEnv: 'LENS_PROJECT_API_KEY_PROD',
    envValues: { LENS_PROJECT_ID_PROD: 'proj_123' },
    settings: { project_id_env: 'LENS_PROJECT_ID_PROD' },
    missingCredentialEnv: null,
    agentToken: 'agent-token',
    grantedScopes: ['projects.read', 'annotations.read', 'annotations.resolve'],
    config: {
      integration: 'lens',
      status: 'active',
      profiles: {
        prod: {
          credentials: {
            api_key_env: 'LENS_PROJECT_API_KEY_PROD',
            partner_api_key_env: 'LENS_PARTNER_API_KEY_PROD'
          }
        }
      },
      auth: {
        base_path: '/v1',
        exchange_path: '/auth/token',
        token_field: 'token',
        required_scopes: ['projects.read', 'annotations.read', 'annotations.resolve'],
        base_urls: { prod: 'https://lens.example.com' }
      },
      commands: ['doctor', 'mint-key', 'project', 'pull', 'resolve', 'rotate-key'],
      settings: {
        project_id_env: 'LENS_PROJECT_ID_PROD'
      }
    },
    ...overrides
  };
}

function replacementImageAnnotations(): LensAnnotation[] {
  return [{
    id: 'ann_image',
    pageUrl: 'https://example.com/',
    pageTitle: 'Home',
    targetType: 'element',
    target: {
      selector: '#hero',
      replacement_image: {
        url: 'https://cdn.example.com/hero.webp',
        format: 'webp',
        width: 1600,
        height: 900,
        size_bytes: 245760,
        uploaded_at: '2026-07-01T10:00:00.000Z'
      }
    },
    comment: 'Use this image',
    status: 'open',
    createdAt: 1700000000000,
    updatedAt: 1700000000100,
    resolvedAt: null
  }];
}

function expectedSnapshotBytes(annotations: LensAnnotation[]): string {
  return `${JSON.stringify({
    pulledAtMs: 1700000000200,
    pulledAtIso: new Date(1700000000200).toISOString(),
    profile: 'prod',
    source: { apiBaseUrl: 'https://lens.example.com' },
    project: {
      id: 'proj_123',
      name: 'Demo Project',
      primaryHost: 'example.com',
      openCount: 1,
      annotationsUpdatedAt: 1700000000100
    },
    filters: { status: 'open', url: null },
    annotations
  }, null, 2)}\n`;
}

beforeEach(() => {
  globalThis.fetch = originalFetch;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  for (const tempDir of tempDirs.splice(0)) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

describe('lens doctor', () => {
  test('reports partial failure instead of throwing on env problems', async () => {
    globalThis.fetch = mock((input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.endsWith('/v1/schema')) {
        return Promise.resolve(supportingSchemaResponse());
      }
      throw new Error(`Unexpected request: ${url}`);
    }) as typeof fetch;

    const result = await doctor(
      createContext({
        apiKey: null
      })
    );

    expect(result.ok).toBe(false);
    expect((result.steps as Array<{ name: string; ok: boolean }>).find((step) => step.name === 'schema')?.ok).toBe(true);
    expect((result.steps as Array<{ name: string; ok: boolean }>).find((step) => step.name === 'session')?.ok).toBe(false);
  });

  test('still performs its own diagnostic session probe when credentials exist', async () => {
    const requests: string[] = [];
    globalThis.fetch = mock((input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      requests.push(url);
      if (url.endsWith('/v1/schema')) {
        return Promise.resolve(supportingSchemaResponse());
      }
      if (url.endsWith('/v1/auth/token')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              token: 'scoped-token',
              expiresAt: 1700000900000,
              kind: 'project',
              grantedScopes: ['projects.read', 'annotations.read', 'annotations.resolve']
            }),
            { status: 200 }
          )
        );
      }
      throw new Error(`Unexpected request: ${url}`);
    }) as typeof fetch;

    const result = await doctor(createContext());

    expect(result.ok).toBe(true);
    expect((result.steps as Array<{ name: string; ok: boolean }>).find((step) => step.name === 'session')?.ok).toBe(true);
    expect(requests).toContain('https://lens.example.com/v1/auth/token');
  });
});

describe('lens project', () => {
  test('returns project metadata mapped to the artifact shape', async () => {
    const requests: string[] = [];
    globalThis.fetch = mock((input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      requests.push(url);
      return Promise.resolve(new Response(JSON.stringify({ project: projectFixture }), { status: 200 }));
    }) as typeof fetch;

    const result = await project(createContext());
    expect(result.ok).toBe(true);
    expect(result.project).toEqual({
      id: 'proj_123',
      name: 'Demo Project',
      primaryHost: 'example.com',
      openCount: 4,
      annotationsUpdatedAt: 1700000000000
    });
    expect(requests).toEqual(['https://lens.example.com/v1/projects/proj_123']);
  });
});

describe('lens pull', () => {
  test('pulls the bounded annotation list and writes both artifact files', async () => {
    const requests: string[] = [];
    globalThis.fetch = mock((input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      requests.push(url);
      if (url.endsWith('/v1/projects/proj_123')) {
        return Promise.resolve(new Response(JSON.stringify({ project: projectFixture }), { status: 200 }));
      }
      if (url.includes('/v1/projects/proj_123/annotations?')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              annotations: [
                {
                  id: 'ann_1',
                  page_url: 'https://example.com/a',
                  page_title: 'Page A',
                  target_type: 'text',
                  target_json: JSON.stringify({ quote: 'First note' }),
                  comment: 'Fix spacing',
                  status: 'open',
                  created_at: 1700000000000,
                  updated_at: 1700000000000,
                  resolved_at: null
                },
                {
                  id: 'ann_2',
                  page_url: 'https://example.com/a',
                  page_title: 'Page A',
                  target_type: 'element',
                  target_json: JSON.stringify({ selector: '#hero' }),
                  comment: 'Tighten heading',
                  status: 'resolved',
                  created_at: 1700000000100,
                  updated_at: 1700000000200,
                  resolved_at: 1700000000300
                },
                {
                  id: 'ann_3',
                  page_url: 'https://example.com/b',
                  page_title: 'Page B',
                  target_type: 'page',
                  target_json: JSON.stringify({}),
                  comment: 'Rework this page',
                  status: 'open',
                  created_at: 1700000000400,
                  updated_at: 1700000000400,
                  resolved_at: null
                },
                {
                  id: 'ann_4',
                  page_url: 'https://example.com/c',
                  page_title: 'Page C',
                  target_type: 'element',
                  target_json: JSON.stringify({ kind: 'css', css_selector: '.cta-button' }),
                  comment: 'Adjust button contrast',
                  status: 'open',
                  created_at: 1700000000500,
                  updated_at: 1700000000500,
                  resolved_at: null
                },
                {
                  id: 'ann_5',
                  page_url: 'https://example.com/c',
                  page_title: 'Page C',
                  target_type: 'element',
                  target_json: JSON.stringify({ kind: 'css' }),
                  comment: 'Check this element',
                  status: 'open',
                  created_at: 1700000000600,
                  updated_at: 1700000000600,
                  resolved_at: null
                }
              ]
            }),
            { status: 200 }
          )
        );
      }
      throw new Error(`Unexpected request: ${url}`);
    }) as typeof fetch;

    const ctx = createContext();
    const result = await pull(ctx);
    const output = result.output as { json: string; markdown: string };

    expect(result.ok).toBe(true);
    expect(result.count).toBe(5);
    expect(requests).toEqual([
      'https://lens.example.com/v1/projects/proj_123',
      'https://lens.example.com/v1/projects/proj_123/annotations?status=open'
    ]);

    const snapshot = JSON.parse(fs.readFileSync(output.json, 'utf8')) as {
      annotations: Array<Record<string, unknown>>;
    };
    expect(snapshot.annotations[0]).toMatchObject({
      id: 'ann_1',
      pageUrl: 'https://example.com/a',
      targetType: 'text',
      target: { quote: 'First note' },
      createdAt: 1700000000000
    });
    expect(snapshot.annotations[2]).toMatchObject({
      id: 'ann_3',
      targetType: 'page',
      target: {}
    });
    expect(snapshot.annotations[3].target).toEqual({ kind: 'css', css_selector: '.cta-button' });

    const markdown = fs.readFileSync(output.markdown, 'utf8');
    expect(markdown).toContain('## https://example.com/a');
    expect(markdown).toContain('Fix spacing');
    const markdownLines = markdown.split('\n');
    expect(markdownLines).toContain('- Target: First note');
    expect(markdownLines).toContain('- Target: #hero');
    expect(markdownLines).toContain('- Target: .cta-button');
    expect(markdownLines).toContain('- Target: Whole page');
    expect(markdownLines).toContain('- Target: No target summary available');
  });

  test('fails loudly on invalid target_json instead of writing artifacts', async () => {
    globalThis.fetch = mock((input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.endsWith('/v1/projects/proj_123')) {
        return Promise.resolve(new Response(JSON.stringify({ project: projectFixture }), { status: 200 }));
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            annotations: [
              {
                id: 'ann_bad',
                page_url: 'https://example.com/a',
                page_title: null,
                target_type: 'element',
                target_json: 'not-json',
                comment: 'Broken target',
                status: 'open',
                created_at: 1700000000000,
                updated_at: 1700000000000,
                resolved_at: null
              }
            ]
          }),
          { status: 200 }
        )
      );
    }) as typeof fetch;

    await expect(pull(createContext())).rejects.toThrow('Lens annotation "ann_bad" carries invalid target_json');
  });

  test('keeps snapshot bytes authoritative while markdown renders the complete target payload', async () => {
    const artifactDir = makeTempDir();
    const annotations = replacementImageAnnotations();
    const result = await writeLensArtifacts({
      artifactDir,
      profile: 'prod',
      pulledAtMs: 1700000000200,
      project: {
        id: 'proj_123',
        name: 'Demo Project',
        primaryHost: 'example.com',
        openCount: 1,
        annotationsUpdatedAt: 1700000000100
      },
      filters: { status: 'open', url: null },
      annotations,
      source: { apiBaseUrl: 'https://lens.example.com' }
    });
    expect(fs.readFileSync(result.jsonPath, 'utf8')).toBe(expectedSnapshotBytes(annotations));
    const markdown = fs.readFileSync(result.markdownPath, 'utf8');
    expect(markdown.split('\n').slice(0, 3)).toEqual([
      '# Lens Annotation Snapshot',
      '',
      '> Non-authoritative view. Use `annotations.latest.json` as the canonical snapshot.'
    ]);
    expect(markdown).toContain('    "url": "https://cdn.example.com/hero.webp"');
    expect(markdown).toContain('    "format": "webp"');
    expect(markdown).toContain('    "width": 1600');
    expect(markdown).toContain('    "height": 900');
    expect(markdown).toContain('    "size_bytes": 245760');
    expect(markdown).toContain('    "uploaded_at": "2026-07-01T10:00:00.000Z"');
  });
});

describe('lens resolve', () => {
  test('requires one explicit annotation id', async () => {
    await expect(resolve(createContext())).rejects.toThrow('--id');
  });

  test('patches the annotation status and returns the generic Ok response', async () => {
    const fixtureDir = makeTempDir();
    const appliedAnnotationsPath = path.join(fixtureDir, '_applied-annotations.json');
    const editEvidence = { paths: ['final.html'], present: ['hero--tight'], absent: ['hero--loose'] };
    fs.writeFileSync(appliedAnnotationsPath, JSON.stringify({
      $schema: 'applied-annotations-v1',
      rounds: [{
        round: 1,
        base_file: 'variant.html',
        snapshot_pulled_at: '2026-07-01T10:00:00.000Z',
        page_scope: 'home',
        entries: [{
          id: 'ann_1',
          fingerprint: FINGERPRINT_PROOF_1,
          disposition: 'applied_design',
          edit_evidence: editEvidence
        }],
        touched_files: ['final.html']
      }]
    }));
    const deliverableDir = path.join(fixtureDir, 'deliverable');
    fs.mkdirSync(deliverableDir, { recursive: true });
    fs.writeFileSync(path.join(deliverableDir, 'final.html'), '<section class="hero hero--tight"></section>');
    const snapshotPath = path.join(fixtureDir, 'annotations.json');
    fs.writeFileSync(snapshotPath, JSON.stringify({
      annotations: [{ id: 'ann_1', comment: 'proof-1', targetType: 'element', target: { selector: '#proof-1' } }]
    }));
    const requests: Array<{ url: string; method: string | undefined; body: string | undefined }> = [];
    globalThis.fetch = mock((input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      requests.push({
        url,
        method: init?.method,
        body: typeof init?.body === 'string' ? init.body : undefined
      });
      return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    }) as typeof fetch;

    const result = await resolve(
      createContext({
        args: {
          id: 'ann_1',
          'agent-acknowledged-write': 'true',
          'applied-annotations': appliedAnnotationsPath,
          'deliverable-dir': deliverableDir,
          'annotations-snapshot': snapshotPath
        }
      })
    );

    expect(result.ok).toBe(true);
    expect(result.annotationId).toBe('ann_1');
    expect(result.proofReference).toEqual({
      appliedAnnotationsPath,
      schemaId: 'applied-annotations-v1',
      round: 1,
      disposition: 'applied_design',
      fingerprint: FINGERPRINT_PROOF_1,
      editEvidence,
      verifiedPaths: ['final.html']
    });
    expect(result.response).toEqual({ ok: true });
    expect(requests[0]).toEqual({
      url: 'https://lens.example.com/v1/projects/proj_123/annotations/ann_1',
      method: 'PATCH',
      body: JSON.stringify({ status: 'resolved' })
    });
  });
});

const PLAINTEXT_KEY = 'lens_pk_live_PLAINTEXT_ONE_TIME_VALUE';

function createBootstrapContext(overrides: Partial<IntegrationContext> = {}): IntegrationContext {
  return createContext({
    apiKey: null,
    agentToken: undefined,
    grantedScopes: undefined,
    missingCredentialEnv: 'LENS_PROJECT_API_KEY_PROD',
    envValues: {
      LENS_PROJECT_ID_PROD: 'proj_123',
      LENS_PARTNER_API_KEY_PROD: 'partner-key'
    },
    ...overrides
  });
}

function mockKeyRoutes(params: {
  reveal: Record<string, unknown>;
  keyRouteStatus?: number;
  keyRouteBody?: string;
}): {
  exchangeBodies: string[];
  keyRequests: Array<{ url: string; method: string | undefined; authorization: string | null }>;
} {
  const exchangeBodies: string[] = [];
  const keyRequests: Array<{ url: string; method: string | undefined; authorization: string | null }> = [];
  globalThis.fetch = mock((input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (url.endsWith('/v1/auth/token')) {
      exchangeBodies.push(typeof init?.body === 'string' ? init.body : '');
      return Promise.resolve(
        new Response(
          JSON.stringify({ token: 'partner-scoped-token', expiresAt: 1700000900000, kind: 'partner', grantedScopes: [] }),
          { status: 200 }
        )
      );
    }
    if (url.includes('/v1/projects/proj_123/api-key')) {
      keyRequests.push({
        url,
        method: init?.method,
        authorization: new Headers(init?.headers).get('authorization')
      });
      if (params.keyRouteStatus && params.keyRouteStatus !== 200) {
        return Promise.resolve(new Response(params.keyRouteBody ?? 'forbidden', { status: params.keyRouteStatus }));
      }
      return Promise.resolve(new Response(JSON.stringify(params.reveal), { status: 200 }));
    }
    throw new Error(`Unexpected request: ${url}`);
  }) as typeof fetch;
  return { exchangeBodies, keyRequests };
}

function spyConsoleLog(): { lines: string[]; restore: () => void } {
  const original = console.log;
  const lines: string[] = [];
  console.log = (...args: unknown[]) => {
    lines.push(args.map(String).join(' '));
  };
  return { lines, restore: () => { console.log = original; } };
}

describe('lens mint-key', () => {
  test('module registers all commands with the right guards', () => {
    expect(Object.keys(lens.commands).sort()).toEqual([
      'doctor',
      'ensure-domain',
      'ensure-mockup-host',
      'ensure-project',
      'ensure-review-link',
      'ensure-site-domain',
      'mint-key',
      'partner',
      'project',
      'pull',
      'refresh-mockup-host',
      'resolve',
      'rotate-key',
      'upload',
      'verify-closures'
    ]);
    expect(lens.writeCommands).toEqual([
      'resolve',
      'rotate-key',
      'ensure-project',
      'ensure-domain',
      'ensure-mockup-host',
      'ensure-review-link',
      'ensure-site-domain',
      'upload',
      'refresh-mockup-host'
    ]);
    expect(lens.writeCommands).toEqual(LENS_WRITE_COMMANDS);
    expect(lens.credentialTolerantCommands).toEqual([
      'mint-key',
      'rotate-key',
      'ensure-project',
      'ensure-domain',
      'ensure-mockup-host',
      'ensure-review-link',
      'ensure-site-domain',
      'partner',
      'refresh-mockup-host'
    ]);
    expect(lens.artifactScopedCommands).toEqual(['pull', 'verify-closures']);
    expect(Object.keys(lens.preSessionCommandPreparers ?? {})).toEqual(['upload']);
  });

  test('runner refuses rotate-key without explicit confirmation', async () => {
    await expect(runIntegrationCli(['lens', 'rotate-key'], { cwd: process.cwd(), ambientEnv: {} })).rejects.toThrow(
      'Command "rotate-key" requires --agent-acknowledged-write true'
    );
  });

  test('fresh mint reveals once on stdout and returns a plaintext-free result', async () => {
    const { exchangeBodies, keyRequests } = mockKeyRoutes({
      reveal: { hasActiveKey: true, keyPrefix: 'lens_pk_', keyLast4: 'ALUE', createdAt: 1700000000000, oneTimeApiKey: PLAINTEXT_KEY }
    });
    const spy = spyConsoleLog();
    try {
      const result = await mintKey(createBootstrapContext());

      expect(result).toEqual({
        ok: true,
        action: 'mint-key',
        hasActiveKey: true,
        keyPrefix: 'lens_pk_',
        keyLast4: 'ALUE',
        minted: true,
        revealed: true,
        storeAsEnvVar: 'LENS_PROJECT_API_KEY_PROD'
      });
      expect(JSON.stringify(result)).not.toContain(PLAINTEXT_KEY);

      expect(exchangeBodies).toHaveLength(1);
      expect(JSON.parse(exchangeBodies[0])).toEqual({
        apiKey: 'partner-key',
        requestedScopes: ['projects.read', 'keys.read'],
        ttlSec: 900
      });
      expect(keyRequests).toEqual([
        { url: 'https://lens.example.com/v1/projects/proj_123/api-key', method: 'GET', authorization: 'Bearer partner-scoped-token' }
      ]);

      const output = spy.lines.join('\n');
      expect(output).toContain('SHOWN ONCE');
      expect(output).toContain(PLAINTEXT_KEY);
      expect(output).toContain('Store this value as LENS_PROJECT_API_KEY_PROD in the root .env now.');
    } finally {
      spy.restore();
    }
  });

  test('existing active key yields masked metadata, no reveal, and no rotate call', async () => {
    const { keyRequests } = mockKeyRoutes({
      reveal: { hasActiveKey: true, keyPrefix: 'lens_pk_', keyLast4: 'X9Q2', createdAt: 1700000000000, oneTimeApiKey: null }
    });
    const spy = spyConsoleLog();
    try {
      const result = await mintKey(createBootstrapContext());

      expect(result).toMatchObject({ ok: true, hasActiveKey: true, minted: false, revealed: false });
      expect(keyRequests).toEqual([
        { url: 'https://lens.example.com/v1/projects/proj_123/api-key', method: 'GET', authorization: 'Bearer partner-scoped-token' }
      ]);
      const output = spy.lines.join('\n');
      expect(output).not.toContain('SHOWN ONCE');
      expect(output).toContain('rotate-key');
    } finally {
      spy.restore();
    }
  });

  test('missing partner key env var throws its specific error', async () => {
    await expect(
      mintKey(createBootstrapContext({ envValues: { LENS_PROJECT_ID_PROD: 'proj_123' } }))
    ).rejects.toThrow('Missing required Lens partner key env var: LENS_PARTNER_API_KEY_PROD');
  });

  test('missing partner_api_key_env declaration throws its specific error', async () => {
    const ctx = createBootstrapContext();
    ctx.config = {
      ...ctx.config,
      profiles: { prod: { credentials: { api_key_env: 'LENS_PROJECT_API_KEY_PROD' } } }
    };
    await expect(mintKey(ctx)).rejects.toThrow('Lens config is missing profiles.prod.credentials.partner_api_key_env');
  });

  test('failure-path error text stays plaintext-free', async () => {
    mockKeyRoutes({
      reveal: {},
      keyRouteStatus: 403,
      keyRouteBody: JSON.stringify({ error: { code: 'SCOPE_FORBIDDEN', message: 'missing keys.read' } })
    });
    let thrown: Error | null = null;
    try {
      await mintKey(createBootstrapContext());
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown).not.toBeNull();
    expect(thrown!.message).toContain('SCOPE_FORBIDDEN');
    expect(thrown!.message).not.toContain(PLAINTEXT_KEY);
    expect(thrown!.message).not.toContain('partner-key');
  });

  test('malformed success body error text stays plaintext-free', async () => {
    mockKeyRoutes({
      reveal: {
        hasActiveKey: true,
        keyPrefix: 'lens_pk_',
        keyLast4: 'ALUE',
        createdAt: 'bad-created-at',
        oneTimeApiKey: PLAINTEXT_KEY
      }
    });
    let thrown: Error | null = null;
    try {
      await mintKey(createBootstrapContext());
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown).not.toBeNull();
    expect(thrown!.message).toContain('expected number createdAt');
    expect(thrown!.message).toContain('/projects/proj_123/api-key');
    expect(thrown!.message).not.toContain(PLAINTEXT_KEY);
    expect(thrown!.message).not.toContain('partner-key');
  });
});

describe('lens rotate-key', () => {
  test('rotates with the full scope set and reveals the new key once', async () => {
    const { exchangeBodies, keyRequests } = mockKeyRoutes({
      reveal: { hasActiveKey: true, keyPrefix: 'lens_pk_', keyLast4: 'NEW1', createdAt: 1700000001000, oneTimeApiKey: PLAINTEXT_KEY }
    });
    const spy = spyConsoleLog();
    try {
      const result = await rotateKey(createBootstrapContext());

      expect(result).toEqual({
        ok: true,
        action: 'rotate-key',
        hasActiveKey: true,
        keyPrefix: 'lens_pk_',
        keyLast4: 'NEW1',
        minted: true,
        revealed: true,
        storeAsEnvVar: 'LENS_PROJECT_API_KEY_PROD'
      });
      expect(JSON.stringify(result)).not.toContain(PLAINTEXT_KEY);

      expect(JSON.parse(exchangeBodies[0])).toEqual({
        apiKey: 'partner-key',
        requestedScopes: ['projects.read', 'keys.read', 'keys.manage'],
        ttlSec: 900
      });
      expect(keyRequests).toEqual([
        {
          url: 'https://lens.example.com/v1/projects/proj_123/api-key/rotate',
          method: 'POST',
          authorization: 'Bearer partner-scoped-token'
        }
      ]);

      const output = spy.lines.join('\n');
      expect(output).toContain('SHOWN ONCE');
      expect(output).toContain(PLAINTEXT_KEY);
    } finally {
      spy.restore();
    }
  });

  test('malformed success body error text stays plaintext-free', async () => {
    mockKeyRoutes({
      reveal: {
        hasActiveKey: true,
        keyPrefix: 'lens_pk_',
        keyLast4: 'NEW1',
        createdAt: 1700000001000,
        oneTimeApiKey: 123
      }
    });
    let thrown: Error | null = null;
    try {
      await rotateKey(createBootstrapContext());
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown).not.toBeNull();
    expect(thrown!.message).toContain('expected string or null oneTimeApiKey');
    expect(thrown!.message).toContain('/projects/proj_123/api-key/rotate');
    expect(thrown!.message).not.toContain(PLAINTEXT_KEY);
    expect(thrown!.message).not.toContain('partner-key');
  });
});

function mockLensFetch(
  handler: (url: string, init?: RequestInit) => Response
): Array<{ url: string; method: string; body: string | undefined }> {
  const requests: Array<{ url: string; method: string; body: string | undefined }> = [];
  globalThis.fetch = mock((input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    requests.push({
      url,
      method: init?.method ?? 'GET',
      body: typeof init?.body === 'string' ? init.body : undefined
    });
    if (url.endsWith('/v1/auth/token')) {
      return Promise.resolve(
        new Response(
          JSON.stringify({ token: 'partner-scoped-token', expiresAt: 1700000900000, kind: 'partner', grantedScopes: [] }),
          { status: 200 }
        )
      );
    }
    return Promise.resolve(handler(url, init));
  }) as typeof fetch;
  return requests;
}

function lensErrorResponse(status: number, code: string, message: string): Response {
  return new Response(JSON.stringify({ error: { code, message } }), { status });
}

const provisionedProjectFixture = {
  id: 'proj_new_1',
  name: 'Acme Site',
  partner_id: 'demo-partner',
  client_slug: 'acme-site'
};

describe('lens ensure-project', () => {
  test('requires --name', async () => {
    await expect(ensureProject(createBootstrapContext())).rejects.toThrow('--name');
  });

  test('runner refuses provisioning write commands without explicit confirmation', async () => {
    for (const command of ['ensure-project', 'ensure-domain', 'ensure-mockup-host', 'ensure-review-link', 'ensure-site-domain', 'refresh-mockup-host']) {
      await expect(runIntegrationCli(['lens', command], { cwd: process.cwd(), ambientEnv: {} })).rejects.toThrow(
        `Command "${command}" requires --agent-acknowledged-write true`
      );
    }
  });

  test('existing project is a no-op with no key material and no create call', async () => {
    const requests = mockLensFetch((url) => {
      if (url.endsWith('/v1/projects')) {
        return new Response(JSON.stringify({ projects: [provisionedProjectFixture] }), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const spy = spyConsoleLog();
    try {
      const ctx = createBootstrapContext({ args: { name: 'Acme Site', 'agent-acknowledged-write': 'true' } });
      const result = await ensureProject(ctx);

      expect(result).toMatchObject({
        ok: true,
        action: 'ensure-project',
        created: false,
        projectId: 'proj_new_1',
        clientSlug: 'acme-site'
      });
      expect(result.keyPrefix).toBeUndefined();
      expect(requests.filter((request) => request.method === 'POST' && request.url.endsWith('/v1/projects'))).toHaveLength(0);
      expect(spy.lines.join('\n')).not.toContain('SHOWN ONCE');

      const artifactPath = path.join(ctx.artifactDir, 'proj_new_1', 'ensure-project.latest.json');
      expect(result.artifact).toBe(artifactPath);
      expect(JSON.parse(fs.readFileSync(artifactPath, 'utf8'))).toMatchObject({ created: false, projectId: 'proj_new_1' });
    } finally {
      spy.restore();
    }
  });

  test('absent project creates once, reveals the key on stdout only, and scopes the exchange minimally', async () => {
    const requests = mockLensFetch((url, init) => {
      if (url.endsWith('/v1/projects') && init?.method === 'POST') {
        return new Response(
          JSON.stringify({
            project: provisionedProjectFixture,
            apiKey: { oneTimeApiKey: PLAINTEXT_KEY, keyPrefix: 'lens_pk_', keyLast4: 'ALUE', createdAt: 1700000000000 }
          }),
          { status: 201 }
        );
      }
      if (url.endsWith('/v1/projects')) {
        return new Response(JSON.stringify({ projects: [] }), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const spy = spyConsoleLog();
    try {
      const ctx = createBootstrapContext({ args: { name: 'Acme Site', 'agent-acknowledged-write': 'true' } });
      const result = await ensureProject(ctx);

      expect(result).toMatchObject({
        ok: true,
        action: 'ensure-project',
        created: true,
        projectId: 'proj_new_1',
        clientSlug: 'acme-site',
        keyPrefix: 'lens_pk_',
        keyLast4: 'ALUE'
      });
      expect(JSON.stringify(result)).not.toContain(PLAINTEXT_KEY);

      const exchange = requests.find((request) => request.url.endsWith('/v1/auth/token'));
      expect(JSON.parse(exchange!.body!)).toEqual({
        apiKey: 'partner-key',
        requestedScopes: ['projects.read', 'projects.write'],
        ttlSec: 900
      });
      const create = requests.find((request) => request.method === 'POST' && request.url.endsWith('/v1/projects'));
      expect(JSON.parse(create!.body!)).toEqual({ name: 'Acme Site' });

      const output = spy.lines.join('\n');
      expect(output).toContain('SHOWN ONCE');
      expect(output).toContain(PLAINTEXT_KEY);
      expect(output).toContain('Store the project id proj_new_1 as LENS_PROJECT_ID_PROD in the root .env now.');

      const artifact = fs.readFileSync(result.artifact as string, 'utf8');
      expect(artifact).not.toContain(PLAINTEXT_KEY);
      expect(result.artifact).toBe(path.join(ctx.artifactDir, 'proj_new_1', 'ensure-project.latest.json'));
    } finally {
      spy.restore();
    }
  });
});

const partnerFixture = { id: 'demo-partner', name: 'Demo Partner', mockup_host: 'mockups.example.com' };
const mockupHostnameFixture = {
  status: 'active',
  hostname: 'mockups.example.com',
  dns_target: 'lens-mockups.example.net',
  mockup_host: 'mockups.example.com',
  hostname_status: 'active',
  ssl_status: 'active',
  last_checked_at: 1700000000000,
  last_error: null
};
const domainFixture = { id: 'dom_1', host: 'mockups.example.com', mode: 'exact', created_at: 1700000000000 };

describe('lens ensure-domain', () => {
  test('fails naming ensure-mockup-host when the partner has no mockup_host', async () => {
    mockLensFetch((url) => {
      if (url.endsWith('/v1/partner')) {
        return new Response(JSON.stringify({ partner: { ...partnerFixture, mockup_host: null } }), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    await expect(
      ensureDomain(createBootstrapContext({ args: { 'agent-acknowledged-write': 'true' } }))
    ).rejects.toThrow('ensure-mockup-host');
  });

  test('registers the partner mockup host with mode exact and the minimal scope set', async () => {
    const requests = mockLensFetch((url, init) => {
      if (url.endsWith('/v1/partner')) {
        return new Response(JSON.stringify({ partner: partnerFixture }), { status: 200 });
      }
      if (url.endsWith('/v1/projects/proj_123/domains') && init?.method === 'POST') {
        return new Response(JSON.stringify({ domain: domainFixture }), { status: 201 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const spy = spyConsoleLog();
    try {
      const result = await ensureDomain(createBootstrapContext({ args: { 'agent-acknowledged-write': 'true' } }));

      expect(result).toMatchObject({
        ok: true,
        action: 'ensure-domain',
        created: true,
        projectId: 'proj_123',
        domainId: 'dom_1',
        host: 'mockups.example.com',
        mode: 'exact'
      });
      const exchange = requests.find((request) => request.url.endsWith('/v1/auth/token'));
      expect(JSON.parse(exchange!.body!).requestedScopes).toEqual(['partner.read', 'domains.read', 'domains.write']);
      const create = requests.find((request) => request.method === 'POST' && request.url.endsWith('/domains'));
      expect(JSON.parse(create!.body!)).toEqual({ host: 'mockups.example.com', mode: 'exact' });
    } finally {
      spy.restore();
    }
  });

  test('treats a code-checked 409 DOMAIN_EXISTS as idempotent success', async () => {
    mockLensFetch((url, init) => {
      if (url.endsWith('/v1/partner')) {
        return new Response(JSON.stringify({ partner: partnerFixture }), { status: 200 });
      }
      if (url.endsWith('/v1/projects/proj_123/domains') && init?.method === 'POST') {
        return lensErrorResponse(409, 'DOMAIN_EXISTS', 'host already registered');
      }
      if (url.endsWith('/v1/projects/proj_123/domains')) {
        return new Response(JSON.stringify({ domains: [domainFixture] }), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const spy = spyConsoleLog();
    try {
      const result = await ensureDomain(createBootstrapContext({ args: { 'agent-acknowledged-write': 'true' } }));
      expect(result).toMatchObject({ ok: true, created: false, domainId: 'dom_1' });
    } finally {
      spy.restore();
    }
  });

  test('propagates every other error with full typed context', async () => {
    mockLensFetch((url, init) => {
      if (url.endsWith('/v1/partner')) {
        return new Response(JSON.stringify({ partner: partnerFixture }), { status: 200 });
      }
      if (url.endsWith('/v1/projects/proj_123/domains') && init?.method === 'POST') {
        return lensErrorResponse(403, 'SCOPE_FORBIDDEN', 'missing domains.write');
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    let thrown: Error | null = null;
    try {
      await ensureDomain(createBootstrapContext({ args: { 'agent-acknowledged-write': 'true' } }));
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown).not.toBeNull();
    expect(thrown!.message).toContain('SCOPE_FORBIDDEN');
    expect(thrown!.message).toContain('POST');
    expect(thrown!.message).toContain('/projects/proj_123/domains');
  });
});

describe('lens ensure-site-domain', () => {
  test('requires --host', async () => {
    await expect(ensureSiteDomain(createBootstrapContext())).rejects.toThrow('--host');
  });

  test('registers the explicit site host with mode exact and no partner read scope', async () => {
    const siteDomain = { ...domainFixture, id: 'dom_site', host: 'fixture-site.workers.dev' };
    const requests = mockLensFetch((url, init) => {
      if (url.endsWith('/v1/projects/proj_123/domains') && init?.method === 'POST') {
        return new Response(JSON.stringify({ domain: siteDomain }), { status: 201 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const spy = spyConsoleLog();
    try {
      const result = await ensureSiteDomain(createBootstrapContext({
        args: { host: 'fixture-site.workers.dev', 'agent-acknowledged-write': 'true' }
      }));
      expect(result).toMatchObject({
        ok: true,
        action: 'ensure-site-domain',
        created: true,
        domainId: 'dom_site',
        host: 'fixture-site.workers.dev',
        mode: 'exact'
      });
      const exchange = requests.find((request) => request.url.endsWith('/v1/auth/token'));
      expect(JSON.parse(exchange!.body!).requestedScopes).toEqual(['domains.read', 'domains.write']);
      const create = requests.find((request) => request.method === 'POST' && request.url.endsWith('/domains'));
      expect(JSON.parse(create!.body!)).toEqual({ host: 'fixture-site.workers.dev', mode: 'exact' });
    } finally {
      spy.restore();
    }
  });

  test('treats typed DOMAIN_EXISTS as idempotent for the explicit host', async () => {
    const siteDomain = { ...domainFixture, id: 'dom_site', host: 'fixture-site.workers.dev' };
    mockLensFetch((url, init) => {
      if (url.endsWith('/v1/projects/proj_123/domains') && init?.method === 'POST') {
        return lensErrorResponse(409, 'DOMAIN_EXISTS', 'host already registered');
      }
      if (url.endsWith('/v1/projects/proj_123/domains')) {
        return new Response(JSON.stringify({ domains: [siteDomain] }), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const spy = spyConsoleLog();
    try {
      const result = await ensureSiteDomain(createBootstrapContext({
        args: { host: 'fixture-site.workers.dev', 'agent-acknowledged-write': 'true' }
      }));
      expect(result).toMatchObject({ ok: true, created: false, domainId: 'dom_site' });
    } finally {
      spy.restore();
    }
  });
});

describe('lens partner', () => {
  test('reads the partner record with only partner.read and never mutates', async () => {
    const requests = mockLensFetch((url, init) => {
      if (url.endsWith('/v1/partner') && (init?.method ?? 'GET') === 'GET') {
        return new Response(JSON.stringify({ partner: partnerFixture }), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });

    const ctx = createBootstrapContext();
    const result = await partner(ctx);

    expect(result).toMatchObject({
      ok: true,
      action: 'partner',
      partner: { id: 'demo-partner', name: 'Demo Partner', mockupHost: 'mockups.example.com' }
    });

    const exchange = requests.find((request) => request.url.endsWith('/v1/auth/token'));
    expect(JSON.parse(exchange!.body!).requestedScopes).toEqual(['partner.read']);
    const partnerRequests = requests.filter((request) => request.url.endsWith('/v1/partner'));
    expect(partnerRequests).toEqual([{ url: 'https://lens.example.com/v1/partner', method: 'GET', body: undefined }]);
    expect(requests.filter((request) => request.method !== 'GET' && !request.url.endsWith('/v1/auth/token'))).toHaveLength(0);

    const artifactPath = path.join(ctx.artifactDir, 'partner.latest.json');
    expect(result.artifact).toBe(artifactPath);
    expect(JSON.parse(fs.readFileSync(artifactPath, 'utf8'))).toMatchObject({
      action: 'partner',
      partner: { mockupHost: 'mockups.example.com' }
    });
  });

  test('dispatches through the runner without LENS_PROJECT_API_KEY_PROD or a write guard', async () => {
    globalThis.fetch = mock(() => {
      throw new Error('Unexpected request');
    }) as typeof fetch;

    await expect(runIntegrationCli(['lens', 'partner'], { cwd: process.cwd(), ambientEnv: {} })).rejects.toThrow(
      'Missing required Lens partner key env var: LENS_PARTNER_API_KEY_PROD'
    );
  });

  test('propagates typed LensHttpError context on failure', async () => {
    mockLensFetch((url) => {
      if (url.endsWith('/v1/partner')) {
        return lensErrorResponse(403, 'SCOPE_FORBIDDEN', 'missing partner.read');
      }
      throw new Error(`Unexpected request: ${url}`);
    });

    let thrown: Error | null = null;
    try {
      await partner(createBootstrapContext());
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown).not.toBeNull();
    expect(thrown!.name).toBe('LensHttpError');
    expect(thrown!.message).toContain('SCOPE_FORBIDDEN');
    expect(thrown!.message).toContain('GET');
    expect(thrown!.message).toContain('/partner');
  });
});

describe('lens ensure-mockup-host', () => {
  test('requires --host', async () => {
    await expect(ensureMockupHost(createBootstrapContext())).rejects.toThrow('--host');
  });

  test('provisions a lifecycle hostname when no row exists', async () => {
    const requests = mockLensFetch((url, init) => {
      if (url.endsWith('/v1/partner/mockup-hostname') && init?.method === 'PUT') {
        return new Response(
          JSON.stringify({
            ...mockupHostnameFixture,
            status: 'setup_needed',
            mockup_host: null,
            hostname_status: 'pending',
            ssl_status: 'pending',
            last_checked_at: null
          }),
          { status: 200 }
        );
      }
      if (url.endsWith('/v1/partner/mockup-hostname')) {
        return new Response(
          JSON.stringify({
            status: 'none',
            hostname: null,
            dns_target: null,
            mockup_host: null,
            hostname_status: null,
            ssl_status: null,
            last_checked_at: null,
            last_error: null
          }),
          { status: 200 }
        );
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const spy = spyConsoleLog();
    try {
      const ctx = createBootstrapContext({ args: { host: 'mockups.example.com', 'agent-acknowledged-write': 'true' } });
      const result = await ensureMockupHost(ctx);

      expect(result).toMatchObject({
        ok: true,
        action: 'ensure-mockup-host',
        updated: true,
        mockupHost: null,
        hostname: 'mockups.example.com',
        dnsTarget: 'lens-mockups.example.net',
        status: 'setup_needed'
      });
      const exchange = requests.find((request) => request.url.endsWith('/v1/auth/token'));
      expect(JSON.parse(exchange!.body!).requestedScopes).toEqual(['partner.read', 'partner.write']);
      const put = requests.find((request) => request.method === 'PUT');
      expect(put!.url).toBe('https://lens.example.com/v1/partner/mockup-hostname');
      expect(JSON.parse(put!.body!)).toEqual({ hostname: 'mockups.example.com' });
      expect(result.artifact).toBe(path.join(ctx.artifactDir, 'ensure-mockup-host.latest.json'));
    } finally {
      spy.restore();
    }
  });

  test('never overwrites an active mockup_host and reports the current value', async () => {
    const requests = mockLensFetch((url) => {
      if (url.endsWith('/v1/partner/mockup-hostname')) {
        return new Response(JSON.stringify(mockupHostnameFixture), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const spy = spyConsoleLog();
    try {
      const result = await ensureMockupHost(
        createBootstrapContext({ args: { host: 'other.example.com', 'agent-acknowledged-write': 'true' } })
      );

      expect(result).toMatchObject({ ok: true, updated: false, mockupHost: 'mockups.example.com', status: 'active' });
      expect(requests.filter((request) => request.method === 'PUT')).toHaveLength(0);
      expect(spy.lines.join('\n')).toContain('already active at "mockups.example.com"');
    } finally {
      spy.restore();
    }
  });

  test('safely re-PUTs the same pending hostname', async () => {
    const requests = mockLensFetch((url, init) => {
      if (url.endsWith('/v1/partner/mockup-hostname') && init?.method === 'PUT') {
        return new Response(JSON.stringify({ ...mockupHostnameFixture, status: 'dns_pending', mockup_host: null }), { status: 200 });
      }
      if (url.endsWith('/v1/partner/mockup-hostname')) {
        return new Response(JSON.stringify({ ...mockupHostnameFixture, status: 'dns_pending', mockup_host: null }), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const spy = spyConsoleLog();
    try {
      const result = await ensureMockupHost(
        createBootstrapContext({ args: { host: 'mockups.example.com', 'agent-acknowledged-write': 'true' } })
      );

      expect(result).toMatchObject({ ok: true, updated: true, status: 'dns_pending', mockupHost: null });
      expect(requests.filter((request) => request.url.endsWith('/v1/partner/mockup-hostname')).map((request) => request.method)).toEqual([
        'GET',
        'PUT'
      ]);
    } finally {
      spy.restore();
    }
  });

  test('refuses a different pending hostname without PUT', async () => {
    const requests = mockLensFetch((url) => {
      if (url.endsWith('/v1/partner/mockup-hostname')) {
        return new Response(
          JSON.stringify({ ...mockupHostnameFixture, status: 'dns_pending', hostname: 'pending.example.com', mockup_host: null }),
          { status: 200 }
        );
      }
      throw new Error(`Unexpected request: ${url}`);
    });

    await expect(
      ensureMockupHost(createBootstrapContext({ args: { host: 'mockups.example.com', 'agent-acknowledged-write': 'true' } }))
    ).rejects.toThrow('pending.example.com');
    expect(requests.filter((request) => request.method === 'PUT')).toHaveLength(0);
  });
});

describe('lens refresh-mockup-host', () => {
  test('reports promotion when the lifecycle becomes active', async () => {
    const requests = mockLensFetch((url, init) => {
      if (url.endsWith('/v1/partner/mockup-hostname/refresh') && init?.method === 'POST') {
        return new Response(JSON.stringify(mockupHostnameFixture), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const ctx = createBootstrapContext({ args: { 'agent-acknowledged-write': 'true' } });
    const result = await refreshMockupHost(ctx);

    expect(result).toMatchObject({
      ok: true,
      action: 'refresh-mockup-host',
      promoted: true,
      mockupHost: 'mockups.example.com',
      status: 'active'
    });
    const exchange = requests.find((request) => request.url.endsWith('/v1/auth/token'));
    expect(JSON.parse(exchange!.body!).requestedScopes).toEqual(['partner.write']);
    expect(result.artifact).toBe(path.join(ctx.artifactDir, 'refresh-mockup-host.latest.json'));
  });

  test('reports wait states as success without promotion', async () => {
    mockLensFetch((url, init) => {
      if (url.endsWith('/v1/partner/mockup-hostname/refresh') && init?.method === 'POST') {
        return new Response(JSON.stringify({ ...mockupHostnameFixture, status: 'dns_pending', mockup_host: null }), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });

    const result = await refreshMockupHost(createBootstrapContext({ args: { 'agent-acknowledged-write': 'true' } }));

    expect(result).toMatchObject({ ok: true, promoted: false, status: 'dns_pending', mockupHost: null });
  });

  test('throws command failure when the parsed lifecycle status failed', async () => {
    mockLensFetch((url, init) => {
      if (url.endsWith('/v1/partner/mockup-hostname/refresh') && init?.method === 'POST') {
        return new Response(
          JSON.stringify({
            ...mockupHostnameFixture,
            status: 'failed',
            hostname_status: 'blocked',
            ssl_status: 'pending_validation',
            last_error: 'hostname blocked'
          }),
          { status: 200 }
        );
      }
      throw new Error(`Unexpected request: ${url}`);
    });

    await expect(refreshMockupHost(createBootstrapContext({ args: { 'agent-acknowledged-write': 'true' } }))).rejects.toThrow(
      'Lens mockup hostname refresh failed'
    );
  });

  test('propagates lifecycle refresh LensHttpError responses literally', async () => {
    for (const failure of [
      { status: 404, code: 'HOSTNAME_NOT_FOUND' },
      { status: 429, code: 'RATE_LIMITED' },
      { status: 502, code: 'CLOUDFLARE_ERROR' }
    ]) {
      mockLensFetch((url, init) => {
        if (url.endsWith('/v1/partner/mockup-hostname/refresh') && init?.method === 'POST') {
          return lensErrorResponse(failure.status, failure.code, 'refresh failed');
        }
        throw new Error(`Unexpected request: ${url}`);
      });
      let thrown: Error | null = null;
      try {
        await refreshMockupHost(createBootstrapContext({ args: { 'agent-acknowledged-write': 'true' } }));
      } catch (error) {
        thrown = error as Error;
      }
      expect(thrown).not.toBeNull();
      expect(thrown!.name).toBe('LensHttpError');
      expect(thrown!.message).toContain(failure.code);
      expect(thrown!.message).toContain('POST');
      expect(thrown!.message).toContain('/partner/mockup-hostname/refresh');
    }
  });
});

const reviewLinkFixture = {
  id: 'rl_1',
  label: 'Client review',
  createdAt: 1700000000000,
  revokedAt: null,
  status: 'active',
  startUrl: 'https://mockups.example.com/acme-site/',
  url: 'https://lens.example.com/review/rl_token_1'
};

describe('lens ensure-review-link', () => {
  test('requires --start-url', async () => {
    await expect(ensureReviewLink(createBootstrapContext())).rejects.toThrow('--start-url');
  });

  test('reuses an active link whose normalized startUrl matches', async () => {
    const requests = mockLensFetch((url) => {
      if (url.endsWith('/v1/projects/proj_123/review-links')) {
        return new Response(JSON.stringify({ reviewLinks: [reviewLinkFixture] }), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const spy = spyConsoleLog();
    try {
      const result = await ensureReviewLink(
        createBootstrapContext({
          args: { 'start-url': 'https://mockups.example.com/acme-site', 'agent-acknowledged-write': 'true' }
        })
      );

      expect(result).toMatchObject({
        ok: true,
        action: 'ensure-review-link',
        created: false,
        projectId: 'proj_123',
        reviewLinkId: 'rl_1',
        url: 'https://lens.example.com/review/rl_token_1'
      });
      expect(requests.filter((request) => request.method === 'POST' && request.url.endsWith('/review-links'))).toHaveLength(0);
      const exchange = requests.find((request) => request.url.endsWith('/v1/auth/token'));
      expect(JSON.parse(exchange!.body!).requestedScopes).toEqual(['review-links.read', 'review-links.write']);
    } finally {
      spy.restore();
    }
  });

  test('halts when multiple active links match the normalized start URL', async () => {
    mockLensFetch((url) => {
      if (url.endsWith('/v1/projects/proj_123/review-links')) {
        return new Response(JSON.stringify({
          reviewLinks: [reviewLinkFixture, { ...reviewLinkFixture, id: 'rl_2' }]
        }), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    await expect(ensureReviewLink(createBootstrapContext({
      args: { 'start-url': 'https://mockups.example.com/acme-site', 'agent-acknowledged-write': 'true' }
    }))).rejects.toThrow('REVIEW_LINK_DUPLICATE_MATCH');
  });

  test('creates a link when no active one matches', async () => {
    const requests = mockLensFetch((url, init) => {
      if (url.endsWith('/v1/projects/proj_123/review-links') && init?.method === 'POST') {
        return new Response(
          JSON.stringify({ reviewLinkId: 'rl_2', reviewToken: 'rl_token_2', url: 'https://lens.example.com/review/rl_token_2' }),
          { status: 201 }
        );
      }
      if (url.endsWith('/v1/projects/proj_123/review-links')) {
        return new Response(JSON.stringify({ reviewLinks: [{ ...reviewLinkFixture, status: 'revoked' }] }), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const spy = spyConsoleLog();
    try {
      const result = await ensureReviewLink(
        createBootstrapContext({
          args: { 'start-url': 'https://mockups.example.com/acme-site/', label: 'Client review', 'agent-acknowledged-write': 'true' }
        })
      );

      expect(result).toMatchObject({
        ok: true,
        created: true,
        reviewLinkId: 'rl_2',
        url: 'https://lens.example.com/review/rl_token_2',
        startUrl: 'https://mockups.example.com/acme-site/',
        label: 'Client review'
      });
      expect(result.reviewToken).toBeUndefined();
      const create = requests.find((request) => request.method === 'POST' && request.url.endsWith('/review-links'));
      expect(JSON.parse(create!.body!)).toEqual({ startUrl: 'https://mockups.example.com/acme-site/', label: 'Client review' });
    } finally {
      spy.restore();
    }
  });

  test('START_URL_NOT_ALLOWED propagates naming the prerequisite commands', async () => {
    mockLensFetch((url, init) => {
      if (url.endsWith('/v1/projects/proj_123/review-links') && init?.method === 'POST') {
        return lensErrorResponse(400, 'START_URL_NOT_ALLOWED', 'start URL is outside the allowed hosts');
      }
      if (url.endsWith('/v1/projects/proj_123/review-links')) {
        return new Response(JSON.stringify({ reviewLinks: [] }), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    let thrown: Error | null = null;
    try {
      await ensureReviewLink(
        createBootstrapContext({ args: { 'start-url': 'https://elsewhere.example.com/x', 'agent-acknowledged-write': 'true' } })
      );
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown).not.toBeNull();
    expect(thrown!.message).toContain('START_URL_NOT_ALLOWED');
    expect(thrown!.message).toContain('ensure-mockup-host');
    expect(thrown!.message).toContain('refresh-mockup-host');
    expect(thrown!.message).toContain('ensure-domain');
  });
});

function mockupFile(filePath: string, bytes: number): LensMockupFile {
  return { path: filePath, bytes, absPath: `/abs/${filePath}` };
}

function writeMockupHtml(html: string, filePath = 'index.html'): LensMockupFile {
  const dir = makeTempDir();
  const absPath = path.join(dir, filePath);
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, html);
  return { path: filePath, bytes: Buffer.byteLength(html), absPath };
}

async function validateMockupHtml(html: string, filePath = 'index.html'): Promise<LensMockupViolation[]> {
  return validateMockupFiles([writeMockupHtml(html, filePath)]);
}

describe('lens upload pure helpers', () => {
  test('validateMockupFiles reports the full violation matrix', async () => {
    const violations = await validateMockupFiles([
      mockupFile('report.exe', 10),
      mockupFile('noextension', 10),
      mockupFile('empty.html', 0),
      mockupFile('huge.png', LENS_MOCKUP_MAX_FILE_BYTES + 1),
      mockupFile('../escape.html', 10),
      mockupFile('nested/../escape.html', 10),
      mockupFile('encoded%2Fslash.html', 10),
      mockupFile('encoded%5Cbackslash.html', 10),
      mockupFile('back\\slash.html', 10),
      mockupFile('trailing.html/', 10)
    ]);
    const reasonsByPath = new Map<string, string[]>();
    for (const violation of violations) {
      reasonsByPath.set(violation.path, [...(reasonsByPath.get(violation.path) ?? []), violation.reason]);
    }
    expect(reasonsByPath.get('report.exe')).toEqual(['unsupported extension ".exe" (not in LENS_MOCKUP_CONTENT_TYPES)']);
    expect(reasonsByPath.get('noextension')).toEqual(['unsupported extension "(none)" (not in LENS_MOCKUP_CONTENT_TYPES)']);
    expect(reasonsByPath.get('empty.html')).toEqual(['empty file']);
    expect(reasonsByPath.get('huge.png')![0]).toContain('per-file limit');
    expect(reasonsByPath.get('../escape.html')).toEqual(['path contains a ".." segment']);
    expect(reasonsByPath.get('nested/../escape.html')).toEqual(['path contains a ".." segment']);
    expect(reasonsByPath.get('encoded%2Fslash.html')).toEqual(['path contains an encoded separator']);
    expect(reasonsByPath.get('encoded%5Cbackslash.html')).toEqual(['path contains an encoded separator']);
    expect(reasonsByPath.get('back\\slash.html')).toEqual(['path contains a backslash']);
    expect(reasonsByPath.get('trailing.html/')).toContain('path ends with a slash');
  });

  test('validateMockupFiles passes a clean set', async () => {
    const html = writeMockupHtml('<html><a href="./details.html">Details</a></html>');
    expect(
      await validateMockupFiles([
        html,
        mockupFile('assets/style.css', 6),
        mockupFile('assets/logo.svg', 100),
        mockupFile('fonts/brand.woff2', 4000)
      ])
    ).toEqual([]);
  });

  test('validateMockupFiles admits the copy keys including video and captions', async () => {
    expect(await validateMockupFiles([
      mockupFile('captions/intro.vtt', 120),
      mockupFile('videos/hero.mp4', 5000),
      mockupFile('videos/loop.webm', 4000),
      mockupFile('fonts/brand.ttf', 3000)
    ])).toEqual([]);
    expect(LENS_MOCKUP_CONTENT_TYPES['.vtt']).toBe('text/vtt');
    expect(LENS_MOCKUP_CONTENT_TYPES['.mp4']).toBe('video/mp4');
    expect(LENS_MOCKUP_CONTENT_TYPES['.ttf']).toBe('font/ttf');
  });

  test('validateMockupFiles refuses unknown extensions naming the shared rule', async () => {
    const violations = await validateMockupFiles([mockupFile('tool.exe', 10)]);
    expect(violations).toHaveLength(1);
    expect(violations[0]!.reason).toContain('not in LENS_MOCKUP_CONTENT_TYPES');
  });

  test('validateMockupFiles bounds files at exactly 26214400 bytes', async () => {
    expect(await validateMockupFiles([mockupFile('max.mp4', 26214400)])).toEqual([]);
    const over = await validateMockupFiles([mockupFile('over.mp4', 26214401)]);
    expect(over).toHaveLength(1);
    expect(over[0]!.reason).toContain('LENS_MOCKUP_MAX_FILE_BYTES');
  });

  test('rejects every scalar URL attribute with a single-slash root reference', async () => {
    for (const attribute of LENS_MOCKUP_URL_ATTRIBUTES.scalar) {
      const violations = await validateMockupHtml(`<div ${attribute}="/assets/item"></div>`);
      expect(violations).toEqual([
        expect.objectContaining({
          kind: 'subpath-reference',
          attribute,
          reference: '/assets/item'
        })
      ]);
    }
  });

  test('rejects root references in candidate and ASCII-whitespace lists', async () => {
    for (const attribute of LENS_MOCKUP_URL_ATTRIBUTES.candidateList) {
      const violations = await validateMockupHtml(
        `<img ${attribute}="/first.png 1x, data:image/svg+xml,%3Csvg%3E 2x, /later.png 3x, /trailing.png,">`
      );
      expect(violations.map((violation) => violation.kind === 'subpath-reference' ? violation.reference : '')).toEqual([
        '/first.png',
        '/later.png',
        '/trailing.png'
      ]);
    }
    expect(
      (await validateMockupHtml('<img srcset="./safe.png calc(1, 2), /after-parentheses.png 2x">'))
        .map((violation) => violation.kind === 'subpath-reference' ? violation.reference : '')
    ).toEqual(['/after-parentheses.png']);
    for (const attribute of LENS_MOCKUP_URL_ATTRIBUTES.whitespaceList) {
      const violations = await validateMockupHtml(`<a ${attribute}="relative /first /later"></a>`);
      expect(violations.map((violation) => violation.kind === 'subpath-reference' ? violation.reference : '')).toEqual([
        '/first',
        '/later'
      ]);
    }
  });

  test('decodes, trims, normalizes, and preserves repeated root-reference occurrences', async () => {
    const violations = await validateMockupHtml(
      '<DIV HREF="\t&#47;fixture-client/assets/app.js\r"><a href="/same"></a><a href="/same"></a></DIV>'
    );
    expect(violations).toHaveLength(3);
    expect(violations[0]).toMatchObject({ tag: 'a', attribute: 'href', reference: '/same' });
    expect(violations[1]).toMatchObject({ tag: 'a', attribute: 'href', reference: '/same' });
    expect(violations[2]).toMatchObject({ tag: 'div', attribute: 'href', reference: '/fixture-client/assets/app.js' });
  });

  test('rejects re-rooting base href forms independently of the scalar rule', async () => {
    for (const reference of ['/', 'https://old.example/', '//host/']) {
      const violations = await validateMockupHtml(`<base href="${reference}">`);
      expect(violations.some((violation) => violation.reason.includes('re-root'))).toBe(true);
    }
    expect(await validateMockupHtml('<base href="./assets/">')).toEqual([]);
  });

  test('allows prefix-compatible and explicitly out-of-scope reference forms', async () => {
    const html = [
      '<a href="relative.html"></a>',
      '<a href="./relative.html"></a>',
      '<a href="../relative.html"></a>',
      '<a href="#fragment"></a>',
      '<a href="?query"></a>',
      '<a href=""></a>',
      '<a href="//cdn.example/asset.js"></a>',
      '<a href="https://example.com/asset.js"></a>',
      '<img srcset="data:image/svg+xml,%3Csvg%3E 1x, ./image.png 2x">',
      '<!-- <a href="/commented"></a> -->',
      '<script>const markup = `<img src="/script-text">`;</script>'
    ].join('');
    expect(await validateMockupHtml(html)).toEqual([]);

    const dir = makeTempDir();
    const cssPath = path.join(dir, 'styles.css');
    fs.writeFileSync(cssPath, 'body { background: url(/ignored.png); }');
    expect(await validateMockupFiles([{ path: 'styles.css', bytes: 39, absPath: cssPath }])).toEqual([]);
  });

  test('accepts the generated-gallery reference shape', async () => {
    expect(
      await validateMockupHtml(
        '<a href="./variant-01.html"><iframe src="./variant-01.html"></iframe></a><img src="./assets/logo.svg">'
      )
    ).toEqual([]);
  });

  test('sorts the complete aggregate by path, kind, tag, attribute, reference, and reason', async () => {
    const first = writeMockupHtml('<img src="/z.png"><a href="/a.html"></a>', 'z.html');
    const violations = await validateMockupFiles([first, mockupFile('a.exe', 10)]);
    expect(violations.map((violation) => `${violation.path}:${violation.kind}:${violation.kind === 'subpath-reference' ? violation.reference : ''}`)).toEqual([
      'a.exe:file:',
      'z.html:subpath-reference:/a.html',
      'z.html:subpath-reference:/z.png'
    ]);
  });

  test('enumerateLocalMockupFiles walks recursively into sorted POSIX-relative paths', async () => {
    const dir = makeTempDir();
    fs.mkdirSync(path.join(dir, 'assets', 'img'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), '<html></html>');
    fs.writeFileSync(path.join(dir, 'assets', 'style.css'), 'body{}');
    fs.writeFileSync(path.join(dir, 'assets', 'img', 'logo.svg'), '<svg/>');

    const files = await enumerateLocalMockupFiles(dir);
    expect(files.map((file) => file.path)).toEqual(['assets/img/logo.svg', 'assets/style.css', 'index.html']);
    expect(files.every((file) => !file.path.includes('\\'))).toBe(true);
    expect(files.find((file) => file.path === 'assets/style.css')?.bytes).toBe(6);
    expect(fs.existsSync(files[0]!.absPath)).toBe(true);
  });

  test('splitUploadBatches honors the file-count boundary', () => {
    const files = [1, 2, 3, 4, 5].map((n) => mockupFile(`f${n}.html`, 10));
    const batches = splitUploadBatches(files, 2, 1000);
    expect(batches.map((batch) => batch.length)).toEqual([2, 2, 1]);
    expect(batches.flat()).toEqual(files);
  });

  test('splitUploadBatches honors the byte boundary without splitting an exact fit', () => {
    const exactFit = splitUploadBatches([mockupFile('a.html', 4), mockupFile('b.html', 4)], 200, 8);
    expect(exactFit.map((batch) => batch.length)).toEqual([2]);

    const overflow = splitUploadBatches(
      [mockupFile('a.html', 4), mockupFile('b.html', 4), mockupFile('c.html', 4)],
      200,
      8
    );
    expect(overflow.map((batch) => batch.map((file) => file.path))).toEqual([['a.html', 'b.html'], ['c.html']]);
  });

  test('diffMockupSets feeds both the prune set and the equality verdict', () => {
    const diff = diffMockupSets(['index.html', 'new.css'], ['index.html', 'stale.html']);
    expect(diff.toDelete).toEqual(['stale.html']);
    expect(diff.missingRemotely).toEqual(['new.css']);
    expect(diff.extraRemotely).toEqual(['stale.html']);

    const equal = diffMockupSets(['a.html'], ['a.html']);
    expect(equal).toEqual({ toDelete: [], missingRemotely: [], extraRemotely: [] });
  });
});

interface RecordedUploadRequest {
  url: string;
  method: string;
  form: FormData | null;
  contentType: string | null;
}

function mockMockupsFetch(
  handler: (url: string, init?: RequestInit) => Response | Promise<Response>
): RecordedUploadRequest[] {
  const requests: RecordedUploadRequest[] = [];
  globalThis.fetch = mock(async (input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    requests.push({
      url,
      method: init?.method ?? 'GET',
      form: init?.body instanceof FormData ? init.body : null,
      contentType: new Headers(init?.headers).get('content-type')
    });
    return handler(url, init);
  }) as typeof fetch;
  return requests;
}

function mockNoNetwork(): () => number {
  let calls = 0;
  globalThis.fetch = mock(() => {
    calls += 1;
    throw new Error('Unexpected network call during pre-validation');
  }) as typeof fetch;
  return () => calls;
}

function supportingSchemaResponse(): Response {
  return new Response(
    JSON.stringify({
      name: 'tamdoma-lens-api',
      apiVersion: 'v1',
      openapi: '/v1/openapi.json',
      mockupContentTypes: { ...LENS_MOCKUP_CONTENT_TYPES },
      limits: { mockupMaxFileBytes: LENS_MOCKUP_MAX_FILE_BYTES, mockupMaxBatchFiles: 200, mockupMaxBatchBytes: 52428800 }
    }),
    { status: 200 }
  );
}

function writeUploadFixture(dir: string): void {
  fs.mkdirSync(path.join(dir, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), '<html>gallery</html>');
  fs.writeFileSync(path.join(dir, 'assets', 'style.css'), 'body{}');
}

function mirrorHandler(remote: Set<string>): (url: string, init?: RequestInit) => Response {
  return (url, init) => {
    const method = init?.method ?? 'GET';
    if (url.endsWith('/v1/schema')) {
      return new Response(
        JSON.stringify({
          name: 'tamdoma-lens-api',
          apiVersion: 'v1',
          openapi: '/v1/openapi.json',
          mockupContentTypes: { ...LENS_MOCKUP_CONTENT_TYPES },
          limits: { mockupMaxFileBytes: LENS_MOCKUP_MAX_FILE_BYTES, mockupMaxBatchFiles: 200, mockupMaxBatchBytes: 52428800 }
        }),
        { status: 200 }
      );
    }
    if (url.includes('/v1/projects/proj_123/mockups')) {
      if (method === 'GET') {
        return new Response(
          JSON.stringify({ files: [...remote].sort().map((remotePath) => ({ path: remotePath })) }),
          { status: 200 }
        );
      }
      if (method === 'POST') {
        const written = [...(init!.body as FormData).keys()].sort();
        for (const writtenPath of written) remote.add(writtenPath);
        return new Response(JSON.stringify({ written }), { status: 201 });
      }
      if (method === 'DELETE') {
        const deletePath = new URL(url).searchParams.get('path')!;
        remote.delete(deletePath);
        return new Response(JSON.stringify({ ok: true, path: deletePath }), { status: 200 });
      }
    }
    throw new Error(`Unexpected request: ${method} ${url}`);
  };
}

describe('lens upload', () => {
  test('requires --dir with zero network calls', async () => {
    const calls = mockNoNetwork();
    await expect(upload(createContext())).rejects.toThrow('--dir');
    expect(calls()).toBe(0);
  });

  test('runner refuses upload without explicit confirmation', async () => {
    await expect(
      runIntegrationCli(['lens', 'upload'], {
        cwd: process.cwd(),
        ambientEnv: { LENS_PROJECT_API_KEY_PROD: 'fake-key' }
      })
    ).rejects.toThrow('Command "upload" requires --agent-acknowledged-write true');
  });

  test('mirrors the local folder: upload, prune, verify, artifact with before/after evidence', async () => {
    const dir = makeTempDir();
    writeUploadFixture(dir);
    const remote = new Set(['stale.html', 'index.html']);
    const requests = mockMockupsFetch(mirrorHandler(remote));

    const ctx = createContext({ args: { dir, 'agent-acknowledged-write': 'true' } });
    const result = await upload(ctx);

    expect(result).toMatchObject({
      ok: true,
      action: 'upload',
      projectId: 'proj_123',
      sourceDir: dir,
      deleted: ['stale.html'],
      remoteBefore: ['index.html', 'stale.html'],
      remoteAfter: ['assets/style.css', 'index.html'],
      batches: 1,
      totalBytes: 26
    });
    expect(result.written).toEqual([
      { path: 'assets/style.css', bytes: 6 },
      { path: 'index.html', bytes: 20 }
    ]);

    expect(requests.map((request) => request.method)).toEqual(['GET', 'GET', 'POST', 'DELETE', 'GET']);
    expect(requests[0]!.url).toContain('/v1/schema');
    expect(requests[3]!.url).toContain('path=stale.html');

    const artifactPath = path.join(ctx.artifactDir, 'proj_123', 'upload.latest.json');
    expect(result.artifact).toBe(artifactPath);
    expect(JSON.parse(fs.readFileSync(artifactPath, 'utf8'))).toMatchObject({
      remoteBefore: ['index.html', 'stale.html'],
      remoteAfter: ['assets/style.css', 'index.html'],
      deleted: ['stale.html']
    });
  });

  test('multipart request uses relative paths as field names and never sets content-type manually', async () => {
    const dir = makeTempDir();
    writeUploadFixture(dir);
    const requests = mockMockupsFetch(mirrorHandler(new Set()));

    await upload(createContext({ args: { dir, 'agent-acknowledged-write': 'true' } }));

    const post = requests.find((request) => request.method === 'POST')!;
    expect(post.form).not.toBeNull();
    expect([...post.form!.keys()].sort()).toEqual(['assets/style.css', 'index.html']);
    expect(post.contentType).toBeNull();
  });

  test('refuses to mirror an empty folder with zero network calls', async () => {
    const dir = makeTempDir();
    const calls = mockNoNetwork();
    await expect(upload(createContext({ args: { dir, 'agent-acknowledged-write': 'true' } }))).rejects.toThrow(
      'wipe the remote mockup set'
    );
    expect(calls()).toBe(0);
  });

  test('pre-validation failures name every violator and make zero network calls', async () => {
    const dir = makeTempDir();
    fs.writeFileSync(path.join(dir, 'report.exe'), 'binary');
    fs.writeFileSync(path.join(dir, 'empty.html'), '');
    fs.writeFileSync(path.join(dir, 'encoded%2Fname.html'), '<html></html>');
    const calls = mockNoNetwork();

    let thrown: Error | null = null;
    try {
      await upload(createContext({ args: { dir, 'agent-acknowledged-write': 'true' } }));
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown).not.toBeNull();
    expect(thrown!.message).toContain('3 violation(s)');
    expect(thrown!.message).toContain('report.exe: unsupported extension ".exe"');
    expect(thrown!.message).toContain('empty.html: empty file');
    expect(thrown!.message).toContain('encoded%2Fname.html: path contains an encoded separator');
    expect(calls()).toBe(0);
  });

  test('mixed valid-plus-refused set uploads nothing with zero network calls', async () => {
    const dir = makeTempDir();
    fs.writeFileSync(path.join(dir, 'index.html'), '<html>ok</html>');
    fs.writeFileSync(path.join(dir, 'tool.exe'), 'binary');
    const calls = mockNoNetwork();
    await expect(upload(createContext({ args: { dir, 'agent-acknowledged-write': 'true' } })))
      .rejects.toThrow('not in LENS_MOCKUP_CONTENT_TYPES');
    expect(calls()).toBe(0);
  });

  test('subpath-unsafe artifacts throw the typed exact-prefix error before transport', async () => {
    const dir = makeTempDir();
    fs.writeFileSync(path.join(dir, 'index.html'), '<A HREF="/bad&#10;line">Bad</A>');
    fs.writeFileSync(path.join(dir, 'report.exe'), 'binary');
    const calls = mockNoNetwork();

    let thrown: Error | null = null;
    try {
      await upload(createContext({ args: { dir, 'agent-acknowledged-write': 'true' } }));
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown).toBeInstanceOf(LensMockupSubpathSafetyError);
    expect(thrown!.message.startsWith(`${MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE}:`)).toBe(true);
    expect(thrown!.message.split('\n')[0]).toContain('1 subpath-safety violation(s) (2 total violation(s))');
    expect(thrown!.message).toContain('path="index.html"');
    expect(thrown!.message).toContain('tag="a"');
    expect(thrown!.message).toContain('attribute="href"');
    expect(thrown!.message).toContain('reference="/bad\\nline"');
    expect((thrown as LensMockupSubpathSafetyError).violations).toHaveLength(2);
    expect(calls()).toBe(0);
  });

  test('runner rejects subpath-unsafe artifacts before session exchange', async () => {
    const dir = makeTempDir();
    fs.writeFileSync(path.join(dir, 'index.html'), '<a href="/unsafe.html">Unsafe</a>');
    const calls = mockNoNetwork();

    let thrown: Error | null = null;
    try {
      await runIntegrationCli(
        ['lens', 'upload', '--dir', dir, '--agent-acknowledged-write', 'true'],
        {
          cwd: process.cwd(),
          ambientEnv: {
            LENS_PROJECT_API_KEY_PROD: 'fake-key',
            LENS_PROJECT_ID_PROD: 'proj_123'
          }
        }
      );
    } catch (error) {
      thrown = error as Error;
    }

    expect(thrown).toBeInstanceOf(LensMockupSubpathSafetyError);
    expect(thrown!.message.startsWith(`${MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE}:`)).toBe(true);
    expect(calls()).toBe(0);
  });

  test('oversize file fails pre-validation with zero network calls', async () => {
    const dir = makeTempDir();
    fs.writeFileSync(path.join(dir, 'huge.png'), Buffer.alloc(LENS_MOCKUP_MAX_FILE_BYTES + 1));
    const calls = mockNoNetwork();
    await expect(upload(createContext({ args: { dir, 'agent-acknowledged-write': 'true' } }))).rejects.toThrow(
      'per-file limit'
    );
    expect(calls()).toBe(0);
  });

  test('prune never runs after a failed upload and the error carries a paths-only descriptor', async () => {
    const dir = makeTempDir();
    writeUploadFixture(dir);
    const requests = mockMockupsFetch((url, init) => {
      const method = init?.method ?? 'GET';
      if (url.endsWith('/v1/schema')) {
        return supportingSchemaResponse();
      }
      if (method === 'GET') {
        return new Response(JSON.stringify({ files: [{ path: 'stale.html' }] }), { status: 200 });
      }
      if (method === 'POST') {
        return lensErrorResponse(413, 'UPLOAD_TOO_LARGE', 'batch exceeds the upload limits');
      }
      throw new Error(`Unexpected request: ${method} ${url}`);
    });

    let thrown: Error | null = null;
    try {
      await upload(createContext({ args: { dir, 'agent-acknowledged-write': 'true' } }));
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown).not.toBeNull();
    expect(thrown!.name).toBe('LensHttpError');
    expect(thrown!.message).toContain('UPLOAD_TOO_LARGE');
    expect(thrown!.message).toContain('POST');
    expect(thrown!.message).toContain('/projects/proj_123/mockups');
    expect(thrown!.message).toContain('assets/style.css');
    expect(thrown!.message).not.toContain('<html>gallery</html>');
    expect(thrown!.message).not.toContain('body{}');
    expect(requests.filter((request) => request.method === 'DELETE')).toHaveLength(0);
  });

  test('a failed second upload batch leaves the partial mirror unresolved and prunes nothing', async () => {
    const dir: string = makeTempDir();
    for (let index: number = 0; index < 201; index += 1) {
      fs.writeFileSync(path.join(dir, `design-${String(index).padStart(3, '0')}.html`), '<html>design</html>');
    }
    const remote: Set<string> = new Set(['stale.html']);
    const mirror: (url: string, init?: RequestInit) => Response = mirrorHandler(remote);
    let batches: number = 0;
    const requests: RecordedUploadRequest[] = mockMockupsFetch((url, init) => {
      if (init?.method === 'POST') {
        batches += 1;
        if (batches === 2) {
          return lensErrorResponse(413, 'UPLOAD_TOO_LARGE', 'second batch rejected');
        }
      }
      return mirror(url, init);
    });

    await expect(upload(createContext({ args: { dir, 'agent-acknowledged-write': 'true' } }))).rejects.toThrow('UPLOAD_TOO_LARGE');
    expect(batches).toBe(2);
    expect(requests.filter((request: RecordedUploadRequest): boolean => request.method === 'DELETE')).toHaveLength(0);
    expect(remote.has('stale.html')).toBe(true);
    expect(remote.size).toBe(201);
    expect(remote.has('design-000.html')).toBe(true);
    expect(remote.has('design-200.html')).toBe(false);
  });

  test('fails loudly when the remote-after set does not equal the local set', async () => {
    const dir = makeTempDir();
    writeUploadFixture(dir);
    mockMockupsFetch((url, init) => {
      const method = init?.method ?? 'GET';
      if (url.endsWith('/v1/schema')) {
        return supportingSchemaResponse();
      }
      if (method === 'GET') {
        return new Response(
          JSON.stringify({ files: [{ path: 'assets/style.css' }, { path: 'ghost.html' }, { path: 'index.html' }] }),
          { status: 200 }
        );
      }
      if (method === 'POST') {
        return new Response(JSON.stringify({ written: [...(init!.body as FormData).keys()].sort() }), { status: 201 });
      }
      if (method === 'DELETE') {
        const deletePath = new URL(url).searchParams.get('path')!;
        return new Response(JSON.stringify({ ok: true, path: deletePath }), { status: 200 });
      }
      throw new Error(`Unexpected request: ${method} ${url}`);
    });

    let thrown: Error | null = null;
    try {
      await upload(createContext({ args: { dir, 'agent-acknowledged-write': 'true' } }));
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown).not.toBeNull();
    expect(thrown!.message).toContain('Upload mirror verification failed');
    expect(thrown!.message).toContain('extra remotely: [ghost.html]');
  });
});
