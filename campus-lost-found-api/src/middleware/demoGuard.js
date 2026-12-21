import { AppError } from "../services/itemService.js";

export function demoGuard(req, res, next) {
  const role = process.env.DEMO_ROLE || "student";

  if (role !== "admin") {
    return next(new AppError("Admin access required", 403));
  }

  return next();
}
