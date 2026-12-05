import { Router } from "express";
import { prisma } from "../lib/prisma.js";

const router = Router();

router.get("/", async (req, res) => {
  const timestamp = new Date().toISOString();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return res.json({
      success: true,
      service: "KrishiMitra",
      database: "connected",
      timestamp,
    });
  } catch {
    return res.status(503).json({
      success: false,
      service: "KrishiMitra",
      database: "unavailable",
      timestamp,
      error: {
        code: "DATABASE_UNAVAILABLE",
        message: "Unable to load your data right now.",
      },
    });
  }
});

export default router;
