const port = process.env.PORT || 3000;
const baseUrl = `http://127.0.0.1:${port}`;

async function runClientDemo() {
  console.log("1. Creating a new book...");
  const createRes = await fetch(`${baseUrl}/books`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: "The Little Prince",
      author: "Antoine de Saint-Exupery",
      genre: "Fiction"
    })
  });
  const createdBook = await createRes.json();
  console.log(`Created (${createRes.status}):`, createdBook);

  console.log("\n2. Reading the created book...");
  const readRes = await fetch(`${baseUrl}/books/${createdBook.id}`);
  const readBook = await readRes.json();
  console.log(`Read (${readRes.status}):`, readBook);

  console.log("\n3. Updating its genre with PATCH...");
  const patchRes = await fetch(`${baseUrl}/books/${createdBook.id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ genre: "Classic" })
  });
  const updatedBook = await patchRes.json();
  console.log(`Updated (${patchRes.status}):`, updatedBook);

  console.log("\n4. Deleting the book...");
  const deleteRes = await fetch(`${baseUrl}/books/${createdBook.id}`, {
    method: "DELETE"
  });
  console.log(`Deleted (${deleteRes.status}, empty body)`);

  console.log("\n5. Confirming it can no longer be retrieved...");
  const checkRes = await fetch(`${baseUrl}/books/${createdBook.id}`);
  const checkBody = await checkRes.json();
  console.log(`Check after delete (${checkRes.status}):`, checkBody);
}

runClientDemo().catch((error) => {
  console.error("Client error:", error.message);
  process.exit(1);
});
