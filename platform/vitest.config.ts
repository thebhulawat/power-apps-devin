import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: {
    environment: "node",
    globalSetup: "./tests/global-setup.ts",
    env: { DATABASE_URL: "file:./test.db", PLATFORM_SIGNING_SECRET: "test-secret" },
    fileParallelism: false,
  },
});
