import { Router } from "express";
import { editMessage } from "../controllers/edit-message";

const router = Router();

/**
 * @swagger
 * /api/channel-management/edit-message:
 *   post:
 *     summary: Edit your own message's text
 *     tags: [Channel management]
 *     parameters:
 *       - in: query
 *         name: message_id
 *         required: true
 *         schema: { type: integer }
 *       - in: query
 *         name: user_role_id
 *         required: true
 *         schema: { type: integer }
 *       - in: query
 *         name: message
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Message updated }
 *       403: { description: Not allowed }
 *       404: { description: Message not found }
 */
router.post("/channel-management/edit-message", editMessage);

export default router;
