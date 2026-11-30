import { SQL } from "bun"
import { drizzle } from "drizzle-orm/bun-sql"
import * as schema from "./schema"


export type Database = ReturnType<typeof createDatabase>

export function createDatabase(databaseUrl: string) {
  const client = new SQL(databaseUrl)
  return drizzle({ client, schema })
}
