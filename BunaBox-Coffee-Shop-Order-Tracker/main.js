// BunaBox - Coffee Shop Order Tracker

const shop = {
  name: "BunaBox",
  location: "Addis Ababa",
  owner: "Tigist",
  details: {
    currency: "ETB",
    openHours: "7:00 AM - 8:00 PM",
  },
};

shop.details.dailyGoal = 1000;
let reportTitle = "DAILY REPORT";

const orders = [
  { id: "#001", customer: "Kebede", item: "Coffee", quantity: 2, price: 80, status: "Paid", note: "Extra hot" },
  { id: "#002", customer: "Mekdes", item: "Tea", quantity: 1, price: 40, status: "Paid" },
  { id: "#003", customer: "Biniyam", item: "Sandwich", quantity: 2, price: 120, status: "Pending", note: "No onions" },
  { id: "#004", customer: "Rahel", item: "Macchiato", quantity: 1, price: 100, status: "Paid" },
  { id: "#005", customer: "Yohannes", item: "Juice", quantity: 1, price: 90, status: "Paid", note: "Fresh mango" },
  { id: "#006", customer: "Kalkidan", item: "Cake", quantity: 2, price: 70, status: "Pending" },
  { id: "#007", customer: "Elias", item: "Coffee", quantity: 3, price: 80, status: "Paid", note: "Takeaway" },
  { id: "#008", customer: "Fikir", item: "Macchiato", quantity: 1, price: 100, status: "Pending" },
];

// Calculate total for a single order
function calcTotal(order) {
  const total = Number(order.quantity) * Number(order.price);
  return total;
}

// Format numbers as currency, defaulting to the shop's currency
const formatMoney = function (amount, currency = shop.details.currency) {
  const value = Number(amount);
  return `${Number.isInteger(value) ? value : value.toFixed(2)} ${currency}`;
};

const isPaid = (order) => order.status === "Paid";
const isPending = (order) => order.status === "Pending";

function sum(...amounts) {
  return amounts.reduce((total, n) => total + n, 0);
}

// Run a callback on each item in a list
function runOnEach(list, callback) {
  for (const item of list) {
    callback(item);
  }
}

function getStatusLabel(status, total) {
  switch (status) {
    case "Paid":
      return total >= 150 ? "Paid (Large)" : "Paid";
    case "Pending":
      return "Pending";
    default:
      return "Unknown";
  }
}

// Build enriched orders without changing the original array
const detailedOrders = orders.map((order) => ({
  ...order,
  total: calcTotal(order),
}));

const paidOrders = detailedOrders.filter(isPaid);
const pendingOrders = detailedOrders.filter(isPending);

const filterByItem = (list, itemName) =>
  list.filter((o) => o.item.toLowerCase() === itemName.trim().toLowerCase());

const findCustomer = (list, name) =>
  list.find((o) => o.customer.toLowerCase() === name.trim().toLowerCase());

const revenueCollected = paidOrders.reduce((total, o) => total + o.total, 0);
const outstandingAmount = pendingOrders.reduce((total, o) => total + o.total, 0);
const totalOrderValue = sum(revenueCollected, outstandingAmount);
const averageOrderValue = detailedOrders.length > 0 ? totalOrderValue / detailedOrders.length : 0;

const mostExpensive = detailedOrders.reduce((max, o) => (o.total > max.total ? o : max));
const uniqueItems = [...new Set(detailedOrders.map((o) => o.item))];

// Save summary as JSON and parse it back
const summaryJson = JSON.stringify({
  totalOrders: detailedOrders.length,
  paidCount: paidOrders.length,
  pendingCount: pendingOrders.length,
  revenueCollected,
  outstandingAmount,
  totalOrderValue,
  averageOrderValue: Number(averageOrderValue.toFixed(2)),
});
const summary = JSON.parse(summaryJson);

function printReport() {
  const { name, location, owner } = shop;
  const divider = "=".repeat(44);
  const line = "-".repeat(44);

  console.log(divider);
  console.log(`          ${name.toUpperCase()} COFFEE SHOP`);
  console.log(`              ${reportTitle}`);
  console.log(divider);
  console.log(`\nShop: ${name}\nLocation: ${location}\nOwner: ${owner}\n`);

  console.log("CUSTOMER ORDERS");
  console.log(line);
  console.log("Order  Customer   Item        Qty  Total  Status");
  console.log(line);

  detailedOrders.forEach((order) => {
    const { id, customer, item, quantity, total, status } = order;
    const note = order.note?.trim() ? ` (${order.note.trim()})` : "";
    const statusText = status === "Paid" && total > 0 ? getStatusLabel(status, total) : status;

    console.log(
      `${id.padEnd(7)}${customer.padEnd(11)}${item.padEnd(12)}${String(quantity).padEnd(5)}${String(total).padEnd(7)}${statusText}${note}`
    );
  });

  console.log(`${line}\n`);

  console.log("ORDER SUMMARY");
  console.log(line);
  console.log(`Total Orders:          ${summary.totalOrders}`);
  console.log(`Paid Orders:           ${summary.paidCount}`);
  console.log(`Pending Orders:        ${summary.pendingCount}\n`);

  console.log("FINANCIAL SUMMARY");
  console.log(line);
  console.log(`Revenue Collected:   ${formatMoney(summary.revenueCollected)}`);
  console.log(`Outstanding Amount:  ${formatMoney(summary.outstandingAmount)}`);
  console.log(`Total Order Value:   ${formatMoney(summary.totalOrderValue)}`);
  console.log(`Average Order Value: ${formatMoney(summary.averageOrderValue)}\n`);

  console.log("MOST EXPENSIVE ORDER");
  console.log(line);
  console.log(`Customer: ${mostExpensive.customer}`);
  console.log(`Item: ${mostExpensive.item}`);
  console.log(`Order Total: ${formatMoney(mostExpensive.total)}`);
  console.log(`Payment Status: ${mostExpensive.status}\n`);

  console.log("UNIQUE ITEMS ORDERED");
  console.log(line);
  runOnEach(uniqueItems, (item) => console.log(item));
  console.log("");

  const searchName = "Rahel";
  const found = findCustomer(detailedOrders, searchName);
  console.log("CUSTOMER SEARCH");
  console.log(line);
  console.log(`Searching for: ${searchName}`);
  if (found) {
    console.log(`Customer: ${found.customer}`);
    console.log(`Item: ${found.item}`);
    console.log(`Quantity: ${found.quantity}`);
    console.log(`Payment Status: ${found.status}`);
  } else {
    console.log(`No order found for ${searchName}.`);
  }

  const coffeeOrders = filterByItem(detailedOrders, "Coffee");
  console.log(`Coffee Orders Today: ${coffeeOrders.length}\n`);

  console.log(divider);
  console.log("             END OF REPORT");
  console.log(divider);
}

printReport();
