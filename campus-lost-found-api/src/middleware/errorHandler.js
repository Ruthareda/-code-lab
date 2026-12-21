import { AppError } from "../services/itemService.js";

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: "Route not found",
    requestId: req.requestId
  });
}

export function errorHandler(err, req, res, next) {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      error: "Invalid JSON in request body",
      requestId: req.requestId
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      requestId: req.requestId
    });
  }

  console.error(`[${req.requestId || "unknown"}] Unexpected error:`, err.message);
  return res.status(500).json({
    error: "Internal server error",
    requestId: req.requestId
  });
}
