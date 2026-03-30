import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import babelParser from '@babel/eslint-parser';

export default [
  // Ignore patterns
  {
    ignores: [
      'dist/**',
      'build/**',
      'node_modules/**',
      'coverage/**',
      '*.config.js',
      '*.config.mjs'
    ]
  },
  
  // Base recommended config
  js.configs.recommended,
  
  // Main configuration for JS/JSX files
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      parser: babelParser,
      parserOptions: {
        requireConfigFile: false,
        babelOptions: {
          presets: ['@babel/preset-react']
        },
        ecmaFeatures: {
          jsx: true
        }
      },
      globals: {
        ...globals.browser,
        ...globals.es2021,
        process: 'readonly',
        React: 'readonly'
      }
    },
    plugins: {
      'react-hooks': reactHooks
    },
    rules: {
      // React Hooks rules (P2 - Hook Dependencies)
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',  // Changed to error to catch all missing dependencies
      
      // Error handling (P0 - Empty catch blocks)
      'no-empty': ['error', { allowEmptyCatch: false }],
      
      // Unused vars - report but don't auto-fix (JSX components cause false positives)
      'no-unused-vars': ['warn', {
        varsIgnorePattern: '^_|^React$|^[A-Z]',  // Ignore PascalCase (React components)
        argsIgnorePattern: '^_',
        caughtErrorsIgnorePattern: '^_|^err$|^error$|^e$'
      }],
      
      // Code quality
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'no-debugger': 'error',
      'no-duplicate-imports': 'error',
      'no-template-curly-in-string': 'warn',
      'prefer-const': 'warn',
      'no-var': 'error',
      
      // Best practices
      'eqeqeq': ['error', 'always', { null: 'ignore' }],
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-return-await': 'warn'
    }
  }
];
