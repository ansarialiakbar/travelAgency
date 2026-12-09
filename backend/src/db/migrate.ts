import { closeDatabaseConnection, db } from "../config/db";

async function run(): Promise<void> {
  const command = process.argv[2] ?? "latest";

  if (command === "latest") {
    const [batchNo, log] = await db.migrate.latest();
    console.log(
      log.length === 0
        ? "Database schema is already up to date."
        : `Batch ${batchNo} ran migrations: ${log.join(", ")}`
    );
  } else if (command === "rollback") {
    const [batchNo, log] = await db.migrate.rollback();
    console.log(
      log.length === 0
        ? "Nothing to roll back."
        : `Rolled back batch ${batchNo}: ${log.join(", ")}`
    );
  } else if (command === "status") {
    const [completed, pending] = await db.migrate.list();
    console.log(`Completed migrations: ${completed.length}`);
    console.log(`Pending migrations: ${pending.length}`);
  } else {
    throw new Error(`Unknown migrate command: ${command}`);
  }
}

run()
  .catch((err) => {
    console.error("Migration error:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabaseConnection();
  });
