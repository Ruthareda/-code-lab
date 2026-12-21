import { createApp } from "./app.js";

function getPort() {
  const rawPort = process.env.PORT;
  if (rawPort === undefined || rawPort.trim() === "") {
    return 3000;
  }

  const parsed = Number(rawPort);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(
      `Invalid PORT "${rawPort}". Please provide a whole number between 1 and 65535.`
    );
  }

  return parsed;
}

try {
  const port = getPort();
  const app = createApp();

  app.listen(port, () => {
    console.log(`Campus Lost & Found API listening on http://localhost:${port}`);
  });
} catch (error) {
  console.error("Startup failed:", error.message);
  process.exit(1);
}
