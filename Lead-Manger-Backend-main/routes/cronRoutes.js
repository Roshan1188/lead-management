import express from "express";
import { runMetaAutoSyncOnce } from "./adminRoutes.js";

const router = express.Router();

/**
 * Meta leads ka auto-sync.
 *
 * Vercel serverless par setInterval nahi chalta (response ke baad function
 * freeze ho jaata hai), isliye sync ko bahar se trigger karna padta hai.
 * Is endpoint ko har 15-30 minute par ping karein — cron-job.org, UptimeRobot,
 * ya Vercel Cron se.
 *
 *   GET/POST /api/v1/cron/meta-sync
 *   Header:  x-cron-secret: <CRON_SECRET>
 *   (ya query me ?secret=<CRON_SECRET>, un services ke liye jo custom header
 *    nahi bhej sakti)
 *
 * CRON_SECRET env var set karna zaroori hai — warna endpoint band rehta hai,
 * taaki koi bhi ise bar-bar chala kar Meta ka rate limit na uda de.
 */
async function handleMetaSync(req, res) {
  const expected = process.env.CRON_SECRET;
  if (!expected) {
    return res.status(503).json({
      ok: false,
      message: "CRON_SECRET set nahi hai — cron endpoint band hai",
    });
  }

  const provided =
    req.get("x-cron-secret") ||
    req.query.secret ||
    (req.get("authorization") || "").replace(/^Bearer\s+/i, "");

  if (provided !== expected) {
    return res.status(401).json({ ok: false, message: "Invalid cron secret" });
  }

  const startedAt = new Date();
  try {
    const results = await runMetaAutoSyncOnce({ limit: 100 });
    const inserted = results.reduce((n, r) => n + (r.inserted || 0), 0);
    const failed = results.filter((r) => r.error);
    return res.json({
      ok: failed.length === 0,
      startedAt,
      durationMs: Date.now() - startedAt.getTime(),
      inserted,
      results,
    });
  } catch (e) {
    console.error("[cron/meta-sync] failed:", e.message);
    return res.status(500).json({ ok: false, error: e.message });
  }
}

router.get("/meta-sync", handleMetaSync);
router.post("/meta-sync", handleMetaSync);

export default router;
