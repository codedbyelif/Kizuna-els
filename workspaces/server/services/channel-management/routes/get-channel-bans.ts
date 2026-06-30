import { Router } from "express";
import { getChannelBans } from "../controllers/get-channel-bans";

const router = Router();

/**
 * @swagger
 * /api/channel-management/get-channel-bans:
 *   get:
 *     summary: List all active channel bans
 *     tags: [Channel management]
 *     responses:
 *       200: { description: Channel bans fetched successfully }
 *       400: { description: Error fetching channel bans }
 */
router.get("/channel-management/get-channel-bans", getChannelBans);

export default router;
