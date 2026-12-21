export class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
  }
}

const initialItems = [
  {
    id: 1,
    name: "Navy Blue Umbrella",
    description: "Compact folding umbrella with a wooden handle",
    location: "Main Library",
    type: "lost",
    status: "open",
    dateReported: "2026-12-17",
    category: "Accessories"
  },
  {
    id: 2,
    name: "Student ID Holder",
    description: "Clear plastic sleeve with blue campus lanyard",
    location: "Engineering Building",
    type: "found",
    status: "open",
    dateReported: "2026-12-18",
    category: "IDs"
  },
  {
    id: 3,
    name: "Anker Power Bank",
    description: "Matte black 10000mAh power bank with short cable",
    location: "Computer Lab 2",
    type: "found",
    status: "open",
    dateReported: "2026-12-19",
    category: "Electronics"
  },
  {
    id: 4,
    name: "Graphing Calculator",
    description: "Casio fx-991ES Plus with initials A.B. on back",
    location: "Science Faculty",
    type: "lost",
    status: "claimed",
    dateReported: "2026-12-15",
    category: "Electronics"
  },
  {
    id: 5,
    name: "Silver Keychain",
    description: "Three brass keys with a small red tag",
    location: "Student Cafeteria",
    type: "found",
    status: "open",
    dateReported: "2026-12-20",
    category: "Keys"
  },
  {
    id: 6,
    name: "Spiral Calculus Notebook",
    description: "Green cover notebook with handwritten lecture notes",
    location: "Dormitory Block B",
    type: "lost",
    status: "open",
    dateReported: "2026-12-16",
    category: "Stationery"
  }
];

let items = initialItems.map((item) => ({ ...item }));
let nextId = items.length + 1;

export function resetItems() {
  items = initialItems.map((item) => ({ ...item }));
  nextId = items.length + 1;
}

export function listItems({ type, status, search } = {}) {
  const filtered = items.filter((item) => {
    const matchesType = type === undefined || item.type === type;
    const matchesStatus = status === undefined || item.status === status;
    const matchesSearch =
      search === undefined ||
      item.name.toLowerCase().includes(search) ||
      item.description.toLowerCase().includes(search);

    return matchesType && matchesStatus && matchesSearch;
  });

  return filtered.sort((a, b) => {
    if (b.dateReported !== a.dateReported) {
      return b.dateReported.localeCompare(a.dateReported);
    }
    return b.id - a.id;
  });
}

export function getSummary() {
  return items.reduce(
    (summary, item) => {
      summary.total += 1;
      summary[item.status] += 1;
      summary[item.type] += 1;
      return summary;
    },
    { total: 0, open: 0, claimed: 0, lost: 0, found: 0 }
  );
}

export function getItemById(id) {
  const item = items.find((entry) => entry.id === id);
  if (!item) {
    throw new AppError("Item not found", 404);
  }
  return item;
}

export function createItem({ name, description, location, type, category }) {
  const newItem = {
    id: nextId++,
    name,
    description,
    location,
    type,
    status: "open",
    dateReported: new Date().toISOString().slice(0, 10)
  };

  if (category !== undefined) {
    newItem.category = category;
  }

  items.push(newItem);
  return newItem;
}

export function updateItem(id, updates) {
  const item = getItemById(id);

  if (
    item.status === "claimed" &&
    (updates.name !== undefined ||
      updates.type !== undefined ||
      updates.location !== undefined)
  ) {
    throw new AppError(
      "Cannot modify name, type, or location of a claimed item",
      409
    );
  }

  if (updates.name !== undefined) item.name = updates.name;
  if (updates.description !== undefined) item.description = updates.description;
  if (updates.location !== undefined) item.location = updates.location;
  if (updates.type !== undefined) item.type = updates.type;
  if (updates.category !== undefined) item.category = updates.category;

  return item;
}

export function claimItem(id) {
  const item = getItemById(id);

  if (item.status === "claimed") {
    throw new AppError("Item already claimed", 409);
  }

  item.status = "claimed";
  return item;
}

export function deleteItem(id) {
  const index = items.findIndex((entry) => entry.id === id);
  if (index === -1) {
    throw new AppError("Item not found", 404);
  }

  items.splice(index, 1);
}
