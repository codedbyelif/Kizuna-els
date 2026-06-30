import { Router } from "express";
import { reorderChannels } from "../controllers/reorder-channels";

const router = Router();

/**
 * @swagger
 * /api/channel-management/reorder-channels:
 *   put:
 *     summary: Persist a new channel ordering (index only)
 *     tags: [Channel management]
 *     parameters:
 *       - in: query
 *         name: order
 *         required: true
 *         schema: { type: string }
 *         description: JSON array of { id, index }
 *     responses:
 *       200: { description: Channel order updated }
 *       400: { description: Invalid payload }
 */
router.put("/channel-management/reorder-channels", reorderChannels);

export default router;
