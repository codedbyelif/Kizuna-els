import { Router } from "express";
import { clearChannel } from "../controllers/clear-channel";

const router = Router();

/**
 * @swagger
 * /api/channel-management/clear-channel:
 *   post:
 *     summary: Delete all messages in a channel (/clear)
 *     tags: [Channel management]
 *     parameters:
 *       - in: query
 *         name: channel_id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Channel cleared }
 *       400: { description: Missing channel_id }
 */
router.post("/channel-management/clear-channel", clearChannel);

export default router;
