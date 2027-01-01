import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globalSetup: ["./tests/setup/global.js"],
    fileParallelism: false, // un fichier à la fois, car ils utilisent la même base
    // Les tests travaillent sur leur propre base, jamais sur presenceqr
    env: { DB_NAME: "presenceqr_test", SESSION_SECRET: "secret-reserve-aux-tests" },
  },
});
