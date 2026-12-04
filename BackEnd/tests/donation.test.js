const request = require("supertest");
const app = require("../src/app");

describe("Donation routes smoke tests", () => {
  test("GET /test should still return backend health message", async () => {
    const res = await request(app).get("/test");

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty("message");
  });

  test("POST /api/donations with empty body should fail safely", async () => {
    const res = await request(app)
      .post("/api/donations")
      .send({});

    expect([400, 401, 404, 500]).toContain(res.statusCode);
    expect(res.body).toHaveProperty("success", false);
  });
});