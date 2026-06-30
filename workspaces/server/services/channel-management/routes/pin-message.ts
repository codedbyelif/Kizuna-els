import { Router } from "express";
import { pinMessage } from "../controllers/pin-message";

const router = Router();

/**
 * @swagger
 * /api/channel-management/pin-message:
 *   post:
 *     summary: Pin or unpin a message
 *     tags: [Channel management]
 *     parameters:
 *       - in: query
 *         name: message_id
 *         required: true
 *         schema: { type: integer }
 *       - in: query
 *         name: pinned
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Updated }
 *       400: { description: Missing params }
 */
router.post("/channel-management/pin-message", pinMessage);

export default router;
