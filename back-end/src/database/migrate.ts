import { migrate } from "drizzle-orm/bun-sql/migrator"
import { loadConfig } from "../config/env"
import { createDatabase } from "./client"

async function main() {
  const config = loadConfig()
  const db = createDatabase(config.databaseUrl)
  await migrate(db, { migrationsFolder: "./drizzle" })
  await db.$client.close()
  console.log("migrações aplicadas")
}

main().catch((error) => {
  console.error("falha ao aplicar as migrações:", error)
  process.exit(1)
})
