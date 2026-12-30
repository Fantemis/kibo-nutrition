import globals from 'globals';

const correctnessRules = {
  'constructor-super': 'error',
  'for-direction': 'error',
  'getter-return': 'error',
  'no-array-constructor': 'error',
  'no-const-assign': 'error',
  'no-dupe-args': 'error',
  'no-dupe-keys': 'error',
  'no-duplicate-case': 'error',
  'no-ex-assign': 'error',
  'no-irregular-whitespace': ['error', { skipStrings: true, skipTemplates: true, skipComments: true }],
  'no-undef': 'error',
  'no-unreachable': 'error',
  'no-unsafe-finally': 'error',
  'no-unsafe-negation': 'error',
  'use-isnan': 'error',
  'valid-typeof': 'error'
};

export default [
  { ignores: ['node_modules/**', 'playwright-report/**', 'test-results/**', 'dist/ciqual.json'] },
  {
    files: ['dist/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'script',
      // Ces fichiers sont chargés comme scripts classiques dans l'ordre déclaré par index.html.
      globals: {
        ...globals.browser,
        vault: 'readonly', RPG: 'readonly', icons: 'readonly', normalize: 'readonly', food: 'readonly', totals: 'readonly', validProteinLabel: 'readonly',
        targets: 'readonly', nameOf: 'readonly', base: 'readonly', portions: 'readonly',
        rawPairs: 'readonly', searchFood: 'readonly', parseMeal: 'readonly',
        adaptPortions: 'readonly', train: 'readonly'
      }
    },
    rules: correctnessRules
  },
  {
    files: ['*.cjs', 'e2e/*.cjs', 'server/*.cjs', 'api/*.js'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'commonjs', globals: globals.node },
    rules: { ...correctnessRules, 'no-useless-catch': 'error' }
  }
];
