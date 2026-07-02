/**
 * SAFE REQUIRE WRAPPER
 *
 * Provides error classification for hook loading failures.
 *
 * Error types:
 * - SYNTAX_ERROR: JavaScript syntax error in the file
 * - REFERENCE_ERROR: Missing variable/function reference
 * - MODULE_NOT_FOUND: File doesn't exist or dependency missing
 * - RUNTIME_ERROR: Other execution errors
 */

import * as path from 'path';
import * as fs from 'fs';
import * as vm from 'vm';
import type { SafeRequireErrorType, SafeRequireResult, SafeRequireOptions } from '../types';

export const ErrorTypes: { readonly [K in SafeRequireErrorType]: K } = {
  SYNTAX_ERROR: 'SYNTAX_ERROR',
  REFERENCE_ERROR: 'REFERENCE_ERROR',
  MODULE_NOT_FOUND: 'MODULE_NOT_FOUND',
  TYPE_ERROR: 'TYPE_ERROR',
  RUNTIME_ERROR: 'RUNTIME_ERROR'
};

/**
 * Classify an error based on its type and message.
 */
export function classifyError(error: Error | null | undefined): SafeRequireErrorType {
  if (!error) return 'RUNTIME_ERROR';

  const errorName = error.name || '';
  const errorMessage = error.message || '';

  if (errorName === 'SyntaxError' || errorMessage.includes('SyntaxError')) {
    return 'SYNTAX_ERROR';
  }

  if (errorName === 'ReferenceError' || errorMessage.includes('ReferenceError')) {
    return 'REFERENCE_ERROR';
  }

  if ((error as NodeJS.ErrnoException).code === 'MODULE_NOT_FOUND' || errorMessage.includes('Cannot find module')) {
    return 'MODULE_NOT_FOUND';
  }

  if (errorName === 'TypeError' || errorMessage.includes('TypeError')) {
    return 'TYPE_ERROR';
  }

  return 'RUNTIME_ERROR';
}

function formatErrorMessage(error: Error, filePath: string, errorType: SafeRequireErrorType): string {
  const lines = [
    `Hook loading failed: ${filePath}`,
    `Error Type: ${errorType}`,
    `Message: ${error.message}`
  ];

  if (error.stack) {
    const stackLines = error.stack.split('\n').slice(0, 6);
    lines.push('Stack:', ...stackLines.map(l => `  ${l}`));
  }

  return lines.join('\n');
}

/**
 * Safely require a module with error classification.
 */
export function safeRequire(modulePath: string, options: SafeRequireOptions = {}): SafeRequireResult {
  const { clearCache = false, silent = false } = options;

  const absolutePath = path.isAbsolute(modulePath)
    ? modulePath
    : path.resolve(modulePath);

  try {
    if (!fs.existsSync(absolutePath)) {
      return {
        success: false,
        module: null,
        error: new Error(`File not found: ${absolutePath}`),
        errorType: 'MODULE_NOT_FOUND',
        message: `Hook file not found: ${absolutePath}`
      };
    }

    if (clearCache) {
      delete require.cache[require.resolve(absolutePath)];
    }

    const loadedModule = require(absolutePath);

    return {
      success: true,
      module: loadedModule,
      error: null,
      errorType: null,
      message: null
    };

  } catch (error) {
    const err = error as Error;
    const errorType = classifyError(err);
    const message = formatErrorMessage(err, modulePath, errorType);

    if (!silent) {
      console.error(message);
    }

    return {
      success: false,
      module: null,
      error: err,
      errorType,
      message
    };
  }
}

interface SafeRequireAllResult {
  allSucceeded: boolean;
  results: Map<string, SafeRequireResult>;
  errors: Array<{ path: string; errorType: SafeRequireErrorType; message: string | null }>;
}

/**
 * Batch require multiple modules with error collection.
 */
export function safeRequireAll(modulePaths: string[], options: SafeRequireOptions = {}): SafeRequireAllResult {
  const results = new Map<string, SafeRequireResult>();
  const errors: SafeRequireAllResult['errors'] = [];
  let allSucceeded = true;

  for (const modulePath of modulePaths) {
    const result = safeRequire(modulePath, options);
    results.set(modulePath, result);

    if (!result.success) {
      allSucceeded = false;
      errors.push({
        path: modulePath,
        errorType: result.errorType!,
        message: result.message
      });
    }
  }

  return { allSucceeded, results, errors };
}

interface ModuleSyntaxResult {
  valid: boolean;
  error: Error | null;
  errorType: SafeRequireErrorType | null;
}

/**
 * Test if a module can be loaded without actually loading it.
 */
export function validateModuleSyntax(modulePath: string): ModuleSyntaxResult {
  const absolutePath = path.isAbsolute(modulePath)
    ? modulePath
    : path.resolve(modulePath);

  try {
    if (!fs.existsSync(absolutePath)) {
      return {
        valid: false,
        error: new Error(`File not found: ${absolutePath}`),
        errorType: 'MODULE_NOT_FOUND'
      };
    }

    const content = fs.readFileSync(absolutePath, 'utf8');

    try {
      new vm.Script(content, { filename: absolutePath });
      return { valid: true, error: null, errorType: null };
    } catch (syntaxError) {
      return {
        valid: false,
        error: syntaxError as Error,
        errorType: 'SYNTAX_ERROR'
      };
    }

  } catch (error) {
    return {
      valid: false,
      error: error as Error,
      errorType: classifyError(error as Error)
    };
  }
}
