import { AppError } from "../services/itemService.js";

const VALID_TYPES = ["lost", "found"];
const VALID_STATUSES = ["open", "claimed"];
const ALLOWED_QUERY_KEYS = ["type", "status", "search"];
const ALLOWED_BODY_FIELDS = ["name", "description", "location", "type", "category"];

export function validateItemId(req, res, next) {
  const rawId = req.params.id;
  if (!/^\d+$/.test(rawId)) {
    return next(new AppError("Invalid item ID. Must be a positive integer", 400));
  }

  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id < 1) {
    return next(new AppError("Invalid item ID. Must be a positive integer", 400));
  }

  req.itemId = id;
  return next();
}

export function validateListQuery(req, res, next) {
  const queryKeys = Object.keys(req.query);
  const unknownKeys = queryKeys.filter((key) => !ALLOWED_QUERY_KEYS.includes(key));
  if (unknownKeys.length > 0) {
    return next(
      new AppError(`Unsupported query parameter(s): ${unknownKeys.join(", ")}`, 400)
    );
  }

  const filters = {};

  if (req.query.type !== undefined) {
    if (typeof req.query.type !== "string" || !VALID_TYPES.includes(req.query.type)) {
      return next(new AppError("Query parameter 'type' must be 'lost' or 'found'", 400));
    }
    filters.type = req.query.type;
  }

  if (req.query.status !== undefined) {
    if (
      typeof req.query.status !== "string" ||
      !VALID_STATUSES.includes(req.query.status)
    ) {
      return next(
        new AppError("Query parameter 'status' must be 'open' or 'claimed'", 400)
      );
    }
    filters.status = req.query.status;
  }

  if (req.query.search !== undefined) {
    if (typeof req.query.search !== "string" || req.query.search.trim() === "") {
      return next(new AppError("Query parameter 'search' cannot be empty", 400));
    }
    filters.search = req.query.search.trim().toLowerCase();
  }

  req.itemFilters = filters;
  return next();
}

function validateItemPayload(body, { isCreate }) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new AppError("Request body must be a JSON object", 400);
  }

  const keys = Object.keys(body);
  if (keys.includes("status")) {
    throw new AppError(
      "Cannot set or update status directly. Use PATCH /api/items/:id/claim",
      400
    );
  }

  const unsupportedKeys = keys.filter((key) => !ALLOWED_BODY_FIELDS.includes(key));
  if (unsupportedKeys.length > 0) {
    throw new AppError(
      `Unsupported field(s): ${unsupportedKeys.join(", ")}`,
      400
    );
  }

  if (!isCreate && keys.length === 0) {
    throw new AppError("Provide at least one field to update", 400);
  }

  const cleaned = {};
  const requiredFields = ["name", "description", "location"];

  for (const field of requiredFields) {
    if (isCreate || body[field] !== undefined) {
      const value = body[field];
      if (typeof value !== "string" || value.trim() === "") {
        throw new AppError(`A valid ${field} is required`, 400);
      }
      cleaned[field] = value.trim();
    }
  }

  if (isCreate || body.type !== undefined) {
    if (typeof body.type !== "string" || !VALID_TYPES.includes(body.type.trim())) {
      throw new AppError("Type must be 'lost' or 'found'", 400);
    }
    cleaned.type = body.type.trim();
  }

  if (body.category !== undefined) {
    if (typeof body.category !== "string" || body.category.trim() === "") {
      throw new AppError("A valid category is required", 400);
    }
    cleaned.category = body.category.trim();
  }

  return cleaned;
}

export function validateCreateItem(req, res, next) {
  try {
    req.validatedItem = validateItemPayload(req.body, { isCreate: true });
    return next();
  } catch (error) {
    return next(error);
  }
}

export function validateUpdateItem(req, res, next) {
  try {
    req.validatedUpdates = validateItemPayload(req.body, { isCreate: false });
    return next();
  } catch (error) {
    return next(error);
  }
}
