import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import hooks from 'eslint-plugin-react-hooks';

// Слои FSD: слой может импортировать только нижележащие (pages → widgets → features → entities → store → shared).
const layers = ['app', 'pages', 'widgets', 'features', 'entities', 'store', 'shared'];
const rule = (layer) => {
  const above = layers.slice(0, layers.indexOf(layer) + 1).filter((l) => l !== layer);
  const bad = layers.slice(0, layers.indexOf(layer));
  return {
    files: [`src/${layer}/**/*.{ts,tsx}`],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: bad.map((l) => ({ group: [`@/${l}`, `@/${l}/*`], message: `${layer} не может импортировать ${l}` })) },
      ],
    },
    _above: above,
  };
};

export default tseslint.config(
  { ignores: ['dist', 'dev-dist', 'node_modules', 'scripts'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  { plugins: { 'react-hooks': hooks }, rules: { ...hooks.configs.recommended.rules, '@typescript-eslint/no-explicit-any': 'error' } },
  ...layers.slice(1).map((l) => {
    const { _above, ...cfg } = rule(l);
    void _above;
    return cfg;
  }),
);
