import {
  claimItem,
  createItem,
  deleteItem,
  getItemById,
  getSummary,
  listItems,
  updateItem
} from "../services/itemService.js";

export function handleListItems(req, res) {
  const items = listItems(req.itemFilters);
  res.status(200).json(items);
}

export function handleGetSummary(req, res) {
  const summary = getSummary();
  res.status(200).json(summary);
}

export function handleGetItem(req, res) {
  const item = getItemById(req.itemId);
  res.status(200).json(item);
}

export function handleCreateItem(req, res) {
  const created = createItem(req.validatedItem);
  res.status(201).location(`/api/items/${created.id}`).json(created);
}

export function handleUpdateItem(req, res) {
  const updated = updateItem(req.itemId, req.validatedUpdates);
  res.status(200).json(updated);
}

export function handleClaimItem(req, res) {
  const claimed = claimItem(req.itemId);
  res.status(200).json(claimed);
}

export function handleDeleteItem(req, res) {
  deleteItem(req.itemId);
  res.status(204).send();
}
