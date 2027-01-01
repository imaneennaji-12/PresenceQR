import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globalSetup: ["./tests/setup/global.js"],
    fileParallelism: false,
    include: ["tests/**/*.test.js"],
    env: {
      DB_NAME: "presenceqr_test",
      SESSION_SECRET: "secret-reserve-aux-tests",
    },
  },
});
