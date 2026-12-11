import { sql } from "kysely";

import { db } from "../core/database/db.js";
import { TABLES } from "../core/database/tables.js";
import { config } from "../core/env.js";

async function main(): Promise<void> {
  const target = `${config.db.user}@${config.db.host}:${config.db.port}/${config.db.database}`;
  console.log(`Connecting to ${target} ...`);

  try {
    await sql`select 1`.execute(db);
  } catch (error) {
    console.error(
      `\nConnection failed: ${error instanceof Error ? error.message : String(error)}`,
    );
    console.error(
      "\nCheck DB_USER / DB_PASSWORD / DB_NAME in apps/backend/.env and make sure MySQL is running.",
    );
    process.exitCode = 1;
    await db.destroy();
    return;
  }

  console.log("Connected.\n");
  console.log(`${"TABLE".padEnd(44)}${"ROWS".padStart(8)}`);

  let total = 0;

  for (const table of TABLES) {
    const result = await sql<{ count: number | string }>`
      select count(*) as count from ${sql.table(table)}
    `.execute(db);

    const count = Number(result.rows[0]?.count ?? 0);
    total += count;
    console.log(`${table.padEnd(44)}${String(count).padStart(8)}`);
  }

  console.log(`${"TOTAL".padEnd(44)}${String(total).padStart(8)}`);
  await db.destroy();
}

void main();
