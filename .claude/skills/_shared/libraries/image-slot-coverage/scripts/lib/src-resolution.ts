import { existsSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { KnownExternalAllowlistEntry, SlotClassification } from './types';

export interface SrcResolution {
  classification: SlotClassification;
  remediation_hint: string;
}

export function resolveSrc(src: string, pageFile: string, distPath: string, allowlist: KnownExternalAllowlistEntry[]): SrcResolution {
  const trimmed = src.trim();
  if (trimmed.length === 0) {
    return {
      classification: 'EMPTY',
      remediation_hint: 'Render an img with a non-empty src for this image slot.',
    };
  }

  if (matchesAllowlist(trimmed, allowlist)) {
    return {
      classification: 'KNOWN_EXTERNAL',
      remediation_hint: 'Known external image source is allowlisted by handoff.',
    };
  }

  if (trimmed.startsWith('//') || /^data:/i.test(trimmed) || /^javascript:/i.test(trimmed) || trimmed.includes('../') || trimmed.includes('..\\')) {
    return {
      classification: 'BROKEN_SRC',
      remediation_hint: 'Replace the unsafe image src with a local built asset or typed allowlist entry.',
    };
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return {
      classification: 'BROKEN_SRC',
      remediation_hint: 'Add a typed known-external allowlist entry or provision the image locally.',
    };
  }

  const resolvedPath = resolveLocalSrc(trimmed, pageFile, distPath);
  if (resolvedPath.length === 0 || !existsSync(resolvedPath) || !statSync(resolvedPath).isFile()) {
    return {
      classification: 'BROKEN_SRC',
      remediation_hint: 'Provision the referenced image into the build output or correct the rendered src.',
    };
  }

  return {
    classification: 'RESOLVED',
    remediation_hint: 'Resolved under built output.',
  };
}

function matchesAllowlist(src: string, allowlist: KnownExternalAllowlistEntry[]): boolean {
  return allowlist.some((entry) => {
    if (entry.type === 'prefix') return src.startsWith(entry.value);
    if (!/^https?:\/\//i.test(src)) return false;
    if (!URL.canParse(src)) return false;
    const url = new URL(src);
    return url.host === entry.value;
  });
}

function resolveLocalSrc(src: string, pageFile: string, distPath: string): string {
  const cleaned = stripQueryAndHash(src);
  const distRoot = resolve(distPath);
  const candidate = cleaned.startsWith('/')
    ? resolve(distRoot, cleaned.replace(/^\/+/, ''))
    : resolve(dirname(pageFile), cleaned);
  const prefix = `${distRoot}${distRoot.endsWith('/') || distRoot.endsWith('\\') ? '' : '/'}`;
  const normalizedCandidate = candidate.replace(/\\/g, '/');
  const normalizedPrefix = prefix.replace(/\\/g, '/');
  if (normalizedCandidate !== distRoot.replace(/\\/g, '/') && !normalizedCandidate.startsWith(normalizedPrefix)) return '';
  return candidate;
}

function stripQueryAndHash(src: string): string {
  const queryIndex = src.indexOf('?');
  const hashIndex = src.indexOf('#');
  const boundaries = [queryIndex, hashIndex].filter((index) => index >= 0).sort((left, right) => left - right);
  return boundaries.length === 0 ? src : src.slice(0, boundaries[0]);
}
