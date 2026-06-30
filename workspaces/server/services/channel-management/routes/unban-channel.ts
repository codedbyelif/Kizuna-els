import { Router } from "express";
import { unbanChannel } from "../controllers/unban-channel";

const router = Router();

/**
 * @swagger
 * /api/channel-management/unban-channel:
 *   post:
 *     summary: Lift a user's channel ban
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
 *         name: modified_by
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: User unbanned from channel }
 *       400: { description: Missing parameters }
 *       404: { description: Not banned from this channel }
 */
router.post("/channel-management/unban-channel", unbanChannel);

export default router;
