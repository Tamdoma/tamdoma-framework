import { createRequire } from 'node:module';

const require = createRequire(new URL('../package.json', import.meta.url));
const eslint = require('@eslint/js');
const sonarjs = require('eslint-plugin-sonarjs');
const tseslint = require('typescript-eslint');

export default tseslint.config(
  {
    ignores: ['**/node_modules/**', 'issues/.scripts/.build-check/**', '**/quality/**/*.{cjs,mjs,json}']
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parserOptions: {
        project: [process.env.ISSUES_QUALITY_TSCONFIG],
        tsconfigRootDir: import.meta.dirname
      }
    },
    plugins: { sonarjs },
    rules: {
      complexity: ['error', 10],
      'max-depth': ['error', 4],
      'max-lines': ['error', { max: 500, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['error', { max: 80, skipBlankLines: true, skipComments: true }],
      'max-params': ['error', 4],
      'no-restricted-syntax': [
        'error',
        {
          selector: "TSAsExpression[expression.type='TSAsExpression']",
          message: 'Double type assertions are not allowed.'
        }
      ],
      'sonarjs/cognitive-complexity': ['error', 15],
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
    files: [
      '**/issues/.scripts/issue-master-context-statusline.ts',
      '**/issues/.scripts/issue-master-session-start.ts',
      '**/issues/.scripts/issue-master-stop-hook.ts',
      '**/issues/.scripts/verification/verification-runner.ts',
      '**/issues/.scripts/**/*.ts'
    ],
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
