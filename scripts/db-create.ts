/**
 * One-time, NON-destructive setup: creates day15_loop_lily and day15_loop_lily_test if they are missing.
 * - Connects to the local server's "postgres" maintenance database only to run CREATE DATABASE.
 * - Database names are fixed constants (never user input). Existing databases are left untouched.
 * - Never runs DROP, DELETE, TRUNCATE or ALTER.
 * Run: npm run db:create
 */
import { config } from "dotenv";
import pg from "pg";
import { assertDay15DatabaseUrl, DAY15_DATABASES, type DatabaseTarget } from "../src/server/database-url";

config({ quiet: true });

const targets: [DatabaseTarget, string | undefined][] = [
  ["main", process.env.DATABASE_URL],
  ["test", process.env.DATABASE_URL_TEST],
];

async function main() {
  for (const [target, value] of targets) {
    const name = DAY15_DATABASES[target];
    const maintenance = new URL(assertDay15DatabaseUrl(value, target));
    maintenance.pathname = "/postgres";

    const client = new pg.Client({ connectionString: maintenance.toString() });
    await client.connect();
    try {
      const existing = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [name]);
      if (existing.rowCount) {
        console.log(`database ${name} already exists - kept as is`);
      } else {
        // Identifiers cannot be bound as $1 parameters; `name` is a hard-coded constant, quoted as an identifier.
        await client.query(`CREATE DATABASE "${name}" ENCODING 'UTF8'`);
        console.log(`created database ${name}`);
      }
    } finally {
      await client.end();
    }
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
