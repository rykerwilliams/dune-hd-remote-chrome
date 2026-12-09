import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["node_modules/", "playwright-report/", "test-results/", "dist/"] },
  js.configs.recommended,
  {
    // The extension itself: a plain browser script with the chrome.* APIs.
    files: ["popup.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "script",
      globals: { ...globals.browser, chrome: "readonly" },
    },
    rules: {
      "no-unused-vars": ["error", { args: "after-used", caughtErrors: "none" }],
      eqeqeq: ["error", "smart"],
      "no-implicit-globals": "off",
      "prefer-const": "error",
      "no-var": "error",
    },
  },
  {
    // Injected into test pages before popup.js.
    files: ["tests/helpers/fake-browser.js"],
    languageOptions: { sourceType: "script", globals: { ...globals.browser } },
  },
  {
    // Tests run in Node; page.evaluate() callbacks run in the popup, where its functions are globals.
    files: ["tests/**/*.js", "scripts/**/*.mjs", "*.config.js"],
    ignores: ["tests/helpers/fake-browser.js"],
    languageOptions: {
      sourceType: "module",
      globals: {
        ...globals.node, ...globals.browser,
        isLocalHost: "readonly", irCode: "readonly", DUNE_KEYS: "readonly",
        zQuery: "readonly", zName: "readonly", fmtTime: "readonly", cleanIp: "readonly",
      },
    },
  },
];
