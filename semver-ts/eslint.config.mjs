// eslint at a strict setting: eslint's recommended rules and typescript-eslint's
// strictTypeChecked set, over the TypeScript sources (`npx eslint .`). The release tests
// (qa/spec.toml, static analysis) require zero findings, or a suppression with a reason.
import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist/**", "node_modules/**", "eslint.config.mjs"] },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
);
