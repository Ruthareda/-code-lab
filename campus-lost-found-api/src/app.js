import express from "express";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { requestLogger } from "./middleware/requestLogger.js";
import itemRoutes from "./routes/itemRoutes.js";

export function createApp() {
  const app = express();

  app.use(requestLogger);
  app.use(express.json());

  app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use("/api/items", itemRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
