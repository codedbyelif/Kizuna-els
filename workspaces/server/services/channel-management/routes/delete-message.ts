import { Router } from "express";
import { deleteMessage } from "../controllers/delete-message";

const router = Router();

/**
 * @swagger
 * /api/channel-management/delete-message:
 *   post:
 *     summary: Delete a single message (own message, or with manage_messages)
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
 *         name: can_manage
 *         required: false
 *         schema: { type: string }
 *     responses:
 *       200: { description: Message deleted }
 *       403: { description: Not allowed }
 *       404: { description: Message not found }
 */
router.post("/channel-management/delete-message", deleteMessage);

export default router;
