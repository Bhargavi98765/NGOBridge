jest.mock("../models/NGO.model", () => ({
  countDocuments: jest.fn(),
  find: jest.fn(),
  findById: jest.fn()
}));

const mongoose = require("mongoose");
const NGO = require("../models/NGO.model");
const request = require("supertest");
const app = require("../src/app");

describe("NGO routes", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("GET /api/ngos should return NGO list JSON", async () => {
    NGO.countDocuments.mockResolvedValue(1);

    NGO.find.mockReturnValue({
      sort: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([
          {
            _id: "67f000000000000000000001",
            name: "Seva Education Foundation",
            cause: "education",
            state: "maharashtra",
            city: "Pune",
            verified: true,
            verificationStatus: "approved",
            rating: 4.8,
            events: 3,
            tags: ["education"],
            about: "Helping students",
            contact: "contact@test.org",
            address: "Pune"
          }
        ])
      })
    });

    const res = await request(app).get("/api/ngos");

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty("success", true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data[0]).toHaveProperty("name", "Seva Education Foundation");
    expect(res.body.data[0]).toHaveProperty("slug");
  });

  test("GET /api/ngos/non-existent-slug-xyz should return 404", async () => {
    NGO.countDocuments.mockResolvedValue(1);

    NGO.find.mockReturnValue({
      lean: jest.fn().mockResolvedValue([])
    });

    jest.spyOn(mongoose.Types.ObjectId, "isValid").mockReturnValue(false);

    const res = await request(app).get("/api/ngos/non-existent-slug-xyz");

    expect(res.statusCode).toBe(404);
    expect(res.body).toHaveProperty("success", false);
    expect(res.body).toHaveProperty("message", "NGO not found.");

    mongoose.Types.ObjectId.isValid.mockRestore();
  });
});