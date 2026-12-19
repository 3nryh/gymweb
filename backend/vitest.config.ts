import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/tests/**/*.test.ts"],
    setupFiles: ["./src/tests/setup.ts"],
    // The booking test sends many queries to a remote database, so allow plenty of time
    testTimeout: 180_000,
    hookTimeout: 180_000,
    // One test file at a time: they share the same test database
    fileParallelism: false,
  },
});
