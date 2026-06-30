import { Router } from "express";
import { banChannel } from "../controllers/ban-channel";

const router = Router();

/**
 * @swagger
 * /api/channel-management/ban-channel:
 *   post:
 *     summary: Ban a user from a single channel
 *     tags: [Channel management]
 *     parameters:
 *       - in: query
 *         name: channel_id
 *         required: true
 *         schema: { type: integer }
 *       - in: query
 *         name: user_id
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: banned_by
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: reason
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: expires_at
 *         required: false
 *         schema: { type: string }
 *     responses:
 *       201: { description: User banned from channel }
 *       400: { description: Missing parameters }
 *       409: { description: Already banned from this channel }
 */
router.post("/channel-management/ban-channel", banChannel);

export default router;
