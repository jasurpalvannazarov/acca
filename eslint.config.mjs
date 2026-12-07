import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // CLI-generated files are never hand-edited (standards.md), so they are not linted either.
    "src/components/ui/**",
    "src/hooks/use-mobile.ts",
    "src/generated/**",
  ]),
]);

export default eslintConfig;
