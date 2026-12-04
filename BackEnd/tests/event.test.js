jest.mock("../models/Event.model", () => ({
  find: jest.fn(),
  findById: jest.fn()
}));

jest.mock("../models/NGO.model", () => ({
  find: jest.fn()
}));

const Event = require("../models/Event.model");
const NGO = require("../models/NGO.model");
const request = require("supertest");
const app = require("../src/app");

describe("Event routes", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("GET /api/events should return event list JSON", async () => {
    const chainedFind = {
      find: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([
          {
            _id: "67f000000000000000000010",
            ngoUserId: "67f000000000000000000099",
            title: "Beach Cleanup Drive",
            description: "Cleanup event",
            date: "2026-04-01",
            time: "09:00",
            city: "Mumbai",
            state: "Maharashtra",
            cause: "environment",
            mode: "offline",
            slots: 50,
            tags: ["cleanup"],
            status: "open"
          }
        ])
      })
    };

    Event.find.mockReturnValue(chainedFind);

    NGO.find.mockReturnValue({
      lean: jest.fn().mockResolvedValue([
        {
          _id: "67f000000000000000000050",
          userId: "67f000000000000000000099",
          name: "Green Bharat Collective"
        }
      ])
    });

    const res = await request(app).get("/api/events");

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty("success", true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data[0]).toHaveProperty("title", "Beach Cleanup Drive");
    expect(res.body.data[0]).toHaveProperty("ngoName", "Green Bharat Collective");
  });

  test("GET /api/events/:id should return 404 when event is missing", async () => {
    Event.findById.mockReturnValue({
      lean: jest.fn().mockResolvedValue(null)
    });

    const res = await request(app).get("/api/events/67f000000000000000000011");

    expect(res.statusCode).toBe(404);
    expect(res.body).toHaveProperty("success", false);
    expect(res.body).toHaveProperty("message", "Event not found");
  });
});