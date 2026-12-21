import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import { createApp } from "../src/app.js";
import { resetItems } from "../src/services/itemService.js";

describe("Campus Lost & Found API", () => {
  let server;
  let baseUrl;
  const originalRole = process.env.DEMO_ROLE;

  before(() => {
    server = createApp().listen(0);
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  beforeEach(() => {
    resetItems();
    process.env.DEMO_ROLE = "admin";
  });

  after(() => {
    if (originalRole === undefined) {
      delete process.env.DEMO_ROLE;
    } else {
      process.env.DEMO_ROLE = originalRole;
    }
    server.close();
  });

  it("GET /api/items returns all 6 initial items sorted newest first and supports filtering + search", async () => {
    const allRes = await fetch(`${baseUrl}/api/items`);
    assert.equal(allRes.status, 200);
    assert.ok(allRes.headers.get("x-request-id"));
    const allItems = await allRes.json();
    assert.equal(allItems.length, 6);
    assert.equal(allItems[0].dateReported, "2026-12-20");

    const filteredRes = await fetch(`${baseUrl}/api/items?type=found&status=open`);
    assert.equal(filteredRes.status, 200);
    const filtered = await filteredRes.json();
    assert.equal(filtered.length, 3);

    const searchRes = await fetch(`${baseUrl}/api/items?search=power`);
    assert.equal(searchRes.status, 200);
    const searched = await searchRes.json();
    assert.equal(searched.length, 1);
    assert.equal(searched[0].name, "Anker Power Bank");

    const badFilterRes = await fetch(`${baseUrl}/api/items?type=invalid`);
    assert.equal(badFilterRes.status, 400);
  });

  it("GET /api/items/summary returns open, claimed, lost, and found counts", async () => {
    const res = await fetch(`${baseUrl}/api/items/summary`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), {
      total: 6,
      open: 5,
      claimed: 1,
      lost: 3,
      found: 3
    });
  });

  it("GET /api/items/:id handles found, missing (404), and invalid ID (400)", async () => {
    const foundRes = await fetch(`${baseUrl}/api/items/1`);
    assert.equal(foundRes.status, 200);
    assert.equal((await foundRes.json()).name, "Navy Blue Umbrella");

    const missingRes = await fetch(`${baseUrl}/api/items/999`);
    assert.equal(missingRes.status, 404);
    assert.equal((await missingRes.json()).error, "Item not found");

    const invalidRes = await fetch(`${baseUrl}/api/items/abc`);
    assert.equal(invalidRes.status, 400);
  });

  it("POST /api/items creates an open item (201) and rejects invalid payloads (400)", async () => {
    const createRes = await fetch(`${baseUrl}/api/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "  Denim Jacket ",
        description: " Blue denim jacket with silver buttons ",
        location: " Sports Field ",
        type: "lost"
      })
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.headers.get("location"), "/api/items/7");
    const created = await createRes.json();
    assert.equal(created.id, 7);
    assert.equal(created.status, "open");
    assert.equal(created.name, "Denim Jacket");

    const emptyNameRes = await fetch(`${baseUrl}/api/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "   ",
        description: "Valid description",
        location: "Library",
        type: "lost"
      })
    });
    assert.equal(emptyNameRes.status, 400);
    assert.equal((await emptyNameRes.json()).error, "A valid name is required");

    const malformedRes = await fetch(`${baseUrl}/api/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json"
    });
    assert.equal(malformedRes.status, 400);
  });

  it("PATCH /api/items/:id updates allowed fields, blocks direct status edits, and blocks edits to claimed item core fields", async () => {
    const updateRes = await fetch(`${baseUrl}/api/items/1`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ location: "Main Library 2nd Floor" })
    });
    assert.equal(updateRes.status, 200);
    assert.equal((await updateRes.json()).location, "Main Library 2nd Floor");

    const statusBypassRes = await fetch(`${baseUrl}/api/items/1`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "claimed" })
    });
    assert.equal(statusBypassRes.status, 400);

    const claimedEditRes = await fetch(`${baseUrl}/api/items/4`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Changed Name" })
    });
    assert.equal(claimedEditRes.status, 409);
  });

  it("PATCH /api/items/:id/claim claims an open item (200) and rejects repeat claims (409)", async () => {
    const claimRes = await fetch(`${baseUrl}/api/items/1/claim`, {
      method: "PATCH"
    });
    assert.equal(claimRes.status, 200);
    assert.equal((await claimRes.json()).status, "claimed");

    const repeatRes = await fetch(`${baseUrl}/api/items/1/claim`, {
      method: "PATCH"
    });
    assert.equal(repeatRes.status, 409);
    assert.equal((await repeatRes.json()).error, "Item already claimed");
  });

  it("DELETE /api/items/:id enforces demoGuard (403) and deletes when admin (204)", async () => {
    process.env.DEMO_ROLE = "student";
    const forbiddenRes = await fetch(`${baseUrl}/api/items/1`, {
      method: "DELETE"
    });
    assert.equal(forbiddenRes.status, 403);
    assert.equal((await forbiddenRes.json()).error, "Admin access required");

    process.env.DEMO_ROLE = "admin";
    const deleteRes = await fetch(`${baseUrl}/api/items/1`, {
      method: "DELETE"
    });
    assert.equal(deleteRes.status, 204);
    assert.equal(await deleteRes.text(), "");

    const afterRes = await fetch(`${baseUrl}/api/items/1`);
    assert.equal(afterRes.status, 404);
  });

  it("returns 404 for unknown routes", async () => {
    const res = await fetch(`${baseUrl}/api/unknown`);
    assert.equal(res.status, 404);
  });
});
