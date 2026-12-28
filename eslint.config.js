import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import { defineConfig, globalIgnores } from 'eslint/config'
import tseslint from 'typescript-eslint'

export default defineConfig(
  globalIgnores([
    'dist',
    'build',
    'android',
    'native',
    'playwright-report',
    'test-results'
  ]),
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      reactHooks.configs.flat.recommended
    ],
    languageOptions: {
      parserOptions: { projectService: true }
    },
    rules: {
      // The code taken over from cvset uses `type` everywhere
      '@typescript-eslint/consistent-type-definitions': 'off',
      // `heading || 'Work'` is meant to replace empty texts as well
      '@typescript-eslint/prefer-nullish-coalescing': [
        'error',
        { ignorePrimitives: { string: true } }
      ],
      '@typescript-eslint/restrict-template-expressions': [
        'error',
        { allowNumber: true }
      ]
    }
  },
  {
    files: ['**/*.{ts,tsx}'],
    ignores: ['src/core/templates/index.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '/template\\d+$',
              message:
                'Templates do not escape text. Use getTemplateData, which calls sanitize first.'
            }
          ]
        }
      ]
    }
  },
  {
    // e2e/test.ts looks for texts that old WebViews do not read out
    files: ['e2e/*.spec.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { name: '@playwright/test', message: 'Import from ./test instead.' }
      ],
      'no-restricted-properties': [
        'error',
        {
          object: 'window',
          property: 'innerWidth',
          message:
            'On phones it grows with what sticks out. Use clientWidth of the document.'
        }
      ]
    }
  },
  {
    // The app speaks German and English
    files: ['src/**/*.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...[
          'JSXText[value=/[a-zäöü]/i]',
          'JSXAttribute[name.name=/^(aria-label|alt|placeholder|title)$/] > Literal'
        ].map((selector) => ({
          selector,
          message: 'Texts belong into src/i18n/.'
        }))
      ]
    }
  }
)
