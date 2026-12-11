import { Kysely, MysqlDialect } from "kysely";
import { createPool, type PoolOptions } from "mysql2";

import { config } from "../env.js";
import type { Database } from "./schema.js";

type GlobalWithDatabase = typeof globalThis & {
  __sirsDatabase?: Kysely<Database>;
};

const DEFAULT_CONNECTION_LIMIT = 10;

function createDatabaseConnection(): Kysely<Database> {
  const poolOptions: PoolOptions = {
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    database: config.db.database,
    connectionLimit: DEFAULT_CONNECTION_LIMIT,
    // Return DATE/DATETIME/TIMESTAMP columns as JS strings (ISO-ish) instead of
    // Date objects so responses stay stable and timezone-safe.
    dateStrings: true,
  };

  const dialect = new MysqlDialect({
    pool: createPool(poolOptions),
  });

  return new Kysely<Database>({ dialect });
}

const globalWithDatabase = globalThis as GlobalWithDatabase;

export const db = globalWithDatabase.__sirsDatabase ?? createDatabaseConnection();

globalWithDatabase.__sirsDatabase = db;

export type Db = Kysely<Database>;
