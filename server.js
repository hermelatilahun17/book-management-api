import { app } from "./app.js";
import { initializeBooks } from "./books.js";
import { getPort } from "./config.js";

async function startServer() {
  let port;
  try {
    port = getPort();
    await initializeBooks();
  } catch (error) {
    console.error(`Unable to start Book Management API: ${error.message}`);
    process.exitCode = 1;
    return;
  }

  app.listen(port, () => {
    console.log(`Book Management API is running at http://localhost:${port}`);
  });
}

await startServer();

