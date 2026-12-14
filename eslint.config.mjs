import obsidianmd from 'eslint-plugin-obsidianmd';

export default [
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'docs/**',
    ],
  },
  ...obsidianmd.configs.recommended,
  {
    files: ['src/**/*.ts'],
    rules: {
      '@typescript-eslint/no-unsafe-member-access': 'error',
      '@typescript-eslint/no-unsafe-argument': 'error',
      '@typescript-eslint/no-unsafe-call': 'error',
    },
    languageOptions: {
      globals: {
        $derived: 'readonly',
        $effect: 'readonly',
        $props: 'readonly',
        $state: 'readonly',
      },
      parserOptions: {
        project: './tsconfig.json',
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
];
