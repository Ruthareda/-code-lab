import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import { createApp } from "../app.js";
import { loadBooks } from "../books.js";

describe("Book Management API", () => {
  let server;
  let baseUrl;

  before(async () => {
    await loadBooks();
    server = createApp().listen(0);
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  beforeEach(async () => {
    await loadBooks();
  });

  after(() => {
    server.close();
  });

  it("GET /health returns status ok", async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { status: "ok" });
  });

  it("GET /books supports genre and author filters together", async () => {
    const allRes = await fetch(`${baseUrl}/books`);
    assert.equal(allRes.status, 200);
    assert.equal((await allRes.json()).length, 3);

    const genreRes = await fetch(`${baseUrl}/books?genre=fiction`);
    assert.equal(genreRes.status, 200);
    assert.equal((await genreRes.json()).length, 1);

    const bothRes = await fetch(
      `${baseUrl}/books?genre=Self-Help&author=james%20clear`
    );
    assert.equal(bothRes.status, 200);
    const bothData = await bothRes.json();
    assert.equal(bothData.length, 1);
    assert.equal(bothData[0].title, "Atomic Habits");

    const emptyFilterRes = await fetch(`${baseUrl}/books?author=`);
    assert.equal(emptyFilterRes.status, 400);
  });

  it("GET /books/stats returns total count and counts by genre", async () => {
    const res = await fetch(`${baseUrl}/books/stats`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), {
      totalBooks: 3,
      byGenre: {
        Fiction: 1,
        "Self-Help": 1,
        Fantasy: 1
      }
    });
  });

  it("supports full CRUD lifecycle and never reuses deleted IDs", async () => {
    const createRes = await fetch(`${baseUrl}/books`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "  The Little Prince ",
        author: " Antoine de Saint-Exupery ",
        genre: " Fiction "
      })
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.headers.get("location"), "/books/4");
    const created = await createRes.json();
    assert.equal(created.id, 4);
    assert.equal(created.title, "The Little Prince");

    const putRes = await fetch(`${baseUrl}/books/4`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Night Flight",
        author: "Antoine de Saint-Exupery",
        genre: "Classic"
      })
    });
    assert.equal(putRes.status, 200);
    assert.equal((await putRes.json()).title, "Night Flight");

    const patchRes = await fetch(`${baseUrl}/books/4`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ genre: "Historical Fiction" })
    });
    assert.equal(patchRes.status, 200);
    assert.equal((await patchRes.json()).genre, "Historical Fiction");

    const deleteRes = await fetch(`${baseUrl}/books/4`, { method: "DELETE" });
    assert.equal(deleteRes.status, 204);
    assert.equal(await deleteRes.text(), "");

    const afterDeleteRes = await fetch(`${baseUrl}/books/4`);
    assert.equal(afterDeleteRes.status, 404);

    const nextCreateRes = await fetch(`${baseUrl}/books`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Dune",
        author: "Frank Herbert",
        genre: "Science Fiction"
      })
    });
    assert.equal(nextCreateRes.status, 201);
    assert.equal((await nextCreateRes.json()).id, 5);
  });

  it("returns 400 for invalid IDs, invalid payloads, and malformed JSON", async () => {
    const badIdRes = await fetch(`${baseUrl}/books/abc`);
    assert.equal(badIdRes.status, 400);

    const clientIdRes = await fetch(`${baseUrl}/books`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: 10, title: "A", author: "B", genre: "C" })
    });
    assert.equal(clientIdRes.status, 400);

    const malformedJsonRes = await fetch(`${baseUrl}/books`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{not valid json"
    });
    assert.equal(malformedJsonRes.status, 400);
  });

  it("returns 404 for unknown routes", async () => {
    const res = await fetch(`${baseUrl}/does-not-exist`);
    assert.equal(res.status, 404);
  });
});
