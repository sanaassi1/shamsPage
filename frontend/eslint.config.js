// @ts-check
const eslint = require('@eslint/js');
const { defineConfig } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');

module.exports = defineConfig([
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.recommended,
      tseslint.configs.stylistic,
      angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        {
          type: 'attribute',
          prefix: 'app',
          style: 'camelCase',
        },
      ],
      '@angular-eslint/component-selector': [
        'error',
        {
          type: 'element',
          prefix: 'app',
          style: 'kebab-case',
        },
      ],
      // This project deliberately uses constructor injection everywhere EXCEPT inside
      // functional route guards (`CanActivateFn`) and functional HTTP interceptors
      // (`HttpInterceptorFn`), which correctly use `inject()` instead because they have
      // no constructor to inject into. That is Angular's own documented pattern for
      // functional guards/interceptors, not a lint violation. The rule's default would
      // flag every constructor-injected service/component in the app, so it is disabled
      // project-wide rather than suppressed file-by-file.
      '@angular-eslint/prefer-inject': 'off',
    },
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {},
  },
]);
