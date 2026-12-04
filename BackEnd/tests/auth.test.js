const request = require("supertest");
const app = require("../src/app");

describe("Auth routes", () => {
  test("GET /test should return backend health message", async () => {
    const res = await request(app).get("/test");

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty("message");
  });

  test("POST /api/auth/login should reject empty payload", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({});

    expect([400, 401]).toContain(res.statusCode);
    expect(res.body).toHaveProperty("success", false);
  });

  test("GET /api/auth/me should reject without token", async () => {
    const res = await request(app).get("/api/auth/me");

    expect([401, 403]).toContain(res.statusCode);
    expect(res.body).toHaveProperty("success", false);
  });
});