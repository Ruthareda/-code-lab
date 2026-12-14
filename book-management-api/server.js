import { createApp } from "./app.js";
import { loadBooks } from "./books.js";
import { getPort } from "./config.js";

async function startServer() {
  try {
    const port = getPort();
    await loadBooks();

    const app = createApp();
    app.listen(port, () => {
      console.log(`Book Management API listening on http://localhost:${port}`);
    });
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

startServer();
