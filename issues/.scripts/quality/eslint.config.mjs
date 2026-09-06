import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import * as path from 'node:path';

const require = createRequire(new URL('../package.json', import.meta.url));
const eslint = require('@eslint/js');
const globals = require('globals');
const sonarjs = require('eslint-plugin-sonarjs');
const tseslint = require('typescript-eslint');

// The complexity thresholds are config values: the gate writes issues/config.yaml's gate.thresholds
// block beside the effective tsconfig it hands this config, and nothing here carries a number.
function gateThresholds() {
  const tsconfig = process.env.ISSUES_QUALITY_TSCONFIG;
  if (tsconfig === undefined) throw new Error('eslint.config.mjs: ISSUES_QUALITY_TSCONFIG is required');
  const source = path.join(path.dirname(tsconfig), 'gate-thresholds.json');
  return JSON.parse(fs.readFileSync(source, 'utf8'));
}

const thresholds = gateThresholds();

export default tseslint.config(
  {
    ignores: ['**/node_modules/**', 'issues/.scripts/.build-check/**', '**/quality/**/*.{cjs,mjs,json}']
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    files: ['**/*.{js,mjs,cjs}'],
    ...tseslint.configs.disableTypeChecked,
    languageOptions: { ...tseslint.configs.disableTypeChecked.languageOptions, globals: globals.node },
    rules: { ...tseslint.configs.disableTypeChecked.rules, '@typescript-eslint/no-require-imports': 'off' }
  },
  {
    files: ['**/*.{ts,tsx,js,mjs,cjs}'],
    plugins: { sonarjs },
    rules: {
      complexity: ['error', thresholds.cyclomatic],
      'max-depth': ['error', thresholds.max_depth],
      'max-lines-per-function': ['error', { max: thresholds.function_lines, skipBlankLines: true, skipComments: true }],
      'max-params': ['error', thresholds.params],
      'sonarjs/cognitive-complexity': ['error', thresholds.cognitive],
      'max-lines': ['error', { max: 500, skipBlankLines: true, skipComments: true }]
    }
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parserOptions: {
        project: [process.env.ISSUES_QUALITY_TSCONFIG],
        tsconfigRootDir: import.meta.dirname
      }
    },
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "TSAsExpression[expression.type='TSAsExpression']",
          message: 'Double type assertions are not allowed.'
        }
      ],
      '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/no-unnecessary-type-assertion': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error'
    }
  },
  {
    files: ['**/*self-test*.ts'],
    rules: {
      'max-lines': ['error', { max: 800, skipBlankLines: true, skipComments: true }]
    }
  },
  {
    files: ['**/issues/.scripts/verification/verification-runner.ts', '**/issues/.scripts/**/*.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "TSAsExpression[expression.type='TSAsExpression']",
          message: 'Double type assertions are not allowed.'
        },
        {
          selector:
            "CallExpression:matches([callee.name=/^(?:spawn|exec(?:File)?)(?:Sync)?$/], [callee.object.name='Bun'][callee.property.name=/^spawn(Sync)?$/]):not(:has(ObjectExpression.arguments > Property[key.name='windowsHide']))",
          message: 'Child processes in console-less entrypoints must set windowsHide.'
        }
      ]
    }
  }
);
