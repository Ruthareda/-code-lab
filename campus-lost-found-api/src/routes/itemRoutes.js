import { Router } from "express";
import {
  handleClaimItem,
  handleCreateItem,
  handleDeleteItem,
  handleGetItem,
  handleGetSummary,
  handleListItems,
  handleUpdateItem
} from "../controllers/itemController.js";
import { demoGuard } from "../middleware/demoGuard.js";
import {
  validateCreateItem,
  validateItemId,
  validateListQuery,
  validateUpdateItem
} from "../middleware/validateItem.js";

const router = Router();

router.get("/", validateListQuery, handleListItems);
router.get("/summary", handleGetSummary);
router.get("/:id", validateItemId, handleGetItem);
router.post("/", validateCreateItem, handleCreateItem);
router.patch("/:id", validateItemId, validateUpdateItem, handleUpdateItem);
router.patch("/:id/claim", validateItemId, handleClaimItem);
router.delete("/:id", demoGuard, validateItemId, handleDeleteItem);

export default router;
