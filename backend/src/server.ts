import { app } from "./app";
import { closeDatabaseConnection } from "./config/db";
import { env } from "./config/env";

const server = app.listen(env.PORT, () => {
  console.log(
    `ExploreWorld backend listening on http://localhost:${env.PORT} (${env.NODE_ENV})`
  );
});

function shutdown(signal: string): void {
  console.log(`Received ${signal}. Shutting down server...`);
  server.close(async () => {
    await closeDatabaseConnection();
    console.log("HTTP server and database pool closed.");
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
