import { describe, it, expect, vi } from "vitest";
import request from "supertest";

vi.mock("../lib/prisma.js", () => ({
  prisma: { $queryRaw: vi.fn() },
}));

import app from "../app.js";
import { prisma } from "../lib/prisma.js";

describe("GET /api/health", () => {
  it("reports database connected when the query succeeds", async () => {
    prisma.$queryRaw.mockResolvedValueOnce([{ ok: 1 }]);
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.service).toBe("KrishiMitra");
    expect(res.body.database).toBe("connected");
  });

  it("returns 503 with a sanitized error when the database is down", async () => {
    prisma.$queryRaw.mockRejectedValueOnce(
      new Error("connection refused to secret-host"),
    );
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.database).toBe("unavailable");
    expect(JSON.stringify(res.body)).not.toContain("secret-host");
  });
});

describe("unknown API routes", () => {
  it("returns the standard error envelope", async () => {
    const res = await request(app).get("/api/nope");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      error: { code: "NOT_FOUND", message: "Resource not found" },
    });
  });
});
