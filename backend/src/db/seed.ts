import { closeDatabaseConnection, db } from "../config/db";

async function run(): Promise<void> {
  const [log] = await db.seed.run();
  console.log(
    log.length === 0
      ? "No seed files executed."
      : `Executed seeds: ${log.join(", ")}`
  );
}

run()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabaseConnection();
  });
