// ESLint (flat config). Chalane ke liye: npm run lint   |   auto-fix: npm run lint:fix
export default [
  { ignores: ['node_modules/**'] },
  {
    files: ['src/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        process: 'readonly',
        console: 'readonly',
        Buffer: 'readonly',
        URL: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
      },
    },
    rules: {
      'no-undef': 'error',
      // req/res/next Express ke signature ka hissa hain, unused hon to bhi theek.
      'no-unused-vars': ['error', { argsIgnorePattern: '^(req|res|next|_)' }],
      'no-var': 'error',
      'prefer-const': 'error',
      eqeqeq: ['error', 'always'],
    },
  },
];
