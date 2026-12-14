import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Integration test files share one database, so they must not run in parallel.
    fileParallelism: false,
    // The app reads DATABASE_URL, so point it at the test database.
    env: {
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ??
        "postgres://dispatch:dispatch@localhost:5433/rapiddispatch_test",
    },
  },
});
