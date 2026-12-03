import { config } from "dotenv";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

config({ quiet: true });

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // `server-only` throws outside a React Server environment; tests run plain Node, so stub it.
      "server-only": fileURLToPath(new URL("./tests/helpers/server-only-stub.ts", import.meta.url)),
    },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    // Tests NEVER use the main database: the app's DATABASE_URL is replaced with the test database,
    // and src/server/db.ts only accepts day15_loop_lily_test while running under Vitest.
    env: { DATABASE_URL: process.env.DATABASE_URL_TEST ?? "" },
    fileParallelism: false,
  },
});
