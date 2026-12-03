/**
 * Safety guard for every database connection in this project (app, CLI, seed, tests).
 * It only allows a LOCAL PostgreSQL server and the two Day 15 databases, so a copied or wrong
 * connection string can never reach a production database or the Day 11 / Day 12 databases.
 * Error messages never include the connection string (it contains the password).
 */
export const DAY15_DATABASES = { main: "day15_loop_lily", test: "day15_loop_lily_test" } as const;
export type DatabaseTarget = keyof typeof DAY15_DATABASES;

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
/**
 * Query parameters that can't change WHERE we connect. Everything else is refused: the pg driver copies
 * query parameters into its config, so e.g. "?host=prod.example.com" would override "localhost"
 * (found by the Day 15 security review).
 */
const ALLOWED_PARAMS = new Set(["schema", "sslmode", "connection_limit", "connect_timeout", "application_name"]);

export function assertDay15DatabaseUrl(value: string | undefined, target: DatabaseTarget): string {
  const variable = target === "test" ? "DATABASE_URL_TEST" : "DATABASE_URL";
  if (!value) throw new Error(`${variable} is missing. Copy .env.example to .env and fill it in.`);

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${variable} is not a valid connection URL.`);
  }
  if (url.protocol !== "postgresql:" && url.protocol !== "postgres:") {
    throw new Error(`${variable} must be a postgresql:// URL.`);
  }
  if (!LOCAL_HOSTS.has(url.hostname)) {
    throw new Error(`${variable} must point at a local PostgreSQL server (localhost). Refusing to connect elsewhere.`);
  }
  for (const key of url.searchParams.keys()) {
    if (!ALLOWED_PARAMS.has(key.toLowerCase())) {
      throw new Error(`${variable} has a query parameter "${key}" that is not allowed (it could redirect the connection).`);
    }
  }
  const database = decodeURIComponent(url.pathname.slice(1));
  if (database !== DAY15_DATABASES[target]) {
    throw new Error(`${variable} must use the database "${DAY15_DATABASES[target]}". Refusing to connect to "${database}".`);
  }
  return value;
}
